from __future__ import annotations

import logging
from urllib.parse import urlparse

from app.models import Article, VerificationResult
from app.services.gemini import gemini_client


logger = logging.getLogger(__name__)


class SourceVerificationService:
    def __init__(self, trust_registry: dict) -> None:
        self.trust_registry = trust_registry["tiers"]
        self.source_to_tier: dict[str, str] = {}
        for tier, payload in self.trust_registry.items():
            for source in payload.get("sources", []):
                self.source_to_tier[source.lower()] = tier

    async def verify(self, article: Article) -> VerificationResult:
        tier = self._resolve_tier(article)
        registry_payload = self.trust_registry[tier]
        if tier == "UNLISTED":
            logger.info(
                "Source auto-rejected before extraction | article=%s | source=%s",
                article.article_id,
                article.source_name,
            )
            return VerificationResult(
                article_id=article.article_id,
                trusted=False,
                tier=tier,
                confidence=0.0,
                accepted=False,
                reason="Source is not in the trust registry and is auto-rejected before extraction.",
                llm_used=False,
            )

        prompt = f"""
You are the source verification stage for a commodity intelligence assistant.
Return JSON with keys: trusted (boolean), tier (string), confidence (0-1), reason (string).

Registry tier: {tier}
Headline: {article.headline}
Source: {article.source_name}
Article text: {article.raw_text}
"""
        llm_response, llm_used = await gemini_client.generate_json(prompt, {})
        confidence = float(llm_response.get("confidence", registry_payload["base_weight"])) if llm_response else registry_payload["base_weight"]
        confidence = min(confidence, registry_payload["confidence_ceiling"])
        trusted = bool(llm_response.get("trusted", True)) if llm_response else True
        reason = llm_response.get("reason") if llm_response else f"Accepted as {tier} source using registry-based trust controls."
        logger.info(
            "Source verification complete | article=%s | source=%s | tier=%s | accepted=%s | llm_used=%s | confidence=%.2f",
            article.article_id,
            article.source_name,
            tier,
            trusted,
            llm_used,
            confidence,
        )

        return VerificationResult(
            article_id=article.article_id,
            trusted=trusted,
            tier=tier,
            confidence=confidence,
            accepted=trusted,
            reason=reason,
            llm_used=llm_used,
        )

    def _resolve_tier(self, article: Article) -> str:
        direct = self.source_to_tier.get(article.source_name.lower())
        if direct:
            return direct

        hostname = urlparse(article.source_url or article.article_url).hostname or ""
        for source_name, tier in self.source_to_tier.items():
            if hostname and source_name.split()[0].lower() in hostname:
                return tier

        if article.source_tier_hint and article.source_tier_hint in self.trust_registry:
            return article.source_tier_hint
        return "UNLISTED"
