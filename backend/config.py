# backend/config.py
# Central configuration file - all settings loaded from .env file
# Every service imports from here - change a value once, affects everywhere

import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env file from the project root (one level above backend/)
BASE_DIR = Path(__file__).resolve().parent.parent
ENV_FILE = BASE_DIR / ".env"
load_dotenv(ENV_FILE)

# ── HuggingFace AI Settings ──────────────────────────────────────────────────
# Your HuggingFace API key - get free key at https://huggingface.co/settings/tokens
HF_API_KEY: str = os.getenv("HF_API_KEY", "")

# Model to use for narrative generation
# Mistral-7B-Instruct-v0.3 = best free model for instruction following + long text
HF_MODEL_ID: str = os.getenv(
    "HF_MODEL_ID",
    "mistralai/Mistral-7B-Instruct-v0.3"
)

# HuggingFace Inference API base URL
HF_API_URL: str = f"https://api-inference.huggingface.co/models/{HF_MODEL_ID}"

# ── Repository Processing Settings ───────────────────────────────────────────
# Where PyDriller clones repos temporarily on Windows
TEMP_DIR: str = os.getenv("TEMP_DIR", r"C:\Temp\git-storyteller")

# Maximum commits to process (prevents timeout on huge repos like Linux kernel)
MAX_COMMITS: int = int(os.getenv("MAX_COMMITS", "3000"))

# Seconds before repo clone times out
CLONE_TIMEOUT: int = int(os.getenv("CLONE_TIMEOUT", "60"))

# ── Server Settings ───────────────────────────────────────────────────────────
# Frontend URL for CORS - React dev server runs on 5173
FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:5173")

# Backend host and port
HOST: str = "0.0.0.0"
PORT: int = 8000

# ── Analysis Settings ─────────────────────────────────────────────────────────
# Minimum commits in a window to form a development phase
MIN_PHASE_COMMITS: int = 5

# Days in each analysis window for phase detection
PHASE_WINDOW_DAYS: int = 14

# Top N hotspot files to return
TOP_HOTSPOTS: int = 10

# Top N co-changed file pairs to return
TOP_COCHANGE_PAIRS: int = 20

# Minimum co-change frequency to include a pair
MIN_COCHANGE_COUNT: int = 3


def validate_config() -> list[str]:
    """
    Call this on startup to check all required config values are set.
    Returns list of error messages. Empty list = all good.
    """
    errors = []

    if not HF_API_KEY:
        errors.append(
            "HF_API_KEY is not set. "
            "Get a free key at https://huggingface.co/settings/tokens "
            "and add it to your .env file."
        )

    if not Path(TEMP_DIR).exists():
        try:
            Path(TEMP_DIR).mkdir(parents=True, exist_ok=True)
        except Exception as e:
            errors.append(f"Cannot create TEMP_DIR '{TEMP_DIR}': {e}")

    return errors