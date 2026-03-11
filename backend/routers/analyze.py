# backend/routers/analyze.py
from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Any
from services.analysis_service import run_full_analysis
from models.schemas import AnalyzeRequest
from utils.logger import get_logger

logger = get_logger(__name__)
router = APIRouter()

VALID_COMMIT_TYPES = {'feat','fix','refactor','test','docs','chore','infra','deps','perf','security','unknown'}


class FlexibleAnalyzeRequest(BaseModel):
    repo_name: str
    total_commits: int
    commits: list[Any]
    contributors: list[Any] = []
    tags: list[Any] = []
    default_branch: str = "main"


@router.post("/analyze", summary="Run full repository analysis")
async def analyze_repository(request: FlexibleAnalyzeRequest):
    logger.info(f"Analyze request for: {request.repo_name} ({len(request.commits)} commits)")

    try:
        # Normalize commits to match CommitData schema
        normalized_commits = []
        for c in request.commits:
            if not isinstance(c, dict):
                continue
            commit_type = c.get('commit_type', 'unknown')
            normalized_commits.append({
                'sha': c.get('sha') or c.get('hash', ''),
                'short_sha': (c.get('short_sha') or c.get('short_hash', '') or '')[:7],
                'author_name': c.get('author_name') or c.get('author', 'Unknown'),
                'author_email': c.get('author_email', ''),
                'timestamp': c.get('timestamp') or c.get('date', ''),
                'message': c.get('message', ''),
                'is_merge': c.get('is_merge', False),
                'in_main_branch': c.get('in_main_branch', True),
                'insertions': c.get('insertions') or c.get('lines_added', 0),
                'deletions': c.get('deletions') or c.get('lines_deleted', 0),
                'files_changed': c.get('files_changed', 0),
                'modified_files': c.get('modified_files', []),
                'branches': c.get('branches', []),
                'tags': c.get('tags', []),
                'commit_type': commit_type if commit_type in VALID_COMMIT_TYPES else 'unknown',
            })

        # Build contributors from commits
        contrib_map = {}
        for c in normalized_commits:
            key = c['author_email'] or c['author_name']
            if key not in contrib_map:
                contrib_map[key] = {
                    'name': c['author_name'],
                    'email': c['author_email'],
                    'commit_count': 0,
                    'insertions': 0,
                    'deletions': 0,
                    'first_commit': c['timestamp'],
                    'last_commit': c['timestamp'],
                }
            e = contrib_map[key]
            e['commit_count'] += 1
            e['insertions'] += c.get('insertions', 0)
            e['deletions'] += c.get('deletions', 0)
            if c['timestamp'] and c['timestamp'] < e['first_commit']:
                e['first_commit'] = c['timestamp']
            if c['timestamp'] and c['timestamp'] > e['last_commit']:
                e['last_commit'] = c['timestamp']

        contributors = sorted(contrib_map.values(), key=lambda x: x['commit_count'], reverse=True)
        logger.info(f"Built {len(contributors)} contributors from commits")

        analyze_req = AnalyzeRequest(
            repo_name=request.repo_name,
            total_commits=request.total_commits,
            commits=normalized_commits,
            contributors=contributors,
            tags=[],
            default_branch=request.default_branch,
        )

        result = run_full_analysis(analyze_req)
        return JSONResponse(result.model_dump(mode='json'))

    except Exception as e:
        logger.error(f"Analysis failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))