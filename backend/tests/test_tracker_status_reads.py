"""Reading one thread's sync status and history, and a project's tracker health."""

from __future__ import annotations

import json
import unittest
from unittest import mock

from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

from app.api import tracker_sync as api
from app.core.security import AuthenticatedUser, require_viewer
from app.services.trackers import health
from app.services.trackers.op_store import OpStore
from app.services.trackers.store import TrackerStore
from support.postgres import requires_scratch_postgres, tracker_schema
from tracker_fault_harness import (
    COMMENT_ID, CONNECTOR, CONTAINER, PROJECT_ID, PT_ID, THREAD_ID, seed_comment_row, seed_destination,
)


@requires_scratch_postgres("tracker status reads")
class TrackerStatusReadTests(unittest.TestCase):
    def setUp(self) -> None:
        self.scratch = tracker_schema(self, "trk_reads")
        self.conn = self.scratch.conn
        seed_destination(TrackerStore(self.conn), self.conn)
        seed_comment_row(self.conn)
        self.conn.commit()

        self.enterContext(mock.patch.object(api.comments_store, "_connect", self.scratch.connection))
        self.project = self.enterContext(mock.patch.object(api, "get_project_for_role_or_404"))
        real = health.aggregate_project_health
        self.enterContext(mock.patch.object(api, "aggregate_project_health", lambda conn, project_id: real(
            conn, project_id, comments_schema=self.scratch.name, workspace_schema=self.scratch.name,
        )))
        app = FastAPI()
        app.include_router(api.router)
        app.dependency_overrides[require_viewer] = lambda: AuthenticatedUser(
            email="v@example.com", name="V", role="viewer"
        )
        self.client = TestClient(app)

    def get(self, path: str, project_id: str = PROJECT_ID):
        return self.client.get(f"/api/projects/{project_id}/{path}")

    def link_thread(self) -> None:
        TrackerStore(self.conn).insert_thread(
            thread_id=THREAD_ID, comment_id=COMMENT_ID, project_tracker_id=PT_ID, destination_generation=2,
            connector_id=CONNECTOR, remote_container_id=CONTAINER, external_id="1", link_state="linked",
        )
        ops = OpStore(self.conn)
        for op_id, op in (("op_a", "create_issue"), ("op_b", "set_state")):
            ops.insert(op_id=op_id, tracked_thread_id=THREAD_ID, op=op, destination_generation=2)
        self.conn.execute(
            "UPDATE sync_ops SET state = 'failed', last_error = %s::jsonb WHERE id = 'op_b'",
            (json.dumps({"class": "transient", "message": "try later", "raw": "provider body"}),),
        )
        self.conn.commit()

    def test_a_comment_without_a_thread(self) -> None:
        status = self.get(f"comments/{COMMENT_ID}/tracker").json()
        self.assertEqual((status["trackedThreadId"], status["historyCount"]), (None, 0))
        self.assertEqual(self.get(f"comments/{COMMENT_ID}/tracker/history").json(), {
            "commentId": COMMENT_ID, "trackedThreadId": None, "operations": [],
        })

    def test_a_linked_thread(self) -> None:
        self.link_thread()
        status = self.get(f"comments/{COMMENT_ID}/tracker").json()
        self.assertEqual((status["trackedThreadId"], status["historyCount"]), (THREAD_ID, 2))
        self.assertTrue(status["tracker"])
        response = self.get(f"comments/{COMMENT_ID}/tracker/history")
        self.assertEqual(
            [(op["opId"], op["op"], op["state"]) for op in response.json()["operations"]],
            [("op_a", "create_issue", "pending"), ("op_b", "set_state", "failed")],
        )
        self.assertNotIn("provider body", response.text)

    def test_project_health_counts_its_own_threads(self) -> None:
        self.link_thread()
        seed_comment_row(self.conn, comment_id="c_other", project_id="prj_other")
        TrackerStore(self.conn).insert_thread(
            thread_id="thr_other", comment_id="c_other", project_tracker_id=PT_ID, destination_generation=2,
            connector_id=CONNECTOR, remote_container_id=CONTAINER, external_id="2", link_state="linked",
        )
        OpStore(self.conn).insert(
            op_id="op_other", tracked_thread_id="thr_other", op="create_issue", destination_generation=2,
        )
        self.conn.commit()
        body = self.get("tracker/health").json()
        self.assertEqual(
            (body["connectorId"], body["linkedThreads"], body["pendingOps"], body["failedOps"]), (CONNECTOR, 1, 1, 1)
        )

    def test_missing_comment_other_project_and_no_tracker(self) -> None:
        for path, project in (
            ("comments/nope/tracker", PROJECT_ID),
            ("comments/nope/tracker/history", PROJECT_ID),
            (f"comments/{COMMENT_ID}/tracker", "prj_other"),
            (f"comments/{COMMENT_ID}/tracker/history", "prj_other"),
            ("tracker/health", "prj_other"),
        ):
            with self.subTest(path=path, project=project):
                self.assertEqual(self.get(path, project).status_code, 404)

    def test_a_project_the_caller_cannot_see(self) -> None:
        self.project.side_effect = HTTPException(status_code=404, detail="Project not found")
        for path in ("tracker/health", f"comments/{COMMENT_ID}/tracker", f"comments/{COMMENT_ID}/tracker/history"):
            with self.subTest(path=path):
                self.assertEqual(self.get(path).status_code, 404)
                self.project.assert_called_with(PROJECT_ID, "viewer")


if __name__ == "__main__":
    unittest.main()
