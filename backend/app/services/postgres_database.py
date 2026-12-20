from __future__ import annotations

import re
import threading
import time
import weakref
from contextlib import contextmanager
from typing import Any, Callable, Iterator

import psycopg

from app.core.config import settings
from app.core import request_context


def postgres_dsn() -> str:
    value = settings.PRISM_DATABASE_URL.strip()
    if not value:
        raise RuntimeError("PRISM_DATABASE_URL is required")
    return value.replace("postgresql+psycopg://", "postgresql://", 1)


# Probe every 10s and give up after 3 unanswered probes, so a dead peer is
# noticed roughly 30s after the keepalive idle period elapses. These are not
# worth a setting each; the idle period is the one that has to be tuned to sit
# under whatever sits between Prism and PostgreSQL.
_KEEPALIVE_INTERVAL_SECONDS = 10
_KEEPALIVE_FAILED_PROBES = 3
# Connections used more recently than this skip the synchronous empty-query
# ping on checkout; TCP keepalives + idle-threshold pings catch dropped peers.
_CHECK_IDLE_THRESHOLD_SECONDS = 30.0


def connection_kwargs(conninfo: str) -> dict[str, Any]:
    """Connection defaults that anything explicit in the DSN still overrides.

    Prism increasingly runs with PostgreSQL somewhere else — a managed
    instance, another host in the compose network, the other side of a NAT.
    In that arrangement an idle connection can be discarded by a middlebox
    without either end being notified, and the pool then hands the dead
    connection to a request, which fails. TCP keepalives make the kernel find
    out, and a connect timeout keeps an unreachable host from turning into a
    hung request.
    """

    from psycopg.rows import dict_row

    try:
        from psycopg.conninfo import conninfo_to_dict

        supplied = set(conninfo_to_dict(conninfo))
    except Exception:
        # A DSN psycopg cannot parse will fail later with a better message than
        # anything raised here; fall back to applying every default.
        supplied = set()

    defaults = {
        "connect_timeout": settings.PRISM_DATABASE_CONNECT_TIMEOUT_SECONDS,
        "keepalives": 1,
        "keepalives_idle": settings.PRISM_DATABASE_KEEPALIVE_IDLE_SECONDS,
        "keepalives_interval": _KEEPALIVE_INTERVAL_SECONDS,
        "keepalives_count": _KEEPALIVE_FAILED_PROBES,
    }
    kwargs: dict[str, Any] = {
        key: value for key, value in defaults.items() if key not in supplied
    }
    kwargs["row_factory"] = dict_row
    kwargs["autocommit"] = False
    return kwargs


#: The schema path a pooled connection starts with and is handed out on. Almost
#: every store reads the ``workspace`` tables, so it is set once, when the
#: connection is opened, instead of once per checkout.
DEFAULT_SEARCH_PATH = "workspace, public"
#: What a connection's recorded path is after something this module did not see
#: moved it, or after a rollback may have undone the last change.
_UNKNOWN_PATH = None

# A statement that can move the schema path. ``SHOW search_path`` and
# ``current_setting('search_path')`` only read it.
_MOVES_PATH = re.compile(r"\b(set|set_config|alter|reset)\b", re.IGNORECASE)
_LEADING_KEYWORD = re.compile(r"\s*(\w+)")
_READS = frozenset({"select", "with", "show", "values", "table", "explain"})
_WRITES = re.compile(
    r"\b(insert|update|delete|merge|truncate|create|alter|drop|grant|revoke|copy|call|do"
    r"|lock|vacuum|analyze|reindex|listen|notify|set|reset|discard|nextval|setval)\b"
    r"|\bfor\s+(update|share|no\s+key\s+update|key\s+share)\b",
    re.IGNORECASE,
)


class ReadOnlyCheckoutError(RuntimeError):
    """A statement that could write was sent on a read-only checkout."""


def _query_text(query: Any) -> str:
    return query if isinstance(query, str) else query.decode("utf-8", "replace") if isinstance(query, bytes) else repr(query)


def _moves_path(text: str) -> bool:
    return "search_path" in text.lower() and _MOVES_PATH.search(text) is not None


def _assert_reads_only(text: str) -> None:
    """Refuse anything but a single reading statement.

    A tripwire for the lookups that use :meth:`PostgresDatabase.read_connection`,
    which has no transaction around it for the server to hold read-only: it fails
    the test that adds a write to one, instead of committing it unnoticed. The
    statements are fixed code in this repository, so it checks the shape of the
    SQL, not whatever a caller might smuggle in through a function.
    """

    keyword = _LEADING_KEYWORD.match(text)
    body = re.sub(r"'(?:[^']|'')*'", "''", text)
    if keyword is None or keyword.group(1).lower() not in _READS or ";" in body.strip().rstrip(";") or _WRITES.search(body):
        raise ReadOnlyCheckoutError(f"read-only checkout refused: {' '.join(text.split())[:120]}")


class _Cursor(psycopg.Cursor):
    """Notes statements that move the schema path, and refuses writes on a read-only checkout."""

    def execute(self, query: Any, params: Any = None, **kwargs: Any) -> Any:
        connection = self.connection
        text = _query_text(query)
        if getattr(connection, "read_only_checkout", False):
            _assert_reads_only(text)
        if _moves_path(text):
            connection.note_search_path(text)
        return super().execute(query, params, **kwargs)

    def executemany(self, query: Any, params_seq: Any, **kwargs: Any) -> None:
        if getattr(self.connection, "read_only_checkout", False):
            _assert_reads_only(_query_text(query))
        if _moves_path(_query_text(query)):
            self.connection.note_search_path("")
        return super().executemany(query, params_seq, **kwargs)


class _Connection(psycopg.Connection):
    """A pooled connection that knows which schema path it is on.

    ``search_path`` is what the server has for this session, as far as this
    process can tell: :data:`DEFAULT_SEARCH_PATH` for a connection fresh from
    the pool (it is set in the connection options), whatever a checkout asked
    for since, or ``None`` when it cannot say.
    """

    search_path: str | None = DEFAULT_SEARCH_PATH
    read_only_checkout = False

    def note_search_path(self, text: str) -> None:
        # The statement every store used to send first is the default path.
        if " ".join(text.lower().split()) == f"set search_path to {DEFAULT_SEARCH_PATH}":
            self.search_path = DEFAULT_SEARCH_PATH
        else:
            self.search_path = _UNKNOWN_PATH


def pool_connection_kwargs(conninfo: str) -> dict[str, Any]:
    """:func:`connection_kwargs` plus the default schema path, as a connection option,
    and the cursor that tracks it.

    The option is part of the connection's startup, so it costs no round trip,
    and ``RESET search_path`` or ``DISCARD ALL`` return to it. Options the DSN
    already carries are kept; ours comes last, so it wins over a ``search_path``
    among them.
    """

    kwargs = connection_kwargs(conninfo)
    ours = f"-c search_path={DEFAULT_SEARCH_PATH.replace(' ', '')}"
    try:
        from psycopg.conninfo import conninfo_to_dict

        supplied = str(conninfo_to_dict(conninfo).get("options") or "").strip()
    except Exception:
        supplied = ""
    kwargs["options"] = f"{supplied} {ours}".strip()
    kwargs["cursor_factory"] = _Cursor
    return kwargs


class PostgresDatabase:
    """Process-local PostgreSQL pool shared by Prism state services.

    Every connection opens on :data:`DEFAULT_SEARCH_PATH`, so a store working in
    the ``workspace`` schema sends no ``SET search_path`` of its own. A store
    that needs another path asks for it with ``connection(search_path=...)``:
    the connection is moved once, and the next checkout, whichever store it is
    for, moves it back only if it needs to.
    """

    def __init__(self) -> None:
        self._pool: Any | None = None
        self._lock = threading.Lock()
        self._metrics_lock = threading.Lock()
        self._wait_count = 0
        self._wait_total_seconds = 0.0
        self._wait_max_seconds = 0.0
        self._last_used: weakref.WeakKeyDictionary[Any, float] = weakref.WeakKeyDictionary()
        self._last_used_lock = threading.Lock()
        self._ping_connection: Callable[[Any], None] | None = None

    def _mark_connection_active(self, conn: Any) -> None:
        with self._last_used_lock:
            self._last_used[conn] = time.monotonic()

    def _check_connection_if_idle(self, conn: Any) -> None:
        now = time.monotonic()
        with self._last_used_lock:
            last_used = self._last_used.get(conn)
        if (
            last_used is not None
            and (now - last_used) < _CHECK_IDLE_THRESHOLD_SECONDS
            and not getattr(conn, "closed", False)
            and not getattr(conn, "broken", False)
        ):
            return
        ping = self._ping_connection
        if ping is None:
            from psycopg_pool import ConnectionPool

            ping = ConnectionPool.check_connection
            self._ping_connection = ping
        ping(conn)
        self._mark_connection_active(conn)

    def pool(self) -> Any:
        if self._pool is not None:
            return self._pool
        with self._lock:
            if self._pool is None:
                try:
                    from psycopg_pool import ConnectionPool
                except ImportError as exc:  # pragma: no cover - deployment guard
                    raise RuntimeError(
                        "PostgreSQL persistence requires psycopg and psycopg-pool"
                    ) from exc
                self._ping_connection = ConnectionPool.check_connection
                dsn = postgres_dsn()
                pool = ConnectionPool(
                    conninfo=dsn,
                    min_size=settings.PRISM_DATABASE_POOL_MIN_SIZE,
                    max_size=settings.PRISM_DATABASE_POOL_MAX_SIZE,
                    connection_class=_Connection,
                    kwargs=pool_connection_kwargs(dsn),
                    # Ping only connections that have been idle longer than
                    # _CHECK_IDLE_THRESHOLD_SECONDS (or look closed/broken).
                    # Active checkouts avoid a synchronous round-trip per call
                    # while TCP keepalives + idle pings still catch dead peers.
                    configure=self._mark_connection_active,
                    reset=self._mark_connection_active,
                    check=self._check_connection_if_idle,
                    max_lifetime=settings.PRISM_DATABASE_POOL_MAX_LIFETIME_SECONDS,
                    open=False,
                    name="kicad-prism-state",
                )
                pool.open(wait=True)
                self._pool = pool
        return self._pool

    def _count_checkout(self, started: float) -> None:
        waited = time.perf_counter() - started
        with self._metrics_lock:
            self._wait_count += 1
            self._wait_total_seconds += waited
            self._wait_max_seconds = max(self._wait_max_seconds, waited)

    @staticmethod
    def _move_to(connection: Any, search_path: str) -> None:
        """Put ``connection`` on ``search_path`` unless it is already there.

        Sent in autocommit mode, so it is one statement and opens no transaction
        for the caller's first statement to wait behind.
        """

        if getattr(connection, "search_path", _UNKNOWN_PATH) == search_path:
            return
        connection.autocommit = True
        try:
            connection.execute(f"SET search_path TO {search_path}")
        except BaseException:
            connection.search_path = _UNKNOWN_PATH
            raise
        finally:
            connection.autocommit = False
        connection.search_path = search_path

    @contextmanager
    def connection(self, search_path: str = DEFAULT_SEARCH_PATH) -> Iterator[Any]:
        """A pooled connection in a transaction that commits when the block ends.

        On ``search_path`` (the ``workspace`` schema unless told otherwise), which
        costs nothing for the stores that use the default.
        """

        started = time.perf_counter()
        with self.pool().connection() as connection:
            self._count_checkout(started)
            try:
                self._move_to(connection, search_path)
                yield connection
            except BaseException:
                # The pool rolls the transaction back, and the last SET with it.
                connection.search_path = _UNKNOWN_PATH
                raise
            finally:
                # Waiting for and holding the connection, charged to the request (D24).
                request_context.add_db_time(time.perf_counter() - started)

    @contextmanager
    def read_connection(self, search_path: str = DEFAULT_SEARCH_PATH) -> Iterator[Any]:
        """A pooled connection for lookups: each statement runs on its own and nothing is committed.

        A lookup in a transaction pays for ``BEGIN`` and ``COMMIT`` as well as
        its query, and the commit is only there to end a transaction that
        changed nothing. Here every statement is one round trip and the
        connection is never idle in a transaction. It refuses statements that
        could write (:class:`ReadOnlyCheckoutError`), so a lookup that needs a
        write takes :meth:`connection` instead.
        """

        started = time.perf_counter()
        with self.pool().connection() as connection:
            self._count_checkout(started)
            try:
                self._move_to(connection, search_path)
                connection.autocommit = True
                connection.read_only_checkout = True
                yield connection
            except BaseException:
                connection.search_path = _UNKNOWN_PATH
                raise
            finally:
                request_context.add_db_time(time.perf_counter() - started)
                connection.read_only_checkout = False
                try:
                    connection.autocommit = False
                except psycopg.Error:
                    # A broken connection: the pool discards it.
                    pass

    def metrics_snapshot(self) -> dict[str, Any]:
        pool = self.pool()
        with self._metrics_lock:
            count = self._wait_count
            total = self._wait_total_seconds
            maximum = self._wait_max_seconds
        try:
            pool_stats = dict(pool.get_stats())
        except Exception:
            pool_stats = {}
        return {
            "connectionWaitCount": count,
            "connectionWaitMeanMs": (total / count * 1000) if count else 0.0,
            "connectionWaitMaxMs": maximum * 1000,
            "pool": pool_stats,
        }

    @contextmanager
    def transaction(self) -> Iterator[Any]:
        with self.connection() as connection:
            with connection.transaction():
                yield connection

    def close(self) -> None:
        with self._lock:
            if self._pool is not None:
                self._pool.close()
                self._pool = None
        with self._last_used_lock:
            self._last_used.clear()


database = PostgresDatabase()
