# backend/services/huggingface_service.py
# Handles all communication with HuggingFace Inference API.
# Uses Mistral-7B-Instruct-v0.3 to generate documentary-style narratives.
# Streams response back to the router via async generator.

import json
import httpx
from typing import AsyncGenerator
from config import HF_API_KEY, HF_MODEL_ID
from utils.logger import get_logger

logger = get_logger(__name__)

HF_API_URL = f"https://api-inference.huggingface.co/models/{HF_MODEL_ID}"
TIMEOUT = 120.0
MAX_NEW_TOKENS = 2048


SYSTEM_PROMPT = """You are a senior software historian and technical documentary writer.
Analyze structured Git repository data and write a compelling, documentary-style narrative
about how this software project was born, evolved, and matured.

Rules:
- Write in flowing prose paragraphs, not bullet points
- Be specific: reference real dates, author names, file paths, commit messages
- Infer developer intent from patterns and state as "likely" or "suggests"
- Each section reads like a chapter of a technical documentary
- Use past tense for completed phases, present tense for current state
- Total length: 1200-2000 words across all sections"""


def _build_prompt(analysis_data: dict) -> str:
    """Builds the user prompt from analysis data."""

    repo_name = analysis_data.get("repo_name", "Unknown")
    total_commits = analysis_data.get("total_commits", 0)
    date_range = analysis_data.get("date_range", {})
    phases = analysis_data.get("phases", [])
    milestones = analysis_data.get("milestones", [])
    contributors = analysis_data.get("contributors", [])[:5]
    hotspots = analysis_data.get("hotspots", [])[:5]
    type_dist = analysis_data.get("type_distribution", {})

    # Format phases summary
    phases_text = ""
    for p in phases[:6]:
        phases_text += (
            f"\n- Phase {p.get('phase_id')}: {p.get('name')} "
            f"({p.get('commit_count')} commits, {p.get('duration_days')} days, "
            f"dominant: {p.get('dominant_type')})"
        )

    # Format milestones summary
    milestones_text = ""
    for m in milestones[:8]:
        milestones_text += f"\n- {m.get('date', '')[:10]}: {m.get('title')} — {m.get('description', '')[:100]}"

    # Format contributors
    contributors_text = ""
    for c in contributors:
        contributors_text += (
            f"\n- {c.get('name')}: {c.get('commit_count')} commits, "
            f"owns: {', '.join(c.get('primary_directories', [])[:3])}"
        )

    # Format hotspots
    hotspots_text = ""
    for h in hotspots:
        hotspots_text += (
            f"\n- {h.get('filename')}: score={h.get('hotspot_score')}, "
            f"changed {h.get('change_frequency')} times"
        )

    prompt = f"""<s>[INST] {SYSTEM_PROMPT}

Analyze this repository and write its complete technical history:

REPOSITORY: {repo_name}
PERIOD: {date_range.get('first', '')[:10]} to {date_range.get('last', '')[:10]}
TOTAL COMMITS: {total_commits}
CONTRIBUTORS: {len(contributors)}

COMMIT TYPE BREAKDOWN:
{json.dumps(type_dist, indent=2)}

DEVELOPMENT PHASES:{phases_text}

KEY MILESTONES:{milestones_text}

TOP CONTRIBUTORS:{contributors_text}

HOTSPOT FILES (most changed + complex):{hotspots_text}

Write these sections in order, using ## headers:

## Project Genesis
How and when this project started. What early commits reveal about intent and initial architecture.

## Foundation & Architecture
Early structural decisions, tech stack choices, how the codebase was organized.

## Development Journey
Walk through each development phase chronologically. What drove each phase.

## Key Turning Points
The 3-5 most pivotal moments using the milestone data.

## The Collaboration Story
How contributors worked together. Ownership zones. Any bus factor risk.

## Code Quality & Hotspots
What the hotspot files reveal about complexity concentration.

## Current State
Where the project stands today based on recent commit patterns. [/INST]"""

    return prompt


async def generate_narrative_stream(
    analysis_data: dict
) -> AsyncGenerator[str, None]:
    """
    Streams narrative text from HuggingFace Mistral model.
    Yields text chunks as they arrive.

    Args:
        analysis_data: Full AnalysisResult dict
    Yields:
        Text chunks from the model
    """
    if not HF_API_KEY:
        yield "ERROR: HuggingFace API key not configured. Please set HF_API_KEY in your .env file."
        return

    prompt = _build_prompt(analysis_data)
    logger.info(f"Sending prompt to {HF_MODEL_ID} ({len(prompt)} chars)")

    headers = {
        "Authorization": f"Bearer {HF_API_KEY}",
        "Content-Type": "application/json",
    }

    payload = {
        "inputs": prompt,
        "parameters": {
            "max_new_tokens": MAX_NEW_TOKENS,
            "temperature": 0.7,
            "top_p": 0.9,
            "do_sample": True,
            "return_full_text": False,
            "stream": True,
        },
        "stream": True,
    }

    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            async with client.stream(
                "POST",
                HF_API_URL,
                headers=headers,
                json=payload,
            ) as response:

                if response.status_code == 503:
                    # Model is loading - common for free tier
                    logger.warning("Model is loading, retrying...")
                    yield "Model is warming up, please wait...\n"
                    return

                if response.status_code == 401:
                    yield "ERROR: Invalid HuggingFace API key. Check your .env file."
                    return

                if response.status_code != 200:
                    error_text = await response.aread()
                    yield f"ERROR: HuggingFace API returned {response.status_code}: {error_text.decode()}"
                    return

                # Stream response chunks
                async for line in response.aiter_lines():
                    if not line:
                        continue
                    if line.startswith("data:"):
                        line = line[5:].strip()
                    if line == "[DONE]":
                        break
                    if not line:
                        continue
                    try:
                        data = json.loads(line)
                        # HF streaming format
                        token = (
                            data.get("token", {}).get("text", "")
                            or data.get("generated_text", "")
                        )
                        if token:
                            yield token
                    except json.JSONDecodeError:
                        # Some chunks are not JSON, skip
                        continue

    except httpx.TimeoutException:
        logger.error("HuggingFace API request timed out")
        yield "\n\nERROR: Request timed out. The model may be busy. Please try again."

    except Exception as e:
        logger.error(f"HuggingFace API error: {e}", exc_info=True)
        yield f"\n\nERROR: Failed to generate narrative: {str(e)}"


async def generate_narrative_complete(analysis_data: dict) -> str:
    """
    Non-streaming version - collects full response and returns it.
    Used for testing and fallback.
    """
    chunks = []
    async for chunk in generate_narrative_stream(analysis_data):
        chunks.append(chunk)
    return "".join(chunks)