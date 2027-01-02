"""The System Builder tools for what goes in and out of a system as a file, and for what an edit takes.

A CAD file comes in through an upload slot (ADR D30). A table goes out as text and a PDF as a link, which the person
opens signed in to Prism. ``get_system_cad`` reads what ``prism systems link`` last sent from the open design.
"""

from __future__ import annotations

import csv
import io
import json
import zipfile
from typing import Any
from urllib.parse import quote, urlencode

from app.core.config import settings
from app.services.catalog.metadata_csv import CSV_SPREADSHEET_TEXT_GUARD
from app.services.mcp import compact, invoke
from app.services.mcp.compact import Output, Spec, items
from app.services.mcp.registry import READ_ONLY_ANNOTATIONS, RouteRequest, Tool, register
from app.services.mcp.schema import object_schema as _object
from app.services.mcp.tools_systems import _SYSTEM, _SYSTEM_ID, _SYSTEMS, _answer, _numbers, _path, _read, _write

_HARNESS = {"type": "string", "minLength": 1}
_UPLOAD_ID = {"type": "string", "minLength": 1, "description": "From create_system_upload, once the file is sent."}
_TABLES = ("wires.csv", "connectors.csv", "bom.csv", "matings.csv", "continuity.csv", "labels.csv", "cut-list.csv", "tester.csv")
_PRINTS = ("drawing.pdf", "formboard.pdf", "labels.pdf", "continuity.pdf", "all.zip")

_read("describe_system_ops", "Read what an edit takes",
      "The ops apply_system_ops takes. Without `op`, every one and what it does; with them, their fields, the shapes "
      "those take and an example.", _SYSTEMS + "/ops",
      {"op": {"type": "array", "items": {"type": "string"}, "minItems": 1, "maxItems": 12, "description": "Such as `connect`."}},
      path=())
_read("list_system_placements", "Find the systems a board is in",
      "Every place a project's board has in the systems you can see, packages included, with its commit.",
      _SYSTEMS + "/placements", {"project": {"type": "string", "minLength": 1, "description": "The board's project id."}}, ("project",), path=())


def _output_query(arguments: dict[str, Any]) -> str:
    given = {k: arguments[k] for k in ("revision", "paper", "label", "label_size", "to_scale") if k in arguments}
    return urlencode({k: str(v).lower() if isinstance(v, bool) else v for k, v in given.items()}, doseq=True)


def _is(name: str, file: str) -> bool:
    """Whether a name in the ZIP is this file's, to scale or not."""
    stem, kind = file.split(".")
    return name.endswith((f"_{file}", f"_{stem}-to-scale.{kind}"))


async def _output(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    file, harness = arguments["file"], arguments.get("harness")
    if harness is None and file != "bom.csv":
        return invoke.tool_error("harness_needed", f"Name the harness: only bom.csv is also for the whole system, not {file}")
    path = _path(arguments, f"/harnesses/{quote(str(harness), safe='')}/{file}" if harness is not None else "/bom.csv")
    query = _output_query(arguments)
    status, raw = await request(app, "get", path, query, authorization, None)
    if not 200 <= status < 300:
        return invoke.route_error(status, raw)
    url = settings.PUBLIC_BASE_URL.strip().rstrip("/") + path + (f"?{query}" if query else "")
    if file == "all.zip":
        with zipfile.ZipFile(io.BytesIO(raw)) as packed:
            left_out = [f for f in (*_TABLES, *_PRINTS) if f != file and not any(_is(name, f) for name in packed.namelist())]
        return invoke.success_result({"file": file, "url": url, "bytes": len(raw), **({"leftOut": left_out} if left_out else {})})
    if file in _PRINTS:
        return invoke.success_result({"file": file, "url": url, "bytes": len(raw)})
    columns, *rows = csv.reader(io.StringIO(raw.decode("utf-8-sig")))
    rows = [[cell.removeprefix(CSV_SPREADSHEET_TEXT_GUARD) for cell in row] for row in rows]
    return invoke.success_result({"file": file, "url": url, "columns": columns, "rows": rows})


register(Tool(
    name="get_system_output", title="Get a harness's output files",
    description="A table of a harness as text, or a link to a PDF, or to a ZIP of every file, for the person to open. `bom.csv` without a harness is the "
                "whole system's. Formboards need every bundle's length.",
    input_schema=_object({
        "system_id": _SYSTEM_ID, "harness": _HARNESS, "file": {"type": "string", "enum": [*_TABLES, *_PRINTS]},
        "revision": {"type": "integer", "minimum": 1, "description": "An exported one; without it, the working copy as a draft."},
        "offset": {"type": "integer", "minimum": 0, "description": "Rows of the table to skip."},
        "paper": {"type": "string", "enum": ["a4", "a3", "single"], "description": "For formboard.pdf."},
        "label": {"type": "array", "items": {"type": "string", "enum": ["connectors", "bundles", "wires"]}, "description": "What labels are for."},
        "label_size": {"type": "string", "enum": ["small", "large"]},
        "to_scale": {"type": "boolean", "description": "For drawing.pdf."}}, ("system_id", "file")),
    route=("get", _SYSTEM + "/bom.csv"), args=lambda a: ({"system_id": a["system_id"]}, {}),
    execute=_output, annotations=READ_ONLY_ANNOTATIONS))


async def _cad(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    harness = arguments.get("harness")
    path = _path(arguments, f"/harnesses/{quote(str(harness), safe='')}/cad" if harness else "/cad")
    return _answer(*await request(app, "get", path, "", authorization, None))


register(Tool(
    name="get_system_cad", title="Read what the linked CAD design has",
    description="Where the CAD design linked to a system has each thing, or with a harness, the lengths and branches it has. "
                "None of it is in the system until an op takes it.",
    input_schema=_object({"system_id": _SYSTEM_ID, "harness": _HARNESS,
                          "bundle": {"type": "string", "description": "Also give this bundle's path in 3D."}}, ("system_id",)),
    route=("get", _SYSTEM + "/cad"), args=lambda a: ({"system_id": a["system_id"]}, {}), execute=_cad,
    annotations=READ_ONLY_ANNOTATIONS))


async def _assembly(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    key = arguments.get("key")
    if key is None:
        status, raw = await request(app, "get", _path(arguments, "/assemblies"), "", authorization, None)
        if not 200 <= status < 300:
            return invoke.route_error(status, raw)
        newest = json.loads(raw)["newest"]
        if newest is None:
            return invoke.success_result({"newest": None})
        key = newest["key"]
    return _answer(*await request(app, "get", _path(arguments, f"/assemblies/{quote(str(key), safe='')}"), "", authorization, None))


register(Tool(
    name="get_system_assembly", title="Read a system's CAD assembly",
    description="The parts of a STEP assembly brought into a system: each one's path and place, what the system took from it, and "
                "what has moved or gone since.",
    input_schema=_object({"system_id": _SYSTEM_ID, "key": {"type": "string", "description": "Which one; without it, the newest."},
                          "q": {"type": "string", "description": "Part of a path."}}, ("system_id",)),
    route=("get", _SYSTEM + "/assemblies"), args=lambda a: ({"system_id": a["system_id"]}, {}), execute=_assembly,
    annotations=READ_ONLY_ANNOTATIONS))


async def _open_upload(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    return _answer(*await request(app, "post", _path(arguments, "/uploads"), "", authorization, {"fileName": arguments["file_name"]}))


async def _add_file(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    path = _path(arguments, f"/uploads/{quote(str(arguments['upload_id']), safe='')}/{arguments['as']}")
    return _answer(*await request(app, "post", path, "", authorization, None))


async def _add_models(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    path = _path(arguments, f"/assemblies/{quote(str(arguments['key']), safe='')}/models")
    return _answer(*await request(app, "post", path, "", authorization, {"paths": arguments["paths"]}))


_write("create_system_upload", "Open an upload for a CAD file",
       "Get a one-time URL for a STEP or GLB file: PUT the bytes within 15 minutes, then pass upload_id to add_system_file.",
       ("post", _SYSTEM + "/uploads"),
       {"system_id": _SYSTEM_ID, "file_name": {"type": "string", "minLength": 1, "maxLength": 200, "description": "With its extension."}},
       ("system_id", "file_name"), _open_upload)
_write("add_system_file", "Bring in an uploaded CAD file",
       "Store an uploaded file as one 3D model, or as a STEP assembly to take parts from. It returns the key an add-body or "
       "set-assembly op takes.", ("post", _SYSTEM + "/uploads/{upload_id}/model"),
       {"system_id": _SYSTEM_ID, "upload_id": _UPLOAD_ID, "as": {"type": "string", "enum": ["model", "assembly"]}},
       ("system_id", "upload_id", "as"), _add_file)
_write("add_assembly_models", "Make models of an assembly's parts",
       "Cut parts out of a system's CAD assembly, each as a 3D model an add-body op takes. A part that cannot be cut says why.",
       ("post", _SYSTEM + "/assemblies/{key}/models"),
       {"system_id": _SYSTEM_ID, "key": {"type": "string", "minLength": 1, "description": "The assembly's."},
        "paths": {"type": "array", "items": {"type": "string"}, "minItems": 1, "maxItems": 50, "description": "As get_system_assembly gives them."}},
       ("system_id", "key", "paths"), _add_models, idempotent=True)

# ---------------------------------------------------------------- compact text


def _ops(arguments: dict[str, Any], reference: dict[str, Any]) -> Output | str:
    if not arguments.get("op"):
        return Output(blocks=list(reference["about"])).table("ops", ["op", "does"], [[o["op"], o["description"]] for o in reference["ops"]])

    def fields(entry: dict[str, Any]) -> list[str]:
        return [f"  {f['name']}{'*' if f['required'] else ''}: {f['description']}" for f in entry["fields"]]

    lines = [*reference["about"], "* is required."]
    for op in reference["ops"]:
        lines += [f"op {op['op']}: {op['description']}", *fields(op), f"  example: {json.dumps(op['example'], separators=(',', ':'))}"]
    for shape in reference["shapes"]:
        lines += [f"shape {shape['name']}: {shape['description']}", *fields(shape)]
    return "\n".join(lines)


#: Written on every row of a file, for whoever has only the file.
_SAME = ("system", "harness", "part_number", "part_revision", "revision", "date", "hidden_boards")


def _file(arguments: dict[str, Any], found: dict[str, Any]) -> Output:
    out = Output()
    if "rows" not in found:
        return out.scalars({"file": found["file"], "url": found["url"], "bytes": found["bytes"],
                            **({"left_out": items(found["leftOut"])} if found.get("leftOut") else {})})
    columns, rows, offset = found["columns"], found["rows"], int(arguments.get("offset", 0))
    same = {c: rows[0][i] for i, c in enumerate(columns) if rows and c in _SAME and len({r[i] for r in rows}) == 1}
    kept = [i for i, c in enumerate(columns) if c not in same]
    left = rows[offset:]
    name = found["file"].removesuffix(".csv")
    out.scalars({**same, "url": found["url"], "from_row": offset or None})
    out.table(name, [columns[i] for i in kept], [[row[i] for i in kept] for row in left], total=len(rows) - offset)
    out.more = lambda o: f"get_system_output(offset={offset + o.cut[name][0]})" if name in o.cut else None
    return out


def _link(out: Output, found: dict[str, Any]) -> bool:
    link = found.get("link")
    if link is None:
        out.line("No design is linked. A person links one with `prism systems link`.")
        return False
    out.scalars({"design": link["design"], "tool": link["tool"], "seen": link["seenAt"]}).scalar("live", link["live"], keep=True)
    return True


def _linked(arguments: dict[str, Any], found: dict[str, Any]) -> Output:
    out = Output()
    if not arguments.get("harness"):
        if _link(out, found):
            out.table("items", ["id", "name", "position_mm", "rotation_xyzw", "model"], [
                [i["id"], i["name"], _numbers(i["translationMm"]), _numbers(i["rotation"]), (i.get("model") or {}).get("key")] for i in found["items"]])
        return out.scalar("harnesses_open_in_cad", items(sorted(found["harnesses"])))
    if not _link(out, found):
        return out
    out.table("bundles", ["bundle", "state", "length_mm", "od_mm", "reason"], [
        [b["bundle"], b["state"], b["lengthMm"], b["odMm"], b["reason"]] for b in found["bundles"]])
    out.scalar("unmatched", items(found["unmatched"]))
    paths = {b["bundle"]: b["path"] for b in found["bundles"]}
    if shape := found.get("shape"):
        out.scalars({"branches": shape["state"], "branches_reason": shape["reason"]})
        if shape["state"] == "proposed":
            out.table("proposed_bundles", ["id", "a", "b", "length_mm", "from"], [
                [b["id"], b["a"], b["b"], b["lengthMm"], items(f"{p['bundle']} {p['share']:.0%}" for p in b["from"])] for b in shape["bundles"]])
        paths.update({b["id"]: b["path"] for b in shape["bundles"] if b["id"] and b["path"]})
    if name := arguments.get("bundle"):
        out.text("path_mm", [_numbers(point) for point in paths.get(name) or []])
    return out


def _parts(arguments: dict[str, Any], found: dict[str, Any]) -> Output:
    out = Output(more="get_system_assembly(q=)")
    if "placements" not in found:
        return out.line("No CAD assembly was brought in. Bring one in with create_system_upload and add_system_file.")
    out.scalars({"key": found["key"], "name": found["name"]})
    out.table("taken", ["id", "state", "path", "position_mm", "rotation_xyzw", "candidates"], [
        [p["id"], p["state"], p["path"], *(_numbers((p.get("pose") or {}).get(k)) for k in ("translationMm", "rotation")), items(p["candidates"])]
        for p in found["parts"]])
    out.table("not_taken", ["path"], [[path] for path in found["added"]])
    asked = str(arguments.get("q") or "").lower()
    parts = [p for p in found["placements"] if asked in p["path"].lower()]
    return out.table("parts", ["path", "position_mm", "rotation_xyzw", "shape", "holds", "model_position_mm", "model_rotation_xyzw"], [
        [p["path"], _numbers(p["translationMm"]), _numbers(p["rotation"]), 1 if p["shape"] else None, p["children"] or None,
         *(_numbers(p["anchor"][k]) if p["anchor"][k] != p[k] else None for k in ("translationMm", "rotation"))] for p in parts])


for _name, _render in (("describe_system_ops", _ops), ("get_system_output", _file), ("get_system_cad", _linked), ("get_system_assembly", _parts)):
    compact.renders(_name, _render)
compact.present_auto("list_system_placements")
compact.present_auto("create_system_upload")
compact.present_auto("add_system_file", Spec(drop=frozenset({"url", "up"})))
compact.renders("add_assembly_models", lambda arguments, made: Output().table("models", ["path", "key", "reason"], [
    [m["path"], (m.get("model") or {}).get("key"), m.get("reason")] for m in made["items"]]))
