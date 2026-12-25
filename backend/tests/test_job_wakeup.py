"""An idle worker sleeps until a job is queued, and still finds work it was not told about."""

from __future__ import annotations

import threading
import time
import unittest
import uuid
from unittest import mock

from app import prism_worker
from app.services import job_wakeup
from app.services.job_service import jobs
from app.services.ops import profiler
from app.services.postgres_database import database
from support.postgres import requires_scratch_postgres


class IdleWaitTests(unittest.TestCase):
    """Which wait the supervision loop picks; no database."""

    def _waits(self, *, listening: bool, due: bool, claimed: list | None = None) -> list[float]:
        worker = prism_worker.PrismWorker("catalog")
        worker.poll_seconds = 1.0
        if listening:
            worker.wakeups.listening.set()
        waits: list[float] = []

        def wait(seconds: float) -> None:
            waits.append(seconds)
            worker.stopping = True

        quiet = [name for name in dir(worker) if name.startswith("schedule_")]
        patches = [mock.patch.object(worker, name) for name in [*quiet, "sweep_job_ends", "supervise", "close",
                                                                "validate_memory_admission", "mount_tracker_composition"]]
        patches += [
            mock.patch.object(prism_worker, "jobs"),
            mock.patch.object(prism_worker.runtime_logging, "start_poller"),
            mock.patch.object(worker.wakeups, "start"),
            mock.patch.object(worker.wakeups, "wait", side_effect=wait),
            mock.patch.object(prism_worker, "work_due", return_value=due),
            mock.patch("app.services.ops.workers.forget"),
        ]
        for patch in patches:
            self.enterContext(patch)
        prism_worker.jobs.claim.return_value = None
        worker.run()
        self.claims = prism_worker.jobs.claim.call_count
        return waits

    def test_an_empty_queue_sleeps_long_and_never_opens_the_claim_scan(self) -> None:
        self.assertEqual(self._waits(listening=True, due=False), [job_wakeup.IDLE_WAIT_SECONDS])
        self.assertEqual(self.claims, 0)

    def test_blocked_work_keeps_the_poll_interval(self) -> None:
        self.assertEqual(self._waits(listening=True, due=True), [1.0])
        self.assertEqual(self.claims, 1)

    def test_without_a_listener_the_worker_polls(self) -> None:
        self.assertEqual(self._waits(listening=False, due=False), [1.0])

    def test_the_idle_wait_ends_at_the_next_scan(self) -> None:
        worker = prism_worker.PrismWorker("prism")
        worker.poll_seconds = 0.5
        with mock.patch.object(prism_worker.time, "monotonic", return_value=100.0):
            for tracker, webhook, expected in ((105.0, 102.0, 2.0), (100.1, 105.0, 0.5), (99.0, 0.0, 5.0)):
                with self.subTest(tracker=tracker, webhook=webhook):
                    worker._next_tracker_scan, worker._next_webhook_delivery = tracker, webhook
                    self.assertEqual(worker.idle_wait_seconds(), expected)

    def test_a_profile_request_is_looked_for_on_every_pass(self) -> None:
        worker = prism_worker.PrismWorker("prism")
        with mock.patch.object(profiler, "claim_for_worker", return_value=None) as claim:
            worker.schedule_profiles()
            worker.schedule_profiles()
        self.assertEqual(claim.call_count, 2)

    def test_a_stop_request_ends_the_wait(self) -> None:
        worker = prism_worker.PrismWorker("catalog")
        threading.Timer(0.05, worker.request_stop).start()
        started = time.monotonic()
        worker.wakeups.wait(10)
        self.assertLess(time.monotonic() - started, 5)


@requires_scratch_postgres("job wake-ups")
class WakeupTests(unittest.TestCase):
    def setUp(self) -> None:
        self.pool = f"wake-{uuid.uuid4().hex[:8]}"
        jobs.initialize()

    def _enqueue(self) -> str:
        return str(jobs.enqueue("wakeup_test", {}, worker_pool=self.pool)["job_id"])

    def _set(self, job_id: str, assignments: str) -> None:
        with database.connection() as conn:
            conn.execute(f"UPDATE ws_jobs SET {assignments} WHERE id = %s", (job_id,))

    def test_queueing_a_job_wakes_only_its_own_pool(self) -> None:
        mine, other = job_wakeup.JobWakeups(self.pool), job_wakeup.JobWakeups("another-pool")
        for wakeups in (mine, other):
            wakeups.start()
            self.assertTrue(wakeups.listening.wait(10))
            wakeups.wait(1)  # the wake-up for the new connection
        self._enqueue()
        started = time.monotonic()
        mine.wait(10)
        self.assertLess(time.monotonic() - started, 5)
        started = time.monotonic()
        other.wait(0.5)
        self.assertGreaterEqual(time.monotonic() - started, 0.45)

    def test_work_due_sees_queued_retrying_and_abandoned_jobs(self) -> None:
        self.assertFalse(job_wakeup.work_due(self.pool))
        job_id = self._enqueue()
        self.assertTrue(job_wakeup.work_due(self.pool))
        for assignments, due in (
            ("status = 'retry_wait', available_at = NOW() + INTERVAL '1 second'", True),
            ("status = 'retry_wait', available_at = NOW() + INTERVAL '1 hour'", False),
            ("status = 'running', lease_expires_at = NOW() - INTERVAL '1 second'", True),
            ("status = 'running', lease_expires_at = NOW() + INTERVAL '1 hour'", False),
            ("status = 'completed', available_at = NOW()", False),
        ):
            with self.subTest(assignments):
                self._set(job_id, assignments)
                self.assertEqual(job_wakeup.work_due(self.pool), due)

    def test_a_requested_profile_is_still_claimed(self) -> None:
        with database.connection() as conn:
            conn.execute("DELETE FROM ws_ops_profiles")
        self.assertIsNone(profiler.claim_for_worker("w1"))
        profile_id = profiler.request_worker(1, worker_id=None, requested_by="t@example.com")
        self.assertEqual(str(profiler.claim_for_worker("w1")["id"]), profile_id)
        self.assertIsNone(profiler.claim_for_worker("w1"))
