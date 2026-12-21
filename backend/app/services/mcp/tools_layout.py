"""Layout review tools: measure a revision's copper and look at it.

Five tools over the ``/layout`` routes, which run ``prism-kicad layout`` on the
stored design bundle. They answer with measurements in millimetres and never
with a judgement: which net is a reference, what gap matters and whether a stub
is too long stay with the caller. ``text_layout`` writes their
text.

A place on the board is one string (``target``), so no tool needs a nested
schema for it: a part ``U1``, a pad ``U1.3``, a net ``net:NAME`` or a point
``118.2,97``.
"""

from __future__ import annotations

import json
import re
from typing import Any
from urllib.parse import quote

from app.services.mcp import invoke
from app.services.mcp.registry import READ_ONLY_ANNOTATIONS, RouteRequest, Tool, register
from app.services.mcp.schema import object_schema as _object

_ROUTE = "/api/v1/projects/{project_id}/layout/"
_POINT = re.compile(r"^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$")
#: A model reads an image of about this many pixels on its longer side at full detail.
DEFAULT_SIZE = 1568
MAX_SIZE = 2576

_PROJECT_ID = {"type": "string"}
_REVISION = {"type": "string", "description": "Commit sha, branch or tag (default head)."}
# The routes check lengths and ranges, so the schemas, which every caller pays for, leave them out.
_NAMES = {"type": "array", "items": {"type": "string"}}
_LAYERS = _NAMES
_BOX = {"type": "array", "items": {"type": "number"}, "minItems": 4, "maxItems": 4, "description": "[x, y, width, height] mm."}
_LIMIT = {"type": "integer"}


def target(text: Any) -> dict[str, Any]:
    """``U1``, ``U1.3``, ``net:NAME`` or ``x,y`` as the route's target."""

    text = str(text).strip()
    if text.startswith("net:"):
        return {"net": text[4:]}
    point = _POINT.match(text)
    if point:
        return {"point": [float(point[1]), float(point[2])]}
    return {"pad": text} if "." in text else {"component": text}


def _known(fields: dict[str, Any]) -> dict[str, Any]:
    return {key: value for key, value in fields.items() if value is not None}


def _route_args(body: dict[str, Any], arguments: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any], dict[str, Any]]:
    return {"project_id": arguments["project_id"]}, {"revision": arguments.get("revision")}, _known(body)


# ----------------------------------------------------------------- measure

#: What each ``op`` needs besides itself.
_NEEDS = {
    "near": ("target", "radius"),
    "vias": (),
    "distance": ("target", "to"),
    "nearest": ("target", "to"),
    "at": ("target",),
    "area": ("target",),
    "coupling": ("nets",),
}


def measure_body(arguments: dict[str, Any]) -> dict[str, Any]:
    """The geometry route's request; ``ValueError`` names an argument the ``op`` lacks."""

    op = arguments["op"]
    missing = [name for name in _NEEDS[op] if arguments.get(name) is None]
    if missing:
        raise ValueError(f"op {op} needs {' and '.join(missing)}")
    at = target(arguments["target"]) if arguments.get("target") is not None else None
    layers, limit = arguments.get("layers"), arguments.get("limit")
    if op == "near":
        return {"op": op, "around": at, "radius": arguments["radius"], "layers": layers, "limit": limit}
    if op == "vias":
        if (at is None) == (arguments.get("box") is None):
            raise ValueError("op vias needs either target with radius, or box")
        return {"op": op, "around": at, "radius": arguments.get("radius"), "region": arguments.get("box"), "limit": limit}
    if op == "distance":
        return {"op": op, "a": at, "b": target(arguments["to"]), "layers": arguments.get("across")}
    if op == "nearest":
        to = {"refPattern": arguments["to"]}
        if arguments.get("same_net", True):
            to["netOf"] = "from"
        return {"op": op, "from": at, "to": to, "metric": arguments.get("metric"), "limit": limit}
    if op == "at":
        if "point" not in (at or {}):
            raise ValueError("op at needs target as a point x,y")
        return {"op": op, "point": at["point"], "layers": layers}
    if op == "area":
        if "net" not in (at or {}):
            raise ValueError("op area needs target as net:NAME")
        return {"op": op, "net": at["net"], "layers": layers}
    gap = arguments.get("gap_below")
    try:
        gap = float(gap) if gap is not None else None
    except ValueError:
        pass  # track widths, such as "2w"
    return {"op": op, "nets": arguments["nets"], "against": arguments.get("against"), "gapBelow": gap, "limit": limit}


# ------------------------------------------------------------------- planes


async def _post(
    request: RouteRequest, app: Any, arguments: dict[str, Any], authorization: str, query: str, body: dict[str, Any]
) -> tuple[dict[str, Any] | None, dict[str, Any] | None]:
    """The route's answer, or the tool result of its refusal."""

    path = _ROUTE.format(project_id=quote(str(arguments["project_id"]), safe="")) + query
    revision = arguments.get("revision")
    search = f"revision={quote(str(revision), safe='')}" if revision else ""
    status, raw = await request(app, "post", path, search, authorization, _known(body))
    if not 200 <= status < 300:
        return None, invoke.route_error(status, raw)
    try:
        return json.loads(raw.decode("utf-8")), None
    except (UnicodeDecodeError, json.JSONDecodeError):
        return None, invoke.error_result("invalid-response", "Prism answered without a layout document")


async def inspect_planes(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    """Routes over a reference (``nets``), or the openings under ``parts`` or in a ``box``."""

    chosen = [name for name in ("nets", "parts", "box") if arguments.get(name) is not None]
    if len(chosen) != 1:
        return invoke.error_result("invalid-arguments", "Invalid arguments: give one of nets, parts or box")
    reference = {"nets": arguments["reference"]}
    limit = arguments.get("limit")
    if chosen == ["nets"]:
        body = {
            "nets": arguments["nets"], "reference": reference, "guard": arguments.get("guard_mm"),
            "sides": arguments.get("sides"), "limit": limit,
        }
        answer, refused = await _post(request, app, arguments, authorization, "reference-plane", body)
    else:
        body = {"reference": reference, "layers": arguments.get("layers"), "limit": limit}
        if chosen == ["parts"]:
            body["under"] = {"components": arguments["parts"]}
        else:
            body["region"] = dict(zip(("x", "y", "width", "height"), arguments["box"]))
            body["layers"] = body["layers"] or "all"
        answer, refused = await _post(request, app, arguments, authorization, "plane-voids", body)
    return refused or invoke.success_result(answer or {})


# ------------------------------------------------------------------- render


def render_body(arguments: dict[str, Any]) -> dict[str, Any]:
    """The render route's request."""

    body: dict[str, Any] = {
        "format": "png",
        "longSide": arguments.get("size") or DEFAULT_SIZE,
        "layers": arguments.get("layers"),
        "colorBy": {"net_class": "netClass"}.get(arguments.get("color_by"), arguments.get("color_by")),
        "zones": arguments.get("zones"),
        "marks": arguments.get("marks"),
    }
    if arguments.get("pad_labels"):
        body["labels"] = {"pads": {"pin": "ref.pin", "name": "pinName"}.get(arguments["pad_labels"], "none")}
    if arguments.get("around") is not None and arguments.get("box") is not None:
        raise ValueError("give around or box, not both")
    if arguments.get("box") is not None:
        body["region"] = {"box": arguments["box"]}
    elif arguments.get("around") is not None:
        body["region"] = _known({"around": target(arguments["around"]), "margin": arguments.get("margin_mm")})
    named = arguments.get("nets") is not None
    start = arguments.get("connected_to")
    if start is not None:
        at = target(start)
        if not at.keys() & {"component", "net"}:
            raise ValueError("connected_to takes a part (U3) or a net (net:NAME)")
        body["connectedTo"] = _known(
            {**at, "depth": arguments.get("depth"), "includePowerNets": arguments.get("power_nets")}
        )
    if named or start is not None:
        others = arguments.get("other_nets") or ("fade" if start is None else "hide")
        body["nets"] = _known({"show": "listed" if others == "hide" else "all", "list": arguments.get("nets")})
    return _known(body)


async def render_copper(app: Any, arguments: dict[str, Any], authorization: str, request: RouteRequest) -> dict[str, Any]:
    """The picture as an image block; its text says what is on it."""

    try:
        body = render_body(arguments)
    except ValueError as error:
        return invoke.error_result("invalid-arguments", f"Invalid arguments: {error}")
    answer, refused = await _post(request, app, arguments, authorization, "render-copper", body)
    if refused:
        return refused
    answer = answer or {}
    picture = answer.get("picture")
    png = picture.pop("png", None) if isinstance(picture, dict) else None
    result = invoke.success_result(answer)
    if png:
        result["content"].insert(0, {"type": "image", "data": png, "mimeType": "image/png"})
    return result


# -------------------------------------------------------------------- tools

register(
    Tool(
        name="layout_digest",
        title="Summarize a board layout",
        description=(
            "Start a layout review: board size, copper layers with their neighbours and coverage, densest parts, "
            "ground and power nets, differential pairs."
        ),
        input_schema=_object({"project_id": _PROJECT_ID, "revision": _REVISION}, ("project_id",)),
        route=("post", _ROUTE + "digest"),
        args=lambda arguments: _route_args({}, arguments),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="measure_layout",
        title="Measure copper",
        description=(
            "Measure copper in mm, edge to edge. op near: within radius of target; distance: target to to; nearest: per "
            "pin of target; vias; at: copper at a point; area: of a net; coupling: parallel runs of nets. A target is "
            "U1, U1.3, net:NAME or x,y."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "op": {"type": "string", "enum": list(_NEEDS)},
                "target": {"type": "string"},
                "to": {"type": "string", "description": "distance: a target. nearest: a regex, for example ^C."},
                "radius": {"type": "number"},
                "box": _BOX,
                "nets": {**_NAMES, "description": "coupling: names, or patterns with *."},
                "against": {**_NAMES, "description": "coupling: only against these nets."},
                "gap_below": {"type": "string", "description": 'coupling: mm, or track widths such as "2w" (default "3w").'},
                "metric": {"type": "string", "enum": ["euclid", "routed"], "description": "nearest: straight or along copper."},
                "same_net": {"type": "boolean", "description": "nearest: only pads on the pin's net (default true)."},
                "across": {"type": "string", "enum": ["same", "adjacent", "any"], "description": "distance: layers compared (default same)."},
                "layers": _LAYERS,
                "limit": _LIMIT,
                "revision": _REVISION,
            },
            ("project_id", "op"),
        ),
        route=("post", _ROUTE + "geometry"),
        args=lambda arguments: _route_args(measure_body(arguments), arguments),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="trace_route",
        title="Trace nets along their copper",
        description=(
            "Follow nets along their copper: length, vias, layers and estimated delay from one pad to the others, "
            "stubs, copper islands and unrouted pads."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "nets": {**_NAMES, "description": "Names, or patterns with *."},
                "from": {"type": "string", "description": "Part or pad to start at, for example U1 or U1.3 (default chosen)."},
                "to": {**_NAMES, "description": "Only paths to these parts or pads."},
                "segments": {"type": "boolean", "description": "List each path's tracks and vias."},
                "limit": _LIMIT,
                "revision": _REVISION,
            },
            ("project_id", "nets"),
        ),
        route=("post", _ROUTE + "route-topology"),
        args=lambda arguments: _route_args(
            {
                "nets": arguments["nets"],
                "from": target(arguments["from"]) if arguments.get("from") else None,
                "to": arguments.get("to"),
                "limit": arguments.get("limit"),
            },
            arguments,
        ),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="inspect_planes",
        title="Inspect reference planes",
        description=(
            "Copper of the reference nets you name, against one of: nets (where their routes run uncovered, cross a "
            "split, near an edge or change layer), parts (coverage under each pad), box (openings per layer)."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "reference": {**_NAMES, "description": "Nets that count as reference, for example GND."},
                "nets": {**_NAMES, "description": "Names, or patterns with *."},
                "parts": _NAMES,
                "box": _BOX,
                "sides": {"type": "string", "enum": ["nearest-both", "nearest-one"], "description": "nets: planes above and below (default), or the nearer."},
                "guard_mm": {"type": "number", "description": "nets: extra width each side that must be covered."},
                "layers": {**_LAYERS, "description": "parts, box: layers to look at."},
                "limit": _LIMIT,
                "revision": _REVISION,
            },
            ("project_id", "reference"),
        ),
        route=("post", _ROUTE + "reference-plane"),
        args=lambda arguments: _route_args({}, arguments),
        execute=inspect_planes,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="render_copper",
        title="Draw a board's copper",
        description=(
            "PNG of just the copper, each net in its colour: the board, around a target (U1, U1.3, net:NAME or x,y) "
            "or a box. connected_to draws only what a part or net connects to. Marks point at coordinates from other "
            "layout tools."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "around": {"type": "string"},
                "margin_mm": {"type": "number", "description": "With around (default 3)."},
                "box": _BOX,
                "connected_to": {"type": "string", "description": "U3 for the nets around a part, net:NAME for a net through its series parts."},
                "depth": {"type": "integer", "enum": [1, 2], "description": "Hops from the part (default 1)."},
                "power_nets": {"type": "boolean", "description": "Also draw connected power nets."},
                "nets": {**_NAMES, "description": "Nets to bring out: names, or patterns with *."},
                "other_nets": {"type": "string", "enum": ["fade", "hide"], "description": "Default fade; hide with connected_to."},
                "layers": {**_LAYERS, "description": "Last on top (default front and back)."},
                "color_by": {"type": "string", "enum": ["net", "layer", "net_class"]},
                "zones": {"type": "string", "enum": ["outline", "fill", "off"], "description": "How pours are drawn (default outline)."},
                "pad_labels": {"type": "string", "enum": ["pin", "name", "none"]},
                "marks": {
                    "type": "array",
                    "items": {"type": "object"},
                    "description": '{"at":[x,y]}, {"segment":[[x,y],[x,y]]} or {"box":[x,y,w,h]}, with label.',
                },
                "size": {"type": "integer", "maximum": MAX_SIZE, "description": "Longer side in px (default 1568)."},
                "revision": _REVISION,
            },
            ("project_id",),
        ),
        route=("post", _ROUTE + "render-copper"),
        args=lambda arguments: _route_args(render_body(arguments), arguments),
        execute=render_copper,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

__all__ = ["inspect_planes", "measure_body", "render_body", "render_copper", "target"]
