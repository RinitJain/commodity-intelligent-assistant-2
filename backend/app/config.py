from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Settings:
    app_name: str = "Commodity Intelligence Assistant API"
    app_version: str = "1.0.0"
    gemini_api_key: str | None = os.getenv("GEMINI_API_KEY")
    gemini_model: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    live_news_enabled: bool = os.getenv("LIVE_NEWS_ENABLED", "true").lower() == "true"
    use_demo_fallback: bool = os.getenv("USE_DEMO_FALLBACK", "true").lower() == "true"
    frontend_origin: str = os.getenv("FRONTEND_ORIGIN", "http://127.0.0.1:3000")
    base_dir: Path = Path(__file__).resolve().parent
    data_dir: Path = base_dir / "data"
    runtime_dir: Path = base_dir / "runtime"


settings = Settings()
