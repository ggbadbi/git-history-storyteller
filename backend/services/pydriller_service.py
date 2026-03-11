# backend/services/pydriller_service.py
import os
import re
import shutil
import subprocess
import time
from pathlib import Path
from datetime import datetime, timezone
from typing import Optional
from pydriller import Repository
from config import TEMP_DIR, MAX_COMMITS
from utils.logger import get_logger

logger = get_logger(__name__)

COMPLEXITY_EXTENSIONS = {'.py'}

SKIP_EXTENSIONS = {
    '.png', '.jpg', '.jpeg', '.gif', '.ico', '.svg', '.webp',
    '.woff', '.woff2', '.ttf', '.eot',
    '.zip', '.tar', '.gz', '.lock', '.sum',
    '.min.js', '.min.css',
}

MAX_FILES_PER_COMMIT = 15

COMMIT_TYPE_PATTERNS = [
    (re.compile(r'^(feat|feature|add|implement|new)\b', re.I), 'feat'),
    (re.compile(r'^(fix|bug|patch|hotfix|resolve|close)\b', re.I), 'fix'),
    (re.compile(r'^(refactor|clean|cleanup|restructure|reorganize|rename)\b', re.I), 'refactor'),
    (re.compile(r'^(test|spec|coverage|jest|pytest)\b', re.I), 'test'),
    (re.compile(r'^(doc|docs|documentation|readme|changelog|comment)\b', re.I), 'docs'),
    (re.compile(r'^(perf|performance|optim|speed|cache)\b', re.I), 'perf'),
    (re.compile(r'^(chore|ci|build|deploy|release|version|bump|deps|dependenc)\b', re.I), 'chore'),
    (re.compile(r'^(style|format|lint|prettier)\b', re.I), 'style'),
    (re.compile(r'^(revert)\b', re.I), 'revert'),
]

MERGE_PATTERN = re.compile(r'^merge\b', re.I)


def _classify_commit(msg: str) -> str:
    if not msg:
        return 'unknown'
    msg = msg.strip().lower()
    if MERGE_PATTERN.match(msg):
        return 'chore'
    colon_idx = msg.find(':')
    if colon_idx > 0:
        prefix = msg[:colon_idx].split('(')[0].strip()
        for pattern, ctype in COMMIT_TYPE_PATTERNS:
            if pattern.match(prefix):
                return ctype
    for pattern, ctype in COMMIT_TYPE_PATTERNS:
        if pattern.match(msg):
            return ctype
    return 'unknown'


def _safe_complexity(modified_file) -> Optional[float]:
    try:
        ext = Path(modified_file.filename or '').suffix.lower()
        if ext not in COMPLEXITY_EXTENSIONS:
            return None
        val = modified_file.complexity
        if val is not None and isinstance(val, (int, float)) and val >= 0:
            return float(val)
    except Exception:
        pass
    return None


def _safe_nloc(modified_file) -> int:
    try:
        val = modified_file.nloc
        return int(val) if val is not None and isinstance(val, (int, float)) else 0
    except Exception:
        return 0


def _should_skip_file(filename: str) -> bool:
    if not filename:
        return True
    name_lower = filename.lower()
    for ext in SKIP_EXTENSIONS:
        if name_lower.endswith(ext):
            return True
    return False


def _force_remove(path: str):
    """Reliably remove a directory on Windows."""
    try:
        shutil.rmtree(path)
    except Exception:
        subprocess.run(['cmd', '/c', 'rmdir', '/s', '/q', path], check=False)
    time.sleep(0.5)


def extract_commits(repo_url: str) -> list[dict]:
    repo_name = repo_url.rstrip('/').split('/')[-1].replace('.git', '')
    clone_path = os.path.join(TEMP_DIR, repo_name)

    os.makedirs(TEMP_DIR, exist_ok=True)

    if os.path.exists(clone_path):
        _force_remove(clone_path)
        logger.info(f"Removed stale clone: {clone_path}")

    logger.info(f"Cloning {repo_url} → {clone_path}")
    try:
        result = subprocess.run(
            ['git', 'clone', '--no-single-branch', repo_url, clone_path],
            capture_output=True, text=True, timeout=300
        )
        if result.returncode != 0:
            raise RuntimeError(f"git clone failed: {result.stderr}")
        logger.info(f"Clone complete: {clone_path}")
    except subprocess.TimeoutExpired:
        raise RuntimeError("git clone timed out after 5 minutes")

    raw_commits = []
    start_time = datetime.now()

    try:
        commit_count = 0

        for commit in Repository(clone_path).traverse_commits():
            commit_count += 1

            if commit_count > MAX_COMMITS:
                logger.info(f"Reached MAX_COMMITS={MAX_COMMITS}, stopping early")
                break

            is_merge = len(commit.parents) > 1

            # Use field names matching CommitData schema exactly:
            # sha, short_sha, author_name, author_email, timestamp, message,
            # insertions, deletions, files_changed, modified_files, commit_type
            commit_data = {
                'sha': commit.hash,
                'short_sha': commit.hash[:7],
                'message': (commit.msg or '').strip()[:200],
                'author_name': commit.author.name or 'Unknown',
                'author_email': commit.author.email or '',
                'timestamp': commit.author_date.isoformat() if commit.author_date else datetime.now(timezone.utc).isoformat(),
                'commit_type': _classify_commit(commit.msg or ''),
                'files_changed': 0,
                'insertions': commit.insertions or 0,
                'deletions': commit.deletions or 0,
                'is_merge': is_merge,
                'modified_files': [],
                'in_main_branch': True,
                'branches': [],
                'tags': [],
            }

            if not is_merge:
                try:
                    modified = commit.modified_files or []
                    commit_data['files_changed'] = len(modified)
                    file_list = []

                    for mf in modified[:MAX_FILES_PER_COMMIT]:
                        fname = mf.new_path or mf.old_path or ''
                        if _should_skip_file(fname):
                            continue
                        complexity = _safe_complexity(mf)
                        nloc = _safe_nloc(mf)
                        file_list.append({
                            'filename': fname,
                            'change_type': str(mf.change_type.name) if mf.change_type else 'MODIFY',
                            'added_lines': mf.added_lines or 0,
                            'deleted_lines': mf.deleted_lines or 0,
                            'complexity': complexity,
                            'nloc': nloc,
                        })

                    commit_data['modified_files'] = file_list
                except Exception as e:
                    logger.debug(f"File analysis skipped for {commit.hash[:7]}: {e}")

            raw_commits.append(commit_data)

            if commit_count % 100 == 0:
                elapsed = (datetime.now() - start_time).seconds
                logger.info(f"Processed {commit_count} commits in {elapsed}s")

        elapsed = (datetime.now() - start_time).seconds
        logger.info(f"Done: {len(raw_commits)} commits in {elapsed}s")
        return raw_commits

    except Exception as e:
        logger.error(f"PyDriller extraction failed: {e}", exc_info=True)
        raise

    finally:
        try:
            if os.path.exists(clone_path):
                _force_remove(clone_path)
                logger.info(f"Cleaned up clone: {clone_path}")
        except Exception as e:
            logger.warning(f"Cleanup failed: {e}")


def get_repo_name(repo_url: str) -> str:
    return repo_url.rstrip('/').split('/')[-1].replace('.git', '')