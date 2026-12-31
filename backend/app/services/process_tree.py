"""Starting a child in its own process group and killing the whole tree, on POSIX and Windows."""

from __future__ import annotations

import contextlib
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


_tools_stay_in_session = False


def keep_tools_in_session() -> None:
    """Called by a job process, which leads its own session: the tools it starts stay in it.

    The worker can then still find them once the job is gone (``kill_session``).
    """

    global _tools_stay_in_session
    _tools_stay_in_session = True


def group_popen_kwargs() -> dict[str, Any]:
    """``Popen`` arguments that give the child its own group, so a kill reaches its children too."""

    if IS_WINDOWS:
        return {"creationflags": subprocess.CREATE_NEW_PROCESS_GROUP}
    if _tools_stay_in_session:
        return {"process_group": 0}
    return {"start_new_session": True}


def _has_ended(pid: int) -> bool:
    """Whether ``pid`` is a zombie with no thread left. Linux only.

    KiCad has many threads: its main one shows as a zombie while the others
    are still ending, and until they have, its memory is not free.
    """

    try:
        stat = Path(f"/proc/{pid}/stat").read_text(encoding="utf-8", errors="replace")
    except OSError:
        return False
    fields = stat.rpartition(")")[2].split()  # from field 3, the state; field 20 counts the threads
    return fields[0] == "Z" and int(fields[17]) <= 1


def _session_members(session: int) -> list[int]:
    """The processes still running in ``session``. Reaps the ended ones this process inherited."""

    linux = sys.platform.startswith("linux")
    if linux:
        pids = [int(entry.name) for entry in Path("/proc").iterdir() if entry.name.isdigit()]
    else:
        listing = subprocess.run(["ps", "-axo", "pid="], capture_output=True, text=True, check=False)
        pids = [int(pid) for pid in listing.stdout.split()]
    members = []
    for pid in pids:
        try:
            if os.getsid(pid) != session:
                continue
        except OSError:
            continue  # it ended, or it is another user's
        if linux and _has_ended(pid):
            # Orphans become children of the container's first process, the worker: nobody else reaps them.
            try:
                reaped, _ = os.waitpid(pid, os.WNOHANG)
            except ChildProcessError:
                continue  # its parent reaps it
            if reaped:
                continue
        members.append(pid)
    return members


def kill_session(session: int, *, grace_seconds: float = 1.0, timeout_seconds: float = 2.0) -> tuple[int, int]:
    """Stop what an ended job left running in its ``session``; returns how many stopped and how many did not.

    Each gets SIGTERM first: git removes its lock files on it, and a lock left
    in a library's store fails every later fetch. What still runs after
    ``grace_seconds`` is killed. Waits until they are gone, so their memory is
    free again. The caller has already reaped the session's leader.
    """

    if session <= 1 or session == os.getsid(0):
        raise ValueError(f"refusing to kill session {session}")
    asked: set[int] = set()
    started = time.monotonic()
    while members := _session_members(session):
        elapsed = time.monotonic() - started
        if elapsed >= grace_seconds + timeout_seconds:
            break
        for pid in members:
            force = elapsed >= grace_seconds
            if pid in asked and not force:
                continue
            asked.add(pid)
            with contextlib.suppress(ProcessLookupError, PermissionError):
                os.kill(pid, signal.SIGKILL if force else signal.SIGTERM)
        time.sleep(0.01)
    return len(asked - set(members)), len(members)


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
