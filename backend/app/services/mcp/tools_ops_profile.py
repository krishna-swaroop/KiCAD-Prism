"""The ``capture_profile`` ops tool (ADR scripting-and-mcp §11, D26)."""

from __future__ import annotations

from typing import Any

from app.services.mcp.registry import READ_ONLY_ANNOTATIONS, Tool, register


def _args(arguments: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any], dict[str, Any]]:
    body = {"target": arguments.get("target") or "api", "seconds": arguments.get("seconds") or 5}
    if arguments.get("worker_id"):
        body["workerId"] = arguments["worker_id"]
    return {}, {}, body


register(
    Tool(
        name="capture_profile",
        title="Capture a sampling profile",
        description=(
            "Sample stacks of the API or a worker for up to 10 s; returns collapsed stacks, most "
            "frequent first. One at a time, six per hour: take one only while the symptom is live."
        ),
        input_schema={
            "type": "object",
            "properties": {
                "target": {"type": "string", "enum": ["api", "worker"]},
                "seconds": {"type": "number", "minimum": 0.1, "maximum": 10, "description": "Default 5."},
                "worker_id": {"type": "string", "description": "Default: any live worker."},
            },
            "additionalProperties": False,
        },
        route=("post", "/api/v1/ops/profiles"),
        args=_args,
        annotations={**READ_ONLY_ANNOTATIONS, "idempotentHint": False},
        action="ops_read",
    )
)
