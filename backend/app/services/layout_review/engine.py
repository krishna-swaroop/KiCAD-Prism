"""Run one ``prism-kicad layout`` query on a revision's design bundle (cli-spec.md §5.11).

The request goes in on stdin as JSON and the answer comes back on stdout, so no
text of the caller is ever an argument or a path. Runs share a small pool of
their own: they neither block the event loop nor take the threads every other
route uses, and each is stopped after ``PRISM_LAYOUT_QUERY_TIMEOUT_SECONDS``.
"""

from __future__ import annotations

import asyncio
import contextvars
import functools
import json
import logging
import subprocess
import tempfile
import threading
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable, Mapping, TypeVar

from app.core.config import settings
from app.core.errors import BadRequest, DomainError, Invalid, Unavailable, UpstreamFailure
from app.services import kicad_tools
from app.services.design_bundle import cli, consumer
from app.services.layout_review import cache

logger = logging.getLogger(__name__)

#: The member the board stage writes. Its readiness is the answer to "is there a board to measure".
BOARD = "materialization/board.kmpack"

_T = TypeVar("_T")
_pool: ThreadPoolExecutor | None = None
_pool_lock = threading.Lock()


@dataclass(frozen=True)
class Bundle:
    """A stored bundle with a board."""

    path: Path
    revision_key: str | None
    headers: Mapping[str, str]


@dataclass(frozen=True)
class Answer:
    document: dict[str, Any]
    png: bytes | None = None


async def offload(work: Callable[..., _T], *args: Any) -> _T:
    """Run ``work`` on the layout pool; past its size, runs wait their turn."""

    global _pool
    with _pool_lock:
        if _pool is None:
            _pool = ThreadPoolExecutor(settings.PRISM_LAYOUT_QUERY_CONCURRENCY, thread_name_prefix="layout")
        pool = _pool
    context = contextvars.copy_context()
    return await asyncio.get_running_loop().run_in_executor(pool, functools.partial(context.run, work, *args))


def open_bundle(project_id: str, commit: str, requested_by: str = "") -> Bundle:
    """The revision's bundle, once its board is ready.

    Raises the pending or failed design-data answer every bundle route gives, and
    ``no-board`` for a project without a board.
    """

    read = consumer.bundle_read("LAYOUT_REVIEW", project_id, commit, [BOARD], requested_by=requested_by)
    if not read.ready(BOARD):
        raise Invalid("This revision has no board to review", code="no-board")
    return Bundle(read.opened.archive_file(), read.opened.revision_key, read.response_headers())


def run(bundle: Bundle, query: str, request: Mapping[str, Any], *, png: bool = False) -> Answer:
    """Answer ``request``; a refusal of the engine becomes the route's error."""

    try:
        kept = cache.directory()
        args = [cli.executable(), "layout", query, "--bundle", str(bundle.path)]
    except (cli.CliUnavailable, OSError) as error:
        raise _unavailable() from error
    if kept is not None:
        args += ["--cache-dir", str(kept)]
    body = json.dumps(request).encode("utf-8")
    if not png:
        stdout = _execute(args, body)
        picture = None
    else:
        with tempfile.TemporaryDirectory(prefix="prism-layout-") as scratch:
            out = Path(scratch) / "picture.png"
            stdout = _execute([*args, "--png-out", str(out)], body)
            picture = out.read_bytes()
    document = _parse(stdout)
    if document is None:
        logger.error("prism-kicad layout %s exited 0 without its document", query)
        raise UpstreamFailure("The layout query gave no answer", code="layout-failed")
    document.pop("png_path", None)
    if kept is not None:
        cache.answered(len(stdout) + len(picture or b""))
    return Answer(document, picture)


def _execute(args: list[str], body: bytes) -> bytes:
    timeout = settings.PRISM_LAYOUT_QUERY_TIMEOUT_SECONDS
    try:
        done = subprocess.run(
            args, input=body, capture_output=True, timeout=timeout, check=False, env=kicad_tools.tool_env()
        )
    except subprocess.TimeoutExpired as error:
        raise DomainError(
            f"The layout query ran past {timeout} s and was stopped; ask for fewer nets, a smaller region or fewer layers",
            code="layout-timeout",
            status_code=504,
        ) from error
    except OSError as error:
        raise _unavailable() from error
    if done.returncode == 0:
        return done.stdout
    raise _refusal(args[2], done)


def _unavailable() -> Unavailable:
    return Unavailable("The layout engine (prism-kicad) is not installed on this server", code="layout-unavailable")


def _parse(stdout: bytes) -> dict[str, Any] | None:
    try:
        document = json.loads(stdout)
    except ValueError:
        return None
    return document if isinstance(document, dict) else None


def _refusal(query: str, done: "subprocess.CompletedProcess[bytes]") -> DomainError:
    """The error of a non-zero exit (cli-spec.md §4)."""

    error = _parse(done.stdout) or {}
    code, message = str(error.get("code") or ""), str(error.get("message") or "")
    if done.returncode == 3 and error.get("argument") == "request" and code:
        return BadRequest(message, code=code)  # what the caller asked for: an unknown net, a bad field
    # The rest says something about this server or its files, which belongs in the log.
    logger.error(
        "prism-kicad layout %s exited %s: %s %s %s",
        query, done.returncode, code, message, done.stderr.decode("utf-8", "replace")[-2000:],
    )
    if done.returncode == 3:
        return Invalid("The stored design data of this revision could not be read", code="bundle-unreadable")
    if done.returncode == 2:  # this binary has no such query or option
        return Unavailable("The installed prism-kicad does not support layout review", code="layout-unavailable")
    return UpstreamFailure("The layout query failed", code="layout-failed")


__all__ = ["Answer", "BOARD", "Bundle", "offload", "open_bundle", "run"]
