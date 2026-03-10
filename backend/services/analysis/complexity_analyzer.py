# backend/services/analysis/complexity_analyzer.py
# Tracks code complexity trends over time using PyDriller's DMM metrics
# and Radon for McCabe cyclomatic complexity analysis.

from datetime import timedelta
from collections import defaultdict
from models.schemas import CommitData
from utils.logger import get_logger

logger = get_logger(__name__)


def analyze_complexity_trend(commits: list[CommitData]) -> list[dict]:
    """
    Computes average complexity per 2-week window across the repo history.
    Uses PyDriller's dmm_unit_complexity field + file-level complexity.

    Args:
        commits: Full commit list
    Returns:
        List of dicts: [{"week": ISO string, "avg_complexity": float, "commit_count": int}]
    """
    logger.info("Analyzing complexity trends...")

    if not commits:
        return []

    start = commits[0].timestamp
    end = commits[-1].timestamp
    results = []

    current = start
    while current <= end:
        window_end = current + timedelta(days=14)
        window_commits = [c for c in commits if current <= c.timestamp < window_end]

        if window_commits:
            # Collect all complexity values in this window
            complexities = []

            for c in window_commits:
                # DMM unit complexity from PyDriller
                if c.dmm_unit_complexity is not None:
                    complexities.append(c.dmm_unit_complexity)

                # File-level McCabe complexity from PyDriller
                for mf in c.modified_files:
                    if mf.complexity is not None and mf.complexity > 0:
                        complexities.append(mf.complexity)

            avg_complexity = (
                sum(complexities) / len(complexities)
                if complexities else 0.0
            )

            results.append({
                "week": current.isoformat(),
                "avg_complexity": round(avg_complexity, 3),
                "commit_count": len(window_commits),
                "sample_size": len(complexities),
            })

        current = window_end

    logger.info(f"Complexity trend computed: {len(results)} data points")
    return results