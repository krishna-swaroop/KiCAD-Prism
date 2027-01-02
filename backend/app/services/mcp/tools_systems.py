"""The System Builder tools, listed only while ``PRISM_SYSTEMS_ENABLED`` is on.

An agent reads a system, plans a batch of ops, tries it with ``dry_run`` and then
applies it with the ``etag`` it read, so a batch planned on an older read is
refused. Edits save the working copy; only ``export_system`` makes a revision.
"""

from __future__ import annotations

import json
from typing import Any, Callable
from urllib.parse import quote

from app.core import preconditions
from app.services.mcp import compact, invoke
from app.services.mcp.compact import Output, Spec, items
from app.services.mcp.registry import READ_ONLY_ANNOTATIONS, RouteRequest, Tool, register, write_annotations
from app.services.mcp.schema import object_schema as _object

_SYSTEMS = "/api/v1/systems"
_SYSTEM = _SYSTEMS + "/{system_id}"
_SYSTEM_ID = {"type": "string", "minLength": 1}
_ETAG = {"type": "string", "minLength": 1, "description": "As printed by the read this is based on."}


def _path(arguments: dict[str, Any], suffix: str = "") -> str:
    return f"{_SYSTEMS}/{quote(str(arguments['system_id']), safe='')}{suffix}"


def _if_match(arguments: dict[str, Any]) -> str:
    return '"' + str(arguments["etag"]).strip().strip('"') + '"'


def _answer(status: int, raw: bytes, done: dict[str, Any] | None = None) -> dict[str, Any]:
    if not 200 <= status < 300:
        return invoke.route_error(status, raw)
    return invoke.success_result(json.loads(raw) if raw else done or {})


def _read(name: str, title: str, description: str, route: str, properties: dict[str, Any] | None = None,
          required: tuple[str, ...] = (), path: tuple[str, ...] = ("system_id",)) -> None:
    def args(arguments: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
        return {k: arguments[k] for k in path}, {k: v for k, v in arguments.items() if k not in path}

    register(Tool(name=name, title=title, description=description, input_schema=_object(properties or {}, required),
                  route=("get", route), args=args, annotations=dict(READ_ONLY_ANNOTATIONS)))


# ---------------------------------------------------------------- reads

_read("list_systems", "List systems", "List the System Builder systems you can see.", _SYSTEMS, path=())
_read("get_system", "Read a system",
      "A system's working copy: its boards, devices and packages with their pinned sources, connections, sub-ports, "
      "exports, harnesses and accepted findings.", _SYSTEM, {"system_id": _SYSTEM_ID}, ("system_id",))
_read("get_system_view", "Derive a system's view",
      "What a system's connections give: each one's pin map and status, nets across boards, suggested mates, exports, "
      "harnesses and findings. Name an occurrence, connection or net for its pins, or a harness for its wires, the ones it "
      "could add, and its BOM.", _SYSTEM + "/view",
      {"system_id": _SYSTEM_ID, "occurrence": {"type": "string"}, "connection": {"type": "string"},
       "harness": {"type": "string"},
       "net": {"type": "string", "description": "A system net's id or name."},
       "severity": {"type": "string", "enum": ["error", "warning", "info"], "description": "Findings this severe or worse."}},
      ("system_id",))
_read("search_system_nets", "Find nets in a system",
      "Nets by their name on any board, packages included, by connector and pin, or by wire number. Nets that only "
      "share a name are separate rows. Each gives the `at` and `net`, or `item`, trace_system_net takes.", _SYSTEM + "/nets",
      {"system_id": _SYSTEM_ID, "q": {"type": "string", "minLength": 1, "maxLength": 200,
                                      "description": "Part of a net or pin name, `J4 12`, a wire `H1-W7` or a patch connector pin `PC1 12`."},
       "limit": {"type": "integer", "minimum": 1, "maximum": 200}}, ("system_id", "q"))
_read("trace_system_net", "Follow a net through a system",
      "Every board a net reaches across mates and links, packages included: the pins, chips and net name on each, how it "
      "was reached and why each open pin stops. Stops at series parts; pass their id in `through` to go on.",
      _SYSTEM + "/trace",
      {"system_id": _SYSTEM_ID, "at": {"type": "string", "description": "Occurrence id, or `package/board`. Leave out with a top-level `item`."},
       "item": {"type": "string", "description": "A wire `h1/w7` or patch connector pin `pc1/12`, instead of a net or pin."},
       "net": {"type": "string"}, "conn": {"type": "string", "description": "With `pin`, instead of `net`."},
       "pin": {"type": "string"}, "through": {"type": "array", "items": {"type": "string"}, "maxItems": 100}},
      ("system_id",))
_read("get_system_scene", "Read where a system's boards sit",
      "Each board's and part's place in 3D, contents of packages included: position in mm, rotation as a quaternion, its "
      "own size, and whether a mate, a person or CAD put it there. Move one with a set-poses op.", _SYSTEM + "/scene",
      {"system_id": _SYSTEM_ID}, ("system_id",))
_read("get_system_changes", "Review a system's changes",
      "Occurrences with a newer source: what changes in their connectors, the connections it touches, and the `to` an "
      "accept-change op takes.", _SYSTEM + "/changes",
      {"system_id": _SYSTEM_ID, "occurrence": {"type": "string"}}, ("system_id",))
_read("list_system_parts", "List a placed board's parts",
      "Every part with pins on a board occurrence. Naming one in an op makes it a connector of the system.",
      _SYSTEM + "/occurrences/{occurrence_id}/parts",
      {"system_id": _SYSTEM_ID, "occurrence_id": {"type": "string", "minLength": 1}}, ("system_id", "occurrence_id"),
      path=("system_id", "occurrence_id"))
_read("list_system_revisions", "List a system's revisions",
      "A system's exported versions, newest first. A parent system places one of these.", _SYSTEM + "/revisions",
      {"system_id": _SYSTEM_ID}, ("system_id",))
_read("search_system_addables", "Search what a system can place",
      "Projects, ready devices and system revisions by name, each with the `source` an add-occurrence op takes.",
      _SYSTEMS + "/addables",
      {"q": {"type": "string", "maxLength": 200, "description": "Text to match; empty lists everything."},
       "system": {"type": "string", "description": "The one being edited; leaves out what would contain it."},
       "limit": {"type": "integer", "minimum": 1, "maximum": 100, "description": "Per kind."}}, path=())

_PART = "/api/v1/catalog/components/{component_id}"
_COMPONENT_ID = {"type": "string", "minLength": 1}
_read("list_catalog_mates", "List the parts a part mates with",
      "The catalog parts a connector mates with, and how: mated gap, tolerance, key relation and pin map.",
      _PART + "/mates-with", {"component_id": _COMPONENT_ID}, ("component_id",), path=("component_id",))
_read("list_catalog_footprint_datums", "List a part's datums per footprint",
      "A connector's mating datum per footprint; each replaces the part's own datum for that footprint.",
      _PART + "/footprint-datums", {"component_id": _COMPONENT_ID}, ("component_id",), path=("component_id",))

_read("get_catalog_device", "Read a bought-out device",
      "A device's connectors, pins, mating parts and positions, and what is still missing. A system can place it once it is released.",
      _PART + "/device-interface", {"component_id": _COMPONENT_ID}, ("component_id",), path=("component_id",))

# ---------------------------------------------------------------- writes


async def _create(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    body = {"name": arguments["name"], "folderId": arguments.get("folder_id")}
    return _answer(*await request(app, "post", _SYSTEMS, "", authorization, body))


async def _apply(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    body = {"ops": arguments["ops"], "dryRun": bool(arguments.get("dry_run"))}
    return _answer(*await request(app, "post", _path(arguments, "/ops"), "", authorization, body,
                                  if_match=_if_match(arguments)))


async def _export(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    return _answer(*await request(app, "post", _path(arguments, "/revisions"), "", authorization,
                                  {"label": arguments.get("label", "")}, if_match=_if_match(arguments)))


async def _delete(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    status, raw = await request(app, "delete", _path(arguments), "", authorization, None, if_match=_if_match(arguments))
    return _answer(status, raw, {"deleted": arguments["system_id"]})


def _write(name: str, title: str, description: str, route: tuple[str, str], properties: dict[str, Any],
           required: tuple[str, ...], execute: Any, *, destructive: bool = False, idempotent: bool = False) -> None:
    register(Tool(name=name, title=title, description=description, input_schema=_object(properties, required), route=route,
                  args=lambda arguments: ({k: v for k, v in arguments.items() if f"{{{k}}}" in route[1]}, {}), execute=execute,
                  annotations=write_annotations(destructive=destructive, idempotent=idempotent), action="design"))


_write("create_system", "Create a system", "Create an empty System Builder system.", ("post", _SYSTEMS),
       {"name": {"type": "string", "minLength": 1, "maxLength": 120}, "folder_id": {"type": "string"}}, ("name",), _create)
_write("apply_system_ops", "Edit a system",
       "Apply a batch of ops to a system's working copy, all or nothing. With `dry_run`, returns the findings it raises "
       "and clears and saves nothing. Never makes a revision.", ("post", _SYSTEM + "/ops"),
       {"system_id": _SYSTEM_ID, "etag": _ETAG,
        "ops": {"type": "array", "minItems": 1, "maxItems": 500, "items": {"type": "object"},
                "description": "Each `{op, …}`; describe_system_ops gives them and their fields."},
        "dry_run": {"type": "boolean"}}, ("system_id", "etag", "ops"), _apply)
_write("export_system", "Export a system",
       "Freeze a system's working copy as its next revision. Unchanged, it returns the latest one. Refused, with the "
       "blockers, while a board is pending or an error is open.", ("post", _SYSTEM + "/revisions"),
       {"system_id": _SYSTEM_ID, "etag": _ETAG, "label": {"type": "string", "maxLength": 200}}, ("system_id", "etag"),
       _export, idempotent=True)
_write("delete_system", "Delete a system", "Delete a system that no other system places.", ("delete", _SYSTEM),
       {"system_id": _SYSTEM_ID, "etag": _ETAG}, ("system_id", "etag"), _delete, destructive=True)

_PAIR = {
    "matedGapMm": {"type": ["number", "null"], "description": "Signed distance between the datums when mated, mm."},
    "matedGapTolMm": {"type": ["number", "null"], "minimum": 0, "description": "Allowed deviation, mm."},
    "keyRelation": {"type": ["string", "null"], "enum": ["aligned", "opposite", "either", None]},
    "pinMap": {"type": ["object", "null"], "additionalProperties": {"type": "string"},
               "description": "This part's pin to the partner's, replacing the map from geometry."},
}
_DATUM = {"type": ["object", "null"], "required": ["origin", "normal", "key"], "additionalProperties": False, "properties": {
    "origin": {"type": "string", "description": "`x y z` in mm, KiCad's Y down."},
    "normal": {"type": "string", "description": "Mating direction, such as +Z."},
    "key": {"type": "string", "description": "Long axis towards pin 1."}}}

register(Tool(
    name="set_catalog_pair", title="Set how two parts mate",
    description="Record how two connectors mate, pairing them if needed. Omitted fields stay; null clears one. Take "
                "values from the datasheets, never an estimate.",
    input_schema=_object({"component_id": _COMPONENT_ID, "other_id": {"type": "string", "minLength": 1}, **_PAIR},
                         ("component_id", "other_id")),
    route=("patch", _PART + "/mates-with/{other_id}"),
    args=lambda a: ({"component_id": a["component_id"], "other_id": a["other_id"]}, {}, {k: a[k] for k in _PAIR if k in a}),
    annotations=write_annotations(idempotent=True), action="catalog_write"))
register(Tool(
    name="set_catalog_footprint_datums", title="Set a part's datums per footprint",
    description="Set a connector's mating datum for each footprint given; null removes one, others stay. Take values from "
                "the footprint and datasheet, never an estimate.",
    input_schema=_object({"component_id": _COMPONENT_ID, "datums": {
        "type": "object", "minProperties": 1, "additionalProperties": _DATUM,
        "description": "Keyed by `Lib:Name` as the board names it, or the name alone."}}, ("component_id", "datums")),
    route=("patch", _PART + "/footprint-datums"),
    args=lambda a: ({"component_id": a["component_id"]}, {}, {"datums": a["datums"]}),
    annotations=write_annotations(idempotent=True), action="catalog_write"))

_POINT = {"type": "array", "items": {"type": "number"}, "minItems": 3, "maxItems": 3}
_MPNS = {"type": "array", "items": {"type": "string"}}
_CONNECTORS = {"type": "array", "maxItems": 200, "description": "All of them; one left out is taken away.", "items": {
    "type": "object", "required": ["name"], "additionalProperties": False, "properties": {
        "name": {"type": "string", "description": "As the ICD names it, such as J1."},
        "part": {"type": "string", "description": "The connector's own part number."},
        "matingParts": {**_MPNS, "description": "What plugs into it, preferred first."},
        "contacts": {**_MPNS, "description": "Contacts the mating part takes, one per wire size."},
        "backshell": {"type": "string"},
        "at": {"type": "object", "required": ["pointMm", "normal"], "additionalProperties": False, "properties": {
            "pointMm": {**_POINT, "description": "In the 3D model's frame, mm, Z up."},
            "normal": {**_POINT, "description": "The way it faces."},
            "key": {**_POINT, "description": "Towards pin 1, across `normal`."}}},
        "pins": {"type": "array", "items": {"type": "object", "required": ["number"], "additionalProperties": False,
                                            "properties": {
            "number": {"type": "string"}, "name": {"type": "string"},
            "joined": {"type": "string", "description": "A label; the device's pins that share one are connected inside it."},
            "noConnect": {"type": "boolean", "description": "The ICD says to leave it open."}}}}}}}
_DEVICE = {"manufacturer": {"type": "string", "minLength": 1}, "mpn": {"type": "string", "minLength": 1},
           "description": {"type": "string", "minLength": 1}, "name": {"type": "string"},
           "datasheet_url": {"type": "string", "description": "Where its ICD is."}}


async def _write_device(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    path = f"/api/v1/catalog/devices/{quote(str(arguments['component_id']), safe='')}"
    return _answer(*await request(app, "put", path, "", authorization, {"connectors": arguments["connectors"]},
                                  if_match=preconditions.etag("component", arguments["component_id"], arguments["revision_id"])))


register(Tool(
    name="create_catalog_device", title="Create a bought-out device",
    description="Draft a unit known by its ICD, not a KiCad symbol. Then write_catalog_device its connectors and "
                "attach_catalog_asset its STEP file.",
    input_schema=_object(_DEVICE, ("manufacturer", "mpn", "description")), route=("post", "/api/v1/catalog/devices"),
    args=lambda a: ({}, {}, dict(a)), annotations=write_annotations(), action="catalog_write"))
register(Tool(
    name="write_catalog_device", title="Write a device's connectors",
    description="Set a device's connectors in a new draft revision. Take values from its ICD, never an estimate; leave out what it "
                "does not say.",
    input_schema=_object({"component_id": _COMPONENT_ID, "revision_id": {
        "type": "string", "minLength": 1, "description": "The revision this is based on; refused if it is no longer the latest."},
        "connectors": _CONNECTORS}, ("component_id", "revision_id", "connectors")),
    route=("put", "/api/v1/catalog/devices/{component_id}"), args=lambda a: ({"component_id": a["component_id"]}, {}),
    execute=_write_device, annotations=write_annotations(idempotent=True), action="catalog_write"))

# ---------------------------------------------------------------- compact text


def _z_up(values: list[float] | None) -> str | None:
    """A datum's vector, which has KiCad's Y down, as a device's connectors are written."""
    return _numbers([values[0], -values[1] + 0.0, values[2]]) if values else None


def _device(arguments: dict[str, Any], read: dict[str, Any]) -> Output:
    out = Output()
    out.scalars({"component_id": read["componentId"], "revision_id": read["revisionId"], "is_device": read["isDevice"]})
    connectors = (read.get("interface") or {}).get("connectors") or []
    out.table("connectors", ["name", "part", "matingParts", "contacts", "backshell", "pointMm", "normal", "key"], [
        [c["name"], c.get("part"), " ".join(c.get("matingParts") or []), " ".join(c.get("contacts") or []), c.get("backshell"),
         *(_z_up((c.get("datum") or {}).get(k)) for k in ("origin", "normal", "key"))] for c in connectors])
    out.table("pins", ["connector", "number", "name", "joined", "noConnect"], [
        [c["name"], p["pin"], p.get("name"), p.get("joined"), p.get("type") == "no_connect" or None] for c in connectors for p in c.get("pins") or []])
    return out.table("findings", ["severity", "code", "connector", "message"], [
        [f["severity"], f["code"], f.get("connector"), f["message"]] for f in read.get("findings") or []])


def _device_saved(arguments: dict[str, Any], component: dict[str, Any]) -> Output:
    out = Output()
    out.scalars({"component_id": component["id"], "revision_id": component["revision_id"], "revision": component.get("revision"),
                 "stage": component.get("workflow_stage"),
                 "connectors": len((component.get("interface") or {}).get("connectors") or [])})
    return out


def _end(end: dict[str, Any] | None) -> str:
    return f"{end['occ']}/{end['conn']}" if end else ""


def _source(source: dict[str, Any] | None) -> str:
    return " ".join(f"{k}={v}" for k, v in (source or {}).items() if v not in (None, False))


def _head(out: Output, system: dict[str, Any]) -> None:
    latest = system.get("latestRevision") or {}
    out.scalars({"id": system.get("id"), "name": system.get("name"), "etag": system.get("etag"),
                 "latest_revision": latest.get("number"), "unexported_changes": system.get("unexportedChanges")})


def _list(arguments: dict[str, Any], page: dict[str, Any]) -> Output:
    return Output().table("systems", ["id", "name", "latest_revision", "unexported_changes"], [
        [s["id"], s["name"], (s.get("latestRevision") or {}).get("number"), 1 if s.get("unexportedChanges") else None]
        for s in page.get("items") or []])


def _mapping(mapping: Any) -> Any:
    return json.dumps(mapping, separators=(",", ":")) if isinstance(mapping, (dict, list)) else mapping


def _document(out: Output, document: dict[str, Any]) -> None:
    out.table("occurrences", ["id", "name", "kind", "source"], [
        [o.get("id"), o.get("name"), o.get("kind"), _source(o.get("source"))] for o in document.get("occurrences") or []])
    out.table("connections", ["id", "kind", "a", "b", "mapping"], [
        [c.get("id"), c.get("kind"), _end(c.get("a")), _end(c.get("b")), _mapping(c.get("mapping"))]
        for c in document.get("connections") or []])
    out.table("subports", ["id", "name", "connector", "pins"], [
        [s.get("id"), s.get("name"), f"{s.get('occ')}/{s.get('conn')}", items(s.get("pins") or [])]
        for s in document.get("subports") or []])
    out.table("exports", ["id", "name", "end"], [
        [e.get("id"), e.get("name"), _end(e.get("end"))] for e in document.get("exports") or []])
    if document.get("patches"):
        out.table("patches", ["id", "name", "pins", "used"], [
            [p.get("id"), p.get("name"), p.get("pinCount"), len(p.get("pins") or {})] for p in document["patches"]])
    numbered, number = _numbers_of(document.get("harnesses"))
    out.table("harnesses", ["id", "name", *numbered, "links", "ends", "wires"], [
        [h.get("id"), h.get("name"), *number(h), items(_carried(k) for k in h.get("links") or []), len(h.get("ends") or []), len(h.get("wires") or [])]
        for h in document.get("harnesses") or []])
    out.table("accepted_findings", ["key", "note"], [
        [f.get("key"), f.get("note")] for f in document.get("acceptedFindings") or []])


def _system(arguments: dict[str, Any], system: dict[str, Any]) -> Output:
    out = Output()
    _head(out, system)
    _document(out, system.get("document") or {})
    return out


def _findings(out: Output, name: str, found: list[dict[str, Any]]) -> None:
    out.table(name, ["severity", "key", "message", "accepted"], [
        [f.get("severity"), f.get("key"), f.get("message"), 1 if f.get("accepted") else None] for f in found])


def _at(end: dict[str, Any]) -> str:
    return ".".join(filter(None, [end.get("at"), end.get("cavity") or end.get("land")]))


def _numbers_of(harnesses: list[dict[str, Any]] | None) -> tuple[list[str], Callable[[dict[str, Any]], list[Any]]]:
    """The columns for the harnesses' own part numbers, when one has any, and how to read them."""
    keys = {"part_number": "partNumber", "part_revision": "partRevision"}
    shown = [name for name, key in keys.items() if any(h.get(key) for h in harnesses or [])]
    return shown, lambda h: [h.get(keys[name]) for name in shown]


def _carried(link: dict[str, Any]) -> str:
    """`l1`, or `l1:pc1>` for a link carried only from pc1 on."""
    way = f":{link.get('from') or ''}>{link.get('to') or ''}" if link.get("from") or link.get("to") else ""
    return f"{link['link']}{way}"


def _harness(out: Output, harness: dict[str, Any]) -> None:
    """One harness in full: what a wire op names, and what each item takes."""
    out.table("ends", ["id", "kind", "mates", "part", "label"], [
        [e.get("id"), e.get("kind"), f"{e['occ']}/{e['conn']}" if e.get("conn") else ":".join(filter(None, [e.get("patch"), e.get("half")])) or None, e.get("part"), e.get("label")]
        for e in harness.get("ends") or []])
    out.table("nodes", ["id", "kind", "part", "value", "label"], [
        [n.get("id"), n.get("kind"), n.get("part"), n.get("value"), n.get("label")] for n in harness.get("nodes") or []])
    wires = harness.get("wires") or []
    sizes = [("awg", "gauge")] + ([("mm2", "sizeMm2")] if any(w.get("sizeMm2") for w in wires) else [])
    out.table("wires", ["id", "a", "b", "signal", *(name for name, _ in sizes), "color", "cut_mm", "group"], [
        [w.get("id"), _at(w["a"]), _at(w["b"]), w.get("signal"), *(w.get(key) for _, key in sizes),
         "/".join(filter(None, [w.get("color"), w.get("stripe")])) or None, w.get("cutMm"), w.get("cable") or w.get("twist")]
        for w in wires])
    out.table("bundles", ["id", "a", "b", "length_mm", "diameter_mm", "min_bend_mm", "wires"], [
        [b.get("id"), b.get("a"), b.get("b"), b.get("lengthMm"), b.get("diameterMm"), b.get("minBendMm"), len(b.get("wires") or [])]
        for b in harness.get("bundles") or []])
    out.table("cables", ["id", "kind", "part", "shielded", "cut_mm", "wires"], [
        [c.get("id"), c.get("kind"), c.get("part"), 1 if c.get("shielded") else None, c.get("cutMm"), items(c.get("wires") or [])]
        for c in harness.get("cables") or []])
    out.table("proposed_wires", ["a", "b", "link", "basis", "signal"], [
        [_at(p["a"]), _at(p["b"]), p.get("link"), p.get("basis"), p.get("signal")] for p in harness.get("proposed") or []])
    out.table("bom", ["kind", "mpn", "description", "quantity", "length_mm", "unknown_lengths", "items"], [
        [b.get("kind"), b.get("mpn"), b.get("description"), b.get("quantity"), b.get("lengthMm"), b.get("unknownLengths") or None,
         items(b.get("items") or [])] for b in harness.get("bom") or []])


def _faces(connection: dict[str, Any]) -> str | None:
    """The sides a mate takes of its stack-through connectors: ``top:bottom``, with nothing for an ordinary one."""
    faces = connection.get("faces") or {}
    return f"{faces.get('a') or ''}:{faces.get('b') or ''}" if faces else None


def _view(arguments: dict[str, Any], view: dict[str, Any]) -> Output:
    out = Output(more="get_system_view(occurrence= / connection= / harness= / net= / severity=)")
    out.scalars({"etag": view.get("etag"), "status": view.get("status"), "retry_after_s": view.get("retryAfterSeconds")})
    out.table("occurrences", ["id", "name", "kind", "status", "connectors"], [
        [o.get("id"), o.get("name"), o.get("kind"), o.get("status"), items(c.get("name") for c in o.get("connectors") or [])]
        for o in view.get("occurrences") or []])
    out.table("connections", ["id", "kind", "a", "b", "status", "basis", "pins", "wired", "through", "test", "unpaired", "faces", "gap_mm"], [
        [c.get("id"), c.get("kind"), _end(c.get("a")), _end(c.get("b")), c.get("status"), c.get("basis"),
         len(c.get("pins") or []), c.get("wired") if c.get("kind") == "link" else None,
         items(f"{t['patch']}:{t['half']}" for t in c.get("through") or []), 1 if c.get("testOnly") else None, len(c.get("unpaired") or []) or None, _faces(c), c.get("gapMm")] for c in view.get("connections") or []])
    if arguments.get("connection"):
        out.table("pins", ["connection", "a", "a_net", "b", "b_net", "net"], [
            [c.get("id"), p["a"].get("number"), p["a"].get("net"), p["b"].get("number"), p["b"].get("net"), p.get("net")]
            for c in view.get("connections") or [] for p in c.get("pins") or []])
    if arguments.get("occurrence"):
        out.table("connector_pins", ["connector", "pin", "name", "net"], [
            [f"{o.get('id')}/{c.get('name')}", p.get("number"), p.get("name"), p.get("net")]
            for o in view.get("occurrences") or [] if o.get("id") == arguments["occurrence"]
            for c in o.get("connectors") or [] for p in c.get("pins") or []])
    out.table("exports", ["id", "name", "end", "pins"], [
        [e.get("id"), e.get("name"), _end(e.get("end")), len(e.get("pins") or [])] for e in view.get("exports") or []])
    if view.get("harnesses"):
        numbered, number = _numbers_of(view["harnesses"])
        out.table("harnesses", ["id", "name", *numbered, "links", "wires", "proposed"], [
            [h.get("id"), h.get("name"), *number(h), items(_carried(k) for k in h.get("links") or []), len(h.get("wires") or []), len(h.get("proposed") or [])]
            for h in view["harnesses"]])
        if arguments.get("harness"):
            for harness in view["harnesses"]:
                _harness(out, harness)
    if view.get("patches"):
        out.table("patches", ["id", "name", "kind", "mounting", "pins", "part", "harnesses_a", "harnesses_b"], [
            [p.get("id"), p.get("name"), p.get("kind"), p.get("mounting"), p.get("pinCount"), p.get("part"), *(items(h) for h in p["harnesses"])]
            for p in view["patches"]])
        if arguments.get("harness"):
            out.table("patch_pins", ["patch", "pin", "net", "link_pins"], [
                [p["id"], n["number"], n.get("net"), items(f"{o['link']}.{o['pin']}" for o in n["on"])]
                for p in view["patches"] for n in p["pins"] if n["on"]])
    if view.get("suggestions"):
        out.table("suggested_mates", ["key", "a", "b"], [
            [s.get("key"), _end(s.get("a")), _end(s.get("b"))] for s in view["suggestions"]])
    if view.get("subportSuggestions"):
        out.table("suggested_subports", ["key", "op"], [
            [s.get("key"), _mapping(s.get("accept"))] for s in view["subportSuggestions"]])
    _findings(out, "findings", view.get("findings") or [])
    out.table("nets", ["id", "label", "boards", "pins"], [
        [n.get("id"), n.get("label"), items(f"{x['occ']}:{x['net']}" for x in n.get("nets") or []), items(n.get("pins") or [])]
        for n in view.get("nets") or []])
    return out


def _nets(arguments: dict[str, Any], found: dict[str, Any]) -> Output:
    out = Output(more="narrow q")
    out.scalars({"status": found.get("status"), "total": found.get("total")})
    return out.table("nets", ["matched", "board", "at", "net", "item", "other_names", "boards", "pins"], [
        [n.get("label"), " / ".join(n.get("board") or []), n["start"].get("at"), n["start"].get("net"), n["start"].get("item"),
         items(n.get("names") or []), n.get("boards"), n.get("pins")] for n in found.get("nets") or []])


def _part(part: dict[str, Any]) -> str:
    pins = part["pins"]
    on = [f"{part['ref']}.{pins[0]['number']}", pins[0].get("name")] if len(pins) == 1 else [f"{part['ref']} {len(pins)} pins"]
    return " ".join(filter(None, [*on, "DNP" if part.get("dnp") else None]))


def _trace(arguments: dict[str, Any], trace: dict[str, Any]) -> Output:
    out = Output()
    out.scalar("status", trace.get("status"))
    reached, stops, series = [], [], []
    for index, segment in enumerate(trace.get("segments") or []):
        came = segment.get("from") or {}
        connection = came.get("connection") or {}
        crossed = [i for h in connection.get("harnesses") or [] for i in (*(f"{h['id'].upper()}-{w}" for w in h["wires"]), *h["parts"])]
        by = " ".join(filter(None, [connection.get("id"), *crossed, *(connection.get("patches") or [])])) or came.get("part")
        pin = f"{came['a']['conn']}.{came['a']['number']}>{came['b']['conn']}.{came['b']['number']}" if came else None
        names = [*(w["name"] for w in segment.get("within") or []), segment.get("name")]
        reached.append([index, came.get("segment"), by, pin, segment.get("at"), " / ".join(names), segment.get("net"),
                        items(f"{p['conn']}.{p['number']}" for p in segment.get("pins") or []),
                        items(_part(p) for p in segment.get("parts") or [])])
        grouped: dict[tuple[Any, ...], list[str]] = {}
        for p in segment.get("pins") or []:
            if stop := p.get("stop"):
                grouped.setdefault((p["conn"], stop.get("reason"), stop.get("at")), []).append(p["number"])
        stops += [[index, conn, items(numbers), reason, at] for (conn, reason, at), numbers in grouped.items()]
        series += [[index, s.get("id"), s.get("value"), 1 if s.get("dnp") else None, s.get("net")]
                   for s in segment.get("series") or [] if s.get("segment") is None]
    out.table("segments", ["n", "from", "via", "pins_crossed", "at", "board", "net", "pins", "parts"], reached)
    out.table("stops", ["n", "connector", "pins", "reason", "far"], stops)
    if series:
        out.table("series", ["n", "through", "value", "dnp", "net"], series)
    return out


def _changes(arguments: dict[str, Any], review: dict[str, Any]) -> Output:
    rows = []
    for change in review.get("changes") or []:
        diff, delta = change.get("interface") or {}, (change.get("delta") or {}).get("findings") or {}
        rows.append([
            change.get("occurrence"), change.get("status"), _source(change.get("from")), (change.get("accept") or {}).get("to"),
            items(diff.get("connectorsAdded") or []), items(diff.get("connectorsRemoved") or []),
            items(c.get("name") for c in diff.get("connectorsChanged") or []), items(change.get("connections") or []), items(change.get("wires") or []),
            len(delta.get("raised") or []) or None, len(delta.get("cleared") or []) or None])
    return Output().scalar("etag", review.get("etag")).table(
        "changes", ["occurrence", "status", "from", "to", "added", "removed", "changed", "connections", "wires", "raises", "clears"], rows)


def _applied(arguments: dict[str, Any], result: dict[str, Any]) -> Output:
    out = Output()
    out.scalars({"etag": result.get("etag"), "changed": result.get("changed"), "dry_run": result.get("dryRun")})
    if delta := result.get("delta"):
        changed = delta.get("findings") or {}
        nets = delta.get("nets") or {}
        out.scalar("nets", f"{nets.get('before')} -> {nets.get('after')}" if nets else None)
        out.table("connections", ["id", "before", "after"], [
            [c.get("id"), c.get("before"), c.get("after")] for c in delta.get("connections") or []])
        _findings(out, "raises", changed.get("raised") or [])
        out.text("clears", changed.get("cleared") or [])
    return out


def _created(arguments: dict[str, Any], system: dict[str, Any]) -> Output:
    out = Output()
    _head(out, system)
    return out


def _numbers(values: Any) -> str | None:
    return " ".join(f"{v:g}" for v in values) if values else None


def _scene(arguments: dict[str, Any], scene: dict[str, Any]) -> Output:
    def size(box: dict[str, Any] | None) -> str | None:
        return _numbers([round(b - a, 2) for a, b in zip(box["minMm"], box["maxMm"], strict=True)]) if box else None

    out = Output()
    out.scalars({"etag": scene.get("etag"), "status": scene.get("status"), "retry_after_s": scene.get("retryAfterSeconds")})
    return out.table("items", ["path", "name", "kind", "from", "position_mm", "rotation_xyzw", "size_mm", "model"], [
        [i["path"], i["name"], i["kind"], i.get("source"), _numbers(i["translationMm"]), _numbers(i["rotation"]),
         size(i.get("boundsMm")), (i.get("model") or {}).get("name")] for i in scene.get("items") or []])


_REVISIONS = Spec(drop=frozenset({"systemId", "exportedBy"}), first=("number", "label"), rename={"exportedAt": "exported"})
for _name, _render in (("list_systems", _list), ("get_system", _system), ("get_system_view", _view),
                       ("search_system_nets", _nets), ("get_system_scene", _scene), ("trace_system_net", _trace),
                       ("get_system_changes", _changes), ("apply_system_ops", _applied), ("create_system", _created),
                       ("get_catalog_device", _device), ("create_catalog_device", _device_saved),
                       ("write_catalog_device", _device_saved)):
    compact.renders(_name, _render)
compact.present_auto("list_system_parts", Spec(drop=frozenset({"systemId", "libId"}), first=("reference", "value", "mpn")))
compact.present_auto("list_system_revisions", _REVISIONS)
compact.present_auto("export_system", _REVISIONS)
compact.present_auto("delete_system")
for _name in ("list_catalog_mates", "set_catalog_pair", "list_catalog_footprint_datums", "set_catalog_footprint_datums"):
    compact.present_auto(_name, Spec(drop=frozenset({"updatedBy", "updatedAt", "createdBy", "createdAt"})))
compact.renders("search_system_addables", lambda arguments, page: Output(more="narrow q").table(
    "addables", ["kind", "name", "detail", "source"],
    [[a.get("kind"), a.get("name"), a.get("detail"), _mapping(a.get("source"))] for a in page.get("items") or []]))
