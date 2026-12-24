"""Power integrity tools: the setup's power tree with its facts, runs of its
analyses, their results, and what-ifs (p1 tooling design §7). Making and filling
in a tree is in ``tools_pi_setup``; sign-off and findings in ``tools_pi_signoff``.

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


def fact_entries(facts: dict[str, Any], said: dict[str, Any]) -> list[dict[str, Any]]:
    """The entries the facts route takes, from values by key. An object at any depth may carry a ``source`` and ``note`` of its own."""

    entries = []
    for key, given in facts.items():
        value, own, nested = _own_sources(given, key)
        entries.append({"key": key, **said, **own, **({"accept": True} if value == "accept" else {"value": value})})
        entries += [{**said, **item} for item in nested]
    return entries


def _own_sources(value: Any, key: str) -> tuple[Any, dict[str, Any], list[dict[str, Any]]]:
    """A value without the sources written into it, its own source, and an entry for every value inside with another."""

    if not isinstance(value, dict):
        return value, {}, []
    own = {name: value[name] for name in ("source", "note") if name in value}
    held = {name: item for name, item in value.items() if name not in own}
    if own and set(held) == {"value"}:  # {"value": 0.9, "source": "assumed"}
        return held["value"], own, []
    nested: list[dict[str, Any]] = []
    for name, item in held.items():
        held[name], its, inside = _own_sources(item, f"{key}/{name}")
        nested += [{"key": f"{key}/{name}", "value": held[name], **its}] * bool(its) + inside
    return held, own, nested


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
            "Start here for the setup_id the other tools need; pi_create_setup makes one."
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


register(
    Tool(
        name="pi_power_tree",
        title="Read a power tree",
        description=(
            "A setup's power tree: rails, sources, converters, loads, and every fact with its source, keyed as pi_set_facts takes it. "
            "pi_readiness lists what is missing."
        ),
        input_schema=_object(
            {"project_id": _PROJECT_ID, "setup_id": _SETUP_ID,
             "under": {"type": "string", "minLength": 1, "description": "Only facts with this key prefix, such as loads/."}},
            ("project_id", "setup_id"),
        ),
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
            "Run a finished impedance or decoupling run again with other facts, such as a part's model or a load's step; the saved tree is "
            "unchanged. Returns the new run id. pi_try_capacitors swaps parts."
        ),
        input_schema=_object(
            {"project_id": _PROJECT_ID, "run_id": _RUN_ID, "facts": {"type": "object", "minProperties": 1, "description": "As pi_set_facts takes them."}},
            ("project_id", "run_id", "facts"),
        ),
        route=("post", "/api/v1/projects/{project_id}/sim/a0/runs/{run_id}/what-if"),
        args=lambda arguments: (
            {"project_id": arguments["project_id"], "run_id": arguments["run_id"]}, {}, {"facts": fact_entries(arguments["facts"], {})},
        ),
        annotations=write_annotations(),
        action="design",
    )
)


# Presenters bind to tools already registered.
presenter("pi_results")(_present_results)
presenter("pi_what_if")(_present_what_if)
