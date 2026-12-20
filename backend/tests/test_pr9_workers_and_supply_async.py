"""Focused tests for PR 9: worker claim fairness, warm inline execution,
O(N) catalog checkpoints, parallel auto-sync, supply SWR & non-blocking inventory link.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
import os
import tempfile
import threading
import time
import unittest
from unittest import mock
import uuid
from pathlib import Path
from typing import Any

from app import job_runner, prism_worker
from app.services import catalog_worker_tasks, project_auto_sync_service
from app.services.job_runtime import JobCancelled, JobContext, JobResult, RetryableJobError
from app.services.job_service import JobService
from app.services.postgres_database import database

POSTGRES_URL = os.environ.get("PRISM_DATABASE_URL") or os.environ.get("TEST_POSTGRES_URL")
NOW = datetime(2026, 6, 1, 12, 0, tzinfo=timezone.utc)


class WorkerSupervisionAndMaintenanceTests(unittest.TestCase):
    def test_supervise_batches_state_reads_in_single_query(self) -> None:
        worker = prism_worker.PrismWorker()
        for i in range(6):
            proc = mock.Mock(pid=1000 + i)
            proc.poll.return_value = None
            worker.running[f"job-{i}"] = prism_worker.RunningJob(
                job_id=f"job-{i}",
                fence=1,
                attempt=1,
                process=proc,
                log_handle=mock.Mock(),
                last_heartbeat=100.0,
            )

        states = {
            f"job-{i}": {
                "job_id": f"job-{i}",
                "status": "running",
                "fence": 1,
                "lease_owner": worker.worker_id,
            }
            for i in range(6)
        }
        with (
            mock.patch.object(prism_worker.time, "monotonic", return_value=101.0),
            mock.patch.object(
                prism_worker.jobs, "get_supervision_states", return_value=states
            ) as batch_get,
            mock.patch.object(prism_worker.jobs, "get") as single_get,
        ):
            worker.supervise()

        batch_get.assert_called_once()
        self.assertEqual(set(batch_get.call_args.args[0]), set(states))
        single_get.assert_not_called()

    def test_claim_maintenance_is_throttled_to_periodic_interval(self) -> None:
        worker = prism_worker.PrismWorker()
        worker.claim_maintenance_interval_seconds = 12.0
        with (
            mock.patch.object(prism_worker.jobs, "run_claim_maintenance") as run_maint,
            mock.patch.object(prism_worker.time, "monotonic", side_effect=[100.0, 100.5, 111.9, 112.0]),
        ):
            self.assertTrue(worker.schedule_claim_maintenance())
            self.assertFalse(worker.schedule_claim_maintenance())
            self.assertFalse(worker.schedule_claim_maintenance())
            self.assertTrue(worker.schedule_claim_maintenance())

        self.assertEqual(run_maint.call_count, 2)

    def test_warm_inline_allowlist_excludes_heavy_and_uninterruptible_kinds(self) -> None:
        for isolated in (
            "design_bundle",
            "design_compare",
            "render_view",
            "release_studio_build",
            "sim_run",
            "kicad_workflow",
            "catalog_validation",
            "catalog_preview_generation",
            "project_thumbnail",
            "project_metadata",
            "project_import",
            "project_fetch",
            "kicad_library_fetch",
            "kicad_library_sweep",
            "supply_tasks",
            "supply_poll",
            "artifact_maintenance",
        ):
            self.assertNotIn(isolated, prism_worker.WARM_INLINE_JOB_KINDS)
        for light in (
            "tracker_dispatch",
            "tracker_poll",
            "tracker_sweep",
            "supply_release_snapshot",
            "kicad_library_remove",
            "project_catalog_usage",
            "catalog_metadata_batch",
        ):
            self.assertIn(light, prism_worker.WARM_INLINE_JOB_KINDS)

    def test_inline_job_keeps_heartbeating_during_grace_and_marks_unhealthy_past_hard_deadline(self) -> None:
        from concurrent.futures import Future

        worker = prism_worker.PrismWorker()
        worker.heartbeat_seconds = 5.0
        worker.inline_stuck_deadline_seconds = 60.0
        stuck_future: Future[int] = Future()
        running = prism_worker.RunningJob(
            job_id="job-stuck-inline",
            fence=4,
            attempt=1,
            process=None,
            log_handle=mock.Mock(),
            last_heartbeat=100.0,
            termination_started=100.0,
            termination_reason="cancel_requested",
            future=stuck_future,
            cancel_event=threading.Event(),
            shutdown_event=threading.Event(),
            inline=True,
        )
        worker.running[running.job_id] = running
        state = {
            running.job_id: {
                "job_id": running.job_id,
                "status": "cancel_requested",
                "fence": 4,
                "lease_owner": worker.worker_id,
            }
        }
        # Past cancel grace (e.g., +20s) but below hard deadline (60s): MUST keep heartbeating!
        with (
            mock.patch.object(prism_worker.time, "monotonic", return_value=120.0),
            mock.patch.object(prism_worker.jobs, "get_supervision_states", return_value=state),
            mock.patch.object(prism_worker.jobs, "heartbeat", return_value=True) as hb,
        ):
            worker.supervise()
        hb.assert_called_once_with(
            running.job_id, worker.worker_id, 4, lease_seconds=worker.lease_seconds
        )
        self.assertEqual(running.last_heartbeat, 120.0)
        self.assertFalse(worker.unhealthy)
        self.assertFalse(worker.stopping)

        # Past hard stuck-thread deadline (+65s): worker marks itself unhealthy and stops,
        # and the stuck job keeps its lease heartbeat until the process exits.
        with (
            mock.patch.object(prism_worker.time, "monotonic", return_value=165.0),
            mock.patch.object(prism_worker.jobs, "get_supervision_states", return_value=state),
            mock.patch.object(prism_worker.jobs, "heartbeat", return_value=True) as hb2,
        ):
            worker.supervise()
        hb2.assert_called_once()
        self.assertEqual(running.last_heartbeat, 165.0)
        self.assertTrue(worker.unhealthy)
        self.assertTrue(worker.stopping)

    def test_finalized_inline_job_whose_thread_never_returns_still_reaches_the_hard_deadline(self) -> None:
        from concurrent.futures import Future

        worker = prism_worker.PrismWorker()
        worker.inline_stuck_deadline_seconds = 60.0
        running = prism_worker.RunningJob(
            job_id="job-finalized-stuck",
            fence=7,
            attempt=1,
            process=None,
            log_handle=mock.Mock(),
            last_heartbeat=100.0,
            future=Future(),
            cancel_event=threading.Event(),
            shutdown_event=threading.Event(),
            inline=True,
        )
        worker.running[running.job_id] = running
        state = {
            running.job_id: {
                "job_id": running.job_id,
                "status": "completed",
                "fence": 7,
                "lease_owner": worker.worker_id,
            }
        }

        def supervise_at(now: float) -> None:
            with (
                mock.patch.object(prism_worker.time, "monotonic", return_value=now),
                mock.patch.object(prism_worker.jobs, "get_supervision_states", return_value=state),
                mock.patch.object(prism_worker.jobs, "heartbeat", return_value=True) as hb,
            ):
                worker.supervise()
            hb.assert_not_called()

        supervise_at(100.0)
        self.assertEqual(running.finalized_observed, 100.0)
        grace = float(prism_worker.settings.PRISM_JOB_CANCEL_GRACE_SECONDS)
        supervise_at(100.0 + grace + 1.0)
        self.assertEqual(running.termination_reason, "finalized_child_stuck")
        self.assertFalse(worker.unhealthy)
        supervise_at(100.0 + grace + 1.0 + 61.0)
        self.assertTrue(worker.unhealthy)
        self.assertTrue(worker.stopping)

    def test_daemon_worker_pool_closes_promptly_even_with_stuck_thread(self) -> None:
        release = threading.Event()
        started = threading.Event()

        def stuck() -> int:
            started.set()
            release.wait(timeout=10.0)
            return 0

        pool = prism_worker._DaemonWorkerPool(1, thread_name_prefix="test-daemon")
        try:
            future = pool.submit(stuck)
            self.assertTrue(started.wait(timeout=2.0))
            self.assertTrue(all(t.daemon for t in pool._threads))
            t0 = time.perf_counter()
            pool.shutdown(wait=False)
            elapsed = time.perf_counter() - t0
            self.assertLess(elapsed, 0.2)
            self.assertFalse(future.done())
        finally:
            release.set()


class JobContextThrottleTests(unittest.TestCase):
    def test_check_cancelled_throttles_db_lookups_and_supports_force(self) -> None:
        service = mock.Mock()
        service.get.return_value = {"job_id": "j1", "fence": 2, "status": "running"}
        with tempfile.TemporaryDirectory() as tmp:
            with mock.patch("app.services.job_runtime.job_state_root", return_value=Path(tmp)):
                ctx = JobContext(
                    {"job_id": "j1", "fence": 2, "payload": {}},
                    worker_id="w1",
                    service=service,
                    cancel_check_interval_seconds=0.5,
                )
            with mock.patch("app.services.job_runtime.time.monotonic", return_value=10.0):
                for _ in range(100):
                    ctx.check_cancelled()
            self.assertEqual(service.get.call_count, 1)

            with mock.patch("app.services.job_runtime.time.monotonic", return_value=10.2):
                ctx.check_cancelled(force=True)
            self.assertEqual(service.get.call_count, 2)

            service.get.return_value = {"job_id": "j1", "fence": 2, "status": "cancel_requested"}
            with mock.patch("app.services.job_runtime.time.monotonic", return_value=10.8):
                with self.assertRaises(JobCancelled):
                    ctx.check_cancelled()
            self.assertEqual(service.get.call_count, 3)

    def test_shutdown_event_interrupts_inline_job_as_retryable_worker_shutdown(self) -> None:
        service = mock.Mock()
        shutdown = threading.Event()
        shutdown.set()
        with tempfile.TemporaryDirectory() as tmp:
            with mock.patch("app.services.job_runtime.job_state_root", return_value=Path(tmp)):
                ctx = JobContext(
                    {"job_id": "j1", "fence": 1, "payload": {}},
                    worker_id="w1",
                    service=service,
                    shutdown_event=shutdown,
                )
            with self.assertRaises(RetryableJobError) as raised:
                ctx.check_cancelled()
        self.assertEqual(raised.exception.code, "worker_shutdown")
        self.assertEqual(raised.exception.retry_after_seconds, 0)
        service.get.assert_not_called()


class ParallelAutoSyncTests(unittest.TestCase):
    def test_enqueue_due_fetches_runs_ls_remote_in_parallel_and_isolates_errors(self) -> None:
        projects = [
            {
                "id": f"prj-{i}",
                "repo_id": f"repo-{i}",
                "import_type": "single",
                "path": f"/tmp/repo-{i}",
                "repo_last_synced": (NOW - timedelta(hours=2)).isoformat(),
            }
            for i in range(12)
        ]
        active = 0
        peak_active = 0
        lock = threading.Lock()
        synced: list[str] = []
        queued: list[str] = []

        def fake_remote_unchanged(path: str) -> bool:
            nonlocal active, peak_active
            with lock:
                active += 1
                peak_active = max(peak_active, active)
            try:
                time.sleep(0.08)
                if path.endswith("repo-3"):
                    raise RuntimeError("transient git error")
                idx = int(path.rsplit("-", 1)[1])
                return idx % 2 == 0
            finally:
                with lock:
                    active -= 1

        last_attempts: dict[str, datetime] = {}
        with (
            mock.patch.object(project_auto_sync_service.workspace, "get_all_projects", return_value=projects),
            mock.patch.object(
                project_auto_sync_service.workspace,
                "update_repository_synced",
                side_effect=lambda rid: synced.append(rid),
            ),
            mock.patch.object(
                project_auto_sync_service,
                "remote_unchanged",
                side_effect=fake_remote_unchanged,
            ),
            mock.patch.object(
                project_auto_sync_service,
                "start_sync_job",
                side_effect=lambda pid, **_: queued.append(pid),
            ),
        ):
            started = time.perf_counter()
            count = project_auto_sync_service.enqueue_due_fetches(
                last_attempts, interval_seconds=300, now=NOW, max_workers=8
            )
            elapsed = time.perf_counter() - started

        # 6 even repos unchanged (synced), 6 odd repos changed (including repo-3 error -> treated as changed)
        self.assertEqual(count, 6)
        self.assertEqual(len(synced), 6)
        self.assertEqual(len(queued), 6)
        self.assertGreaterEqual(peak_active, 4, "remote_unchanged should execute concurrently")
        self.assertLess(elapsed, 0.55, f"parallel execution should beat sequential 12*0.08=0.96s (got {elapsed:.2f}s)")
        self.assertEqual(len(last_attempts), 12)


@unittest.skipUnless(POSTGRES_URL, "PRISM_DATABASE_URL is required for PostgreSQL worker tests")
class WorkerClaimFairnessAndInlinePostgresTests(unittest.TestCase):
    def setUp(self) -> None:
        self.service = JobService()
        self.service.initialize()
        self.suffix = uuid.uuid4().hex[:10]
        self.pool = f"perf9-{self.suffix}"
        self.heavy_res = f"heavy-{self.suffix}"
        self.light_res = f"light-{self.suffix}"
        self.job_ids: list[str] = []

    def tearDown(self) -> None:
        with database.connection() as conn:
            conn.execute("SET search_path TO workspace, public")
            if self.job_ids:
                conn.execute("DELETE FROM ws_jobs WHERE id = ANY(%s)", (self.job_ids,))
                conn.execute(
                    "DELETE FROM ws_events WHERE topic = ANY(%s)",
                    ([f"job:{jid}" for jid in self.job_ids],),
                )
            conn.execute(
                "DELETE FROM ws_job_resource_slots WHERE resource_name = ANY(%s)",
                ([self.heavy_res, self.light_res],),
            )
            conn.commit()

    def _enqueue(self, kind: str, **kwargs: Any) -> dict[str, Any]:
        job = self.service.enqueue(kind, {"n": len(self.job_ids)}, worker_pool=self.pool, **kwargs)
        self.job_ids.append(str(job["job_id"]))
        return job

    def test_blocked_heavy_jobs_beyond_limit_32_do_not_starve_lightweight_jobs(self) -> None:
        self.service.configure_resource_slots({self.heavy_res: 1, self.light_res: 64})
        blocker = self._enqueue("heavy", resources={self.heavy_res: 1}, priority=50)
        blocker_claim = self.service.claim("w-blocker", worker_pool=self.pool)
        self.assertEqual(blocker_claim["job_id"], blocker["job_id"])

        for _ in range(50):
            self._enqueue("heavy", resources={self.heavy_res: 1}, priority=50)
        light_ids = [
            self._enqueue("light", resources={self.light_res: 1}, priority=100)["job_id"]
            for _ in range(10)
        ]

        claimed_ids: list[str] = []
        for idx in range(10):
            claimed = self.service.claim(
                f"w-light-{idx}", worker_pool=self.pool, candidate_limit=32, run_maintenance=False
            )
            self.assertIsNotNone(claimed, f"lightweight job {idx} was starved behind 50 blocked heavy jobs")
            claimed_ids.append(str(claimed["job_id"]))

        self.assertEqual(claimed_ids, light_ids)
        self.assertIsNone(
            self.service.claim("w-extra", worker_pool=self.pool, candidate_limit=32, run_maintenance=False)
        )

    def test_per_key_locked_jobs_beyond_limit_32_do_not_starve_unlocked_jobs(self) -> None:
        lock_key = f"repo:busy-{self.suffix}"
        holder = self._enqueue("writer", locks=[{"key": lock_key, "mode": "write"}], priority=50)
        claimed_holder = self.service.claim("w-holder", worker_pool=self.pool)
        self.assertEqual(claimed_holder["job_id"], holder["job_id"])

        for _ in range(40):
            self._enqueue("writer", locks=[{"key": lock_key, "mode": "write"}], priority=50)
        free_job = self._enqueue(
            "reader-other", locks=[{"key": f"repo:free-{self.suffix}", "mode": "write"}], priority=100
        )

        claimed = self.service.claim("w-free", worker_pool=self.pool, candidate_limit=32)
        self.assertIsNotNone(claimed)
        self.assertEqual(claimed["job_id"], free_job["job_id"])

    def test_get_supervision_states_returns_minimal_rows_in_batch(self) -> None:
        j1 = self._enqueue("k1")
        j2 = self._enqueue("k2")
        c1 = self.service.claim("w1", worker_pool=self.pool)
        states = self.service.get_supervision_states([j1["job_id"], j2["job_id"], "missing"])
        self.assertEqual(set(states), {j1["job_id"], j2["job_id"]})
        self.assertEqual(states[j1["job_id"]]["status"], "running")
        self.assertEqual(states[j1["job_id"]]["fence"], int(c1["fence"]))
        self.assertEqual(states[j1["job_id"]]["lease_owner"], "w1")
        self.assertEqual(states[j2["job_id"]]["status"], "queued")

    def test_warm_inline_execution_completes_captures_log_and_skips_subprocess(self) -> None:
        queued = self._enqueue("tracker_dispatch")
        claimed = self.service.claim("inline-worker", worker_pool=self.pool)
        self.assertIsNotNone(claimed)

        def fake_handler(ctx: JobContext) -> JobResult:
            job_runner.logger.info("inline-marker-%s", ctx.job_id)
            ctx.check_cancelled()
            return JobResult(message="Dispatched inline", details={"ok": True})

        worker = prism_worker.PrismWorker("prism")
        worker.worker_id = "inline-worker"
        self.addCleanup(worker.close)
        job_runner.reset_in_process_init()
        with tempfile.TemporaryDirectory() as tmp:
            with (
                mock.patch.object(prism_worker, "job_state_root", return_value=Path(tmp)),
                mock.patch("app.services.job_runtime.job_state_root", return_value=Path(tmp)),
                mock.patch.object(prism_worker, "jobs", self.service),
                mock.patch.object(job_runner, "jobs", self.service),
                mock.patch.object(job_runner, "get_job_handler", return_value=fake_handler),
                mock.patch.object(job_runner, "load_builtin_job_handlers"),
                mock.patch.object(prism_worker.subprocess, "Popen") as popen,
            ):
                worker.launch(claimed)
                popen.assert_not_called()
                self.assertIn(claimed["job_id"], worker.running)
                self.assertTrue(worker.running[claimed["job_id"]].inline)

                deadline = time.monotonic() + 5.0
                while claimed["job_id"] in worker.running and time.monotonic() < deadline:
                    worker.supervise()
                    time.sleep(0.02)

            self.assertEqual(worker.running, {})
            final = self.service.get(queued["job_id"])
            self.assertEqual(final["status"], "completed")
            self.assertEqual(final["message"], "Dispatched inline")
            log_text = Path(final["log_path"]).read_text(encoding="utf-8")
            self.assertIn(f"inline-marker-{queued['job_id']}", log_text)

    def test_progress_jsonb_guard_handles_json_null_checkpoint_and_preserves_payload_updates(self) -> None:
        queued = self._enqueue("catalog_validation")
        claimed = self.service.claim("jsonb-worker", worker_pool=self.pool)
        job_id = queued["job_id"]
        fence = int(claimed["fence"])
        with database.connection() as conn:
            conn.execute("SET search_path TO workspace, public")
            conn.execute(
                "UPDATE ws_jobs SET payload = '{\"_checkpoint\": null, \"_partial_result\": null, \"keep\": 1}'::jsonb WHERE id = %s",
                (job_id,),
            )
            conn.commit()

        ok = self.service.progress(
            job_id,
            "jsonb-worker",
            fence,
            payload_updates={"extra": 2},
            checkpoint_updates={"index": 7},
            partial_result_updates={"validated": 7},
        )
        self.assertTrue(ok)
        updated = self.service.get(job_id)
        self.assertEqual(updated["payload"]["_checkpoint"], {"index": 7})
        self.assertEqual(updated["payload"]["_partial_result"], {"validated": 7})
        self.assertEqual(updated["payload"]["keep"], 1)
        self.assertEqual(updated["payload"]["extra"], 2)

    def test_catalog_validation_freezes_worklist_once_and_resumes_from_jsonb_patch(self) -> None:
        queued = self._enqueue("catalog_validation")
        claimed = self.service.claim("cat-worker", worker_pool=self.pool)
        ids = [f"cmp-{i:04d}" for i in range(60)]
        progress_calls: list[dict[str, Any]] = []
        orig_progress = self.service.progress

        def spy_progress(*args: Any, **kwargs: Any) -> bool:
            progress_calls.append(dict(kwargs))
            return orig_progress(*args, **kwargs)

        validated: list[str] = []

        def fake_validate(cid: str) -> dict[str, Any]:
            validated.append(cid)
            if cid == "cmp-0025":
                raise RuntimeError("simulated worker crash")
            return {"component": {"id": cid}}

        with tempfile.TemporaryDirectory() as tmp:
            with (
                mock.patch("app.services.job_runtime.job_state_root", return_value=Path(tmp)),
                mock.patch.object(self.service, "progress", side_effect=spy_progress),
                mock.patch.object(
                    catalog_worker_tasks, "_list_active_component_ids", return_value=ids
                ) as list_ids,
                mock.patch.object(
                    catalog_worker_tasks.catalog_service,
                    "validate_component_klc",
                    side_effect=fake_validate,
                ),
            ):
                ctx = JobContext(
                    claimed, worker_id="cat-worker", service=self.service, progress_interval_seconds=0.1
                )
                with self.assertRaisesRegex(RuntimeError, "simulated worker crash"):
                    catalog_worker_tasks.run_validation(ctx)
                ctx.flush_progress()

            list_ids.assert_called_once()
            # component_ids must be serialized only ONCE (in the first call's payload_updates).
            writes_with_ids = [
                call
                for call in progress_calls
                if "component_ids"
                in ((call.get("payload_updates") or {}).get("_checkpoint") or {})
                or "component_ids" in (call.get("checkpoint_updates") or {})
            ]
            self.assertEqual(len(writes_with_ids), 1)

            # Verify PostgreSQL row preserved the frozen component_ids AND updated index via jsonb_set.
            persisted = self.service.get(queued["job_id"])
            saved_cp = persisted["payload"]["_checkpoint"]
            self.assertEqual(saved_cp["component_ids"], ids)
            self.assertGreaterEqual(int(saved_cp["index"]), 10)
            self.assertLessEqual(int(saved_cp["index"]), 25)

            # Resume from the persisted DB row: must NOT re-list catalog and must finish remaining items.
            resumed_validated: list[str] = []
            with (
                mock.patch("app.services.job_runtime.job_state_root", return_value=Path(tmp)),
                mock.patch.object(
                    catalog_worker_tasks,
                    "_list_active_component_ids",
                    side_effect=AssertionError("resume must use frozen component_ids"),
                ),
                mock.patch.object(
                    catalog_worker_tasks.catalog_service,
                    "validate_component_klc",
                    side_effect=lambda cid: resumed_validated.append(cid) or {"component": {"id": cid}},
                ),
            ):
                resume_ctx = JobContext(
                    persisted, worker_id="cat-worker", service=self.service, progress_interval_seconds=0.1
                )
                result = catalog_worker_tasks.run_validation(resume_ctx)
                resume_ctx.flush_progress()

            self.assertEqual(result["validated"], 60)
            self.assertEqual(result["total"], 60)
            self.assertEqual(resumed_validated[0], ids[int(saved_cp["index"])])
            self.assertEqual(resumed_validated[-1], ids[-1])


@unittest.skipUnless(POSTGRES_URL, "PRISM_DATABASE_URL is required for supply tests")
class SupplyAsyncFreshnessAndOverviewReuseTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        from app.services.supply import clock
        from app.services.supply.store import SupplyStore

        cls.schema = f"supply_pr9_test_{uuid.uuid4().hex[:8]}"
        cls.store = type("Pr9SupplyStore", (SupplyStore,), {"schema": cls.schema})()
        cls.store.initialize()
        cls._clock_patch = mock.patch.object(clock, "now", return_value=NOW)
        cls._clock_patch.start()

    @classmethod
    def tearDownClass(cls) -> None:
        from app.services.supply import freshness

        freshness.wait_for_background_refreshes(timeout=10.0)
        cls._clock_patch.stop()
        with database.connection() as conn:
            conn.execute(f'DROP SCHEMA IF EXISTS "{cls.schema}" CASCADE')
            conn.commit()

    def setUp(self) -> None:
        from app.services.supply import freshness

        freshness.wait_for_background_refreshes(timeout=10.0)
        with self.store.connection() as conn:
            for table in (
                "supply_project_rollups",
                "supply_part_summaries",
                "supply_dirty",
                "supply_tracked_projects",
                "supply_bom_usage",
                "supply_bom_usage_projects",
                "supply_bom_comments",
                "supply_part_tiers",
                "supply_offers",
                "supply_listings",
                "supply_parts",
                "supply_connectors",
                "supply_manufacturer_aliases",
                "supply_manufacturers",
            ):
                conn.execute(f"DELETE FROM {table}")
            conn.execute(
                "INSERT INTO supply_manufacturers (id, name, name_key) VALUES ('m1', 'Acme', 'acme')"
            )
            conn.execute(
                "INSERT INTO supply_connectors (id, provider, display_name, enabled) VALUES ('c1', 'digikey', 'DigiKey', TRUE)"
            )
            conn.execute("DELETE FROM supply_dirty")
            conn.commit()

    def _add_part(self, conn: Any, mpn: str, *, stock: int = 5000, price: str = "0.50") -> str:
        from app.services.supply import parts

        part = parts.ensure_part(conn, "Acme", mpn, "seed@example.com")
        lid = f"lst-{uuid.uuid4().hex[:10]}"
        conn.execute(
            "INSERT INTO supply_listings (id, part_id, connector_id, sku, raw_mpn, raw_manufacturer, match_state, packaging) "
            "VALUES (%s, %s, 'c1', %s, %s, 'Acme', 'exact', 'cut_tape')",
            (lid, part.id, f"SKU-{mpn}", mpn),
        )
        conn.execute(
            "INSERT INTO supply_offers (listing_id, fetched_at, stock, currency, price_breaks, lifecycle) VALUES (%s, %s, %s, 'EUR', %s::jsonb, 'active')",
            (lid, NOW, stock, f'[[1, "{price}"], [100, "0.25"]]'),
        )
        conn.execute(
            "INSERT INTO supply_part_tiers (part_id, tier, rate) VALUES (%s, 1, 'daily') ON CONFLICT DO NOTHING",
            (part.id,),
        )
        return part.id

    def test_overview_reuses_fresh_rollup_and_serves_stale_after_catalog_wildcard_mark(self) -> None:
        from app.services.supply import bom_lookup, dashboard, freshness, project_supply, usage

        with self.store.connection() as conn:
            self._add_part(conn, "R-100", stock=5000)
            lines = usage.lines_from_components(
                [
                    {
                        "reference": "R1",
                        "fields": {"Manufacturer": "Acme", "Manufacturer Part Number": "R-100", "DNP": "No", "In BOM": "Yes"},
                    },
                    {
                        "reference": "R2",
                        "fields": {"Manufacturer": "Acme", "Manufacturer Part Number": "R-100", "DNP": "No", "In BOM": "Yes"},
                    },
                ]
            )
            usage.store_project(conn, "prj_swr", "SWR Board", "rev1", lines, NOW)
            conn.execute(
                "INSERT INTO supply_tracked_projects (project_id, variants, tracked_by, build_quantity) "
                "VALUES ('prj_swr', '{\"\"}', 'a@example.com', 10)"
            )
            conn.commit()

        # 1. Cold overview computes and caches rollup + overview in supply_project_rollups.
        with mock.patch.object(bom_lookup, "load", wraps=bom_lookup.load) as load_spy:
            with self.store.connection() as conn:
                first = project_supply.overview(conn, "prj_swr")
                conn.commit()
        self.assertEqual(load_spy.call_count, 1)
        self.assertEqual(first["rollup"]["can_build"], 2500)

        # 2. Second overview click hits fresh cache -> zero bom_lookup.load calls!
        with mock.patch.object(bom_lookup, "load", wraps=bom_lookup.load) as load_spy:
            with self.store.connection() as conn:
                second = project_supply.overview(conn, "prj_swr")
        self.assertEqual(load_spy.call_count, 0)
        self.assertEqual(second["rollup"], first["rollup"])
        self.assertEqual(second["parts"], first["parts"])

        # 3. Simulate a catalog write (broadcast '*' dirty mark on rollup) + stock change.
        with self.store.connection() as conn:
            conn.execute("UPDATE supply_offers SET stock = 400")
            conn.execute("INSERT INTO supply_dirty (kind, key) VALUES ('rollup', '*')")
            conn.commit()

        # 4. Dashboard & overview serve cached data immediately (SWR) without blocking on bom_lookup.load!
        caller_tid = threading.get_ident()
        load_threads: list[int] = []
        orig_load = bom_lookup.load

        def track_load(*args: Any, **kwargs: Any) -> Any:
            load_threads.append(threading.get_ident())
            return orig_load(*args, **kwargs)

        with mock.patch.object(bom_lookup, "load", side_effect=track_load):
            with self.store.connection() as conn:
                dash = dashboard.build(conn, NOW)
                ov = project_supply.overview(conn, "prj_swr")
            self.assertNotIn(caller_tid, load_threads, "request thread must not synchronously call bom_lookup.load")
            self.assertIn(ov["rollup"]["can_build"], (2500, 200))
            self.assertEqual(dash["projects"][0]["stats"]["boards"], 2500)

        # 5. Once background refresh completes, subsequent reads see the updated 200 boards fresh!
        self.assertTrue(freshness.wait_for_background_refreshes(timeout=10.0))
        with mock.patch.object(bom_lookup, "load", wraps=bom_lookup.load) as load_spy:
            with self.store.connection() as conn:
                refreshed = project_supply.overview(conn, "prj_swr")
        self.assertEqual(load_spy.call_count, 0)
        self.assertEqual(refreshed["rollup"]["can_build"], 200)

    def test_mass_invalidated_part_summaries_serve_stale_while_revalidating(self) -> None:
        from app.services.supply import freshness, parts_view

        with self.store.connection() as conn:
            for i in range(32):
                self._add_part(conn, f"MASS-{i:03d}", stock=1000)
            # Warm initial summaries synchronously.
            parts_view.tracked_states(conn, allow_stale=False)
            conn.commit()

        # Mass invalidation via '*' summary mark + stock update.
        with self.store.connection() as conn:
            conn.execute("UPDATE supply_offers SET stock = 123")
            freshness.mark(conn, "summary", ["*"])
            conn.commit()

        # Read with allow_stale=True must NOT recompute synchronously on the request thread.
        caller_tid = threading.get_ident()
        computed_threads: list[int] = []
        orig_computed = parts_view._computed

        def track_computed(*args: Any, **kwargs: Any) -> Any:
            computed_threads.append(threading.get_ident())
            return orig_computed(*args, **kwargs)

        with mock.patch.object(parts_view, "_computed", side_effect=track_computed):
            with self.store.connection() as conn:
                states = parts_view.tracked_states(conn, allow_stale=True)
            self.assertNotIn(caller_tid, computed_threads)
            self.assertEqual(len(states), 32)
            self.assertTrue(all(item["stock"] == 1000 for item in states))

        # Wait for background refresh -> subsequent read sees updated stock=123 with 0 sync recomputes!
        self.assertTrue(freshness.wait_for_background_refreshes(timeout=10.0))
        with mock.patch.object(parts_view, "_computed", wraps=parts_view._computed) as comp_spy:
            with self.store.connection() as conn:
                refreshed = parts_view.tracked_states(conn, allow_stale=True)
            self.assertEqual(comp_spy.call_count, 0)
            self.assertTrue(all(item["stock"] == 123 for item in refreshed))

    def test_freshness_mark_collapses_wildcard_and_skips_empty(self) -> None:
        from app.services.supply import freshness

        with self.store.connection() as conn:
            freshness.mark(conn, "summary", [])
            self.assertEqual(
                conn.execute("SELECT COUNT(*) AS n FROM supply_dirty").fetchone()["n"], 0
            )
            freshness.mark(conn, "summary", ["p1", "*", "p2"])
            keys = [
                row["key"]
                for row in conn.execute("SELECT key FROM supply_dirty WHERE kind = 'summary'").fetchall()
            ]
            self.assertEqual(keys, ["*"])

    def test_overview_captures_snapshot_before_reading_bom_rows(self) -> None:
        from app.services.supply import freshness, project_supply, usage

        with self.store.connection() as conn:
            self._add_part(conn, "SNAP-1", stock=1000)
            lines = usage.lines_from_components(
                [
                    {
                        "reference": "R1",
                        "fields": {"Manufacturer": "Acme", "Manufacturer Part Number": "SNAP-1", "DNP": "No", "In BOM": "Yes"},
                    }
                ]
            )
            usage.store_project(conn, "prj_snap", "Snap Board", "rev1", lines, NOW)
            conn.execute(
                "INSERT INTO supply_tracked_projects (project_id, variants, tracked_by, build_quantity) "
                "VALUES ('prj_snap', '{\"\"}', 'a@example.com', 10)"
            )
            conn.commit()

        order: list[str] = []
        orig_seen = freshness.seen
        orig_rows = usage.project_rows

        def spy_seen(c: Any) -> tuple[str, int]:
            order.append("seen")
            return orig_seen(c)

        def spy_rows(c: Any, pid: str, var: str) -> list[dict[str, Any]]:
            order.append("project_rows")
            return orig_rows(c, pid, var)

        with (
            mock.patch.object(freshness, "seen", side_effect=spy_seen),
            mock.patch.object(usage, "project_rows", side_effect=spy_rows),
        ):
            with self.store.connection() as conn:
                project_supply.overview(conn, "prj_snap", allow_stale=False)

        self.assertGreaterEqual(len(order), 2)
        self.assertEqual(order[0], "seen")
        self.assertEqual(order[1], "project_rows")

    def test_list_parts_small_page_preserves_swr_and_coalesces_search_keys(self) -> None:
        from app.services.supply import freshness, parts_view

        with self.store.connection() as conn:
            for i in range(32):
                self._add_part(conn, f"SEARCH-{i:03d}", stock=900)
            parts_view.tracked_states(conn, allow_stale=False)
            conn.commit()

        with self.store.connection() as conn:
            conn.execute("UPDATE supply_offers SET stock = 321")
            freshness.mark(conn, "summary", ["*"])
            conn.commit()

        caller_tid = threading.get_ident()
        computed_threads: list[int] = []
        scheduled_keys: list[str] = []
        orig_computed = parts_view._computed
        orig_schedule = freshness.schedule_background_refresh

        def track_computed(*args: Any, **kwargs: Any) -> Any:
            computed_threads.append(threading.get_ident())
            return orig_computed(*args, **kwargs)

        def track_schedule(c: Any, key: str, work: Any) -> bool:
            scheduled_keys.append(key)
            return orig_schedule(c, key, work)

        with (
            mock.patch.object(parts_view, "_computed", side_effect=track_computed),
            mock.patch.object(freshness, "schedule_background_refresh", side_effect=track_schedule),
        ):
            with self.store.connection() as conn:
                page_small = parts_view.list_parts(
                    conn, scope="watched", query="SEARCH", limit=20, allow_stale=True
                )
                page_large = parts_view.list_parts(
                    conn, scope="watched", query="SEARCH-0", limit=50, allow_stale=True
                )
            self.assertNotIn(caller_tid, computed_threads)
            self.assertEqual(len(page_small["items"]), 20)
            self.assertEqual(len(page_large["items"]), 32)
            # All background refreshes must coalesce onto the base scope key (never per-query or duplicate summaries:tracked).
            self.assertTrue(scheduled_keys)
            self.assertTrue(all(key == "summaries:scope:watched" for key in scheduled_keys), scheduled_keys)

        self.assertTrue(freshness.wait_for_background_refreshes(timeout=10.0))

    def test_background_refresh_dedup_unwedges_on_submit_failure(self) -> None:
        from app.services.supply import freshness

        class BrokenPool:
            def submit(self, *_args: Any) -> Any:
                raise RuntimeError("pool broken")

        with self.store.connection() as conn:
            with mock.patch.object(freshness, "_refresh_executor", BrokenPool()):
                scheduled = freshness.schedule_background_refresh(conn, "unwedge-test", lambda _c: None)
            self.assertFalse(scheduled)
            self.assertFalse(any(tok[2] == "unwedge-test" for tok in freshness._refresh_in_flight))

    def test_mass_invalidation_is_deferred_only_when_a_refresh_is_actually_scheduled(self) -> None:
        from app.services.supply import freshness, parts_view

        with self.store.connection() as conn:
            for i in range(32):
                self._add_part(conn, f"DEFER-{i:03d}", stock=1000)
            parts_view.tracked_states(conn, allow_stale=False)
            conn.commit()
        with self.store.connection() as conn:
            conn.execute("UPDATE supply_offers SET stock = 123")
            freshness.mark(conn, "summary", ["*"])
            conn.commit()

        where, params = parts_view._scope_where("watched", "", None)
        with self.store.connection() as conn:
            with mock.patch.object(freshness, "schedule_background_refresh", return_value=False):
                _, refused = parts_view._bring_up_to_date(
                    conn, where, params, allow_stale=True, base_scope=("watched", None)
                )
            with mock.patch.object(freshness, "schedule_background_refresh", return_value=True):
                _, accepted = parts_view._bring_up_to_date(
                    conn, where, params, allow_stale=True, base_scope=("watched", None)
                )
        self.assertFalse(refused)
        self.assertTrue(accepted)


class BackgroundTokenOwnershipTests(unittest.TestCase):
    """A normal exit released its token under the lock; a later submit's token must survive the cleanup."""

    class _Lock:
        """A lock that registers a fresh submit of the same token right after the first release."""

        def __init__(self, on_first_release: Any) -> None:
            self._inner = threading.RLock()
            self._on_first_release = on_first_release
            self._released = False

        def __enter__(self) -> "BackgroundTokenOwnershipTests._Lock":
            self._inner.acquire()
            return self

        def __exit__(self, *_exc: object) -> None:
            self._inner.release()
            if not self._released:
                self._released = True
                self._on_first_release()

    class _Stop(BaseException):
        pass

    def test_refresh_normal_exit_keeps_a_token_a_new_submit_registered(self) -> None:
        from contextlib import nullcontext

        from app.services.supply import freshness

        token = ("db", "schema", "own-refresh")
        sentinel = lambda _c: None  # noqa: E731
        lock = self._Lock(lambda: (freshness._refresh_in_flight.add(token), freshness._refresh_pending.__setitem__(token, sentinel)))
        try:
            with (
                mock.patch.object(freshness, "_refresh_lock", lock),
                mock.patch.object(freshness, "_open_refresh_connection", return_value=nullcontext(mock.Mock())),
            ):
                freshness._run_background_refresh(token, "schema", None, lambda _c: None)
            self.assertIn(token, freshness._refresh_in_flight)
            self.assertIs(freshness._refresh_pending.get(token), sentinel)
        finally:
            freshness._refresh_in_flight.discard(token)
            freshness._refresh_pending.pop(token, None)

    def test_refresh_exceptional_exit_releases_the_token(self) -> None:
        from contextlib import nullcontext

        from app.services.supply import freshness

        token = ("db", "schema", "crashing-refresh")
        freshness._refresh_in_flight.add(token)

        def work(_c: Any) -> None:
            raise self._Stop()

        try:
            with mock.patch.object(freshness, "_open_refresh_connection", return_value=nullcontext(mock.Mock())):
                with self.assertRaises(self._Stop):
                    freshness._run_background_refresh(token, "schema", None, work)
            self.assertNotIn(token, freshness._refresh_in_flight)
        finally:
            freshness._refresh_in_flight.discard(token)

    def test_inventory_sync_normal_exit_keeps_a_token_a_new_submit_registered(self) -> None:
        from app.services.supply.inventory import sync

        token = ("schema", "src-own")
        entry = (mock.Mock(), mock.Mock())
        lock = self._Lock(lambda: (sync._reconcile_in_flight.add(token), sync._reconcile_pending.__setitem__(token, entry)))
        try:
            with (
                mock.patch.object(sync, "_reconcile_lock", lock),
                mock.patch.object(sync, "sync"),
            ):
                sync._run_background_sync(token, "src-own", mock.Mock(), mock.Mock())
            self.assertIn(token, sync._reconcile_in_flight)
            self.assertIs(sync._reconcile_pending.get(token), entry)
        finally:
            sync._reconcile_in_flight.discard(token)
            sync._reconcile_pending.pop(token, None)

    def test_inventory_sync_exceptional_exit_releases_the_token(self) -> None:
        from app.services.supply.inventory import sync

        token = ("schema", "src-crash")
        sync._reconcile_in_flight.add(token)
        try:
            with mock.patch.object(sync, "sync", side_effect=self._Stop()):
                with self.assertRaises(self._Stop):
                    sync._run_background_sync(token, "src-crash", mock.Mock(), mock.Mock())
            self.assertNotIn(token, sync._reconcile_in_flight)
        finally:
            sync._reconcile_in_flight.discard(token)


@unittest.skipUnless(POSTGRES_URL, "PRISM_DATABASE_URL is required for inventory link tests")
class NonBlockingInventoryLinkTests(unittest.TestCase):
    def test_link_pulled_source_preserves_unmatched_writes_provisional_and_inherits_uom(self) -> None:
        from app.api import supply_inventory
        from app.core.security import AuthenticatedUser
        from app.services.component_catalog_service import catalog_service
        from app.services.supply.inventory import levels, sync
        from app.services.supply.store import supply_store

        catalog_service.initialize()
        supply_store.initialize()
        suffix = uuid.uuid4().hex[:8]
        source_id = f"src-{suffix}"
        comp_id = f"cmp-{suffix}"

        with supply_store.connection() as conn:
            conn.execute(
                "INSERT INTO components (id, slug, normalized_part_number, is_active, created_at, updated_at) "
                "VALUES (%s, %s, %s, 1, %s, %s)",
                (comp_id, f"slug-{suffix}", f"MPN-{suffix}", NOW.isoformat(), NOW.isoformat()),
            )
            conn.execute(
                "INSERT INTO inventory_sources (id, kind, display_name, base_url, credential_envelope, enabled, matched, unmatched, created_by) "
                "VALUES (%s, 'inventree', 'Lab InvenTree', 'https://inv.example.com', 'sealed-tok', TRUE, 2, 1, 'admin@example.com')",
                (source_id,),
            )
            # Pre-existing real stock row with uom='pcs' so we verify provisional row inherits 'pcs' without mixed_units.
            conn.execute(
                """
                INSERT INTO inventory_levels (
                    source, component_id, location_key, source_record_id, quantity, uom,
                    inventory_status, fetch_status, fetched_at, updated_at, source_id,
                    allocated, location_path, external, batch, source_updated_at
                )
                VALUES ('inventree', %s, %s, '100', 25.0, 'pcs', 'available', 'ok', %s, %s, %s, 0, 'Bin A', FALSE, '', '')
                """,
                (comp_id, f"{source_id}/100", NOW.isoformat(), NOW.isoformat(), source_id),
            )
            conn.execute(
                "INSERT INTO inventory_unmatched (source_id, remote_part, ipn, mpn, manufacturer, name, quantity, records, reason, seen_at) "
                "VALUES (%s, '42', 'IPN-42', 'MPN-42', 'Acme', 'Widget', 75.0, 2, 'no_component', %s)",
                (source_id, NOW),
            )
            conn.commit()

        def cleanup() -> None:
            with supply_store.connection() as conn:
                conn.execute("DELETE FROM inventory_levels WHERE source_id = %s", (source_id,))
                conn.execute("DELETE FROM inventory_sources WHERE id = %s", (source_id,))
                conn.execute("UPDATE components SET is_active = 0 WHERE id = %s", (comp_id,))
                conn.commit()

        self.addCleanup(cleanup)

        approver = AuthenticatedUser(email="qa@example.com", name="QA", role="admin")
        import asyncio

        with (
            mock.patch.object(sync, "sync", side_effect=AssertionError("must not block on full sync")) as sync_spy,
            mock.patch.object(sync, "schedule_background_sync", return_value=True) as bg_spy,
        ):
            result = asyncio.run(
                supply_inventory.link_unmatched_part(
                    source_id,
                    "42",
                    supply_inventory.LinkRequest(component_id=comp_id),
                    approver,
                )
            )

        sync_spy.assert_not_called()
        bg_spy.assert_called_once()
        self.assertEqual(result.status, "ok")
        self.assertEqual(result.error, "")
        # matched stays at last confirmed read count until background reconcile lands!
        self.assertEqual(result.matched, 2)
        self.assertEqual(result.unmatched, 0)
        self.assertEqual(result.records, 2)

        with supply_store.connection() as conn:
            provisional = conn.execute(
                "SELECT component_id, quantity, uom, fetch_status FROM inventory_levels WHERE source_id = %s AND location_key = %s",
                (source_id, f"{source_id}/linked:42"),
            ).fetchone()
            unmatched_rows = sync.unmatched(conn, source_id)
            counts = sync.unmatched_counts(conn, source_id)
            stock_view = levels.local_stock(conn, comp_id)

        self.assertEqual(
            (provisional["component_id"], float(provisional["quantity"]), provisional["uom"], provisional["fetch_status"]),
            (comp_id, 75.0, "pcs", "provisional"),
        )
        # Unmatched row preserved with linked_component_id until real reconcile lands.
        self.assertEqual(len(unmatched_rows), 1)
        self.assertEqual(unmatched_rows[0]["linked_component_id"], comp_id)
        self.assertEqual((counts["waiting"], counts["linked"]), (0, 1))
        # Uniform uom inherited: no mixed_units, available totals 25 + 75 = 100; the provisional row is pending, not stale.
        self.assertFalse(stock_view["mixed_units"])
        self.assertEqual(stock_view["uom"], "pcs")
        self.assertEqual(stock_view["available"], 100.0)
        provisional_item = next(r for r in stock_view["rows"] if r["key"].endswith("/linked:42"))
        self.assertTrue(provisional_item["provisional"])
        self.assertFalse(provisional_item["stale"])
        confirmed = [r for r in stock_view["rows"] if not r["key"].endswith("/linked:42")]
        self.assertTrue(confirmed)
        self.assertFalse(any(r["provisional"] or r["stale"] for r in confirmed))

    def test_link_disabled_or_push_source_writes_no_synthetic_stock(self) -> None:
        from app.api import supply_inventory
        from app.core.security import AuthenticatedUser
        from app.services.component_catalog_service import catalog_service
        from app.services.supply.inventory import sync
        from app.services.supply.store import supply_store

        catalog_service.initialize()
        supply_store.initialize()
        suffix = uuid.uuid4().hex[:8]
        comp_id = f"cmp-nr-{suffix}"
        push_src = f"src-push-{suffix}"
        disabled_src = f"src-dis-{suffix}"

        with supply_store.connection() as conn:
            conn.execute(
                "INSERT INTO components (id, slug, normalized_part_number, is_active, created_at, updated_at) "
                "VALUES (%s, %s, %s, 1, %s, %s)",
                (comp_id, f"slug-nr-{suffix}", f"MPN-NR-{suffix}", NOW.isoformat(), NOW.isoformat()),
            )
            conn.execute(
                "INSERT INTO inventory_sources (id, kind, display_name, base_url, credential_envelope, enabled, matched, unmatched, created_by) "
                "VALUES (%s, 'push', 'Push Source', '', '', TRUE, 5, 1, 'admin@example.com'), "
                "       (%s, 'inventree', 'Disabled InvenTree', 'https://inv.example.com', 'sealed-tok', FALSE, 4, 1, 'admin@example.com')",
                (push_src, disabled_src),
            )
            for sid in (push_src, disabled_src):
                conn.execute(
                    "INSERT INTO inventory_unmatched (source_id, remote_part, ipn, mpn, manufacturer, name, quantity, records, reason, seen_at) "
                    "VALUES (%s, '99', 'IPN-99', 'MPN-99', 'Acme', 'Widget', 50.0, 1, 'no_component', %s)",
                    (sid, NOW),
                )
            conn.commit()

        def cleanup() -> None:
            with supply_store.connection() as conn:
                conn.execute("DELETE FROM inventory_levels WHERE source_id = ANY(%s)", ([push_src, disabled_src],))
                conn.execute("DELETE FROM inventory_sources WHERE id = ANY(%s)", ([push_src, disabled_src],))
                conn.execute("UPDATE components SET is_active = 0 WHERE id = %s", (comp_id,))
                conn.commit()

        self.addCleanup(cleanup)
        approver = AuthenticatedUser(email="qa@example.com", name="QA", role="admin")
        import asyncio

        for sid, expected_matched in ((push_src, 5), (disabled_src, 4)):
            with mock.patch.object(sync, "schedule_background_sync") as bg_spy:
                res = asyncio.run(
                    supply_inventory.link_unmatched_part(
                        sid, "99", supply_inventory.LinkRequest(component_id=comp_id), approver
                    )
                )
            bg_spy.assert_not_called()
            self.assertEqual((res.status, res.matched, res.unmatched, res.records), ("ok", expected_matched, 0, 0))
            with supply_store.connection() as conn:
                levels_count = conn.execute(
                    "SELECT COUNT(*) AS n FROM inventory_levels WHERE source_id = %s", (sid,)
                ).fetchone()["n"]
                counts = sync.unmatched_counts(conn, sid)
            self.assertEqual(levels_count, 0)
            self.assertEqual((counts["waiting"], counts["linked"]), (0, 1))


if __name__ == "__main__":
    unittest.main()
