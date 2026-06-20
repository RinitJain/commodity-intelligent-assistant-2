from __future__ import annotations

import json
import logging
import time
from collections import Counter
from datetime import UTC, datetime
from uuid import uuid4

from app.config import settings
from app.models import FeedItem, Position, RefreshResponse, WorkflowStage
from app.services.data_store import data_store
from app.services.event_extraction import EventExtractionService
from app.services.historical import HistoricalService
from app.services.insight_generation import InsightGenerationService
from app.services.matching import PortfolioMatcher
from app.services.news import NewsService
from app.services.source_verification import SourceVerificationService
from app.services.watchlist import WatchlistService


logger = logging.getLogger(__name__)


class PipelineService:
    def __init__(self) -> None:
        self.news_service = NewsService()
        self.historical_service = HistoricalService()
        self.last_run: RefreshResponse | None = None
        settings.runtime_dir.mkdir(exist_ok=True)

    async def run(self) -> RefreshResponse:
        run_id = f"run-{uuid4().hex[:10]}"
        logger.info("Pipeline started | run_id=%s", run_id)
        portfolio_data = data_store.load_portfolio()
        location_map = data_store.load_location_map()
        trust_registry = data_store.load_trust_registry()
        corpus = data_store.load_news_corpus()

        watchlist_service = WatchlistService(location_map)
        verification_service = SourceVerificationService(trust_registry)
        extraction_service = EventExtractionService()
        matcher = PortfolioMatcher(location_map)
        insight_service = InsightGenerationService()

        stages: list[WorkflowStage] = []
        confidence_cursor = 0.0

        def stage_start(key: str, label: str) -> tuple[float, WorkflowStage]:
            logger.info("[%s] Stage start | %s", run_id, label)
            stage = WorkflowStage(
                key=key,
                label=label,
                status="running",
                execution_ms=0,
                entities_found=[],
                reasoning="",
                confidence_progression=confidence_cursor,
            )
            stages.append(stage)
            return time.perf_counter(), stage

        def stage_end(stage: WorkflowStage, started: float, reasoning: str, entities: list[str], status: str = "completed", confidence: float | None = None) -> None:
            nonlocal confidence_cursor
            stage.status = status
            stage.execution_ms = int((time.perf_counter() - started) * 1000)
            stage.reasoning = reasoning
            stage.entities_found = entities
            if confidence is not None:
                confidence_cursor = confidence
            stage.confidence_progression = confidence_cursor
            logger.info(
                "[%s] Stage end | %s | status=%s | duration_ms=%s | entities=%s | confidence=%.2f",
                run_id,
                stage.label,
                status,
                stage.execution_ms,
                len(entities),
                confidence_cursor,
            )

        started, stage = stage_start("portfolio_analysis", "Portfolio Analysis")
        positions = [Position(**row) for row in portfolio_data["positions"]]
        commodities = sorted({item.commodity for item in positions})
        regions = sorted({item.geography for item in positions})
        stage_end(
            stage,
            started,
            "Loaded CTRM portfolio positions and ranked exposure concentrations to drive the rest of the pipeline.",
            commodities[:6] + regions[:4],
            confidence=0.1,
        )

        started, stage = stage_start("watchlist_generation", "Watchlist Generation")
        watchlist = watchlist_service.derive(positions)
        stage_end(
            stage,
            started,
            "Collapsed portfolio exposure into a portfolio-first watchlist keyed by commodity, contract, and geography.",
            [f"{item.commodity} · {item.geography}" for item in watchlist[:6]],
            confidence=0.2,
        )

        started, stage = stage_start("news_retrieval", "News Retrieval")
        articles = await self.news_service.retrieve(watchlist, corpus)
        stage_end(
            stage,
            started,
            "Queried live market news when available and merged in deterministic demo corpus coverage to keep the hackathon flow stable.",
            [article.source_name for article in articles[:8]],
            confidence=0.3,
        )
        logger.info("[%s] News retrieved | count=%s", run_id, len(articles))

        started, stage = stage_start("source_verification", "Source Verification")
        verifications = {}
        accepted_articles = []
        rejected_sources = []
        accepted_sources = []
        for article in articles:
            verification = await verification_service.verify(article)
            verifications[article.article_id] = verification
            source_row = {
                "article_id": article.article_id,
                "headline": article.headline,
                "source": article.source_name,
                "source_url": article.article_url,
                "tier": verification.tier,
                "confidence": verification.confidence,
                "reason": verification.reason,
            }
            if verification.accepted:
                accepted_articles.append(article)
                accepted_sources.append(source_row)
            else:
                rejected_sources.append(source_row)
                logger.info(
                    "[%s] Rejected source | article=%s | source=%s | tier=%s",
                    run_id,
                    article.article_id,
                    article.source_name,
                    verification.tier,
                )

        stage_status = "warning" if rejected_sources else "completed"
        stage_end(
            stage,
            started,
            "Applied the tiered trust registry, auto-rejected unlisted sources, and kept explainable acceptance or rejection reasons.",
            [item["source"] for item in accepted_sources[:8]],
            status=stage_status,
            confidence=0.45,
        )

        started, stage = stage_start("event_extraction", "Event Extraction")
        extracted_events = []
        for article in accepted_articles:
            event = await extraction_service.extract(article, verifications[article.article_id])
            extracted_events.append((article, event))
            logger.info(
                "[%s] Event extracted | article=%s | type=%s | commodity=%s | region=%s | confidence=%.2f",
                run_id,
                article.article_id,
                event.event_type,
                event.commodity,
                event.region,
                event.confidence,
            )
        stage_end(
            stage,
            started,
            "Converted trusted articles into structured market events with commodity, geography, urgency, and confidence.",
            [event.event_type for _, event in extracted_events[:8]],
            confidence=0.58,
        )

        started, stage = stage_start("portfolio_matching", "Portfolio Matching")
        raw_insights = []
        for article, event in extracted_events:
            affected_positions, affected_commodities = matcher.match(
                event,
                article.watchlist_hub_code,
                positions,
                watchlist,
            )
            analog = self.historical_service.find_analog(event)
            insight = await insight_service.build(
                event,
                article,
                affected_positions,
                affected_commodities,
                analog,
            )
            raw_insights.append(insight)
            logger.info(
                "[%s] Insight built | insight=%s | positions=%s | direction=%s | review=%s",
                run_id,
                insight.insight_id,
                len(affected_positions),
                insight.direction,
                insight.review_required,
            )
        stage_end(
            stage,
            started,
            "Mapped extracted events back onto concrete portfolio positions, including second-order propagation paths where relevant.",
            [position.position_id for insight in raw_insights for position in insight.affected_positions[:1]][:8],
            confidence=0.74,
        )

        started, stage = stage_start("insight_generation", "Insight Generation")
        insights = insight_service.group_for_feed(raw_insights)
        stage_end(
            stage,
            started,
            "Generated trader-ready summaries with direction, confidence, review points, citations, and prior-year analog context.",
            [insight.headline for insight in insights[:6]],
            confidence=0.88,
        )

        started, stage = stage_start("report_generation", "Report Generation")
        feed = [self._to_feed_item(item) for item in insights]
        report = self._build_report(positions, watchlist, insights, rejected_sources)
        stage_end(
            stage,
            started,
            "Assembled the dashboard-ready report payload, brief cards, workflow trace, and explainability artifacts.",
            [item.headline for item in feed[:6]],
            confidence=0.92,
        )

        response = RefreshResponse(
            run_id=run_id,
            generated_at=datetime.now(UTC),
            portfolio={
                "as_of_date": portfolio_data["as_of_date"],
                "total_positions": len(positions),
                "commodities": len(commodities),
                "regions": len(regions),
                "high_priority_positions": len([item for item in positions if item.exposure_rank <= 4]),
                "positions": [item.model_dump() for item in positions],
            },
            watchlist=watchlist,
            intelligence_feed=feed,
            accepted_sources=accepted_sources,
            rejected_sources=rejected_sources,
            insights=insights,
            workflow_trace=stages,
            report=report,
        )

        self.last_run = response
        (settings.runtime_dir / "latest_run.json").write_text(json.dumps(response.model_dump(mode="json"), indent=2))
        logger.info(
            "Pipeline complete | run_id=%s | feed=%s | insights=%s | rejected_sources=%s",
            run_id,
            len(feed),
            len(insights),
            len(rejected_sources),
        )
        return response

    def get_last_run(self) -> RefreshResponse | None:
        return self.last_run

    def _to_feed_item(self, insight) -> FeedItem:
        direction = "flat"
        if insight.direction == "upside_risk":
            direction = "up"
        elif insight.direction == "downside_risk":
            direction = "down"
        primary_source = insight.source_citations[0]
        return FeedItem(
            event_id=insight.insight_id,
            headline=insight.headline,
            commodity=insight.commodity,
            region=insight.region,
            direction=direction,
            confidence=insight.confidence,
            source=primary_source["name"],
            source_url=primary_source["url"],
            review_required=insight.review_required,
        )

    def _build_report(self, positions, watchlist, insights, rejected_sources) -> dict:
        direction_counts = Counter(item.direction for item in insights)
        return {
            "summary": f"{len(insights)} intelligence items generated across {len(watchlist)} watchlist entries.",
            "direction_breakdown": dict(direction_counts),
            "review_required_count": len([item for item in insights if item.review_required]),
            "rejected_source_count": len(rejected_sources),
            "watchlist_count": len(watchlist),
            "affected_position_count": len(
                {
                    position.position_id
                    for insight in insights
                    for position in insight.affected_positions
                }
            ),
            "explainability": {
                "steps": [
                    "Portfolio -> Watchlist -> News -> Verification -> Extraction -> Matching -> Insight -> Report"
                ],
                "why_it_matters": "Every brief item keeps direct links to the source article and the portfolio positions it affects.",
            },
        }


pipeline_service = PipelineService()
