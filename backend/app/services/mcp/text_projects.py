"""Compact text for the project, job, release and render tools.

``job_id`` is the handle every long call hands back (``get_job`` follows it), so it
is spelled exactly as that argument. What goes is queue bookkeeping: leases,
fences, payload, worker pools, digests and artifact paths.
"""

from __future__ import annotations

from typing import Any

from app.services.mcp import compact
from app.services.mcp.compact import Output, Spec

#: A job's queue and worker bookkeeping.
JOB_DROP = frozenset(
    {
        "available_at", "fence", "heartbeat_at", "lease_expires_at", "lease_owner", "lock_requirements", "log_path",
        "payload", "priority", "resource_requirements", "result_digest", "result_path", "result_url", "worker_pool",
        "repository_id", "requested_by", "artifact_key", "created_at", "updated_at", "uri", "pipeline",
    }
)

compact.present_auto("get_job", Spec(drop=JOB_DROP, first=("job_id", "kind", "status", "stage")))
compact.present_auto("sync_project", Spec(first=("job_id", "status")))
compact.present_auto("start_release_build", Spec(drop=JOB_DROP | {"attempt", "max_attempts", "percent", "kind"}, first=("job_id", "status")))
compact.present_auto(
    "get_project",
    Spec(drop=frozenset({"thumbnail_url", "thumbnail_source", "registered_at", "last_synced_at", "path", "folder_id", "portfolio"}), first=("id", "name", "display_name")),
)
compact.present_auto(
    "search_projects",
    Spec(drop=frozenset({"thumbnail_url", "thumbnail_source", "last_synced_at", "folder_id", "path"}), first=("id", "name", "description"), more_cut="narrow the query"),
)

#: A release candidate and its builds: digests, snapshots and artifact ids are what the build produced, not what to decide on.
RELEASE_DROP = frozenset(
    {
        "authored_overrides", "configuration_document", "policy_document", "configuration_snapshot_captured",
        "policy_snapshot_captured", "build_key", "config_key", "input_closure_digest", "technical_config_digest",
        "toolchain_digest", "generator_build", "created_by", "candidate_id", "fence", "dossier_digest",
        "manifest_digest", "evidence_artifact_id", "dossier_artifact_id", "timings", "toolchain", "created_at",
        "started_at", "repository_id", "project_id", "self_contained", "uri",
    }
)
compact.present_auto("get_release_status", Spec(drop=RELEASE_DROP, first=("id", "commit_sha", "variant", "status")))


def _render(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output()
    out.scalar("revision", structured.get("commit"))
    out.scalar("view", structured.get("view"))
    out.scalar("sheet", structured.get("sheet"))
    out.scalar("size", f"{structured.get('width')}x{structured.get('height')}" if structured.get("width") else None)
    out.scalar("region", structured.get("region"))
    out.scalar("status", structured.get("status"))
    out.scalar("render_id", structured.get("renderId"))
    out.scalar("link", structured.get("link"))
    highlights = [entry for entry in structured.get("highlights") or [] if isinstance(entry, dict)]
    out.table("highlights", ["kind", "key", "found"], [[entry.get("kind"), entry.get("key"), entry.get("found")] for entry in highlights]) if highlights else None
    return out


compact.renders("render_view", _render)

# These three never answer with a result: they hand the step to a person (a JSON-RPC elicitation),
# so their presenter is never reached. They are marked compact so every tool says one thing.
for _name in ("request_release_approval", "request_catalog_approval", "resolve_comment"):
    compact.present_auto(_name)
