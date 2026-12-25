"""Regression tests for workflow audit actor identity and atomic project settings updates."""

from __future__ import annotations

import asyncio
import unittest
import uuid
from types import SimpleNamespace
from unittest.mock import patch

from app.api import projects
from app.core.security import AuthenticatedUser
from app.services import path_config_service, project_service
from app.services.workspace_schema_migrations import WORKSPACE_LEDGER
from app.services.workspace_service import WorkspaceService
from support.postgres import requires_scratch_postgres, scratch_schema, seed_project, seed_repository

DESIGNER = AuthenticatedUser(email="designer@example.com", name="Designer", role="designer")


class WorkflowAuditActorTests(unittest.TestCase):
    def test_trigger_workflow_uses_session_user_and_ignores_request_author(self) -> None:
        request = projects.WorkflowRequest(type="design", author="spoofed@evil.test", force=True)
        with (
            patch.object(projects, "get_project_for_role_or_404", return_value=SimpleNamespace(id="prj_1")),
            patch.object(projects.project_service, "start_workflow_job", return_value="job-123") as start,
        ):
            result = asyncio.run(projects.trigger_workflow("prj_1", request, DESIGNER))

        self.assertEqual(result, {"job_id": "job-123"})
        start.assert_called_once_with("prj_1", "design", "designer@example.com", force=True)

    def test_trigger_workflow_default_author_still_records_authenticated_user(self) -> None:
        request = projects.WorkflowRequest(type="render")
        self.assertEqual(request.author, "anonymous")
        row = {"id": "prj_1", "name": "Board", "project_file_rel": "board.kicad_pro"}
        with (
            patch.object(projects, "get_project_for_role_or_404", return_value=SimpleNamespace(id="prj_1")),
            patch.object(project_service.workspace, "get_project_by_id", return_value=row),
            patch.object(project_service, "KICAD_WORKFLOW") as workflow_kind,
        ):
            workflow_kind.enqueue.return_value = {"job_id": "job-456"}
            result = asyncio.run(projects.trigger_workflow("prj_1", request, DESIGNER))

        self.assertEqual(result, {"job_id": "job-456"})
        payload = workflow_kind.enqueue.call_args.args[0]
        self.assertEqual(payload["author"], "designer@example.com")
        self.assertEqual(workflow_kind.enqueue.call_args.kwargs["requested_by"], "designer@example.com")


class ProjectSettingsAtomicMergeTests(unittest.TestCase):
    def _project(self) -> SimpleNamespace:
        return SimpleNamespace(id="prj_1", name="Board", path="/tmp/board", project_file=None)

    def test_update_project_name_merges_only_project_name_without_clobbering_config(self) -> None:
        db_row: dict = {"path_settings": {"pcb": "old.kicad_pcb"}, "display_name": "Old"}

        def atomic_merge(project_id: str, patch_dict: dict, **extra_columns):
            self.assertEqual(project_id, "prj_1")
            db_row["path_settings"] = {**db_row["path_settings"], **patch_dict}
            db_row.update(extra_columns)
            return dict(db_row["path_settings"])

        project = self._project()
        with (
            patch.object(projects, "get_project_for_role_or_404", return_value=project),
            patch("app.services.workspace_service.workspace.merge_project_path_settings", side_effect=atomic_merge) as merge,
            patch.object(projects.path_config_service, "validate_config", return_value={"valid": True, "errors": [], "warnings": []}),
            patch.object(
                projects.project_service,
                "resolved_paths_for",
                return_value=path_config_service.ResolvedPaths(project_root="/tmp/board"),
            ),
            patch.object(projects.file_service, "invalidate_file_listing_cache"),
        ):
            # PUT /config writes new paths without project_name (as path-config-dialog.tsx does).
            projects.update_project_config(
                "prj_1",
                path_config_service.PathConfig(pcb="new.kicad_pcb", designOutputs="out"),
                DESIGNER,
            )
            # PUT /name runs concurrently / right after and must only touch project_name + display_name.
            asyncio.run(
                projects.update_project_name(
                    "prj_1",
                    projects.ProjectNameRequest(display_name="Board V2"),
                    DESIGNER,
                )
            )

        self.assertEqual(merge.call_count, 2)
        name_call = merge.call_args_list[1]
        self.assertEqual(name_call.args[1], {"project_name": "Board V2"})
        self.assertEqual(name_call.kwargs, {"display_name": "Board V2"})
        self.assertEqual(
            db_row["path_settings"],
            {"pcb": "new.kicad_pcb", "designOutputs": "out", "project_name": "Board V2"},
        )
        self.assertEqual(db_row["display_name"], "Board V2")

    def test_update_project_config_after_name_preserves_project_name(self) -> None:
        db_row: dict = {"path_settings": None, "display_name": "Old"}

        def atomic_merge(project_id: str, patch_dict: dict, **extra_columns):
            db_row["path_settings"] = {**(db_row["path_settings"] or {}), **patch_dict}
            db_row.update(extra_columns)
            return dict(db_row["path_settings"])

        project = self._project()
        with (
            patch.object(projects, "get_project_for_role_or_404", return_value=project),
            patch("app.services.workspace_service.workspace.merge_project_path_settings", side_effect=atomic_merge),
            patch.object(projects.path_config_service, "validate_config", return_value={"valid": True, "errors": [], "warnings": []}),
            patch.object(
                projects.project_service,
                "resolved_paths_for",
                return_value=path_config_service.ResolvedPaths(project_root="/tmp/board"),
            ),
            patch.object(projects.file_service, "invalidate_file_listing_cache"),
        ):
            asyncio.run(
                projects.update_project_name(
                    "prj_1",
                    projects.ProjectNameRequest(display_name="Board V2"),
                    DESIGNER,
                )
            )
            projects.update_project_config(
                "prj_1",
                path_config_service.PathConfig(pcb="new.kicad_pcb", designOutputs="out"),
                DESIGNER,
            )

        self.assertEqual(
            db_row["path_settings"],
            {"project_name": "Board V2", "pcb": "new.kicad_pcb", "designOutputs": "out"},
        )
        self.assertEqual(db_row["display_name"], "Board V2")

    def test_workspace_merge_sql_uses_atomic_jsonb_concat(self) -> None:
        executed: list[tuple[str, list]] = []

        class _Cursor:
            def fetchone(self):
                return {"path_settings": {"pcb": "new.kicad_pcb", "project_name": "Board V2"}}

        class _Conn:
            def __enter__(self):
                return self

            def __exit__(self, *args):
                return False

            def execute(self, sql, params):
                executed.append((sql, list(params)))
                return _Cursor()

            def commit(self):
                pass

        service = WorkspaceService()
        with patch.object(service, "_connect", return_value=_Conn()):
            merged = service.merge_project_path_settings(
                "prj_1",
                {"project_name": "Board V2"},
                display_name="Board V2",
            )

        self.assertEqual(merged, {"pcb": "new.kicad_pcb", "project_name": "Board V2"})
        self.assertEqual(len(executed), 1)
        sql, params = executed[0]
        self.assertIn(
            "(CASE WHEN jsonb_typeof(path_settings) = 'object' "
            "THEN path_settings ELSE '{}'::jsonb END) || %s::jsonb",
            sql,
        )
        self.assertIn("display_name=%s", sql)
        self.assertIn("RETURNING path_settings", sql)
        self.assertEqual(params[0].obj, {"project_name": "Board V2"})
        self.assertEqual(params[1:], ["Board V2", "prj_1"])


@requires_scratch_postgres("PostgreSQL path_settings merge tests")
class ProjectSettingsPostgresMergeTests(unittest.TestCase):
    def test_postgres_jsonb_merge_preserves_concurrent_keys_and_handles_json_null(self) -> None:
        schema = scratch_schema(self, f"path_settings_merge_{uuid.uuid4().hex[:8]}", ledgers=(WORKSPACE_LEDGER,))
        service = WorkspaceService()
        with patch.object(service, "_connect", schema.connection):
            with schema.connection() as conn:
                seed_repository(conn, "r1")
                seed_project(conn, "p1", "r1", name="Board", relative_path=".")
                seed_project(conn, "p2", "r1", name="Board Null", relative_path="sub")
                conn.execute("UPDATE ws_projects SET path_settings = 'null'::jsonb WHERE id = 'p2'")
                conn.commit()

            # SQL NULL path_settings merges cleanly across config + name updates.
            service.merge_project_path_settings("p1", {"pcb": "new.kicad_pcb", "designOutputs": "out"})
            merged = service.merge_project_path_settings("p1", {"project_name": "Board V2"}, display_name="Board V2")
            self.assertEqual(
                merged,
                {"pcb": "new.kicad_pcb", "designOutputs": "out", "project_name": "Board V2"},
            )

            # JSON 'null'::jsonb path_settings is coerced to '{}' instead of becoming [null, {...}].
            merged_null = service.merge_project_path_settings(
                "p2", {"project_name": "Board Null V2"}, display_name="Board Null V2"
            )
            self.assertEqual(merged_null, {"project_name": "Board Null V2"})

            with schema.connection() as conn:
                row_p1 = conn.execute(
                    "SELECT display_name, path_settings FROM ws_projects WHERE id = 'p1'"
                ).fetchone()
                row_p2 = conn.execute(
                    "SELECT display_name, path_settings FROM ws_projects WHERE id = 'p2'"
                ).fetchone()
            self.assertEqual(row_p1["display_name"], "Board V2")
            self.assertEqual(
                row_p1["path_settings"],
                {"pcb": "new.kicad_pcb", "designOutputs": "out", "project_name": "Board V2"},
            )
            self.assertEqual(row_p2["display_name"], "Board Null V2")
            self.assertEqual(row_p2["path_settings"], {"project_name": "Board Null V2"})


if __name__ == "__main__":
    unittest.main()
