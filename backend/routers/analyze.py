# backend/routers/analyze.py
# HTTP router for POST /api/analyze

from fastapi import APIRouter, HTTPException
from models.schemas import AnalyzeRequest, AnalysisResult
from services.analysis_service import run_full_analysis
from utils.logger import get_logger

logger = get_logger(__name__)
router = APIRouter()


@router.post(
    "/analyze",
    response_model=AnalysisResult,
    summary="Run full repository analysis",
    description="Runs all 9 analysis engines on extracted commit data."
)
async def analyze_repository(request: AnalyzeRequest):
    logger.info(f"Analyze request for: {request.repo_name}")
    try:
        result = run_full_analysis(request)
        return result
    except Exception as e:
        logger.error(f"Analysis failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))