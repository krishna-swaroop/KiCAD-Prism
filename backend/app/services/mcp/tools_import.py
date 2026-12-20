"""The ``import_repository`` write tool: the import dialog's flow, for an agent.

The dialog analyzes a repository (a blobless clone that lists its KiCad
projects), lets a person tick the ones to register, then imports them. Both
steps are Prism jobs behind ``POST /api/v1/projects/analyze`` and
``POST /api/v1/projects/import``. This tool runs the same two routes as the
caller, waits for each job inside the call (like ``validate_catalog_component``
waits for its job), and answers with the detected projects.

A job that outlives the wait is not lost: the result names its id, ``get_job``
follows it, and calling the tool again is safe. The import route refuses a
selection that holds nothing new, so the tool never sends one; a repository whose
projects are all registered answers ``already-imported`` without starting a job.

It needs the same role and scope as the dialog (``design``: designer or admin,
``design:write``). Governance cannot scope it to a project, because it names none
yet; the projects it registers are new ones.
"""

from __future__ import annotations

import asyncio
import json
import time
from typing import Any
from urllib.parse import quote

from app.services.mcp import invoke
from app.services.mcp.registry import RouteRequest, Tool, presenter, register, write_annotations
from app.services.mcp.schema import object_schema as _object

#: How long one call waits for its jobs, analyze and import together. The rest
#: of a slow clone continues as a job and is followed with ``get_job``.
WAIT_SECONDS = 90.0
POLL_SECONDS = 1.0
#: Rows per table in the text; the import itself always covers the whole selection.
MAX_ROWS = 50

_TERMINAL = {"completed", "failed", "cancelled"}
_GIT_ACCESS = "git_access"


def _decode(raw: bytes) -> dict[str, Any]:
    try:
        value = json.loads(raw.decode("utf-8")) if raw else {}
    except (UnicodeDecodeError, json.JSONDecodeError):
        return {}
    return value if isinstance(value, dict) else {}


def _one_line(value: Any, limit: int = 300) -> str:
    text = " ".join(str(value or "").split())
    return text if len(text) <= limit else text[: limit - 1] + "…"


async def _post(app: Any, path: str, authorization: str, body: dict[str, Any]) -> tuple[int, bytes]:
    return await invoke.call_route(app, "post", path, authorization=authorization, body=body)


async def _wait_for_job(
    app: Any, job_id: str, authorization: str, deadline: float
) -> tuple[dict[str, Any] | None, dict[str, Any] | None]:
    """``(job, None)`` once it ends, ``(None, None)`` at the deadline, ``(None, error)`` on a refusal."""

    path = f"/api/v1/jobs/{quote(job_id, safe='')}"
    while True:
        status, raw = await invoke.call_route(app, "get", path, authorization=authorization)
        if not 200 <= status < 300:
            return None, invoke.route_error(status, raw)
        job = _decode(raw)
        if str(job.get("status") or "") in _TERMINAL:
            return job, None
        if time.monotonic() >= deadline:
            return None, None
        await asyncio.sleep(POLL_SECONDS)


async def _access_hint(app: Any, url: str, ref: str | None, authorization: str) -> str:
    """Where to register Prism's key for a repository it cannot read, on one line."""

    body = {"url": url, "ref": ref}
    try:
        status, raw = await _post(app, "/api/v1/projects/access-help", authorization, body)
    except invoke.ScopeChallenge:
        raise
    except Exception:  # noqa: BLE001 - the hint is a courtesy; the failure already names the cause
        return ""
    help_ = _decode(raw)
    if not 200 <= status < 300 or not help_:
        return ""
    parts = [f"forge {help_.get('forge')}"]
    link = help_.get("deploy_key_url") or help_.get("account_key_url")
    if link:
        parts.append(f"register Prism's read-only key at {link}")
    if help_.get("key_exists") and help_.get("public_key"):
        parts.append(f"key {_one_line(help_['public_key'], 200)}")
    if help_.get("host_trusted") is False:
        parts.append(f"host {help_.get('host')} is not trusted yet (Settings → Git & SSH)")
    parts.append("or, for HTTPS, an admin sets PRISM_GIT_CREDENTIALS for this host")
    return "access help: " + "; ".join(parts)


async def _job_failure(
    app: Any, job: dict[str, Any], url: str, ref: str | None, authorization: str, *, code: str, step: str
) -> dict[str, Any]:
    message = _one_line(job.get("error_message") or f"{step} {job.get('status')}")
    detail = f"{message} (job {job.get('job_id')})"
    if job.get("error_code") == _GIT_ACCESS:
        code = _GIT_ACCESS
        hint = await _access_hint(app, url, ref, authorization)
        if hint:
            detail = f"{detail} {hint}"
    return invoke.error_result(code, detail)


def _is_imported(project: dict[str, Any], imported: set[str], per_directory: dict[str, int]) -> bool:
    """The import plan's rule: a registered key, or a bare directory that holds one project."""

    path = str(project.get("relative_path") or ".")
    return str(project.get("project_key") or path) in imported or (
        path in imported and per_directory.get(path, 0) == 1
    )


def _select(
    requested: list[str] | None, projects: list[dict[str, Any]]
) -> tuple[list[str], list[str]]:
    """``(keys, unknown)`` for the requested keys or directories; none requested means every project."""

    keys = [str(project["project_key"]) for project in projects]
    if not requested:
        return keys, []
    by_directory: dict[str, list[str]] = {}
    for project in projects:
        by_directory.setdefault(str(project["relative_path"]), []).append(str(project["project_key"]))
    chosen: list[str] = []
    unknown: list[str] = []
    for item in requested:
        wanted = item if item in keys else item.rstrip("/") or item
        if wanted in keys:
            chosen.append(wanted)
        elif wanted in by_directory:
            chosen.extend(by_directory[wanted])
        else:
            unknown.append(item)
    return list(dict.fromkeys(chosen)), unknown


def _project_row(
    project: dict[str, Any], *, imported: bool, project_id: str | None = None
) -> dict[str, Any]:
    row: dict[str, Any] = {
        "key": str(project["project_key"]),
        "path": str(project["relative_path"]),
        "imported": imported,
    }
    if project_id:
        row["id"] = project_id
    return row


def _outcome(
    analysis: dict[str, Any],
    *,
    status: str,
    analyze_job: str,
    import_job: str | None,
    rows: list[dict[str, Any]],
    skipped: list[dict[str, str]],
) -> dict[str, Any]:
    outcome: dict[str, Any] = {
        "repo": analysis.get("repo_name"),
        "ref": analysis.get("ref"),
        "type": analysis.get("import_type"),
        "status": status,
        "analyze_job": analyze_job,
        "projects": rows,
        "skipped": skipped,
    }
    if import_job:
        outcome["import_job"] = import_job
    return {"import": outcome}


async def _import_repository(
    app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest
) -> dict[str, Any]:
    url = str(arguments["url"])
    ref = arguments.get("ref")
    deadline = time.monotonic() + WAIT_SECONDS

    status, raw = await _post(app, "/api/v1/projects/analyze", authorization, {"url": url, "ref": ref})
    if not 200 <= status < 300:
        return invoke.route_error(status, raw)
    analyze_job = str(_decode(raw).get("job_id") or "")
    if not analyze_job:
        return invoke.error_result("invalid-response", "Prism answered without an analysis job id")

    job, failed = await _wait_for_job(app, analyze_job, authorization, deadline)
    if failed is not None:
        return failed
    if job is None:
        return invoke.success_result(
            {"import": {"status": "analyzing", "analyze_job": analyze_job, "projects": [], "skipped": []}}
        )
    if job.get("status") != "completed":
        return await _job_failure(
            app, job, url, ref, authorization, code="analyze-failed", step="analysis"
        )
    analysis = (job.get("result_metadata") or {}).get("result")
    if not isinstance(analysis, dict):
        return invoke.error_result("invalid-response", "The analysis finished without a result")
    projects = [item for item in analysis.get("projects") or [] if isinstance(item, dict)]
    if not projects:
        return invoke.error_result(
            "no-projects",
            f"No KiCad projects found in {analysis.get('repo_name')} at {analysis.get('ref')} (job {analyze_job})",
        )

    imported = {str(path) for path in analysis.get("imported_paths") or []}
    per_directory: dict[str, int] = {}
    for project in projects:
        directory = str(project["relative_path"])
        per_directory[directory] = per_directory.get(directory, 0) + 1
    registered = {
        str(project["project_key"]): _is_imported(project, imported, per_directory)
        for project in projects
    }

    selected, unknown = _select(arguments.get("projects"), projects)
    if unknown:
        return invoke.error_result(
            "unknown-project",
            "Not a KiCad project in this repository: "
            + ", ".join(_one_line(item, 80) for item in unknown[:5])
            + f" (analysis job {analyze_job} lists the keys)",
        )
    to_import = [
        str(project["project_key"])
        for project in projects
        if str(project["project_key"]) in selected and not registered[str(project["project_key"])]
    ]

    def skipped_projects() -> list[dict[str, str]]:
        return [
            {
                "key": str(project["project_key"]),
                "reason": "already imported" if str(project["project_key"]) in selected else "not selected",
            }
            for project in projects
            if str(project["project_key"]) not in to_import
        ]

    if not to_import:
        rows = [_project_row(project, imported=registered[str(project["project_key"])]) for project in projects]
        return invoke.success_result(
            _outcome(
                analysis,
                status="already-imported",
                analyze_job=analyze_job,
                import_job=None,
                rows=rows,
                skipped=skipped_projects(),
            )
        )

    body = {
        "url": url,
        "import_type": analysis.get("import_type"),
        "selected_paths": to_import,
        "ref": analysis.get("ref"),
    }
    # The caller's idempotencyKey belongs to this write; the analysis above is a
    # read in effect (Prism joins an active job for the same repository).
    status, raw = await request(app, "post", "/api/v1/projects/import", "", authorization, body)
    if not 200 <= status < 300:
        return invoke.route_error(status, raw)
    import_job = str(_decode(raw).get("job_id") or "")
    if not import_job:
        return invoke.error_result("invalid-response", "Prism answered without an import job id")

    job, failed = await _wait_for_job(app, import_job, authorization, deadline)
    if failed is not None:
        return failed
    if job is not None and job.get("status") != "completed":
        return await _job_failure(
            app, job, url, analysis.get("ref"), authorization, code="import-failed", step="import"
        )

    done = job is not None
    ids = [str(value) for value in ((job or {}).get("result_metadata") or {}).get("project_ids") or []]
    new_ids = dict(zip(to_import, ids)) if len(ids) == len(to_import) else {}
    rows = [
        _project_row(
            project,
            imported=registered[str(project["project_key"])]
            or (done and str(project["project_key"]) in to_import),
            project_id=new_ids.get(str(project["project_key"])),
        )
        for project in projects
    ]
    return invoke.success_result(
        _outcome(
            analysis,
            status="imported" if done else "importing",
            analyze_job=analyze_job,
            import_job=import_job,
            rows=rows,
            skipped=skipped_projects(),
        )
    )


def _cell(value: Any) -> str:
    text = str(value)
    return json.dumps(text, ensure_ascii=False) if "|" in text or "\n" in text else text


def _table(title: str, header: str, rows: list[list[Any]]) -> list[str]:
    shown = rows[:MAX_ROWS]
    count = f"{len(shown)}/{len(rows)}" if len(shown) < len(rows) else str(len(rows))
    return [
        f"{title} {count}",
        header,
        *("|".join(_cell(cell) for cell in row) for row in shown),
    ]


def render(outcome: dict[str, Any]) -> str:
    """The compact text of one ``import_repository`` outcome (token-diet conventions)."""

    lines = [f"status: {outcome['status']}"]
    for key in ("repo", "ref", "type"):
        if outcome.get(key):
            lines.append(f"{key}: {_cell(outcome[key])}")
    lines.append(f"analyze_job: {outcome['analyze_job']}")
    if outcome.get("import_job"):
        lines.append(f"import_job: {outcome['import_job']}")
    projects = outcome.get("projects") or []
    if projects:
        with_ids = any(row.get("id") for row in projects)
        header = "key|path|id|imported" if with_ids else "key|path|imported"
        lines += _table(
            "projects",
            header,
            [
                [row["key"], row["path"], *([row.get("id", "")] if with_ids else []), int(row["imported"])]
                for row in projects
            ],
        )
    skipped = outcome.get("skipped") or []
    if skipped:
        lines += _table("skipped", "key|reason", [[row["key"], row["reason"]] for row in skipped])
    if outcome["status"] == "analyzing":
        lines.append(f"more: get_job({outcome['analyze_job']}) until completed, then call import_repository again")
    elif outcome["status"] == "importing":
        lines.append(f"more: get_job({outcome['import_job']}) until completed; calling import_repository again is safe")
    elif len(projects) > MAX_ROWS or len(skipped) > MAX_ROWS:
        lines.append("more: pass projects=[keys] to work on a part of the repository")
    return "\n".join(lines)


register(
    Tool(
        name="import_repository",
        title="Import a repository",
        description=(
            "Register the KiCad projects of a Git repository in Prism, as the import dialog does: "
            "Prism analyzes the repository, then imports the projects you choose (default: every "
            "one not yet imported). It waits for both jobs; if one outlives the call the result "
            "names its job id for get_job, and calling again is safe. A repository with several "
            "KiCad projects registers each separately; projects takes their keys (path::file.kicad_pro, "
            "as the result lists them) or directories. A project already imported is skipped, so "
            "repeating a call changes nothing. Columns: imported = 1 when the project is registered "
            "in Prism; id = the project id, for the projects this call registered. A clone that "
            "Prism has no access to fails with git_access and says where to grant it. Prism clones "
            "over SSH or with the HTTPS credentials an administrator configured; it never takes a "
            "token from this call."
        ),
        input_schema=_object(
            {
                "url": {
                    "type": "string",
                    "minLength": 1,
                    "description": "The repository's clone URL, for example https://git.example.test/org/board.git.",
                },
                "projects": {
                    "type": "array",
                    "items": {"type": "string", "minLength": 1},
                    "minItems": 1,
                    "description": (
                        "Project keys or directories to import. Omitted, every project in the "
                        "repository that is not imported yet."
                    ),
                },
                "ref": {
                    "type": "string",
                    "minLength": 1,
                    "description": "The branch to import. Omitted, the remote's default branch.",
                },
            },
            ("url",),
        ),
        # The first route it calls; the tool runs more (``execute``).
        route=("post", "/api/v1/projects/analyze"),
        args=lambda arguments: ({}, {}, {"url": arguments["url"], "ref": arguments.get("ref")}),
        execute=_import_repository,
        annotations=write_annotations(idempotent=True),
        action="design",
        compact=True,
    )
)


@presenter("import_repository")
def _present_import(arguments: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
    """One compact text block and no ``structuredContent``; errors are shaped by ``/mcp``."""

    structured = result.get("structuredContent")
    if result.get("isError") or not isinstance(structured, dict) or "import" not in structured:
        return result
    return {
        "content": [{"type": "text", "text": f"{invoke.DATA_PREFIX}\n{render(structured['import'])}"}],
        "isError": False,
        "_meta": result.get("_meta") or dict(invoke.UNTRUSTED_META),
    }


__all__: list[str] = []
