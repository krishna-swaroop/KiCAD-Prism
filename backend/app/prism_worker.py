from __future__ import annotations

import argparse
from concurrent.futures import Future
import logging
import os
import queue
import signal
import socket
import subprocess
import sys
import threading
import time
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable, IO, Sequence

from app.core.config import settings
from app.core import runtime_logging
from app.services.job_handlers import settle_job_end, sweep_job_ends
from app.services.job_kinds import resource_capacities
from app.services.job_runtime import job_state_root
from app.services.job_service import jobs
from app.services.job_wakeup import IDLE_WAIT_SECONDS, JobWakeups, work_due
from app.services.process_tree import kill_session

# SIGKILL does not exist on Windows; the stop that cannot be ignored is then a tree kill (see ``_signal_group``).
FORCE = getattr(signal, "SIGKILL", signal.SIGABRT)

#: Interval between dead-attempt recovery & non-authoritative claim sweeps.
CLAIM_MAINTENANCE_INTERVAL_SECONDS = 12.0

#: Hard deadline for an inline job that ignores cancellation/shutdown; once
#: exceeded, the worker marks itself unhealthy and stops so a stuck thread
#: cannot hold slots indefinitely or force interpreter exit to hang.
INLINE_STUCK_HARD_DEADLINE_SECONDS = 60.0

#: Explicitly allowlisted fast, memory-safe, timeout-bounded / cooperatively
#: cancellable non-CAD jobs that can run in the worker's bounded daemon thread
#: pool (reusing the existing DB pool and avoiding a Python cold start per job).
#: Heavy CAD/native, OOM-risk, or long uninterruptible jobs (including
#: ``supply_tasks``, ``supply_poll``, ``project_fetch``, ``kicad_library_sweep``,
#: ``artifact_maintenance``, ``design_bundle``, ``design_compare``,
#: ``release_studio_build``, ``sim_run``, ``catalog_validation``) stay isolated
#: in killable subprocesses.
WARM_INLINE_JOB_KINDS: frozenset[str] = frozenset(
    {
        "tracker_dispatch",
        "tracker_poll",
        "tracker_sweep",
        "supply_release_snapshot",
        "kicad_library_remove",
        "project_catalog_usage",
        "catalog_metadata_batch",
    }
)


class _DaemonWorkerPool:
    """Bounded worker pool backed exclusively by daemon threads.

    Unlike ``concurrent.futures.ThreadPoolExecutor`` (whose non-daemon worker
    threads are joined by ``atexit`` via ``_python_exit`` and hang interpreter
    exit even after ``shutdown(wait=False)``), daemon threads allow the worker
    process to exit promptly on ``SIGTERM``/``SIGINT`` if a job thread is stuck.
    """

    def __init__(self, max_workers: int, *, thread_name_prefix: str) -> None:
        self._max_workers = max(1, int(max_workers))
        self._prefix = thread_name_prefix
        self._queue: queue.Queue[tuple[Future[Any], Callable[[], Any]] | None] = queue.Queue()
        self._lock = threading.Lock()
        self._threads: list[threading.Thread] = []
        self._closed = False

    def _worker_loop(self) -> None:
        while True:
            item = self._queue.get()
            if item is None:
                return
            future, fn = item
            if not future.set_running_or_notify_cancel():
                continue
            try:
                result = fn()
            except BaseException as exc:
                future.set_exception(exc)
            else:
                future.set_result(result)

    def submit(self, fn: Callable[..., Any], *args: Any, **kwargs: Any) -> Future[Any]:
        with self._lock:
            if self._closed:
                raise RuntimeError("Worker pool is shut down")
            if len(self._threads) < self._max_workers:
                idx = len(self._threads)
                thread = threading.Thread(
                    target=self._worker_loop,
                    name=f"{self._prefix}-{idx}",
                    daemon=True,
                )
                thread.start()
                self._threads.append(thread)
        future: Future[Any] = Future()
        self._queue.put((future, lambda: fn(*args, **kwargs)))
        return future

    def shutdown(self, *, wait: bool = True, timeout: float | None = None) -> None:
        with self._lock:
            if self._closed:
                threads = tuple(self._threads)
            else:
                self._closed = True
                threads = tuple(self._threads)
                for _ in threads:
                    self._queue.put(None)
        if not wait:
            return
        deadline = None if timeout is None else time.monotonic() + max(0.0, timeout)
        for thread in threads:
            if deadline is None:
                thread.join()
            else:
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    break
                thread.join(timeout=remaining)


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
logger = logging.getLogger("prism-worker")


@dataclass
class RunningJob:
    job_id: str
    fence: int
    attempt: int
    process: subprocess.Popen[bytes] | None
    log_handle: IO[bytes]
    last_heartbeat: float
    termination_started: float | None = None
    termination_reason: str = ""
    finalized_observed: float | None = None
    log_closed: bool = False
    #: The claimed job's kind and the moment this process started it; the ops
    #: heartbeat publishes both without reading the job row again.
    kind: str = ""
    started_at: datetime | None = None
    future: Future[int] | None = None
    cancel_event: threading.Event | None = None
    shutdown_event: threading.Event | None = None
    inline: bool = False
    #: The session a job process leads; its tools (KiCad, git) stay in it. None on Windows.
    session: int | None = None

    def poll(self) -> int | None:
        if self.inline:
            if self.future is None:
                return 1
            if not self.future.done():
                return None
            try:
                return int(self.future.result())
            except Exception:
                return 1
        assert self.process is not None
        return self.process.poll()

    @property
    def pid(self) -> int:
        if self.inline or self.process is None:
            return os.getpid()
        return self.process.pid


@dataclass
class PendingRelease:
    """Claim that must be released after a launch-time database outage."""

    job_id: str
    fence: int
    cancel: bool
    error_code: str = "launch_not_started"
    error_message: str = "Worker could not start the job after a database outage"
    attempts: int = 0


class PrismWorker:
    def __init__(self, worker_pool: str = "prism") -> None:
        if worker_pool not in {"prism", "catalog"}:
            raise ValueError(f"Unsupported worker pool: {worker_pool}")
        self.worker_pool = worker_pool
        self.concurrency = (
            settings.CATALOG_WORKER_CONCURRENCY
            if worker_pool == "catalog"
            else settings.PRISM_WORKER_CONCURRENCY
        )
        self.poll_seconds = (
            settings.CATALOG_WORKER_POLL_SECONDS
            if worker_pool == "catalog"
            else settings.PRISM_WORKER_POLL_SECONDS
        )
        self.lease_seconds = (
            settings.CATALOG_JOB_LEASE_SECONDS
            if worker_pool == "catalog"
            else settings.PRISM_JOB_LEASE_SECONDS
        )
        self.heartbeat_seconds = min(
            settings.PRISM_JOB_HEARTBEAT_SECONDS,
            max(1.0, self.lease_seconds / 3),
        )
        self.worker_id = (
            f"{worker_pool}:{socket.gethostname()}:{os.getpid()}:{uuid.uuid4().hex[:8]}"
        )
        self.running: dict[str, RunningJob] = {}
        self.pending_releases: dict[str, PendingRelease] = {}
        self.stopping = False
        self.wakeups = JobWakeups(worker_pool)
        self.started_at = datetime.now(timezone.utc)
        self._last_database_error_log = 0.0
        self._catalog_maintenance_date = ""
        self._auto_sync_attempts: dict[str, datetime] = {}
        self._next_auto_sync_scan = 0.0
        self._auto_sync_scan: threading.Thread | None = None
        self._next_tracker_scan = 0.0
        self._next_end_sweep = 0.0
        self._next_bundle_backfill = 0.0
        self._next_bundle_retention = 0.0
        self._bundle_upkeep: threading.Thread | None = None
        self._next_library_scan = 0.0
        self._next_library_sweep = 0.0
        self._library_upkeep: threading.Thread | None = None
        self._bundle_backfill_state = None
        self._next_supply_scan = 0.0
        self._next_webhook_delivery = 0.0
        self._webhook_delivery: threading.Thread | None = None
        self._next_worker_heartbeat = 0.0
        self._profile_run: threading.Thread | None = None
        self._next_claim_maintenance = 0.0
        self.claim_maintenance_interval_seconds = CLAIM_MAINTENANCE_INTERVAL_SECONDS
        self.inline_enabled = True
        self.unhealthy = False
        self.inline_stuck_deadline_seconds = max(
            INLINE_STUCK_HARD_DEADLINE_SECONDS,
            float(settings.PRISM_JOB_CANCEL_GRACE_SECONDS) * 4.0,
        )
        self._inline_executor: _DaemonWorkerPool | None = None

    @staticmethod
    def resource_capacities() -> dict[str, int]:
        return resource_capacities()

    @staticmethod
    def validate_memory_admission() -> None:
        """Refuse a budget no declared heavy kind could ever fit.

        The ``memory`` slot is reconciled from the same setting the kinds
        declared their weight from, so this only fails on a deliberately small
        override or a new kind whose weight outgrew the default.
        """

        from app.services.job_handlers import (
            get_job_kind,
            load_builtin_job_handlers,
            registered_job_kinds,
        )
        from app.services.job_kinds import validate_memory_capacity

        load_builtin_job_handlers()
        kinds = [get_job_kind(name) for name in registered_job_kinds()]
        validate_memory_capacity(kind for kind in kinds if kind is not None)

    def request_stop(self, *_args: object) -> None:
        self.stopping = True
        self.wakeups.wake()

    def _log_database_error(self, operation: str) -> None:
        now = time.monotonic()
        if now - self._last_database_error_log >= 10:
            logger.exception("Database operation failed while trying to %s", operation)
            self._last_database_error_log = now

    def idle_wait_seconds(self) -> float:
        """How long an idle worker may sleep: until its next five-second scan, if that comes first.

        Without this, a wake-up just before a scan was due put it off by a whole idle wait.
        """

        now = time.monotonic()
        scans = (self._next_tracker_scan, self._next_webhook_delivery, self._next_supply_scan)
        remaining = [scan - now for scan in scans if scan > now]
        return max(self.poll_seconds, min([IDLE_WAIT_SECONDS, *remaining]))

    def work_due(self) -> bool:
        try:
            return work_due(self.worker_pool)
        except Exception:
            self._log_database_error("look for the next job")
            return True

    def _get_job(self, job_id: str) -> tuple[dict[str, object] | None, bool]:
        try:
            return jobs.get(job_id), True
        except Exception:
            self._log_database_error(f"read job {job_id}")
            return None, False

    def _get_supervision_states(
        self, job_ids: Sequence[str]
    ) -> tuple[dict[str, dict[str, object] | None], bool]:
        if not job_ids:
            return {}, True
        try:
            batch = getattr(jobs, "get_supervision_states", None)
            if callable(batch):
                states = batch(job_ids)
                return {job_id: states.get(job_id) for job_id in job_ids}, True
            return {job_id: jobs.get(job_id) for job_id in job_ids}, True
        except Exception:
            self._log_database_error(
                f"read supervision states for {len(job_ids)} job(s)"
            )
            return {}, False

    def _should_run_inline(self, job: dict[str, object]) -> bool:
        return self.inline_enabled and str(job.get("kind") or "") in WARM_INLINE_JOB_KINDS

    def _get_inline_executor(self) -> _DaemonWorkerPool:
        if self._inline_executor is None:
            self._inline_executor = _DaemonWorkerPool(
                max_workers=max(1, int(self.concurrency)),
                thread_name_prefix=f"{self.worker_pool}-inline",
            )
        return self._inline_executor

    def _run_inline_job(
        self,
        job_id: str,
        fence: int,
        log_handle: IO[bytes],
        cancel_event: threading.Event,
        shutdown_event: threading.Event,
    ) -> int:
        from app import job_runner

        return job_runner.execute(
            job_id,
            fence,
            self.worker_id,
            in_process=True,
            cancel_event=cancel_event,
            shutdown_event=shutdown_event,
            log_handle=log_handle,
        )

    def schedule_claim_maintenance(self) -> bool:
        """Periodically recover dead attempts and release non-authoritative claims."""

        now = time.monotonic()
        if now < self._next_claim_maintenance:
            return False
        self._next_claim_maintenance = now + self.claim_maintenance_interval_seconds
        combined = getattr(jobs, "run_claim_maintenance", None)
        if callable(combined):
            combined(self.worker_pool)
        else:
            jobs.recover_dead_attempts(self.worker_pool)
            jobs.release_non_authoritative_claims()
        return True

    def close(self, *, wait: bool = True, timeout: float | None = None) -> None:
        executor = self._inline_executor
        self._inline_executor = None
        if executor is not None:
            executor.shutdown(wait=wait, timeout=timeout)

    @staticmethod
    def _close_log(running: RunningJob) -> None:
        if running.log_closed:
            return
        running.log_handle.close()
        running.log_closed = True

    def _queue_pending_release(
        self,
        job_id: str,
        fence: int,
        *,
        cancel: bool,
        error_code: str = "launch_not_started",
        error_message: str = "Worker could not start the job after a database outage",
    ) -> None:
        self.pending_releases[job_id] = PendingRelease(
            job_id=job_id,
            fence=fence,
            cancel=cancel,
            error_code=error_code,
            error_message=error_message,
        )

    def _release_unstarted_claim(
        self,
        job_id: str,
        fence: int,
        *,
        cancel: bool | None = None,
        error_code: str = "launch_not_started",
        error_message: str = "Worker could not record the child log path",
    ) -> bool:
        current, database_available = self._get_job(job_id)
        if not database_available:
            self._queue_pending_release(
                job_id,
                fence,
                cancel=bool(cancel),
                error_code=error_code,
                error_message=error_message,
            )
            return False
        if current is None or int(current.get("fence") or -1) != fence:
            self.pending_releases.pop(job_id, None)
            return True
        if current.get("lease_owner") != self.worker_id:
            self.pending_releases.pop(job_id, None)
            return True
        status = str(current.get("status") or "")
        treat_as_cancel = status == "cancel_requested" if cancel is None else cancel
        try:
            if treat_as_cancel or status == "cancel_requested":
                jobs.finalize_cancel(
                    job_id,
                    self.worker_id,
                    fence,
                    message="Cancelled before the job process started",
                )
            elif status == "running":
                jobs.fail(
                    job_id,
                    self.worker_id,
                    fence,
                    error_code=error_code,
                    error_message=error_message,
                    transient=True,
                    retry_after_seconds=0,
                )
            else:
                self.pending_releases.pop(job_id, None)
                return True
        except Exception:
            self._log_database_error(f"release unstarted job {job_id}")
            self._queue_pending_release(
                job_id,
                fence,
                cancel=treat_as_cancel or status == "cancel_requested",
                error_code=error_code,
                error_message=error_message,
            )
            return False
        self.pending_releases.pop(job_id, None)
        return True

    def flush_pending_releases(self) -> None:
        for job_id, pending in tuple(self.pending_releases.items()):
            pending.attempts += 1
            released = self._release_unstarted_claim(
                pending.job_id,
                pending.fence,
                cancel=pending.cancel,
                error_code=pending.error_code,
                error_message=pending.error_message,
            )
            if released:
                logger.info(
                    "Released abandoned claim job=%s fence=%s after database recovery",
                    pending.job_id,
                    pending.fence,
                )
            elif pending.attempts >= 20:
                logger.error(
                    "Abandoned claim still held after retries; lease recovery will "
                    "handle job=%s fence=%s",
                    pending.job_id,
                    pending.fence,
                )
                self.pending_releases.pop(job_id, None)

    def launch(self, job: dict[str, object]) -> None:
        job_id = str(job["job_id"])
        fence = int(job["fence"])
        attempt = int(job.get("attempt") or 1)
        log_dir = job_state_root() / "jobs" / job_id
        log_path = log_dir / f"attempt-{attempt}-fence-{fence}.log"
        try:
            log_dir.mkdir(parents=True, exist_ok=True)
            log_handle = log_path.open("ab", buffering=0)
        except OSError as error:
            # A missing or unwritable state folder must not take the worker down with the claim still held.
            logger.exception("Could not open the log for job %s", job_id)
            self._release_unstarted_claim(
                job_id,
                fence,
                error_code="job_log_unavailable",
                error_message=f"Worker could not open the job log: {error}",
            )
            return
        log_path_recorded = False
        for retry in range(3):
            try:
                log_path_recorded = jobs.set_log_path(
                    job_id,
                    self.worker_id,
                    fence,
                    str(log_path),
                )
            except Exception:
                self._log_database_error(f"record the log path for job {job_id}")
            if log_path_recorded:
                break
            if retry < 2:
                time.sleep(0.05 * (retry + 1))
        if not log_path_recorded:
            log_handle.close()
            self._release_unstarted_claim(
                job_id,
                fence,
                error_code="launch_not_started",
                error_message="Worker could not record the child log path",
            )
            logger.warning("Lease disappeared before job %s could start", job_id)
            return
        if self._should_run_inline(job):
            cancel_event = threading.Event()
            shutdown_event = threading.Event()
            try:
                future = self._get_inline_executor().submit(
                    self._run_inline_job,
                    job_id,
                    fence,
                    log_handle,
                    cancel_event,
                    shutdown_event,
                )
            except Exception as error:
                log_handle.close()
                try:
                    jobs.fail(
                        job_id,
                        self.worker_id,
                        fence,
                        error_code="child_start_failed",
                        error_message=str(error),
                        transient=True,
                        retry_after_seconds=5,
                    )
                except Exception:
                    self._log_database_error(f"schedule retry for job {job_id}")
                logger.exception("Could not start inline job %s", job_id)
                return
            now = time.monotonic()
            self.running[job_id] = RunningJob(
                job_id=job_id,
                fence=fence,
                attempt=attempt,
                process=None,
                log_handle=log_handle,
                last_heartbeat=now,
                kind=str(job.get("kind") or ""),
                started_at=datetime.now(timezone.utc),
                future=future,
                cancel_event=cancel_event,
                shutdown_event=shutdown_event,
                inline=True,
            )
            logger.info(
                "Started inline job=%s kind=%s fence=%s attempt=%s",
                job_id,
                job.get("kind"),
                fence,
                attempt,
            )
            return
        command = [
            sys.executable,
            "-m",
            "app.job_runner",
            "--job-id",
            job_id,
            "--fence",
            str(fence),
            "--worker-id",
            self.worker_id,
        ]
        try:
            process = subprocess.Popen(
                command,
                stdin=subprocess.DEVNULL,
                stdout=log_handle,
                stderr=subprocess.STDOUT,
                cwd=str(Path(__file__).resolve().parents[1]),
                # Its own process group, so the worker can stop the job, and its own session, so it finds what the job leaves running.
                **(
                    {"creationflags": subprocess.CREATE_NEW_PROCESS_GROUP}
                    if os.name == "nt" else {"start_new_session": True}
                ),
            )
        except Exception as error:
            log_handle.close()
            try:
                jobs.fail(
                    job_id,
                    self.worker_id,
                    fence,
                    error_code="child_start_failed",
                    error_message=str(error),
                    transient=True,
                    retry_after_seconds=5,
                )
            except Exception:
                self._log_database_error(f"schedule retry for job {job_id}")
            logger.exception("Could not start job %s", job_id)
            return
        now = time.monotonic()
        self.running[job_id] = RunningJob(
            job_id=job_id,
            fence=fence,
            attempt=attempt,
            process=process,
            log_handle=log_handle,
            last_heartbeat=now,
            kind=str(job.get("kind") or ""),
            started_at=datetime.now(timezone.utc),
            session=None if os.name == "nt" else process.pid,
        )
        logger.info(
            "Started job=%s fence=%s attempt=%s pid=%s",
            job_id,
            fence,
            attempt,
            process.pid,
        )

    @staticmethod
    def _signal_group(process: subprocess.Popen[bytes] | None, sig: signal.Signals) -> None:
        if process is None or process.poll() is not None:
            return
        if os.name == "nt":
            # No process groups to signal: a polite stop ends the job itself, a forced one ends it and its children.
            if sig is FORCE:
                subprocess.run(["taskkill", "/T", "/F", "/PID", str(process.pid)], capture_output=True, check=False)
            else:
                process.terminate()
            return
        try:
            os.killpg(process.pid, sig)
        except ProcessLookupError:
            return

    @staticmethod
    def _stop_leftovers(running: RunningJob) -> None:
        """Stop the tools an ended job process left running.

        They have their own process groups, so stopping the job does not reach
        them. For a job that was stopped or died, this runs before it is settled
        and its memory is given to another job.
        """

        if running.session is None:
            return
        try:
            stopped, surviving = kill_session(running.session)
        except Exception:
            logger.exception("Could not stop what job=%s left running", running.job_id)
            return
        if stopped:
            logger.warning("Stopped %s processes left by job=%s", stopped, running.job_id)
        if surviving:
            logger.error("%s processes left by job=%s could not be stopped", surviving, running.job_id)

    def begin_termination(self, running: RunningJob, reason: str) -> None:
        if running.termination_started is not None:
            return
        running.termination_started = time.monotonic()
        running.termination_reason = reason
        if running.inline:
            if reason == "worker_shutdown" and running.shutdown_event is not None:
                running.shutdown_event.set()
            if running.cancel_event is not None:
                running.cancel_event.set()
        else:
            self._signal_group(running.process, signal.SIGTERM)
        logger.warning(
            "Terminating job=%s fence=%s reason=%s",
            running.job_id,
            running.fence,
            reason,
        )

    def _check_inline_stuck_deadline(self, running: RunningJob, now: float) -> None:
        """Mark the worker unhealthy once an inline job outlives the hard deadline."""

        if (
            not running.inline
            or running.termination_started is None
            or now - running.termination_started < self.inline_stuck_deadline_seconds
        ):
            return
        if not self.unhealthy:
            logger.error(
                "Inline job=%s fence=%s exceeded hard termination deadline "
                "(%.1fs); marking worker unhealthy and stopping",
                running.job_id,
                running.fence,
                self.inline_stuck_deadline_seconds,
            )
        self.unhealthy = True
        self.stopping = True

    def supervise(self) -> None:
        self.flush_pending_releases()
        if not self.running:
            return
        now = time.monotonic()
        snapshot = tuple(self.running.items())
        return_codes = {job_id: running.poll() for job_id, running in snapshot}
        states, database_available = self._get_supervision_states(
            [job_id for job_id, _ in snapshot]
        )
        finished: list[str] = []
        for job_id, running in snapshot:
            return_code = return_codes[job_id]
            current = states.get(job_id) if database_available else None
            if return_code is not None:
                self._stop_leftovers(running)
                self._close_log(running)
                if not database_available:
                    self._queue_pending_release(
                        job_id,
                        running.fence,
                        cancel=False,
                        error_code="runner_exited",
                        error_message=(
                            f"Job runner exited with code {return_code} during "
                            "database outage"
                        ),
                    )
                    finished.append(job_id)
                    continue
                authoritative = (
                    current is not None
                    and int(current.get("fence") or -1) == running.fence
                    and current.get("lease_owner") == self.worker_id
                )
                if authoritative and current.get("status") in {"running", "cancel_requested"}:
                    try:
                        if current.get("status") == "cancel_requested":
                            jobs.finalize_cancel(
                                job_id,
                                self.worker_id,
                                running.fence,
                                message="Cancelled",
                            )
                        elif self.stopping:
                            jobs.fail(
                                job_id,
                                self.worker_id,
                                running.fence,
                                error_code="worker_shutdown",
                                error_message="Worker restarted while the job was running",
                                transient=True,
                                retry_after_seconds=0,
                            )
                        else:
                            jobs.fail(
                                job_id,
                                self.worker_id,
                                running.fence,
                                error_code="runner_exited",
                                error_message=f"Job runner exited with code {return_code}",
                            )
                        settle_job_end(job_id, jobs)
                    except Exception:
                        self._log_database_error(f"finalize exited job {job_id}")
                        self._queue_pending_release(
                            job_id,
                            running.fence,
                            cancel=current.get("status") == "cancel_requested",
                            error_code="runner_exited",
                            error_message=(
                                f"Job runner exited with code {return_code}"
                            ),
                        )
                        finished.append(job_id)
                        continue
                logger.info(
                    "Job=%s fence=%s exited code=%s",
                    job_id,
                    running.fence,
                    return_code,
                )
                finished.append(job_id)
                continue

            if (
                database_available
                and current is not None
                and int(current.get("fence") or -1) == running.fence
                and current.get("status") == "cancel_requested"
            ):
                self.begin_termination(running, "cancel_requested")
            elif database_available:
                same_fence = (
                    current is not None
                    and int(current.get("fence") or -1) == running.fence
                )
                finalized = (
                    same_fence
                    and current.get("status")
                    in {"completed", "failed", "cancelled", "retry_wait"}
                )
                if finalized:
                    if running.finalized_observed is None:
                        running.finalized_observed = now
                        logger.debug(
                            "Job=%s fence=%s finalized status=%s; waiting for child exit",
                            running.job_id,
                            running.fence,
                            current.get("status"),
                        )
                    elif (
                        now - running.finalized_observed
                        >= settings.PRISM_JOB_CANCEL_GRACE_SECONDS
                    ):
                        self.begin_termination(running, "finalized_child_stuck")
                    # The row is final, so there is nothing to heartbeat; an inline
                    # thread that never returns must still reach the hard deadline.
                    self._check_inline_stuck_deadline(running, now)
                    continue
                if (
                    current is None
                    or not same_fence
                    or current.get("lease_owner") != self.worker_id
                    or current.get("status")
                    not in {"running", "cancel_requested"}
                ):
                    self.begin_termination(running, "lease_lost")

            if (
                running.termination_started is not None
                and now - running.termination_started
                >= settings.PRISM_JOB_CANCEL_GRACE_SECONDS
            ):
                if not running.inline:
                    self._signal_group(running.process, FORCE)
                    continue
                # Past the deadline the worker goes unhealthy and exits, but the
                # stuck job keeps its lease heartbeat (below) until the process is
                # gone, so another worker cannot reclaim it during a long grace.
                self._check_inline_stuck_deadline(running, now)
                if running.termination_reason == "lease_lost":
                    continue
                # While an inline job is still unwinding under our valid lease,
                # fall through to keep heartbeating so another worker cannot
                # reclaim the expired lease and double-run the job concurrently.

            if now - running.last_heartbeat < self.heartbeat_seconds:
                continue
            try:
                renewed = jobs.heartbeat(
                    job_id,
                    self.worker_id,
                    running.fence,
                    lease_seconds=self.lease_seconds,
                )
            except Exception:
                logger.exception("Heartbeat failed for job=%s", job_id)
                renewed = False
            if renewed:
                running.last_heartbeat = now
            elif (
                now - running.last_heartbeat
                >= self.lease_seconds - 2
            ):
                self.begin_termination(running, "lease_lost")

        for job_id in finished:
            self.running.pop(job_id, None)

    def schedule_catalog_maintenance(self) -> None:
        if self.worker_pool != "catalog" or not settings.CATALOG_RETENTION_ENABLED:
            return
        today = datetime.now(timezone.utc).date().isoformat()
        if self._catalog_maintenance_date == today:
            return
        from app.services.catalog_job_service import catalog_jobs

        catalog_jobs.enqueue(
            "artifact_maintenance",
            {},
            created_by="system:catalog-worker",
            idempotency_key=f"artifact-maintenance:{today}",
        )
        self._catalog_maintenance_date = today

    def schedule_project_fetches(self) -> None:
        interval = settings.PRISM_AUTO_SYNC_INTERVAL_SECONDS
        if self.worker_pool != "prism" or interval <= 0:
            return
        now_mono = time.monotonic()
        if now_mono < self._next_auto_sync_scan:
            return
        if self._auto_sync_scan is not None and self._auto_sync_scan.is_alive():
            return
        # The scan asks each due remote whether it moved (git ls-remote), which
        # can take seconds per repository; it must not hold up job supervision.
        self._auto_sync_scan = threading.Thread(
            target=self._scan_project_fetches, args=(interval,), name="auto-sync-scan", daemon=True
        )
        self._auto_sync_scan.start()
        self._next_auto_sync_scan = now_mono + min(30, interval)

    def _scan_project_fetches(self, interval: int) -> None:
        from app.services.project_auto_sync_service import enqueue_due_fetches

        try:
            enqueue_due_fetches(
                self._auto_sync_attempts,
                interval_seconds=interval,
                now=datetime.now(timezone.utc),
            )
        except Exception:
            logger.exception("Could not queue project fetches")

    def schedule_kicad_libraries(self) -> None:
        """Check due KiCad libraries' remotes every minute and sweep superseded versions hourly.

        One daemon thread, so ``git ls-remote`` never holds up job supervision.
        """

        if self.worker_pool != "prism":
            return
        now = time.monotonic()
        scan = now >= self._next_library_scan
        sweep = now >= self._next_library_sweep
        if not (scan or sweep) or (self._library_upkeep is not None and self._library_upkeep.is_alive()):
            return
        if scan:
            self._next_library_scan = now + 60
        if sweep:
            self._next_library_sweep = now + 3600
        self._library_upkeep = threading.Thread(
            target=self._kicad_library_upkeep, args=(scan, sweep), name="kicad-library-upkeep", daemon=True
        )
        self._library_upkeep.start()

    def _kicad_library_upkeep(self, scan: bool, sweep: bool) -> None:
        from app.services import kicad_library_fetch, kicad_library_updates

        if scan:
            try:
                kicad_library_updates.check_due()
            except Exception:
                logger.exception("Could not check the KiCad libraries")
        if sweep:
            try:
                # One job per library, under the library's lock, so a sweep never prunes a store a fetch is using.
                kicad_library_fetch.request_sweeps()
            except Exception:
                logger.exception("Could not queue the KiCad library sweeps")

    def schedule_design_bundles(self) -> None:
        """The paced backfill of branch-head bundles and hourly bundle retention (ADR §5, §8).

        Both read Git (one ls-tree per branch head), so they run off the
        supervision loop, one at a time.
        """

        if self.worker_pool != "prism":
            return
        now = time.monotonic()
        interval = settings.PRISM_DESIGN_BUNDLE_BACKFILL_INTERVAL_SECONDS
        backfill = settings.PRISM_DESIGN_BUNDLE_AUTO_BUILD and interval > 0 and now >= self._next_bundle_backfill
        retention = now >= self._next_bundle_retention
        if not (backfill or retention) or (self._bundle_upkeep is not None and self._bundle_upkeep.is_alive()):
            return
        if backfill:
            self._next_bundle_backfill = now + interval
        if retention:
            self._next_bundle_retention = now + 3600
        self._bundle_upkeep = threading.Thread(
            target=self._design_bundle_upkeep, args=(backfill, retention), name="design-bundle-upkeep", daemon=True
        )
        self._bundle_upkeep.start()

    def _design_bundle_upkeep(self, backfill: bool, retention: bool) -> None:
        from app.services.design_bundle import backfill as bundle_backfill
        from app.services.design_bundle import retention as bundle_retention
        from app.services.design_bundle import store as bundle_store

        if backfill:
            try:
                if self._bundle_backfill_state is None:
                    self._bundle_backfill_state = bundle_backfill.BackfillState()
                outcome = bundle_backfill.tick(self._bundle_backfill_state)
                if outcome.get("queued"):
                    logger.info("Design bundle backfill queued %s", outcome["queued"])
            except Exception:
                logger.exception("Design bundle backfill failed")
        if retention and bundle_store.root().is_dir():  # nothing to keep or remove before the first bundle
            try:
                logger.info("Design bundle retention: %s", bundle_retention.run())
            except Exception:
                logger.exception("Design bundle retention failed")

    def schedule_worker_heartbeat(self) -> None:
        """Publish this worker's row at most every fifteen seconds.

        The row carries identifiers, timings and counts only, never design
        content: one ``{job_id, kind, started_at, pid}`` per running job.
        """

        now = time.monotonic()
        if now < self._next_worker_heartbeat:
            return
        self._next_worker_heartbeat = now + 15
        from app.services.ops import workers

        workers.heartbeat(
            self.worker_id,
            self.worker_pool,
            socket.gethostname(),
            os.getpid(),
            self.started_at,
            self.concurrency,
            settings.PRISM_WORKER_MEMORY_BUDGET_MIB,
            [
                {
                    "job_id": running.job_id,
                    "kind": running.kind,
                    "started_at": running.started_at,
                    "pid": running.pid,
                }
                for running in self.running.values()
            ],
        )

    def schedule_webhook_deliveries(self) -> None:
        """One outbound-webhook pass every five seconds, never two at once.

        Delivery posts to user-supplied endpoints with a ten-second timeout, so
        it runs as a daemon thread and the supervision loop only checks whether
        the previous pass is still alive.
        """

        if self.worker_pool != "prism" or time.monotonic() < self._next_webhook_delivery:
            return
        if self._webhook_delivery is not None and self._webhook_delivery.is_alive():
            return
        self._next_webhook_delivery = time.monotonic() + 5
        self._webhook_delivery = threading.Thread(
            target=self._deliver_webhooks, name="webhook-delivery", daemon=True
        )
        self._webhook_delivery.start()

    def schedule_profiles(self) -> None:
        """Take a requested ops profile of this supervisor (ADR §11, D26).

        The sampling runs in its own daemon thread, so it watches the
        supervision loop rather than stalling it.
        """

        # Every pass: a request wakes the worker, and looking for one is a single read.
        if self.worker_pool != "prism":
            return
        if self._profile_run is not None and self._profile_run.is_alive():
            return
        from app.services.ops import profiler

        claimed = profiler.claim_for_worker(self.worker_id)
        if claimed is None:
            return
        self._profile_run = threading.Thread(
            target=profiler.run_claimed, args=(claimed,), name="ops-profile", daemon=True
        )
        self._profile_run.start()

    def _deliver_webhooks(self) -> None:
        from app.services.webhooks import delivery

        try:
            stats = delivery.run_pass()
            if stats.get("failed"):
                logger.info("Outbound webhooks: %s", stats)
        except Exception:
            logger.exception("Outbound webhook delivery pass failed")

    def schedule_tracker_jobs(self) -> None:
        if self.worker_pool != "prism" or time.monotonic() < self._next_tracker_scan:
            return
        from app.services.trackers.scheduler import schedule_due_tracker_jobs

        schedule_due_tracker_jobs()
        self._next_tracker_scan = time.monotonic() + 5

    def schedule_supply_jobs(self) -> None:
        if self.worker_pool != "prism" or not settings.PRISM_SUPPLY_ENABLED or time.monotonic() < self._next_supply_scan:
            return
        from app.services.supply.jobs import SCAN_SECONDS, schedule_due_supply_jobs

        # Set the next scan first: a database error below must not make the loop retry every pass.
        self._next_supply_scan = time.monotonic() + SCAN_SECONDS
        schedule_due_supply_jobs()

    def sweep_job_ends(self) -> None:
        """Settle feature rows whose job's process died before settling them."""

        if self.worker_pool != "prism" or time.monotonic() < self._next_end_sweep:
            return
        self._next_end_sweep = time.monotonic() + 60
        sweep_job_ends(jobs)

    def mount_tracker_composition(self) -> None:
        """The scheduling loop needs the same mounts as the API and job runner.

        Without them ``schedule_due_tracker_jobs`` treats the hint applier as
        unmounted and webhook hints wait for the next poll or an unrelated
        outbound op instead of getting a dispatch job of their own.
        """
        if self.worker_pool != "prism":
            return
        from app.services.trackers.composition import initialize_tracker_composition

        try:
            initialize_tracker_composition()
        except Exception:
            logger.exception("Tracker composition failed to mount in the worker")

    def run(self) -> None:
        while not self.stopping:
            try:
                jobs.initialize()
                jobs.configure_resource_slots(self.resource_capacities())
                break
            except Exception:
                self._log_database_error("initialize the worker")
                time.sleep(min(1.0, self.poll_seconds))
        if self.stopping:
            return
        self.validate_memory_admission()
        self.mount_tracker_composition()
        runtime_logging.start_poller()
        self.wakeups.start()
        logger.info(
            "Worker %s started pool=%s concurrency=%s memory_budget=%sMiB",
            self.worker_id,
            self.worker_pool,
            self.concurrency,
            settings.PRISM_WORKER_MEMORY_BUDGET_MIB,
        )
        while not self.stopping:
            try:
                self.schedule_catalog_maintenance()
            except Exception:
                self._log_database_error("schedule catalog maintenance")
            try:
                self.schedule_kicad_libraries()
            except Exception:
                self._log_database_error("schedule KiCad library checks")
            try:
                self.schedule_project_fetches()
            except Exception:
                self._log_database_error("schedule project fetches")
            try:
                self.schedule_tracker_jobs()
            except Exception:
                self._log_database_error("schedule tracker jobs")
            try:
                self.schedule_supply_jobs()
            except Exception:
                self._log_database_error("schedule supply jobs")
            try:
                self.schedule_design_bundles()
            except Exception:
                self._log_database_error("schedule design bundle upkeep")
            try:
                self.schedule_webhook_deliveries()
            except Exception:
                self._log_database_error("schedule webhook deliveries")
            try:
                self.schedule_profiles()
            except Exception:
                self._log_database_error("schedule ops profiles")
            try:
                self.sweep_job_ends()
            except Exception:
                self._log_database_error("settle ended jobs")
            try:
                self.schedule_worker_heartbeat()
            except Exception:
                self._log_database_error("publish the worker heartbeat")
            try:
                self.schedule_claim_maintenance()
            except Exception:
                self._log_database_error("recover dead job attempts")
            self.supervise()
            available_slots = (
                0
                if self.unhealthy or self.stopping
                else self.concurrency - len(self.running) - len(self.pending_releases)
            )
            # Read before the queue: a job queued after this look then sends a wake-up.
            listening = self.wakeups.listening.is_set()
            due = available_slots > 0 and self.work_due()
            while due and available_slots > 0:
                try:
                    claimed = jobs.claim(
                        self.worker_id,
                        worker_pool=self.worker_pool,
                        lease_seconds=self.lease_seconds,
                        run_maintenance=False,
                    )
                except Exception:
                    self._log_database_error("claim the next job")
                    break
                if not claimed:
                    break
                self.launch(claimed)
                available_slots = (
                    0
                    if self.unhealthy or self.stopping
                    else self.concurrency - len(self.running) - len(self.pending_releases)
                )
            if available_slots <= 0:
                time.sleep(self.poll_seconds)
            elif due or self.running or self.pending_releases or not listening:
                self.wakeups.wait(self.poll_seconds)
            else:
                self.wakeups.wait(self.idle_wait_seconds())

        for running in self.running.values():
            self.begin_termination(running, "worker_shutdown")
        shutdown_deadline = time.monotonic() + settings.PRISM_JOB_CANCEL_GRACE_SECONDS + 2
        while self.running and time.monotonic() < shutdown_deadline:
            self.supervise()
            time.sleep(0.1)
        kill_deadline = time.monotonic() + 5
        while self.running and time.monotonic() < kill_deadline:
            for running in self.running.values():
                if not running.inline:
                    self._signal_group(running.process, FORCE)
            self.supervise()
            if self.running:
                time.sleep(0.05)
        self.flush_pending_releases()
        had_stuck = bool(self.running)
        for running in self.running.values():
            self._close_log(running)
            logger.error(
                "Worker stopped before job finalization; lease recovery will handle "
                "job=%s fence=%s",
                running.job_id,
                running.fence,
            )
        self.running.clear()
        self.close(wait=not had_stuck)
        if self.pending_releases:
            logger.error(
                "Worker stopped with %s abandoned claims pending lease recovery",
                len(self.pending_releases),
            )
        try:
            from app.services.ops import workers

            workers.forget(self.worker_id)
        except Exception:
            logger.exception("Could not remove this worker's ops heartbeat")
        logger.info("Worker %s stopped", self.worker_id)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run a supervised Prism worker pool")
    parser.add_argument("--pool", choices=("prism", "catalog"), default="prism")
    args = parser.parse_args()
    # Workers do the cloning, so a worker image without ssh breaks imports even
    # when the API image has it.
    from app.services.git_access_service import warn_if_openssh_missing

    warn_if_openssh_missing(f"The {args.pool} worker")
    from app.services.git_credentials import verify_git_credentials_or_exit

    verify_git_credentials_or_exit(f"The {args.pool} worker")
    from app.services.kicad_libraries import verify_mount_root_or_exit

    verify_mount_root_or_exit(f"The {args.pool} worker")
    from app.services.ops import stats as ops_stats

    ops_stats.start(f"worker:{args.pool}")
    worker = PrismWorker(args.pool)
    signal.signal(signal.SIGTERM, worker.request_stop)
    signal.signal(signal.SIGINT, worker.request_stop)
    worker.run()


if __name__ == "__main__":
    main()
