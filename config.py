"""
config.py
---------
Central configuration for Git History Storyteller backend.
All environment variables are loaded ONCE here and imported
by every service that needs them. Never hardcode keys elsewhere.
"""

import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env file from project root (one level above backend/)
BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent
load_dotenv(ROOT_DIR / ".env")


class Settings:
    # ── HuggingFace ────────────────────────────────────────────
    HF_API_KEY: str = os.getenv("HF_API_KEY", "")
    HF_MODEL_ID: str = os.getenv(
        "HF_MODEL_ID", "mistralai/Mistral-7B-Instruct-v0.3"
    )
    HF_INFERENCE_URL: str = (
        "https://api-inference.huggingface.co/models/"
    )

    # ── Git Processing ─────────────────────────────────────────
    TEMP_DIR: str = os.getenv("TEMP_DIR", "/tmp/git-storyteller")
    MAX_COMMITS: int = int(os.getenv("MAX_COMMITS", "3000"))
    CLONE_TIMEOUT: int = int(os.getenv("CLONE_TIMEOUT", "60"))

    # ── CORS ───────────────────────────────────────────────────
    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:5173")

    # ── App ────────────────────────────────────────────────────
    APP_TITLE: str = "Git History Storyteller API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = os.getenv("DEBUG", "false").lower() == "true"

    def validate(self):
        """Call at startup to catch missing config early."""
        if not self.HF_API_KEY:
            raise ValueError(
                "HF_API_KEY is not set. "
                "Copy .env.example to .env and add your HuggingFace token."
            )
        # Ensure temp dir exists
        Path(self.TEMP_DIR).mkdir(parents=True, exist_ok=True)


# Single instance imported everywhere
settings = Settings()