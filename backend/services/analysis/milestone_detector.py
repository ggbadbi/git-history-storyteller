# backend/services/analysis/milestone_detector.py
# Auto-detects 11 types of pivotal moments in the repository history.

import re
from datetime import timedelta
from collections import defaultdict
from models.schemas import CommitData, MilestoneEvent, MilestoneType
from utils.logger import get_logger

logger = get_logger(__name__)

SEMVER_RE = re.compile(r"^v?\d+\.\d+(\.\d+)?", re.I)

TEST_FILE_SIGNALS = ["test/", "tests/", "__tests__/", "spec/", ".test.", "_test."]
CI_FILE_SIGNALS = [".github/workflows", ".travis.yml", "Jenkinsfile", ".circleci", "azure-pipelines"]
DEP_FILES = ["requirements.txt", "package.json", "go.mod", "Cargo.toml", "pom.xml", "Pipfile.lock"]


def detect_milestones(commits: list[CommitData]) -> list[MilestoneEvent]:
    """
    Runs all milestone detectors and returns sorted list of milestones.
    """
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

    milestones.sort(key=lambda m: m.date)
    logger.info(f"Detected {len(milestones)} milestones")
    return milestones


def _detect_project_birth(commits):
    c = commits[0]
    return [MilestoneEvent(
        milestone_type=MilestoneType.PROJECT_BIRTH,
        date=c.timestamp,
        commit_sha=c.sha,
        title="Project Created",
        description=f"Repository initialized by {c.author_name}. "
                    f"First commit: \"{c.message[:80]}\"",
        impact="The beginning of the project's journey.",
    )]


def _detect_first_release(commits):
    for c in commits:
        for tag in c.tags:
            if SEMVER_RE.match(tag):
                return [MilestoneEvent(
                    milestone_type=MilestoneType.FIRST_RELEASE,
                    date=c.timestamp,
                    commit_sha=c.sha,
                    title=f"First Release: {tag}",
                    description=f"First versioned release tagged as '{tag}' by {c.author_name}.",
                    impact="Marks the project's first stable public version.",
                )]
    return []


def _detect_test_suite(commits):
    for c in commits:
        files = [mf.filename.lower() for mf in c.modified_files]
        paths = [(mf.new_path or mf.filename or "").lower() for mf in c.modified_files]
        all_files = files + paths
        if any(sig in f for f in all_files for sig in TEST_FILE_SIGNALS):
            return [MilestoneEvent(
                milestone_type=MilestoneType.TEST_SUITE_INTRODUCED,
                date=c.timestamp,
                commit_sha=c.sha,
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
                date=c.timestamp,
                commit_sha=c.sha,
                title="CI/CD Pipeline Introduced",
                description=f"Continuous integration configured by {c.author_name}.",
                impact="Automated builds and tests now run on every commit.",
            )]
    return []


def _detect_docs_established(commits):
    for c in commits:
        files = [mf.filename.lower() for mf in c.modified_files]
        is_docs = any("readme" in f or ".md" in f or "docs/" in f for f in files)
        if is_docs and c.insertions > 100:
            return [MilestoneEvent(
                milestone_type=MilestoneType.DOCS_ESTABLISHED,
                date=c.timestamp,
                commit_sha=c.sha,
                title="Documentation Established",
                description=f"Substantial documentation added by {c.author_name} "
                            f"({c.insertions} lines).",
                impact="Project becomes accessible to new contributors.",
            )]
    return []


def _detect_major_refactors(commits):
    milestones = []
    for c in commits:
        if c.insertions > 500 and c.deletions > 500 and c.files_changed > 10:
            milestones.append(MilestoneEvent(
                milestone_type=MilestoneType.MAJOR_REFACTOR,
                date=c.timestamp,
                commit_sha=c.sha,
                title="Major Code Refactor",
                description=f"{c.author_name} made sweeping changes: "
                            f"+{c.insertions}/-{c.deletions} lines across {c.files_changed} files. "
                            f"\"{c.message[:80]}\"",
                impact="Significant architectural restructuring of the codebase.",
            ))
    return milestones[:3]  # Cap at 3


def _detect_contributor_surges(commits):
    milestones = []
    weekly = defaultdict(set)
    for c in commits:
        week = c.timestamp.isocalendar()[:2]
        weekly[week].add(c.author_name)

    weeks = sorted(weekly.keys())
    for i in range(4, len(weeks)):
        recent = len(weekly[weeks[i]])
        avg_prev = sum(len(weekly[weeks[j]]) for j in range(i-4, i)) / 4
        if avg_prev > 0 and recent > avg_prev * 2 and recent > 3:
            surge_commits = [
                c for c in commits
                if c.timestamp.isocalendar()[:2] == weeks[i]
            ]
            if surge_commits:
                milestones.append(MilestoneEvent(
                    milestone_type=MilestoneType.CONTRIBUTOR_SURGE,
                    date=surge_commits[0].timestamp,
                    commit_sha=surge_commits[0].sha,
                    title=f"Contributor Surge: {recent} Active Contributors",
                    description=f"Week saw {recent} active contributors — "
                                f"more than double the recent average of {avg_prev:.0f}.",
                    impact="Significant community interest or coordinated development sprint.",
                ))
    return milestones[:2]


def _detect_dependency_overhaul(commits):
    milestones = []
    for c in commits:
        dep_files = [
            mf for mf in c.modified_files
            if any(dep.lower() in (mf.filename or "").lower() for dep in DEP_FILES)
        ]
        if len(dep_files) >= 2 and c.insertions + c.deletions > 50:
            milestones.append(MilestoneEvent(
                milestone_type=MilestoneType.DEPENDENCY_OVERHAUL,
                date=c.timestamp,
                commit_sha=c.sha,
                title="Dependency Overhaul",
                description=f"{c.author_name} updated {len(dep_files)} dependency files. "
                            f"\"{c.message[:80]}\"",
                impact="Major update to project dependencies and build requirements.",
            ))
    return milestones[:2]


def _detect_release_milestones(commits):
    milestones = []
    seen_first = False
    for c in commits:
        for tag in c.tags:
            if SEMVER_RE.match(tag):
                if not seen_first:
                    seen_first = True
                    continue  # Skip — already captured in first_release
                milestones.append(MilestoneEvent(
                    milestone_type=MilestoneType.RELEASE_MILESTONE,
                    date=c.timestamp,
                    commit_sha=c.sha,
                    title=f"Release: {tag}",
                    description=f"Version {tag} released by {c.author_name}.",
                    impact=f"New stable version available to users.",
                ))
    return milestones


def _detect_bus_factor_risk(commits):
    author_counts = defaultdict(int)
    for c in commits:
        author_counts[c.author_name] += 1

    total = len(commits)
    for author, count in author_counts.items():
        if count / total > 0.80 and total > 20:
            return [MilestoneEvent(
                milestone_type=MilestoneType.BUS_FACTOR_RISK,
                date=commits[-1].timestamp,
                commit_sha=None,
                title=f"Bus Factor Risk: {author}",
                description=f"{author} authored {count}/{total} commits ({count/total*100:.0f}%). "
                            f"Single point of failure risk.",
                impact="Project sustainability depends heavily on one contributor.",
            )]
    return []