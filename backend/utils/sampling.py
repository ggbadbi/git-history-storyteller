# backend/utils/sampling.py
# Handles large repositories that exceed MAX_COMMITS limit.
# Strategy: keep ALL tagged commits + ALL merge commits + sample every Nth regular commit.
# This preserves the most important commits while staying within limits.

from utils.logger import get_logger

logger = get_logger(__name__)


def sample_commits(commits: list, max_commits: int) -> list:
    """
    Intelligently samples commits when repo exceeds MAX_COMMITS.
    Always keeps: tagged commits, merge commits, first commit, last commit.
    Samples: regular commits evenly across the timeline.

    Args:
        commits: Full list of CommitData objects
        max_commits: Maximum number to keep
    Returns:
        Sampled list of commits in chronological order
    """
    if len(commits) <= max_commits:
        return commits

    logger.info(
        f"Repo has {len(commits)} commits, sampling down to {max_commits}"
    )

    # Always keep these important commits
    must_keep = set()

    # First and last commit
    must_keep.add(commits[0].sha)
    must_keep.add(commits[-1].sha)

    # Tagged commits (releases, milestones)
    for c in commits:
        if c.tags:
            must_keep.add(c.sha)

    # Merge commits (phase boundaries)
    for c in commits:
        if c.is_merge:
            must_keep.add(c.sha)

    # Split into must-keep and regular
    priority = [c for c in commits if c.sha in must_keep]
    regular = [c for c in commits if c.sha not in must_keep]

    # How many regular commits can we add?
    remaining_slots = max_commits - len(priority)

    if remaining_slots <= 0:
        logger.warning(
            f"Priority commits ({len(priority)}) already exceed "
            f"max_commits ({max_commits}), returning priority only"
        )
        return sorted(priority, key=lambda c: c.timestamp)

    # Sample regular commits evenly
    if len(regular) > remaining_slots:
        step = len(regular) / remaining_slots
        sampled_regular = [
            regular[int(i * step)]
            for i in range(remaining_slots)
        ]
    else:
        sampled_regular = regular

    # Combine and sort chronologically
    result = sorted(
        priority + sampled_regular,
        key=lambda c: c.timestamp
    )

    logger.info(
        f"Sampling complete: {len(priority)} priority + "
        f"{len(sampled_regular)} regular = {len(result)} total commits"
    )

    return result