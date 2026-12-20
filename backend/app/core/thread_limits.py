"""How many threads the API's blocking work may use.

Blocking work in a route runs on one of three independent thread pools:

* the event loop's default executor, which ``asyncio.to_thread`` uses (project
  lookups, the auth hop in ``get_current_user``, most route bodies);
* AnyIO's default limiter, which a plain ``def`` route or dependency uses;
* the two read limiters in ``app.api._blocking``, which are AnyIO limiters used
  *instead of* the default one: a large or small read counts against its own
  limiter only, not against either pool above.

Nothing couples them, so none of these numbers bounds another. In particular
no pool bounds how many requests wait for a database connection: any thread
that calls the connection pool waits there until a connection frees up.

What can be sized is the headroom. The executor's stock size is
``min(32, cpu + 4)``, six threads on a two-core container, below the default
connection pool of 10: a burst of connection-bound lookups then fills the
executor and everything else on it (a Git listing, a zip, the auth hop that
every request makes) queues behind them. So both general pools are given
:func:`request_thread_budget` threads, ``max(32, pool + 20)``: always the stock
cap of 32, and at least twenty threads beyond the connection pool so work that
holds no connection keeps a thread when every connection is taken. AnyIO's
limiter is never lowered below its stock 40. The executor is never smaller than
the host default.
"""

from __future__ import annotations

import asyncio
import os
from concurrent.futures import ThreadPoolExecutor

import anyio.to_thread

from app.core.config import settings

MIN_REQUEST_THREADS = 32
HEADROOM_BEYOND_POOL = 20


def request_thread_budget(pool_max_size: int) -> int:
    """Threads for each general pool of a process whose connection pool holds ``pool_max_size``."""

    return max(MIN_REQUEST_THREADS, pool_max_size + HEADROOM_BEYOND_POOL)


def _asyncio_default_workers() -> int:
    return min(32, (os.cpu_count() or 1) + 4)


def configure_request_threads(loop: asyncio.AbstractEventLoop | None = None) -> int:
    """Size AnyIO's default limiter and the loop's default executor. Call from the running loop.

    Returns the budget, which :func:`app.api._blocking.fit_to_thread_budget`
    scales the small-read limiter from.
    """

    loop = loop or asyncio.get_running_loop()
    budget = request_thread_budget(settings.PRISM_DATABASE_POOL_MAX_SIZE)
    limiter = anyio.to_thread.current_default_thread_limiter()
    limiter.total_tokens = max(budget, int(limiter.total_tokens))
    loop.set_default_executor(
        ThreadPoolExecutor(max_workers=max(budget, _asyncio_default_workers()), thread_name_prefix="prism-request")
    )
    return budget
