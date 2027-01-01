"""How one product stands in supply: its parts, releases and line notes.

Reads the lines stored when the project's BOM was read (``usage``), never a checked-out commit, and calls no
distributor. A release is judged again against today's data so the page can say what changed since.
"""

from __future__ import annotations

import json

from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Any, Mapping, Sequence, cast

from app.services.supply import attention, bom_comments, clock, bom_lookup, cost_history, freshness, tracking, usage
from app.services.supply import settings as supply_settings

_WORST_FIRST = {"fatal": 0, "error": 1, "warning": 2, "unknown": 3, "ok": 4}
MAX_RELEASES = 20
COST_HISTORY_DAYS = 180
# Build sizes the page's cost curve is worked out for, and the chosen one.
CURVE_SIZES = (1, 10, 100, 1_000, 10_000)
# Lines the "where the money goes" list names before it says "other".
TOP_LINES = 10
# What changed since a release is told for parts that were fine then and are not now.
_GOOD = ("ok", "warning", None)
_BAD = ("error", "fatal")


# "Spares as the workspace has them set", until the request names its own.
DEFAULT = "default"


def attrition_of(spares: str) -> float | None | str:
    """The spares a request asks for: "auto" is by package (None), a number is that percent for every part, empty is the workspace's
    setting (``DEFAULT``)."""

    text = (spares or "").strip().lower()
    if text == "auto":
        return None
    if not text:
        return DEFAULT
    try:
        percent = float(text)
    except ValueError as exc:
        raise ValueError("Spares are \"auto\" or a percent from 0 to 100.") from exc
    if not 0 <= percent <= 100:
        raise ValueError("Spares are \"auto\" or a percent from 0 to 100.")
    return percent


def bom_line(row: dict[str, Any]) -> bom_lookup.BomLine:
    """A stored BOM row as a line to look up, with the component its symbol places."""

    return bom_lookup.BomLine(
        row["key"], row["manufacturer"], row["mpn"], row["quantity"], prism_id=row.get("prism_id") or "", lcsc=row["lcsc"],
        value=row.get("value") or "", footprint=row.get("footprint") or "",
    )


def _parts_with_ids(
    conn, rows: list[dict[str, Any]], build_quantity: int, notes: dict[str, int], attrition_percent: float | None = 0, *, curve: bool = True,
) -> tuple[list[dict[str, Any]], dict[str, Any], list[dict[str, Any]], list[str]]:
    """The BOM lines as the page and the MCP tool read them, the rollup, the cost curve (empty without ``curve``), and referenced part
    ids."""

    lines = [bom_line(row) for row in rows]
    # What is read does not depend on the build size: it is read once, and priced for the chosen size and for the curve.
    loaded = bom_lookup.load(conn, lines, **bom_lookup.library_readers(conn))
    result = bom_lookup.price(conn, loaded, build_quantity, attrition_percent)
    costs = bom_lookup.cost_curve(loaded, sorted({*CURVE_SIZES, build_quantity}), attrition_percent) if curve else []
    part_ids = sorted({entry["part_id"] for entry in result["lines"].values() if entry.get("part_id")})
    alerts = attention.open_counts(conn, clock.now(), attention.PART, part_ids) if part_ids else {}
    converted = bool(result["rollup"]["converted"])
    parts = []
    for row in rows:
        entry = result["lines"][row["key"]]
        part_id = entry.get("part_id")
        buy = entry.get("buy") or {}
        parts.append({
            "key": row["key"], "manufacturer": row["manufacturer"], "mpn": row["mpn"], "quantity": row["quantity"],
            "references": row["references"], "part_id": part_id, "state": entry["state"], "status": entry.get("status"),
            "stock": entry.get("stock"), "lifecycle": entry.get("lifecycle"), "short": bool(entry.get("short")),
            # The unit price in its offer's currency, and in the total's currency (what the line cost is made of) when converted.
            "unit_price": buy.get("unit_price"), "unit_currency": buy.get("currency"),
            "unit_price_in_total": _unit_in_total(buy) if converted else buy.get("unit_price"), "buy_quantity": buy.get("quantity"), "test_data": bool(buy.get("test_data")), "notes": notes.get(row["key"], 0), "need": entry.get("need"),
            # The line's cost for the build, in the total's currency; none for a line bought with another line or not priced.
            "line_cost": None if entry.get("bought_with") or not buy else (buy.get("in_base") if converted else buy.get("extended")),
            "alerts": alerts.get(part_id, 0),
            "prism_id": row.get("prism_id") or "", "in_library": entry.get("in_library"),
            "alternates": entry.get("alternates") or [], "status_from": entry.get("status_from"),
            "stores": entry.get("stores"),
        })
    parts.sort(key=lambda part: (_WORST_FIRST.get(part["status"] or "unknown", 3), part["mpn"]))
    rollup_part_ids = [*loaded.per_board, *(other for others in loaded.alternates.values() for other in others)]
    return parts, result["rollup"], costs, rollup_part_ids


def _parts(
    conn, rows: list[dict[str, Any]], build_quantity: int, notes: dict[str, int], attrition_percent: float | None = 0,
) -> tuple[list[dict[str, Any]], dict[str, Any], list[dict[str, Any]]]:
    """The BOM lines as the page and the MCP tool read them, the rollup for the build, and the cost curve."""

    parts, rollup, curve, _part_ids = _parts_with_ids(conn, rows, build_quantity, notes, attrition_percent)
    return parts, rollup, curve


def _unit_in_total(buy: dict[str, Any]) -> str | None:
    """A purchase's unit price in the total's currency: its converted cost over the pieces bought."""

    if not buy.get("in_base") or not buy.get("quantity"):
        return None
    return format((Decimal(buy["in_base"]) / int(buy["quantity"])).quantize(Decimal("0.0001")).normalize(), "f")


def _releases(conn, project_id: str, now_status: dict[str, str | None], boards: int) -> list[dict[str, Any]]:
    """Each release's frozen snapshot, with the parts that were fine then and are not today. Only a snapshot assessed for the
    build the page shows is compared: one made for another build size (or before snapshots carried one) says nothing about it."""

    rows = conn.execute(
        "SELECT build_id, tag, created_at, health, status, assessment FROM supply_release_snapshots WHERE project_id = %s "
        "ORDER BY created_at DESC LIMIT %s",
        (project_id, MAX_RELEASES),
    ).fetchall()
    releases = []
    for row in rows:
        changed = []
        comparable = row["assessment"].get("boards") == boards
        for line in row["assessment"].get("lines", []) if comparable else ():
            part_id = line.get("part_id")
            if part_id and line.get("status") in _GOOD and now_status.get(part_id) in _BAD:
                changed.append({"part_id": part_id, "manufacturer": line["manufacturer"], "mpn": line["mpn"], "was": line.get("status"), "now": now_status[part_id]})
        releases.append({
            "build_id": row["build_id"], "tag": row["tag"], "created_at": row["created_at"].isoformat(),
            "health": float(row["health"]) if row["health"] is not None else None, "status": row["status"],
            "parts": row["assessment"].get("parts", 0), "needing_a_look": row["assessment"].get("needing_a_look", 0),
            "changed_since": changed,
        })
    return releases


# What of the day's rollup is kept with its cost: the boards the stock covers, the money out and what is left over.
KEPT_ROLLUP = ("can_build", "cost_build", "waste_cost", "at_risk", "needs_a_look", "short", "tracked", "lines")


def snapshot_costs(conn, now: datetime) -> int:
    """Write today's cost per board of every tracked project and variant that has a cost, worked out for the project's usual build.
    Once a day; returns rows written."""

    today = now.astimezone(timezone.utc).date()
    written = 0
    for project in tracking.list_tracked_projects(conn):
        for variant in project["variants"]:
            boards = int(project["build_quantity"])
            kept = conn.execute(
                "SELECT build_quantity FROM supply_bom_cost_history WHERE project_id = %s AND variant = %s AND day = %s", (project["project_id"], variant, today)
            ).fetchone()
            if kept and kept["build_quantity"] == boards:
                continue
            if kept:
                # The usual build changed since today's row was written: the row is for another size, so it is worked out again.
                conn.execute("DELETE FROM supply_bom_cost_history WHERE project_id = %s AND variant = %s AND day = %s", (project["project_id"], variant, today))
            rollup = usual_rollup(conn, project, variant)
            if rollup is None or rollup["cost_per_board"] is None or not rollup["currency"]:
                continue
            conn.execute(
                "INSERT INTO supply_bom_cost_history (project_id, variant, day, cost_per_board, currency, lines, lines_priced, rollup, build_quantity) "
                "VALUES (%s, %s, %s, %s, %s, %s, %s, %s::jsonb, %s) ON CONFLICT DO NOTHING",
                (project["project_id"], variant, today, rollup["cost_per_board"], rollup["currency"], rollup["lines"], rollup["lines_priced"],
                 json.dumps({key: rollup.get(key) for key in KEPT_ROLLUP}), boards),
            )
            written += 1
    return written


def _cost_history(conn, project_id: str, variant: str) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """The days to draw, and the days left out as one price read wrong (see ``cost_history``)."""

    kept, left_out = cost_history.series(conn, project_id, variant, COST_HISTORY_DAYS)

    def shown(row: dict[str, Any]) -> dict[str, Any]:
        return {"day": row["day"].isoformat(), "cost_per_board": format(row["cost_per_board"], "f"), "currency": row["currency"], "boards": row["build_quantity"]}

    return [shown(row) for row in kept], [shown(row) for row in left_out]


def _where_the_money_goes(parts: list[dict[str, Any]], converted: bool) -> dict[str, Any] | None:
    """The lines that cost the most for the build, with their share, then what all the other lines cost. None when nothing is
    priced, or when the costs are in more than one currency (no rate to bring them to the total's): they cannot be added."""

    if not converted and len({part.get("unit_currency") for part in parts if part.get("line_cost") not in (None, "")}) > 1:
        return None
    priced = sorted(
        ((float(part["line_cost"]), part) for part in parts if part.get("line_cost") not in (None, "")), key=lambda pair: -pair[0],
    )
    total = sum(cost for cost, _part in priced)
    if not priced or total <= 0:
        return None
    top = [
        {"key": part["key"], "part_id": part["part_id"], "mpn": part["mpn"], "manufacturer": part["manufacturer"], "cost": format(cost, ".2f"), "share": round(cost / total, 4)}
        for cost, part in priced[:TOP_LINES]
    ]
    rest = priced[TOP_LINES:]
    return {
        "lines": top, "other": {"count": len(rest), "cost": format(sum(cost for cost, _part in rest), ".2f"), "share": round(sum(cost for cost, _part in rest) / total, 4)},
        "total": format(total, ".2f"),
    }


def usual_attrition(conn, tracked: dict[str, Any] | None) -> float | None:
    """The spares a project is costed with when nothing asks for others: its own when it is tracked and has them, else the workspace's."""

    chosen = attrition_of((tracked or {}).get("spares") or "")
    return supply_settings.load(conn).spares.default_attrition() if chosen == DEFAULT else chosen


# A kept rollup older than this is worked out again even with no mark: "read is late" and other findings move with the clock.
ROLLUP_MAX_AGE = timedelta(hours=1)


def _kept_rollup_entries(
    conn, wanted: Sequence[tuple[str, str]]
) -> dict[tuple[str, str], dict[str, Any]]:
    """Cached rollup rows for ``wanted`` with freshness and direct-invalidation flags.

    ``fresh`` is True when no mark or age limit invalidated the row.
    ``direct_stale`` is True only when a direct project-specific mark (such as
    changing the project's usual build, spares, or BOM) invalidated it, as
    opposed to a broadcast ``*`` mark, a catalog mark (a catalog edit scoped to
    the projects it touches) or a part update.
    """

    if not wanted:
        return {}
    rows = conn.execute(
        """
        SELECT r.project_id, r.variant, r.data,
               (r.computed_at > %s AND NOT {stale}) AS fresh,
               ({direct_stale}) AS direct_stale
        FROM supply_project_rollups r
        JOIN unnest(%s::text[], %s::text[]) AS w(project_id, variant)
          ON r.project_id = w.project_id AND r.variant = w.variant
        WHERE (jsonb_typeof(r.data->'rollup') IS DISTINCT FROM 'object' OR r.data->'rollup' ? 'unchecked')
        """
        .replace("{stale}", freshness.stale_sql("rollup", "(ARRAY[r.project_id] || r.part_ids)", "r"))
        .replace("{direct_stale}", freshness.stale_sql("rollup", "ARRAY[r.project_id]", "r", include_wildcard=False, kinds=("rollup",))),
        (clock.now() - ROLLUP_MAX_AGE, [project_id for project_id, _ in wanted], [variant for _, variant in wanted]),
    ).fetchall()
    return {
        (row["project_id"], row["variant"]): {
            "data": row["data"],
            "fresh": bool(row["fresh"]),
            "direct_stale": bool(row["direct_stale"]),
        }
        for row in rows
    }


def _kept_rollup(conn, project_id: str, variant: str) -> tuple[bool, dict[str, Any] | None]:
    """(found, rollup) for a kept rollup no mark has made stale since it was worked out."""

    kept = _kept_rollups(conn, [(project_id, variant)])
    return ((project_id, variant) in kept, kept.get((project_id, variant)))


def _kept_rollups(conn, wanted: Sequence[tuple[str, str]]) -> dict[tuple[str, str], dict[str, Any] | None]:
    """The kept rollups no mark has made stale since they were worked out, by (project, variant); stale or missing ones are left out."""

    entries = _kept_rollup_entries(conn, wanted)
    return {key: entry["data"].get("rollup") for key, entry in entries.items() if entry["fresh"]}


def _keep_rollup(
    conn,
    project_id: str,
    variant: str,
    seen: str,
    rollup: dict[str, Any] | None,
    part_ids: list[str],
    *,
    overview_data: dict[str, Any] | None = None,
) -> None:
    # Keeping it is a favour to the next reader: never wait for a row another transaction holds.
    if conn.execute(
        "SELECT 1 FROM supply_project_rollups WHERE project_id = %s AND variant = %s FOR UPDATE SKIP LOCKED", (project_id, variant)
    ).fetchone() is None and conn.execute(
        "SELECT 1 FROM supply_project_rollups WHERE project_id = %s AND variant = %s", (project_id, variant)
    ).fetchone():
        return
    payload: dict[str, Any] = {"rollup": rollup}
    if overview_data is not None:
        payload["overview"] = overview_data
    conn.execute(
        """
        INSERT INTO supply_project_rollups (project_id, variant, data, part_ids, seen, snap, own, computed_at)
        VALUES (%s, %s, %s::jsonb, %s, %s, pg_snapshot_xmin(%s::pg_snapshot)::text::bigint, {own}, %s)
        ON CONFLICT (project_id, variant) DO UPDATE SET data = EXCLUDED.data, part_ids = EXCLUDED.part_ids, seen = EXCLUDED.seen,
            snap = EXCLUDED.snap, own = EXCLUDED.own, computed_at = EXCLUDED.computed_at
        """.replace("{own}", freshness.OWN_SQL),
        (project_id, variant, json.dumps(payload, default=str), sorted(set(part_ids)), seen, seen, clock.now()),
    )


def _schedule_rollup_refresh(
    conn,
    project_id: str,
    variant: str,
    *,
    include_overview: bool = False,
) -> None:
    def refresh(bg_conn) -> None:
        tracked = tracking.tracked_project(bg_conn, project_id)
        if tracked is None:
            return
        if include_overview:
            overview(bg_conn, project_id, variant, allow_stale=False)
        else:
            usual_rollup(bg_conn, tracked, variant, allow_stale=False)

    freshness.schedule_background_refresh(conn, f"rollup:{project_id}:{variant}", refresh)


def usual_rollup(
    conn, project: dict[str, Any], variant: str, *, allow_stale: bool = False
) -> dict[str, Any] | None:
    """A tracked project's rollup at its usual build and spares, as its page shows it when nothing else is asked for. None without a BOM.

    Kept per project and design: worked out again only after something it is made from changed (``schema.derived.SOURCES``, ``freshness``).
    When ``allow_stale`` is True and a previously computed row exists without a direct project-level invalidation, serves the cached
    rollup immediately (stale-while-revalidate) and triggers a deduplicated background refresh.
    """

    project_id = project["project_id"]
    entry = _kept_rollup_entries(conn, [(project_id, variant)]).get((project_id, variant))
    if entry is not None:
        if entry["fresh"]:
            return entry["data"].get("rollup")
        if allow_stale and not entry["direct_stale"] and freshness.background_refresh_enabled():
            had_overview = isinstance(entry["data"].get("overview"), dict)
            _schedule_rollup_refresh(conn, project_id, variant, include_overview=had_overview)
            return entry["data"].get("rollup")
    seen = freshness.seen(conn)[0]
    rows = usage.project_rows(conn, project_id, variant)
    part_ids: list[str] = []
    rollup: dict[str, Any] | None = None
    if rows:
        loaded = bom_lookup.load(conn, [bom_line(row) for row in rows], **bom_lookup.library_readers(conn))
        # As it comes back from being kept (numbers as JSON gives them), so a kept and a fresh rollup read the same.
        rollup = json.loads(json.dumps(bom_lookup.price(conn, loaded, int(project["build_quantity"]), usual_attrition(conn, project))["rollup"], default=str))
        part_ids = [*loaded.per_board, *(other for others in loaded.alternates.values() for other in others)]
    _keep_rollup(conn, project_id, variant, seen, rollup, part_ids)
    return rollup


def usual_rollups(
    conn, wanted: Sequence[tuple[dict[str, Any], str]], *, allow_stale: bool = False
) -> dict[str, dict[str, Any] | None]:
    """``usual_rollup`` for several tracked projects, by project id: the kept ones in one read, only stale ones worked out."""

    entries = _kept_rollup_entries(conn, [(project["project_id"], variant) for project, variant in wanted])
    result: dict[str, dict[str, Any] | None] = {}
    swr_enabled = allow_stale and freshness.background_refresh_enabled()
    for project, variant in wanted:
        project_id = project["project_id"]
        entry = entries.get((project_id, variant))
        if entry is not None and entry["fresh"]:
            result[project_id] = entry["data"].get("rollup")
        elif entry is not None and swr_enabled and not entry["direct_stale"]:
            result[project_id] = entry["data"].get("rollup")
            had_overview = isinstance(entry["data"].get("overview"), dict)
            _schedule_rollup_refresh(conn, project_id, variant, include_overview=had_overview)
        else:
            result[project_id] = usual_rollup(conn, project, variant, allow_stale=False)
    return result


def refresh_rollups(conn) -> int:
    """Work out every tracked project's stale rollup now, so the next reader finds it kept. Returns how many were worked out."""

    worked = 0
    for project in tracking.list_tracked_projects(conn):
        variant = (project["variants"] or [""])[0]
        if not _kept_rollup(conn, project["project_id"], variant)[0]:
            usual_rollup(conn, project, variant)
            worked += 1
    return worked


def build_of(
    conn, project_id: str, build_quantity: int | None, attrition_percent: float | None | str, fallback_build: int = 100,
) -> tuple[dict[str, Any] | None, int, float | None]:
    """The tracked project, and the build and spares a page prices for: as asked, else the project's usual ones, else
    ``fallback_build`` boards with the workspace's spares. An empty ``project_id`` is no project."""

    tracked = tracking.tracked_project(conn, project_id) if project_id else None
    spares = usual_attrition(conn, tracked) if attrition_percent == DEFAULT else cast(float | None, attrition_percent)
    if build_quantity is None:
        build_quantity = (int(tracked["build_quantity"]) if tracked else None) or fallback_build
    return tracked, build_quantity, spares


def _notes_by_line(notes: list[dict[str, Any]]) -> dict[str, int]:
    counted: dict[str, int] = {}
    for note in notes:
        counted[note["line_key"]] = counted.get(note["line_key"], 0) + 1
    return counted


def project_lines(
    conn, project_id: str, variant: str = "", build_quantity: int | None = None, attrition_percent: float | None | str = DEFAULT,
) -> list[dict[str, Any]]:
    """The project's BOM lines priced for a build, as the overview's ``parts`` has them; empty when the BOM has not been read."""

    tracked, build_quantity, attrition_percent = build_of(conn, project_id, build_quantity, attrition_percent)
    rows = usage.project_rows(conn, project_id, variant)
    if not rows:
        return []
    notes_by_line = _notes_by_line(bom_comments.for_project(conn, project_id))
    # The usual build's lines are kept with the overview: a page, a sort or a chip reads them instead of pricing the BOM again.
    if _is_usual(conn, tracked, build_quantity, attrition_percent):
        kept = _kept_overview(conn, project_id, variant, build_quantity, attrition_percent)
        if kept is not None:
            return _overlay_live_part_fields(conn, kept["overview"]["parts"], notes_by_line)
    return _parts_with_ids(conn, rows, build_quantity, notes_by_line, attrition_percent, curve=False)[0]


def _is_usual(conn, tracked: dict[str, Any] | None, build_quantity: int, attrition_percent: float | None) -> bool:
    """Whether this is the tracked project's usual build and spares: the one build whose overview is kept."""

    return tracked is not None and build_quantity == int(tracked["build_quantity"]) and attrition_percent == usual_attrition(conn, tracked)


def _kept_overview(
    conn, project_id: str, variant: str, build_quantity: int, attrition_percent: float | None, *, allow_stale: bool = True,
) -> dict[str, Any] | None:
    """The kept overview of the usual build, when it can be served: ``overview`` and ``rollup`` from the kept row, ``refresh`` when
    it is stale but still served (only a broadcast or part mark made it stale, and a background refresh will work it out again)."""

    entry = _kept_rollup_entries(conn, [(project_id, variant)]).get((project_id, variant))
    if entry is None:
        return None
    cached = entry["data"].get("overview")
    if not (
        isinstance(cached, dict)
        and cached.get("build_quantity") == build_quantity
        and cached.get("attrition_percent") == attrition_percent
        and isinstance(cached.get("parts"), list)
        and isinstance(cached.get("cost_curve"), list)
        and isinstance(entry["data"].get("rollup"), dict)
    ):
        return None
    if entry["fresh"]:
        return {"overview": cached, "rollup": entry["data"]["rollup"], "refresh": False}
    if allow_stale and not entry["direct_stale"] and freshness.background_refresh_enabled():
        return {"overview": cached, "rollup": entry["data"]["rollup"], "refresh": True}
    return None


def _overlay_live_part_fields(
    conn, cached_parts: Sequence[dict[str, Any]], notes_by_line: Mapping[str, int]
) -> list[dict[str, Any]]:
    part_ids = sorted({part["part_id"] for part in cached_parts if part.get("part_id")})
    alerts = attention.open_counts(conn, clock.now(), attention.PART, part_ids) if part_ids else {}
    return [
        {**part, "notes": notes_by_line.get(part["key"], 0), "alerts": alerts.get(part.get("part_id"), 0)}
        for part in cached_parts
    ]


def overview(
    conn,
    project_id: str,
    variant: str = "",
    build_quantity: int | None = None,
    attrition_percent: float | None | str = DEFAULT,
    *,
    allow_stale: bool = True,
) -> dict[str, Any]:
    """``build_quantity`` None is the tracked project's usual build, else 100; ``attrition_percent`` ``DEFAULT`` is the project's own
    spares when it is tracked and has them, else the workspace's."""

    tracked, build_quantity, attrition_percent = build_of(conn, project_id, build_quantity, attrition_percent)
    usual = int(tracked["build_quantity"]) if tracked else None
    is_usual = _is_usual(conn, tracked, build_quantity, attrition_percent)
    # Capture the freshness snapshot BEFORE reading BOM rows so any concurrent
    # BOM write that commits while we read invalidates the cached overview.
    seen = freshness.seen(conn)[0] if is_usual else ""
    rows = usage.project_rows(conn, project_id, variant)
    notes = bom_comments.for_project(conn, project_id)
    notes_by_line = _notes_by_line(notes)
    # The BOM was read even when this design has no fitted lines: the usage row is written with line_count 0.
    has_usage = conn.execute("SELECT 1 FROM supply_bom_usage_projects WHERE project_id = %s", (project_id,)).fetchone() is not None
    if not rows:
        return {
            "available": False, "has_usage": has_usage, "variants": usage.project_variants(conn, project_id), "variant": variant,
            "releases": [], "notes": notes,
        }

    parts: list[dict[str, Any]] | None = None
    rollup: dict[str, Any] | None = None
    curve: list[dict[str, Any]] | None = None
    money: dict[str, Any] | None = None

    if is_usual:
        kept = _kept_overview(conn, project_id, variant, build_quantity, attrition_percent, allow_stale=allow_stale)
        if kept is not None:
            parts = _overlay_live_part_fields(conn, kept["overview"]["parts"], notes_by_line)
            rollup = kept["rollup"]
            curve = kept["overview"]["cost_curve"]
            money = kept["overview"].get("money")
            if kept["refresh"]:
                _schedule_rollup_refresh(conn, project_id, variant, include_overview=True)

    if parts is None or rollup is None or curve is None:
        parts, rollup, curve, rollup_part_ids = _parts_with_ids(
            conn, rows, build_quantity, notes_by_line, attrition_percent
        )
        money = _where_the_money_goes(parts, bool(rollup.get("converted")))
        if is_usual:
            normalized_rollup = json.loads(json.dumps(rollup, default=str))
            overview_cache = {
                "build_quantity": build_quantity,
                "attrition_percent": attrition_percent,
                "parts": parts,
                "cost_curve": curve,
                "money": money,
            }
            _keep_rollup(
                conn,
                project_id,
                variant,
                seen,
                normalized_rollup,
                rollup_part_ids,
                overview_data=overview_cache,
            )

    history, left_out = _cost_history(conn, project_id, variant)
    status_now = {part["part_id"]: part["status"] for part in parts if part["part_id"]}
    return {
        "available": True, "has_usage": has_usage, "variant": variant, "build_quantity": build_quantity, "usual_build": usual, "attrition_percent": attrition_percent, "usual_spares": (tracked or {}).get("spares"),
        "variants": usage.project_variants(conn, project_id), "rollup": rollup,
        "parts": parts, "cost_curve": curve, "money": money, "cost_history": history, "cost_history_left_out": left_out, "releases": _releases(conn, project_id, status_now, build_quantity), "notes": notes,
    }


COST_HEADER = (
    "Manufacturer", "Part number", "References", "Per board", "For the build", "Status", "In stock", "Lead time (days)",
    "Distributor", "Distributor part number", "Unit price", "Currency", "Cost for the build",
)
NO_VENDOR = "No distributor"


def _costed(conn, project_id: str, variant: str, build_quantity: int, attrition_percent: float | None | str) -> tuple[list[dict[str, Any]], dict[str, Any]] | None:
    """The stored BOM rows and what pricing them for a build says. None when the BOM has not been read."""

    if attrition_percent == DEFAULT:
        attrition_percent = usual_attrition(conn, tracking.tracked_project(conn, project_id))
    rows = usage.project_rows(conn, project_id, variant)
    if not rows:
        return None
    lines = [bom_line(row) for row in rows]
    return rows, bom_lookup.lookup(conn, lines, build_quantity, attrition_percent, **bom_lookup.library_readers(conn))


def _cost_line(row: dict[str, Any], entry: dict[str, Any]) -> list[Any]:
    from app.services.supply.csv_cells import safe_cell

    buy = entry.get("buy") or {}
    return [
        safe_cell(row["manufacturer"]), safe_cell(row["mpn"]), safe_cell(row["references"]), row["quantity"], entry["need"],
        entry.get("status") or "not tracked", "" if entry.get("stock") is None else entry["stock"], entry.get("lead_time_days") or "",
        safe_cell(buy.get("connector_name", "")), safe_cell(buy.get("sku", "")), buy.get("unit_price", ""), buy.get("currency", ""),
        buy.get("extended", "") if not entry.get("bought_with") else "with another line",
    ]


def _csv_text(rows: list[list[Any]], footer: list[list[Any]] | None = None) -> str:
    import csv
    import io

    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\r\n")
    writer.writerow(COST_HEADER)
    writer.writerows(rows)
    if footer:
        writer.writerow([])
        writer.writerows(footer)
    return out.getvalue()


def _whole_csv(rows: list[dict[str, Any]], result: dict[str, Any]) -> str:
    """The BOM costed at a build size, as a CSV. Each line names the distributor its price comes from and that distributor's part
    number; there is no link or cart, so it is still a costing and not an order."""

    rollup = result["rollup"]
    footer: list[list[Any]] = []
    if rollup["cost_build"] is not None:
        blank = [""] * 10
        footer = [
            ["Total", *blank, rollup["currency"], rollup["cost_build"]],
            ["Per board", *blank, rollup["currency"], rollup["cost_per_board"]],
            ["Prices are list prices without VAT or shipping." + (" Converted at the rates of %s." % rollup["rates_day"] if rollup["converted"] else "")],
        ]
    return _csv_text([_cost_line(row, result["lines"][row["key"]]) for row in rows], footer)


def _vendor_csvs(rows: list[dict[str, Any]], result: dict[str, Any]) -> dict[str, str]:
    """The same costing split by the distributor each line is priced at, one CSV a distributor, each with what it adds up to. A line
    bought with another line goes with that line; lines with no price are together under ``NO_VENDOR``."""

    groups: dict[str, list[tuple[dict[str, Any], dict[str, Any]]]] = {}
    for row in rows:
        entry = result["lines"][row["key"]]
        priced_by = result["lines"][entry["bought_with"]] if entry.get("bought_with") else entry
        groups.setdefault((priced_by.get("buy") or {}).get("connector_name") or NO_VENDOR, []).append((row, entry))
    files = {}
    for vendor, pairs in sorted(groups.items(), key=lambda item: (item[0] == NO_VENDOR, item[0].lower())):
        totals: dict[str, Decimal] = {}
        for _row, entry in pairs:
            buy = entry.get("buy")
            if buy and not entry.get("bought_with"):
                totals[buy["currency"]] = totals.get(buy["currency"], Decimal(0)) + Decimal(buy["extended"])
        blank = [""] * 10
        footer = [["Total", *blank, currency, format(total.normalize(), "f")] for currency, total in sorted(totals.items())]
        files[vendor] = _csv_text([_cost_line(row, entry) for row, entry in pairs], footer)
    return files


def _file_name(text: str) -> str:
    return "".join(ch if ch.isalnum() or ch in "-_ ." else "_" for ch in text).strip(" .")[:60] or "file"


def costing_zip(conn, project_id: str, variant: str = "", build_quantity: int = 1, attrition_percent: float | None | str = DEFAULT) -> bytes | None:
    """The project's costing as one zip: the whole costing, the costing by distributor, the draft RoHS and REACH declaration and the trade
    classification, each a CSV. None when the BOM has not been read."""

    import io
    import zipfile

    from app.services.supply import compliance_draft, trade

    costed = _costed(conn, project_id, variant, build_quantity, attrition_percent)
    if costed is None:
        return None
    rows, result = costed
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("costing.csv", _whole_csv(rows, result))
        for vendor, text in _vendor_csvs(rows, result).items():
            archive.writestr(f"costing-by-distributor/{_file_name(vendor)}.csv", text)
        archive.writestr("compliance.csv", compliance_draft.to_csv(compliance_draft.build(conn, rows)))
        archive.writestr("trade-classification.csv", trade.to_csv(trade.build(conn, rows)))
    return out.getvalue()
