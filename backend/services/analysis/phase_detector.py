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
    "perf":     "Performance Optimization",
    "security": "Security Hardening",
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
        window_commits = [c for c in commits if current <= c.timestamp < window_end]
        if window_commits:
            type_counts = defaultdict(int)
            for c in window_commits:
                t = c.commit_type.value if hasattr(c.commit_type, 'value') else str(c.commit_type)
                type_counts[t] += 1
            dominant = max(type_counts, key=type_counts.get) if type_counts else "unknown"
            total = len(window_commits)
            windows.append({
                "start": current, "end": window_end,
                "commits": window_commits, "dominant_type": dominant,
                "dominance": type_counts[dominant] / total if total else 0,
                "type_counts": dict(type_counts), "commit_count": total,
            })
        current = window_end
    return windows


def _has_release_tag(commits, start, end):
    return any(start <= c.timestamp <= end and c.tags for c in commits)


def _detect_boundaries(windows, commits):
    if not windows:
        return []
    phases = []
    current_phase_start = windows[0]["start"]
    current_type = windows[0]["dominant_type"]
    phase_windows = [windows[0]]
    for i in range(1, len(windows)):
        curr, prev = windows[i], windows[i - 1]
        type_changed = curr["dominant_type"] != current_type
        activity_spike = prev["commit_count"] > 0 and curr["commit_count"] > prev["commit_count"] * 2.5
        has_tag = _has_release_tag(commits, prev["end"], curr["start"])
        if type_changed or activity_spike or has_tag:
            phases.append({"start": current_phase_start, "end": prev["end"],
                           "dominant_type": current_type, "windows": phase_windows})
            current_phase_start = curr["start"]
            current_type = curr["dominant_type"]
            phase_windows = [curr]
        else:
            phase_windows.append(curr)
    phases.append({"start": current_phase_start, "end": windows[-1]["end"],
                   "dominant_type": current_type, "windows": phase_windows})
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
        # Collect all commits for this phase
        all_commits = [c for w in phase["windows"] for c in w["commits"]]
        total = len(all_commits)
        dominant = phase["dominant_type"]
        name = PHASE_NAMES.get(dominant, "General Development")

        # Disambiguate duplicate phase names
        same_before = sum(
            1 for p in result
            if (p.dominant_type.value if hasattr(p.dominant_type, 'value') else p.dominant_type) == dominant
        )
        if same_before > 0:
            name = f"{name} (Phase {same_before + 1})"

        try:
            commit_type = CommitType(dominant)
        except ValueError:
            commit_type = CommitType.UNKNOWN

        start_dt = phase["start"]
        end_dt = phase["end"]
        if start_dt.tzinfo is None:
            start_dt = start_dt.replace(tzinfo=timezone.utc)
        if end_dt.tzinfo is None:
            end_dt = end_dt.replace(tzinfo=timezone.utc)

        # ── contributors: all unique authors in this phase ────────────────────
        contributors = sorted({c.author_name for c in all_commits})

        # ── top_files_changed: 5 most frequently touched files ────────────────
        file_counts: dict[str, int] = defaultdict(int)
        for c in all_commits:
            for mf in c.modified_files:
                fname = mf.filename or mf.new_path or ""
                if fname:
                    file_counts[fname] += 1
        top_files = sorted(file_counts, key=file_counts.get, reverse=True)[:5]

        # ── avg_complexity_delta: mean cyclomatic complexity of modified files ─
        complexities = [
            mf.complexity for c in all_commits
            for mf in c.modified_files if mf.complexity is not None
        ]
        avg_complexity = round(sum(complexities) / len(complexities), 2) if complexities else 0.0

        # ── notable_commit_shas: top 3 commits by lines changed ───────────────
        notable_shas = [
            c.sha for c in sorted(all_commits,
                                  key=lambda c: c.insertions + c.deletions,
                                  reverse=True)[:3]
        ]

        result.append(DevelopmentPhase(
            phase_id=f"phase_{i + 1}",
            name=name,
            start_date=start_dt,
            end_date=end_dt,
            dominant_type=commit_type,
            commit_count=total,
            total_insertions=sum(c.insertions for c in all_commits),
            total_deletions=sum(c.deletions for c in all_commits),
            duration_days=max(1, (end_dt - start_dt).days),
            description=f"{total} commits focused on {name.lower()} "
                        f"by {len(contributors)} contributor(s).",
            contributors=contributors,            # ✅ was empty
            top_files_changed=top_files,          # ✅ was empty
            avg_complexity_delta=avg_complexity,  # ✅ was 0.0
            notable_commit_shas=notable_shas,     # ✅ was empty
        ))
    return result