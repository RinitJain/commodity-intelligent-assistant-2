# Commodity Intelligence Assistant

This workspace is now split into two runnable apps:

- [backend](/Users/rinitjain/commodity-intelligence-assistant/backend/README.md)
- [frontend](/Users/rinitjain/commodity-intelligence-assistant/frontend/README.md)

## Project Layout

- `backend/`: FastAPI API, Gemini integration, live news retrieval, portfolio matching, workflow trace, report generation
- `frontend/`: Next.js dashboard with portfolio panel, intelligence feed, clickable sources, trader brief, and workflow explorer
- `backend/app/data/`: migrated JSON dataset used as deterministic fallback demo data
- Root HTML files: preserved as original reference prototypes

## Exact Run Order

1. Start the backend:

```bash
cd /Users/rinitjain/commodity-intelligence-assistant/backend
python3.12 -m venv .venv312
source .venv312/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn --env-file .env app.main:app --reload --host 127.0.0.1 --port 8000
```

2. Open the backend docs in your browser if you want to inspect the API:

- [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

3. Start the frontend in a second terminal:

```bash
cd /Users/rinitjain/commodity-intelligence-assistant/frontend
npm install --cache ./.npm-cache
cp .env.local.example .env.local
npm run dev
```

4. Open the frontend in your browser:

- [http://127.0.0.1:3000](http://127.0.0.1:3000)

## Gemini Setup

Put your Gemini key in [backend/.env](/Users/rinitjain/commodity-intelligence-assistant/backend/.env):

```env
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-2.5-flash
LIVE_NEWS_ENABLED=true
USE_DEMO_FALLBACK=true
FRONTEND_ORIGIN=http://127.0.0.1:3000
```

Without the key, the backend still runs using deterministic heuristic fallbacks. With the key, the 3 required LLM stages are live:

- source verification
- event extraction
- insight generation

## Verified Locally

- Backend dependency install and startup succeeded with `python3.12`
- `POST /refresh-intelligence` returned portfolio, watchlist, feed, insight, workflow, and report payloads
- Frontend production build succeeded
- Frontend responded on `http://127.0.0.1:3000`

## Current Constraint

- On this machine, Next.js dev mode emits `EMFILE` watcher warnings due the local file-watch limit. If that happens while you demo, use:

```bash
cd /Users/rinitjain/commodity-intelligence-assistant/frontend
npm run build
npm run start
```
