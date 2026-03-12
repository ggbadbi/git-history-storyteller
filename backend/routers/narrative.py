# backend/routers/narrative.py
# HTTP router for POST /api/generate-narrative
# Streams AI narrative via Server-Sent Events (SSE)

import json
from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse
from services.huggingface_service import generate_narrative_stream
from utils.logger import get_logger

logger = get_logger(__name__)
router = APIRouter()


@router.post(
    "/generate-narrative",
    summary="Generate AI narrative",
    description="Streams documentary-style narrative from Groq llama-3.1 via SSE."
)
async def generate_narrative(request: Request):
    """
    Uses raw Request instead of a strict Pydantic model.
    This avoids 422 errors — the frontend sends a nested AnalysisResult dict
    that doesn't always perfectly match the schema (datetime formats, enums, etc).
    """
    try:
        body = await request.json()
    except Exception as e:
        async def parse_error():
            yield f"data: {json.dumps({'chunk': f'ERROR: bad request body: {e}', 'done': True})}\n\n"
        return StreamingResponse(parse_error(), media_type="text/event-stream")

    # Support both {repo_name, analysis: {...}} and flat analysis dict
    analysis_dict = body.get("analysis", body)
    repo_name = body.get("repo_name") or analysis_dict.get("repo_name", "Unknown")
    logger.info(f"Narrative request for: {repo_name}")

    async def event_stream():
        try:
            async for chunk in generate_narrative_stream(analysis_dict):
                payload = json.dumps({"chunk": chunk, "done": False})
                yield f"data: {payload}\n\n"
            yield f"data: {json.dumps({'chunk': '', 'done': True})}\n\n"
        except Exception as e:
            logger.error(f"Streaming error: {e}", exc_info=True)
            yield f"data: {json.dumps({'chunk': f'ERROR: {str(e)}', 'done': True})}\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        }
    )