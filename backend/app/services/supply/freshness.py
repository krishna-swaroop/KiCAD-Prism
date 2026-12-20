"""When a kept answer is stale: one rule for part summaries, part insights, part forecasts and project rollups.

A change to what an answer is worked out from writes a mark, ``supply_dirty(kind, key, xid)`` (``schema.derived.SOURCES``
names the tables and triggers; code that changes something no table shows calls ``mark``). A kept answer records the snapshot
it read (``seen``), that snapshot's oldest running transaction (``snap``) and its own transaction (``own``, 0 when it wrote
nothing). It is stale when a mark of a kind it reads, for one of its keys or ``*``, comes from a transaction its snapshot did
not see, or from its own. A transaction that ran long does not make answers worked out meanwhile stale: only what they did not
see does.
"""

from __future__ import annotations

from concurrent.futures import Future
from contextlib import contextmanager
import logging
import queue
import re
import threading
import time
from typing import Any, Callable, Iterable, Iterator, Sequence

logger = logging.getLogger(__name__)

_SCHEMA_RE = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")
_BACKGROUND_REFRESH_WORKERS = 2


class _DaemonRefreshPool:
    """Bounded daemon-thread pool so background SWR refreshes never hang interpreter exit."""

    def __init__(self, max_workers: int, *, prefix: str) -> None:
        self._max_workers = max(1, int(max_workers))
        self._prefix = prefix
        self._queue: queue.Queue[tuple[Future[None], Callable[[], None]]] = queue.Queue()
        self._lock = threading.Lock()
        self._threads: list[threading.Thread] = []

    def _worker_loop(self) -> None:
        while True:
            future, fn = self._queue.get()
            if not future.set_running_or_notify_cancel():
                continue
            try:
                fn()
            except BaseException as exc:
                future.set_exception(exc)
            else:
                future.set_result(None)

    def submit(self, fn: Callable[..., None], *args: Any) -> Future[None]:
        with self._lock:
            if len(self._threads) < self._max_workers:
                idx = len(self._threads)
                thread = threading.Thread(
                    target=self._worker_loop,
                    name=f"{self._prefix}-{idx}",
                    daemon=True,
                )
                thread.start()
                self._threads.append(thread)
        future: Future[None] = Future()
        self._queue.put((future, lambda: fn(*args)))
        return future


_refresh_lock = threading.Lock()
_refresh_executor: _DaemonRefreshPool | None = None
_refresh_in_flight: set[tuple[str, str, str]] = set()
_refresh_pending: dict[tuple[str, str, str], Callable[[Any], None]] = {}
_refresh_futures: set[Future[None]] = set()
_background_refresh_enabled = True

# The marks each kind of kept answer reads: a rollup is made from its parts' summaries, so their marks make it stale too. An
# ``outlook`` mark (an insight's outlook band moved) is read by what the status feeds, not by the insights that wrote it. A
# ``catalog`` mark is a catalog write (a component, its parts, its stock) scoped to the projects and parts it can change
# (``schema.scoped_marks``): its keys are project ids and part ids, but unlike a ``rollup`` mark on a project id it is not a change
# to the project itself, so a rollup it makes stale is still served while it is worked out again.
READS: dict[str, tuple[str, ...]] = {
    "summary": ("summary", "outlook"),
    "rollup": ("rollup", "catalog", "summary", "outlook"),
    "insight": ("insight", "summary"),
    # A kept part forecast is made from the part's readings, its read rate and its price quantity: what its summary is made from.
    "forecast": ("summary",),
}

# The snapshot an answer is about to read, as (seen, snap): take it before reading anything the answer is made from.
SEEN_SQL = "SELECT pg_current_snapshot()::text AS seen, pg_snapshot_xmin(pg_current_snapshot())::text::bigint AS snap"
# The keeping transaction, for ``own``: assigned now, so a change it makes after keeping marks the answer stale.
OWN_SQL = "pg_current_xact_id()::text::bigint"
# The oldest transaction still running: a mark older than it can no longer be missed by an answer worked out meanwhile (``trim``).
RUNNING_SQL = "pg_snapshot_xmin(pg_current_snapshot())::text::bigint"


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


def _custom_dsn_for_connection(conn: Any) -> tuple[str, str | None]:
    """Return ``(db_identity, custom_dsn_or_None)`` for ``conn``.

    Returns ``custom_dsn=None`` when ``conn`` targets the default pooled
    ``PRISM_DATABASE_URL`` database so background refreshes reuse the shared
    connection pool; returns an explicit psycopg DSN when ``conn`` belongs to
    a custom ``SupplyStore.url``.
    """

    info = getattr(conn, "info", None)
    if info is None:
        return "default", None
    dbname = str(getattr(info, "dbname", "") or "")
    host = str(getattr(info, "host", "") or "")
    port = str(getattr(info, "port", "") or "")
    db_identity = f"{host}:{port}/{dbname}"
    try:
        from psycopg.conninfo import conninfo_to_dict, make_conninfo

        from app.services.postgres_database import postgres_dsn

        default_params = conninfo_to_dict(postgres_dsn())
        default_dbname = str(default_params.get("dbname") or "")
        default_host = str(default_params.get("host") or "")
        default_port = str(default_params.get("port") or "")
        same_db = (
            dbname == default_dbname
            and (not default_host or host == default_host)
            and (not default_port or port == default_port)
        )
        if same_db:
            return db_identity, None
        dsn = str(getattr(info, "dsn", "") or "")
        password = getattr(info, "password", None)
        if dsn and password:
            dsn = make_conninfo(dsn, password=password)
        return db_identity, dsn or None
    except Exception:
        return db_identity, None


@contextmanager
def _open_refresh_connection(schema: str, custom_dsn: str | None) -> Iterator[Any]:
    if custom_dsn:
        import psycopg
        from psycopg.rows import dict_row

        with psycopg.connect(custom_dsn, row_factory=dict_row) as bg_conn:
            bg_conn.execute(f'SET search_path TO "{schema}", public')
            yield bg_conn
        return
    from app.services.postgres_database import database

    with database.connection() as bg_conn:
        bg_conn.execute(f'SET search_path TO "{schema}", public')
        yield bg_conn


def _run_background_refresh(
    token: tuple[str, str, str],
    schema: str,
    custom_dsn: str | None,
    work: Callable[[Any], None],
) -> None:
    current_work: Callable[[Any], None] | None = work
    try:
        while current_work is not None:
            try:
                with _open_refresh_connection(schema, custom_dsn) as bg_conn:
                    current_work(bg_conn)
                    bg_conn.commit()
            except Exception as exc:
                if type(exc).__name__ in ("UndefinedTable", "InvalidSchemaName"):
                    logger.debug(
                        "Skipping supply background refresh for disappeared schema %s.%s",
                        schema,
                        token[2],
                    )
                else:
                    logger.debug(
                        "Supply background refresh failed for %s.%s",
                        schema,
                        token[2],
                        exc_info=True,
                    )
            with _refresh_lock:
                current_work = _refresh_pending.pop(token, None)
                if current_work is None:
                    _refresh_in_flight.discard(token)
    except BaseException:
        # Only an exceptional exit still owns the token: a normal one released it under the lock
        # above, and a new submit may have registered it since.
        with _refresh_lock:
            _refresh_pending.pop(token, None)
            _refresh_in_flight.discard(token)
        raise


def schedule_background_refresh(
    conn: Any,
    key: str,
    work: Callable[[Any], None],
) -> bool:
    """Schedule a deduplicated, bounded daemon background refresh on ``conn``'s schema.

    If a refresh for ``(db, schema, key)`` is already running, coalesces into at
    most one trailing pass so rapid bursts never pile up threads or duplicate
    work. Returns ``True`` if scheduled/coalesced, ``False`` if unavailable.
    """

    global _refresh_executor
    if not _background_refresh_enabled:
        return False
    schema = current_schema(conn)
    if schema is None:
        return False
    db_identity, custom_dsn = _custom_dsn_for_connection(conn)
    token = (db_identity, schema, key)
    with _refresh_lock:
        if token in _refresh_in_flight:
            _refresh_pending[token] = work
            return True
        if _refresh_executor is None:
            _refresh_executor = _DaemonRefreshPool(
                max_workers=_BACKGROUND_REFRESH_WORKERS,
                prefix="supply-refresh",
            )
        try:
            future = _refresh_executor.submit(
                _run_background_refresh, token, schema, custom_dsn, work
            )
        except Exception:
            logger.debug(
                "Could not schedule supply background refresh for %s.%s",
                schema,
                key,
                exc_info=True,
            )
            return False
        _refresh_in_flight.add(token)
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


def stale_sql(kind: str, keys: str, kept: str, *, include_wildcard: bool = True, kinds: Sequence[str] | None = None) -> str:
    """SQL for "a mark makes this kept answer stale". ``keys`` is an SQL array of its keys (``*`` is added when
    ``include_wildcard`` is True), ``kept`` the alias of its row, with ``seen``, ``snap`` and ``own``. ``kinds`` narrows the marks
    read to some of the kind's own (``READS``)."""

    kinds = ", ".join(f"'{name}'" for name in (READS[kind] if kinds is None else kinds))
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


# Kept answers and the keys each depends on, as ``(key, snap)`` rows: a mark is still needed while one of them was worked out before
# it (``snap <= xid``) and depends on its key, or on every key (``*``, whose row carries the oldest ``snap`` of its kind). Worked out
# once per pass and joined to the marks, not looked up once per mark (a correlated lookup scans every kept answer for every mark).
_HOLDERS = {
    "summary": "SELECT part_id, snap FROM supply_part_summaries UNION ALL SELECT '*', min(snap) FROM supply_part_summaries",
    "insight": "SELECT part_id, snap FROM supply_part_insights UNION ALL SELECT '*', min(snap) FROM supply_part_insights",
    "forecast": "SELECT part_id, snap FROM supply_part_forecasts UNION ALL SELECT '*', min(snap) FROM supply_part_forecasts",
    "rollup": "SELECT project_id, snap FROM supply_project_rollups UNION ALL SELECT unnest(part_ids), snap FROM supply_project_rollups "
              "UNION ALL SELECT '*', min(snap) FROM supply_project_rollups",
}


def trim(conn) -> int:
    """Remove the marks no kept answer can still depend on: older than every transaction still running, and newer than none
    of the kept answers that read them. Returns how many."""

    running = RUNNING_SQL
    removed = 0
    for kind in sorted({name for reads in READS.values() for name in reads}):
        readers = [reader for reader, reads in READS.items() if kind in reads]
        held = " UNION ALL ".join(_HOLDERS[reader] for reader in readers)
        removed += conn.execute(
            f"WITH held(key, snap) AS ({held}) DELETE FROM supply_dirty d WHERE d.kind = %s AND d.xid < {running} "
            "AND NOT EXISTS (SELECT 1 FROM held h WHERE h.key = d.key AND h.snap <= d.xid)",
            (kind,),
        ).rowcount or 0
    return removed
