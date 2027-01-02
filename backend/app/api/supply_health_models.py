"""Response models for supply health (``supply_health``)."""

from __future__ import annotations

from typing import Optional, Union

from pydantic import Field

from app.api.supply_models import SupplyModel


class ConnectorHealth(SupplyModel):
    connector_id: str
    name: str
    provider: str
    enabled: bool
    paused_reason: str
    calls_today: int
    interactive_calls_today: int
    budget: Optional[int]
    last_ok_at: Optional[str]
    last_error_code: str
    last_error_at: Optional[str]
    catalogue_failed_at: Optional[str]
    catalogue_error: str
    listings: int
    late: int
    failing: int
    late_by_hours: Union[int, float]
    oldest_read: Optional[str]


class TaskRun(SupplyModel):
    name: str
    every_seconds: int
    started_at: Optional[str]
    last_ok_at: Optional[str]
    last_error_at: Optional[str]
    next_at: Optional[str]
    last_error: str
    stuck: bool = Field(description="The last run started over an hour (or three intervals) ago and never ended: its worker died.")


class SupplyHealth(SupplyModel):
    """Calls against budget, errors and late reads per connector, and the periodic tasks' runs."""

    connectors: list[ConnectorHealth]
    tasks: list[TaskRun]


class LibraryCoverage(SupplyModel):
    """How much of the Component Database has stock figures and a price, and the same for parts nothing follows."""

    components: int
    with_stock_data: int = Field(description="Components a distributor gives a stock figure for, zero included.")
    in_stock: int
    priced: int
    untracked_parts: int
    untracked_priced: int
    connectors: dict[str, int] = Field(description="Of the priced untracked parts, how many each connector prices, by connector id.")
