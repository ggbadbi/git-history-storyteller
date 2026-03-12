# backend/services/analysis_service.py
# Orchestrator that runs all 9 analysis engines in the correct order.

from collections import defaultdict
from datetime import timedelta

from models.schemas import (
    AnalyzeRequest, AnalysisResult,
    CommitTypeDistribution, WeeklyActivity,
    TimelineEvent, CommitType,
)
from services.analysis.commit_classifier  import classify_commits
from services.analysis.phase_detector     import detect_phases
from services.analysis.milestone_detector import detect_milestones
from services.analysis.hotspot_analyzer   import analyze_hotspots
from services.analysis.cochange_detector  import detect_cochanges
from services.analysis.ownership_analyzer import analyze_ownership
from services.analysis.complexity_analyzer import analyze_complexity_trend
from services.analysis.nlp_analyzer       import analyze_commit_messages
from services.analysis.graph_analyzer     import analyze_coupling_graph
from utils.logger import get_logger

logger = get_logger(__name__)

TIMELINE_COLORS = {
    "phase": "#58a6ff",
    "milestone": "#f0883e",
    "release": "#3fb950",
    "contributor": "#bc8cff",
}


def run_full_analysis(request: AnalyzeRequest) -> AnalysisResult:
    logger.info(f"Starting full analysis for {request.repo_name}")
    logger.info(f"Total commits to analyze: {len(request.commits)}")

    commits = request.commits

    logger.info("Step 1/9: Classifying commits...")
    commits = classify_commits(commits)

    logger.info("Step 2/9: Detecting phases...")
    phases = detect_phases(commits)

    logger.info("Step 3/9: Detecting milestones...")
    milestones = detect_milestones(commits)

    logger.info("Step 4/9: Analyzing hotspots...")
    hotspots = analyze_hotspots(commits)

    logger.info("Step 5/9: Detecting co-changes...")
    co_change_pairs = detect_cochanges(commits)

    logger.info("Step 6/9: Analyzing ownership...")
    ownership_zones, enriched_contributors = analyze_ownership(
        commits, request.contributors, phases=phases  # ✅ phases passed so active_phases is filled
    )

    logger.info("Step 7/9: Computing complexity trends...")
    complexity_trend = analyze_complexity_trend(commits)

    logger.info("Step 8/9: Running NLP analysis...")
    nlp_insights = analyze_commit_messages(commits)

    logger.info("Step 9/9: Building coupling graph...")
    graph_insights = analyze_coupling_graph(co_change_pairs)

    weekly_activity = _build_weekly_activity(commits)
    type_dist = _build_type_distribution(commits)
    timeline_events = _build_timeline_events(phases, milestones)
    date_range = {
        "first": commits[0].timestamp.isoformat() if commits else "",
        "last":  commits[-1].timestamp.isoformat() if commits else "",
    }

    logger.info(f"Analysis complete — phases:{len(phases)}, milestones:{len(milestones)}, "
                f"hotspots:{len(hotspots)}, contributors:{len(enriched_contributors)}")

    return AnalysisResult(
        repo_name=request.repo_name,
        total_commits=len(commits),
        date_range=date_range,
        phases=phases,
        milestones=milestones,
        hotspots=hotspots,
        co_change_pairs=co_change_pairs,
        ownership_zones=ownership_zones,
        contributors=enriched_contributors,
        type_distribution=type_dist,
        weekly_activity=weekly_activity,
        timeline_events=timeline_events,
        complexity_trend=complexity_trend,
        status="success",
    )


def _build_type_distribution(commits) -> CommitTypeDistribution:
    counts: dict[str, int] = defaultdict(int)
    for c in commits:
        if c.commit_type:
            counts[c.commit_type.value] += 1
    return CommitTypeDistribution(
        feat=counts.get("feat", 0),     fix=counts.get("fix", 0),
        refactor=counts.get("refactor", 0), test=counts.get("test", 0),
        docs=counts.get("docs", 0),     chore=counts.get("chore", 0),
        infra=counts.get("infra", 0),   deps=counts.get("deps", 0),
        perf=counts.get("perf", 0),     security=counts.get("security", 0),
        unknown=counts.get("unknown", 0),
    )


def _build_weekly_activity(commits) -> list:
    if not commits:
        return []
    weekly: dict = defaultdict(lambda: {
        "commits": 0, "contributors": set(),
        "insertions": 0, "deletions": 0, "types": defaultdict(int)
    })
    for c in commits:
        week_start = (c.timestamp - timedelta(days=c.timestamp.weekday())).replace(
            hour=0, minute=0, second=0, microsecond=0)
        key = week_start.isoformat()
        weekly[key]["commits"] += 1
        weekly[key]["contributors"].add(c.author_name)
        weekly[key]["insertions"] += c.insertions
        weekly[key]["deletions"] += c.deletions
        if c.commit_type:
            weekly[key]["types"][c.commit_type.value] += 1

    from datetime import datetime
    result = []
    for key in sorted(weekly.keys()):
        d = weekly[key]
        types = d["types"]
        dominant = max(types, key=types.get) if types else "unknown"
        result.append(WeeklyActivity(
            week_start=datetime.fromisoformat(key),
            commit_count=d["commits"],
            contributors=len(d["contributors"]),
            insertions=d["insertions"],
            deletions=d["deletions"],
            dominant_type=CommitType(dominant) if dominant in CommitType._value2member_map_ else None,
        ))
    return result


def _build_timeline_events(phases, milestones) -> list:
    events = []
    for phase in phases:
        events.append(TimelineEvent(
            date=phase.start_date,
            event_type="phase",
            title=f"Phase {phase.phase_id}: {phase.name}",
            description=phase.description,
            color=TIMELINE_COLORS["phase"],
            phase_id=phase.phase_id,
        ))
    for m in milestones:
        is_release = "release" in m.milestone_type.value
        events.append(TimelineEvent(
            date=m.date,
            event_type="release" if is_release else "milestone",
            title=m.title,
            description=m.description,
            color=TIMELINE_COLORS["release"] if is_release else TIMELINE_COLORS["milestone"],
            commit_sha=m.commit_sha,
        ))
    events.sort(key=lambda e: e.date)
    return events