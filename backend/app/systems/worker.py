"""Persistent ``prism-kicad system --serve`` worker client.

Keeps one long-lived Rust child process per backend worker with parsed board
projections cached in Rust memory, avoiding 16+ MB temp-file JSON serialization
and a fresh process for every read and edit. Requests carry a ``reqId`` so
concurrent callers share one child process without serializing behind a single
lock, and JSON encoding/decoding happen outside locks. A reply that takes
longer than ``TIMEOUT_SECONDS`` kills the stuck child so it fails cleanly.
"""

from __future__ import annotations

import atexit
import itertools
import json
import logging
import os
import subprocess
import threading
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable, Mapping

from app.services.design_bundle import cli as bundle_cli

logger = logging.getLogger(__name__)

#: One engine call is CPU work over a handful of boards; it never waits on a network.
TIMEOUT_SECONDS = 120.0
#: How often to re-locate and stat the worker binary while the child process is alive.
_BINARY_CHECK_TTL = 5.0


@dataclass
class _Pending:
    event: threading.Event = field(default_factory=threading.Event)
    reply: dict[str, Any] | None = None
    error: BaseException | None = None


@dataclass(frozen=True)
class RawView:
    """A view serialized by the engine, kept as raw UTF-8 JSON bytes."""

    status: str
    body: bytes


def _read_exact(stream: Any, size: int) -> bytes:
    buf = bytearray()
    while len(buf) < size:
        chunk = stream.read(size - len(buf))
        if not chunk:
            break
        buf += chunk
    return bytes(buf)


class SystemWorker:
    """Thread-safe multiplexed JSON-lines client for ``prism-kicad system --serve``."""

    def __init__(self, locate: Callable[[], str | None] = bundle_cli.locate, *,
                 timeout: float = TIMEOUT_SECONDS,
                 binary_check_ttl: float = _BINARY_CHECK_TTL) -> None:
        self._locate = locate
        self._timeout = timeout
        self._binary_check_ttl = max(0.0, float(binary_check_ttl))
        self._state_lock = threading.Lock()
        self._write_lock = threading.Lock()
        self._ids = itertools.count(1)
        self._proc: subprocess.Popen[bytes] | None = None
        self._reader: threading.Thread | None = None
        self._binary_sig: tuple[str, int] | None = None
        self._binary_checked_at: float = 0.0
        self._pending: dict[int, _Pending] = {}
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

    def _ensure_started(self) -> subprocess.Popen[bytes]:
        now = time.monotonic()
        with self._state_lock:
            if (
                self._proc is not None
                and self._proc.poll() is None
                and self._binary_sig is not None
                and self._binary_check_ttl > 0
                and now - self._binary_checked_at < self._binary_check_ttl
            ):
                return self._proc
        sig = self._current_binary()
        checked_at = time.monotonic()
        with self._state_lock:
            if self._proc is not None and self._proc.poll() is None and self._binary_sig == sig:
                self._binary_checked_at = checked_at
                return self._proc
            old = self._detach_locked()
        if old is not None:
            self._terminate(old)
        path, _ = sig
        proc = subprocess.Popen(
            [path, "system", "--serve"],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            bufsize=1 << 16,
        )
        reader = threading.Thread(target=self._read_loop, args=(proc,), daemon=True, name="prism-system-worker")
        with self._state_lock:
            if self._proc is not None and self._proc.poll() is None and self._binary_sig == sig:
                existing = self._proc
                self._binary_checked_at = checked_at
                discard = proc
            else:
                self._proc = proc
                self._reader = reader
                self._binary_sig = sig
                self._binary_checked_at = checked_at
                self._uploaded.clear()
                reader.start()
                return proc
        self._terminate(discard)
        return existing

    def _detach_locked(self, proc: subprocess.Popen[bytes] | None = None) -> subprocess.Popen[bytes] | None:
        if proc is not None and self._proc is not proc:
            return None
        current = self._proc
        self._proc = None
        self._reader = None
        self._binary_sig = None
        self._binary_checked_at = 0.0
        self._uploaded.clear()
        waiters = list(self._pending.values())
        self._pending.clear()
        for waiter in waiters:
            waiter.error = bundle_cli.CliFailure(
                "prism-kicad system --serve exited unexpectedly",
                exit_code=1,
                retryable=True,
            )
            waiter.event.set()
        return current

    def _terminate(self, proc: subprocess.Popen[bytes]) -> None:
        with self._write_lock:
            try:
                if proc.stdin is not None:
                    proc.stdin.close()
            except (OSError, ValueError):
                pass
        try:
            proc.wait(timeout=2.0)
        except Exception:  # noqa: BLE001
            try:
                proc.kill()
                proc.wait(timeout=2.0)
            except Exception:  # noqa: BLE001
                pass

    def _fail_proc(self, proc: subprocess.Popen[bytes], exc: BaseException) -> None:
        with self._state_lock:
            if self._proc is not proc:
                return
            waiters = list(self._pending.values())
            self._pending.clear()
            self._proc = None
            self._reader = None
            self._binary_sig = None
            self._binary_checked_at = 0.0
            self._uploaded.clear()
        for waiter in waiters:
            waiter.error = exc
            waiter.event.set()
        self._terminate(proc)

    def _read_loop(self, proc: subprocess.Popen[bytes]) -> None:
        assert proc.stdout is not None
        try:
            while True:
                raw = proc.stdout.readline()
                if not raw or not raw.endswith(b"\n"):
                    code = proc.poll()
                    self._fail_proc(
                        proc,
                        bundle_cli.CliFailure(
                            f"prism-kicad system --serve exited unexpectedly (code {code})",
                            exit_code=code if code is not None else 1,
                            retryable=True,
                        ),
                    )
                    return
                try:
                    reply = json.loads(raw.decode("utf-8"))
                except Exception as exc:  # noqa: BLE001
                    self._fail_proc(
                        proc,
                        bundle_cli.CliFailure(
                            f"prism-kicad system --serve returned invalid JSON: {exc}",
                            exit_code=6,
                            retryable=True,
                        ),
                    )
                    return
                if reply.get("ok") is True and isinstance(reply.get("bytes"), int) and "document" not in reply:
                    size = reply["bytes"]
                    if size < 2:
                        self._fail_proc(
                            proc,
                            bundle_cli.CliFailure(
                                "prism-kicad system --serve returned invalid raw view length",
                                exit_code=6,
                                retryable=True,
                            ),
                        )
                        return
                    payload = _read_exact(proc.stdout, size + 1)
                    if len(payload) != size + 1 or payload[-1:] != b"\n":
                        self._fail_proc(
                            proc,
                            bundle_cli.CliFailure(
                                "prism-kicad system --serve truncated raw view reply",
                                exit_code=6,
                                retryable=True,
                            ),
                        )
                        return
                    view_bytes = payload[:-1]
                    if not (view_bytes.startswith(b"{") and view_bytes.endswith(b"}")):
                        self._fail_proc(
                            proc,
                            bundle_cli.CliFailure(
                                "prism-kicad system --serve returned invalid raw view JSON",
                                exit_code=6,
                                retryable=True,
                            ),
                        )
                        return
                    reply["rawView"] = view_bytes
                req_id = reply.get("reqId")
                waiter: _Pending | None = None
                with self._state_lock:
                    if isinstance(req_id, int):
                        waiter = self._pending.pop(req_id, None)
                    elif len(self._pending) == 1:
                        only_key = next(iter(self._pending))
                        waiter = self._pending.pop(only_key, None)
                if waiter is not None:
                    waiter.reply = reply
                    waiter.event.set()
        except OSError as exc:
            self._fail_proc(
                proc,
                bundle_cli.CliFailure(
                    f"prism-kicad system --serve I/O error: {exc}",
                    exit_code=6,
                    retryable=True,
                ),
            )

    def shutdown(self) -> None:
        with self._state_lock:
            proc = self._detach_locked()
        if proc is not None:
            self._terminate(proc)

    def _timed_out(self) -> bundle_cli.CliFailure:
        return bundle_cli.CliFailure(
            f"prism-kicad system --serve did not answer in {self._timeout:g} s",
            exit_code=1,
            retryable=True,
        )

    def _send(self, payload: dict[str, Any]) -> dict[str, Any]:
        restarted = 0
        for attempt in range(2):
            while True:
                req_id = next(self._ids)
                wire = (json.dumps({**payload, "reqId": req_id}, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8")
                proc = self._ensure_started()
                assert proc.stdin is not None
                waiter = _Pending()
                with self._state_lock:
                    if self._proc is proc:
                        self._pending[req_id] = waiter
                        break
                restarted += 1
                if restarted >= 4:
                    raise bundle_cli.CliFailure(
                        "prism-kicad system --serve restarted",
                        exit_code=1,
                        retryable=True,
                    )
            try:
                with self._write_lock:
                    if proc.stdin.closed:
                        raise ValueError("I/O operation on closed file")
                    proc.stdin.write(wire)
                    proc.stdin.flush()
            except (OSError, ValueError) as exc:
                failure = bundle_cli.CliFailure(
                    f"prism-kicad system --serve I/O error: {exc}",
                    exit_code=6,
                    retryable=True,
                )
                self._fail_proc(proc, failure)
                if attempt == 0:
                    continue
                raise failure from exc
            if not waiter.event.wait(timeout=self._timeout):
                timed_out = self._timed_out()
                self._fail_proc(proc, timed_out)
                raise timed_out
            if waiter.error is not None:
                if attempt == 0:
                    continue
                raise waiter.error
            assert waiter.reply is not None
            return waiter.reply
        raise bundle_cli.CliFailure("prism-kicad system --serve restarted", exit_code=1, retryable=True)

    def _send_many(self, payloads: list[dict[str, Any]]) -> list[dict[str, Any]]:
        if not payloads:
            return []
        if len(payloads) == 1:
            return [self._send(payloads[0])]
        restarted = 0
        for attempt in range(2):
            while True:
                batch = [(next(self._ids), payload) for payload in payloads]
                wire = b"".join(
                    (json.dumps({**payload, "reqId": req_id}, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8")
                    for req_id, payload in batch
                )
                proc = self._ensure_started()
                assert proc.stdin is not None
                waiters = [_Pending() for _ in batch]
                with self._state_lock:
                    if self._proc is proc:
                        for (req_id, _payload), waiter in zip(batch, waiters):
                            self._pending[req_id] = waiter
                        break
                restarted += 1
                if restarted >= 4:
                    raise bundle_cli.CliFailure(
                        "prism-kicad system --serve restarted",
                        exit_code=1,
                        retryable=True,
                    )
            try:
                with self._write_lock:
                    if proc.stdin.closed:
                        raise ValueError("I/O operation on closed file")
                    proc.stdin.write(wire)
                    proc.stdin.flush()
            except (OSError, ValueError) as exc:
                failure = bundle_cli.CliFailure(
                    f"prism-kicad system --serve I/O error: {exc}",
                    exit_code=6,
                    retryable=True,
                )
                self._fail_proc(proc, failure)
                if attempt == 0:
                    continue
                raise failure from exc
            deadline = time.monotonic() + self._timeout
            for waiter in waiters:
                remaining = deadline - time.monotonic()
                if remaining <= 0 or not waiter.event.wait(timeout=remaining):
                    timed_out = self._timed_out()
                    self._fail_proc(proc, timed_out)
                    raise timed_out
            first_error = next((w.error for w in waiters if w.error is not None), None)
            if first_error is not None:
                if attempt == 0:
                    continue
                raise first_error
            return [w.reply for w in waiters if w.reply is not None]
        raise bundle_cli.CliFailure("prism-kicad system --serve restarted", exit_code=1, retryable=True)

    def ensure_boards(self, boards: Mapping[str, tuple[Path, Path]]) -> dict[str, list[str] | bundle_cli.CliFailure]:
        """Ensure every board in ``boards`` is cached in Rust, sending all missing ``put-board`` commands
        together before waiting. A per-board failure is returned under its key rather than failing the batch."""
        if not boards:
            return {}
        results: dict[str, list[str] | bundle_cli.CliFailure] = {}
        missing: list[str] = []
        with self._state_lock:
            if self._proc is not None and self._proc.poll() is None:
                for key in boards:
                    cached = self._uploaded.get(key)
                    if cached is not None:
                        results[key] = cached
                    else:
                        missing.append(key)
            else:
                missing = list(boards)
        if not missing:
            return results
        self._ensure_started()
        still_missing: list[str] = []
        with self._state_lock:
            for key in missing:
                cached = self._uploaded.get(key)
                if cached is not None:
                    results[key] = cached
                else:
                    still_missing.append(key)
        if not still_missing:
            return results
        payloads = [
            {
                "kind": "put-board",
                "key": key,
                "systemInterfacePath": str(boards[key][0]),
                "occurrencesPath": str(boards[key][1]),
            }
            for key in still_missing
        ]
        replies = self._send_many(payloads)
        with self._state_lock:
            for key, reply in zip(still_missing, replies):
                if reply.get("ok"):
                    mpns = [str(m) for m in reply.get("mpns") or []]
                    self._uploaded[key] = mpns
                    results[key] = mpns
                else:
                    results[key] = bundle_cli.CliFailure(
                        str(reply.get("message") or "put-board failed"),
                        exit_code=3,
                        retryable=False,
                        error=reply,
                    )
        return results

    def ensure_board_paths(self, key: str, si_path: Path, occ_path: Path) -> list[str]:
        """Ensure board ``key`` is cached in Rust from disk files; return its sorted MPNs."""
        loaded = self.ensure_boards({key: (si_path, occ_path)})[key]
        if isinstance(loaded, bundle_cli.CliFailure):
            raise loaded
        return loaded

    def tall_parts_many(self, models: Mapping[str, Path]) -> dict[str, list[dict[str, Any]] | bundle_cli.CliFailure]:
        """Read tall parts for several ``components.glb`` models in parallel; per-model failures stay per key."""
        if not models:
            return {}
        unique_paths = list(dict.fromkeys(models.values()))
        payloads = [{"kind": "tall-parts", "path": str(path)} for path in unique_paths]
        replies = self._send_many(payloads)
        by_path: dict[Path, list[dict[str, Any]] | bundle_cli.CliFailure] = {}
        for path, reply in zip(unique_paths, replies):
            if reply.get("ok"):
                by_path[path] = reply["parts"]
            else:
                by_path[path] = bundle_cli.CliFailure(
                    str(reply.get("message") or "tall-parts failed"),
                    exit_code=3,
                    retryable=False,
                    error=reply,
                )
        return {key: by_path[path] for key, path in models.items()}

    def tall_parts(self, model: Path) -> list[dict[str, Any]]:
        """The parts that stand well off a board, from its ``components.glb``: ``SystemTallPart``s."""
        loaded = self.tall_parts_many({"_": model})["_"]
        if isinstance(loaded, bundle_cli.CliFailure):
            raise loaded
        return loaded

    def _run_frame(
        self,
        request: dict[str, Any],
        *,
        raw_view: bool = False,
        reload_missing: Callable[[list[str]], None] | None = None,
    ) -> dict[str, Any]:
        payload: dict[str, Any] = {"kind": "run", "request": request}
        if raw_view:
            payload["rawView"] = True
        for attempt in range(2):
            reply = self._send(payload)
            if reply.get("ok"):
                return reply
            if reply.get("code") == "cache-miss" and reload_missing is not None and attempt == 0:
                missing = [str(k) for k in reply.get("missing") or []]
                with self._state_lock:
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
        raise bundle_cli.CliFailure("prism-kicad system --serve failed", exit_code=1, retryable=True)

    def run(
        self,
        request: dict[str, Any],
        *,
        reload_missing: Callable[[list[str]], None] | None = None,
    ) -> dict[str, Any]:
        """Execute one ``prism.system_engine.request.a0`` on the persistent worker."""
        reply = self._run_frame(request, reload_missing=reload_missing)
        document = reply.get("document")
        if not isinstance(document, dict) or "result" not in document:
            raise RuntimeError("prism-kicad system --serve returned no result document")
        return document["result"]

    def run_raw_view(
        self,
        request: dict[str, Any],
        *,
        reload_missing: Callable[[list[str]], None] | None = None,
    ) -> RawView | dict[str, Any]:
        """Execute a view request asking for raw JSON bytes; falls back to a parsed result dict on older engines."""
        reply = self._run_frame(request, raw_view=True, reload_missing=reload_missing)
        raw_view = reply.get("rawView")
        if isinstance(raw_view, bytes) and isinstance(reply.get("status"), str):
            return RawView(status=reply["status"], body=raw_view)
        document = reply.get("document")
        if not isinstance(document, dict) or "result" not in document:
            raise RuntimeError("prism-kicad system --serve returned no result document")
        return document["result"]


_default_worker: SystemWorker | None = None
_default_worker_lock = threading.Lock()


def default_worker() -> SystemWorker:
    global _default_worker
    with _default_worker_lock:
        if _default_worker is None:
            _default_worker = SystemWorker()
            atexit.register(_default_worker.shutdown)
        return _default_worker
