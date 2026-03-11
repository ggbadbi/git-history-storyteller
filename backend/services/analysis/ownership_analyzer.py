# backend/services/analysis/ownership_analyzer.py
# Determines which contributor owns which files/directories.
# Git-of-Theseus inspired: ownership = lines added per author per file.
# Computes bus factor risk per directory.
# Also populates active_phases per contributor from phase data.

from collections import defaultdict
from models.schemas import CommitData, OwnershipZone, ContributorSummary
from utils.logger import get_logger

logger = get_logger(__name__)

BUS_FACTOR_THRESHOLD = 0.80  # >80% owned by one person = risk


def analyze_ownership(
    commits: list[CommitData],
    contributors: list[ContributorSummary],
    phases: list = None,        # ← NEW: pass phases in so we can compute active_phases
) -> tuple[list[OwnershipZone], list[ContributorSummary]]:
    """
    Computes file ownership and enriches contributor summaries with:
      - primary_directories  (which dirs they own)
      - bus_factor_risk      (do they solo-own a critical dir)
      - active_phases        (which development phases they were active in)

    Args:
        commits:      Full commit list with file-level data
        contributors: Contributor summaries built in analyze.py
        phases:       DevelopmentPhase list from phase_detector (optional)
    Returns:
        Tuple of (ownership_zones, enriched_contributors)
    """
    logger.info("Analyzing code ownership...")

    # ── 1. Build directory-level ownership map ────────────────────────────────
    # {directory: {author_name: lines_added}}
    dir_ownership: dict[str, dict[str, int]] = defaultdict(lambda: defaultdict(int))

    for commit in commits:
        for mf in commit.modified_files:
            if not mf.filename:
                continue
            parts = mf.filename.replace("\\", "/").split("/")
            directory = parts[0] if len(parts) > 1 else "root"
            dir_ownership[directory][commit.author_name] += (mf.added_lines or 0)

    # ── 2. Build OwnershipZone objects ────────────────────────────────────────
    zones: list[OwnershipZone] = []
    for directory, author_lines in dir_ownership.items():
        total_lines = sum(author_lines.values())
        if total_lines == 0:
            continue

        primary_owner = max(author_lines, key=author_lines.get)
        ownership_pct = author_lines[primary_owner] / total_lines
        contributor_count = len(author_lines)
        bus_risk = (ownership_pct > BUS_FACTOR_THRESHOLD and contributor_count == 1)

        zones.append(OwnershipZone(
            directory=directory,
            primary_owner=primary_owner,
            ownership_percentage=round(ownership_pct * 100, 1),
            contributor_count=contributor_count,
            bus_factor_risk=bus_risk,
        ))

    zones.sort(key=lambda z: z.ownership_percentage, reverse=True)
    logger.info(f"Computed {len(zones)} ownership zones")

    # ── 3. Build per-author active-phase map from phase data ──────────────────
    # {author_name: set of phase names they committed in}
    author_phase_names: dict[str, set[str]] = defaultdict(set)

    if phases:
        # Build a quick timestamp → phase lookup
        # Each phase has start_date / end_date and a contributors list already
        for phase in phases:
            phase_name = getattr(phase, 'name', None) or getattr(phase, 'phase_id', 'Unknown')
            phase_contributors = getattr(phase, 'contributors', []) or []
            for author in phase_contributors:
                author_phase_names[author].add(phase_name)

    # Fallback: if phases had no contributors list, derive from commit timestamps
    if not any(author_phase_names.values()) and phases:
        # Build sorted list of (timestamp_str, author_name)
        commit_times = []
        for commit in commits:
            ts = str(getattr(commit, 'timestamp', '') or '')
            if ts:
                commit_times.append((ts, commit.author_name))

        for phase in phases:
            start = str(getattr(phase, 'start_date', '') or '')
            end   = str(getattr(phase, 'end_date',   '') or '')
            phase_name = getattr(phase, 'name', None) or getattr(phase, 'phase_id', 'Phase')
            if not start or not end:
                continue
            for ts, author in commit_times:
                if start <= ts <= end:
                    author_phase_names[author].add(phase_name)

    # ── 4. Enrich ContributorSummary objects ──────────────────────────────────
    for contributor in contributors:
        name = contributor.name

        # primary_directories — top 5 dirs this contributor owns
        contributor.primary_directories = [
            z.directory for z in zones if z.primary_owner == name
        ][:5]

        # bus_factor_risk — do they solo-own any risky zone?
        contributor.bus_factor_risk = any(
            z.bus_factor_risk and z.primary_owner == name for z in zones
        )

        # active_phases — sorted list of phase names they were active in
        contributor.active_phases = sorted(author_phase_names.get(name, []))

    logger.info(
        f"Enriched {len(contributors)} contributors "
        f"(ownership zones: {len(zones)}, phases mapped: {len(author_phase_names)})"
    )
    return zones, contributors