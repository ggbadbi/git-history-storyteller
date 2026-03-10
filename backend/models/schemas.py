# backend/models/schemas.py
# All Pydantic data models for request validation and response structure.
# FastAPI uses these to auto-validate every request and auto-generate API docs.
# Think of these as the contract between frontend and backend.

from pydantic import BaseModel, HttpUrl, field_validator
from typing import Optional
from datetime import datetime
from enum import Enum


# ── Enums ─────────────────────────────────────────────────────────────────────

class CommitType(str, Enum):
    """Classification types for each commit - determined by commit_classifier.py"""
    FEAT = "feat"           # New feature
    FIX = "fix"             # Bug fix
    REFACTOR = "refactor"   # Code restructuring
    TEST = "test"           # Test additions
    DOCS = "docs"           # Documentation
    CHORE = "chore"         # Maintenance / CI / build
    INFRA = "infra"         # Infrastructure (Docker, CI yaml)
    DEPS = "deps"           # Dependency changes
    PERF = "perf"           # Performance improvements
    SECURITY = "security"   # Security fixes
    UNKNOWN = "unknown"     # Could not classify


class MilestoneType(str, Enum):
    """Types of milestones auto-detected by milestone_detector.py"""
    PROJECT_BIRTH = "project_birth"
    FIRST_RELEASE = "first_release"
    TEST_SUITE_INTRODUCED = "test_suite_introduced"
    CI_INTRODUCED = "ci_introduced"
    DOCS_ESTABLISHED = "docs_established"
    MAJOR_REFACTOR = "major_refactor"
    CONTRIBUTOR_SURGE = "contributor_surge"
    DEPENDENCY_OVERHAUL = "dependency_overhaul"
    COMPLEXITY_SPIKE = "complexity_spike"
    RELEASE_MILESTONE = "release_milestone"
    CODEBASE_PEAK = "codebase_peak"
    BUS_FACTOR_RISK = "bus_factor_risk"


class ChangeType(str, Enum):
    """How a file was changed in a commit - from PyDriller"""
    ADD = "ADD"
    DELETE = "DELETE"
    MODIFY = "MODIFY"
    RENAME = "RENAME"
    COPY = "COPY"
    UNKNOWN = "UNKNOWN"


# ── Request Models ────────────────────────────────────────────────────────────

class IngestRequest(BaseModel):
    """
    Request body for POST /api/ingest
    Frontend sends this when user submits a repo URL
    """
    repo_url: str

    @field_validator("repo_url")
    @classmethod
    def validate_repo_url(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("repo_url cannot be empty")
        allowed = ["github.com", "gitlab.com", "bitbucket.org"]
        if not any(host in v for host in allowed):
            raise ValueError(
                "Only GitHub, GitLab, and Bitbucket URLs are supported"
            )
        if not v.startswith("http"):
            v = "https://" + v
        return v


class AnalyzeRequest(BaseModel):
    """
    Request body for POST /api/analyze
    Frontend sends the ingested repo data back for analysis
    """
    repo_name: str
    commits: list["CommitData"]
    contributors: list["ContributorSummary"]
    tags: list["TagData"]
    default_branch: str
    total_commits: int


class NarrativeRequest(BaseModel):
    """
    Request body for POST /api/generate-narrative
    Frontend sends full analysis result to get AI narrative
    """
    repo_name: str
    analysis: "AnalysisResult"


# ── Core Data Models ──────────────────────────────────────────────────────────

class ModifiedFileData(BaseModel):
    """One file changed within a single commit - extracted by PyDriller"""
    filename: str
    old_path: Optional[str] = None
    new_path: Optional[str] = None
    change_type: ChangeType = ChangeType.UNKNOWN
    added_lines: int = 0
    deleted_lines: int = 0
    complexity: Optional[float] = None     # McCabe cyclomatic complexity
    nloc: Optional[int] = None             # Non-blank lines of code
    token_count: Optional[int] = None


class CommitData(BaseModel):
    """
    Complete data for one Git commit.
    Populated by pydriller_service.py from PyDriller's commit object.
    """
    sha: str
    short_sha: str
    author_name: str
    author_email: str
    timestamp: datetime
    message: str
    is_merge: bool = False
    in_main_branch: bool = True
    insertions: int = 0
    deletions: int = 0
    files_changed: int = 0
    modified_files: list[ModifiedFileData] = []
    branches: list[str] = []
    tags: list[str] = []
    # Filled by commit_classifier.py after ingestion
    commit_type: Optional[CommitType] = None
    # Delta Maintainability Model metrics from PyDriller
    dmm_unit_size: Optional[float] = None
    dmm_unit_complexity: Optional[float] = None
    dmm_unit_interfacing: Optional[float] = None


class ContributorSummary(BaseModel):
    """Summary stats for one contributor across entire repo history"""
    name: str
    email: str
    commit_count: int = 0
    insertions: int = 0
    deletions: int = 0
    first_commit: Optional[datetime] = None
    last_commit: Optional[datetime] = None
    # Filled by ownership_analyzer.py
    primary_directories: list[str] = []
    active_phases: list[int] = []
    is_core_maintainer: bool = False
    bus_factor_risk: bool = False


class TagData(BaseModel):
    """A git tag - used as hard phase boundaries and milestone markers"""
    name: str
    commit_sha: str
    date: Optional[datetime] = None
    is_release: bool = False    # True if tag matches semver pattern vX.Y.Z


# ── Analysis Result Models ────────────────────────────────────────────────────

class DevelopmentPhase(BaseModel):
    """
    A logical period in the repo's lifecycle.
    Detected by phase_detector.py using commit density + type patterns.
    """
    phase_id: int
    name: str                           # e.g. "Rapid Feature Expansion"
    start_date: datetime
    end_date: datetime
    duration_days: int
    commit_count: int
    dominant_type: CommitType
    contributors: list[str] = []
    top_files_changed: list[str] = []
    avg_complexity_delta: float = 0.0
    notable_commit_shas: list[str] = []
    description: str = ""               # Human-readable summary


class MilestoneEvent(BaseModel):
    """
    A pivotal moment in repo history.
    Auto-detected by milestone_detector.py
    """
    milestone_type: MilestoneType
    date: datetime
    commit_sha: Optional[str] = None
    title: str
    description: str
    impact: str = ""                    # Why this mattered


class HotspotFile(BaseModel):
    """
    A file identified as a complexity hotspot.
    Computed by hotspot_analyzer.py using PyDriller metrics.
    hotspot_score = change_frequency x complexity / nloc
    """
    filename: str
    hotspot_score: float
    change_frequency: int               # How many commits touched this file
    avg_complexity: float
    total_churn: int                    # Total lines added + deleted
    primary_owner: Optional[str] = None


class CoChangePair(BaseModel):
    """
    Two files frequently modified together = logical coupling.
    Detected by cochange_detector.py
    """
    file_a: str
    file_b: str
    co_change_count: int
    coupling_degree: float              # co_change_count / max(individual changes)


class OwnershipZone(BaseModel):
    """
    A directory primarily owned by one contributor.
    Computed by ownership_analyzer.py
    """
    directory: str
    primary_owner: str
    ownership_percentage: float
    contributor_count: int
    bus_factor_risk: bool               # True if >80% owned by single person


class TimelineEvent(BaseModel):
    """
    One entry in the visual timeline rendered by D3.js in the frontend.
    Aggregated from phases + milestones + tags.
    """
    date: datetime
    event_type: str                     # "phase" | "milestone" | "release" | "contributor"
    title: str
    description: str
    color: str = "#58a6ff"             # Hex color for D3 node rendering
    commit_sha: Optional[str] = None
    phase_id: Optional[int] = None


class CommitTypeDistribution(BaseModel):
    """Breakdown of commit types - used by pie/bar charts in frontend"""
    feat: int = 0
    fix: int = 0
    refactor: int = 0
    test: int = 0
    docs: int = 0
    chore: int = 0
    infra: int = 0
    deps: int = 0
    perf: int = 0
    security: int = 0
    unknown: int = 0


class WeeklyActivity(BaseModel):
    """Commit activity for one week - used by velocity chart"""
    week_start: datetime
    commit_count: int
    contributors: int
    insertions: int
    deletions: int
    dominant_type: Optional[CommitType] = None


# ── Top-Level Response Models ─────────────────────────────────────────────────

class IngestResponse(BaseModel):
    """
    Response from POST /api/ingest
    Contains all raw extracted data from PyDriller
    """
    repo_name: str
    default_branch: str
    total_commits: int
    date_range: dict                    # {"first": datetime, "last": datetime}
    branches: list[str]
    tags: list[TagData]
    contributors: list[ContributorSummary]
    commits: list[CommitData]
    status: str = "success"
    message: str = ""


class AnalysisResult(BaseModel):
    """
    Response from POST /api/analyze
    Complete analysis result - fed into narrative generator and frontend charts
    """
    repo_name: str
    total_commits: int
    date_range: dict
    phases: list[DevelopmentPhase]
    milestones: list[MilestoneEvent]
    hotspots: list[HotspotFile]
    co_change_pairs: list[CoChangePair]
    ownership_zones: list[OwnershipZone]
    contributors: list[ContributorSummary]
    type_distribution: CommitTypeDistribution
    weekly_activity: list[WeeklyActivity]
    timeline_events: list[TimelineEvent]
    complexity_trend: list[dict]        # [{"week": datetime, "avg_complexity": float}]
    status: str = "success"


class NarrativeSection(BaseModel):
    """One section of the AI-generated narrative"""
    title: str
    content: str
    order: int


class NarrativeResponse(BaseModel):
    """
    Response from POST /api/generate-narrative
    Streamed section by section via SSE
    """
    model_config = {"protected_namespaces": ()}

    repo_name: str
    sections: list[NarrativeSection]
    total_tokens_used: int = 0
    model_used: str = ""
    status: str = "success"


class ErrorResponse(BaseModel):
    """Standard error response for all API endpoints"""
    status: str = "error"
    message: str
    detail: Optional[str] = None
    error_code: Optional[str] = None