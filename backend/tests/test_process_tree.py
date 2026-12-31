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
from app.services.process_tree import group_popen_kwargs
tool = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(60)"], **group_popen_kwargs())
print(tool.pid, flush=True)
if sys.argv[1] == "wait":
    tool.wait()
"""


def _alive(pid: int) -> bool:
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    return True


@unittest.skipIf(os.name == "nt", "sessions are POSIX")
class LeftoverProcessTests(unittest.TestCase):
    def _job(self, mode: str = "wait") -> tuple[prism_worker.RunningJob, int]:
        process = subprocess.Popen(
            [sys.executable, "-c", _JOB, mode], cwd=_BACKEND, stdout=subprocess.PIPE, start_new_session=True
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
