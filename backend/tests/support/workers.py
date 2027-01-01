"""How many xdist workers ``pytest -n auto`` starts."""

from __future__ import annotations

import os

GIB = 1024**3
MEMORY_PER_WORKER = 4 * GIB


def auto_workers(cpus: int, memory: int) -> int:
    """One worker per CPU, but no more than one per 4 GiB of RAM (rounded), and at least one."""
    return max(1, min(cpus, round(memory / MEMORY_PER_WORKER)))


def machine_workers() -> int | None:
    """``auto_workers`` for this machine; ``None`` leaves the choice to xdist.

    CI runners have nothing else to share their memory with, so they keep xdist's count.
    """
    if os.environ.get("CI") or os.environ.get("PYTEST_XDIST_AUTO_NUM_WORKERS"):
        return None
    try:
        memory = os.sysconf("SC_PHYS_PAGES") * os.sysconf("SC_PAGE_SIZE")
    except (AttributeError, OSError, ValueError):
        return None
    return auto_workers(os.cpu_count() or 1, memory)
