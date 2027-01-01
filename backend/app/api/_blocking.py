"""Run a route's blocking file reads off the event loop, with bounded concurrency.

The viewer-source and commit-file routes prepare files: they open a revision's
design bundle, inflate a 50 MB board, inline a whole schematic hierarchy, or
read a file out of a Git commit. That work is synchronous and can hold its
thread for a second or more, so an ``async def`` route must not do it on the
event loop; one large read otherwise stalls every request in the process.

Two helpers hand the call to the anyio thread pool, each under its own limiter:

``run_large_read`` admits at most :data:`MAX_CONCURRENT_LARGE_READS` at once.
The bound is on memory, not just threads: each admitted call can hold one
member's bytes and, for an inlined hierarchy, its decoded text and serialized
JSON (roughly three copies of a 60 MB member). Four admitted calls keep the
worst case in the low hundreds of megabytes however many clients ask for large
files, instead of growing with the client count.

``run_small_read`` is for routes whose answer is a listing, a README or a
project record. They share no memory risk with a 60 MB board, so they must not
queue behind one: with a single shared limiter four slow large reads made every
small read wait.

``run_import`` is for taking in a CAD assembly, which can parse a gigabyte for
minutes: one at a time, and never in a slot a board on screen waits for.

These limiters are AnyIO limiters passed to ``run_sync``, which uses them
*instead of* AnyIO's default limiter. They are therefore separate pools, not
slices of one budget: a read holds a slot in its own limiter and no slot in the
general pool or the event loop's executor (``app.core.thread_limits``), so the
process can run up to the large slots, the small slots and the general pools'
threads at once. ``fit_to_thread_budget`` only scales the small limiter with
the general budget; it bounds file work, not database waits.

Git listings and database lookups that are not file reads use the general
thread pool.

The helpers run the whole route body, not just one call: the answer is ready
before anything is rendered, and exceptions (``HTTPException``, the typed
design-data answer) cross the thread boundary unchanged, so error mapping stays
the route's.
"""

from __future__ import annotations

import functools
from typing import Callable, TypeVar

from anyio import CapacityLimiter
from anyio.to_thread import run_sync

T = TypeVar("T")

#: How many whole-file reads may run at once. Each can hold a member's bytes,
#: its decoded text and a serialized copy; see the module docstring for the
#: transient cost this bounds.
MAX_CONCURRENT_LARGE_READS = 4

#: Small reads allowed at once before the request thread budget is known
#: (``fit_to_thread_budget`` replaces it at startup).
DEFAULT_CONCURRENT_SMALL_READS = 4

_LARGE_READS = CapacityLimiter(MAX_CONCURRENT_LARGE_READS)
_SMALL_READS = CapacityLimiter(DEFAULT_CONCURRENT_SMALL_READS)
_IMPORTS = CapacityLimiter(1)
_PICTURES = CapacityLimiter(1)


def fit_to_thread_budget(budget: int) -> int:
    """Give small reads half the general budget's worth of slots (a separate limiter, not a share of the pool)."""

    slots = max(DEFAULT_CONCURRENT_SMALL_READS, budget // 2)
    _SMALL_READS.total_tokens = slots
    return slots


async def run_large_read(func: Callable[..., T], /, *args: object, **kwargs: object) -> T:
    """``func(*args, **kwargs)`` in a worker thread, at most four large reads at a time."""

    return await run_sync(functools.partial(func, *args, **kwargs), limiter=_LARGE_READS)


async def run_import(func: Callable[..., T], /, *args: object, **kwargs: object) -> T:
    """``func(*args, **kwargs)`` in a worker thread, for a file that takes long to take in."""

    return await run_sync(functools.partial(func, *args, **kwargs), limiter=_IMPORTS)


async def run_picture(func: Callable[..., T], /, *args: object, **kwargs: object) -> T:
    """``func(*args, **kwargs)`` in a worker thread, one at a time: a picture of a few kilobytes can unpack into hundreds of megabytes."""

    return await run_sync(functools.partial(func, *args, **kwargs), limiter=_PICTURES)


async def run_small_read(func: Callable[..., T], /, *args: object, **kwargs: object) -> T:
    """``func(*args, **kwargs)`` in a worker thread, for a read that holds little memory."""

    return await run_sync(functools.partial(func, *args, **kwargs), limiter=_SMALL_READS)
