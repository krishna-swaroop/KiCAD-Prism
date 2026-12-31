"""What a job process leaves running is stopped when the job ends, however it ended."""

from __future__ import annotations

import os
import signal
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

from app import prism_worker
from app.services import process_tree

_BACKEND = Path(__file__).resolve().parents[1]

#: A job that starts a tool the way the KiCad runner does, prints its pid, and waits for it.
_JOB = """
import subprocess, sys
from app.services.process_tree import group_popen_kwargs, keep_tools_in_session
keep_tools_in_session()
tool = subprocess.Popen([sys.executable, "-c", sys.argv[2]], stdout=subprocess.PIPE, **group_popen_kwargs())
tool.stdout.readline()
print(tool.pid, flush=True)
if sys.argv[1] == "wait":
    tool.wait()
"""


_TOOL = "import time; print(flush=True); time.sleep(60)"

#: Holds a lock file and removes it when asked to stop, as git does.
_LOCKING_TOOL = """
import os, signal, sys, time
lock = {lock!r}
open(lock, "w").close()
def stop(*_):
    os.unlink(lock)
    sys.exit(1)
signal.signal(signal.SIGTERM, stop)
print(flush=True)
time.sleep(60)
"""

_STUBBORN_TOOL = "import signal; signal.signal(signal.SIGTERM, signal.SIG_IGN); " + _TOOL

#: Its main thread has ended and shows as a zombie; another thread runs on, as while KiCad exits.
_THREADED_TOOL = """
import ctypes, threading, time
threading.Thread(target=time.sleep, args=(60,)).start()
print(flush=True)
ctypes.CDLL(None).pthread_exit(None)
"""


def _alive(pid: int) -> bool:
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    return not process_tree._has_ended(pid)


@unittest.skipIf(os.name == "nt", "sessions are POSIX")
class LeftoverProcessTests(unittest.TestCase):
    def _job(self, mode: str = "wait", tool_code: str = _TOOL) -> tuple[prism_worker.RunningJob, int]:
        process = subprocess.Popen(
            [sys.executable, "-c", _JOB, mode, tool_code], cwd=_BACKEND, stdout=subprocess.PIPE, start_new_session=True
        )
        assert process.stdout is not None
        self.addCleanup(process.stdout.close)
        tool = int(process.stdout.readline())

        def clean() -> None:
            for pid in (tool, process.pid):
                try:
                    os.kill(pid, signal.SIGKILL)
                except ProcessLookupError:
                    pass
            process.wait()

        self.addCleanup(clean)
        running = prism_worker.RunningJob(
            job_id="job", fence=1, attempt=1, process=process, log_handle=mock.Mock(),
            last_heartbeat=time.monotonic(), session=process.pid,
        )
        return running, tool

    def _supervise_until_finished(self, running: prism_worker.RunningJob, status: str) -> None:
        worker = prism_worker.PrismWorker()
        worker.running[running.job_id] = running
        state = {running.job_id: {
            "job_id": running.job_id, "status": status, "fence": 1, "lease_owner": worker.worker_id,
        }}
        with (
            mock.patch.object(prism_worker.jobs, "get_supervision_states", return_value=state),
            mock.patch.object(prism_worker.jobs, "finalize_cancel"),
            mock.patch.object(prism_worker.jobs, "fail"),
            mock.patch.object(prism_worker, "settle_job_end"),
        ):
            deadline = time.monotonic() + 20
            while worker.running and time.monotonic() < deadline:
                worker.supervise()
                time.sleep(0.02)
        self.assertEqual(worker.running, {})

    def test_cancelling_a_job_stops_its_tools(self) -> None:
        running, tool = self._job()
        self.assertTrue(_alive(tool))
        self._supervise_until_finished(running, "cancel_requested")
        self.assertEqual(running.termination_reason, "cancel_requested")
        self.assertFalse(_alive(tool))

    def test_a_killed_job_leaves_no_tools(self) -> None:
        running, tool = self._job()
        assert running.process is not None
        running.process.kill()  # as the out-of-memory killer does
        self._supervise_until_finished(running, "running")
        self.assertFalse(_alive(tool))

    def test_a_job_that_ends_by_itself_leaves_no_tools(self) -> None:
        running, tool = self._job("exit")
        self._supervise_until_finished(running, "completed")
        self.assertFalse(_alive(tool))

    def test_a_leftover_tool_can_remove_its_lock_file(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            lock = Path(temporary) / "shallow.lock"
            running, tool = self._job(tool_code=_LOCKING_TOOL.format(lock=str(lock)))
            self.assertTrue(lock.exists())
            self._supervise_until_finished(running, "cancel_requested")
            self.assertFalse(_alive(tool))
            self.assertFalse(lock.exists())

    def test_a_tool_that_ignores_the_request_is_killed(self) -> None:
        running, tool = self._job(tool_code=_STUBBORN_TOOL)
        self._supervise_until_finished(running, "cancel_requested")
        self.assertFalse(_alive(tool))

    @unittest.skipUnless(sys.platform.startswith("linux"), "reads /proc")
    def test_a_tool_whose_main_thread_ended_still_counts_as_running(self) -> None:
        running, tool = self._job(tool_code=_THREADED_TOOL)
        assert running.session is not None
        deadline = time.monotonic() + 5
        while (state := Path(f"/proc/{tool}/stat").read_text().rpartition(")")[2].split()[0]) != "Z":
            self.assertLess(time.monotonic(), deadline)
            time.sleep(0.01)
        self.assertEqual(state, "Z")
        self.assertIn(tool, process_tree._session_members(running.session))
        self._supervise_until_finished(running, "cancel_requested")
        self.assertFalse(_alive(tool))

    def test_a_tool_that_could_not_be_stopped_is_reported(self) -> None:
        running, _tool = self._job("exit")
        assert running.process is not None and running.session is not None
        running.process.wait()
        with mock.patch.object(process_tree.os, "kill"):
            result = process_tree.kill_session(running.session, grace_seconds=0.05, timeout_seconds=0.05)
        self.assertEqual(result, (0, 1))
        self.assertEqual(process_tree.kill_session(running.session), (1, 0))

    def test_only_a_job_process_keeps_tools_in_its_session(self) -> None:
        self.assertEqual(process_tree.group_popen_kwargs(), {"start_new_session": True})

    def test_a_tool_can_still_be_killed_as_its_own_group(self) -> None:
        running, tool = self._job()
        self.assertEqual(os.getpgid(tool), tool)
        self.assertEqual(os.getsid(tool), running.session)

    def test_its_own_session_and_init_are_refused(self) -> None:
        for session in (0, 1, os.getsid(0)):
            with self.assertRaises(ValueError):
                process_tree.kill_session(session)

    def test_the_worker_records_the_session_of_the_job_it_starts(self) -> None:
        worker = prism_worker.PrismWorker()
        process = mock.Mock(pid=4242)
        with (
            tempfile.TemporaryDirectory() as temporary,
            mock.patch.object(prism_worker, "job_state_root", return_value=Path(temporary)),
            mock.patch.object(prism_worker.subprocess, "Popen", return_value=process) as popen,
            mock.patch.object(prism_worker.jobs, "set_log_path", return_value=True),
        ):
            worker.launch({"job_id": "job-x", "fence": 1, "attempt": 1, "kind": "design_bundle"})
            worker.running["job-x"].log_handle.close()
        self.assertTrue(popen.call_args.kwargs["start_new_session"])
        self.assertEqual(worker.running["job-x"].session, 4242)


if __name__ == "__main__":
    unittest.main()
