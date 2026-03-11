# backend/services/pydriller_service.py
import os
import re
from pathlib import Path
from datetime import datetime, timezone
from collections import defaultdict

from pydriller import Repository
from config import TEMP_DIR, MAX_COMMITS, CLONE_TIMEOUT
from models.schemas import (
    CommitData, ModifiedFileData, ContributorSummary,
    TagData, IngestResponse, ChangeType,
)
from utils.logger import get_logger
from utils.repo_cleaner import cleanup_repo
from utils.sampling import sample_commits

logger = get_logger(__name__)

SEMVER_PATTERN = re.compile(
    r"^v?\d+\.\d+(\.\d+)?([.\-]?(alpha|beta|rc|pre)\d*)?$",
    re.IGNORECASE
)


def extract_repo_data(repo_url: str) -> IngestResponse:
    logger.info(f"Starting ingestion for: {repo_url}")
    repo_name = _extract_repo_name(repo_url)
    logger.info(f"Repo name: {repo_name}")

    commits_raw = []
    tags_found = []
    author_stats = defaultdict(lambda: {
        "commit_count": 0, "insertions": 0, "deletions": 0,
        "first_commit": None, "last_commit": None, "email": "",
    })

    try:
        logger.info("Traversing commits with PyDriller...")

        repo_iter = Repository(
            repo_url,
            order="date-order",
            only_no_merge=False,
            include_refs=True,
            include_remotes=False,
            histogram_diff=False,
        )

        commit_count = 0

        for commit in repo_iter.traverse_commits():
            commit_count += 1

            if commit_count % 100 == 0:
                logger.info(f"Processed {commit_count} commits...")

            # ── Extract modified files ────────────────────────────────────
            modified_files = []
            for mf in commit.modified_files:
                try:
                    change_type = _map_change_type(str(mf.change_type))

                    # Safe complexity extraction
                    try:
                        complexity = mf.complexity
                    except Exception:
                        complexity = None

                    try:
                        nloc = mf.nloc
                    except Exception:
                        nloc = None

                    try:
                        token_count = mf.token_count
                    except Exception:
                        token_count = None

                    modified_files.append(ModifiedFileData(
                        filename=mf.filename or "",
                        old_path=mf.old_path,
                        new_path=mf.new_path,
                        change_type=change_type,
                        added_lines=mf.added_lines or 0,
                        deleted_lines=mf.deleted_lines or 0,
                        complexity=complexity,
                        nloc=nloc,
                        token_count=token_count,
                    ))
                except Exception as e:
                    logger.debug(f"Skipping file in commit {commit.hash[:7]}: {e}")
                    continue

            # ── Extract tags ──────────────────────────────────────────────
            commit_tags = []
            try:
                if hasattr(commit, 'tags'):
                    commit_tags = list(commit.tags) if commit.tags else []
            except Exception:
                commit_tags = []

            # ── Normalize timestamp ───────────────────────────────────────
            timestamp = commit.author_date
            if timestamp and timestamp.tzinfo is None:
                timestamp = timestamp.replace(tzinfo=timezone.utc)

            # ── Safe DMM metrics ──────────────────────────────────────────
            try:
                dmm_size = commit.dmm_unit_size
            except Exception:
                dmm_size = None
            try:
                dmm_complexity = commit.dmm_unit_complexity
            except Exception:
                dmm_complexity = None
            try:
                dmm_interfacing = commit.dmm_unit_interfacing
            except Exception:
                dmm_interfacing = None

            # ── Build CommitData ──────────────────────────────────────────
            commit_data = CommitData(
                sha=commit.hash,
                short_sha=commit.hash[:7],
                author_name=commit.author.name or "Unknown",
                author_email=commit.author.email or "",
                timestamp=timestamp or datetime.now(timezone.utc),
                message=commit.msg or "",
                is_merge=commit.merge,
                in_main_branch=commit.in_main_branch,
                insertions=commit.insertions or 0,
                deletions=commit.deletions or 0,
                files_changed=commit.files or 0,
                modified_files=modified_files,
                branches=list(commit.branches) if commit.branches else [],
                tags=commit_tags,
                dmm_unit_size=dmm_size,
                dmm_unit_complexity=dmm_complexity,
                dmm_unit_interfacing=dmm_interfacing,
            )
            commits_raw.append(commit_data)

            # ── Update author stats ───────────────────────────────────────
            author_key = commit.author.email or commit.author.name
            stats = author_stats[author_key]
            stats["commit_count"] += 1
            stats["insertions"] += commit.insertions or 0
            stats["deletions"] += commit.deletions or 0
            stats["email"] = commit.author.email or ""
            stats["name"] = commit.author.name or "Unknown"
            if stats["first_commit"] is None:
                stats["first_commit"] = timestamp
            stats["last_commit"] = timestamp

            # ── Collect tags ──────────────────────────────────────────────
            for tag_name in commit_tags:
                tags_found.append(TagData(
                    name=tag_name,
                    commit_sha=commit.hash,
                    date=timestamp,
                    is_release=bool(SEMVER_PATTERN.match(tag_name)),
                ))

        logger.info(f"PyDriller traversal complete: {commit_count} commits found")

    except Exception as e:
        logger.error(f"PyDriller failed for {repo_url}: {e}", exc_info=True)
        raise RuntimeError(
            f"Failed to process repository '{repo_url}'. "
            f"Make sure it is public and accessible. Error: {str(e)}"
        )

    if not commits_raw:
        raise ValueError(
            f"No commits found in repository '{repo_url}'. "
            "The repository may be empty or inaccessible."
        )

    # Sort chronologically
    commits_raw.sort(key=lambda c: c.timestamp)

    # Sample if too large
    if len(commits_raw) > MAX_COMMITS:
        commits_raw = sample_commits(commits_raw, MAX_COMMITS)

    # Build contributors
    contributors = []
    for author_key, stats in author_stats.items():
        contributors.append(ContributorSummary(
            name=stats.get("name", "Unknown"),
            email=stats.get("email", ""),
            commit_count=stats["commit_count"],
            insertions=stats["insertions"],
            deletions=stats["deletions"],
            first_commit=stats["first_commit"],
            last_commit=stats["last_commit"],
        ))
    contributors.sort(key=lambda c: c.commit_count, reverse=True)

    total = len(commits_raw)
    if contributors:
        if contributors[0].commit_count / max(total, 1) > 0.30:
            contributors[0].is_core_maintainer = True

    first_date = commits_raw[0].timestamp
    last_date = commits_raw[-1].timestamp
    default_branch = _detect_default_branch(commits_raw)

    all_branches = set()
    for c in commits_raw:
        all_branches.update(c.branches)
    branches_list = sorted(list(all_branches))

    logger.info(
        f"Ingestion complete: {len(commits_raw)} commits, "
        f"{len(contributors)} contributors, "
        f"{len(tags_found)} tags, "
        f"{len(branches_list)} branches"
    )

    return IngestResponse(
        repo_name=repo_name,
        default_branch=default_branch,
        total_commits=len(commits_raw),
        date_range={
            "first": first_date.isoformat(),
            "last": last_date.isoformat(),
        },
        branches=branches_list,
        tags=tags_found,
        contributors=contributors,
        commits=commits_raw,
        status="success",
        message=f"Successfully extracted {len(commits_raw)} commits",
    )


def _extract_repo_name(repo_url: str) -> str:
    url = repo_url.rstrip("/")
    if url.endswith(".git"):
        url = url[:-4]
    return url.split("/")[-1]


def _map_change_type(change_type_str: str) -> ChangeType:
    mapping = {
        "ModificationType.ADD": ChangeType.ADD,
        "ModificationType.DELETE": ChangeType.DELETE,
        "ModificationType.MODIFY": ChangeType.MODIFY,
        "ModificationType.RENAME": ChangeType.RENAME,
        "ModificationType.COPY": ChangeType.COPY,
        "ADD": ChangeType.ADD,
        "DELETE": ChangeType.DELETE,
        "MODIFY": ChangeType.MODIFY,
        "RENAME": ChangeType.RENAME,
        "COPY": ChangeType.COPY,
    }
    return mapping.get(change_type_str, ChangeType.UNKNOWN)


def _detect_default_branch(commits: list) -> str:
    branch_counts = defaultdict(int)
    for commit in commits:
        for branch in commit.branches:
            branch_counts[branch] += 1
    if "main" in branch_counts:
        return "main"
    if "master" in branch_counts:
        return "master"
    if branch_counts:
        return max(branch_counts, key=branch_counts.get)
    return "main"




## Also update .env

MAX_COMMITS=500