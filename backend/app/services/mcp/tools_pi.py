"""Power integrity tools: the setup's power tree and PI fields, impedance
runs, their results and findings, and what-ifs (p1 tooling design §7).

Each tool is one call (or a short sequence) over the Simulation Studio's own
``/api/v1`` routes with the caller's token. Results cite the project's PI
workspace; curves stay out of results (``pi_results`` gives worst margins,
parts, modes and findings), so an agent reads the verdict, not the samples.
"""

from __future__ import annotations

import json
from typing import Any
from urllib.parse import quote

from app.core.config import settings
from app.core.links import project_url
from app.services.mcp import invoke
from app.services.mcp.registry import READ_ONLY_ANNOTATIONS, RouteRequest, Tool, presenter, register, write_annotations
from app.services.mcp.schema import object_schema as _object

_SETUP = "/api/v1/projects/{project_id}/sim/a0/setups/{setup_id}"
_RESULT = "/api/v1/projects/{project_id}/sim/a0/runs/{run_id}/result"
_PROJECT_ID = {"type": "string", "minLength": 1, "description": "The Prism project id."}
_SETUP_ID = {"type": "string", "minLength": 1, "description": "The power tree setup id (Simulation Studio setup)."}
_RUN_ID = {"type": "string", "minLength": 1, "description": "A pi-ac run id, from pi_run or the workspace."}
_OPERATIONS = {
    "type": "array",
    "minItems": 1,
    "maxItems": 500,
    "items": {"type": "object"},
    "description": (
        "RFC 6902 JSON Patch operations on the setup document, for example "
        '{"op": "replace", "path": "/components/main:C12/model/ac/capacitance_f", "value": 2.2e-6}.'
    ),
}
#: Parts listed per load in a result, the ones whose removal costs the most first.
MAX_PARTS = 15


def _path(template: str, **params: str) -> str:
    return template.format(**{key: quote(value, safe="") for key, value in params.items()})


def _link(project_id: str, view: str) -> str | None:
    base = settings.PUBLIC_BASE_URL.strip().rstrip("/")
    return project_url(base, project_id, section="simulation-studio", sim="dc-drop", view=view) if base else None


def _ok(status: int, raw: bytes) -> tuple[Any, dict[str, Any] | None]:
    if not 200 <= status < 300:
        return None, invoke.route_error(status, raw)
    return json.loads(raw.decode("utf-8")), None


def _etag(setup_id: str, revision: Any) -> str:
    return f'"simsetup:{setup_id}:{int(revision)}"'


# ---------------------------------------------------------------- reads


def _present_tree(arguments: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
    """The PI fields of the setup: rails, loads, sources, part models, targets and checks."""

    record = result.get("structuredContent")
    if result.get("isError") or not isinstance(record, dict) or "setup" not in record:
        return result
    setup = record["setup"]
    shaped: dict[str, Any] = {
        "setup_id": record.get("setup_id"),
        "revision": record.get("revision"),
        "rails": [{key: rail.get(key) for key in ("id", "net", "voltage_v")} for rail in setup.get("rails", [])],
        "sources": [{key: item.get(key) for key in ("id", "rail", "component")} for item in setup.get("sources", [])],
        "loads": [{key: item.get(key) for key in ("id", "rail", "component", "current_a")} for item in setup.get("loads", [])],
        "converters": [{key: item.get(key) for key in ("id", "component", "input_rail", "output_source")}
                       for item in setup.get("converters", [])],
        "parts": {
            ref: {"source": item.get("source"), "ac": (item.get("model") or {}).get("ac"),
                  "derating": (item.get("model") or {}).get("derating")}
            for ref, item in setup.get("components", {}).items()
            if (item.get("model") or {}).get("ac")
        },
        "targets": setup.get("targets", []),
        "checks": [item for item in setup.get("analyses", []) if item.get("kind") == "pi-ac"],
    }
    if link := _link(str(arguments["project_id"]), "impedance"):
        shaped["link"] = link
    return invoke.success_result(shaped)


register(
    Tool(
        name="pi_power_tree",
        title="Read a power tree's PI fields",
        description=(
            "The power tree a PI check runs on: rails, sources, loads and converters, each part's AC "
            "model and derating, impedance targets, and the impedance checks (one pi-ac analysis per "
            "rail). Returns the revision pi_update_power_tree needs. Next: pi_run."
        ),
        input_schema=_object({"project_id": _PROJECT_ID, "setup_id": _SETUP_ID}, ("project_id", "setup_id")),
        route=("get", _SETUP),
        args=lambda arguments: ({"project_id": arguments["project_id"], "setup_id": arguments["setup_id"]}, {}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)


def _summary(result: dict[str, Any]) -> dict[str, Any] | None:
    structured = result.get("structuredContent")
    if result.get("isError") or not isinstance(structured, dict):
        return None
    summary = structured.get("summary")
    return summary if isinstance(summary, dict) and summary.get("kind") == "pi-ac" else None


def _present_results(arguments: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
    """Verdicts per load, the parts that matter most, modes and couplings; no curves."""

    summary = _summary(result)
    if summary is None:
        return result if result.get("isError") else invoke.error_result("not-pi-ac", "The run is not a pi-ac run.")
    margins = {load["id"]: load.get("worst_margin_db") for load in summary.get("loads", [])}

    def parts_for(load: str) -> list[dict[str, Any]]:
        rows = []
        for part in summary.get("parts", []):
            removed = next((item["worst_margin_db"] for item in part.get("if_removed") or [] if item.get("load") == load), None)
            base = margins.get(load)
            delta = removed - base if removed is not None and base is not None else None
            rows.append({"part": part["part"], "derates": bool(part.get("derates")), "removed_delta_db": delta})
        rows.sort(key=lambda row: row["removed_delta_db"] if row["removed_delta_db"] is not None else 0)
        return rows[:MAX_PARTS]

    shaped: dict[str, Any] = {
        "run_id": arguments["run_id"],
        "band": summary.get("band"),
        "validity_limit_hz": summary.get("validity_limit_hz"),
        "extraction": summary.get("extraction"),
        "loads": [load | {"parts": parts_for(load["id"])} for load in summary.get("loads", [])],
        "modes": summary.get("modes", []),
        "couplings": summary.get("couplings", []),
        "findings": len(summary.get("findings", [])),
    }
    if summary.get("field"):
        shaped["field"] = summary["field"]
    if link := _link(str(arguments["project_id"]), "impedance"):
        shaped["link"] = link
    return invoke.success_result(shaped)


register(
    Tool(
        name="pi_results",
        title="Read a PI run's results",
        description=(
            "A finished pi-ac run: per load the worst margin to its target (dB, negative fails), where, "
            "the verdict, and the parts whose removal costs most; plane modes and the coupling between "
            "loads; the number of findings. Never the curves. Next: pi_findings, pi_what_if."
        ),
        input_schema=_object({"project_id": _PROJECT_ID, "run_id": _RUN_ID}, ("project_id", "run_id")),
        route=("get", _RESULT),
        args=lambda arguments: ({"project_id": arguments["project_id"], "run_id": arguments["run_id"]}, {}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)


def _present_findings(arguments: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
    summary = _summary(result)
    if summary is None:
        return result if result.get("isError") else invoke.error_result("not-pi-ac", "The run is not a pi-ac run.")
    load, severity = arguments.get("load"), arguments.get("severity")
    findings = [
        item for item in summary.get("findings", [])
        if (not load or item.get("load") == load) and (not severity or item.get("severity") == severity)
    ]
    shaped: dict[str, Any] = {"run_id": arguments["run_id"], "findings": findings}
    if link := _link(str(arguments["project_id"]), "impedance"):
        shaped["link"] = link
    return invoke.success_result(shaped)


register(
    Tool(
        name="pi_findings",
        title="List a PI run's findings",
        description=(
            "Findings of a pi-ac run: over target, anti-resonances between named parts, the regulator's "
            "peak, redundant parts, parts above their model's validity, plane noise. Each names the load, "
            "frequency, margin and the parts involved. Filter by load or severity."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "run_id": _RUN_ID,
                "load": {"type": "string", "minLength": 1, "description": "Only this load's findings (its id)."},
                "severity": {"type": "string", "enum": ["fail", "warn", "info"], "description": "Only this severity."},
            },
            ("project_id", "run_id"),
        ),
        route=("get", _RESULT),
        args=lambda arguments: ({"project_id": arguments["project_id"], "run_id": arguments["run_id"]}, {}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)


# --------------------------------------------------------------- writes


async def pi_update_power_tree(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    """JSON Patch on the setup at the revision the caller read."""

    path = _path(_SETUP, project_id=str(arguments["project_id"]), setup_id=str(arguments["setup_id"]))
    status, raw = await request(app, "patch", path, "", authorization, arguments["operations"],
                                if_match=_etag(str(arguments["setup_id"]), arguments["revision"]))
    record, failed = _ok(status, raw)
    if failed:
        return failed
    return invoke.success_result({"setup_id": record["setup_id"], "revision": record["revision"]})


register(
    Tool(
        name="pi_update_power_tree",
        title="Change a power tree's PI fields",
        description=(
            "Apply a JSON Patch to the setup at `revision` (from pi_power_tree): a part's AC model or "
            "derating under /components, a target under /targets, a check's settings under /analyses. "
            "Refused when someone saved a newer revision. Returns the new revision."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "setup_id": _SETUP_ID,
                "revision": {"type": "integer", "minimum": 1, "description": "The revision the patch is based on."},
                "operations": _OPERATIONS,
            },
            ("project_id", "setup_id", "revision", "operations"),
        ),
        route=("patch", _SETUP),
        args=lambda arguments: ({"project_id": arguments["project_id"], "setup_id": arguments["setup_id"]}, {}),
        execute=pi_update_power_tree,
        annotations=write_annotations(),
        action="design",
    )
)


async def pi_run(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    """Refresh the setup's impedance checks from its tree, then queue one per rail asked for."""

    project_id, setup_id = str(arguments["project_id"]), str(arguments["setup_id"])
    path = _path(_SETUP, project_id=project_id, setup_id=setup_id)
    record, failed = _ok(*await request(app, "get", path, "", authorization, None))
    if failed:
        return failed
    record, failed = _ok(*await request(app, "post", f"{path}/pi-ac", "", authorization, None,
                                         if_match=_etag(setup_id, record["revision"])))
    if failed:
        return failed
    checks = [item for item in record["setup"]["analyses"] if item.get("kind") == "pi-ac"]
    wanted = arguments.get("rails")
    chosen = [item for item in checks if not wanted or item["rails"][0] in wanted]
    if not chosen:
        return invoke.error_result("no-pi-check", "No rail with loads matches; pi_power_tree lists the checks.")
    runs = []
    for check in chosen:
        run, failed = _ok(*await request(app, "post", f"{path}/submit", "", authorization, {"analysis_id": check["id"]},
                                          if_match=_etag(setup_id, record["revision"])))
        if failed:
            return failed
        runs.append({"rail": check["rails"][0], "analysis_id": check["id"], "run_id": run["run_id"], "status": run["status"]})
    shaped: dict[str, Any] = {"setup_id": setup_id, "revision": record["revision"], "runs": runs}
    if link := _link(project_id, "impedance"):
        shaped["link"] = link
    return invoke.success_result(shaped)


register(
    Tool(
        name="pi_run",
        title="Run the PI checks",
        description=(
            "Rebuild the setup's impedance checks from its power tree (one per rail with loads, keeping "
            "targets and settings) and queue them, for every rail or the ones named. A board already "
            "extracted with the same ports is reused, so a change of parts runs in seconds. Returns run "
            "ids; read them with pi_results once they succeed."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "setup_id": _SETUP_ID,
                "rails": {"type": "array", "items": {"type": "string", "minLength": 1},
                          "description": "Rail ids to run; omitted runs every rail with loads."},
            },
            ("project_id", "setup_id"),
        ),
        route=("post", _SETUP + "/submit"),
        args=lambda arguments: ({"project_id": arguments["project_id"], "setup_id": arguments["setup_id"]}, {}, {}),
        execute=pi_run,
        annotations=write_annotations(),
        action="design",
    )
)


def _present_what_if(arguments: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
    run = result.get("structuredContent")
    if result.get("isError") or not isinstance(run, dict):
        return result
    return invoke.success_result({key: run.get(key) for key in ("run_id", "parent_run_id", "status")})


register(
    Tool(
        name="pi_what_if",
        title="Try a change on a PI run",
        description=(
            "Queue a finished pi-ac run again with a JSON Patch on its frozen setup (swap or remove a "
            "part's model, change a target or derating). The saved power tree is not changed; the "
            "board's extraction is reused. Returns the new run id for pi_results."
        ),
        input_schema=_object(
            {"project_id": _PROJECT_ID, "run_id": _RUN_ID, "operations": _OPERATIONS},
            ("project_id", "run_id", "operations"),
        ),
        route=("post", "/api/v1/projects/{project_id}/sim/a0/runs/{run_id}/what-if"),
        args=lambda arguments: (
            {"project_id": arguments["project_id"], "run_id": arguments["run_id"]}, {}, {"operations": arguments["operations"]},
        ),
        annotations=write_annotations(),
        action="design",
    )
)


# Presenters bind to tools already registered.
presenter("pi_power_tree")(_present_tree)
presenter("pi_results")(_present_results)
presenter("pi_findings")(_present_findings)
presenter("pi_what_if")(_present_what_if)
