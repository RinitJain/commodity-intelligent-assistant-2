from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

from app.config import settings


class DataStore:
    def __init__(self, data_dir: Path) -> None:
        self.data_dir = data_dir

    def _load_json(self, name: str) -> dict:
        return json.loads((self.data_dir / name).read_text())

    @lru_cache
    def load_portfolio(self) -> dict:
        return self._load_json("portfolio.json")

    @lru_cache
    def load_location_map(self) -> dict:
        return self._load_json("commodity_location_map.json")

    @lru_cache
    def load_trust_registry(self) -> dict:
        return self._load_json("source_trust_registry.json")

    @lru_cache
    def load_news_corpus(self) -> dict:
        return self._load_json("news_event_corpus.json")

    @lru_cache
    def load_expected_output(self) -> dict:
        return self._load_json("expected_pipeline_output.json")


data_store = DataStore(settings.data_dir)
