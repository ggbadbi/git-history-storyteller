# backend/routers/narrative.py
# HTTP router for POST /api/generate-narrative
# Streams AI narrative via Server-Sent Events (SSE)

import json
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from models.schemas import NarrativeRequest
from services.huggingface_service import generate_narrative_stream
from utils.logger import get_logger

logger = get_logger(__name__)
router = APIRouter()


@router.post(
    "/generate-narrative",
    summary="Generate AI narrative",
    description="Streams documentary-style narrative from Mistral-7B via SSE."
)
async def generate_narrative(request: NarrativeRequest):
    logger.info(f"Narrative request for: {request.repo_name}")

    analysis_dict = request.analysis.model_dump()
    analysis_dict["repo_name"] = request.repo_name

    async def event_stream():
        try:
            async for chunk in generate_narrative_stream(analysis_dict):
                # SSE format: data: <json>\n\n
                payload = json.dumps({"chunk": chunk, "done": False})
                yield f"data: {payload}\n\n"
            # Send done signal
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