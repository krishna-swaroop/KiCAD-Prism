"""The ops action tools (ADR scripting-and-mcp §11, D21; OPS-06).

Four tools, matching the fixed action list: ``cancel_job``, ``requeue_job``,
``rebuild_bundle`` and ``set_debug_logging``. Each calls the typed ``/api/ops``
route of the same name with the caller's bearer token, declares
``action="ops_act"`` and honest write annotations, and is listed only while
``PRISM_MCP_OPS_ENABLED`` is on (OPS-01). There is no arbitrary shell, SQL or
configuration tool.

``set_debug_logging`` is one tool over two routes: minutes above zero sets a
window, and zero clears it, so a model can undo its own change without knowing
that clearing is a ``DELETE``.
"""

from __future__ import annotations

import json
from typing import Any

from app.services.mcp import invoke
from app.services.mcp.schema import object_schema as _object
from app.services.mcp.registry import RouteRequest, Tool, register, write_annotations


_JOB_ID = {"type": "string", "minLength": 1}
_PROJECT_ID = {"type": "string", "minLength": 1}
_COMMIT = {
    "type": "string",
    "pattern": r"^[0-9a-f]{40}$",
    "description": "Full sha (default head).",
}

#: ``set_debug_logging`` answers either a window or a cleared confirmation.
_DEBUG_OUTPUT = _object(
    {
        "until": {"type": "string", "description": "The deadline, as ISO 8601."},
        "loggers": {"type": "array", "items": {"type": "string"}},
        "cleared": {"type": "boolean"},
    }
)


def _commit_body(
    arguments: dict[str, Any],
) -> tuple[dict[str, Any], dict[str, Any], dict[str, Any]]:
    body: dict[str, Any] = {}
    if arguments.get("commit") is not None:
        body["commit"] = arguments["commit"]
    return {"project_id": arguments["project_id"]}, {}, body


async def _set_debug(
    app: Any,
    arguments: dict[str, Any],
    authorization: str,
    request: RouteRequest,
) -> dict[str, Any]:
    """Set a positive window, or clear it when ``minutes`` is zero."""

    minutes = int(arguments["minutes"])
    if minutes == 0:
        status, raw = await request(
            app, "delete", "/api/v1/ops/debug-logging", "", authorization, None
        )
    else:
        body: dict[str, Any] = {"minutes": minutes}
        if arguments.get("loggers") is not None:
            body["loggers"] = arguments["loggers"]
        status, raw = await request(
            app, "post", "/api/v1/ops/debug-logging", "", authorization, body
        )
    if not 200 <= status < 300:
        return invoke.route_error(status, raw)
    try:
        payload = json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError):
        return invoke.error_result("invalid-response", "Prism answered without a debug window")
    return invoke.success_result(payload if isinstance(payload, dict) else {"result": payload})


register(
    Tool(
        name="cancel_job",
        title="Cancel a job",
        description=(
            "Ask a job to cancel: queued is cancelled at once, running is asked to stop. Deletes "
            "nothing."
        ),
        input_schema=_object({"job_id": _JOB_ID}, ("job_id",)),
        route=("post", "/api/v1/ops/jobs/{job_id}/cancel"),
        args=lambda arguments: ({"job_id": arguments["job_id"]}, {}),
        annotations=write_annotations(destructive=True),
        action="ops_act",
    )
)

register(
    Tool(
        name="requeue_job",
        title="Requeue a job",
        description=(
            "Re-queue a failed, retry-waiting or lease-expired job (not one cancel was asked for); "
            "keeps the attempt count. Cancel a live running job instead."
        ),
        input_schema=_object({"job_id": _JOB_ID}, ("job_id",)),
        route=("post", "/api/v1/ops/jobs/{job_id}/requeue"),
        args=lambda arguments: ({"job_id": arguments["job_id"]}, {}),
        annotations=write_annotations(),
        action="ops_act",
    )
)

register(
    Tool(
        name="rebuild_bundle",
        title="Rebuild a design bundle",
        description=(
            "Drop a commit's cached design bundle and queue a rebuild; poll get_job. Refused while "
            "another build of the project is active."
        ),
        input_schema=_object(
            {"project_id": _PROJECT_ID, "commit": _COMMIT}, ("project_id",)
        ),
        route=("post", "/api/v1/ops/projects/{project_id}/rebuild-bundle"),
        args=_commit_body,
        annotations=write_annotations(destructive=True),
        action="ops_act",
    )
)

register(
    Tool(
        name="set_debug_logging",
        title="Set time-boxed debug logging",
        description=(
            "Raise Prism's loggers to DEBUG for 1 to 30 minutes (0 clears it); every process follows "
            "within about 15 s and reverts at the deadline."
        ),
        input_schema=_object(
            {
                "minutes": {
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 30,
                    "description": "0 clears it.",
                },
                "loggers": {
                    "type": "array",
                    "items": {"type": "string", "pattern": r"^app(\.[A-Za-z0-9_]+)*$"},
                    "maxItems": 20,
                    "description": "app or app.*; default ['app'].",
                },
            },
            ("minutes",),
        ),
        # The tool dispatches to POST or DELETE itself; this is the clear route.
        route=("delete", "/api/v1/ops/debug-logging"),
        args=lambda arguments: ({}, {}),
        execute=_set_debug,
        output_schema=_DEBUG_OUTPUT,
        annotations=write_annotations(idempotent=True),
        action="ops_act",
    )
)


__all__: list[str] = []
