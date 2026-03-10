# backend/utils/repo_cleaner.py
# Deletes temporary cloned repositories after processing.
# Called in finally blocks so cleanup always happens even if analysis fails.
# Without this, your C:\Temp\git-storyteller fills up with cloned repos.

import shutil
from pathlib import Path
from utils.logger import get_logger

logger = get_logger(__name__)


def cleanup_repo(repo_path: str) -> None:
    """
    Safely deletes a cloned repository directory.
    
    Args:
        repo_path: Full path to the cloned repo directory to delete
    """
    path = Path(repo_path)

    if not path.exists():
        logger.debug(f"Cleanup skipped - path does not exist: {repo_path}")
        return

    try:
        # on_error handles Windows read-only files (common in .git folders)
        shutil.rmtree(path, onerror=_handle_readonly)
        logger.info(f"Cleaned up repo: {repo_path}")
    except Exception as e:
        logger.error(f"Failed to clean up {repo_path}: {e}")


def _handle_readonly(func, path, exc_info):
    """
    Error handler for shutil.rmtree on Windows.
    Git objects are often read-only on Windows - this fixes permission
    before retrying deletion.
    """
    import os
    import stat
    try:
        os.chmod(path, stat.S_IWRITE)
        func(path)
    except Exception as e:
        logger.warning(f"Could not remove {path}: {e}")


def ensure_temp_dir(temp_dir: str) -> Path:
    """
    Creates the temp directory if it doesn't exist.
    Called on server startup.
    
    Args:
        temp_dir: Path string for temp directory
    Returns:
        Path object of the created/existing directory
    """
    path = Path(temp_dir)
    path.mkdir(parents=True, exist_ok=True)
    logger.info(f"Temp directory ready: {temp_dir}")
    return path