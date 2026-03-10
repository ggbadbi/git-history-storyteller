# backend/services/analysis/phase_detector.py
# Groups commits into meaningful development phases.
# Uses 2-week windows, commit density, and dominant type to find boundaries.

from datetime import timedelta
from collections import Counter, defaultdict
from models.schemas import CommitData, DevelopmentPhase, CommitType
from utils.logger import get_logger

logger = get_logger(__name__)

PHASE_WINDOW_DAYS = 14
MIN_PHASE_COMMITS = 3

PHASE_NAMES = {
    CommitType.FEAT: {
        "low_contrib": "Initial Development",
        "high_contrib": "Rapid Feature Expansion",
    },
    CommitType.FIX: "Stabilization & Bug Fixing",
    CommitType.REFACTOR: "Architectural Refactoring",
    CommitType.TEST: "Quality Assurance Phase",
    CommitType.DOCS: "Documentation Phase",
    CommitType.INFRA: "Infrastructure Modernization",
    CommitType.DEPS: "Dependency Management",
    CommitType.CHORE: "Maintenance Phase",
    CommitType.PERF: "Performance Optimization",
    CommitType.UNKNOWN: "General Development",
}


def detect_phases(commits: list[CommitData]) -> list[DevelopmentPhase]:
    """
    Groups commits into development phases using sliding window analysis.

    Args:
        commits: Classified commits (commit_type must be set)
    Returns:
        List of DevelopmentPhase objects in chronological order
    """
    if not commits:
        return []

    logger.info(f"Detecting phases in {len(commits)} commits...")

    # Build 2-week windows
    windows = _build_windows(commits)

    # Detect phase boundaries
    raw_phases = _detect_boundaries(windows, commits)

    # Name and enrich phases
    phases = _enrich_phases(raw_phases, commits)

    logger.info(f"Detected {len(phases)} development phases")
    for p in phases:
        logger.info(f"  Phase {p.phase_id}: {p.name} ({p.commit_count} commits)")

    return phases


def _build_windows(commits: list[CommitData]) -> list[dict]:
    """Splits commits into 2-week windows for analysis."""
    if not commits:
        return []

    start = commits[0].timestamp
    end = commits[-1].timestamp
    windows = []

    current = start
    while current <= end:
        window_end = current + timedelta(days=PHASE_WINDOW_DAYS)
        window_commits = [
            c for c in commits
            if current <= c.timestamp < window_end
        ]
        if window_commits:
            type_counts = Counter(c.commit_type for c in window_commits)
            dominant = type_counts.most_common(1)[0][0]
            unique_authors = len(set(c.author_name for c in window_commits))
            windows.append({
                "start": current,
                "end": window_end,
                "commits": window_commits,
                "dominant_type": dominant,
                "commit_count": len(window_commits),
                "unique_authors": unique_authors,
            })
        current = window_end

    return windows


def _detect_boundaries(windows: list[dict], commits: list[CommitData]) -> list[dict]:
    """Merges adjacent windows with same dominant type into phases."""
    if not windows:
        return []

    phases = []
    current_phase_windows = [windows[0]]

    for i in range(1, len(windows)):
        prev = windows[i - 1]
        curr = windows[i]

        # Phase boundary conditions
        is_boundary = (
            curr["dominant_type"] != prev["dominant_type"]
            or _has_release_tag(commits, prev["end"], curr["start"])
            or _is_activity_spike(prev, curr)
        )

        if is_boundary and len(current_phase_windows) > 0:
            phases.append(_merge_windows(current_phase_windows))
            current_phase_windows = [curr]
        else:
            current_phase_windows.append(curr)

    if current_phase_windows:
        phases.append(_merge_windows(current_phase_windows))

    return phases


def _merge_windows(windows: list[dict]) -> dict:
    """Merges a list of windows into a single phase dict."""
    all_commits = []
    for w in windows:
        all_commits.extend(w["commits"])

    type_counts = Counter(c.commit_type for c in all_commits)
    dominant = type_counts.most_common(1)[0][0] if type_counts else CommitType.UNKNOWN
    unique_authors = list(set(c.author_name for c in all_commits))

    return {
        "start": windows[0]["start"],
        "end": windows[-1]["end"],
        "commits": all_commits,
        "dominant_type": dominant,
        "unique_authors": unique_authors,
        "commit_count": len(all_commits),
    }


def _enrich_phases(raw_phases: list[dict], all_commits: list[CommitData]) -> list[DevelopmentPhase]:
    """Converts raw phase dicts into DevelopmentPhase objects with names."""
    phases = []

    for i, raw in enumerate(raw_phases):
        if raw["commit_count"] < MIN_PHASE_COMMITS:
            continue

        dominant = raw["dominant_type"]
        contributor_count = len(raw["unique_authors"])

        # Name the phase
        if dominant == CommitType.FEAT:
            name_map = PHASE_NAMES[CommitType.FEAT]
            name = name_map["high_contrib"] if contributor_count > 2 else name_map["low_contrib"]
        elif dominant in PHASE_NAMES:
            name = PHASE_NAMES[dominant]
        else:
            name = "General Development"

        # Top files changed
        file_counts = Counter()
        for c in raw["commits"]:
            for mf in c.modified_files:
                file_counts[mf.filename] += 1
        top_files = [f for f, _ in file_counts.most_common(5)]

        # Notable commits (most lines changed)
        notable = sorted(
            raw["commits"],
            key=lambda c: c.insertions + c.deletions,
            reverse=True
        )[:3]

        # Avg complexity delta
        complexities = [
            mf.complexity for c in raw["commits"]
            for mf in c.modified_files
            if mf.complexity is not None
        ]
        avg_complexity = sum(complexities)