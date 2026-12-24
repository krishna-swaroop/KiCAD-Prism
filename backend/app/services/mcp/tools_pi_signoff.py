"""Power integrity sign-off tools: what is missing, entering a fact, the verdicts, the findings with their evidence, and
a decoupling what-if.

Like ``tools_pi`` each is a call, or a short sequence of calls, over the
Simulation Studio's own routes with the caller's token: an edit goes through the
same patch route and validation as the page, and a run through the same queue.
"""

from __future__ import annotations

import asyncio
import time
from typing import Any

from app.services.mcp import invoke
from app.services.mcp.registry import READ_ONLY_ANNOTATIONS, RouteRequest, Tool, presenter, register, write_annotations
from app.services.mcp.schema import object_schema as _object
from app.services.mcp.tools_pi import _PROJECT_ID, _RESULT, _RUN_ID, _SETUP, _SETUP_ID, _VIEWS, _etag, _link, _ok, _path, changes_text, readable

_READINESS = _SETUP + "/readiness"
_SIGNOFF = _SETUP + "/signoff"
_QUESTIONS = ["dc-drop", "impedance", "decoupling", "droop", "thermal", "converter-layout"]
_FACT_SOURCES = ["user", "datasheet", "measurement", "vendor-tool", "project", "component-db", "override", "assumed"]
_KIND_OF = {"dc-drop": "dc-drop", "impedance": "pi-ac", "decoupling": "decoupling", "droop": "pdn-transient", "thermal": "thermal",
            "converter-layout": "loop-inductance"}
#: How long the decoupling what-if waits for its score. The run works on a stored extraction, so it ends in seconds
#: once a worker takes it; a busy queue answers with the run id instead.
WAIT_SECONDS = 45.0
POLL_SECONDS = 1.0


def _setup_args(arguments: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    return {"project_id": arguments["project_id"], "setup_id": arguments["setup_id"]}, {}


def _setup_path(template: str, arguments: dict[str, Any]) -> str:
    return _path(template, project_id=str(arguments["project_id"]), setup_id=str(arguments["setup_id"]))


def _body(result: dict[str, Any], key: str) -> dict[str, Any] | None:
    """The route's answer, or ``None`` for a refusal the caller passes on."""

    structured = result.get("structuredContent")
    return structured if not result.get("isError") and isinstance(structured, dict) and key in structured else None


# ------------------------------------------------------------- readiness


def _present_readiness(arguments: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
    report = _body(result, "questions")
    if report is None:
        return result
    wanted = arguments.get("question")
    missing = [fact for fact in report["missing"] if not wanted or any(need["question"] == wanted for need in fact["needed_for"])]
    shaped: dict[str, Any] = {
        "setup_id": report["setup_id"],
        "revision": report["revision"],
        "questions": [
            {"question": item["question"], "status": item["status"],
             "blocked": " ".join(f"{subject['id']}" for subject in item["subjects"] if subject["status"] == "blocked")}
            for item in report["questions"] if not wanted or item["question"] == wanted
        ],
        "missing": [
            {
                "key": fact["key"], "message": fact["message"],
                "values": " ".join(f"{item['name']}[{item['unit']}]" if item.get("unit") else item["name"]
                                   for item in fact["fields"] if item["name"] != "source"),
                "for": " ".join(f"{need['question']}:{need['need']}" for need in fact["needed_for"]),
            }
            for fact in missing
        ],
        "unconfirmed": " ".join(report["unconfirmed"]),
    }
    return invoke.success_result(shaped)


register(
    Tool(
        name="pi_readiness",
        title="List what a PI setup lacks",
        description=(
            "Which questions a power tree can answer (DC drop, impedance, decoupling, droop, thermal, converter layout, sign-off) and every missing fact: "
            "its key and the values pi_set_fact takes. Also values marked assumed, to confirm."
        ),
        input_schema=_object(
            {"project_id": _PROJECT_ID, "setup_id": _SETUP_ID, "question": {"type": "string", "enum": [*_QUESTIONS, "sign-off"]}},
            ("project_id", "setup_id"),
        ),
        route=("get", _READINESS),
        args=_setup_args,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)


# --------------------------------------------------------------- set a fact


def _fill(node: Any, values: dict[str, Any], used: set[str]) -> Any:
    """``node`` with each ``null`` whose name is in ``values`` filled in."""

    if isinstance(node, dict):
        out = {}
        for name, child in node.items():
            if child is None and name in values:
                used.add(name)
                out[name] = values[name]
            else:
                out[name] = _fill(child, values, used)
        return out
    return [_fill(child, values, used) for child in node] if isinstance(node, list) else node


def _holes(node: Any, name: str = "") -> list[str]:
    if node is None:
        return [name]
    if isinstance(node, dict):
        return [hole for key, child in node.items() for hole in _holes(child, key)]
    return [hole for child in node for hole in _holes(child, name)] if isinstance(node, list) else []


def _escape(token: str) -> str:
    return token.replace("~", "~0").replace("/", "~1")


def missing_fact_patch(readiness: dict[str, Any], fact: dict[str, Any], values: dict[str, Any], source: str, note: str | None) -> list[dict[str, Any]]:
    """The patch that enters a missing fact, from the one readiness offers; ``ValueError`` names what is still open."""

    used: set[str] = set()
    operations = [dict(item) for item in readiness["prepare"]]
    given = {**values, "source": source}
    for item in fact["patch"]:
        value = item["value"]
        name = item["path"].rpartition("/")[2]
        if value is None and name in given:
            used.add(name)
            value = given[name]
        value = _fill(value, given, used)
        if note and item["path"].startswith("/provenance/"):
            value = {**value, "note": note}
        operations.append({**item, "value": value})
    if unknown := sorted(set(values) - used):
        raise ValueError(f"{fact['key']} does not take {', '.join(unknown)}; it takes {_takes(fact)}.")
    if left := sorted({hole for item in operations[len(readiness["prepare"]):] for hole in _holes(item["value"], item["path"].rpartition("/")[2])}):
        raise ValueError(f"{fact['key']} also needs {', '.join(left)}.")
    return operations


def _takes(fact: dict[str, Any]) -> str:
    return ", ".join(item["name"] for item in fact["fields"] if item["name"] != "source")


def stated_fact_patch(setup: dict[str, Any], key: str, values: dict[str, Any], source: str, note: str | None) -> list[dict[str, Any]]:
    """The patch that changes a fact the setup already states: its value at ``key``, and where the new one came from."""

    node: Any = setup
    path = ""
    tokens = key.split("/")
    for token in tokens[:-1]:
        if isinstance(node, list):
            position = next((index for index, item in enumerate(node) if isinstance(item, dict) and item.get("id") == token), None)
            node, path = (None, path) if position is None else (node[position], f"{path}/{position}")
        else:
            node, path = (node.get(token) if isinstance(node, dict) else None), f"{path}/{_escape(token)}"
        if node is None:
            break
    name = tokens[-1]
    if not isinstance(node, dict) or name not in node or len(tokens) < 2:
        raise ValueError(f"The setup states no {key}, and it is not missing either; pi_readiness and pi_power_tree list the facts.")
    if set(values) == {name}:
        value = values[name]
    elif isinstance(node[name], dict):
        value = {**node[name], **values}
    else:
        raise ValueError(f"{key} takes {name}.")
    operations: list[dict[str, Any]] = [{"op": "replace", "path": f"{path}/{_escape(name)}", "value": value}]
    if setup.get("provenance") is None:
        operations.append({"op": "add", "path": "/provenance", "value": {}})
    operations.append({"op": "add", "path": f"/provenance/{_escape(key)}", "value": {"source": source, **({"note": note} if note else {})}})
    return operations


async def pi_set_fact(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    """Enter or change one fact with its source, through the setup's patch route at the revision just read."""

    path = _setup_path(_SETUP, arguments)
    readiness, failed = _ok(*await request(app, "get", f"{path}/readiness", "", authorization, None))
    if failed:
        return failed
    key, values, source, note = str(arguments["key"]), arguments["values"], str(arguments["source"]), arguments.get("note")
    fact = next((item for item in readiness["missing"] if item["key"] == key), None)
    try:
        if fact is not None:
            operations = missing_fact_patch(readiness, fact, values, source, note)
        else:
            record, failed = _ok(*await request(app, "get", path, "", authorization, None))
            if failed:
                return failed
            operations = stated_fact_patch(record["setup"], key, values, source, note)
    except ValueError as exc:
        return invoke.error_result("fact-not-set", str(exc))
    record, failed = _ok(*await request(app, "patch", path, "", authorization, operations,  # type: ignore[arg-type]
                                        if_match=_etag(str(arguments["setup_id"]), readiness["revision"])))
    if failed:
        return failed
    return invoke.success_result({"setup_id": record["setup_id"], "revision": record["revision"], "key": key, "source": source})


register(
    Tool(
        name="pi_set_fact",
        title="Enter a fact on the power tree",
        description=(
            "Enter or change one power tree fact and say where it came from. Keys and value names come from pi_readiness, "
            "e.g. key loads/u7/step. Mark a guess as assumed; sign-off lists it."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "setup_id": _SETUP_ID,
                "key": {"type": "string", "minLength": 1, "description": "From pi_readiness, or a stated fact such as loads/u7/current_a."},
                "values": {"type": "object", "minProperties": 1, "description": 'E.g. {"amplitude_a":0.4,"rise_time_s":5e-9}, SI units unless pi_readiness says otherwise.'},
                "source": {"type": "string", "enum": _FACT_SOURCES, "description": "Part models take component-db, override or assumed; other facts the rest."},
                "note": {"type": "string", "minLength": 1, "maxLength": 500, "description": "Such as the datasheet page."},
            },
            ("project_id", "setup_id", "key", "values", "source"),
        ),
        route=("patch", _SETUP),
        args=lambda arguments: _setup_args(arguments),
        execute=pi_set_fact,
        annotations=write_annotations(),
        action="design",
    )
)


# --------------------------------------------------------------- sign-off


def _margin(check: dict[str, Any]) -> str | None:
    margin = check.get("margin")
    return f"{margin['value']:.4g} {margin['unit']}" + (f" ({margin['of']})" if margin.get("of") else "") if margin else None


def _present_signoff(arguments: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
    report = _body(result, "rows")
    if report is None:
        return result
    rail = arguments.get("rail")
    severities = [item["severity"] for item in report["findings"]]
    shaped: dict[str, Any] = {
        **{key: report.get(key) for key in ("setup_id", "name", "revision", "commit", "state", "counts")},
        "checks": [
            {"row": row["node"], "label": row["label"], "question": check["question"], "state": check["state"], "worst_margin": _margin(check),
             "reason": check.get("reason"), "finding": check.get("finding"), "run_id": check.get("run_id")}
            for row in report["rows"] if not rail or row.get("rail") == rail for check in row["checks"]
        ],
        "findings": {name: severities.count(name) for name in ("fail", "warn", "info")},
        "assumptions": [{**{key: item.get(key) for key in ("key", "label", "value", "note")}, "questions": " ".join(item["questions"])}
                        for item in report["assumptions"]],
        "missing": [item["key"] for item in report["missing"]],
        "not_covered": report["not_covered"],
    }
    if link := _link(str(arguments["project_id"]), "setup"):
        shaped["link"] = link
    return invoke.success_result(shaped)


register(
    Tool(
        name="pi_signoff",
        title="Read the PI sign-off report",
        description=(
            "Per rail, part and question: pass, fail, not_judged (a limit or fact is missing), not_run, stale, running or failed, "
            "with the worst margin and deciding finding. Also the assumptions it rests on."
        ),
        input_schema=_object(
            {"project_id": _PROJECT_ID, "setup_id": _SETUP_ID, "rail": {"type": "string", "minLength": 1, "description": "Only this rail and its parts."}},
            ("project_id", "setup_id"),
        ),
        route=("get", _SIGNOFF),
        args=_setup_args,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)


# --------------------------------------------------------------- findings


async def pi_findings(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    """The sign-off's findings, filtered: every question's, in one ranked list."""

    report, failed = _ok(*await request(app, "get", _setup_path(_SIGNOFF, arguments), "", authorization, None))
    if failed:
        return failed
    filters = {"rail": arguments.get("rail"), "load": arguments.get("load"), "severity": arguments.get("severity"),
               "question": arguments.get("check"), "run_id": arguments.get("run_id")}
    rows = [
        {key: item.get(key) for key in ("id", "severity", "question", "kind", "rail", "load", "margin_pct", "text", "stale")}
        for item in report["findings"] if all(not value or item.get(name) == value for name, value in filters.items())
    ]
    shaped: dict[str, Any] = {"setup_id": report["setup_id"], "findings": rows}
    if link := _link(str(arguments["project_id"]), "setup"):
        shaped["link"] = link
    return invoke.success_result(shaped)


register(
    Tool(
        name="pi_findings",
        title="List a PI setup's findings",
        description=(
            "Findings of the latest run of every analysis, worst first (fail, warn, info, then margin), filterable by rail, check, "
            "load or severity. pi_finding gives one's evidence."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "setup_id": _SETUP_ID,
                "rail": {"type": "string", "minLength": 1},
                "check": {"type": "string", "enum": _QUESTIONS},
                "load": {"type": "string", "minLength": 1},
                "severity": {"type": "string", "enum": ["fail", "warn", "info"]},
                "run_id": {"type": "string", "minLength": 1, "description": "Only this run's, if it is an analysis's latest."},
            },
            ("project_id", "setup_id"),
        ),
        route=("get", _SIGNOFF),
        args=_setup_args,
        execute=pi_findings,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)


def _evidence(summary: dict[str, Any], finding: dict[str, Any]) -> dict[str, Any]:
    """What the run measured where the finding is: its load, that load's drop budget, and the parts it names."""

    checks = summary.get("checks") or {}
    load, objects = finding.get("load"), set(finding.get("objects") or [])
    loads = checks.get("loads") or summary.get("loads") or []
    found: dict[str, Any] = {
        "load": next((item for item in loads if load and load in (item.get("load"), item.get("id"))), None),
        "budget": next((item.get("items") for item in checks.get("budgets") or [] if load and item.get("load") == load), None),
        "parts": [item for name in ("capacitors", "components") for item in summary.get(name) or [] if item.get("component") in objects][:15] or None,
        "loop": next((item for item in summary.get("converters") or [] if load and item.get("converter") == load and "loop" in item), None),
        "band": summary.get("band"), "extraction": summary.get("extraction"), "fit": summary.get("fit"),
        "energy_balance": summary.get("energy_balance"),
    }
    return {key: value for key, value in found.items() if value}


async def pi_finding(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    """One finding with its place, fixes and assumptions, and the run's own numbers behind it."""

    project_id = str(arguments["project_id"])
    report, failed = _ok(*await request(app, "get", _setup_path(_SIGNOFF, arguments), "", authorization, None))
    if failed:
        return failed
    finding = next((item for item in report["findings"] if item["id"] == arguments["finding_id"]), None)
    if finding is None:
        return invoke.error_result("no-such-finding", "The setup's latest runs have no finding with this id; pi_findings lists them.")
    shaped: dict[str, Any] = {key: value for key, value in finding.items() if value not in (None, [], False) and key != "key"}
    analysis = next((item for item in report["analyses"] if item["analysis_id"] == finding.get("analysis_id")), None)
    if analysis:
        shaped["run"] = {key: analysis.get(key) for key in ("run_id", "revision", "commit", "finished_at", "state")}
        if analysis["changed"]:
            shaped["changed_since_run"] = analysis["changed"]
    if finding.get("run_id"):
        path = _path(_RESULT, project_id=project_id, run_id=finding["run_id"])
        result, failed = _ok(*await request(app, "get", path, "", authorization, None))
        if failed:
            return failed
        shaped["evidence"] = _evidence(result.get("summary") or {}, finding)
    if link := _link(project_id, _VIEWS.get(_KIND_OF.get(finding["question"], ""), "setup")):
        shaped["link"] = link
    return invoke.success_result(readable(shaped))


register(
    Tool(
        name="pi_finding",
        title="Read one PI finding's evidence",
        description=(
            "One finding in full: where on the board, value against limit, ranked fixes with their effect, the assumptions it rests on, "
            "and what the run measured there (the load, its drop budget, the parts)."
        ),
        input_schema=_object(
            {"project_id": _PROJECT_ID, "setup_id": _SETUP_ID, "finding_id": {"type": "string", "minLength": 1, "description": "From pi_findings or pi_signoff."}},
            ("project_id", "setup_id", "finding_id"),
        ),
        route=("get", _SIGNOFF),
        args=_setup_args,
        execute=pi_finding,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)


# ------------------------------------------------------ decoupling what-if


async def _finished(app: Any, path: str, authorization: str, request: RouteRequest) -> tuple[dict[str, Any], dict[str, Any] | None]:
    """The run once it ended, or as it is when the wait is over."""

    deadline = time.monotonic() + WAIT_SECONDS
    while True:
        run, failed = _ok(*await request(app, "get", path, "", authorization, None))
        if failed or run["status"] in ("succeeded", "failed", "cancelled") or time.monotonic() >= deadline:
            return run or {}, failed
        await asyncio.sleep(POLL_SECONDS)


async def pi_try_capacitors(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    """Score capacitor changes against a finished decoupling run, on a copy of its setup."""

    project_id, run_id = str(arguments["project_id"]), str(arguments["run_id"])
    base = _path("/api/v1/projects/{project_id}/sim/a0/runs/{run_id}", project_id=project_id, run_id=run_id)
    parent, failed = _ok(*await request(app, "get", base, "", authorization, None))
    if failed:
        return failed
    setup, failed = _ok(*await request(app, "get", f"{base}/setup", "", authorization, None))
    if failed:
        return failed
    before, failed = _ok(*await request(app, "get", f"{base}/result", "", authorization, None))
    if failed:
        return failed
    position, analysis = next(((index, item) for index, item in enumerate(setup["analyses"]) if item["id"] == parent["analysis_id"]), (0, {}))
    if analysis.get("kind") != "decoupling":
        return invoke.error_result("not-decoupling", "The run is not a decoupling run; pi_list_runs shows each run's analysis.")
    settings = {**(analysis.get("settings") or {}), "changes": arguments["changes"]}
    child, failed = _ok(*await request(app, "post", f"{base}/what-if", "", authorization,
                                       {"operations": [{"op": "add", "path": f"/analyses/{position}/settings", "value": settings}]}))
    if failed:
        return failed
    child_path = _path("/api/v1/projects/{project_id}/sim/a0/runs/{run_id}", project_id=project_id, run_id=child["run_id"])
    run, failed = await _finished(app, child_path, authorization, request)
    if failed:
        return failed
    shaped: dict[str, Any] = {"run_id": child["run_id"], "parent_run_id": run_id, "status": run["status"],
                              "changes": changes_text(arguments["changes"]), "score_before": (before.get("summary") or {}).get("score")}
    if run["status"] == "succeeded":
        after, failed = _ok(*await request(app, "get", f"{child_path}/result", "", authorization, None))
        if failed:
            return failed
        summary = after.get("summary") or {}
        shaped |= {"score": summary.get("score"), "loads": summary.get("loads")}
    elif run["status"] in ("failed", "cancelled"):
        shaped["message"] = run.get("message")
    else:
        shaped["next"] = f"Still {run['status']}: pi_results(run_id={child['run_id']}) has the score when it is done."
    return invoke.success_result(readable(shaped))


register(
    Tool(
        name="pi_try_capacitors",
        title="Try capacitor changes",
        description=(
            "Score capacitor changes on a finished decoupling run: per site another library part, the model of another capacitor, "
            "or neither to remove it. The saved tree is unchanged. Returns the score before and after."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "run_id": {**_RUN_ID, "description": "A succeeded decoupling run, from pi_signoff or pi_list_runs."},
                "changes": {
                    "type": "array", "minItems": 1, "maxItems": 200,
                    "items": {
                        "type": "object", "additionalProperties": False, "required": ["site"],
                        "properties": {
                            "site": {"type": "string", "minLength": 1, "description": "Reference designator, e.g. C13."},
                            "part": {"type": "string", "minLength": 1, "description": "A library id from pi_power_tree."},
                            "like": {"type": "string", "minLength": 1, "description": "A capacitor whose model the site takes."},
                        },
                    },
                },
            },
            ("project_id", "run_id", "changes"),
        ),
        route=("post", "/api/v1/projects/{project_id}/sim/a0/runs/{run_id}/what-if"),
        args=lambda arguments: ({"project_id": arguments["project_id"], "run_id": arguments["run_id"]}, {}, {}),
        execute=pi_try_capacitors,
        annotations=write_annotations(),
        action="design",
    )
)

presenter("pi_readiness")(_present_readiness)
presenter("pi_signoff")(_present_signoff)
