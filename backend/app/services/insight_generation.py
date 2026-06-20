from __future__ import annotations

from collections import defaultdict

from app.models import (
    Article,
    ExtractedEvent,
    HistoricalAnalog,
    Insight,
    MatchedPosition,
)
from app.services.gemini import gemini_client


class InsightGenerationService:
    async def build(
        self,
        event: ExtractedEvent,
        article: Article,
        affected_positions: list[MatchedPosition],
        affected_commodities: list[str],
        analog: HistoricalAnalog | None,
    ) -> Insight:
        direction = self._direction_from_event(event, affected_positions)
        prompt = f"""
You are the insight generation stage for a trader-facing commodity intelligence assistant.
Return JSON with keys:
headline, summary, direction, confidence, review_points.

Event summary: {event.summary}
Event type: {event.event_type}
Commodity: {event.commodity}
Region: {event.region}
Affected positions: {[p.detail for p in affected_positions]}
Historical analog: {analog.model_dump() if analog else "None"}
"""
        response, _ = await gemini_client.generate_json(prompt, {})
        headline = response.get("headline") if response else article.headline
        summary = response.get("summary") if response else self._fallback_summary(event, affected_positions, analog)
        confidence = min(float(response.get("confidence", event.confidence)) if response else event.confidence, 0.99)
        review_points = response.get("review_points", []) if response else self._fallback_review_points(event)

        return Insight(
            insight_id=f"ins-{article.article_id}",
            commodity=event.commodity,
            region=event.region,
            headline=headline,
            summary=summary,
            direction=response.get("direction", direction) if response else direction,
            confidence=confidence,
            affected_positions=affected_positions,
            affected_commodities=affected_commodities,
            review_points=review_points,
            source_citations=[
                {
                    "name": article.source_name,
                    "url": article.article_url,
                    "source_url": article.source_url,
                }
            ],
            historical_analog=analog,
            review_required=event.review_flag,
        )

    def group_for_feed(self, insights: list[Insight]) -> list[Insight]:
        grouped: dict[tuple[str, str], Insight] = {}
        for insight in sorted(insights, key=lambda item: item.confidence, reverse=True):
            key = (insight.commodity, insight.region)
            if key not in grouped:
                grouped[key] = insight
                continue
            current = grouped[key]
            current.source_citations.extend(insight.source_citations)
            current.review_points = list(dict.fromkeys(current.review_points + insight.review_points))
            current.confidence = max(current.confidence, insight.confidence)
        return list(grouped.values())

    def _direction_from_event(self, event: ExtractedEvent, positions: list[MatchedPosition]) -> str:
        if event.directional_bias == "neutral":
            return "neutral"
        if not positions:
            return "neutral"
        longs = sum(1 for item in positions if item.direction == "LONG")
        shorts = sum(1 for item in positions if item.direction == "SHORT")
        if event.directional_bias == "bullish":
            return "upside_risk" if longs >= shorts else "downside_risk"
        return "downside_risk" if longs >= shorts else "upside_risk"

    def _fallback_summary(
        self,
        event: ExtractedEvent,
        positions: list[MatchedPosition],
        analog: HistoricalAnalog | None,
    ) -> str:
        analog_text = ""
        if analog:
            analog_text = f" Similar 2025 analog: {analog.title}, which saw {analog.impact}."
        exposure_text = "No mapped portfolio positions." if not positions else f"Affects {len(positions)} mapped portfolio positions."
        return f"{event.summary} {exposure_text}{analog_text}"

    def _fallback_review_points(self, event: ExtractedEvent) -> list[str]:
        notes = ["Validate whether the event is still active before trading."]
        if event.review_flag:
            notes.append("Conflicting or weakly corroborated reporting requires human review.")
        if event.urgency in {"high", "critical"}:
            notes.append("Review hedge coverage for the exposed book immediately.")
        return notes
