# backend/routers/ingest.py
# HTTP router for POST /api/ingest
# Receives repo URL, calls pydriller_service, returns extracted data.

from fastapi import APIRouter, HTTPException
from models.schemas import IngestRequest, IngestResponse, ErrorResponse
from services.pydriller_service import extract_repo_data
from utils.logger import get_logger

logger = get_logger(__name__)

router = APIRouter()


@router.post(
    "/ingest",
    response_model=IngestResponse,
    summary="Extract Git repository data",
    description="Clones a public Git repository and extracts full commit history using PyDriller."
)
async def ingest_repository(request: IngestRequest):
    """
    Accepts a public repo URL and returns all extracted commit data.
    This is the first step - call this before /analyze or /generate-narrative.
    """
    logger.info(f"Ingest request received for: {request.repo_url}")

    try:
        result = extract_repo_data(request.repo_url)
        logger.info(
            f"Ingest complete for {result.repo_name}: "
            f"{result.total_commits} commits"
        )
        return result

    except ValueError as e:
        logger.warning(f"Invalid repo: {e}")
        raise HTTPException(status_code=400, detail=str(e))

    except RuntimeError as e:
        logger.error(f"Extraction failed: {e}")
        raise HTTPException(status_code=422, detail=str(e))

    except Exception as e:
        logger.error(f"Unexpected error during ingest: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Internal server error during repository ingestion: {str(e)}"
        )