"""Making a power tree and filling it in: a new setup from the netlist, the parts and nets it may use, its elements,
what it still lacks, and its facts.

An agent works here by part, net and fact key, never by JSON path or pad: the
Simulation Studio's own routes find the pads, keep the derived analyses in step
and refuse a list of edits as a whole. ``pi_readiness`` names the next facts to
find; ``pi_fact_guide`` says what each one means.

A tree takes many calls to fill in, so both ways are short: an edit is a line, facts are
one ``{key: value}`` map with one source, facts missing on many elements are one row, and
an answer never repeats what the call said.
"""

from __future__ import annotations

import json
import re
import shlex
from typing import Any, Iterable

from app.services.mcp import compact, invoke
from app.services.mcp.compact import Output, long_text
from app.services.mcp.registry import READ_ONLY_ANNOTATIONS, RouteRequest, Tool, register, write_annotations
from app.services.mcp.schema import object_schema as _object
from app.services.mcp.text_pi_tree import unboarded
from app.services.mcp.tools_pi import _PROJECT_ID, _SETUP, _SETUP_ID, _SETUPS, _link, _ok, _path, fact_entries
from app.services.mcp.tools_pi_signoff import _QUESTIONS, _setup_args

_TREE = "/api/v1/projects/{project_id}/sim/a0/power-tree"
_COMMIT = {"type": "string", "pattern": "^[0-9a-f]{40}$", "description": "Default newest."}
#: As the contract names them, the one a guess has last.
SOURCES = ["user", "datasheet", "measurement", "vendor-tool", "project", "assumed"]
_SOURCE = {"type": "string", "enum": SOURCES}
_NOTE = {"type": "string", "minLength": 1, "maxLength": 500}
NEEDS = ["answer", "verdict", "accuracy"]
_KINDS = ["rails", "sources", "converters", "loads"]
#: Facts readiness asks for that are entered in a longer form than its fields say.
_GUIDED = {"library": "library", "thermal_environment": "cooling"}


async def _posted(app: Any, arguments: dict[str, Any], tail: str, body: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    path = _path(_SETUP, project_id=str(arguments["project_id"]), setup_id=str(arguments["setup_id"])) + tail
    update, failed = _ok(*await request(app, "post", path, "", authorization, body))
    return failed or invoke.success_result(update)


def _statuses(questions: Iterable[tuple[str, str]]) -> str:
    """``ready:dc-drop,thermal blocked:droop``."""

    by_status: dict[str, list[str]] = {}
    for question, status in questions:
        by_status.setdefault(status, []).append(question)
    return " ".join(f"{status}:{','.join(names)}" for status, names in by_status.items())


def _problems(out: Output, problems: Iterable[str]) -> None:
    for problem in problems:
        out.line(f"problem: {unboarded(problem)}")


def _left(out: Output, update: dict[str, Any]) -> Output:
    """What an edit left: where each question stands, what is wrong now, and how much is missing."""

    if refused := update.get("refused"):
        out.table("refused", [], [[f"{long_text(key, 200)}: {unboarded(why)}"] for key, why in refused.items()])
    out.scalar("questions", _statuses((update.get("questions") or {}).items()))
    _problems(out, update.get("problems") or [])
    _overloads(out, update.get("overloads") or [])
    _warnings(out, update.get("warnings") or [])
    return _missing(out, update.get("missing") or {})


def _overloads(out: Output, messages: Iterable[str]) -> None:
    for message in messages:
        out.line(f"overload: {message}")


def _warnings(out: Output, messages: Iterable[str]) -> None:
    for message in messages:
        out.line(f"warning: {unboarded(message)}")


def _missing(out: Output, counts: dict[str, int]) -> Output:
    """``answer:3 accuracy:16``."""

    return out.scalar("missing", " ".join(f"{need}:{counts[need]}" for need in NEEDS if counts.get(need)) or 0)


# ------------------------------------------------------------- a new setup


async def pi_create_setup(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    """A setup with the tree the netlist proposes, and what it could not settle."""

    project_id = str(arguments["project_id"])
    seed = {"netlist": "inferred", "nothing": "blank"}[arguments.get("start_from") or "netlist"]
    body = {"kind": "dc-drop", "name": arguments["name"], "seed": seed, **({"commit": arguments["revision"]} if arguments.get("revision") else {})}
    record, failed = _ok(*await request(app, "post", _path(_SETUPS, project_id=project_id), "", authorization, body))
    if failed:
        return failed
    path = _path(_SETUP, project_id=project_id, setup_id=record["setup_id"])
    readiness, failed = _ok(*await request(app, "get", f"{path}/readiness", "", authorization, None))
    if failed:
        return failed
    layout, failed = _ok(*await request(app, "get", f"{path}/layout", "", authorization, None))
    setup = record["setup"]
    outputs = {item["output_source"] for item in setup.get("converters") or []}  # these come with their converter
    tree = {**setup, "sources": [item for item in setup.get("sources") or [] if item["id"] not in outputs]}
    warning_messages = {item["message"] for item in readiness.get("warnings") or []}
    return invoke.success_result({
        "setup_id": record["setup_id"], "revision": record["revision"], "link": _link(project_id, "setup"),
        "tree": {name: len(tree.get(name) or []) for name in _KINDS},
        "notes": [] if failed else [item["message"] for item in layout.get("notes") or []],
        "questions": {item["question"]: item["status"] for item in readiness["questions"]}, "missing": _counted(readiness["missing"]),
        "problems": list(dict.fromkeys(
            item["message"] for question in readiness["questions"] for item in question["problems"]
            if item["message"] not in warning_messages
        )),
        "warnings": [item["message"] for item in readiness.get("warnings") or []],
    })


register(
    Tool(
        name="pi_create_setup",
        title="Create a PI setup",
        description=(
            "Make a power integrity setup, its power tree read from the netlist. Lists what the netlist left unsettled. "
            "A project needs one setup: check pi_list_setups first."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "name": {"type": "string", "minLength": 1, "maxLength": 200},
                "start_from": {"type": "string", "enum": ["netlist", "nothing"], "default": "netlist"},
                "revision": _COMMIT,
            },
            ("project_id", "name"),
        ),
        route=("post", _SETUPS),
        args=lambda arguments: ({"project_id": arguments["project_id"]}, {}, {}),
        execute=pi_create_setup,
        annotations=write_annotations(),
        action="design",
    )
)


def _created(arguments: dict[str, Any], made: dict[str, Any]) -> Output:
    out = Output().scalar("setup_id", made.get("setup_id")).scalar("link", made.get("link"))
    out.scalar("tree", " ".join(f"{count} {name}" for name, count in (made.get("tree") or {}).items()))
    if notes := made.get("notes"):
        out.table("unsettled", [], [[unboarded(note)] for note in notes])
    return _left(out, made)


compact.renders("pi_create_setup", _created)


# ------------------------------------------------------ what the board offers

register(
    Tool(
        name="pi_power_candidates",
        title="Find power parts and nets",
        description=(
            "What the board offers a power tree: power nets, regulators with input and output, connectors that feed a rail, "
            "and the parts that draw from each net."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "kind": {"type": "string", "enum": _KINDS},
                "match": {"type": "string", "minLength": 1, "description": "Part, value or net containing this."},
                "revision": _COMMIT,
            },
            ("project_id",),
        ),
        route=("get", _TREE),
        args=lambda arguments: ({"project_id": arguments["project_id"]}, {"commit": arguments.get("revision")}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)


def _candidates(arguments: dict[str, Any], tree: dict[str, Any]) -> Output:
    out, wanted = Output(), str(arguments.get("match") or "").casefold()

    def rows(kind: str) -> list[dict[str, Any]]:
        return [row for row in (tree.get("candidates") or {}).get(kind) or []
                if any(wanted in str(row.get(name) or "").casefold() for name in ("component", "value", "part_number", "net", "input_net", "output_net"))]

    for kind in [arguments["kind"]] if arguments.get("kind") else _KINDS:
        if kind == "loads":
            by_net: dict[str, list[str]] = {}
            for row in rows(kind):
                by_net.setdefault(row["net"], []).append(" ".join(filter(None, (row["component"], row.get("value")))))
            out.table("loads", ["net", "parts"], [[net, long_text(", ".join(parts), 2000)] for net, parts in by_net.items()])
            continue
        columns = {"rails": ["net", "voltage_v", "reason"], "sources": ["component", "value", "part_number", "net", "reason"],
                   "converters": ["component", "value", "part_number", "input_net", "output_net", "kind"]}[kind]
        out.table(kind, [{"component": "part", "kind": "type", "reason": "why"}.get(name, name) for name in columns],
                  [[row.get(name) for name in columns] for row in rows(kind)])
    out.more = "narrow with kind or match"
    return out


compact.renders("pi_power_candidates", _candidates)


# ----------------------------------------------------------------- elements


_USAGE = {
    "add rail": "add rail NET [VOLTS] [dc=no]", "add source": "add source PART NET [sense=PART]", "add load": "add load PART NET",
    "add converter": "add converter PART INPUT_NET OUTPUT_NET [switching|linear] [sense=PART]",
    "change": "change ID name=value..., names " + ", ".join(sorted({"volts", "part", "net", "in", "out", "type", "sense", "dc"})), "remove": "remove ID",
}
_PLACES = {"add rail": ("net", "voltage_v"), "add source": ("part", "net"), "add load": ("part", "net"),
           "add converter": ("part", "input_net", "output_net", "type"), "change": ("element",), "remove": ("element",)}
_NEEDED = {"add rail": 1, "add source": 2, "add load": 2, "add converter": 3, "change": 1, "remove": 1}
_NAMED = {"volts": "voltage_v", "part": "part", "net": "net", "in": "input_net", "out": "output_net", "type": "type", "sense": "sense_at", "dc": "in_dc_drop"}


def edit_line(line: str) -> dict[str, Any]:
    """The change a line asks for, as the elements route takes it; ``ValueError`` with the line's form when it does not parse."""

    try:
        words = shlex.split(line)
    except ValueError as exc:
        raise ValueError(f"{line!r}: {exc}") from None
    form = " ".join(words[:2]) if words[:1] == ["add"] else "".join(words[:1])
    if form not in _PLACES:
        raise ValueError(f"{line!r} is none of: " + "; ".join(_USAGE.values()))
    change: dict[str, Any] = {"op": words[0], **({"kind": words[1]} if words[0] == "add" else {})}
    rest = words[len(form.split()):]
    placed = [word for word in rest if word.partition("=")[0] not in _NAMED or "=" not in word]
    if not _NEEDED[form] <= len(placed) <= len(_PLACES[form]):
        raise ValueError(f"{line!r}: write {_USAGE[form]}; quote a name with spaces")
    change.update(zip(_PLACES[form], placed))
    change.update((_NAMED[word.partition("=")[0]], word.partition("=")[2]) for word in rest if word not in placed)
    if "in_dc_drop" in change:
        change["in_dc_drop"] = change["in_dc_drop"] not in ("no", "false", "0")
    if "voltage_v" in change:
        try:
            change["voltage_v"] = float(change["voltage_v"].rstrip("vV"))
        except ValueError:
            raise ValueError(f"{line!r}: {change['voltage_v']!r} is not a voltage") from None
    return change


async def pi_edit_power_tree(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    said = {name: arguments[name] for name in ("source", "note") if arguments.get(name)}
    try:
        changes = [{**edit_line(line), **said} for line in arguments["changes"]]
    except ValueError as exc:
        return invoke.error_result("bad-line", str(exc))
    return await _posted(app, arguments, "/elements", {"changes": changes}, authorization, request)


register(
    Tool(
        name="pi_edit_power_tree",
        title="Edit a power tree's elements",
        description=(
            "Edit a power tree by part and net, all lines or none: add rail NET [VOLTS]; add source|load PART NET; "
            "add converter PART IN OUT [switching|linear]; change ID name=value; remove ID."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "setup_id": _SETUP_ID,
                "changes": {
                    "type": "array", "minItems": 1, "maxItems": 500, "items": {"type": "string", "maxLength": 500},
                    "description": "add load U7 +3V3; change converter:u5-3v3 sense=R12. Names: volts part net in out type sense dc=yes|no",
                },
                "source": {**_SOURCE, "default": "user"},
                "note": _NOTE,
            },
            ("project_id", "setup_id", "changes"),
        ),
        route=("post", _SETUP + "/elements"),
        args=lambda arguments: (*_setup_args(arguments), {}),
        execute=pi_edit_power_tree,
        annotations=write_annotations(),
        action="design",
    )
)


def _edited(arguments: dict[str, Any], update: dict[str, Any]) -> Output:
    """Only the ids the call could not know: those of new elements."""

    named = {re.split("[:/]", word)[-1] for line in arguments.get("changes") or [] if not line.startswith("add") for word in line.split()[1:2]}
    new = [node for node in update.get("changed") or [] if node.partition(":")[2] not in named]
    return _left(Output().scalar("added", long_text(" ".join(new), 4000) if new else None), update)


compact.renders("pi_edit_power_tree", _edited)


# ------------------------------------------------------------- what is missing

register(
    Tool(
        name="pi_readiness",
        title="List what a PI setup lacks",
        description=(
            "Which questions a power tree can answer, and every missing fact: its key, the value pi_set_facts takes, what for, and the ids that "
            "lack it, with their part numbers."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "setup_id": _SETUP_ID,
                "question": {"type": "string", "enum": [*_QUESTIONS, "sign-off"]},
                "need": {"type": "string", "enum": NEEDS, "description": "answer: can't run without; verdict: isn't judged; accuracy: less exact."},
                "under": {"type": "string", "minLength": 1, "description": "Key prefix, such as converters/u3."},
            },
            ("project_id", "setup_id"),
        ),
        route=("get", _SETUP + "/readiness"),
        args=_setup_args,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)


def _asks(fact: dict[str, Any]) -> str | None:
    """What ``pi_set_facts`` takes for a missing fact: nothing said for the number its key names, or an object's fields."""

    fields = [item["name"] for item in fact["fields"] if item["name"] != "source"]
    if fact["key"] in _GUIDED:
        return f"pi_fact_guide {_GUIDED[fact['key']]}"
    if not fields:
        return "accept"
    if fact["path"].endswith("/-") and not fact["path"].startswith("/rails"):
        return "pi_edit_power_tree"
    return None if fields == [fact["key"].rpartition("/")[2]] else "{" + ",".join(fields) + "}"


def _worst_need(fact: dict[str, Any], question: str | None) -> str:
    needs = {need["need"] for need in fact["needed_for"] if question in (None, need["question"])}
    return next((need for need in NEEDS if need in needs), NEEDS[-1])


def _counted(missing: Iterable[dict[str, Any]], question: str | None = None) -> dict[str, int]:
    worst = [_worst_need(fact, question) for fact in missing]
    return {need: worst.count(need) for need in NEEDS}


def _reasons(out: Output, questions: Iterable[dict[str, Any]]) -> None:
    """Where a question cannot be answered, or only in part, whatever facts are entered."""

    why: dict[tuple[str, str], dict[str, list[str]]] = {}
    for item in questions:
        for subject in item["subjects"]:
            if subject.get("reason") and item["status"] != "off" and item["question"] != "sign-off":
                why.setdefault((subject["reason"], subject["id"]), {}).setdefault(subject["status"], []).append(item["question"])
    if why:
        out.table("limited", ["on", "off", "why"], [
            [unboarded(ident), " ".join(by_status.get("off", [])), reason] for (reason, ident), by_status in why.items()])


_CHIP_SIZE = re.compile(r"[A-Z]+_(\d{4,5})_")


def _readiness(arguments: dict[str, Any], report: dict[str, Any]) -> Output:
    question, need, under = (arguments.get(name) for name in ("question", "need", "under"))
    under = unboarded(under)
    alike: dict[tuple[Any, ...], list[str]] = {}
    single: list[list[Any]] = []
    parts: dict[str, list[Any]] = {}
    counts = dict.fromkeys(NEEDS, 0)
    for fact in sorted(report["missing"], key=lambda item: NEEDS.index(_worst_need(item, question))):
        key, rank = unboarded(fact["key"]), _worst_need(fact, question)
        if not key.startswith(under) or need not in (None, rank) or question and all(item["question"] != question for item in fact["needed_for"]):
            continue
        counts[rank] += 1
        asks = _asks(fact)
        purpose = None if question else " ".join(dict.fromkeys(item["question"] for item in fact["needed_for"] if item["question"] != "sign-off"))
        collection, _, rest = key.partition("/")
        ident, _, field = rest.partition("/")
        if collection == "limits":  # one object of numbers, each named in full by its key
            alike.setdefault((rank, "limits/ID", asks, purpose), []).append(rest)
            continue
        if not field or asks == "accept" or fact["path"].endswith("/-"):
            single.append([rank, key, asks, purpose, None if asks and asks.startswith("pi_fact") else unboarded(fact["message"])])
            continue
        alike.setdefault((rank, f"{collection}/ID/{field}", asks, purpose), []).append(ident)
        if name := (report.get("parts") or {}).get((fact["refs"] or [""])[0]):
            like = name["count"] if name["count"] > 1 else None
            # A capacitor's size matters to its model; an IC's package is in its datasheet.
            size = _CHIP_SIZE.match(name["package"] or "")
            parts.setdefault(ident, [ident, name["part_number"], name["value"] if name["value"] != name["part_number"] else None,
                                     size[1] if size else None if name["part_number"] else name["package"], name["rail"], like])
    out = Output()
    listed = [item for item in report["questions"] if question in (None, item["question"])]
    out.scalar("questions", _statuses((item["question"], item["status"]) for item in listed))
    if question:
        out.scalar("blocked", " ".join(subject["id"] for item in listed for subject in item["subjects"] if subject["status"] == "blocked"))
    _reasons(out, listed)
    warns = report.get("warnings") or []
    warn_messages = {item["message"] for item in warns}
    _problems(out, dict.fromkeys(
        item["message"] for entry in listed for item in entry["problems"] if item["message"] not in warn_messages
    ))
    _overloads(out, (item["message"] for item in report.get("overloads") or []))
    if warns:
        out.table(
            "warnings", ["confirm", "edit", "what"],
            [[
                unboarded(item["confirm_key"]) if item.get("confirmable", True) and item.get("confirm_key") else None,
                unboarded(item["fact_key"]),
                unboarded(item["message"]),
            ] for item in warns],
        )
    _missing(out, counts)
    if alike:
        out.table("facts", ["need", "key", "value", "for", "ID"], [[*row, long_text(",".join(idents), 2000)] for row, idents in alike.items()])
    if single:
        out.table("others", ["need", "key", "value", "for", "what"], single)
    if parts:
        out.table("parts", ["ID", "part_number", "value", "package", "rail", "like"], list(parts.values()))
    out.scalar("assumed", len(report["unconfirmed"]) or None)
    out.more = "narrow with question, need or under"
    return out


compact.renders("pi_readiness", _readiness)


# --------------------------------------------------------------------- facts


async def pi_set_facts(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    said = {name: arguments[name] for name in ("source", "note") if arguments.get(name)}
    entries = fact_entries(arguments["facts"], said)
    return await _posted(app, arguments, "/facts", {"facts": entries}, authorization, request)


register(
    Tool(
        name="pi_set_facts",
        title="Enter facts on a power tree",
        description=(
            'Enter facts by key: {"loads/u7-3v3":{"current_a":0.4}}. Keys are in pi_readiness and pi_fact_guide. Answers with those refused. '
            "Never invent a value: a guess has source assumed, and sign-off lists it."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "setup_id": _SETUP_ID,
                "facts": {
                    "type": "object", "minProperties": 1, "maxProperties": 500,
                    "description": 'null removes; "accept" takes a proposal; loads/a,b/step sets several; {"value":1,"source":"user"} gives a value its own source',
                },
                "source": _SOURCE,
                "note": {**_NOTE, "description": "Such as datasheet and page."},
            },
            ("project_id", "setup_id", "facts", "source"),
        ),
        route=("post", _SETUP + "/facts"),
        args=lambda arguments: (*_setup_args(arguments), {}),
        execute=pi_set_facts,
        annotations=write_annotations(),
        action="design",
    )
)


def _entered(arguments: dict[str, Any], update: dict[str, Any]) -> Output:
    return _left(Output().scalar("set", len(update.get("changed") or [])), update)


compact.renders("pi_set_facts", _entered)

register(
    Tool(
        name="pi_fact_guide",
        title="Read what power tree facts mean",
        description=(
            "The facts pi_set_facts takes, by topic: meaning, unit and an example. Without topics, lists them."
        ),
        input_schema=_object({"topics": {"type": "array", "minItems": 1, "items": {"type": "string", "enum": [
            "rails", "loads", "converters", "parts", "models", "library", "limits", "cooling", "phases", "analyses", "sources"]}}}),
        route=("get", "/api/v1/sim/a0/facts"),
        args=lambda arguments: ({}, {}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)


def _guide(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    topics, out = structured.get("result") or [], Output()
    if not arguments.get("topics"):
        return out.table("topics", ["topic", "key", "about"], [[item["topic"], item["key"], item["about"]] for item in topics])
    for chosen in (item for item in topics if item["topic"] in arguments["topics"]):
        example = json.loads(chosen["example"])
        out.line(f"{chosen['key']}: {chosen['about']}")
        out.line("facts: " + json.dumps({example["key"]: example["value"]}, separators=(",", ":"), ensure_ascii=False))
        out.table(chosen["topic"], ["name", "unit", "meaning"], [[item["name"], item.get("unit"), long_text(item["meaning"], 600)] for item in chosen["fields"]])
    return out


compact.renders("pi_fact_guide", _guide)
