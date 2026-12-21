"""Compact text for the Simulation Studio discovery tools (``pi_list_setups``, ``pi_list_runs``).

Both answer with ids a follow-up call takes: ``setup_id`` for ``pi_power_tree`` and
``pi_run``, ``run_id`` for ``pi_results`` and ``pi_findings``. What stays out is what the
route keeps for its own bookkeeping: etags, hashes, the job id.
"""

from __future__ import annotations

import json
from typing import Any

from app.api.pagination import decode_cursor, encode_cursor
from app.core.errors import BadRequest
from app.services.mcp import compact
from app.services.mcp.compact import Output
from app.services.mcp.tools_pi import DEFAULT_RUN_ROWS


def _setups(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output()
    out.scalar("link", structured.get("link"))
    rows = []
    for setup in structured.get("setups") or []:
        if not isinstance(setup, dict):
            continue
        latest = setup.get("latest_run") if isinstance(setup.get("latest_run"), dict) else {}
        rows.append(
            [
                setup.get("setup_id"), setup.get("name"), setup.get("kind"), setup.get("revision"), setup.get("updated_at"),
                latest.get("run_id"), latest.get("status"), latest.get("created_at"), setup.get("runs"),
            ]
        )
    out.table(
        "setups", ["setup_id", "name", "kind", "revision", "updated", "latest_run", "status", "run_at", "runs"], rows,
        primary=True, keep=("revision",),
    )
    out.more = "pi_power_tree(setup_id=...) for a tree, pi_list_runs(setup_id=...) for its runs"
    return out


compact.renders("pi_list_setups", _setups)


def _runs(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output()
    listed = structured.get("result")
    wanted_setup, wanted_status = arguments.get("setup_id"), str(arguments.get("status") or "").casefold()
    runs = [
        run for run in listed or []
        if isinstance(run, dict)
        and (not wanted_setup or run.get("setup_id") == wanted_setup)
        and (not wanted_status or str(run.get("status") or "").casefold() == wanted_status)
    ]
    scope = f"pi-runs:{arguments.get('project_id')}:{wanted_setup or ''}:{wanted_status}"
    try:
        start = decode_cursor(str(arguments["cursor"]), scope) if arguments.get("cursor") else 0
    except BadRequest:
        return Output().line(compact.error_line("invalid-cursor", "The cursor is not for this listing"))
    size = int(arguments.get("limit") or DEFAULT_RUN_ROWS)
    page = runs[start:start + size]
    out.scalar("setup_id", wanted_setup)
    out.scalar("status", arguments.get("status"))
    out.table(
        "runs",
        ["run_id", "setup_id", "analysis", "status", "setup_rev", "created", "commit", "message"],
        [
            [
                run.get("run_id"), run.get("setup_id"), run.get("analysis_id"), run.get("status"), run.get("setup_revision"),
                run.get("created_at"), str(run.get("commit") or "")[:10], run.get("message"),
            ]
            for run in page
        ],
        total=len(runs),
        primary=True,
    )
    following = encode_cursor(scope, start + size) if start + size < len(runs) else None
    filters = "".join(
        f", {name}={json.dumps(arguments[name])}" for name in ("setup_id", "status") if arguments.get(name)
    )

    def more(shaped: Output) -> str | None:
        cut = shaped.cut.get("runs")
        if cut:  # rows cut here are still unread: the next page starts after the last one printed
            return f"pi_list_runs(cursor={encode_cursor(scope, start + cut[0])}{filters})"
        return f"pi_list_runs(cursor={following}{filters})" if following else None

    out.more = more
    return out


compact.renders("pi_list_runs", _runs)
