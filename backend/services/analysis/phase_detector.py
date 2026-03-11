# backend/services/analysis/phase_detector.py
from collections import defaultdict
from datetime import timedelta, timezone
from models.schemas import DevelopmentPhase, CommitType
from utils.logger import get_logger

logger = get_logger(__name__)

PHASE_NAMES = {
    "feat":     "Feature Development",
    "fix":      "Bug Fixing & Stabilization",
    "refactor": "Refactoring & Cleanup",
    "test":     "Testing & Quality",
    "docs":     "Documentation",
    "chore":    "Maintenance",
    "deps":     "Dependency Management",
    "infra":    "Infrastructure",
    "mixed":    "Mixed Development",
    "unknown":  "General Development",
}


def detect_phases(commits: list) -> list[DevelopmentPhase]:
    if not commits:
        return []

    logger.info(f"Detecting phases in {len(commits)} commits...")

    windows = _build_windows(commits, window_days=14)
    if not windows:
        return []

    raw_phases = _detect_boundaries(windows, commits)
    merged = _merge_adjacent(raw_phases)
    named = _name_phases(merged)

    logger.info(f"Detected {len(named)} development phases")
    return named


def _build_windows(commits, window_days=14):
    if not commits:
        return []

    start = commits[0].timestamp
    end = commits[-1].timestamp
    windows = []
    current = start

    while current <= end:
        window_end = current + timedelta(days=window_days)
        window_commits = [
            c for c in commits
            if current <= c.timestamp < window_end
        ]
        if window_commits:
            type_counts = defaultdict(int)
            for c in window_commits:
                t = c.commit_type.value if hasattr(c.commit_type, 'value') else str(c.commit_type)
                type_counts[t] += 1

            dominant = max(type_counts, key=type_counts.get) if type_counts else "unknown"
            total = len(window_commits)
            dominance = type_counts[dominant] / total if total > 0 else 0

            windows.append({
                "start": current,
                "end": window_end,
                "commits": window_commits,
                "dominant_type": dominant,
                "dominance": dominance,
                "type_counts": dict(type_counts),
                "commit_count": total,
            })

        current = window_end

    return windows


def _has_release_tag(commits, start, end):
    """Check if any commit between start and end has a release tag."""
    for c in commits:
        if start <= c.timestamp <= end:
            if c.tags:
                return True
    return False


def _detect_boundaries(windows, commits):
    if not windows:
        return []

    phases = []
    current_phase_start = windows[0]["start"]
    current_type = windows[0]["dominant_type"]
    phase_windows = [windows[0]]

    for i in range(1, len(windows)):
        curr = windows[i]
        prev = windows[i - 1]

        type_changed = curr["dominant_type"] != current_type
        activity_spike = (
            prev["commit_count"] > 0 and
            curr["commit_count"] > prev["commit_count"] * 2.5
        )
        has_tag = _has_release_tag(commits, prev["end"], curr["start"])

        if type_changed or activity_spike or has_tag:
            phases.append({
                "start": current_phase_start,
                "end": prev["end"],
                "dominant_type": current_type,
                "windows": phase_windows,
            })
            current_phase_start = curr["start"]
            current_type = curr["dominant_type"]
            phase_windows = [curr]
        else:
            phase_windows.append(curr)

    phases.append({
        "start": current_phase_start,
        "end": windows[-1]["end"],
        "dominant_type": current_type,
        "windows": phase_windows,
    })

    return phases


def _merge_adjacent(phases):
    if not phases:
        return []

    merged = [phases[0]]
    for phase in phases[1:]:
        last = merged[-1]
        if last["dominant_type"] == phase["dominant_type"]:
            last["end"] = phase["end"]
            last["windows"].extend(phase["windows"])
        else:
            merged.append(phase)

    return merged


def _name_phases(phases):
    result = []
    for i, phase in enumerate(phases):
        all_commits = []
        for w in phase["windows"]:
            all_commits.extend(w["commits"])

        total = len(all_commits)
        insertions = sum(c.insertions for c in all_commits)
        deletions = sum(c.deletions for c in all_commits)

        dominant = phase["dominant_type"]
        name = PHASE_NAMES.get(dominant, "General Development")

        same_type_before = sum(
            1 for p in result
            if (p.dominant_type.value if hasattr(p.dominant_type, 'value') else p.dominant_type) == dominant
        )
        if same_type_before > 0:
            name = f"{name} (Phase {same_type_before + 1})"

        try:
            commit_type = CommitType(dominant)
        except ValueError:
            commit_type = CommitType.UNKNOWN

        # Normalize timestamps to UTC
        start_dt = phase["start"]
        end_dt = phase["end"]
        if start_dt.tzinfo is None:
            start_dt = start_dt.replace(tzinfo=timezone.utc)
        if end_dt.tzinfo is None:
            end_dt = end_dt.replace(tzinfo=timezone.utc)

        duration = max(1, (end_dt - start_dt).days)

        result.append(DevelopmentPhase(
            phase_id=f"phase_{i + 1}",
            name=name,
            start_date=start_dt,
            end_date=end_dt,
            dominant_type=commit_type,
            commit_count=total,
            total_insertions=insertions,
            total_deletions=deletions,
            duration_days=duration,
            description=f"{total} commits focused on {name.lower()}",
        ))

    return result