# backend/services/huggingface_service.py
import json
import httpx
from datetime import datetime
from typing import AsyncGenerator
from config import GROQ_API_KEY
from utils.logger import get_logger

logger = get_logger(__name__)

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODEL = "llama-3.1-8b-instant"
TIMEOUT = 120.0
MAX_TOKENS = 2048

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


def _serialize(obj):
    if isinstance(obj, datetime):
        return obj.isoformat()
    if isinstance(obj, dict):
        return {k: _serialize(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_serialize(i) for i in obj]
    if hasattr(obj, 'dict'):
        return _serialize(obj.dict())
    if hasattr(obj, 'value'):
        return obj.value
    return obj


def _safe_analysis(analysis_data) -> dict:
    if hasattr(analysis_data, 'dict'):
        raw = analysis_data.dict()
    elif isinstance(analysis_data, dict):
        raw = analysis_data
    else:
        raw = {}
    return _serialize(raw)


def _build_prompt(analysis_data: dict) -> str:
    repo_name = analysis_data.get("repo_name", "Unknown")
    total_commits = analysis_data.get("total_commits", 0)
    date_range = analysis_data.get("date_range", {})
    phases = analysis_data.get("phases", [])
    milestones = analysis_data.get("milestones", [])
    contributors = analysis_data.get("contributors", [])[:5]
    hotspots = analysis_data.get("hotspots", [])[:5]
    type_dist = analysis_data.get("type_distribution", {})

    phases_text = ""
    for p in phases[:6]:
        phases_text += (
            f"\n- Phase {p.get('phase_id')}: {p.get('name')} "
            f"({p.get('commit_count')} commits, {p.get('duration_days')} days, "
            f"dominant: {p.get('dominant_type')})"
        )

    milestones_text = ""
    for m in milestones[:8]:
        date_str = str(m.get('date', ''))[:10]
        milestones_text += f"\n- {date_str}: {m.get('title')} — {str(m.get('description', ''))[:100]}"

    contributors_text = ""
    for c in contributors:
        dirs = c.get('primary_directories', [])
        contributors_text += (
            f"\n- {c.get('name')}: {c.get('commit_count')} commits, "
            f"owns: {', '.join(dirs[:3]) if dirs else 'various'}"
        )

    hotspots_text = ""
    for h in hotspots:
        hotspots_text += (
            f"\n- {h.get('filename')}: score={h.get('hotspot_score')}, "
            f"changed {h.get('change_frequency')} times"
        )

    return f"""Analyze this repository and write its complete technical history:

REPOSITORY: {repo_name}
PERIOD: {str(date_range.get('first', ''))[:10]} to {str(date_range.get('last', ''))[:10]}
TOTAL COMMITS: {total_commits}
CONTRIBUTORS: {len(contributors)}

COMMIT TYPE BREAKDOWN:
{json.dumps(type_dist, indent=2)}

DEVELOPMENT PHASES:{phases_text}

KEY MILESTONES:{milestones_text}

TOP CONTRIBUTORS:{contributors_text}

HOTSPOT FILES:{hotspots_text}

Write these sections using ## headers:

## Project Genesis
## Foundation & Architecture
## Development Journey
## Key Turning Points
## The Collaboration Story
## Code Quality & Hotspots
## Current State"""


async def generate_narrative_stream(
    analysis_data: dict
) -> AsyncGenerator[str, None]:
    if not GROQ_API_KEY:
        yield "ERROR: Groq API key not configured. Add GROQ_API_KEY to your .env file."
        return

    safe_data = _safe_analysis(analysis_data)
    user_prompt = _build_prompt(safe_data)
    logger.info(f"Sending prompt to Groq {GROQ_MODEL} ({len(user_prompt)} chars)")

    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json",
    }

    payload = {
        "model": GROQ_MODEL,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt},
        ],
        "max_tokens": MAX_TOKENS,
        "temperature": 0.7,
        "top_p": 0.9,
        "stream": True,
    }

    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            async with client.stream(
                "POST", GROQ_API_URL,
                headers=headers, json=payload,
            ) as response:

                if response.status_code == 401:
                    yield "ERROR: Invalid Groq API key."
                    return

                if response.status_code == 429:
                    yield "ERROR: Groq rate limit. Please wait and try again."
                    return

                if response.status_code != 200:
                    error_text = await response.aread()
                    yield f"ERROR: Groq API returned {response.status_code}: {error_text.decode()}"
                    return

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
                        delta = data.get("choices", [{}])[0].get("delta", {})
                        token = delta.get("content", "")
                        if token:
                            yield token
                    except json.JSONDecodeError:
                        continue

    except httpx.TimeoutException:
        yield "\n\nERROR: Request timed out. Please try again."
    except Exception as e:
        logger.error(f"Groq API error: {e}", exc_info=True)
        yield f"\n\nERROR: {str(e)}"


async def generate_narrative_complete(analysis_data: dict) -> str:
    chunks = []
    async for chunk in generate_narrative_stream(analysis_data):
        chunks.append(chunk)
    return "".join(chunks)