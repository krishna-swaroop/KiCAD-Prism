"""Compact text for the layout tools (``tools_layout``).

Lengths are mm, positions are ``x,y`` in board mm and pads are ``REF.PIN``, so a
cell can be passed back as a target or a mark. Nothing here rates a number. What
an estimate rests on is printed once, and a list cut by a ``limit`` or by the
byte budget reads ``shown/total``.
"""

from __future__ import annotations

from typing import Any, Callable, Iterable, Mapping

from app.services.design_query import index as design_index
from app.services.mcp import compact
from app.services.mcp.compact import Output, items, number
from app.services.mcp.text_design import _head, _pending

#: Colours listed for a picture that names no net, and for one that does.
LEGEND_SHOWN = 20
NAMED_LEGEND_SHOWN = 60
#: Parts and pads listed inline.
PARTS_SHOWN = 40
#: Nets a pattern matched that are named again above the rows.
NETS_ECHOED = 8
#: Points listed per net of ``vias``.
VIAS_SHOWN = 6

Names = Callable[[Any], str]


def _names(structured: Mapping[str, Any]) -> Names:
    """Net names as the other tools print them (KiCad's netlist spelling)."""

    revision = structured.get("revision")
    key = revision.get("designKey") if isinstance(revision, dict) else None
    collisions = design_index.colliding_net_names_of(key)
    return lambda name: design_index.printed_net_name(str(name or ""), collisions)


def _xy(point: Any) -> str:
    return ",".join(number(round(value, 3)) for value in point) if isinstance(point, list) else ""


def _line(segment: Any) -> str:
    return " > ".join(_xy(point) for point in segment) if isinstance(segment, list) else ""


def _box(region: Any) -> str:
    if not isinstance(region, dict):
        return ""
    return ",".join(number(round(region[key], 3)) for key in ("x", "y", "width", "height"))


def _mm(value: Any) -> Any:
    return round(value, 3) if isinstance(value, float) else value


def _pairs(values: Mapping[str, Any]) -> str:
    return " ".join(f"{key}={number(value)}" for key, value in values.items())


def _table(out: Output, name: str, header: Iterable[str], source: Mapping[str, Any], key: str, row: Callable[[Any], list[Any]]) -> None:
    """The rows of ``source[key]``, with those its ``limit`` left out in the total; nothing when not asked for."""

    rows = source.get(key)
    if rows is None:
        return
    total = len(rows) + int(source.get(f"{key}_omitted") or 0)
    out.table(name, list(header), [row(item) for item in rows], total=total)


def _more(tool: str) -> Callable[[Output], str | None]:
    """How to get the rest, once anything is missing from the text."""

    def more(out: Output) -> str | None:
        paged = [block.name for block in out.blocks if not isinstance(block, str) and (block.total or 0) > len(block.rows)]
        if out.cut:
            return f"{tool} with fewer nets, a smaller area or a lower limit prints whole lists"
        return f"{tool}(limit=...) for more {', '.join(paged)}" if paged else None

    return more


# ------------------------------------------------------------------ digest


def digest(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output()
    if _pending(out, structured):
        return out
    _head(out, arguments, structured)
    name = _names(structured)
    found = structured["digest"]
    board, stackup, parts, nets = found["board"], found["stackup"], found["components"], found["nets"]
    out.scalar("board_mm", _box(board["bbox_mm"]) + " (x,y,w,h)")
    out.scalar("copper_to_copper_mm", _mm(board.get("copper_to_copper_thickness_mm")))
    out.scalar("parts", f"{parts['count']} (front {parts['front']}, back {parts['back']}, dnp {parts['dnp']})")
    out.scalar("vias", found["vias"])
    out.scalar("nets", f"{nets['count']} ({nets['routed']} routed)")
    out.scalar("stackup_source", stackup["source"] if stackup["source"] != "board" else None)

    def adjacent(side: Any) -> str:
        if not isinstance(side, dict):
            return ""
        eps = f" er{number(side['eps_r'])}" if side.get("eps_r") is not None else ""
        gap = f" {number(side['dielectric_mm'])}mm" if side.get("dielectric_mm") is not None else ""
        return f"{side['layer']}{gap}{eps}"

    out.table(
        "layers", ["layer", "mm", "to_next", "tracks", "zones", "covered~"],
        [
            [
                layer["layer"], layer.get("thickness_mm"), adjacent(layer.get("below")),
                (layer["primitives"].get("track") or 0) + (layer["primitives"].get("track_arc") or 0),
                layer["primitives"].get("zone_fill"), _mm(layer.get("copper_coverage_estimate")),
            ]
            for layer in stackup["copper_layers"]
        ],
    )

    def net_row(role: str) -> Callable[[Any], list[Any]]:
        return lambda net: [name(net["net"]), role, net["pads"], net["vias"], net["zone_fills"], items(net["routed_layers"])]

    rails = [net_row("ground")(net) for net in nets["ground"]] + [net_row("power")(net) for net in nets["power"]]
    out.table("rails", ["net", "role", "pads", "vias", "zones", "layers"], rails, total=len(rails) + int(nets.get("power_omitted") or 0))
    out.table(
        "diff_pairs", ["positive", "negative", "p_mm", "n_mm"],
        [[name(p["positive"]), name(p["negative"]), _mm(p.get("positive_mm")), _mm(p.get("negative_mm"))] for p in found["diff_pairs"]],
    )
    out.table(
        "densest_parts", ["ref", "value", "pins", "side", "at"],
        [[p["ref"], p["value"], p["pins"], p["side"], _xy(p["at"])] for p in parts["densest"]],
    )
    return out


# ----------------------------------------------------------------- measure


def _piece(piece: Any, name: Names, *, net: bool = True) -> str:
    """What a piece of copper is: ``pad U1.3 F.Cu GND``."""

    if not isinstance(piece, dict):
        return ""
    pad = compact.pin(piece["ref"], piece["pad"]) if piece.get("ref") and piece.get("pad") else ""
    pin = f"({piece['pin_name']})" if piece.get("pin_name") else ""
    return " ".join(part for part in (piece["kind"], pad + pin, piece["layer"], name(piece["net"]) if net else "") if part)


def _near(out: Output, found: Mapping[str, Any], name: Names) -> None:
    out.scalar("around", f"{found['around']} within {number(found['radius_mm'])} mm")
    _table(out, "parts", ("ref", "value", "mm", "side", "at", "dnp"), found, "components",
           lambda p: [p["ref"], p["value"], _mm(p["distance_mm"]), p["side"], _xy(p["at"]), 1 if p["dnp"] else ""])
    _table(out, "pads", ("pad", "pin_name", "net", "layer", "mm", "at"), found, "pads",
           lambda p: [compact.pin(p.get("ref") or "", p.get("pad") or ""), p.get("pin_name"), name(p["net"]), p["layer"], _mm(p["distance_mm"]), _xy(p["at"])])
    _table(out, "vias", ("net", "mm", "at"), found, "vias", lambda v: [name(v["net"]), _mm(v["distance_mm"]), _xy(v["at"])])
    _table(out, "nets", ("net", "role", "mm", "nearest"), found, "nets",
           lambda n: [name(n["net"]), n["role"], _mm(n["distance_mm"]), _piece(n["nearest"], name, net=False)])


def _distance(out: Output, found: Mapping[str, Any], name: Names) -> None:
    out.scalar("between", f"{found['a']} and {found['b']}, {found['layers']} layers")
    if found.get("distance_mm") is None:
        out.scalar("distance_mm", "none")
        out.scalar("note", found.get("note"))
        return
    out.scalar("distance_mm", found["distance_mm"], keep=True)
    for side in ("a", "b"):
        piece = _piece(found.get(f"binding_{side}"), name) or "point"
        out.scalar(side, f"{piece} at {_xy(found.get(f'point_{side}'))}")


def _at(out: Output, found: Mapping[str, Any], name: Names) -> None:
    out.scalar("point", _xy(found["point"]))
    _table(out, "copper", ("layer", "kind", "pad", "net"), found, "copper",
           lambda p: [p["layer"], p["kind"], compact.pin(p["ref"], p["pad"]) if p.get("pad") and p.get("ref") else "", name(p["net"])])
    _table(out, "holes", ("kind", "net", "drill_mm", "plated", "from", "to", "at"), found, "holes",
           lambda h: [h["kind"], name(h["net"]), h["drill_mm"], h["plated"], h["span"][0], h["span"][-1], _xy(h["at"])])


def _vias(out: Output, found: Mapping[str, Any], name: Names) -> None:
    out.scalar("vias", found["total"], keep=True)

    def at(net: Mapping[str, Any]) -> str:
        shown = " ".join(_xy(point) for point in net["at"][:VIAS_SHOWN])
        rest = net["count"] - min(len(net["at"]), VIAS_SHOWN)
        return f"{shown} +{rest}" if rest > 0 else shown

    _table(out, "nets", ("net", "role", "count", "size/drill_mm=n", "span=n", "at"), found, "nets",
           lambda n: [name(n["net"]), n["role"], n["count"], _pairs(n["size_drill_mm"]), _pairs(n["spans"]), at(n)])


def _nearest(out: Output, found: Mapping[str, Any], name: Names) -> None:
    routed = found["metric"] == "routed"
    out.scalar("metric", "routed: track mm, vias; a pour's span is extra" if routed else "straight, edge to edge")
    rows, none = [], []
    for pin in found["pins"]:
        start = pin["from"]
        label = compact.pin(start.get("ref") or "", start.get("pad") or "") + (f"({start['pin_name']})" if start.get("pin_name") else "")
        if not pin["nearest"]:
            none.append(label)
        for place, piece in enumerate(pin["nearest"]):
            rows.append([
                label if place == 0 else "", name(start["net"]) if place == 0 else "",
                compact.pin(piece.get("ref") or "", piece.get("pad") or ""), piece["layer"],
                _mm(piece.get("length_mm") if routed else piece.get("distance_mm")),
                piece.get("via_count"), _mm(piece.get("pour_span_mm")),
            ])
    out.table("nearest", ["pin", "net", "to", "layer", "mm", "vias", "pour_mm"], rows)
    if none:
        out.scalar("none_for", items(none, cap=PARTS_SHOWN))


def _area(out: Output, found: Mapping[str, Any], name: Names) -> None:
    layers = list(dict.fromkeys(layer for net in found["nets"] for layer in net["per_layer_mm2"]))
    out.table("area_mm2", ["net", *layers, "total"],
              [[name(n["net"]), *(_mm(n["per_layer_mm2"].get(layer)) for layer in layers), _mm(n["total_mm2"])] for n in found["nets"]])


def _coupling(out: Output, found: Mapping[str, Any], name: Names) -> None:
    _table(out, "parallel_runs", ("net", "beside", "relation", "layer", "other_layer", "overlap_mm", "min_gap_mm", "dielectric_mm", "pair", "from > to"),
           found, "runs",
           lambda r: [
               name(r["net"]), name(r["aggressor"]), r["relation"], r["layer"],
               r["aggressor_layer"] if r["aggressor_layer"] != r["layer"] else "", _mm(r["overlap_mm"]), _mm(r.get("min_gap_mm")),
               _mm(r.get("dielectric_mm")), 1 if r["diff_pair"] else "", _line(r["witness"]["segment"]),
           ])


_OPS = {
    "near": _near, "distance": _distance, "at": _at, "vias": _vias,
    "nearest": _nearest, "area": _area, "coupling": _coupling,
}


def measure(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output(more=_more("measure_layout"))
    if _pending(out, structured):
        return out
    _head(out, arguments, structured)
    found = structured["geometry"]
    _OPS[found["op"]](out, found, _names(structured))
    return out


# ------------------------------------------------------------------- route


def _route(out: Output, route: Mapping[str, Any], name: Names, segments: bool) -> None:
    layers = items(route["routed_layers"]) or "no track"
    out.line(
        f"{name(route['net'])}: {number(_mm(route['routed_length_mm']))} mm of track, {route['via_count']} vias, {layers}"
        + (f", class {route['net_class']}" if route.get("net_class") else "")
    )
    out.scalar("note", route.get("note"))
    paths = [path for path in route.get("paths") or [] if path["connected"]]
    omitted = int(route.get("paths_omitted") or 0)
    if paths or omitted:
        out.table(
            "paths", ["from", "to", "mm", "vias", "per_layer_mm", "pour_mm", "delay_ps~"],
            [
                [
                    path.get("from"), path["to"], _mm(path.get("length_mm")), path.get("via_count"),
                    _pairs({layer: _mm(length) for layer, length in path["per_layer_mm"].items()}) if len(path.get("per_layer_mm") or {}) > 1 else "",
                    _mm(path.get("pour_span_mm")), round(path["delayPs"], 1) if path.get("delayPs") is not None else None,
                ]
                for path in paths
            ],
            total=len(route.get("paths") or []) + omitted,
        )
    apart = [path["to"] for path in route.get("paths") or [] if not path["connected"]]
    if apart:
        out.scalar("not_connected", items(apart, cap=PARTS_SHOWN))
    if segments:
        for path in paths:
            rows = []
            for step in path.get("segments") or []:
                place = _xy(step["at"]) if step["type"] == "via" else _line([step["from"], step["to"]])
                layer = f"{step['from_layer']}>{step['to_layer']}" if step["type"] == "via" else step["layer"]
                size = step.get("length_mm", step.get("span_mm", step.get("barrel_mm")))
                rows.append([step["type"], layer, step.get("width_mm"), _mm(size), place])
            out.table(f"path {path.get('from')} to {path['to']}", ["type", "layer", "width_mm", "mm", "at"], rows)
    for key in ("stubs", "islands", "unrouted"):
        if not route.get(key) and route.get(key) is not None:
            out.line(f"{key} 0")
    if route.get("stubs"):
        _table(out, "stubs", ("mm", "layers", "ends_at", "from > to"), route, "stubs",
               lambda s: [_mm(s["length_mm"]), items(s["layers"]), items(s.get("pads") or []) or s["termination"], _line([s["from"], s["to"]])])
    if route.get("islands"):
        _table(out, "islands", ("pads", "kinds", "layers", "region_mm x,y,w,h"), route, "islands",
               lambda i: [items(i["pads"]), items(i["kinds"]), items(i["layers"]), _box(i["region_mm"])])
    if route.get("unrouted"):
        _table(out, "unrouted", ("pad", "reason"), route, "unrouted", lambda u: [u["pad"], u["reason"]])


def topology(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output(more=_more("trace_route"))
    if _pending(out, structured):
        return out
    _head(out, arguments, structured)
    name = _names(structured)
    routes = structured["topology"]["nets"]
    segments = bool(arguments.get("segments"))
    if len(routes) <= 8 or segments:
        for route in routes:
            _route(out, route, name, segments)
    else:
        # Many nets: one row each, and only what is not plain in rows of its own.
        out.table(
            "nets", ["net", "mm", "vias", "layers", "stubs", "longest_stub_mm", "islands", "unrouted"],
            [
                [
                    name(r["net"]), _mm(r["routed_length_mm"]), r["via_count"], items(r["routed_layers"]),
                    (len(r.get("stubs") or []) + int(r.get("stubs_omitted") or 0)) or "",
                    max((_mm(s["length_mm"]) for s in r.get("stubs") or []), default=""),
                    len(r.get("islands") or []) or "", len(r.get("unrouted") or []) or "",
                ]
                for r in routes
            ],
        )
        out.line("Name up to 8 nets for their paths and stubs.")
    sources = sorted({
        path["delaySource"] for route in routes for path in route.get("paths") or [] if path.get("delaySource")
    })
    if sources and len(routes) <= 8:
        pours = any(path.get("delayExcludesPour") for route in routes for path in route.get("paths") or [])
        out.scalar("delay_ps~", f"estimated from {items(sources)}" + ("; poured copper is left out of it" if pours else ""))
    return out


# ------------------------------------------------------------------ planes


def _references(row: Mapping[str, Any], name: Names) -> str:
    return items(
        f"{layer['layer']}({name(layer['copper_net'])})" if layer.get("copper_net") else f"{layer['layer']}(no copper)"
        for layer in row["reference_layers"]
    )


def _return_path(row: Mapping[str, Any]) -> str:
    kind = row["return"]
    via, part = row.get("stitching_via"), row.get("bridging_part")
    if kind == "stitching-via":
        return f"{via['kind']} {number(_mm(via['distance_mm']))} mm away at {_xy(via['at'])}" if via else "no via joins them"
    if kind == "bridging-part":
        return f"{part['ref']} {part['value']} {number(_mm(part['distance_mm']))} mm away" if part else "no part joins them"
    return kind


def planes(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output(more=_more("inspect_planes"))
    if _pending(out, structured):
        return out
    _head(out, arguments, structured)
    name = _names(structured)

    def side(reference: Any) -> str:
        return f"{reference['layer']}({name(reference['net'])})" if reference else "none"

    found = structured.get("voids")
    if found is not None:
        out.scalar("reference", items(name(net) for net in found["reference"]))
        if found.get("pads") is not None:
            pads = found["pads"]
            whole = [pad for pad in pads if pad["coverage"] >= 1.0]
            omitted = int(found.get("pads_omitted") or 0)
            out.scalar("pads", f"{len(pads)} looked at" + (f", {omitted} left out by limit" if omitted else ""))
            out.scalar("fully_covered", items((f"{pad['pad']}/{pad['layer']}" for pad in whole), cap=PARTS_SHOWN))
            out.table(
                "partly_covered", ["pad", "net", "pad_layer", "plane", "covered", "voids", "largest_mm2", "largest x,y,w,h"],
                [
                    [
                        pad["pad"], name(pad["net"]), pad["pad_layer"], pad["layer"], pad["coverage"], len(pad["voids"]),
                        *((_mm(pad["voids"][0]["area_mm2"]), _box(pad["voids"][0]["bbox"])) if pad["voids"] else ("", "")),
                    ]
                    for pad in pads if pad["coverage"] < 1.0
                ],
            )
        else:
            out.scalar("region_mm", _box(found.get("region_mm")))
            out.table(
                "layers", ["layer", "area_mm2", "open_share", "voids", "largest_mm2", "largest x,y,w,h", "narrowest_neck_mm", "neck from > to"],
                [
                    [
                        row["layer"], _mm(row["area_mm2"]), row.get("open_fraction"), row["void_count"],
                        _mm((row.get("largest_void") or {}).get("area_mm2")), _box((row.get("largest_void") or {}).get("bbox")),
                        _mm((row.get("narrowest_neck") or {}).get("width_mm")), _line((row.get("narrowest_neck") or {}).get("segment")),
                    ]
                    for row in found.get("layers") or []
                ],
                keep=("open_share",),
            )
        return out

    found = structured["plane"]
    matched = found["nets"]
    out.scalar("nets", items(name(net) for net in matched) if len(matched) <= NETS_ECHOED else f"{len(matched)} matched")
    out.scalar("reference", items(name(net) for net in found["reference"]) + f", {found['sides']}")
    out.scalar("guard_mm", found.get("guard_mm") or None)
    _table(out, "uncovered", ("net", "layer", "planes", "mm", "from > to", "edge_only", "at_own_hole"), found, "uncovered",
           lambda u: [
               name(u["net"]), u["layer"], _references(u, name), _mm(u["length_mm"]),
               _line([u["start"], u["end"]]) if u.get("start") and u.get("end") else "",
               1 if u["edge_only"] else "", 1 if u["at_own_hole"] else "",
           ])
    _table(out, "splits_crossed", ("net", "layer", "plane", "between", "gap_mm", "at"), found, "splits",
           lambda s: [name(s["net"]), s["layer"], s["reference_layer"], items(name(net) for net in s["between"]), _mm(s["gap_mm"]), _xy(s["at"])])
    _table(out, "layer_changes", ("net", "at", "layers", "reference_before", "reference_after", "return_path"), found, "layerChanges",
           lambda c: [
               name(c["net"]), _xy(c["at"]), f"{c['from_layer']}>{c['to_layer']}", side(c.get("reference_before")),
               side(c.get("reference_after")), _return_path(c),
           ])
    _table(out, "nearest_plane_edge", ("net", "layer", "plane", "mm", "at"), found, "edgeProximity",
           lambda e: [name(e["net"]), e["layer"], e["reference_layer"], _mm(e["distance_mm"]), _xy(e["witness"]["segment"][0])])
    return out


# ------------------------------------------------------------------ render


def _outside(marks: Any, region: Mapping[str, float]) -> list[str]:
    """The point marks beyond the picture's edge, by label or place."""

    left, top = region["x"], region["y"]
    right, bottom = left + region["width"], top + region["height"]
    points = [mark for mark in marks or [] if isinstance(mark.get("at"), list) and len(mark["at"]) == 2]
    return [
        str(mark.get("label") or _xy(mark["at"]))
        for mark in points
        if not (left <= mark["at"][0] <= right and top <= mark["at"][1] <= bottom)
    ]


def picture(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output()
    if _pending(out, structured):
        return out
    _head(out, arguments, structured)
    name = _names(structured)
    found = structured["picture"]
    out.scalar(
        "image", f"{found['width_px']}x{found['height_px']} px, {number(found['scale_mm_per_px'])} mm/px, "
        f"x,y,w,h {_box(found['region_mm'])} mm",
    )
    out.scalar("layers", items(found["layers"], cap=32) + (" (last on top)" if len(found["layers"]) > 1 else ""))
    legend = found["legend"]
    connected = found.get("connected")
    if connected is not None:
        depth = f", {connected['depth']} hop{'s' if connected['depth'] > 1 else ''}" if connected.get("depth") else ""
        out.scalar("connected_to", (connected.get("reference") or name(connected.get("net"))) + depth)
        if connected.get("onBoard") is False:
            out.line(f"{connected['reference']} has no footprint of its own on the board, so the picture frames its nets.")
        if not connected["nets"]:
            out.line("No net to draw: every net of it is a power net." if connected["powerNets"] else "It has no connected net.")
        out.scalar("parts", items(connected["parts"], cap=PARTS_SHOWN))
        if connected["powerNets"]:
            shown = "power_nets_drawn" if arguments.get("power_nets") else "power_nets_not_drawn"
            out.scalar(shown, items((name(net) for net in connected["powerNets"]), cap=PARTS_SHOWN))
        if connected["netsLeftOut"]:
            out.scalar("nets_left_out", f"{connected['netsLeftOut']}, of large neighbours, that do not tie back to it")
        place = {net: at for at, net in reversed(list(enumerate(connected["nets"])))}
        legend = sorted(legend, key=lambda row: place.get(row.get("net"), len(place)))
    outside = _outside(arguments.get("marks"), found["region_mm"])
    if outside:
        out.scalar("marks_outside_the_picture", items(outside))
    if found.get("nets_without_copper"):
        out.scalar("nets_without_copper", items((name(net) for net in found["nets_without_copper"]), cap=PARTS_SHOWN))
    own = [row for row in legend if row.get("net")]
    general = [row for row in legend if not row.get("net")]
    if general:
        out.scalar("pads_and_layers", " ".join(f"{items(row['layers'])}={row['color']}" for row in general))
    named = connected is not None or arguments.get("nets")
    out.table("colors", ["net", "color", "layers"], [[name(row["net"]), row["color"], items(row["layers"])] for row in own],
              limit=NAMED_LEGEND_SHOWN if named else LEGEND_SHOWN)
    out.more = lambda done: None if named or "colors" not in done.cut else "render_copper(nets=[...]) lists those nets' colours"
    unlabelled = [row for row in found["labels"] if row["placement"] == "table"]
    if unlabelled:
        out.table("pads_without_room_for_a_label", ["pad", "net", "at"],
                  [[row["label"], name(row["net"]), _xy([row["x_mm"], row["y_mm"]])] for row in unlabelled], limit=LEGEND_SHOWN)
    return out


compact.renders("layout_digest", digest, budget=5_000)
compact.renders("measure_layout", measure, budget=6_000)
compact.renders("trace_route", topology, budget=6_000)
compact.renders("inspect_planes", planes, budget=6_000)
compact.renders("render_copper", picture, budget=4_000)
