from __future__ import annotations

import argparse
import logging
import threading
from contextlib import contextmanager
from typing import IO, Iterator

from app.services import kicad_libraries
from app.services.job_handlers import (
    TRACKER_KINDS,
    get_job_handler,
    load_builtin_job_handlers,
    load_job_kind,
    settle_job_end,
)
from app.services.job_runtime import (
    JobCancelled,
    JobContext,
    JobWaiting,
    LostJobLease,
    PermanentJobError,
    RetryableJobError,
)
from app.services.job_service import jobs
from app.services.process_tree import keep_tools_in_session


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
logger = logging.getLogger("prism-job-runner")
logger.setLevel(logging.INFO)

_init_lock = threading.Lock()
_initialized_in_process = False


class _ThreadLogRouter(logging.Handler):
    """Routes logging records emitted by an in-process job thread to its attempt log."""

    def __init__(self) -> None:
        super().__init__(level=logging.NOTSET)
        self._lock = threading.Lock()
        self._handles: dict[int, IO[bytes]] = {}
        self.setFormatter(
            logging.Formatter("%(asctime)s %(levelname)s %(name)s %(message)s")
        )

    def bind(self, thread_id: int, handle: IO[bytes]) -> None:
        with self._lock:
            self._handles[thread_id] = handle

    def unbind(self, thread_id: int) -> None:
        with self._lock:
            self._handles.pop(thread_id, None)

    def emit(self, record: logging.LogRecord) -> None:
        with self._lock:
            handle = self._handles.get(record.thread)
        if handle is None:
            return
        try:
            line = (self.format(record) + "\n").encode("utf-8", errors="replace")
            handle.write(line)
        except Exception:
            # Never fail a running job because log capture closed during shutdown.
            return


_thread_log_router: _ThreadLogRouter | None = None
_thread_log_router_lock = threading.Lock()


@contextmanager
def _capture_thread_logs(log_handle: IO[bytes] | None) -> Iterator[None]:
    if log_handle is None:
        yield
        return
    global _thread_log_router
    with _thread_log_router_lock:
        if _thread_log_router is None:
            _thread_log_router = _ThreadLogRouter()
            logging.getLogger().addHandler(_thread_log_router)
        router = _thread_log_router
    tid = threading.get_ident()
    router.bind(tid, log_handle)
    try:
        yield
    finally:
        router.unbind(tid)


def reset_in_process_init() -> None:
    """Reset the one-time in-process runner init flag (for test isolation)."""

    global _initialized_in_process
    with _init_lock:
        _initialized_in_process = False


def _mount_trackers() -> None:
    from app.services.trackers.composition import initialize_tracker_composition

    initialize_tracker_composition()


def _ensure_in_process_initialized() -> None:
    """Load every kind once: the worker runs jobs of many kinds in this process."""

    global _initialized_in_process
    if _initialized_in_process:
        return
    with _init_lock:
        if _initialized_in_process:
            return
        load_builtin_job_handlers()
        _mount_trackers()
        _initialized_in_process = True


def _initialize_for(kind: str) -> None:
    """Load only what a process that runs one ``kind`` job needs."""

    load_job_kind(kind)
    if kind in TRACKER_KINDS:
        _mount_trackers()


def execute(
    job_id: str,
    fence: int,
    worker_id: str,
    *,
    in_process: bool = False,
    cancel_event: threading.Event | None = None,
    shutdown_event: threading.Event | None = None,
    log_handle: IO[bytes] | None = None,
) -> int:
    with _capture_thread_logs(log_handle):
        try:
            return _execute(
                job_id,
                fence,
                worker_id,
                in_process=in_process,
                cancel_event=cancel_event,
                shutdown_event=shutdown_event,
            )
        finally:
            # Whatever ended the attempt, let the kind settle its own rows.
            settle_job_end(job_id, jobs)


def _execute(
    job_id: str,
    fence: int,
    worker_id: str,
    *,
    in_process: bool = False,
    cancel_event: threading.Event | None = None,
    shutdown_event: threading.Event | None = None,
) -> int:
    if in_process:
        _ensure_in_process_initialized()
    job = jobs.get(job_id)
    if (
        job is None
        or job.get("status") != "running"
        or int(job.get("fence") or -1) != fence
        or job.get("lease_owner") != worker_id
    ):
        logger.error("Refusing to execute a job without its current fenced lease")
        return 3
    if not in_process:
        _initialize_for(str(job["kind"]))
    handler = get_job_handler(str(job["kind"]))
    if handler is None:
        jobs.fail(
            job_id,
            worker_id,
            fence,
            error_code="unsupported_job_kind",
            error_message=f"No handler registered for {job['kind']}",
        )
        return 4

    context_kwargs: dict[str, object] = {"worker_id": worker_id}
    if cancel_event is not None:
        context_kwargs["cancel_event"] = cancel_event
    if shutdown_event is not None:
        context_kwargs["shutdown_event"] = shutdown_event
    context = JobContext(job, **context_kwargs)
    try:
        # Subprocess jobs pin KiCad path variables for the whole process; lightweight
        # non-CAD in-process jobs skip process-global pinning to remain thread-safe.
        if not in_process:
            try:
                kicad_libraries.pin(strict=True)
            except kicad_libraries.LibrariesUnreadable as error:
                raise RetryableJobError(
                    str(error), code="kicad_libraries_unreadable", retry_after_seconds=15
                ) from error
        context.check_cancelled(force=True)
        result = handler(context)
        context.flush_progress()
        if result.artifact is not None:
            completed = jobs.complete_artifact(
                job_id,
                worker_id,
                fence,
                result.artifact.__dict__,
                extra_artifacts=[
                    artifact.__dict__ for artifact in result.sidecar_artifacts
                ],
                message=result.message,
                details=result.details,
                settle=result.settle,
            )
        else:
            completed = jobs.complete(
                job_id,
                worker_id,
                fence,
                result_path=result.result_path,
                result_digest=result.result_digest,
                message=result.message,
                details=result.details,
                settle=result.settle,
            )
        if not completed:
            raise LostJobLease("Fenced completion was rejected")
        context.cleanup_staging()
        return 0
    except JobCancelled as error:
        context.cleanup_staging()
        jobs.finalize_cancel(job_id, worker_id, fence, message=str(error))
        return 2
    except RetryableJobError as error:
        context.cleanup_staging()
        jobs.fail(
            job_id,
            worker_id,
            fence,
            error_code=error.code,
            error_message=str(error),
            transient=True,
            waiting=isinstance(error, JobWaiting),
            retry_after_seconds=error.retry_after_seconds,
        )
        return 5
    except PermanentJobError as error:
        context.cleanup_staging()
        jobs.fail(
            job_id,
            worker_id,
            fence,
            error_code=error.code,
            error_message=str(error),
        )
        logger.exception("Job failed permanently")
        return 1
    except LostJobLease:
        context.cleanup_staging()
        logger.exception("Job lease was lost")
        return 6
    except MemoryError as error:
        context.cleanup_staging()
        jobs.fail(
            job_id,
            worker_id,
            fence,
            error_code="out_of_memory",
            error_message=str(error) or "Worker ran out of memory",
        )
        logger.exception("Job ran out of memory")
        return 7
    except Exception as error:
        context.cleanup_staging()
        jobs.fail(
            job_id,
            worker_id,
            fence,
            error_code="handler_failed",
            error_message=str(error),
        )
        logger.exception("Job handler failed")
        return 1


def main() -> None:
    parser = argparse.ArgumentParser(description="Execute one fenced Prism job")
    parser.add_argument("--job-id", required=True)
    parser.add_argument("--fence", required=True, type=int)
    parser.add_argument("--worker-id", required=True)
    args = parser.parse_args()
    keep_tools_in_session()
    # A job process is short-lived: its counters (cache hits) flush at exit.
    from app.services.ops import stats as ops_stats

    ops_stats.start("job")
    raise SystemExit(execute(args.job_id, args.fence, args.worker_id))


if __name__ == "__main__":
    main()
