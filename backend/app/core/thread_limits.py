"""How many request threads the API runs, sized to its database pool.

Almost every route's blocking work runs on a thread: ``asyncio.to_thread`` uses
the event loop's default executor, and a plain ``def`` route or dependency uses
AnyIO's default limiter. Left alone the two are sized by unrelated defaults:
the executor by the host (``min(32, cpu + 4)``, so six threads on a two-core
container) and AnyIO by a constant 40. Neither knows the connection pool.

That mismatch fails both ways. Fewer threads than connections leaves the pool
idle while requests queue for a thread. Four times as many threads as
connections (40 against the default pool of 10) lets thirty requests park
inside ``pool.getconn()``, each holding a thread, until a connection frees up;
requests that need no connection at all (a Git listing, a file read) then wait
behind them for a thread.

The budget is :data:`THREADS_PER_CONNECTION` threads per pooled connection,
floored at :data:`MIN_REQUEST_THREADS`. Two to one lets every connection stay
busy while a thread is out of the pool doing file or Git work, and bounds the
requests waiting for a connection to the pool's size instead of three times it.
Both pools get the same budget, so the executor is never smaller than the
pool; where the host default is already larger it is kept.
"""

from __future__ import annotations

import asyncio
import os
from concurrent.futures import ThreadPoolExecutor

import anyio.to_thread

from app.core.config import settings

THREADS_PER_CONNECTION = 2
MIN_REQUEST_THREADS = 8


def request_thread_budget(pool_max_size: int) -> int:
    """Request threads for a process whose connection pool holds ``pool_max_size``."""

    return max(MIN_REQUEST_THREADS, THREADS_PER_CONNECTION * pool_max_size)


def _asyncio_default_workers() -> int:
    return min(32, (os.cpu_count() or 1) + 4)


def configure_request_threads(loop: asyncio.AbstractEventLoop | None = None) -> int:
    """Size AnyIO's limiter and the loop's default executor. Call from the running loop.

    Returns the budget, which the large- and small-read limiters in
    ``app.api._blocking`` are carved from.
    """

    loop = loop or asyncio.get_running_loop()
    budget = request_thread_budget(settings.PRISM_DATABASE_POOL_MAX_SIZE)
    anyio.to_thread.current_default_thread_limiter().total_tokens = budget
    loop.set_default_executor(
        ThreadPoolExecutor(max_workers=max(budget, _asyncio_default_workers()), thread_name_prefix="prism-request")
    )
    return budget
