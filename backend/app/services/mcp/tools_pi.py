"""Power integrity tools: the setup's power tree with its facts, runs of its
analyses, their results, and what-ifs (p1 tooling design §7). Readiness, facts,
sign-off and findings are in ``tools_pi_signoff``.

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

_SETUPS = "/api/v1/projects/{project_id}/sim/a0/setups"
_RUNS = "/api/v1/projects/{project_id}/sim/a0/runs"
_SETUP = "/api/v1/projects/{project_id}/sim/a0/setups/{setup_id}"
_RESULT = "/api/v1/projects/{project_id}/sim/a0/runs/{run_id}/result"
_PROJECT_ID = {"type": "string", "minLength": 1}
_SETUP_ID = {"type": "string", "minLength": 1}
_RUN_ID = {"type": "string", "minLength": 1, "description": "From pi_run."}
_OPERATIONS = {
    "type": "array",
    "minItems": 1,
    "maxItems": 500,
    "items": {"type": "object"},
    "description": (
        'RFC 6902 ops on the setup, e.g. {"op":"replace","path":"/components/main:C12/model/ac/capacitance_f",'
        '"value":2.2e-6}.'
    ),
}
#: Parts listed per load in a result, the ones whose removal costs the most first.
MAX_PARTS = 15
#: Runs in one ``pi_list_runs`` page (the route lists a project's newest 50).
DEFAULT_RUN_ROWS = 25
MAX_RUN_ROWS = 50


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


async def pi_list_setups(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    """The project's setups, each with its newest run: the ids ``pi_power_tree``, ``pi_run`` and ``pi_results`` take."""

    project_id = str(arguments["project_id"])
    setups, failed = _ok(*await request(app, "get", _path(_SETUPS, project_id=project_id), "", authorization, None))
    if failed:
        return failed
    runs, failed = _ok(*await request(app, "get", _path(_RUNS, project_id=project_id), "", authorization, None))
    if failed:
        runs = []  # a setup list without run status is still the answer
    newest: dict[str, dict[str, Any]] = {}
    counts: dict[str, int] = {}
    for run in runs if isinstance(runs, list) else []:  # newest first, as the route lists them
        key = str(run.get("setup_id") or "")
        counts[key] = counts.get(key, 0) + 1
        newest.setdefault(key, run)
    shaped: dict[str, Any] = {
        "setups": [
            {
                **{key: item.get(key) for key in ("setup_id", "name", "kind", "revision", "updated_at")},
                "commit": (item.get("source") or {}).get("commit"),
                "runs": counts.get(str(item.get("setup_id")), 0),
                "latest_run": (
                    {key: newest[str(item.get("setup_id"))].get(key) for key in ("run_id", "analysis_id", "status", "setup_revision", "created_at")}
                    if str(item.get("setup_id")) in newest else None
                ),
            }
            for item in (setups if isinstance(setups, list) else [])
        ]
    }
    if link := _link(project_id, "impedance"):
        shaped["link"] = link
    return invoke.success_result(shaped)


register(
    Tool(
        name="pi_list_setups",
        title="List a project's PI setups",
        description=(
            "A project's Simulation Studio setups: id, name, revision, and each one's newest run and its status. "
            "Start here for the setup_id that pi_power_tree and pi_run need."
        ),
        input_schema=_object({"project_id": _PROJECT_ID}, ("project_id",)),
        route=("get", _SETUPS),
        args=lambda arguments: ({"project_id": arguments["project_id"]}, {}),
        execute=pi_list_setups,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="pi_list_runs",
        title="List a project's PI runs",
        description=(
            "A project's newest 50 simulation runs: run_id, setup, status, analysis. Filter by setup or status; "
            "page with cursor. The run_id feeds pi_results and pi_findings."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "setup_id": {"type": "string", "minLength": 1, "description": "Only this setup's runs (from pi_list_setups)."},
                "status": {"type": "string", "minLength": 1, "description": "Only runs in this state: queued, running, succeeded, failed or cancelled."},
                "limit": {"type": "integer", "minimum": 1, "maximum": MAX_RUN_ROWS, "description": "Rows per page (default 25)."},
                "cursor": {"type": "string", "description": "Previous page's cursor."},
            },
            ("project_id",),
        ),
        route=("get", _RUNS),
        args=lambda arguments: ({"project_id": arguments["project_id"]}, {}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)


#: Answers whose ``no`` matters; the compact text leaves a plain ``false`` out.
_YES_NO = frozenset({"met", "judged", "converged", "passive"})


def readable(node: Any, name: str = "") -> Any:
    """``node`` with small numbers written out: the compact text rounds to six decimals, which would print 100 nF or 5 ns as 0."""

    if isinstance(node, dict):
        return {key: readable(value, key) for key, value in node.items()}
    if isinstance(node, list):
        return [readable(item) for item in node]
    if isinstance(node, bool):
        return ("yes" if node else "no") if name in _YES_NO else node
    return f"{node:.4g}" if isinstance(node, float) and 0 < abs(node) < 1e-2 else node


def _source(provenance: dict[str, Any], prefix: str) -> str | None:
    """Where an element's values came from, one word per fact: ``current_a:assumed step:datasheet``."""

    found = [f"{key[len(prefix):]}:{item.get('source')}" for key, item in sorted(provenance.items()) if key.startswith(prefix)]
    return " ".join(found) or None


def _present_tree(arguments: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
    """Every fact of the power tree with where it came from: elements, limits, part facts and models, cooling, library, analyses."""

    record = result.get("structuredContent")
    if result.get("isError") or not isinstance(record, dict) or "setup" not in record:
        return result
    setup = record["setup"]
    provenance = setup.get("provenance") or {}

    def rows(collection: str, *fields: str) -> list[dict[str, Any]]:
        return [{**{key: item.get(key) for key in fields}, "sources": _source(provenance, f"{collection}/{item.get('id')}/")}
                for item in setup.get(collection) or []]

    shaped: dict[str, Any] = {
        "setup_id": record.get("setup_id"),
        "revision": record.get("revision"),
        "rails": rows("rails", "id", "net", "voltage_v", "tolerance_pct", "limits"),
        "sources": rows("sources", "id", "rail", "component", "sense_terminal"),
        "loads": rows("loads", "id", "rail", "component", "current_a", "step"),
        "converters": rows("converters", "id", "component", "input_rail", "output_source", "kind", "efficiency", "quiescent_current_a", "max_output_current_a", "switching_hz", "max_loop_inductance_h", "output_inductance_h", "control_bandwidth_hz", "input_step"),
        "parts": [
            {"component": ref, "source": item.get("source"), "ac": (item.get("model") or {}).get("ac"),
             "derating": (item.get("model") or {}).get("derating")}
            for ref, item in (setup.get("components") or {}).items()
            if (item.get("model") or {}).get("ac")
        ],
        "part_facts": [{"component": ref, **facts, "sources": _source(provenance, f"part_facts/{ref}/")}
                       for ref, facts in (setup.get("part_facts") or {}).items()],
        "limits": setup.get("limits"),
        "thermal_environment": setup.get("thermal_environment"),
        "library": setup.get("library"),
        "targets": setup.get("targets"),
        "stimuli": setup.get("stimuli"),
        "analyses": setup.get("analyses") or [],
    }
    if link := _link(str(arguments["project_id"]), "setup"):
        shaped["link"] = link
    return invoke.success_result(readable({key: value for key, value in shaped.items() if value is not None}))


register(
    Tool(
        name="pi_power_tree",
        title="Read a power tree",
        description=(
            "A setup's power tree with every fact and its source: rails, loads, steps, converters, part models and ratings, "
            "limits, cooling, library, analyses. Gives the revision writes need; pi_readiness lists what is missing."
        ),
        input_schema=_object({"project_id": _PROJECT_ID, "setup_id": _SETUP_ID}, ("project_id", "setup_id")),
        route=("get", _SETUP),
        args=lambda arguments: ({"project_id": arguments["project_id"], "setup_id": arguments["setup_id"]}, {}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)


def _present_results(arguments: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
    """One run's verdicts and worst values, by kind; no curves and no per-pad lists."""

    structured = result.get("structuredContent")
    if result.get("isError") or not isinstance(structured, dict):
        return result
    summary = structured.get("summary")
    shape = _SHAPES.get(str(summary.get("kind"))) if isinstance(summary, dict) else None
    if shape is None:
        return invoke.error_result("no-summary", "The run has no power integrity result.")
    shaped = {"run_id": arguments["run_id"], "kind": summary["kind"], **shape(summary)}
    shaped = {key: value for key, value in shaped.items() if value is not None}
    if link := _link(str(arguments["project_id"]), _VIEWS[summary["kind"]]):
        shaped["link"] = link
    return invoke.success_result(readable(shaped))


def _impedance_result(summary: dict[str, Any]) -> dict[str, Any]:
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

    return {
        **{key: summary.get(key) for key in ("band", "validity_limit_hz", "extraction")},
        "loads": [load | {"parts": parts_for(load["id"])} for load in summary.get("loads", [])],
        "modes": summary.get("modes", []), "couplings": summary.get("couplings", []),
        "findings": len(summary.get("findings", [])), "field": summary.get("field"),
    }


def _worst(items: list[dict[str, Any]], key: str, count: int = MAX_PARTS) -> list[dict[str, Any]]:
    """The ``count`` items with the largest ``key``."""

    return sorted(items, key=lambda item: item.get(key) or 0, reverse=True)[:count]


def _dc_result(summary: dict[str, Any]) -> dict[str, Any]:
    checks = summary.get("checks") or {}
    return {
        "judged": bool(checks), "sources": summary.get("sources"), "converters": summary.get("converters") or None,
        "loads": checks.get("loads") or summary.get("loads"), "copper_loss_w": summary.get("copper_loss_w"),
        "hot_spots": _worst(checks.get("hot_spots") or [], "peak_a_per_mm2"), "vias": _worst(checks.get("vias") or [], "current_a"),
        "findings": len(checks.get("findings") or []),
    }


def _decoupling_result(summary: dict[str, Any]) -> dict[str, Any]:
    proposal = summary.get("optimisation") or {}
    return {
        "score": summary.get("score"), "loads": summary.get("loads"),
        "capacitors": [{key: item.get(key) for key in ("component", "effectiveness_db", "idle", "flags")}
                       for item in _worst(summary.get("capacitors") or [], "effectiveness_db")],
        "suggestions": [{"changes": changes_text(step.get("changes")), **(step.get("score") or {})} for step in summary.get("suggestions") or []],
        "proposal": {"changes": changes_text(proposal.get("changes")), "score": proposal.get("score")} if proposal else None,
        "findings": len(summary.get("findings") or []),
    }


def changes_text(changes: Any) -> str:
    """``C13=c4u7-0402 C9 removed``: a decoupling change list in one cell."""

    return " ".join(f"{item['site']}={item.get('part') or 'like ' + str(item['like'])}" if item.get("part") or item.get("like")
                    else f"{item['site']} removed" for item in changes or [])


def _droop_result(summary: dict[str, Any]) -> dict[str, Any]:
    return {
        "loads": [{**{key: load.get(key) for key in ("id", "part", "rail", "start_v", "verdict")},
                   **{f"{case}_{key}": (load.get(case) or {}).get(key) for case in ("step", "release", "worst_case") for key in ("droop_v", "overshoot_v", "margin_v")}}
                  for load in summary.get("loads") or []],
        "converters": summary.get("converters") or None,
        "capacitors": _worst(summary.get("capacitors") or [], "rms_current_a"), "fit": summary.get("fit"),
        "findings": len(summary.get("findings") or []),
    }


def _thermal_result(summary: dict[str, Any]) -> dict[str, Any]:
    coupling = summary.get("coupling") or {}
    return {
        **{key: summary.get(key) for key in ("ambient_c", "max_temperature_c", "energy_balance", "faces")},
        "coupling": {key: coupling.get(key) for key in ("iterations", "converged")} if coupling else None,
        "components": sorted(summary.get("components") or [], key=lambda item: item["margin_k"] if item.get("margin_k") is not None else float("inf"))[:MAX_PARTS],
        "findings": len(summary.get("findings") or []),
    }


def _loop_result(summary: dict[str, Any]) -> dict[str, Any]:
    inductance = {loop["loop"]: loop["high_frequency_inductance_h"] for loop in summary.get("loops") or []}
    loops = summary.get("converters") or []
    return {
        "loops": [{**{key: loop.get(key) for key in ("loop", "converter", "topology", "switch_net", "shares_with_parts", "limit_h", "verdict")},
                   "inductance_h": inductance.get(loop["loop"])} for loop in loops],
        "capacitors": [{"loop": loop["loop"], **{key: item.get(key) for key in ("component", "inductance_h", "if_removed_h", "distance_m")},
                        "highest_share_pct": max((share["percent"] for share in item.get("shares") or []), default=None)}
                       for loop in loops for item in (loop.get("capacitors") or [])[:MAX_PARTS]],
        "findings": len(summary.get("findings") or []),
    }


_SHAPES = {"pi-ac": _impedance_result, "dc-drop": _dc_result, "decoupling": _decoupling_result, "pdn-transient": _droop_result, "thermal": _thermal_result,
           "loop-inductance": _loop_result}
#: The workspace tab that shows each kind.
_VIEWS = {"pi-ac": "impedance", "dc-drop": "results", "decoupling": "decoupling", "pdn-transient": "droop", "thermal": "thermal",
          "loop-inductance": "converter-layout"}


register(
    Tool(
        name="pi_results",
        title="Read a PI run's results",
        description=(
            "A finished run of any PI analysis: verdict and worst margin per load or part (negative fails), and what decides them; "
            "finding count. No curves."
        ),
        input_schema=_object({"project_id": _PROJECT_ID, "run_id": _RUN_ID}, ("project_id", "run_id")),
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
        title="Change a power tree",
        description=(
            "Apply a JSON Patch to a setup at `revision` (from pi_power_tree): elements, part models, targets, settings. "
            "For one fact with its source use pi_set_fact. Refused if a newer revision exists."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "setup_id": _SETUP_ID,
                "revision": {"type": "integer", "minimum": 1, "description": "From pi_power_tree."},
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
    """Queue one analysis, or everything that is ready and has no current result."""

    project_id, setup_id = str(arguments["project_id"]), str(arguments["setup_id"])
    path = _path(_SETUP, project_id=project_id, setup_id=setup_id)
    record, failed = _ok(*await request(app, "get", path, "", authorization, None))
    if failed:
        return failed
    etag = _etag(setup_id, record["revision"])
    shaped: dict[str, Any] = {"setup_id": setup_id}
    if arguments.get("analysis_id"):
        run, failed = _ok(*await request(app, "post", f"{path}/submit", "", authorization, {"analysis_id": arguments["analysis_id"]}, if_match=etag))
        if failed:
            return failed
        shaped |= {"revision": record["revision"], "started": [{"analysis_id": arguments["analysis_id"], "run_id": run["run_id"]}]}
    else:
        out, failed = _ok(*await request(app, "post", f"{path}/run-all", "", authorization, None, if_match=etag))
        if failed:
            return failed
        shaped |= {
            "revision": out["revision"], "started": [{key: item[key] for key in ("analysis_id", "question", "run_id")} for item in out["started"]],
            "skipped": [{key: item[key] for key in ("analysis_id", "reason", "missing")} for item in out["skipped"]], "current": out["current"],
        }
    if link := _link(project_id, "setup"):
        shaped["link"] = link
    return invoke.success_result(shaped)


register(
    Tool(
        name="pi_run",
        title="Run PI analyses",
        description=(
            "Queue one analysis of a setup, or without analysis_id every one that is ready and has no current result; "
            "lists what was skipped and the facts it lacks. Read run ids with pi_results."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "setup_id": _SETUP_ID,
                "analysis_id": {"type": "string", "minLength": 1, "description": "One of pi_power_tree's analyses, e.g. z-3v3 or droop-3v3."},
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
            "Re-queue a finished impedance or decoupling run with a JSON Patch on its frozen setup (swap or remove "
            "parts, change targets); the saved tree is unchanged. Returns the new run id."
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
presenter("pi_what_if")(_present_what_if)
