"""``import_repository``: the import dialog's flow as one MCP tool (ADR scripting-and-mcp §15).

The tool runs through ``/mcp``'s handler against a scripted ASGI app that answers
the routes the tool calls (analyze, import, access-help, the job status). What is
under test is the tool's own logic: how it picks the projects, which routes it
calls and in what order, what it never calls (an import with nothing new in it),
and the compact text it answers with. The routes and the job runner have their own
suites (``test_project_import_v3_jobs``); the viewer's refusal by the real
route is in ``test_mcp_server``.
"""

from __future__ import annotations

import asyncio
import json
import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api import mcp as mcp_api  # noqa: E402
from app.core import policy  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.core.security import AuthenticatedUser  # noqa: E402
from app.services.mcp import audit, governance, invoke, registry  # noqa: E402
from app.services.mcp import tools as _tools  # noqa: E402,F401 - registers the tools
from app.services.mcp import tools_import  # noqa: E402

URL = "https://git.example.test/team/board.git"
ANALYZE = ("POST", "/api/v1/projects/analyze")
IMPORT = ("POST", "/api/v1/projects/import")
HELP = ("POST", "/api/v1/projects/access-help")


def project(path: str, file: str, *, name: str | None = None) -> dict:
    return {
        "name": name or file.removesuffix(".kicad_pro"),
        "relative_path": path,
        "project_key": f"{path}::{file}",
        "project_file": file,
        "has_schematic": True,
        "has_pcb": True,
        "has_project_file": True,
    }


def analysis(projects: list[dict], *, imported: list[str] | None = None, kind: str = "type2") -> dict:
    return {
        "repo_name": "board",
        "repo_url": URL,
        "import_type": kind,
        "ref": "main",
        "default_branch": "main",
        "branches": ["main"],
        "already_imported": bool(imported),
        "imported_paths": imported or [],
        "projects": projects,
    }


def job(job_id: str, status: str = "completed", **fields) -> dict:
    return {"job_id": job_id, "status": status, **fields}


class ScriptedApp:
    """Answers each route from a script; a list of responses is served in order, the last one repeats."""

    def __init__(self, script: dict) -> None:
        self.script = {key: list(value) if isinstance(value, list) else [value] for key, value in script.items()}
        self.calls: list[tuple[str, str, dict | None, dict]] = []

    async def __call__(self, scope, receive, send) -> None:
        message = await receive()
        key = (scope["method"], scope["path"])
        body = json.loads(message["body"]) if message["body"] else None
        self.calls.append((*key, body, dict(scope["headers"])))
        queue = self.script.get(key)
        if queue is None:
            status, payload = 404, {"detail": f"no route {key}", "code": "not_found"}
        else:
            status, payload = queue.pop(0) if len(queue) > 1 else queue[0]
        await send({"type": "http.response.start", "status": status, "headers": []})
        await send({"type": "http.response.body", "body": json.dumps(payload).encode()})

    def posted(self, key: tuple[str, str]) -> list[dict | None]:
        return [body for method, path, body, _ in self.calls if (method, path) == key]


def started(job_id: str) -> tuple[int, dict]:
    return 202, {"job_id": job_id, "status": "started"}


def done_analysis(result: dict, job_id: str = "ja") -> tuple[int, dict]:
    return 200, job(job_id, result_metadata={"result": result})


def done_import(job_id: str, project_ids: list[str]) -> tuple[int, dict]:
    return 200, job(job_id, result_metadata={"project_ids": project_ids, "repo_id": "r1"})


def designer(scopes: list[str] | None = None, auth_type: str = policy.MCP_AUTH_TYPE) -> AuthenticatedUser:
    return AuthenticatedUser(
        email="agent@example.test",
        name="Agent",
        role="designer",
        auth_type=auth_type,
        client_id="https://client.example/meta.json" if auth_type == policy.MCP_AUTH_TYPE else "",
        scopes=scopes if scopes is not None else ["api:read", "design:write"],
    )


class ImportRepositoryTests(unittest.TestCase):
    def setUp(self) -> None:
        self.enterContext(mock.patch.object(governance, "current", return_value=governance.McpGovernance()))
        self.enterContext(
            mock.patch.object(governance, "project_for_arguments", new=mock.AsyncMock(return_value=None))
        )
        self.enterContext(mock.patch.object(settings, "PUBLIC_BASE_URL", "https://prism.test"))
        self.audit = self.enterContext(mock.patch.object(audit, "record_quietly"))
        self.enterContext(mock.patch.object(tools_import, "POLL_SECONDS", 0.0))

    def call(self, app: ScriptedApp, arguments: dict | None = None, user: AuthenticatedUser | None = None):
        class Request:
            pass

        Request.app = app
        payload = {
            "jsonrpc": "2.0",
            "id": 3,
            "method": "tools/call",
            "params": {"name": "import_repository", "arguments": {"url": URL} if arguments is None else arguments},
        }
        response = asyncio.run(mcp_api._handle(Request(), payload, "Bearer t", user or designer()))
        return response

    def text(self, app: ScriptedApp, arguments: dict | None = None, *, error: bool = False) -> str:
        response = self.call(app, arguments)
        self.assertEqual(response.status_code, 200)
        result = json.loads(response.body)["result"]
        self.assertEqual(result["isError"], error, result)
        self.assertEqual(len(result["content"]), 1)
        self.assertNotIn("structuredContent", result) if not error else None
        text = result["content"][0]["text"]
        self.assertTrue(text.startswith(invoke.DATA_PREFIX + "\n"), text)
        return text.removeprefix(invoke.DATA_PREFIX + "\n")

    # ------------------------------------------------------------ registration

    def test_it_is_a_compact_design_write_listed_to_designers_only(self) -> None:
        tool = registry.tool_named("import_repository")
        self.assertEqual(tool.action, "design")
        self.assertTrue(tool.compact and tool.write)
        self.assertEqual(tool.group, "write")
        self.assertNotIn("outputSchema", registry.tool_definition(tool))
        self.assertTrue(governance.callable_by(tool, designer()))
        viewer = AuthenticatedUser(
            email="v@example.test", name="V", role="viewer", auth_type=policy.MCP_AUTH_TYPE,
            client_id="c", scopes=["api:read", "design:write"],
        )
        self.assertFalse(governance.callable_by(tool, viewer))
        # An OAuth client lacking only the scope is still listed: consent can grant it.
        self.assertTrue(governance.callable_by(tool, designer(["api:read"])))
        # A token that cannot be asked for more is not.
        self.assertFalse(governance.callable_by(tool, designer(["api:read"], auth_type="pat")))

    def test_the_url_is_required_and_projects_cannot_be_empty(self) -> None:
        for arguments in ({}, {"url": URL, "projects": []}):
            with self.subTest(arguments=arguments):
                result = json.loads(self.call(ScriptedApp({}), arguments).body)["result"]
                self.assertTrue(result["isError"])
                self.assertIn("invalid-arguments", result["content"][0]["text"])

    # ---------------------------------------------------------------- success

    def test_a_repository_is_analyzed_then_imported(self) -> None:
        found = analysis([project(".", "board.kicad_pro")], kind="type1")
        app = ScriptedApp(
            {
                ANALYZE: started("ja"),
                ("GET", "/api/v1/jobs/ja"): [(200, job("ja", "running")), done_analysis(found)],
                IMPORT: started("ji"),
                ("GET", "/api/v1/jobs/ji"): done_import("ji", ["board-1"]),
            }
        )
        text = self.text(app, {"url": URL, "idempotencyKey": "k-1"})
        self.assertEqual(
            text,
            "\n".join(
                [
                    "status: imported",
                    "repo: board",
                    "ref: main",
                    "type: type1",
                    "analyze_job: ja",
                    "import_job: ji",
                    "projects 1",
                    "key|path|id|imported",
                    ".::board.kicad_pro|.|board-1|1",
                ]
            ),
        )
        self.assertEqual([call[:2] for call in app.calls if call[0] == "POST"], [ANALYZE, IMPORT])
        self.assertEqual(app.posted(ANALYZE), [{"url": URL, "ref": None}])
        self.assertEqual(
            app.posted(IMPORT),
            [{"url": URL, "import_type": "type1", "selected_paths": [".::board.kicad_pro"], "ref": "main"}],
        )

    def test_the_idempotency_key_belongs_to_the_import_only(self) -> None:
        found = analysis([project(".", "board.kicad_pro")], kind="type1")
        app = ScriptedApp(
            {
                ANALYZE: started("ja"),
                ("GET", "/api/v1/jobs/ja"): done_analysis(found),
                IMPORT: started("ji"),
                ("GET", "/api/v1/jobs/ji"): done_import("ji", ["board-1"]),
            }
        )
        self.text(app, {"url": URL, "idempotencyKey": "k-1"})
        headers = {(method, path): sent for method, path, _, sent in app.calls}
        self.assertEqual(headers[IMPORT].get(b"idempotency-key"), b"k-1")
        self.assertNotIn(b"idempotency-key", headers[ANALYZE])

    def test_several_projects_in_one_repository_are_imported_together(self) -> None:
        found = analysis(
            [
                project("power", "power.kicad_pro"),
                project("main", "main.kicad_pro"),
                project("main", "daughter.kicad_pro"),
            ]
        )
        app = ScriptedApp(
            {
                ANALYZE: started("ja"),
                ("GET", "/api/v1/jobs/ja"): done_analysis(found),
                IMPORT: started("ji"),
                ("GET", "/api/v1/jobs/ji"): done_import("ji", ["p1", "p2", "p3"]),
            }
        )
        text = self.text(app)
        self.assertEqual(
            text.splitlines()[6:],
            [
                "projects 3",
                "key|path|id|imported",
                "power::power.kicad_pro|power|p1|1",
                "main::main.kicad_pro|main|p2|1",
                "main::daughter.kicad_pro|main|p3|1",
            ],
        )
        self.assertEqual(
            app.posted(IMPORT)[0]["selected_paths"],
            ["power::power.kicad_pro", "main::main.kicad_pro", "main::daughter.kicad_pro"],
        )

    def test_projects_selects_by_key_or_directory_and_reports_the_rest_as_skipped(self) -> None:
        found = analysis(
            [
                project("power", "power.kicad_pro"),
                project("main", "main.kicad_pro"),
                project("main", "daughter.kicad_pro"),
                project("io", "io.kicad_pro"),
            ]
        )
        app = ScriptedApp(
            {
                ANALYZE: started("ja"),
                ("GET", "/api/v1/jobs/ja"): done_analysis(found),
                IMPORT: started("ji"),
                ("GET", "/api/v1/jobs/ji"): done_import("ji", ["p1", "p2", "p3"]),
            }
        )
        text = self.text(app, {"url": URL, "projects": ["power::power.kicad_pro", "main/"]})
        self.assertEqual(
            app.posted(IMPORT)[0]["selected_paths"],
            ["power::power.kicad_pro", "main::main.kicad_pro", "main::daughter.kicad_pro"],
        )
        self.assertIn("io::io.kicad_pro|io||0", text)
        self.assertIn("skipped 1\nkey|reason\nio::io.kicad_pro|not selected", text)

    def test_an_unknown_project_is_refused_before_any_import(self) -> None:
        found = analysis([project("power", "power.kicad_pro")])
        app = ScriptedApp({ANALYZE: started("ja"), ("GET", "/api/v1/jobs/ja"): done_analysis(found)})
        text = self.text(app, {"url": URL, "projects": ["nope"]}, error=True)
        self.assertEqual(text.count("\n"), 0)
        self.assertTrue(text.startswith("error: unknown-project Not a KiCad project in this repository: nope"))
        self.assertEqual(app.posted(IMPORT), [])

    def test_a_ref_is_sent_to_the_analysis(self) -> None:
        found = analysis([project("power", "power.kicad_pro")])
        app = ScriptedApp(
            {
                ANALYZE: started("ja"),
                ("GET", "/api/v1/jobs/ja"): done_analysis(found),
                IMPORT: started("ji"),
                ("GET", "/api/v1/jobs/ji"): done_import("ji", ["p1"]),
            }
        )
        self.text(app, {"url": URL, "ref": "release"})
        self.assertEqual(app.posted(ANALYZE), [{"url": URL, "ref": "release"}])

    # ------------------------------------------------------------ idempotency

    def test_importing_an_imported_repository_again_starts_no_import(self) -> None:
        found = analysis(
            [project("power", "power.kicad_pro"), project("main", "main.kicad_pro")],
            imported=["power::power.kicad_pro", "main::main.kicad_pro"],
        )
        app = ScriptedApp({ANALYZE: started("ja"), ("GET", "/api/v1/jobs/ja"): done_analysis(found)})
        text = self.text(app)
        self.assertEqual(
            text,
            "\n".join(
                [
                    "status: already-imported",
                    "repo: board",
                    "ref: main",
                    "type: type2",
                    "analyze_job: ja",
                    "projects 2",
                    "key|path|imported",
                    "power::power.kicad_pro|power|1",
                    "main::main.kicad_pro|main|1",
                    "skipped 2",
                    "key|reason",
                    "power::power.kicad_pro|already imported",
                    "main::main.kicad_pro|already imported",
                ]
            ),
        )
        self.assertEqual(app.posted(IMPORT), [])

    def test_only_the_projects_that_are_not_imported_yet_are_sent(self) -> None:
        found = analysis(
            [project("power", "power.kicad_pro"), project("main", "main.kicad_pro")],
            imported=["power::power.kicad_pro"],
        )
        app = ScriptedApp(
            {
                ANALYZE: started("ja"),
                ("GET", "/api/v1/jobs/ja"): done_analysis(found),
                IMPORT: started("ji"),
                ("GET", "/api/v1/jobs/ji"): done_import("ji", ["p2"]),
            }
        )
        text = self.text(app)
        self.assertEqual(app.posted(IMPORT)[0]["selected_paths"], ["main::main.kicad_pro"])
        self.assertIn("power::power.kicad_pro|power||1", text)
        self.assertIn("main::main.kicad_pro|main|p2|1", text)
        self.assertIn("power::power.kicad_pro|already imported", text)

    def test_a_project_registered_before_anchors_matches_its_bare_directory(self) -> None:
        found = analysis([project("power", "power.kicad_pro")], imported=["power"])
        app = ScriptedApp({ANALYZE: started("ja"), ("GET", "/api/v1/jobs/ja"): done_analysis(found)})
        self.assertTrue(self.text(app).startswith("status: already-imported"))
        self.assertEqual(app.posted(IMPORT), [])

    def test_a_directory_with_two_projects_is_not_imported_by_a_legacy_row(self) -> None:
        # The import plan's rule: a bare directory stands for the project only when it holds one.
        found = analysis(
            [project("main", "main.kicad_pro"), project("main", "daughter.kicad_pro")], imported=["main"]
        )
        app = ScriptedApp(
            {
                ANALYZE: started("ja"),
                ("GET", "/api/v1/jobs/ja"): done_analysis(found),
                IMPORT: started("ji"),
                ("GET", "/api/v1/jobs/ji"): done_import("ji", ["p1", "p2"]),
            }
        )
        self.text(app)
        self.assertEqual(len(app.posted(IMPORT)[0]["selected_paths"]), 2)

    # --------------------------------------------------------------- failures

    def test_a_clone_access_failure_is_one_line_with_the_access_help(self) -> None:
        failed = job(
            "ja",
            "failed",
            error_code="git_access",
            error_message="Prism's SSH key was refused.\nThe repository could not be found, or Prism has no access to it.",
        )
        app = ScriptedApp(
            {
                ANALYZE: started("ja"),
                ("GET", "/api/v1/jobs/ja"): (200, failed),
                HELP: (
                    200,
                    {
                        "forge": "Gitea",
                        "deploy_key_url": "https://git.example.test/team/board/settings/keys",
                        "account_key_url": None,
                        "instructions": "multi\nline",
                        "public_key": "ssh-ed25519 AAAAexample prism",
                        "fingerprint": "SHA256:example",
                        "key_exists": True,
                        "host": "git.example.test",
                        "host_trusted": False,
                    },
                ),
            }
        )
        text = self.text(app, error=True)
        self.assertEqual(text.count("\n"), 0, text)
        self.assertTrue(text.startswith("error: git_access Prism's SSH key was refused. The repository"), text)
        self.assertIn("(job ja)", text)
        self.assertIn("access help: forge Gitea; register Prism's read-only key at https://git.example.test/team/board/settings/keys", text)
        self.assertIn("key ssh-ed25519 AAAAexample prism", text)
        self.assertIn("host git.example.test is not trusted yet", text)
        self.assertIn("PRISM_GIT_CREDENTIALS", text)
        self.assertEqual(app.posted(HELP), [{"url": URL, "ref": None}])
        self.assertEqual(app.posted(IMPORT), [])

    def test_an_access_failure_without_help_is_still_the_failure(self) -> None:
        failed = job("ja", "failed", error_code="git_access", error_message="Prism has no access")
        app = ScriptedApp(
            {
                ANALYZE: started("ja"),
                ("GET", "/api/v1/jobs/ja"): (200, failed),
                HELP: (400, {"detail": "bad url", "code": "bad_request"}),
            }
        )
        self.assertEqual(self.text(app, error=True), "error: git_access Prism has no access (job ja)")

    def test_an_import_clone_failure_names_the_import_job(self) -> None:
        found = analysis([project("power", "power.kicad_pro")])
        failed = job("ji", "failed", error_code="git_access", error_message="Prism has no access")
        app = ScriptedApp(
            {
                ANALYZE: started("ja"),
                ("GET", "/api/v1/jobs/ja"): done_analysis(found),
                IMPORT: started("ji"),
                ("GET", "/api/v1/jobs/ji"): (200, failed),
                HELP: (200, {"forge": "git.example.test", "key_exists": False, "host_trusted": True}),
            }
        )
        text = self.text(app, error=True)
        self.assertTrue(text.startswith("error: git_access Prism has no access (job ji) access help: forge git.example.test"))

    def test_another_job_failure_is_an_error_line(self) -> None:
        found = analysis([project("power", "power.kicad_pro")])
        failed = job("ji", "failed", error_message="Existing checkout belongs to a different remote")
        app = ScriptedApp(
            {
                ANALYZE: started("ja"),
                ("GET", "/api/v1/jobs/ja"): done_analysis(found),
                IMPORT: started("ji"),
                ("GET", "/api/v1/jobs/ji"): (200, failed),
            }
        )
        self.assertEqual(
            self.text(app, error=True),
            "error: import-failed Existing checkout belongs to a different remote (job ji)",
        )

    def test_a_refused_url_is_the_route_s_error_line(self) -> None:
        app = ScriptedApp({ANALYZE: (400, {"detail": "Only https and ssh URLs are accepted", "code": "bad_request"})})
        self.assertEqual(
            self.text(app, {"url": "file:///tmp/x"}, error=True),
            "error: bad_request Only https and ssh URLs are accepted",
        )

    def test_a_repository_without_kicad_files_is_an_error_line(self) -> None:
        app = ScriptedApp({ANALYZE: started("ja"), ("GET", "/api/v1/jobs/ja"): done_analysis(analysis([]))})
        self.assertEqual(
            self.text(app, error=True), "error: no-projects No KiCad projects found in board at main (job ja)"
        )

    # ---------------------------------------------------------- slow clones

    def test_a_slow_analysis_returns_its_job_id(self) -> None:
        app = ScriptedApp({ANALYZE: started("ja"), ("GET", "/api/v1/jobs/ja"): (200, job("ja", "running"))})
        with mock.patch.object(tools_import, "WAIT_SECONDS", 0.0):
            text = self.text(app)
        self.assertEqual(
            text,
            "status: analyzing\nanalyze_job: ja\n"
            "more: get_job(ja) until completed, then call import_repository again",
        )

    def test_a_slow_import_returns_its_job_id_and_marks_nothing_imported(self) -> None:
        found = analysis([project("power", "power.kicad_pro")])
        app = ScriptedApp(
            {
                ANALYZE: started("ja"),
                ("GET", "/api/v1/jobs/ja"): done_analysis(found),
                IMPORT: started("ji"),
                ("GET", "/api/v1/jobs/ji"): (200, job("ji", "running")),
            }
        )
        with mock.patch.object(tools_import, "WAIT_SECONDS", 0.05), mock.patch.object(
            tools_import, "POLL_SECONDS", 0.01
        ):
            text = self.text(app)
        self.assertTrue(text.startswith("status: importing\n"))
        self.assertIn("import_job: ji", text)
        self.assertIn("power::power.kicad_pro|power|0", text)
        self.assertIn("more: get_job(ji) until completed; calling import_repository again is safe", text)

    # ------------------------------------------------------------------ text

    def test_a_long_project_list_is_cut_and_says_how_to_get_the_rest(self) -> None:
        many = [project(f"b{i:03d}", f"b{i:03d}.kicad_pro") for i in range(tools_import.MAX_ROWS + 7)]
        app = ScriptedApp(
            {
                ANALYZE: started("ja"),
                ("GET", "/api/v1/jobs/ja"): done_analysis(analysis(many)),
                IMPORT: started("ji"),
                ("GET", "/api/v1/jobs/ji"): done_import("ji", [f"p{i}" for i in range(len(many))]),
            }
        )
        text = self.text(app)
        self.assertIn(f"projects {tools_import.MAX_ROWS}/{len(many)}", text)
        self.assertEqual(len(app.posted(IMPORT)[0]["selected_paths"]), len(many))
        self.assertTrue(text.endswith("more: pass projects=[keys] to work on a part of the repository"))

    def test_a_cell_with_a_pipe_is_quoted(self) -> None:
        self.assertEqual(tools_import._cell("a|b"), '"a|b"')
        self.assertEqual(tools_import._cell("plain"), "plain")

    # ---------------------------------------------------------------- consent

    def test_an_mcp_client_without_design_write_gets_the_consent_challenge(self) -> None:
        app = ScriptedApp({})
        response = self.call(app, user=designer(["api:read"]))
        self.assertEqual(response.status_code, 403)
        self.assertIn('scope="design:write"', response.headers["www-authenticate"])
        self.assertEqual(self.audit.call_args.kwargs["code"], "insufficient-scope")
        self.assertEqual(app.calls, [])


if __name__ == "__main__":
    unittest.main()
