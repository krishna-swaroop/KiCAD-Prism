"""Compact text for ``pi_power_tree`` and ``pi_signoff``: the elements, then the facts as ``pi_set_facts`` takes them.

A tree names hundreds of values, most of them the same for many parts. A row is
one set of values with its source, and every id that has it, so fourteen like
capacitors cost what one does and a row can be changed by copying its key.
"""

from __future__ import annotations

import json
import re
from typing import Any, Iterable, Iterator

from app.services.mcp import compact
from app.services.mcp.compact import Output, long_text
from app.sim_studio.board_facts import BOARD_ID, split_pin_ref

#: What the element tables say, or what only the canvas needs.
_STRUCTURE = {
    "rails": {"id", "net", "voltage_v", "inferred"}, "loads": {"id", "rail", "terminal", "component"},
    "converters": {"id", "component", "input_rail", "input_terminal", "output_source", "kind"},
    "library": {"id"}, "analyses": {"id", "kind", "rails", "loads", "vrm", "impedance", "dc"}, "targets": {"id", "load"}, "stimuli": {"id", "load"},
}
#: Points of a curve printed before it is only counted.
_POINTS = 6
_ID_BYTES = 2000


def unboarded(text: Any) -> str:
    """Names without the board they are on: a project has one."""

    return re.sub(rf"\b{BOARD_ID}:", "", str(text or ""))


def grouped(keys: Iterable[str]) -> str:
    """Fact keys with those that differ only in their id in one: ``loads/u7,u8/step``."""

    alike: dict[tuple[str, str], list[str]] = {}
    for key in keys:
        collection, _, rest = unboarded(key).partition("/")
        ident, slash, field = rest.partition("/")
        alike.setdefault((collection, field) if slash else (collection, ""), []).append(ident)
    return " ".join("/".join(filter(None, (collection, ",".join(idents), field))) for (collection, field), idents in alike.items())


def _brief(value: Any) -> Any:
    if isinstance(value, dict):
        return {key: _brief(item) for key, item in value.items() if item is not None}
    if isinstance(value, list):
        return f"{len(value)} points" if len(value) > _POINTS else [_brief(item) for item in value]
    return value


def _text(value: Any) -> str:
    return unboarded(re.sub(r'"([A-Za-z_]\w*)":', r"\1:", json.dumps(_brief(value), separators=(",", ":"), ensure_ascii=False, sort_keys=True)))


def _flat_model(model: dict[str, Any]) -> dict[str, Any]:
    """A model as ``pi_set_facts`` takes it: a capacitor's, a series part's or a one-phase supply's numbers without their nesting."""

    ac = dict(model.get("ac") or {})
    phases = ac.get("phases") or []
    if ac.get("kind") == "vrm" and len(phases) == 1:
        ac = {name: value for name, value in phases[0].items() if name != "percent"}
    elif ac.get("kind") in ("rlc", "series"):
        del ac["kind"]
    return {**ac, **(model.get("derating") or {})}


def _values(setup: dict[str, Any]) -> Iterator[tuple[str, str, dict[str, Any], str | None]]:
    """Every element's facts: its collection, id, values, and the source of a value nothing else says it of."""

    for collection, structure in _STRUCTURE.items():
        for item in setup.get(collection) or []:
            values = {name: value for name, value in item.items() if name not in structure and (name, value) != ("distribution", "uniform")}
            if collection == "library":
                values = {**{name: value for name, value in values.items() if name != "model"}, **_flat_model(values.get("model") or {})}
            yield collection, item.get("id") or item.get("load") or "", values, None
    for ref, facts in (setup.get("part_facts") or {}).items():
        yield "part_facts", ref, facts, None
    for ref, item in (setup.get("components") or {}).items():
        if flat := _flat_model(item.get("model") or {}):
            yield "components", ref, flat, item.get("source")
    yield "limits", "", setup.get("limits") or {}, None
    around = dict(setup.get("thermal_environment") or {})
    if around.get("top") and around.get("top") == around.get("bottom"):
        around = {"both": around.pop("top"), **{name: value for name, value in around.items() if name != "bottom"}}
    yield "thermal_environment", "", around, None


def fact_rows(setup: dict[str, Any]) -> list[tuple[str, str, str]]:
    """``(key, values, source)`` with every id that shares them in the key."""

    provenance = setup.get("provenance") or {}

    def source(*key: str) -> str | None:
        return (provenance.get("/".join(filter(None, key))) or {}).get("source")

    def inside(*key: str, own: str) -> str:
        """The source of a value held whole, with those of the values in it that came from elsewhere."""

        at = "/".join(filter(None, key)) + "/"
        others = [f"{name[len(at):]}:{item['source']}" for name, item in provenance.items() if name.startswith(at) and item.get("source") != own]
        return " ".join(filter(None, (own, *others)))

    alike: dict[tuple[str, str, str], list[str]] = {}
    for collection, ident, values, stated in _values(setup):
        whole = collection in ("components", "library", "thermal_environment")
        if whole:
            tail = "model" if collection == "components" else ""
            by_source = {inside(collection, ident, tail, own=source(collection, ident, tail) or stated or ""): values}
        else:
            by_source = {}
            for name, value in values.items():
                if collection == "loads" and name == "current_a" and not value and not source(collection, ident, name):
                    continue  # a placeholder, not a load that draws nothing
                nested = value.items() if collection == "rails" and name == "limits" and isinstance(value, dict) else [("", value)]
                for inner, part in nested:
                    held = by_source.setdefault(source(collection, ident, name, inner) or "", {})
                    if inner:
                        held.setdefault(name, {})[inner] = part
                    else:
                        held[name] = part
        for said, held in by_source.items():
            if held:
                alike.setdefault((collection, _text(held), said), []).append(unboarded(ident))
    rows = []
    for (collection, text, said), idents in alike.items():
        rows.append(("/".join(filter(None, (collection, ",".join(idents), "model" if collection == "components" else ""))), text, said))
    return rows


def _tree(arguments: dict[str, Any], record: dict[str, Any]) -> Output:
    setup, under = record["setup"], unboarded(arguments.get("under"))
    out = Output()
    if not under:
        out.scalar("revision", record.get("revision"))
        _elements(out, setup)
    rows = [row for row in fact_rows(setup) if row[0].startswith(under)]
    out.table("facts", ["key", "value", "source"], [[long_text(key, _ID_BYTES), long_text(value, _ID_BYTES), said] for key, value, said in rows], primary=True)
    out.more = "narrow with under"
    return out


def _elements(out: Output, setup: dict[str, Any]) -> None:
    terminals = {item["id"]: item for item in setup.get("terminals") or []}
    sources = {item["id"]: item for item in setup.get("sources") or []}
    converters = setup.get("converters") or []
    solved = {rail for item in setup.get("analyses") or [] if item.get("kind") == "dc-drop" for rail in item.get("rails") or []}

    def sense(item: dict[str, Any]) -> str | None:
        pins = (terminals.get(item.get("sense_terminal") or "") or {}).get("positive") or []
        return ",".join(dict.fromkeys(split_pin_ref(pin)[1] for pin in pins)) or None

    out.table("rails", ["id", "net", "V", "dc_drop"], [
        [rail["id"], unboarded(rail.get("net")), rail.get("voltage_v"), None if rail["id"] in solved else "no"] for rail in setup.get("rails") or []])
    outputs = {item.get("output_source") for item in converters}
    out.table("sources", ["id", "part", "rail", "sense"], [
        [item["id"], unboarded(item.get("component")), item.get("rail"), sense(item)] for item in sources.values() if item["id"] not in outputs])
    rows = []
    for item in converters:
        made = sources.get(item.get("output_source") or "") or {}
        rows.append([item["id"], unboarded(item.get("component")), item.get("kind"), item.get("input_rail"), made.get("rail"), sense(made)])
    out.table("converters", ["id", "part", "type", "in", "out", "sense"], rows)
    drawn: dict[str, list[str]] = {}
    for load in setup.get("loads") or []:
        part = unboarded(load.get("component"))
        # An id made from its part and rail says both.
        named = load["id"] if not part or load["id"] in (part.lower(), f"{part.lower()}-{load['rail']}") else f"{load['id']}={part}"
        drawn.setdefault(load["rail"], []).append(named)
    out.table("loads", ["rail", "ids"], [[rail, long_text(",".join(idents), _ID_BYTES)] for rail, idents in drawn.items()])
    out.scalar("analyses", long_text(" ".join(item["id"] for item in setup.get("analyses") or []), _ID_BYTES))


compact.renders("pi_power_tree", _tree)


# --------------------------------------------------------------- sign-off


def _verdict(check: dict[str, Any]) -> str:
    """``fail -0.012 V``: the state and the worst margin."""

    margin = check.get("margin")
    return check["state"] + (f" {margin['value']:.3g} {margin['unit']}" if margin else "")


def _signoff(arguments: dict[str, Any], report: dict[str, Any]) -> Output:
    """A row per element and a column per question; a question nothing has run for yet is only named."""

    rail, out = arguments.get("rail"), Output()
    rows = [row for row in report["rows"] if not rail or row.get("rail") == rail]
    questions = list(dict.fromkeys(check["question"] for row in rows for check in row["checks"]))
    idle = {name for name in questions if all(check["state"] in ("not_run", "off") for row in rows for check in row["checks"] if check["question"] == name)}
    shown = [name for name in questions if name not in idle]
    severities = [item["severity"] for item in report["findings"] if not rail or item.get("rail") == rail]
    out.scalar("state", report["state"]).scalar("revision", report["revision"])
    out.scalar("counts", " ".join(f"{state}:{count}" for state, count in report["counts"].items()))
    out.scalar("findings", " ".join(f"{name}:{severities.count(name)}" for name in ("fail", "warn", "info") if name in severities))
    out.scalar("not_run", " ".join(name for name in questions if name in idle))
    cells = [[row["node"], *("; ".join(_verdict(check) for check in row["checks"] if check["question"] == name) for name in shown)] for row in rows]
    out.table("checks", ["on", *shown], [row for row in cells if any(row[1:])] if shown else [], primary=True)
    why: dict[tuple[str, str], list[str]] = {}
    for row in rows:
        for check in row["checks"]:
            if check.get("reason") and check["state"] != "not_run":
                why.setdefault((check["reason"], check["question"]), []).append(row["node"])
    if why:
        out.table("why", ["question", "on", "reason"], [[name, long_text(" ".join(nodes), _ID_BYTES), unboarded(reason)] for (reason, name), nodes in why.items()])
    ran = [item for item in report["analyses"] if item.get("run_id") and (not rail or not item["rails"] or rail in item["rails"])]
    if ran:
        out.table("runs", ["analysis", "state", "run_id", "message"], [[item["analysis_id"], item["state"], item["run_id"], item.get("message")] for item in ran])
    if not rail:
        assumed = report["assumptions"]
        # What a verdict rests on; before there is one, how many is enough.
        out.scalar("assumed", (long_text(grouped(item["key"] for item in assumed), _ID_BYTES) if shown else len(assumed)) if assumed else None)
        out.scalar("missing", long_text(grouped(item["key"] for item in report["missing"]), _ID_BYTES) if report["missing"] else None)
        for note in report["not_covered"]:
            out.line(f"not covered: {note}")
    out.more = "narrow with rail"
    return out


compact.renders("pi_signoff", _signoff)
