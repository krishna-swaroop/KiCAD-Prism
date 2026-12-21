"""The release-gate reads: ERC/DRC, the BOM audit and the 3D model diagnostics.

``run_design_checks`` starts the worker job that runs ``kicad-cli`` ERC and DRC on a
revision (or answers from the stored run), waits briefly, and states the counts;
``get_design_checks`` pages the violations. A run changes no design and is cached by
revision, so both are read tools. All four go through the typed ``/api/v1`` routes.
"""

from __future__ import annotations

import asyncio
import json
import time
from typing import Any
from urllib.parse import quote, urlencode

from app.services.mcp import invoke
from app.services.mcp.registry import READ_ONLY_ANNOTATIONS, RouteRequest, Tool, register
from app.services.mcp.schema import object_schema as _object

#: How long ``run_design_checks`` waits for a run before handing back the job id.
POLL_TIMEOUT_SECONDS = 20.0
POLL_INTERVAL_SECONDS = 1.0
DEFAULT_VIOLATIONS = 25
DEFAULT_RUN_VIOLATIONS = 10
DEFAULT_MODELS = 50

_PROJECT_ID = {"type": "string"}
_REVISION = {"type": "string", "description": "Commit sha, branch or tag (default head)."}
_CHECKS_ROUTE = "/api/v1/projects/{project_id}/design/checks"
_RUNNING = frozenset({"queued", "running", "retry_wait", "cancel_requested"})


def _path(project_id: str) -> str:
    return _CHECKS_ROUTE.replace("{project_id}", quote(project_id, safe=""))


def _payload(raw: bytes) -> dict[str, Any] | None:
    try:
        body = json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError):
        return None
    return body if isinstance(body, dict) else None


def _run_body(arguments: dict[str, Any]) -> dict[str, Any]:
    return {key: arguments[key] for key in ("revision", "kinds") if arguments.get(key)}


async def execute_run(
    app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest
) -> dict[str, Any]:
    """Start (or reuse) the checks, wait briefly, and answer with the counts and first violations."""

    project_id = str(arguments["project_id"])
    status, raw = await request(app, "post", _path(project_id), "", authorization, _run_body(arguments))
    if not 200 <= status < 300:
        return invoke.route_error(status, raw)
    started = _payload(raw)
    if started is None:
        return invoke.error_result("invalid-response", "Prism answered without a checks record")
    if status == 202:  # the design bundle is still building
        return invoke.success_result(started)

    query = {"revision": started.get("commit"), "limit": DEFAULT_RUN_VIOLATIONS}
    deadline = time.monotonic() + POLL_TIMEOUT_SECONDS
    while True:
        status, raw = await request(app, "get", _path(project_id), urlencode(query), authorization, None)
        if not 200 <= status < 300:
            return invoke.route_error(status, raw)
        record = _payload(raw)
        if record is None:
            return invoke.error_result("invalid-response", "Prism answered without a checks record")
        state = str(record.get("status") or "")
        if started.get("status") == "completed":
            # Every kind asked for has its report; a failure on the record is another kind's.
            return invoke.success_result({**record, "status": "completed", "error": None})
        if state == "failed":
            return invoke.error_result("checks-failed", f"The checks failed: {record.get('error') or 'unknown'}", status=422)
        if state == "cancelled":
            return invoke.error_result("checks-cancelled", "The checks were cancelled", status=422)
        if status == 202 or state not in _RUNNING:
            return invoke.success_result(record)
        if time.monotonic() >= deadline:
            return invoke.success_result({**started, "status": state})
        await asyncio.sleep(POLL_INTERVAL_SECONDS)


register(
    Tool(
        name="run_design_checks",
        title="Run ERC and DRC",
        description=(
            "KiCad ERC and DRC (with schematic parity) of a revision, without a release build; cached per "
            "revision. Gives counts and the first violations, or a job id while it runs (call again)."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "revision": _REVISION,
                "kinds": {
                    "type": "array",
                    "items": {"type": "string", "enum": ["erc", "drc"]},
                    "description": "Default: both.",
                },
            },
            ("project_id",),
        ),
        route=("post", _CHECKS_ROUTE),
        args=lambda arguments: ({"project_id": arguments["project_id"]}, {}, _run_body(arguments)),
        execute=execute_run,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="get_design_checks",
        title="Get ERC and DRC violations",
        description=(
            "Violations of a revision's ERC and DRC run (run_design_checks first, unless a release has "
            "them): counts by rule, filtered and paged."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "revision": _REVISION,
                "kind": {"type": "string", "enum": ["erc", "drc", "unconnected", "parity"]},
                "severity": {"type": "string", "enum": ["error", "warning", "exclusion"]},
                "rule": {"type": "string", "description": "KiCad violation type, e.g. clearance."},
                "reference": {"type": "string", "description": "Exact designator."},
                "net": {"type": "string", "description": "Exact net name (DRC lists)."},
                "limit": {"type": "integer", "minimum": 1, "maximum": 500, "default": DEFAULT_VIOLATIONS},
                "cursor": {"type": "string", "description": "Previous result's cursor."},
            },
            ("project_id",),
        ),
        route=("get", _CHECKS_ROUTE),
        args=lambda arguments: (
            {"project_id": arguments["project_id"]},
            {
                **{key: arguments.get(key) for key in ("revision", "kind", "severity", "rule", "reference", "net", "cursor")},
                "limit": arguments.get("limit", DEFAULT_VIOLATIONS),
            },
        ),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="audit_bom",
        title="Audit the BOM",
        description=(
            "Deterministic BOM and schematic-to-PCB hygiene findings: missing footprints/MPNs, mixed lines, "
            "package-size mismatches, temperature ratings."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "revision": _REVISION,
                "assembly": {"type": "string", "enum": ["all", "assembly"], "description": "Default assembly."},
                "min_temp_c": {"type": "number", "description": "Required lower operating temperature."},
                "max_temp_c": {"type": "number", "description": "Required upper operating temperature (default 85)."},
                "severity": {"type": "string", "enum": ["error", "warning", "info"], "description": "Findings listed."},
            },
            ("project_id",),
        ),
        route=("get", "/api/v1/projects/{project_id}/bom/audit"),
        args=lambda arguments: (
            {"project_id": arguments["project_id"]},
            {
                "commit": arguments.get("revision"),
                "assembly": arguments.get("assembly"),
                "min_temp_c": arguments.get("min_temp_c"),
                "max_temp_c": arguments.get("max_temp_c"),
            },
        ),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="get_3d_model_diagnostics",
        title="Get unresolved 3D models",
        description="Footprints whose 3D model path does not resolve, with the reason.",
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "revision": _REVISION,
                "status": {"type": "string", "enum": ["unresolved", "not_checked"]},
                "limit": {"type": "integer", "minimum": 1, "maximum": 1000, "default": DEFAULT_MODELS},
                "cursor": {"type": "string", "description": "Previous result's cursor."},
            },
            ("project_id",),
        ),
        route=("get", "/api/v1/projects/{project_id}/design/3d-models"),
        args=lambda arguments: (
            {"project_id": arguments["project_id"]},
            {
                **{key: arguments.get(key) for key in ("revision", "status", "cursor")},
                "limit": arguments.get("limit", DEFAULT_MODELS),
            },
        ),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

__all__ = ["execute_run"]
