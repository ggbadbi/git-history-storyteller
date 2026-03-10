# backend/services/analysis/cochange_detector.py
# Finds files frequently modified together (logical coupling).
# Code-Maat inspired algorithm by Adam Tornhill.
# High co-change = hidden dependency not visible in import structure.

from collections import defaultdict
from models.schemas import CommitData, CoChangePair
from utils.logger import get_logger

logger = get_logger(__name__)


def detect_cochanges(
    commits: list[CommitData],
    top_n: int = 20,
    min_count: int = 3
) -> list[CoChangePair]:
    """
    Detects file pairs that are frequently modified in the same commit.

    Args:
        commits: Full commit list
        top_n: Maximum pairs to return
        min_count: Minimum co-change frequency to include
    Returns:
        List of CoChangePair sorted by co_change_count descending
    """
    logger.info("Detecting co-change patterns...")

    co_change_map = defaultdict(int)
    file_change_count = defaultdict(int)

    for commit in commits:
        files = list(set(
            mf.filename for mf in commit.modified_files
            if mf.filename
        ))

        # Count individual file changes
        for f in files:
            file_change_count[f] += 1

        # Count all pairs changed together
        if len(files) < 2:
            continue

        for i in range(len(files)):
            for j in range(i + 1, len(files)):
                pair = tuple(sorted([files[i], files[j]]))
                co_change_map[pair] += 1

    # Build CoChangePair objects
    pairs = []
    for (file_a, file_b), count in co_change_map.items():
        if count < min_count:
            continue

        # Coupling degree = how often they change together vs individually
        max_individual = max(
            file_change_count[file_a],
            file_change_count[file_b]
        )
        coupling_degree = count / max(max_individual, 1)

        pairs.append(CoChangePair(
            file_a=file_a,
            file_b=file_b,
            co_change_count=count,
            coupling_degree=round(coupling_degree, 3),
        ))

    pairs.sort(key=lambda p: p.co_change_count, reverse=True)

    logger.info(f"Found {len(pairs)} co-change pairs, returning top {top_n}")
    return pairs[:top_n]