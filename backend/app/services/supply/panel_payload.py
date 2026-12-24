"""What the KiCad panel gets from supply data (remote provider payload 0.4.0, additive).

A component resolves to its manufacturer part by manufacturer and part number. Search, list and
detail carry a one-line ``summary``; detail adds the per-distributor ``offers`` (``sources`` is already the inventory list), the approved
``alternates``, the ``insight`` and server-built ``links``.

Reads only: browsing never calls a distributor. Nothing here is sent to a role that cannot read
supply data, and a component Prism does not track simply has no summary.
"""

from __future__ import annotations

from datetime import datetime
import threading
import time
from typing import Any, Mapping, Sequence
from urllib.parse import urlencode

from app.services.supply import bom_lookup, clock, freshness, insights, outlook, part_insights, parts_view, price_quantity, pricing
from app.services.supply.assessment import service as assessment
from app.services.supply.bom_lookup import BomLine
from app.services.supply.forecast import views

MAX_RISKS = 2
_SEVERITY_ORDER = {"fatal": 0, "error": 1, "warning": 2, "ok": 3}

_DATA_VERSION_TTL_SECONDS = 30.0
_data_version_lock = threading.Lock()
_data_version_cache: dict[tuple[str, str], tuple[float, str]] = {}


def forget_data_version() -> None:
    """Clear the cached ``data_version`` value (after manual refresh or in tests)."""
    with _data_version_lock:
        _data_version_cache.clear()


def _conn_cache_key(conn, schema: str | None = None) -> tuple[str, str]:
    info = getattr(conn, "info", None)
    dsn = str(getattr(info, "dsn", "") or "")
    if schema is not None:
        return (dsn, schema)
    if hasattr(conn, "schema"):
        return (dsn, str(conn.schema or ""))
    # Real Postgres connections sharing one DSN can point at different search_path
    # schemas (e.g. disposable scratch schemas in tests). Reading the session GUC
    # keeps schemas isolated without scanning supply_offers.
    if hasattr(conn, "pgconn"):
        row = conn.execute("SHOW search_path").fetchone()
        if row is not None:
            resolved = next(iter(row.values())) if isinstance(row, Mapping) else row[0]
            return (dsn, str(resolved or ""))
    return (dsn, "")


def data_version(conn, *, schema: str | None = None) -> str:
    """Changes when supply data does, to a granularity the panel's caches can live with."""

    cache_key = _conn_cache_key(conn, schema)
    now = time.monotonic()
    with _data_version_lock:
        cached = _data_version_cache.get(cache_key)
        if cached is not None and (now - cached[0]) < _DATA_VERSION_TTL_SECONDS:
            return cached[1]
    row = conn.execute("SELECT COALESCE(MAX(fetched_at), 'epoch'::timestamptz) AS newest FROM supply_offers").fetchone()
    value = str(int(row["newest"].timestamp() // 600))
    with _data_version_lock:
        _data_version_cache[cache_key] = (time.monotonic(), value)
    return value


def _distributors(offers: Sequence[Mapping[str, Any]]) -> int:
    return len({o["connector_id"] for o in offers if o["stock"] > 0 and not o["marketplace"]})


def _summary(item: Mapping[str, Any], offers: Sequence[Mapping[str, Any]]) -> dict[str, Any]:
    return {
        "part_id": item["id"],
        "status": item["status"],
        "stock": item["stock"],
        "distributors": _distributors(offers),
        "lifecycle": item["lifecycle"],
        "unit_price": item["unit_price"],
        "price_quantity": item["price_quantity"],
        "currency": item["currency"],
        "fetched_at": item["fetched_at"],
        "watched": item["tracking"] is not None,
    }


def _resolve(conn, components: Sequence[Mapping[str, Any]]) -> dict[str, str]:
    """Component id to part id, for the components whose part Prism knows."""

    lines = [BomLine(str(c["id"]), str(c.get("manufacturer") or ""), str(c.get("mpn") or ""), 1) for c in components]
    resolved = bom_lookup.resolve_lines(lines, conn)
    return {key: part_id for key, (state, part_id, _how) in resolved.items() if state == bom_lookup.TRACKED and part_id}


def summaries(conn, components: Sequence[Mapping[str, Any]], role: str | None = None) -> dict[str, dict[str, Any]]:
    """A summary per tracked component, by component id. Components without one are left out."""

    if not components:
        return {}
    by_component = _resolve(conn, components)
    items, offers = parts_view.summaries_with_offers(conn, sorted(set(by_component.values())), role)
    standing = {item["id"]: item for item in items}
    return {
        component_id: _summary(standing[part_id], offers.get(part_id, []))
        for component_id, part_id in by_component.items()
        if part_id in standing
    }


def _incoming_rows(raw: object) -> list[list[Any]]:
    if not isinstance(raw, list):
        return []
    rows: list[list[Any]] = []
    for entry in raw:
        if isinstance(entry, (list, tuple)) and len(entry) >= 1:
            try:
                qty = int(entry[0])
            except (TypeError, ValueError):
                continue
            if qty < 1:
                continue
            expected = str(entry[1]).strip() if len(entry) > 1 and entry[1] else None
            rows.append([qty, expected])
    return rows


def _source_rows(offers: Sequence[Mapping[str, Any]], wanted: int) -> list[dict[str, Any]]:
    """Each offer at the part's price quantity, in its own currency."""

    rows = []
    for offer in offers:
        price, _currency, _quantity = pricing.native_price(offer, wanted)
        rows.append({
            "connector": offer["connector_name"],
            "provider": offer["provider"],
            "sku": offer["sku"],
            "stock": offer["stock"],
            "incoming": _incoming_rows(offer.get("incoming")),
            "marketplace": bool(offer["marketplace"]),
            "unit_price": price,
            "currency": offer["currency"],
            "moq": offer["moq"],
            "lead_time_days": offer["lead_time_days"],
            "product_url": offer["product_url"],
            "fetched_at": offer["fetched_at"].isoformat() if offer["fetched_at"] else None,
        })
    return sorted(rows, key=lambda row: (row["marketplace"], -row["stock"]))


def _links(origin: str, component_id: str, part_id: str) -> dict[str, str]:
    def library(**extra: str) -> str:
        return f"{origin}/?" + urlencode({"section": "library-manager", "libraryView": "catalog", "component": component_id, **extra})

    return {
        "component": library(),
        "sourcing": library(componentTab="sourcing"),
        # ``component`` brings KiCad's panel back to this component when the part page it opens there is closed.
        "supply": f"{origin}/?" + urlencode({"section": "supply", "supplyView": "parts", "part": part_id, "component": component_id}),
    }


def _risks(assessed: Mapping[str, Any], insight: Mapping[str, Any]) -> list[str]:
    """At most two lines on what to watch: the worst findings nobody has waived, then a drain."""

    open_findings = sorted(
        (f for f in assessed["findings"] if not (f["waiver"] and f["waiver"]["holds"])),
        key=lambda f: _SEVERITY_ORDER[f["severity"]],
    )
    lines = [f["text"] for f in open_findings]
    days = insights.rupture_expected_within(dict(insight))
    if days is not None:
        lines.append(f"Could run out in about {days} days at the recent rate.")
    return lines[:MAX_RISKS]


def _fresh_insight(conn, part_id: str, now: datetime) -> dict[str, Any] | None:
    """The precomputed ``supply_part_insights`` payload when present and fresh, else None."""

    row = conn.execute(
        f"""
        SELECT i.data
        FROM supply_part_insights i
        WHERE i.part_id = %s
          AND i.computed_at >= %s
          AND NOT {freshness.stale_sql("insight", "ARRAY[i.part_id]", "i")}
        """,
        (part_id, now - part_insights.RENEW_AFTER),
    ).fetchone()
    if row is None or row["data"] is None:
        return None
    return dict(row["data"])


def _insight_from_stored(stored: Mapping[str, Any]) -> dict[str, Any]:
    """Shape a precomputed ``supply_part_insights`` row to match ``insights.analyse()`` + lead fields."""

    raw_anomalies = stored.get("anomalies")
    raw_inputs = stored.get("inputs")
    return {
        "confidence": stored.get("confidence", insights.NONE),
        "trend": stored.get("trend"),
        "decrease_per_day": stored.get("decrease_per_day"),
        "days_to_zero": stored.get("days_to_zero"),
        "days_to_threshold": stored.get("days_to_threshold"),
        "pace": stored.get("pace"),
        "recent_decrease_per_day": stored.get("recent_decrease_per_day"),
        "days_to_zero_recent": stored.get("days_to_zero_recent"),
        "beyond_year": bool(stored.get("beyond_year")),
        "restocks": stored.get("restocks", 0),
        "restock_interval_days": stored.get("restock_interval_days"),
        "restock_expected_in_days": stored.get("restock_expected_in_days"),
        "zero_share": stored.get("zero_share"),
        "restock_latency_days": stored.get("restock_latency_days"),
        "volatility": stored.get("volatility"),
        "sources_change": stored.get("sources_change"),
        "concentration": stored.get("concentration"),
        "anomalies": list(raw_anomalies) if isinstance(raw_anomalies, list) else [],
        "seasonality": stored.get("seasonality"),
        "inputs": (
            dict(raw_inputs)
            if isinstance(raw_inputs, Mapping)
            else {
                "points": len(stored.get("spark") or ()),
                "span_days": 0,
                "points_in_run": 0,
                "current": stored.get("stock"),
            }
        ),
        "lead_gap_days": stored.get("lead_gap_days"),
        "lead_time_trend": stored.get("lead_time_trend"),
    }


def detail(conn, component: Mapping[str, Any], role: str | None, origin: str, now: datetime | None = None) -> dict[str, Any] | None:
    """Everything the panel shows for one component, or None when Prism does not track its part."""

    now = now or clock.now()
    component_id = str(component["id"])
    part_id = _resolve(conn, [component]).get(component_id)
    if part_id is None:
        return None
    items, offers = parts_view.summaries_with_offers(conn, [part_id], role)
    if not items:
        return None
    here = offers.get(part_id, [])
    stored = _fresh_insight(conn, part_id, now)
    if stored is not None:
        insight = _insight_from_stored(stored)
        outlook_label = outlook.LABELS.get(str(stored.get("outlook_band") or "unknown"), outlook.LABELS["unknown"])
        forecast_line = views.panel_line(conn, part_id, preloaded_forecast=stored.get("forecast"))
    else:
        detail_view = parts_view.part_detail(conn, part_id, now=now, role=role)
        insight = detail_view["insight"]
        outlook_label = detail_view["outlook"]["label"]
        forecast_line = views.panel_line(conn, part_id)
    assessed = assessment.assess_summaries(conn, items, offers, {}, now)[part_id]
    return {
        "summary": _summary(items[0], here),
        "offers": _source_rows(here, price_quantity.of_parts(conn, [part_id])[part_id]),
        "insight": insight,
        "outlook": outlook_label,
        "health": {"score": assessed["health"], "status": assessed["status"]},
        "risks": _risks(assessed, insight),
        "forecast": forecast_line,
        "links": _links(origin, component_id, part_id),
    }
