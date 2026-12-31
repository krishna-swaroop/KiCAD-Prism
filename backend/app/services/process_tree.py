"""Starting a child in its own process group and killing the whole tree, on POSIX and Windows."""

from __future__ import annotations

import os
import signal
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

IS_WINDOWS = sys.platform == "win32"

#: Exit code reported for a child that was killed.
KILLED_EXIT_CODE = -signal.SIGTERM if IS_WINDOWS else -signal.SIGKILL


def group_popen_kwargs() -> dict[str, Any]:
    """``Popen`` arguments that give the child its own group, so a kill reaches its children too.

    A job process leads its own session, and its children stay in it, so the
    worker can still find them once the job is gone (``kill_session``). Any
    other process gives the child a session of its own, away from its terminal.
    """

    if IS_WINDOWS:
        return {"creationflags": subprocess.CREATE_NEW_PROCESS_GROUP}
    if os.getsid(0) == os.getpid():
        return {"process_group": 0}
    return {"start_new_session": True}


def _session_members(session: int) -> list[int]:
    """The processes in ``session``, zombies included."""

    if sys.platform.startswith("linux"):
        pids = [int(entry.name) for entry in Path("/proc").iterdir() if entry.name.isdigit()]
    else:
        listing = subprocess.run(["ps", "-axo", "pid="], capture_output=True, text=True, check=False)
        pids = [int(pid) for pid in listing.stdout.split()]
    members = []
    for pid in pids:
        try:
            if os.getsid(pid) == session:
                members.append(pid)
        except OSError:
            continue  # it ended, or it is another user's
    return members


def kill_session(session: int, *, timeout_seconds: float = 2.0) -> int:
    """Kill what an ended job left running in its ``session``; returns how many processes.

    Waits until they are gone, so their memory is free again. The caller has
    already reaped the session's leader.
    """

    if session <= 1 or session == os.getsid(0):
        raise ValueError(f"refusing to kill session {session}")
    killed: set[int] = set()
    deadline = time.monotonic() + timeout_seconds
    while members := _session_members(session):
        for pid in members:
            try:
                os.kill(pid, signal.SIGKILL)
                killed.add(pid)
                # Orphans become children of the container's first process, the worker: nobody else reaps them.
                os.waitpid(pid, os.WNOHANG)
            except (ProcessLookupError, PermissionError, ChildProcessError):
                continue
        if time.monotonic() >= deadline:
            break
        time.sleep(0.01)
    return len(killed)


def kill_group(process: subprocess.Popen[Any]) -> None:
    """Kill ``process`` and everything it started, without reaping it. Never raises."""

    if IS_WINDOWS:
        try:
            subprocess.run(
                ["taskkill", "/T", "/F", "/PID", str(process.pid)],
                stdin=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                check=False,
            )
        except OSError:
            pass
    else:
        try:
            os.killpg(process.pid, signal.SIGKILL)
            return
        except BaseException:  # noqa: BLE001 - fall back to the process alone
            pass
    try:
        process.kill()
    except BaseException:  # noqa: BLE001 - already gone
        pass


def kill_tree(process: subprocess.Popen[Any]) -> None:
    """Kill ``process`` and everything it started, then reap it."""

    kill_group(process)
    if IS_WINDOWS:
        process.wait()
        return
    try:
        os.waitpid(process.pid, 0)
    except ChildProcessError:
        pass
    process.returncode = -signal.SIGKILL
