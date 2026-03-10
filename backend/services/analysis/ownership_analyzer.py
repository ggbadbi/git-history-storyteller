# backend/services/analysis/ownership_analyzer.py
# Determines which contributor owns which files/directories.
# Git-of-Theseus inspired: ownership = lines added per author per file.
# Computes bus factor risk per directory.

from collections import defaultdict
from models.schemas import CommitData, OwnershipZone, ContributorSummary
from utils.logger import get_logger

logger = get_logger(__name__)

BUS_FACTOR_THRESHOLD = 0.80  # >80% owned by one person = risk


def analyze_ownership(
    commits: list[CommitData],
    contributors: list[ContributorSummary]
) -> tuple[list[OwnershipZone], list[ContributorSummary]]:
    """
    Computes file ownership and enriches contributor summaries.

    Args:
        commits: Full commit list with file-level data
        contributors: Contributor summaries from pydriller_service
    Returns:
        Tuple of (ownership_zones, enriched_contributors)
    """
    logger.info("Analyzing code ownership...")

    # {directory: {author: lines_added}}
    dir_ownership = defaultdict(lambda: defaultdict(int))
    # {author: [directories]}
    author_dirs = defaultdict(set)

    for commit in commits:
        for mf in commit.modified_files:
            if not mf.filename:
                continue

            # Get top-level directory
            parts = mf.filename.replace("\\", "/").split("/")
            directory = parts[0] if len(parts) > 1 else "root"

            dir_ownership[directory][commit.author_name] += mf.added_lines
            author_dirs[commit.author_name].add(directory)

    # Build ownership zones
    zones = []
    for directory, author_lines in dir_ownership.items():
        total_lines = sum(author_lines.values())
        if total_lines == 0:
            continue

        primary_owner = max(author_lines, key=author_lines.get)
        ownership_pct = author_lines[primary_owner] / total_lines
        contributor_count = len(author_lines)
        bus_risk = ownership_pct > BUS_FACTOR_THRESHOLD and contributor_count == 1

        zones.append(OwnershipZone(
            directory=directory,
            primary_owner=primary_owner,
            ownership_percentage=round(ownership_pct * 100, 1),
            contributor_count=contributor_count,
            bus_factor_risk=bus_risk,
        ))

    zones.sort(key=lambda z: z.ownership_percentage, reverse=True)

    # Enrich contributor summaries with owned directories
    for contributor in contributors:
        owned = [
            z.directory for z in zones
            if z.primary_owner == contributor.name
        ]
        contributor.primary_directories = owned[:5]  # Top 5 dirs

        # Check bus factor risk
        risky_zones = [z for z in zones if z.primary_owner == contributor.name and z.bus_factor_risk]
        contributor.bus_factor_risk = len(risky_zones) > 0

    logger.info(f"Computed {len(zones)} ownership zones")
    return zones, contributors