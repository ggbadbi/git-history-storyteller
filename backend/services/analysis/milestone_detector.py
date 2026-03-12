# backend/services/analysis/milestone_detector.py
# Auto-detects all 12 MilestoneType values defined in schemas.py

import re
from collections import defaultdict
from models.schemas import CommitData, MilestoneEvent, MilestoneType
from utils.logger import get_logger

logger = get_logger(__name__)

SEMVER_RE = re.compile(r"^v?\d+\.\d+(\.\d+)?", re.I)
TEST_FILE_SIGNALS = ["test/", "tests/", "__tests__/", "spec/", ".test.", "_test."]
CI_FILE_SIGNALS = [".github/workflows", ".travis.yml", "jenkinsfile", ".circleci", "azure-pipelines"]
DEP_FILES = ["requirements.txt", "package.json", "go.mod", "cargo.toml", "pom.xml", "pipfile.lock"]


def detect_milestones(commits: list[CommitData]) -> list[MilestoneEvent]:
    if not commits:
        return []
    logger.info("Detecting milestones...")
    milestones = []
    milestones += _detect_project_birth(commits)
    milestones += _detect_first_release(commits)
    milestones += _detect_test_suite(commits)
    milestones += _detect_ci_introduction(commits)
    milestones += _detect_docs_established(commits)
    milestones += _detect_major_refactors(commits)
    milestones += _detect_contributor_surges(commits)
    milestones += _detect_dependency_overhaul(commits)
    milestones += _detect_release_milestones(commits)
    milestones += _detect_bus_factor_risk(commits)
    milestones += _detect_complexity_spike(commits)   # ✅ was missing
    milestones += _detect_codebase_peak(commits)      # ✅ was missing
    milestones.sort(key=lambda m: m.date)
    logger.info(f"Detected {len(milestones)} milestones")
    return milestones


def _detect_project_birth(commits):
    c = commits[0]
    return [MilestoneEvent(
        milestone_type=MilestoneType.PROJECT_BIRTH,
        date=c.timestamp, commit_sha=c.sha,
        title="Project Created",
        description=f"Repository initialized by {c.author_name}. "
                    f"First commit: \"{c.message[:80]}\"",
        impact="The beginning of the project's journey.",
    )]


def _detect_first_release(commits):
    for c in commits:
        for tag in (c.tags or []):
            if SEMVER_RE.match(tag):
                return [MilestoneEvent(
                    milestone_type=MilestoneType.FIRST_RELEASE,
                    date=c.timestamp, commit_sha=c.sha,
                    title=f"First Release: {tag}",
                    description=f"First versioned release tagged as '{tag}' by {c.author_name}.",
                    impact="Marks the project's first stable public version.",
                )]
    return []


def _detect_test_suite(commits):
    for c in commits:
        all_files = [(mf.filename or mf.new_path or "").lower() for mf in c.modified_files]
        if any(sig in f for f in all_files for sig in TEST_FILE_SIGNALS):
            return [MilestoneEvent(
                milestone_type=MilestoneType.TEST_SUITE_INTRODUCED,
                date=c.timestamp, commit_sha=c.sha,
                title="Test Suite Introduced",
                description=f"First test files added by {c.author_name}: \"{c.message[:80]}\"",
                impact="Marks the beginning of automated quality assurance.",
            )]
    return []


def _detect_ci_introduction(commits):
    for c in commits:
        paths = [(mf.new_path or mf.filename or "").lower() for mf in c.modified_files]
        if any(sig.lower() in p for p in paths for sig in CI_FILE_SIGNALS):
            return [MilestoneEvent(
                milestone_type=MilestoneType.CI_INTRODUCED,
                date=c.timestamp, commit_sha=c.sha,
                title="CI/CD Pipeline Introduced",
                description=f"Continuous integration configured by {c.author_name}.",
                impact="Automated builds and tests now run on every commit.",
            )]
    return []


def _detect_docs_established(commits):
    for c in commits:
        files = [(mf.filename or "").lower() for mf in c.modified_files]
        if any("readme" in f or ".md" in f or "docs/" in f for f in files) and c.insertions > 100:
            return [MilestoneEvent(
                milestone_type=MilestoneType.DOCS_ESTABLISHED,
                date=c.timestamp, commit_sha=c.sha,
                title="Documentation Established",
                description=f"Substantial documentation added by {c.author_name} ({c.insertions} lines).",
                impact="Project becomes accessible to new contributors.",
            )]
    return []


def _detect_major_refactors(commits):
    results = []
    for c in commits:
        if c.insertions > 500 and c.deletions > 500 and c.files_changed > 10:
            results.append(MilestoneEvent(
                milestone_type=MilestoneType.MAJOR_REFACTOR,
                date=c.timestamp, commit_sha=c.sha,
                title="Major Code Refactor",
                description=f"{c.author_name} made sweeping changes: "
                            f"+{c.insertions}/-{c.deletions} lines across {c.files_changed} files. "
                            f"\"{c.message[:80]}\"",
                impact="Significant architectural restructuring of the codebase.",
            ))
    return results[:3]


def _detect_contributor_surges(commits):
    results = []
    weekly: dict = defaultdict(set)
    for c in commits:
        weekly[c.timestamp.isocalendar()[:2]].add(c.author_name)
    weeks = sorted(weekly.keys())
    for i in range(4, len(weeks)):
        recent = len(weekly[weeks[i]])
        avg_prev = sum(len(weekly[weeks[j]]) for j in range(i - 4, i)) / 4
        if avg_prev > 0 and recent > avg_prev * 2 and recent > 3:
            surge_commits = [c for c in commits if c.timestamp.isocalendar()[:2] == weeks[i]]
            if surge_commits:
                results.append(MilestoneEvent(
                    milestone_type=MilestoneType.CONTRIBUTOR_SURGE,
                    date=surge_commits[0].timestamp, commit_sha=surge_commits[0].sha,
                    title=f"Contributor Surge: {recent} Active Contributors",
                    description=f"Week saw {recent} active contributors — "
                                f"more than double the recent average of {avg_prev:.0f}.",
                    impact="Significant community interest or coordinated development sprint.",
                ))
    return results[:2]


def _detect_dependency_overhaul(commits):
    results = []
    for c in commits:
        dep_files = [mf for mf in c.modified_files
                     if any(dep.lower() in (mf.filename or "").lower() for dep in DEP_FILES)]
        if len(dep_files) >= 2 and c.insertions + c.deletions > 50:
            results.append(MilestoneEvent(
                milestone_type=MilestoneType.DEPENDENCY_OVERHAUL,
                date=c.timestamp, commit_sha=c.sha,
                title="Dependency Overhaul",
                description=f"{c.author_name} updated {len(dep_files)} dependency files. "
                            f"\"{c.message[:80]}\"",
                impact="Major update to project dependencies and build requirements.",
            ))
    return results[:2]


def _detect_release_milestones(commits):
    results = []
    seen_first = False
    for c in commits:
        for tag in (c.tags or []):
            if SEMVER_RE.match(tag):
                if not seen_first:
                    seen_first = True
                    continue
                results.append(MilestoneEvent(
                    milestone_type=MilestoneType.RELEASE_MILESTONE,
                    date=c.timestamp, commit_sha=c.sha,
                    title=f"Release: {tag}",
                    description=f"Version {tag} released by {c.author_name}.",
                    impact="New stable version available to users.",
                ))
    return results


def _detect_bus_factor_risk(commits):
    author_counts: dict[str, int] = defaultdict(int)
    for c in commits:
        author_counts[c.author_name] += 1
    total = len(commits)
    for author, count in author_counts.items():
        if count / total > 0.80 and total > 20:
            return [MilestoneEvent(
                milestone_type=MilestoneType.BUS_FACTOR_RISK,
                date=commits[-1].timestamp, commit_sha=None,
                title=f"Bus Factor Risk: {author}",
                description=f"{author} authored {count}/{total} commits "
                            f"({count / total * 100:.0f}%). Single point of failure risk.",
                impact="Project sustainability depends heavily on one contributor.",
            )]
    return []


def _detect_complexity_spike(commits):
    """Detects weeks where cyclomatic complexity spiked more than 2x the prior average."""
    results = []
    weekly_complexity: dict = defaultdict(list)
    for c in commits:
        for mf in c.modified_files:
            if mf.complexity is not None and mf.complexity > 0:
                weekly_complexity[c.timestamp.isocalendar()[:2]].append(mf.complexity)

    weeks = sorted(weekly_complexity.keys())
    for i in range(4, len(weeks)):
        curr_vals = weekly_complexity[weeks[i]]
        curr_avg = sum(curr_vals) / len(curr_vals) if curr_vals else 0
        prev_vals = [v for j in range(i - 4, i) for v in weekly_complexity[weeks[j]]]
        prev_avg = sum(prev_vals) / len(prev_vals) if prev_vals else 0
        if prev_avg > 0 and curr_avg > prev_avg * 2 and curr_avg > 10:
            spike_commits = [c for c in commits if c.timestamp.isocalendar()[:2] == weeks[i]]
            if spike_commits:
                results.append(MilestoneEvent(
                    milestone_type=MilestoneType.COMPLEXITY_SPIKE,
                    date=spike_commits[0].timestamp, commit_sha=spike_commits[0].sha,
                    title=f"Complexity Spike (avg {curr_avg:.1f})",
                    description=f"Code complexity spiked to {curr_avg:.1f} — "
                                f"more than double the prior average of {prev_avg:.1f}.",
                    impact="High-complexity code introduced; potential technical debt.",
                ))
    return results[:2]


def _detect_codebase_peak(commits):
    """Detects the single week with the highest line insertion count."""
    if not commits:
        return []
    weekly_ins: dict = defaultdict(int)
    weekly_rep: dict = {}
    for c in commits:
        key = c.timestamp.isocalendar()[:2]
        weekly_ins[key] += c.insertions
        weekly_rep[key] = c
    if not weekly_ins:
        return []
    peak_week = max(weekly_ins, key=weekly_ins.get)
    peak_ins = weekly_ins[peak_week]
    avg_ins = sum(weekly_ins.values()) / len(weekly_ins)
    if peak_ins < avg_ins * 3:
        return []   # Only report truly exceptional peaks
    rep = weekly_rep[peak_week]
    return [MilestoneEvent(
        milestone_type=MilestoneType.CODEBASE_PEAK,
        date=rep.timestamp, commit_sha=rep.sha,
        title=f"Codebase Growth Peak ({peak_ins:,} lines added)",
        description=f"Most productive week in project history: {peak_ins:,} lines added — "
                    f"{peak_ins / max(1, avg_ins):.1f}x the weekly average.",
        impact="Likely a major feature sprint or large-scale code import.",
    )]