# backend/utils/logger.py
# Centralized structured logging for all backend files.
# Every service imports get_logger() from here.
# Produces timestamped logs so you know exactly where errors happen.

import logging
import sys
from datetime import datetime


def get_logger(name: str) -> logging.Logger:
    """
    Returns a configured logger for the given module name.
    
    Usage in any file:
        from utils.logger import get_logger
        logger = get_logger(__name__)
        logger.info("Starting analysis...")
        logger.error("Something failed", exc_info=True)
    """
    logger = logging.getLogger(name)

    # Avoid adding duplicate handlers if logger already configured
    if logger.handlers:
        return logger

    logger.setLevel(logging.DEBUG)

    # Console handler — prints to terminal
    handler = logging.StreamHandler(sys.stdout)
    handler.setLevel(logging.DEBUG)

    # Format: timestamp | level | module | message
    formatter = logging.Formatter(
        fmt="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S"
    )
    handler.setFormatter(formatter)
    logger.addHandler(handler)

    return logger