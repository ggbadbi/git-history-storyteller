# backend/services/analysis/hotspot_analyzer.py
# Identifies files that are both frequently changed AND complex.
# hotspot_score = change_frequency * avg_complexity / max(nloc, 1)
# High score = risky file that needs attention.

from collections import defaultdict
from models.schemas import CommitData, HotspotFile
from utils.logger import get_logger

logger = get_logger(__name__)


def analyze_hotspots(commits: list[CommitData], top_n: int = 10) -> list[HotspotFile]:
    """
    Computes hotspot scores for all files in the repository.

    Args:
        commits: Full commit list with modified_files data
        top_n: Number of top hotspot files to return
    Returns:
        List of HotspotFile sorted by hotspot_score descending
    """
    logger.info("Analyzing file hotspots...")

    # Aggregate per-file statistics
    file_stats = defaultdict(lambda: {
        "change_count": 0,
        "complexity_sum": 0.0,
        "complexity_samples": 0,
        "total_churn": 0,
        "nloc_sum": 0,
        "nloc_samples": 0,
        "authors": set(),
    })

    for commit in commits:
        for mf in commit.modified_files:
            fname = mf.filename
            if not fname:
                continue

            stats = file_stats[fname]
            stats["change_count"] += 1
            stats["total_churn"] += mf.added_lines + mf.deleted_lines
            stats["authors"].add(commit.author_name)

            if mf.complexity is not None:
                stats["complexity_sum"] += mf.complexity
                stats["complexity_samples"] += 1

            if mf.nloc is not None:
                stats["nloc_sum"] += mf.nloc
                stats["nloc_samples"] += 1

    # Build hotspot objects
    hotspots = []
    for fname, stats in file_stats.items():
        change_freq = stats["change_count"]
        avg_complexity = (
            stats["complexity_sum"] / stats["complexity_samples"]
            if stats["complexity_samples"] > 0 else 1.0
        )
        avg_nloc = (
            stats["nloc_sum"] / stats["nloc_samples"]
            if stats["nloc_samples"] > 0 else 1.0
        )

        # Core hotspot formula
        hotspot_score = (change_freq * avg_complexity) / max(avg_nloc, 1.0)

        # Only include files changed more than once
        if change_freq < 2:
            continue

        # Find primary owner
        author_commit_counts = defaultdict(int)
        for commit in commits:
            for mf in commit.modified_files:
                if mf.filename == fname:
                    author_commit_counts[commit.author_name] += 1

        primary_owner = (
            max(author_commit_counts, key=author_commit_counts.get)
            if author_commit_counts else None
        )

        hotspots.append(HotspotFile(
            filename=fname,
            hotspot_score=round(hotspot_score, 4),
            change_frequency=change_freq,
            avg_complexity=round(avg_complexity, 2),
            total_churn=stats["total_churn"],
            primary_owner=primary_owner,
        ))

    # Sort by hotspot score descending
    hotspots.sort(key=lambda h: h.hotspot_score, reverse=True)

    logger.info(f"Found {len(hotspots)} files, returning top {top_n}")
    return hotspots[:top_n]