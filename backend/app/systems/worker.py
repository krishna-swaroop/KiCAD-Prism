"""Persistent ``prism-kicad system --serve`` worker client.

Keeps one long-lived Rust child process per backend worker with parsed board
projections cached in Rust memory, avoiding 16+ MB temp-file JSON serialization
and a fresh process for every read and edit. A reply that takes longer than
``TIMEOUT_SECONDS`` kills the child, so a stuck engine fails the request instead of
holding every other one.
"""

from __future__ import annotations

import atexit
import json
import logging
import os
import subprocess
import threading
from pathlib import Path
from typing import Any, Callable

from app.services.design_bundle import cli as bundle_cli

logger = logging.getLogger(__name__)

#: One engine call is CPU work over a handful of boards; it never waits on a network.
TIMEOUT_SECONDS = 120.0


class SystemWorker:
    """Thread-safe JSON-lines client for ``prism-kicad system --serve``."""

    def __init__(self, locate: Callable[[], str | None] = bundle_cli.locate, *,
                 timeout: float = TIMEOUT_SECONDS) -> None:
        self._locate = locate
        self._timeout = timeout
        self._lock = threading.Lock()
        self._proc: subprocess.Popen[bytes] | None = None
        self._binary_sig: tuple[str, int] | None = None
        # Boards known to be loaded in the current child process: key -> sorted unique MPNs.
        self._uploaded: dict[str, list[str]] = {}

    def _current_binary(self) -> tuple[str, int]:
        path = self._locate()
        if not path:
            raise bundle_cli.CliUnavailable("prism-kicad is not installed")
        try:
            mtime = os.stat(path).st_mtime_ns
        except OSError as exc:
            raise bundle_cli.CliUnavailable(f"prism-kicad is not readable at {path}: {exc}") from exc
        return path, mtime

    def _ensure_started_locked(self) -> subprocess.Popen[bytes]:
        sig = self._current_binary()
        if self._proc is not None and self._proc.poll() is None and self._binary_sig == sig:
            return self._proc
        self._stop_locked()
        path, _ = sig
        self._proc = subprocess.Popen(
            [path, "system", "--serve"],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            # Buffered: on an unbuffered pipe ``readline`` makes a system call for every byte of a reply.
            bufsize=1 << 16,
        )
        self._binary_sig = sig
        self._uploaded.clear()
        return self._proc

    def _stop_locked(self) -> None:
        proc = self._proc
        self._proc = None
        self._binary_sig = None
        self._uploaded.clear()
        if proc is None:
            return
        try:
            if proc.stdin is not None:
                proc.stdin.close()
        except OSError:
            pass
        try:
            proc.wait(timeout=2.0)
        except Exception:  # noqa: BLE001
            try:
                proc.kill()
                proc.wait(timeout=2.0)
            except Exception:  # noqa: BLE001
                pass

    def shutdown(self) -> None:
        with self._lock:
            self._stop_locked()

    def _timed_out(self) -> bundle_cli.CliFailure:
        return bundle_cli.CliFailure(f"prism-kicad system --serve did not answer in {self._timeout:g} s",
                                     exit_code=1, retryable=True)

    def _send_locked(self, payload: dict[str, Any]) -> dict[str, Any]:
        line = (json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8")
        for attempt in range(2):
            proc = self._ensure_started_locked()
            assert proc.stdin is not None and proc.stdout is not None
            timed_out = threading.Event()

            def expire(stuck: subprocess.Popen[bytes] = proc, flag: threading.Event = timed_out) -> None:
                flag.set()
                stuck.kill()

            timer = threading.Timer(self._timeout, expire)
            timer.start()
            try:
                proc.stdin.write(line)
                proc.stdin.flush()
                raw = proc.stdout.readline()
            except OSError as exc:
                self._stop_locked()
                if timed_out.is_set():
                    raise self._timed_out() from exc
                if attempt == 0:
                    continue
                raise bundle_cli.CliFailure(
                    f"prism-kicad system --serve I/O error: {exc}",
                    exit_code=6,
                    retryable=True,
                ) from exc
            finally:
                timer.cancel()
            # A worker that dies while it answers leaves half a line.
            if not raw.endswith(b"\n"):
                code = proc.poll()
                self._stop_locked()
                if timed_out.is_set():
                    raise self._timed_out()
                if attempt == 0:
                    continue
                raise bundle_cli.CliFailure(
                    f"prism-kicad system --serve exited unexpectedly (code {code})",
                    exit_code=code if code is not None else 1,
                    retryable=True,
                )
            return json.loads(raw.decode("utf-8"))
        raise RuntimeError("unreachable")

    def ensure_board_paths(self, key: str, si_path: Path, occ_path: Path) -> list[str]:
        """Ensure board ``key`` is cached in Rust from disk files; return its sorted MPNs."""
        with self._lock:
            self._ensure_started_locked()
            if key in self._uploaded:
                return self._uploaded[key]
            reply = self._send_locked({
                "kind": "put-board",
                "key": key,
                "systemInterfacePath": str(si_path),
                "occurrencesPath": str(occ_path),
            })
            if not reply.get("ok"):
                raise bundle_cli.CliFailure(
                    str(reply.get("message") or "put-board failed"),
                    exit_code=3,
                    retryable=False,
                    error=reply,
                )
            mpns = [str(m) for m in reply.get("mpns") or []]
            self._uploaded[key] = mpns
            return mpns

    def run(
        self,
        request: dict[str, Any],
        *,
        reload_missing: Callable[[list[str]], None] | None = None,
    ) -> dict[str, Any]:
        """Execute one ``prism.system_engine.request.a0`` on the persistent worker."""
        for attempt in range(2):
            with self._lock:
                reply = self._send_locked({"kind": "run", "request": request})
            if reply.get("ok"):
                document = reply.get("document")
                if not isinstance(document, dict) or "result" not in document:
                    raise RuntimeError("prism-kicad system --serve returned no result document")
                return document["result"]
            if reply.get("code") == "cache-miss" and reload_missing is not None and attempt == 0:
                missing = [str(k) for k in reply.get("missing") or []]
                with self._lock:
                    for k in missing:
                        self._uploaded.pop(k, None)
                reload_missing(missing)
                continue
            raise bundle_cli.CliFailure(
                str(reply.get("message") or "prism-kicad system --serve failed"),
                exit_code=3 if reply.get("code") == "input-invalid" else 1,
                retryable=reply.get("code") != "input-invalid",
                error=reply,
            )
        raise RuntimeError("unreachable")


_default_worker: SystemWorker | None = None
_default_worker_lock = threading.Lock()


def default_worker() -> SystemWorker:
    global _default_worker
    with _default_worker_lock:
        if _default_worker is None:
            _default_worker = SystemWorker()
            atexit.register(_default_worker.shutdown)
        return _default_worker
