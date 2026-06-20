from __future__ import annotations

from collections import defaultdict

from app.models import Position, WatchlistItem


class WatchlistService:
    def __init__(self, location_map: dict) -> None:
        self.location_map = location_map
        self.contract_rows = {
            row["hub_code"]: row for row in location_map["contract_geography_map"]
        }

    def derive(self, positions: list[Position]) -> list[WatchlistItem]:
        grouped: dict[str, dict] = defaultdict(
            lambda: {
                "positions": [],
                "signed_exposure": 0.0,
                "abs_exposure": 0.0,
                "rank": 10**9,
            }
        )

        for position in positions:
            bucket = grouped[position.hub_code]
            bucket["positions"].append(position)
            bucket["abs_exposure"] += position.quantity
            bucket["signed_exposure"] += position.quantity * (1 if position.direction == "LONG" else -1)
            bucket["rank"] = min(bucket["rank"], position.exposure_rank)

        watchlist: list[WatchlistItem] = []
        for hub_code, payload in grouped.items():
            base = payload["positions"][0]
            mapping = self.contract_rows.get(hub_code, {})
            signed = payload["signed_exposure"]
            direction = "NEUTRAL"
            if signed > 0:
                direction = "LONG"
            elif signed < 0:
                direction = "SHORT"

            total_units = f'{int(payload["abs_exposure"])} {base.unit}'
            watchlist.append(
                WatchlistItem(
                    rank=payload["rank"],
                    commodity=base.commodity,
                    contract=base.contract,
                    geography=base.geography,
                    hub_code=hub_code,
                    net_direction=direction,
                    contributing_positions=[item.position_id for item in payload["positions"]],
                    total_exposure=payload["abs_exposure"],
                    total_exposure_units=total_units,
                    unit=base.unit,
                    linked_regions=mapping.get("linked_regions", []),
                )
            )

        return sorted(watchlist, key=lambda item: item.rank)
