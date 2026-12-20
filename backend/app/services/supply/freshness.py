"""When a kept answer is stale: one rule for part summaries, part insights, part forecasts and project rollups.

A change to what an answer is worked out from writes a mark, ``supply_dirty(kind, key, xid)`` (``schema.derived.SOURCES``
names the tables and triggers; code that changes something no table shows calls ``mark``). A kept answer records the snapshot
it read (``seen``), that snapshot's oldest running transaction (``snap``) and its own transaction (``own``, 0 when it wrote
nothing). It is stale when a mark of a kind it reads, for one of its keys or ``*``, comes from a transaction its snapshot did
not see, or from its own. A transaction that ran long does not make answers worked out meanwhile stale: only what they did not
see does.
"""

from __future__ import annotations

from concurrent.futures import Future, ThreadPoolExecutor
from contextlib import contextmanager
import logging
import re
import threading
import time
from typing import Any, Callable, Iterable, Iterator, Sequence

logger = logging.getLogger(__name__)

_SCHEMA_RE = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")
_BACKGROUND_REFRESH_WORKERS = 2

_refresh_lock = threading.Lock()
_refresh_executor: ThreadPoolExecutor | None = None
_refresh_in_flight: set[tuple[str, str]] = set()
_refresh_pending: dict[tuple[str, str], Callable[[Any], None]] = {}
_refresh_futures: set[Future[None]] = set()
_background_refresh_enabled = True

# The marks each kind of kept answer reads: a rollup is made from its parts' summaries, so their marks make it stale too. An
# ``outlook`` mark (an insight's outlook band moved) is read by what the status feeds, not by the insights that wrote it.
READS: dict[str, tuple[str, ...]] = {
    "summary": ("summary", "outlook"),
    "rollup": ("rollup", "summary", "outlook"),
    "insight": ("insight", "summary"),
    # A kept part forecast is made from the part's readings, its read rate and its price quantity: what its summary is made from.
    "forecast": ("summary",),
}

# The snapshot an answer is about to read, as (seen, snap): take it before reading anything the answer is made from.
SEEN_SQL = "SELECT pg_current_snapshot()::text AS seen, pg_snapshot_xmin(pg_current_snapshot())::text::bigint AS snap"
# The keeping transaction, for ``own``: assigned now, so a change it makes after keeping marks the answer stale.
OWN_SQL = "pg_current_xact_id()::text::bigint"


def background_refresh_enabled() -> bool:
    """Whether stale-while-revalidate background refreshes are enabled."""

    return _background_refresh_enabled


def set_background_refresh_enabled(enabled: bool) -> None:
    """Toggle stale-while-revalidate background refreshes (used by deterministic tests)."""

    global _background_refresh_enabled
    _background_refresh_enabled = bool(enabled)


@contextmanager
def sync_refresh() -> Iterator[None]:
    """Context manager forcing synchronous refreshes within its scope."""

    previous = _background_refresh_enabled
    set_background_refresh_enabled(False)
    try:
        yield
    finally:
        set_background_refresh_enabled(previous)


def current_schema(conn: Any) -> str | None:
    """Return the connection's active PostgreSQL schema name, or ``None`` for mocks."""

    try:
        row = conn.execute("SELECT current_schema() AS schema").fetchone()
    except Exception:
        return None
    if not isinstance(row, dict):
        return None
    schema = row.get("schema")
    if isinstance(schema, str) and _SCHEMA_RE.fullmatch(schema):
        return schema
    return None


def _run_background_refresh(schema: str, key: str, work: Callable[[Any], None]) -> None:
    from app.services.postgres_database import database

    current_work: Callable[[Any], None] | None = work
    token = (schema, key)
    while current_work is not None:
        try:
            with database.connection() as bg_conn:
                bg_conn.execute(f'SET search_path TO "{schema}", public')
                current_work(bg_conn)
                bg_conn.commit()
        except Exception:
            logger.debug(
                "Supply background refresh failed for %s.%s",
                schema,
                key,
                exc_info=True,
            )
        with _refresh_lock:
            current_work = _refresh_pending.pop(token, None)
            if current_work is None:
                _refresh_in_flight.discard(token)


def schedule_background_refresh(
    conn: Any,
    key: str,
    work: Callable[[Any], None],
) -> bool:
    """Schedule a deduplicated, bounded background refresh on ``conn``'s schema.

    If a refresh for ``(schema, key)`` is already running, coalesces into at
    most one trailing pass so rapid bursts never pile up threads or duplicate
    work. Returns ``True`` if scheduled/coalesced, ``False`` if unavailable.
    """

    global _refresh_executor
    if not _background_refresh_enabled:
        return False
    schema = current_schema(conn)
    if schema is None:
        return False
    token = (schema, key)
    with _refresh_lock:
        if token in _refresh_in_flight:
            _refresh_pending[token] = work
            return True
        if _refresh_executor is None:
            _refresh_executor = ThreadPoolExecutor(
                max_workers=_BACKGROUND_REFRESH_WORKERS,
                thread_name_prefix="supply-refresh",
            )
        _refresh_in_flight.add(token)
        future = _refresh_executor.submit(_run_background_refresh, schema, key, work)
        _refresh_futures.add(future)
        future.add_done_callback(lambda done: _discard_future(done))
        return True


def _discard_future(future: Future[None]) -> None:
    with _refresh_lock:
        _refresh_futures.discard(future)


def wait_for_background_refreshes(timeout: float = 10.0) -> bool:
    """Wait for all scheduled supply background refreshes to finish."""

    deadline = time.monotonic() + max(0.0, float(timeout))
    while True:
        with _refresh_lock:
            pending = tuple(_refresh_futures)
            in_flight = bool(_refresh_in_flight)
        if not pending and not in_flight:
            return True
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            return False
        if pending:
            try:
                pending[0].result(timeout=min(0.1, remaining))
            except Exception:
                pass
        else:
            time.sleep(min(0.02, remaining))


def seen(conn) -> tuple[str, int]:
    """The snapshot to record with an answer worked out from what is read after this call."""

    row = conn.execute(SEEN_SQL).fetchone()
    return str(row["seen"]), int(row["snap"])


def stale_sql(kind: str, keys: str, kept: str, *, include_wildcard: bool = True) -> str:
    """SQL for "a mark makes this kept answer stale". ``keys`` is an SQL array of its keys (``*`` is added when
    ``include_wildcard`` is True), ``kept`` the alias of its row, with ``seen``, ``snap`` and ``own``."""

    kinds = ", ".join(f"'{name}'" for name in READS[kind])
    key_match = f"({keys} || '{{*}}'::text[])" if include_wildcard else keys
    return (
        f"EXISTS (SELECT 1 FROM supply_dirty d WHERE d.kind IN ({kinds}) AND d.key = ANY({key_match}) "
        f"AND d.xid >= {kept}.snap AND (d.xid = {kept}.own OR NOT pg_visible_in_snapshot(d.xid::text::xid8, {kept}.seen::pg_snapshot)))"
    )


def mark(conn, kind: str, keys: Iterable[str]) -> None:
    """Mark these keys' kept answers of ``kind`` stale (``*`` for all of them), for a change no trigger sees."""

    unique = sorted({str(key) for key in keys if key is not None and str(key) != ""})
    if not unique:
        return
    if "*" in unique:
        unique = ["*"]
    conn.execute(
        """
        INSERT INTO supply_dirty (kind, key)
        SELECT %s, k
        FROM unnest(%s::text[]) AS k
        WHERE NOT EXISTS (
            SELECT 1 FROM supply_dirty d
            WHERE d.kind = %s AND d.key = k AND d.xid = pg_current_xact_id()::text::bigint
        )
        """,
        (kind, unique, kind),
    )


def mark_sql(conn, kind: str, keys_query: str, params: Sequence[object] = ()) -> None:
    """Mark stale the keys a query returns (its one column)."""

    conn.execute(
        f"""
        INSERT INTO supply_dirty (kind, key)
        SELECT DISTINCT %s, k
        FROM ({keys_query}) AS q(k)
        WHERE k IS NOT NULL
          AND NOT EXISTS (
              SELECT 1 FROM supply_dirty d
              WHERE d.kind = %s AND d.key = k AND d.xid = pg_current_xact_id()::text::bigint
          )
        """,
        (kind, *params, kind),
    )


def mark_rollups_for_components(conn: Any, component_ids: Iterable[str]) -> None:
    """Mark only projects/parts affected by ``component_ids`` rather than broadcasting ``*``."""

    ids = sorted({str(cid) for cid in component_ids if cid})
    if not ids:
        return
    has_links = conn.execute(
        "SELECT to_regclass('component_parts') IS NOT NULL AS ok"
    ).fetchone()
    if not has_links or not has_links["ok"]:
        mark(conn, "rollup", ["*"])
        return
    mark_sql(
        conn,
        "rollup",
        "SELECT part_id FROM component_parts WHERE component_id = ANY(%s)",
        (ids,),
    )


# Kept answers and the keys each depends on, as SQL over ``supply_dirty d``: a mark is still needed while one of them was worked
# out before it (``snap <= xid``) and depends on its key.
_HOLDERS = {
    "summary": "SELECT 1 FROM supply_part_summaries s WHERE s.snap <= d.xid AND d.key IN (s.part_id, '*')",
    "insight": "SELECT 1 FROM supply_part_insights i WHERE i.snap <= d.xid AND d.key IN (i.part_id, '*')",
    "forecast": "SELECT 1 FROM supply_part_forecasts f WHERE f.snap <= d.xid AND d.key IN (f.part_id, '*')",
    "rollup": "SELECT 1 FROM supply_project_rollups r WHERE r.snap <= d.xid AND (d.key IN (r.project_id, '*') OR d.key = ANY(r.part_ids))",
}


def trim(conn) -> int:
    """Remove the marks no kept answer can still depend on: older than every transaction still running, and newer than none
    of the kept answers that read them. Returns how many."""

    running = "pg_snapshot_xmin(pg_current_snapshot())::text::bigint"
    removed = 0
    for kind in sorted({name for reads in READS.values() for name in reads}):
        readers = [reader for reader, reads in READS.items() if kind in reads]
        held = " OR ".join(f"EXISTS ({_HOLDERS[reader]})" for reader in readers)
        removed += conn.execute(f"DELETE FROM supply_dirty d WHERE d.kind = %s AND d.xid < {running} AND NOT ({held})", (kind,)).rowcount or 0
    return removed
