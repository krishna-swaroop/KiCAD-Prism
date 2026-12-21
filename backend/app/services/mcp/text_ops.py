"""Compact text for the ops tools (diagnostics and actions behind ``PRISM_MCP_OPS_ENABLED``).

Operators read these to find a slow route or a stuck job. Queue, lease and fence
bookkeeping stays in the API; ids that a follow-up call takes (job, request,
worker) stay.
"""

from __future__ import annotations

from typing import Any

from app.services.mcp import compact
from app.services.mcp.compact import Output, Spec, auto
from app.services.mcp.text_projects import JOB_DROP

compact.present_auto("cancel_job", Spec(first=("job_id", "status")))
compact.present_auto("requeue_job", Spec(drop=frozenset({"fence", "previous_fence"}), first=("job_id", "status")))
compact.present_auto("rebuild_bundle", Spec(first=("commit", "job_id")))
compact.present_auto("set_debug_logging")
compact.present_auto("get_cache_stats", Spec(first=("name",)))
compact.present_auto("get_pool_and_workers", Spec(first=("worker_id", "pool", "kind")))
compact.present_auto("get_route_latency", Spec(first=("route", "method"), rename={"windowMinutes": "window_min"}))
compact.present_auto("get_slow_queries", Spec(first=("query",)))
compact.present_auto("get_event_and_webhook_health", Spec(first=("id", "kind", "host")))
compact.present_auto("capture_profile", Spec(drop=frozenset({"createdAt", "requestedBy"}), first=("id", "status")))
compact.present_auto("list_recent_requests", Spec(first=("at", "method", "route", "status"), rename={"result": "requests"}, more_cut="narrow with route_prefix, status_min or min_duration_ms"))
compact.present_auto("trace_request", Spec(drop=frozenset({"createdAt", "updatedAt"}), first=("requestId", "id", "at")))


def _timeline(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    body = {key: value for key, value in structured.items() if key != "log_tail"}
    out = auto(body, Spec(drop=JOB_DROP | {"id", "locks.fence", "resource_slots.fence"}, first=("job_id", "stage", "status")))
    log = [line for line in structured.get("log_tail") or [] if line]
    if log:
        out.text("log_tail", log)
    return out


compact.renders("get_job_timeline", _timeline)
compact.present_auto(
    "get_bundle_build_profile",
    Spec(drop=frozenset({"design_key", "revision_key", "bundle_key"}), first=("stage", "step", "executable")),
)
