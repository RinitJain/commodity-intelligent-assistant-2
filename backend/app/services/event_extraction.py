from __future__ import annotations

from app.models import Article, ExtractedEvent, VerificationResult
from app.services.gemini import gemini_client


class EventExtractionService:
    async def extract(self, article: Article, verification: VerificationResult) -> ExtractedEvent:
        prompt = f"""
You are the event extraction stage for a commodity intelligence assistant.
Return JSON with keys:
event_type, commodity, region, summary, urgency, confidence, affected_entities, directional_bias, review_flag, review_reason.

Headline: {article.headline}
Commodity context: {article.commodity}
Geography context: {article.geography}
Article text: {article.raw_text}
Verification confidence: {verification.confidence}
"""
        response, llm_used = await gemini_client.generate_json(prompt, {})
        if response:
            confidence = min(float(response.get("confidence", verification.confidence)), 0.99)
            return ExtractedEvent(
                article_id=article.article_id,
                event_type=response.get("event_type", "MARKET_EVENT"),
                commodity=response.get("commodity", article.commodity),
                region=response.get("region", article.geography),
                summary=response.get("summary", article.headline),
                urgency=self._normalize_urgency(response.get("urgency")),
                confidence=confidence,
                affected_entities=response.get("affected_entities", []),
                directional_bias=response.get("directional_bias", "neutral"),
                review_flag=bool(response.get("review_flag", False)),
                review_reason=response.get("review_reason") if llm_used else None,
            )

        return self._heuristic_extract(article, verification)

    def _heuristic_extract(self, article: Article, verification: VerificationResult) -> ExtractedEvent:
        text = f"{article.headline} {article.raw_text}".lower()
        event_type = "SUPPLY_DEMAND"
        urgency = "medium"
        directional_bias = "neutral"
        affected_entities: list[str] = []

        if "hormuz" in text or "attack" in text or "war" in text:
            event_type = "GEOPOLITICAL_SUPPLY_DISRUPTION"
            urgency = "critical"
            directional_bias = "bullish"
            affected_entities.append("Strait of Hormuz")
        elif "storm" in text or "weather" in text or "freeze-off" in text:
            event_type = "WEATHER_SUPPLY_DISRUPTION"
            urgency = "high"
            directional_bias = "bullish"
        elif "inventory" in text or "withdrawal" in text or "warehouse" in text:
            event_type = "SUPPLY_DISRUPTION_LOGISTICS"
            urgency = "high"
            directional_bias = "bullish"
        elif "reliability" in text or "assessment" in text:
            event_type = "REGULATORY"
            urgency = "low"
            directional_bias = "neutral"
        elif "prices" in text and ("rise" in text or "higher" in text):
            directional_bias = "bullish"

        review_flag = "rumor" in text or "faster than expected" in text
        return ExtractedEvent(
            article_id=article.article_id,
            event_type=event_type,
            commodity=article.commodity,
            region=article.geography,
            summary=article.raw_text or article.headline,
            urgency=urgency,
            confidence=min(verification.confidence + 0.05, 0.95),
            affected_entities=affected_entities,
            directional_bias=directional_bias,
            review_flag=review_flag,
            review_reason="Conflicting or weakly corroborated narrative." if review_flag else None,
        )

    def _normalize_urgency(self, raw: str | None) -> str:
        if raw in {"low", "medium", "high", "critical"}:
            return raw
        return "medium"
