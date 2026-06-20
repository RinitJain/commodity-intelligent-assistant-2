from __future__ import annotations

from app.models import ExtractedEvent, HistoricalAnalog


STATIC_ANALOGS = {
    "GEOPOLITICAL_SUPPLY_DISRUPTION": HistoricalAnalog(
        title="2025 Hormuz Shipping Disruption",
        period="2025",
        impact="+4.0% Brent in the following week",
        relevance_note="Comparable shipping corridor disruption affecting seaborne crude risk premiums.",
    ),
    "SUPPLY_DISRUPTION_LOGISTICS": HistoricalAnalog(
        title="2025 Rotterdam Metal Drawdown",
        period="2025",
        impact="+3.2% LME Copper over four sessions",
        relevance_note="Warehouse withdrawals and logistics stress created similar availability pressure.",
    ),
    "WEATHER_SUPPLY_DISRUPTION": HistoricalAnalog(
        title="2025 Gulf Freeze-Off Event",
        period="2025",
        impact="+9.1% Henry Hub prompt-month move",
        relevance_note="Weather-driven production outage with similar Gulf supply sensitivity.",
    ),
    "REGULATORY_MARKET_KNOCKON": HistoricalAnalog(
        title="2025 Fertilizer Feedstock Spike",
        period="2025",
        impact="+6.5% European ammonia pricing",
        relevance_note="Second-order energy shock propagated into fertilizer markets.",
    ),
}


class HistoricalService:
    def find_analog(self, event: ExtractedEvent) -> HistoricalAnalog | None:
        return STATIC_ANALOGS.get(event.event_type)
