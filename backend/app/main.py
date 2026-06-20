from __future__ import annotations

import logging

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.services.data_store import data_store
from app.services.pipeline import pipeline_service

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)

app = FastAPI(title=settings.app_name, version=settings.app_version)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin, "http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health() -> dict:
    return {
        "status": "ok",
        "app": settings.app_name,
        "gemini_configured": bool(settings.gemini_api_key),
        "live_news_enabled": settings.live_news_enabled,
    }


@app.get("/portfolio")
async def get_portfolio() -> dict:
    return data_store.load_portfolio()


@app.post("/refresh-intelligence")
async def refresh_intelligence():
    return await pipeline_service.run()


@app.get("/workflow-trace")
async def workflow_trace():
    run = pipeline_service.get_last_run()
    if not run:
        raise HTTPException(status_code=404, detail="No workflow trace available yet. Run /refresh-intelligence first.")
    return {
        "run_id": run.run_id,
        "generated_at": run.generated_at,
        "workflow_trace": run.workflow_trace,
    }


@app.get("/report")
async def report():
    run = pipeline_service.get_last_run()
    if not run:
        raise HTTPException(status_code=404, detail="No report available yet. Run /refresh-intelligence first.")
    return {
        "run_id": run.run_id,
        "generated_at": run.generated_at,
        "report": run.report,
        "insights": run.insights,
    }
