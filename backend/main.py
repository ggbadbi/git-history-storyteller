# backend/main.py
# FastAPI application entry point.
# This file creates the app, registers all routers, configures CORS,
# and defines startup/shutdown events.
# Run with: uvicorn main:app --reload

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from config import (
    FRONTEND_URL,
    HOST,
    PORT,
    TEMP_DIR,
    validate_config,
    GROQ_API_KEY
)
from utils.logger import get_logger
from utils.repo_cleaner import ensure_temp_dir

logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Runs on server startup and shutdown.
    Startup: validate config, create temp directory.
    Shutdown: log goodbye.
    """
    # ── STARTUP ──────────────────────────────────────────────────────────────
    logger.info("=" * 60)
    logger.info("Git History Storyteller - Backend Starting")
    logger.info("=" * 60)

    # Check all required config values
    config_errors = validate_config()
    if config_errors:
        for error in config_errors:
            logger.warning(f"CONFIG WARNING: {error}")
    else:
        logger.info("Configuration validated successfully")

    # Create temp directory for repo clones
    ensure_temp_dir(TEMP_DIR)
    logger.info(f"Temp directory: {TEMP_DIR}")
    logger.info(f"Frontend URL (CORS): {FRONTEND_URL}")
    logger.info("Backend ready - listening on http://localhost:8000")
    logger.info("API docs available at http://localhost:8000/docs")
    logger.info("=" * 60)

    yield  # Server runs here

    # ── SHUTDOWN ─────────────────────────────────────────────────────────────
    logger.info("Git History Storyteller - Backend Shutting Down")


# Create FastAPI app instance
app = FastAPI(
    title="Git History Storyteller API",
    description=(
        "AI-powered Git repository analysis. "
        "Transforms commit history into documentary-style narratives."
    ),
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",       # Swagger UI at http://localhost:8000/docs
    redoc_url="/redoc",     # ReDoc UI at http://localhost:8000/redoc
)

# ── CORS Middleware ───────────────────────────────────────────────────────────
# Allows the React frontend (port 5173) to call this API (port 8000)
# Without this, browser blocks all cross-origin requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        FRONTEND_URL,
        "http://localhost:5173",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routes ────────────────────────────────────────────────────────────────────
# Routers are imported here and registered with a URL prefix.
# Each router file handles one group of related endpoints.

# Health check — always import this first to verify server is alive
@app.get("/api/health", tags=["Health"])
async def health_check():
    """
    Simple health check endpoint.
    Frontend polls this to confirm backend is running before sending data.
    """
    return {
        "status": "healthy",
        "service": "git-history-storyteller",
        "version": "1.0.0"
    }


# These will be uncommented as we build each router in later stages:
from routers.ingest import router as ingest_router
from routers.analyze import router as analyze_router
from routers.narrative import router as narrative_router
app.include_router(ingest_router, prefix="/api", tags=["Ingest"])
app.include_router(analyze_router, prefix="/api", tags=["Analyze"])
app.include_router(narrative_router, prefix="/api", tags=["Narrative"])


# ── Entry Point ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=HOST,
        port=PORT,
        reload=True,        # Auto-restart when files change
        reload_dirs=["."],  # Watch current directory
    )