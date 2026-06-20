# Commodity Intelligence Assistant Backend

FastAPI backend for the portfolio-driven commodity intelligence workflow.

## What It Does

- Loads the portfolio and mapping JSON datasets
- Derives a portfolio-first watchlist
- Pulls live commodity news when available
- Falls back to the local demo corpus for hackathon stability
- Runs the 3 required LLM stages with Gemini when `GEMINI_API_KEY` is set:
  - source verification
  - event extraction
  - insight generation
- Returns clickable source URLs for feed items and brief citations
- Exposes workflow trace and trader report endpoints

## Run

```bash
cd /Users/rinitjain/commodity-intelligence-assistant/backend
python3.12 -m venv .venv312
source .venv312/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn --env-file .env app.main:app --reload --host 127.0.0.1 --port 8000
```

Swagger UI:

- [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

## Environment

- `GEMINI_API_KEY`: enables the 3 LLM stages
- `LIVE_NEWS_ENABLED=true`: use live GDELT pulls
- `USE_DEMO_FALLBACK=true`: merge stable demo corpus coverage into the results

## Browser Access

- Backend health: [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)
- Backend API docs: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
