# 📖 Git History Storyteller

> An AI-powered system that analyzes the entire commit history of a Git repository and generates a structured, documentary-style narrative describing how the project evolved over time.

![Python](https://img.shields.io/badge/Python-3.11-green?style=flat-square)
![React](https://img.shields.io/badge/React-18-61dafb?style=flat-square)
![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?style=flat-square)
![PyDriller](https://img.shields.io/badge/PyDriller-2.5+-orange?style=flat-square)
![Groq](https://img.shields.io/badge/Groq-llama--3.1-blue?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-yellow?style=flat-square)

---

## Overview

Git History Storyteller transforms raw commit data, code changes, and development patterns into a coherent chronological story explaining the technical progression of any repository. The system processes commit logs, branches, code diffs, author contributions, and repository metadata to identify development phases, architectural shifts, major feature introductions, bug-fix cycles, refactoring efforts, and collaboration patterns.

The output helps developers, maintainers, auditors, researchers, and new contributors understand the evolution of a codebase without manually reviewing the entire commit history.

---

## How It Works

```
GitHub URL → Clone → Extract Commits → 9 Analysis Engines → AI Narrative + Visual Dashboard
```

1. **Ingest** — Clones the repository using `git clone` and extracts full commit history via PyDriller
2. **Analyze** — Runs 9 parallel analysis engines across all commits
3. **Narrate** — Streams a documentary-style narrative using Groq llama-3.1-8b-instant
4. **Visualize** — Renders interactive charts, timeline, and contributor breakdown

---

## Features

### ✅ Repository Ingestion
- Accepts any public GitHub, GitLab, or Bitbucket URL
- Clones via `git clone --no-single-branch` to capture all branches
- Extracts: full commit history, commit metadata, file change history, diff information (lines added/removed), author contributions, branch merge detection, tags and release markers
- Supports repositories of varying sizes via configurable `MAX_COMMITS` limit with smart time-weighted sampling

### ✅ Commit History Analysis
Analyzes all commit metadata:
- Commit messages, author info, timestamps
- Changed files, lines added/removed
- Branch merges (detected via parent count)
- Commit frequency and velocity trends

Identifies patterns including:
- Feature development periods
- Bug fixing cycles
- Refactoring phases
- Performance improvements
- Dependency upgrades
- Structural and architectural changes
- Bursts of activity and periods of inactivity (via weekly velocity tracker)

### ✅ Code Change Interpretation
Examines file diffs per commit and categorizes changes:
- New module or component introduction (`feat`)
- Large-scale refactoring (`refactor`)
- File restructuring and renaming
- Configuration updates (`chore`)
- Test suite additions (`test`)
- Infrastructure / build system changes (`infra`)
- Documentation additions (`docs`)
- Performance optimizations (`perf`)
- Dependency upgrades (`deps`)
- Security fixes (`security`)

Every commit is automatically classified using conventional commit patterns and heuristic message parsing.

### ✅ Development Phase Identification
Groups commits into meaningful development phases based on:
- Commit density and temporal clustering
- Similar change types across a period
- Related file modifications
- Branch merges
- Feature completion signals
- Release tagging

Each phase includes: name, date range, duration in days, dominant commit type, active contributors, top files changed, complexity delta, and a human-readable description.

### ✅ AI Narrative Generation
Streams a structured documentary-style narrative using Groq llama-3.1-8b-instant via Server-Sent Events (SSE). The narrative includes:
- **Project Genesis** — initial creation and foundational work
- **Foundation & Architecture** — early architectural decisions
- **Development Journey** — feature development and major milestones
- **Key Turning Points** — important inflection points
- **The Collaboration Story** — how contributors shaped the project
- **Code Quality & Hotspots** — complexity and problem areas
- **Current State** — present condition of the repository

References real dates, author names, file paths, and commit messages for technical accuracy.

### ✅ Milestone Detection
Automatically detects and highlights:
- Initial project creation
- Introduction of major modules
- Large-scale code rewrites
- Major dependency transitions
- Release tag events
- Significant growth in contributor activity
- Introduction of testing frameworks
- CI/CD infrastructure introduction
- Complexity spikes
- Bus factor risk events

Each milestone includes date, title, description, and an explanation of its importance to the project's evolution.

### ✅ Contributor Insights
- Core maintainer detection (contributors with >20% of total commits)
- High-impact contributor ranking by commits, insertions, and deletions
- Contribution patterns over time (active phases per contributor)
- Areas of code primarily owned by specific contributors (ownership zones by directory)
- Bus factor risk warning when a single contributor owns >80% of a directory
- Collaboration intensity analysis per development phase

### ✅ Timeline Construction
D3.js powered interactive chronological timeline including:
- Key milestones with descriptions
- Major development phases
- Important commits
- Release markers
- Structural codebase changes

Each timeline entry contains date, type, title, description, color coding, and hover tooltips with full event details.

### ✅ Visual Analytics Dashboard
- **Health Score** — composite 0–100 score from 6 factors: test ratio, doc ratio, bus factor, phase diversity, hotspot density, activity recency
- **Contribution Heatmap** — GitHub-style calendar showing daily activity
- **Velocity Chart** — weekly commit activity over time
- **Commit Type Distribution** — breakdown by type (feat/fix/refactor/test/docs/etc.)
- **Hotspot Files** — files ranked by change frequency × cyclomatic complexity
- **Phase Gantt Chart** — horizontal Gantt showing all development phases
- **Key Insights** — 4 auto-generated contextual insight cards
- **Complexity Trend** — cyclomatic complexity tracked over time

### ✅ Shareable URLs & Export
- **Share** — full analysis results encoded into a URL (no database needed)
- **PDF Export** — export complete analysis as a formatted report via jsPDF

### ✅ Repository Comparison
Side-by-side comparison of two repositories:
- Health score rings
- Stats comparison bars
- Radar chart across 6 dimensions
- Commit type distribution
- Winner summary across key categories

---

## Architecture

```
git-history-storyteller/
├── .env                                   # Environment variables (not committed)
├── README.md
│
├── backend/
│   ├── main.py                            # FastAPI app entry point, CORS, router registration
│   ├── config.py                          # Pydantic settings loaded from .env
│   ├── requirements.txt                   # Python dependencies
│   │
│   ├── models/
│   │   └── schemas.py                     # All Pydantic request/response models
│   │
│   ├── routers/
│   │   ├── ingest.py                      # POST /api/ingest — clone + extract commits
│   │   ├── analyze.py                     # POST /api/analyze — run all 9 engines
│   │   └── narrative.py                   # POST /api/generate-narrative — SSE stream
│   │
│   ├── services/
│   │   ├── pydriller_service.py           # git clone + PyDriller commit extraction
│   │   ├── analysis_service.py            # Orchestrates all 9 analysis engines
│   │   ├── huggingface_service.py         # Groq AI narrative generation (streaming)
│   │   └── analysis/
│   │       ├── phase_detector.py          # Groups commits into development phases
│   │       ├── milestone_detector.py      # Auto-detects key project milestones
│   │       ├── hotspot_analyzer.py        # Files ranked by churn × complexity
│   │       ├── cochange_detector.py       # Logically coupled files (co-change pairs)
│   │       ├── ownership_analyzer.py      # Maps directories to primary contributors
│   │       ├── velocity_tracker.py        # Weekly commit activity trends
│   │       ├── type_distributor.py        # Commit type classification breakdown
│   │       ├── timeline_builder.py        # Builds chronological event list for D3
│   │       └── complexity_tracker.py      # Cyclomatic complexity trend over time
│   │
│   └── utils/
│       ├── logger.py                      # Structured logging
│       └── repo_cleaner.py                # Temp directory cleanup
│
└── frontend/
    ├── index.html
    ├── vite.config.js                     # Dev server + /api proxy to :8000
    ├── package.json
    ├── tailwind.config.js
    └── src/
        ├── main.jsx                       # React entry point
        ├── index.css                      # Global styles, animations, mobile CSS
        ├── App.jsx                        # BrowserRouter + routes + Toast container
        │
        ├── api/
        │   └── client.js                  # Axios clients (300s timeout + no-timeout ingest)
        │
        ├── store/
        │   └── analysisStore.js           # Zustand global state
        │
        ├── pages/
        │   ├── Landing.jsx                # Home page — URL input, example chips
        │   ├── Results.jsx                # 4-tab results view (Story/Timeline/Analytics/Contributors)
        │   └── Compare.jsx                # Side-by-side repo comparison
        │
        ├── components/
        │   ├── shared/
        │   │   ├── Navbar.jsx             # Top navigation bar
        │   │   ├── TabBar.jsx             # Animated tab bar with underline indicator
        │   │   ├── SkeletonLoader.jsx     # Shimmer loading skeleton
        │   │   ├── EmptyState.jsx         # Reusable empty state component
        │   │   ├── LoadingOverlay.jsx     # Full-page loading with step progress
        │   │   ├── Toast.jsx              # Global toast notification system
        │   │   ├── ShareButton.jsx        # Encode results to shareable URL
        │   │   └── ExportPDFButton.jsx    # Export analysis as PDF
        │   │
        │   ├── narrative/
        │   │   └── NarrativeView.jsx      # SSE streaming narrative display
        │   │
        │   ├── timeline/
        │   │   └── TimelineD3.jsx         # D3.js interactive chronological timeline
        │   │
        │   ├── analytics/
        │   │   ├── AnalyticsDashboard.jsx # Full analytics tab layout
        │   │   ├── HealthScoreCard.jsx    # Animated SVG health score ring
        │   │   ├── KeyInsights.jsx        # 4 auto-generated insight cards
        │   │   ├── PhaseGantt.jsx         # Horizontal Gantt chart of phases
        │   │   ├── ContributionHeatmap.jsx# GitHub-style activity calendar
        │   │   └── VelocityChart.jsx      # Weekly commit velocity line chart
        │   │
        │   └── contributors/
        │       ├── ContributorCards.jsx   # Grid of contributor cards
        │       ├── ContributorCard.jsx    # Individual contributor card
        │       └── BusFactorWarning.jsx   # Bus factor risk alert
        │
        └── utils/
            ├── healthScore.js             # Health score computation logic
            └── shareUtils.js              # URL encode/decode for sharing
```

---

## API Reference

### POST /api/ingest

Clone a repository and extract its full commit history.

**Request:**
```json
{
  "repo_url": "https://github.com/pallets/flask"
}
```

**Response:**
```json
{
  "repo_name": "flask",
  "repo_url": "https://github.com/pallets/flask",
  "total_commits": 300,
  "commits": [
    {
      "sha": "a1b2c3d4...",
      "short_sha": "a1b2c3d",
      "author_name": "Armin Ronacher",
      "author_email": "armin@example.com",
      "timestamp": "2010-04-06T08:00:00+00:00",
      "message": "initial commit",
      "commit_type": "feat",
      "files_changed": 5,
      "insertions": 120,
      "deletions": 0,
      "is_merge": false,
      "in_main_branch": true,
      "branches": [],
      "tags": [],
      "modified_files": [
        {
          "filename": "flask/__init__.py",
          "change_type": "ADD",
          "added_lines": 80,
          "deleted_lines": 0,
          "complexity": 4.2,
          "nloc": 80
        }
      ]
    }
  ]
}
```

---

### POST /api/analyze

Run all 9 analysis engines on extracted commit data.

**Request:**
```json
{
  "repo_name": "flask",
  "total_commits": 300,
  "commits": [ ...CommitData array from /ingest... ]
}
```

**Response:**
```json
{
  "repo_name": "flask",
  "total_commits": 300,
  "date_range": {
    "first": "2010-04-06T08:00:00",
    "last": "2024-01-15T12:00:00"
  },
  "phases": [
    {
      "phase_id": "phase_1",
      "name": "Foundation",
      "start_date": "2010-04-06",
      "end_date": "2010-08-01",
      "duration_days": 117,
      "commit_count": 45,
      "dominant_type": "feat",
      "contributors": ["Armin Ronacher"],
      "top_files_changed": ["flask/__init__.py", "flask/app.py"],
      "avg_complexity_delta": 2.1,
      "description": "Initial construction of the Flask microframework"
    }
  ],
  "milestones": [
    {
      "date": "2010-04-06",
      "title": "Project Birth",
      "description": "Repository created with initial commit",
      "milestone_type": "project_birth",
      "impact": "high"
    }
  ],
  "hotspots": [
    {
      "filename": "flask/app.py",
      "hotspot_score": 87.4,
      "change_frequency": 142,
      "avg_complexity": 12.3
    }
  ],
  "co_change_pairs": [],
  "ownership_zones": [],
  "contributors": [
    {
      "name": "Armin Ronacher",
      "email": "armin@example.com",
      "commit_count": 180,
      "insertions": 24500,
      "deletions": 8200,
      "first_commit": "2010-04-06",
      "last_commit": "2018-11-01",
      "primary_directories": ["flask/", "tests/"],
      "bus_factor_risk": false,
      "active_phases": ["Foundation", "Rapid Growth"]
    }
  ],
  "type_distribution": {
    "feat": 120,
    "fix": 85,
    "refactor": 40,
    "test": 25,
    "docs": 18,
    "chore": 12
  },
  "weekly_activity": [
    { "week": "2010-04-05", "count": 8, "insertions": 620 }
  ],
  "timeline_events": [
    {
      "date": "2010-04-06",
      "type": "milestone",
      "title": "Project Birth",
      "description": "Repository created",
      "color": "#3fb950"
    }
  ],
  "complexity_trend": [
    { "date": "2010-04", "avg_complexity": 2.1 }
  ]
}
```

---

### POST /api/generate-narrative

Stream AI-generated narrative as Server-Sent Events.

**Request:**
```json
{
  "repo_name": "flask",
  "analysis": { ...full AnalysisResult object... }
}
```

**Response:** `text/event-stream`

Streams tokens of the narrative in real-time. The narrative is structured in 7 sections:
`## Project Genesis`, `## Foundation & Architecture`, `## Development Journey`, `## Key Turning Points`, `## The Collaboration Story`, `## Code Quality & Hotspots`, `## Current State`

---

## Data Models

### CommitData
| Field | Type | Description |
|-------|------|-------------|
| `sha` | string | Full commit hash |
| `short_sha` | string | 7-character short hash |
| `author_name` | string | Commit author display name |
| `author_email` | string | Commit author email |
| `timestamp` | datetime | Author commit date/time |
| `message` | string | Full commit message (truncated at 200 chars) |
| `commit_type` | enum | feat / fix / refactor / test / docs / chore / infra / deps / perf / security / unknown |
| `files_changed` | int | Number of files modified |
| `insertions` | int | Lines added |
| `deletions` | int | Lines removed |
| `is_merge` | bool | True if commit has more than one parent |
| `in_main_branch` | bool | Whether commit is on the default branch |
| `branches` | list[str] | Branch names this commit appears in |
| `tags` | list[str] | Tags pointing to this commit |
| `modified_files` | list | Per-file details with complexity and NLOC |

### DevelopmentPhase
| Field | Type | Description |
|-------|------|-------------|
| `phase_id` | string | Unique identifier |
| `name` | string | Human-readable phase name |
| `start_date` | datetime | Phase start |
| `end_date` | datetime | Phase end |
| `duration_days` | int | Length in days |
| `commit_count` | int | Number of commits in phase |
| `dominant_type` | enum | Most frequent commit type |
| `contributors` | list[str] | Active contributor names |
| `top_files_changed` | list[str] | Most frequently changed files |
| `avg_complexity_delta` | float | Complexity change trend |
| `description` | string | Auto-generated phase summary |

---

## Setup & Installation

### Prerequisites

- Python 3.11+
- Node.js 18+
- Git (must be on system PATH)
- Free [Groq API key](https://console.groq.com) — no credit card required

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/git-history-storyteller.git
cd git-history-storyteller
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate.bat

# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
```

### 3. Environment Variables

Create `.env` in the **project root** (`git-history-storyteller/.env`):

```env
# Required
GROQ_API_KEY=gsk_your_key_here

# Optional (shown with defaults)
MAX_COMMITS=300
TEMP_DIR=C:\Temp\git-storyteller
FRONTEND_URL=http://localhost:5173
CLONE_TIMEOUT=300
```

Get a free Groq API key at https://console.groq.com → API Keys → Create key.

### 4. Frontend Setup

```bash
cd frontend
npm install
```

Create `frontend/.env`:
```env
VITE_API_URL=http://localhost:8000
```

### 5. Run the Application

**Terminal 1 — Backend:**
```cmd
cd backend
venv\Scripts\activate.bat
python main.py
```

Backend starts at **http://localhost:8000**

**Terminal 2 — Frontend:**
```cmd
cd frontend
npm run dev
```

Frontend starts at **http://localhost:5173**

Open **http://localhost:5173** in your browser.

---

## Configuration Reference

| Variable | Default | Description |
|----------|---------|-------------|
| `GROQ_API_KEY` | required | Groq API key from console.groq.com |
| `MAX_COMMITS` | `300` | Max commits to analyze per repo. Higher = more accurate, slower. Recommended: 300–500 |
| `TEMP_DIR` | `/tmp/git-storyteller` | Directory for temporary repo clones. Use an absolute path. |
| `FRONTEND_URL` | `http://localhost:5173` | Allowed CORS origin for the frontend |
| `CLONE_TIMEOUT` | `300` | Seconds before git clone times out |

---

## Analysis Engines (9 total)

All 9 engines are orchestrated in parallel by `analysis_service.py`:

| # | Engine | File | What It Does |
|---|--------|------|-------------|
| 1 | Phase Detector | `phase_detector.py` | Groups commits by density + type into named development phases |
| 2 | Milestone Detector | `milestone_detector.py` | Auto-detects project birth, releases, CI introduction, test suite, contributor surges |
| 3 | Hotspot Analyzer | `hotspot_analyzer.py` | Ranks files by change frequency × cyclomatic complexity |
| 4 | Co-change Detector | `cochange_detector.py` | Identifies files always modified together (logical coupling) |
| 5 | Ownership Analyzer | `ownership_analyzer.py` | Maps directories to their primary contributor (bus factor risk) |
| 6 | Velocity Tracker | `velocity_tracker.py` | Weekly commit counts, insertion/deletion trends, activity bursts |
| 7 | Type Distributor | `type_distributor.py` | Breaks down all commits by classified type |
| 8 | Timeline Builder | `timeline_builder.py` | Assembles chronological event list for the D3.js visualization |
| 9 | Complexity Tracker | `complexity_tracker.py` | Tracks average cyclomatic complexity (Python files) per time period |

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Backend framework | FastAPI (Python 3.11) | REST API + SSE streaming |
| Git extraction | PyDriller 2.5+ | Commit traversal, diff analysis |
| AI narrative | Groq llama-3.1-8b-instant | Documentary-style narrative generation |
| Complexity analysis | Radon | Cyclomatic complexity for Python files |
| Graph analysis | NetworkX | Co-change graph construction |
| Semantic similarity | sentence-transformers | Commit message clustering |
| Frontend | React 18 + Vite | Single-page application |
| Styling | TailwindCSS v3 + inline styles | Utility-first CSS |
| Charts | Recharts | Velocity, heatmap, distribution charts |
| Timeline | D3.js | Interactive SVG timeline |
| State management | Zustand | Global client state |
| Routing | React Router v6 | Client-side routing |
| HTTP client | Axios | API communication |
| PDF export | jsPDF | Client-side PDF generation |

---

## Known Limitations

- Only **public** repositories are supported (no authentication tokens)
- Repositories with more than `MAX_COMMITS` commits are sampled using time-weighted sampling (head + tail + evenly distributed middle)
- Cyclomatic complexity analysis only covers **Python files** (Radon limitation)
- `git` must be installed and accessible on the system PATH
- Very large repositories (10,000+ commits) may require increasing `CLONE_TIMEOUT`

---

## License

MIT © 2026