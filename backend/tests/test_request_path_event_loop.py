"""The request path's thread budget, read limiters, ``git status`` reuse and power-tree reuse."""

from __future__ import annotations

import asyncio
import os
import subprocess
import tempfile
import threading
import time
import unittest
from pathlib import Path
from unittest import mock

import anyio.to_thread

from app.api import _blocking
from app.core import thread_limits
from app.services.design_bundle import revision_key as rk
from app.sim_studio import service as sim_service
from app.sim_studio.board_facts import from_semantic_index
from app.sim_studio.service import SimStudioService


class ThreadBudgetTests(unittest.TestCase):
    def test_the_budget_is_the_stock_cap_or_twenty_beyond_the_pool(self) -> None:
        self.assertEqual(thread_limits.request_thread_budget(10), 32)
        self.assertEqual(thread_limits.request_thread_budget(12), 32)
        self.assertEqual(thread_limits.request_thread_budget(40), 60)
        self.assertEqual(thread_limits.request_thread_budget(1), thread_limits.MIN_REQUEST_THREADS)

    def test_configuring_sizes_anyio_and_the_loop_executor(self) -> None:
        async def run() -> tuple[int, int, int]:
            budget = thread_limits.configure_request_threads()
            limiter = anyio.to_thread.current_default_thread_limiter().total_tokens
            workers = await asyncio.to_thread(lambda: threading.current_thread().name)
            self.assertTrue(workers.startswith("prism-request"))
            executor = asyncio.get_running_loop()._default_executor  # noqa: SLF001
            return budget, int(limiter), executor._max_workers  # noqa: SLF001

        with mock.patch.object(thread_limits.settings, "PRISM_DATABASE_POOL_MAX_SIZE", 50):
            budget, limiter, executor_workers = asyncio.run(run())
        self.assertEqual((budget, limiter, executor_workers), (70, 70, 70))

    def test_anyio_is_never_lowered_below_its_stock_limit(self) -> None:
        async def run() -> int:
            thread_limits.configure_request_threads()
            return int(anyio.to_thread.current_default_thread_limiter().total_tokens)

        with mock.patch.object(thread_limits.settings, "PRISM_DATABASE_POOL_MAX_SIZE", 10):
            self.assertEqual(asyncio.run(run()), 40)

    def test_the_executor_is_never_smaller_than_the_host_default(self) -> None:
        with mock.patch.object(thread_limits, "_asyncio_default_workers", return_value=48):
            async def run() -> int:
                thread_limits.configure_request_threads()
                return asyncio.get_running_loop()._default_executor._max_workers  # noqa: SLF001

            with mock.patch.object(thread_limits.settings, "PRISM_DATABASE_POOL_MAX_SIZE", 4):
                self.assertEqual(asyncio.run(run()), 48)


class ReadLimiterTests(unittest.TestCase):
    def test_small_reads_do_not_queue_behind_saturated_large_reads(self) -> None:
        release = threading.Event()
        started = threading.Semaphore(0)

        def slow() -> str:
            started.release()
            release.wait(10)
            return "large"

        async def run() -> tuple[str, float]:
            large = [asyncio.create_task(_blocking.run_large_read(slow)) for _ in range(_blocking.MAX_CONCURRENT_LARGE_READS + 2)]
            for _ in range(_blocking.MAX_CONCURRENT_LARGE_READS):
                await asyncio.to_thread(started.acquire)
            began = time.monotonic()
            small = await asyncio.wait_for(_blocking.run_small_read(lambda: "small"), timeout=5)
            waited = time.monotonic() - began
            release.set()
            await asyncio.gather(*large)
            return small, waited

        anyio.run(lambda: run())  # noqa: SLF001 - anyio.run keeps AnyIO's limiter in the running loop
        # A single shared limiter would have timed out above; the call returning is the assertion.

    def test_small_read_slots_follow_the_thread_budget(self) -> None:
        self.addCleanup(setattr, _blocking._SMALL_READS, "total_tokens", _blocking._SMALL_READS.total_tokens)  # noqa: SLF001
        self.assertEqual(_blocking.fit_to_thread_budget(32), 16)
        self.assertEqual(_blocking.fit_to_thread_budget(6), _blocking.DEFAULT_CONCURRENT_SMALL_READS)


def _git(repo: Path, *args: str) -> None:
    subprocess.run(["git", "-C", str(repo), "-c", "user.email=a@example.test", "-c", "user.name=t", *args],
                   check=True, capture_output=True)


class WorktreeStatusReuseTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.repo = Path(self.tmp.name)
        _git(self.repo, "init", "-q")
        first = self.repo / "a.kicad_sch"
        first.write_text("one", encoding="utf-8")
        # An older file than the index, so Git does not treat the entry as racily clean and rewrite the index on every status.
        os.utime(first, (time.time() - 60, time.time() - 60))
        _git(self.repo, "add", "-A")
        _git(self.repo, "commit", "-q", "-m", "first")
        rk.forget_worktree_changes()
        self.addCleanup(rk.forget_worktree_changes)
        self.reads = mock.patch.object(rk, "_read_worktree_changes", wraps=rk._read_worktree_changes)  # noqa: SLF001
        self.read_count = self.reads.start()
        self.addCleanup(self.reads.stop)
        # Settle the index's refreshed stat data so a stamp taken around one status holds for the next.
        rk.worktree_changes(self.repo)
        rk.forget_worktree_changes()
        self.read_count.reset_mock()

    def test_a_repeat_within_the_ttl_reuses_the_status(self) -> None:
        rk.worktree_changes(self.repo)
        rk.worktree_changes(self.repo)
        rk.worktree_changes(self.repo)
        self.assertEqual(self.read_count.call_count, 1)

    def test_a_repeat_after_the_ttl_runs_status_again(self) -> None:
        rk.worktree_changes(self.repo)
        with mock.patch.object(rk, "WORKTREE_STATUS_TTL_SECONDS", 0.0):
            rk.worktree_changes(self.repo)
        self.assertEqual(self.read_count.call_count, 2)

    def test_a_commit_or_stage_drops_the_remembered_status(self) -> None:
        self.assertEqual(rk.worktree_changes(self.repo), [])
        (self.repo / "b.kicad_pcb").write_text("two", encoding="utf-8")
        _git(self.repo, "add", "-A")
        self.assertEqual(rk.worktree_changes(self.repo), [b"b.kicad_pcb"])
        _git(self.repo, "commit", "-q", "-m", "second")
        self.assertEqual(rk.worktree_changes(self.repo), [])
        self.assertEqual(self.read_count.call_count, 3)

    def test_forgetting_a_repository_runs_status_again(self) -> None:
        rk.worktree_changes(self.repo)
        (self.repo / "c.kicad_sch").write_text("three", encoding="utf-8")
        self.assertEqual(rk.worktree_changes(self.repo), [])  # an editor save: late by at most the TTL
        rk.forget_worktree_changes(self.repo)
        self.assertEqual(rk.worktree_changes(self.repo), [b"c.kicad_sch"])

    def test_a_branch_ref_that_moves_without_the_index_or_head_changing_drops_the_status(self) -> None:
        rk.worktree_changes(self.repo)
        _git(self.repo, "commit", "-q", "--allow-empty", "-m", "empty")  # moves refs/heads/<branch> only
        rk.worktree_changes(self.repo)
        self.assertEqual(self.read_count.call_count, 2)

    def test_a_packed_ref_update_drops_the_status(self) -> None:
        rk.worktree_changes(self.repo)
        _git(self.repo, "pack-refs", "--all")
        rk.worktree_changes(self.repo)
        self.assertEqual(self.read_count.call_count, 2)

    def test_forgetting_under_a_project_folder_drops_only_its_repository(self) -> None:
        other = Path(self.tmp.name) / "other"
        other.mkdir()
        _git(other, "init", "-q")
        folder = self.repo / "project"
        folder.mkdir()
        rk.worktree_changes(self.repo)
        rk.worktree_changes(other)
        rk.forget_worktree_changes_under(folder)
        self.assertNotIn(str(self.repo), rk._worktree_changes)  # noqa: SLF001
        self.assertIn(str(other), rk._worktree_changes)  # noqa: SLF001

    def test_the_remembered_repositories_are_bounded(self) -> None:
        with mock.patch.object(rk, "_WORKTREE_CACHE_MAX_REPOSITORIES", 2), mock.patch.object(rk, "_read_worktree_changes", return_value=[]):
            for index in range(5):
                rk.worktree_changes(Path(self.tmp.name) / f"missing-{index}")
        self.assertLessEqual(len(rk._worktree_changes), 2)  # noqa: SLF001


class PowerTreeReuseTests(unittest.TestCase):
    @staticmethod
    def _facts():
        return from_semantic_index({
            "components": [{"reference": "U1", "pcbRefs": [{}]}],
            "nets": [{"name": "+3V3"}, {"name": "GND"}],
            "terminals": [{"reference": "U1", "pin": "1", "netName": "+3V3", "pcbPadUuid": "U1-1"}],
        })

    def test_one_facts_object_infers_once(self) -> None:
        facts = self._facts()
        service = SimStudioService(facts=lambda _project, _commit: facts)
        with mock.patch.object(sim_service.power_tree, "infer", wraps=sim_service.power_tree.infer) as infer:
            first = service.power_tree(object(), None)
            second = service.power_tree(object(), None)
        self.assertEqual(infer.call_count, 1)
        self.assertIs(first, second)

    def test_new_facts_are_inferred_afresh_and_the_cache_is_bounded(self) -> None:
        loaded = [self._facts() for _ in range(sim_service._POWER_TREE_CACHE_SIZE + 3)]  # noqa: SLF001
        current = iter(loaded)
        service = SimStudioService(facts=lambda _project, _commit: next(current))
        for _ in loaded:
            service.power_tree(object(), None)
        self.assertLessEqual(len(sim_service._POWER_TREES), sim_service._POWER_TREE_CACHE_SIZE)  # noqa: SLF001


if __name__ == "__main__":
    unittest.main()
