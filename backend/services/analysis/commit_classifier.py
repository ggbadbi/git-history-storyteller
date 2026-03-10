# backend/services/analysis/commit_classifier.py
# Classifies each commit into a type (feat/fix/refactor/test/docs/etc.)
# Uses conventional commit prefixes first, then keyword heuristics.
# Must run before all other analyzers - everything depends on commit types.

import re
from models.schemas import CommitData, CommitType
from utils.logger import get_logger

logger = get_logger(__name__)

# Conventional commit prefix patterns
CONVENTIONAL_PATTERNS = [
    (re.compile(r"^feat(\(.+\))?[!]?\s*:", re.I), CommitType.FEAT),
    (re.compile(r"^fix(\(.+\))?[!]?\s*:", re.I), CommitType.FIX),
    (re.compile(r"^refactor(\(.+\))?[!]?\s*:", re.I), CommitType.REFACTOR),
    (re.compile(r"^test(\(.+\))?[!]?\s*:", re.I), CommitType.TEST),
    (re.compile(r"^docs(\(.+\))?[!]?\s*:", re.I), CommitType.DOCS),
    (re.compile(r"^chore(\(.+\))?[!]?\s*:", re.I), CommitType.CHORE),
    (re.compile(r"^ci(\(.+\))?[!]?\s*:", re.I), CommitType.INFRA),
    (re.compile(r"^build(\(.+\))?[!]?\s*:", re.I), CommitType.INFRA),
    (re.compile(r"^perf(\(.+\))?[!]?\s*:", re.I), CommitType.PERF),
    (re.compile(r"^security(\(.+\))?[!]?\s*:", re.I), CommitType.SECURITY),
    (re.compile(r"^dep(s|endencies)?(\(.+\))?[!]?\s*:", re.I), CommitType.DEPS),
]

# Keyword heuristics for commit messages
KEYWORD_PATTERNS = [
    (["security", "vulnerability", "cve", "sanitize", "xss", "injection"], CommitType.SECURITY),
    (["fix", "bug", "issue", "crash", "error", "resolve", "close #", "hotfix", "patch"], CommitType.FIX),
    (["refactor", "restructure", "reorganize", "cleanup", "clean up", "rework", "rewrite"], CommitType.REFACTOR),
    (["test", "spec", "unittest", "pytest", "coverage", "assert"], CommitType.TEST),
    (["doc", "readme", "changelog", "comment", "docstring", "license"], CommitType.DOCS),
    (["docker", "dockerfile", "ci/cd", "github action", "workflow", "jenkins", "travis", "makefile"], CommitType.INFRA),
    (["upgrade", "bump", "update dependency", "requirements", "package.json", "go.mod", "cargo"], CommitType.DEPS),
    (["optimize", "performance", "speed", "cache", "lazy", "faster", "slower", "memory"], CommitType.PERF),
    (["add", "implement", "introduce", "create", "new", "feature", "support"], CommitType.FEAT),
]

# File path signals for classification
FILE_PATH_SIGNALS = {
    CommitType.TEST: ["test/", "tests/", "__tests__/", "spec/", ".test.", "_test.", "_spec."],
    CommitType.DOCS: ["docs/", "doc/", "README", ".md", "CHANGELOG", "LICENSE"],
    CommitType.INFRA: [".github/", "Dockerfile", "docker-compose", ".travis", "Makefile", ".sh", "Jenkinsfile"],
    CommitType.DEPS: ["requirements.txt", "package.json", "go.mod", "Cargo.toml", "pom.xml", "Pipfile"],
}


def classify_commits(commits: list[CommitData]) -> list[CommitData]:
    """
    Classifies every commit in the list and sets its commit_type field.

    Args:
        commits: List of CommitData from pydriller_service
    Returns:
        Same list with commit_type set on every commit
    """
    logger.info(f"Classifying {len(commits)} commits...")

    type_counts = {t: 0 for t in CommitType}

    for commit in commits:
        commit.commit_type = _classify_single(commit)
        type_counts[commit.commit_type] += 1

    logger.info("Classification complete:")
    for ctype, count in sorted(type_counts.items(), key=lambda x: -x[1]):
        if count > 0:
            logger.info(f"  {ctype.value}: {count}")

    return commits


def _classify_single(commit: CommitData) -> CommitType:
    """Classifies one commit using a priority hierarchy."""

    msg = commit.message.strip().lower()
    files = [mf.filename.lower() for mf in commit.modified_files]
    file_paths = [
        (mf.new_path or mf.filename or "").lower()
        for mf in commit.modified_files
    ]

    # 1. Conventional commit prefix (highest priority)
    for pattern, ctype in CONVENTIONAL_PATTERNS:
        if pattern.match(commit.message.strip()):
            return ctype

    # 2. File path signals
    all_paths = " ".join(file_paths + files)
    for ctype, signals in FILE_PATH_SIGNALS.items():
        if any(sig.lower() in all_paths for sig in signals):
            return ctype

    # 3. Keyword heuristics in message
    for keywords, ctype in KEYWORD_PATTERNS:
        if any(kw in msg for kw in keywords):
            return ctype

    # 4. Large change = likely refactor
    if commit.insertions + commit.deletions > 500 and commit.files_changed > 10:
        return CommitType.REFACTOR

    # 5. Merge commit = chore
    if commit.is_merge:
        return CommitType.CHORE

    return CommitType.UNKNOWN