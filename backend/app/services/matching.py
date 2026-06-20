from __future__ import annotations

from app.models import ExtractedEvent, MatchedPosition, Position, WatchlistItem


class PortfolioMatcher:
    def __init__(self, location_map: dict) -> None:
        self.entity_map = location_map["entity_to_contract_resolution"]
        self.propagation_links = location_map["supply_chain_propagation_links"]

    def match(
        self,
        event: ExtractedEvent,
        article_hub_code: str,
        positions: list[Position],
        watchlist: list[WatchlistItem],
    ) -> tuple[list[MatchedPosition], list[str]]:
        direct_hubs = {article_hub_code}
        for entity_row in self.entity_map:
            if any(entity in event.affected_entities for entity in entity_row["named_entity"].split(" / ")):
                direct_hubs.update(entity_row["resolves_to_contracts"])
            elif entity_row["named_entity"] in event.summary:
                direct_hubs.update(entity_row["resolves_to_contracts"])

        propagated_hubs = set()
        for row in self.propagation_links:
            if row["upstream_contract"] in direct_hubs:
                propagated_hubs.add(row["downstream_contract"])

        affected_positions: list[MatchedPosition] = []
        commodities: set[str] = set()
        for position in positions:
            if position.hub_code in direct_hubs or position.hub_code in propagated_hubs:
                relation = "direct" if position.hub_code in direct_hubs else "propagated"
                detail = f"{position.contract} {position.direction} · {int(position.quantity)} {position.unit} · {position.geography}"
                affected_positions.append(
                    MatchedPosition(
                        position_id=position.position_id,
                        label=position.position_id,
                        detail=detail,
                        direction=position.direction,
                        impact_relation=relation,
                    )
                )
                commodities.add(position.commodity)

        if not affected_positions:
            for item in watchlist:
                if item.commodity == event.commodity and item.geography == event.region:
                    for position in positions:
                        if position.position_id in item.contributing_positions:
                            affected_positions.append(
                                MatchedPosition(
                                    position_id=position.position_id,
                                    label=position.position_id,
                                    detail=f"{position.contract} {position.direction} · {int(position.quantity)} {position.unit}",
                                    direction=position.direction,
                                    impact_relation="direct",
                                )
                            )
                            commodities.add(position.commodity)

        return affected_positions, sorted(commodities)
