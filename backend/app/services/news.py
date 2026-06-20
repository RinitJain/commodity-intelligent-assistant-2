from __future__ import annotations

import hashlib
from datetime import UTC, datetime
from urllib.parse import quote_plus

import httpx

from app.config import settings
from app.models import Article, WatchlistItem


SOURCE_HOME_PAGES = {
    "World Bank Group": "https://www.worldbank.org",
    "Reuters": "https://www.reuters.com",
    "Bloomberg": "https://www.bloomberg.com",
    "ICE (Intercontinental Exchange) Notices": "https://www.ice.com",
    "LME (London Metal Exchange) Official Notices": "https://www.lme.com",
    "CME Group Notices": "https://www.cmegroup.com",
    "NOAA": "https://www.noaa.gov",
    "U.S. Energy Information Administration (EIA)": "https://www.eia.gov",
    "European Central Bank": "https://www.ecb.europa.eu",
    "S&P Global Commodity Insights": "https://www.spglobal.com/commodityinsights",
    "Platts": "https://www.spglobal.com/commodityinsights/en/platts",
    "Argus Media": "https://www.argusmedia.com",
    "ING Commodities Desk": "https://think.ing.com",
    "World Economic Forum": "https://www.weforum.org",
    "CRU Group": "https://www.crugroup.com",
    "FXStreet Commodity Desk": "https://www.fxstreet.com",
    "Financial Content / MarketMinute": "https://www.financialcontent.com",
    "Seeking Alpha": "https://seekingalpha.com",
}


class NewsService:
    async def retrieve(self, watchlist: list[WatchlistItem], corpus: dict) -> list[Article]:
        articles: list[Article] = []
        if settings.live_news_enabled:
            articles.extend(await self._fetch_live_articles(watchlist[:5]))
        if settings.use_demo_fallback:
            articles.extend(self._load_demo_articles(corpus))

        deduped: dict[str, Article] = {}
        for article in sorted(articles, key=lambda item: item.published_at, reverse=True):
            fingerprint = article.headline.lower().strip()
            deduped[fingerprint] = article
        return list(deduped.values())

    async def _fetch_live_articles(self, watchlist: list[WatchlistItem]) -> list[Article]:
        found: list[Article] = []
        async with httpx.AsyncClient(timeout=20.0, follow_redirects=True) as client:
            for item in watchlist:
                query = f'"{item.commodity}" "{item.contract}" "{item.geography}"'
                url = (
                    "https://api.gdeltproject.org/api/v2/doc/doc"
                    f"?query={quote_plus(query)}&mode=ArtList&maxrecords=4&format=json&sort=DateDesc"
                )
                try:
                    response = await client.get(url)
                    response.raise_for_status()
                    rows = response.json().get("articles", [])
                except Exception:
                    rows = []

                for row in rows:
                    article_url = row.get("url")
                    if not article_url:
                        continue
                    source_name = row.get("sourceCommonName") or row.get("domain") or "Unknown source"
                    article_id = hashlib.md5(article_url.encode(), usedforsecurity=False).hexdigest()[:12]
                    found.append(
                        Article(
                            article_id=f"live-{article_id}",
                            headline=row.get("title") or "Untitled article",
                            source_name=source_name,
                            source_url=f"https://{row.get('domain')}" if row.get("domain") else article_url,
                            article_url=article_url,
                            published_at=self._parse_dt(row.get("seendate")),
                            geography=item.geography,
                            commodity=item.commodity,
                            watchlist_hub_code=item.hub_code,
                            raw_text=row.get("socialimage") or row.get("title") or "",
                            source_kind="live",
                        )
                    )
        return found

    def _load_demo_articles(self, corpus: dict) -> list[Article]:
        articles: list[Article] = []
        for row in corpus["events"]:
            match = row.get("matches_watchlist_item")
            if not match:
                continue
            source_url = SOURCE_HOME_PAGES.get(row["source"], "https://news.google.com")
            articles.append(
                Article(
                    article_id=row["event_id"],
                    headline=row["headline"],
                    source_name=row["source"],
                    source_url=source_url,
                    article_url=source_url,
                    published_at=self._parse_dt(row["publish_date"]),
                    geography=match["geography"],
                    commodity=match["commodity"],
                    watchlist_hub_code="",
                    raw_text=row["raw_text_excerpt"],
                    source_kind="demo",
                    source_tier_hint=row.get("source_tier"),
                )
            )
        return articles

    def _parse_dt(self, raw: str | None) -> datetime:
        if not raw:
            return datetime.now(UTC)
        for fmt in ("%Y%m%dT%H%M%SZ", "%Y-%m-%d", "%Y-%m-%dT%H:%M:%S"):
            try:
                return datetime.strptime(raw, fmt).replace(tzinfo=UTC)
            except ValueError:
                continue
        return datetime.now(UTC)
