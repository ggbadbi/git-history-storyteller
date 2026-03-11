# 📖 Git History Storyteller

> Transform any public Git repository's commit history into a documentary-style narrative with AI-powered analysis.

![Git History Storyteller](https://img.shields.io/badge/powered%20by-PyDriller%20%2B%20Groq-blue?style=flat-square)
![Python](https://img.shields.io/badge/Python-3.11-green?style=flat-square)
![React](https://img.shields.io/badge/React-18-61dafb?style=flat-square)
![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-yellow?style=flat-square)

---

## ✨ Features

- **🔍 Deep Commit Analysis** — PyDriller extracts every commit, file change, and cyclomatic complexity metric
- **🧠 AI Narrative** — Groq llama-3.1-8b-instant generates a documentary-style story of your codebase
- **📊 Visual Analytics** — Health score, contribution heatmap, phase Gantt chart, velocity trends, hotspot files
- **🗓️ Interactive Timeline** — D3.js powered timeline of every milestone and development phase
- **👥 Contributor Cards** — Bus factor analysis, ownership zones, core maintainer detection
- **⚖️ Repo Comparison** — Compare two repositories side-by-side with radar charts and winner summary
- **🔗 Shareable URLs** — Encode results into URL for sharing without a database
- **📄 PDF Export** — Export full analysis as a formatted PDF report

---

## 🚀 Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+
- Git
- [Groq API key](https://console.groq.com) (free)

### 1. Clone the repo

```bash
git clone https://github.com/yourusername/git-history-storyteller.git
cd git-history-storyteller
```

### 2. Backend setup

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate.bat

# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
```

### 3. Environment variables

Create `.env` in the project root:

```env
GROQ_API_KEY=gsk_your_key_here
MAX_COMMITS=300
TEMP_DIR=C:\Temp\git-storyteller   # Windows
# TEMP_DIR=/tmp/git-storyteller    # macOS/Linux
FRONTEND_URL=http://localhost:5173
```

### 4. Frontend setup

```bash
cd frontend
npm install
```

Create `frontend/.env`:
```env
VITE_API_URL=http://localhost:8000
```

### 5. Run

**Terminal 1 — Backend:**
```bash
cd backend
venv\Scripts\activate.bat   # Windows
python main.py
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
```

Open **http://localhost:5173**

---

## 🏗️ Architecture

```
git-history-storyteller/
├── backend/
│   ├── main.py                    # FastAPI app entry point
│   ├── config.py                  # Environment config
│   ├── models/
│   │   └── schemas.py             # Pydantic data models
│   ├── routers/
│   │   ├── ingest.py              # POST /api/ingest
│   │   ├── analyze.py             # POST /api/analyze
│   │   └── narrative.py           # POST /api/generate-narrative (SSE)
│   └── services/
│       ├── pydriller_service.py   # Git extraction via PyDriller
│       ├── analysis_service.py    # 9 analysis engines orchestrator
│       ├── huggingface_service.py # Groq AI narrative generation
│       └── analysis/
│           ├── phase_detector.py
│           ├── milestone_detector.py
│           ├── hotspot_analyzer.py
│           └── ...
└── frontend/
    ├── src/
    │   ├── pages/
    │   │   ├── Landing.jsx        # Home page
    │   │   ├── Results.jsx        # Analysis results (4 tabs)
    │   │   └── Compare.jsx        # Repo comparison
    │   ├── components/
    │   │   ├── narrative/         # Streaming AI story
    │   │   ├── timeline/          # D3.js timeline
    │   │   ├── analytics/         # Charts dashboard
    │   │   └── contributors/      # Contributor cards
    │   ├── store/
    │   │   └── analysisStore.js   # Zustand global state
    │   └── api/
    │       └── client.js          # Axios API client
    └── vite.config.js
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/ingest` | Clone repo and extract commits |
| `POST` | `/api/analyze` | Run all 9 analysis engines |
| `POST` | `/api/generate-narrative` | Stream AI narrative (SSE) |

### Example

```bash
# Step 1: Ingest
curl -X POST http://localhost:8000/api/ingest \
  -H "Content-Type: application/json" \
  -d '{"repo_url": "https://github.com/pallets/flask"}'

# Step 2: Analyze (use commits from step 1)
curl -X POST http://localhost:8000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"repo_name": "flask", "total_commits": 300, "commits": [...]}'
```

---

## ⚙️ Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `GROQ_API_KEY` | required | Groq API key from console.groq.com |
| `MAX_COMMITS` | `300` | Max commits to analyze (higher = slower) |
| `TEMP_DIR` | `/tmp/git-storyteller` | Temp directory for cloning repos |
| `FRONTEND_URL` | `http://localhost:5173` | CORS allowed origin |

---

## 🧪 Analysis Engines

The backend runs 9 parallel analysis engines on extracted commit data:

1. **Phase Detector** — Groups commits into logical development phases
2. **Milestone Detector** — Identifies pivotal moments (first release, CI introduction, etc.)
3. **Hotspot Analyzer** — Finds files with highest change frequency × complexity
4. **Co-change Detector** — Detects files that are always modified together
5. **Ownership Analyzer** — Maps directories to primary contributors
6. **Velocity Tracker** — Weekly commit activity and trend analysis
7. **Type Distributor** — Classifies commits by type (feat/fix/refactor/etc.)
8. **Timeline Builder** — Aggregates events for D3 visualization
9. **Complexity Tracker** — Tracks cyclomatic complexity trends over time

---

## 🎬 Demo Video Script

See [DEMO_SCRIPT.md](./DEMO_SCRIPT.md) for a full walkthrough script.

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feat/amazing-feature`
3. Commit your changes: `git commit -m 'feat: add amazing feature'`
4. Push: `git push origin feat/amazing-feature`
5. Open a Pull Request

---

## 📝 License

MIT © 2026

---

## 🙏 Acknowledgments

- [PyDriller](https://github.com/ishepard/pydriller) — Git repository mining
- [Groq](https://groq.com) — Ultra-fast LLM inference
- [FastAPI](https://fastapi.tiangolo.com) — Modern Python web framework
- [D3.js](https://d3js.org) — Data visualization
- [Recharts](https://recharts.org) — React chart library