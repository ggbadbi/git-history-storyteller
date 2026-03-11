# backend/routers/ingest.py
from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from models.schemas import IngestRequest
from services.pydriller_service import extract_commits, get_repo_name
from utils.logger import get_logger

logger = get_logger(__name__)
router = APIRouter()


@router.post("/ingest", summary="Extract Git repository data")
async def ingest_repository(request: IngestRequest):
    logger.info(f"Ingest request received for: {request.repo_url}")

    try:
        commits = extract_commits(request.repo_url)
        repo_name = get_repo_name(request.repo_url)

        logger.info(f"Ingest complete for {repo_name}: {len(commits)} commits")

        return JSONResponse({
            "repo_name": repo_name,
            "repo_url": request.repo_url,
            "total_commits": len(commits),
            "commits": commits,
        })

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