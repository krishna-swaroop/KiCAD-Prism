"""Wake a worker when a job is queued, so an idle one need not poll for it.

``NOTIFY prism_jobs`` is only a hint: the queue in ``ws_jobs`` stays the
authority, and a worker that hears nothing still looks every
``IDLE_WAIT_SECONDS``. While the listener is disconnected the worker polls at
its configured interval instead.
"""

from __future__ import annotations

import logging
import queue
import threading
from typing import Any

from app.services.postgres_database import connection_kwargs, database, postgres_dsn

logger = logging.getLogger(__name__)

CHANNEL = "prism_jobs"

#: The longest an idle worker waits before it looks at the queue unprompted.
IDLE_WAIT_SECONDS = 5.0

_RECONNECT_MAX_SECONDS = 30.0
_LISTEN_TIMEOUT_SECONDS = 30.0


def notify(conn: Any, worker_pool: str) -> None:
    """Wake the workers of ``worker_pool`` when ``conn``'s transaction commits."""

    conn.execute("SELECT pg_notify(%s, %s)", (CHANNEL, worker_pool))


def work_due(worker_pool: str) -> bool:
    """Whether a queued job or an expired lease is due before the next unprompted look.

    One read outside a transaction. True does not mean a job is claimable (it
    may wait for a lock or a slot), so the caller keeps its short interval.
    """

    with database.read_connection() as conn:
        row = conn.execute(
            """
            SELECT 1 FROM ws_jobs
            WHERE worker_pool = %(pool)s
              AND status IN ('queued', 'retry_wait', 'running')
              AND CASE WHEN status = 'running' THEN lease_expires_at ELSE available_at END
                  <= NOW() + %(wait)s * INTERVAL '1 second'
            LIMIT 1
            """,
            {"pool": worker_pool, "wait": IDLE_WAIT_SECONDS},
        ).fetchone()
    return row is not None


class JobWakeups:
    """One worker's ``LISTEN`` connection and the wait it can cut short."""

    def __init__(self, worker_pool: str) -> None:
        self.worker_pool = worker_pool
        self.listening = threading.Event()
        # SimpleQueue.put is reentrant, so a signal handler may call wake().
        self._wakes: queue.SimpleQueue[None] = queue.SimpleQueue()
        self._thread: threading.Thread | None = None

    def start(self) -> None:
        if self._thread is None:
            self._thread = threading.Thread(target=self._listen, name="job-wakeups", daemon=True)
            self._thread.start()

    def wake(self) -> None:
        self._wakes.put(None)

    def wait(self, seconds: float) -> None:
        """Return after ``seconds``, or as soon as something woke this worker."""

        try:
            self._wakes.get(timeout=seconds)
            while True:
                self._wakes.get_nowait()
        except queue.Empty:
            return

    def _listen(self) -> None:
        import psycopg

        delay = 1.0
        while True:
            try:
                dsn = postgres_dsn()
                with psycopg.connect(dsn, **{**connection_kwargs(dsn), "autocommit": True}) as conn:
                    conn.execute(f"LISTEN {CHANNEL}")
                    delay = 1.0
                    self.listening.set()
                    self.wake()  # for a job queued while nobody listened
                    while True:
                        for notification in conn.notifies(timeout=_LISTEN_TIMEOUT_SECONDS):
                            if notification.payload == self.worker_pool:
                                self.wake()
            except Exception:
                self.listening.clear()
                logger.exception("Job wake-up listener disconnected; the worker polls until it is back")
            threading.Event().wait(delay)
            delay = min(delay * 2, _RECONNECT_MAX_SECONDS)
