from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


Direction = Literal["LONG", "SHORT", "NEUTRAL"]
StageStatus = Literal["pending", "running", "completed", "warning", "failed"]


class Position(BaseModel):
    position_id: str
    commodity: str
    contract: str
    geography: str
    hub_code: str
    direction: Literal["LONG", "SHORT"]
    quantity: float
    unit: str
    delivery_window: str
    counterparty: str
    book: str
    exposure_rank: int


class WatchlistItem(BaseModel):
    rank: int
    commodity: str
    contract: str
    geography: str
    hub_code: str
    net_direction: Direction
    contributing_positions: list[str]
    total_exposure: float
    total_exposure_units: str
    unit: str
    linked_regions: list[str] = Field(default_factory=list)


class Article(BaseModel):
    article_id: str
    headline: str
    source_name: str
    source_url: str | None = None
    article_url: str
    published_at: datetime
    geography: str
    commodity: str
    watchlist_hub_code: str
    raw_text: str
    source_kind: Literal["live", "demo"]
    source_tier_hint: str | None = None


class VerificationResult(BaseModel):
    article_id: str
    trusted: bool
    tier: str
    confidence: float
    accepted: bool
    reason: str
    llm_used: bool = False


class ExtractedEvent(BaseModel):
    article_id: str
    event_type: str
    commodity: str
    region: str
    summary: str
    urgency: Literal["low", "medium", "high", "critical"]
    confidence: float
    affected_entities: list[str] = Field(default_factory=list)
    directional_bias: Literal["bullish", "bearish", "neutral"] = "neutral"
    review_flag: bool = False
    review_reason: str | None = None


class HistoricalAnalog(BaseModel):
    title: str
    period: str
    impact: str
    relevance_note: str


class MatchedPosition(BaseModel):
    position_id: str
    label: str
    detail: str
    direction: Direction
    impact_relation: Literal["direct", "propagated"]


class Insight(BaseModel):
    insight_id: str
    commodity: str
    region: str
    headline: str
    summary: str
    direction: Literal["upside_risk", "downside_risk", "neutral"]
    confidence: float
    affected_positions: list[MatchedPosition]
    affected_commodities: list[str]
    review_points: list[str]
    source_citations: list[dict]
    historical_analog: HistoricalAnalog | None = None
    review_required: bool = False


class FeedItem(BaseModel):
    event_id: str
    headline: str
    commodity: str
    region: str
    direction: Literal["up", "down", "flat"]
    confidence: float
    source: str
    source_url: str
    review_required: bool = False


class WorkflowStage(BaseModel):
    key: str
    label: str
    status: StageStatus
    execution_ms: int
    entities_found: list[str] = Field(default_factory=list)
    reasoning: str
    confidence_progression: float | None = None


class RefreshResponse(BaseModel):
    run_id: str
    generated_at: datetime
    portfolio: dict
    watchlist: list[WatchlistItem]
    intelligence_feed: list[FeedItem]
    accepted_sources: list[dict]
    rejected_sources: list[dict]
    insights: list[Insight]
    workflow_trace: list[WorkflowStage]
    report: dict
