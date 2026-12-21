"""A revision's board at a glance: outline, stackup, counts and per-net routing.

Four members of the design bundle answer it, all produced at the parse stage
(``native/contracts/prism/field-maps``): ``projections/stackup.json``
(``prism.stackup.a0``), ``projections/route-metrics.json`` (``prism.route_metrics.a0``),
``projections/placements.json`` (``prism.placements.a1``) and
``projections/project.json`` (``prism.project.a0``). The semantic index adds the
component and net counts. Lengths in the members are nanometres; the summary is
millimetres, rounded to the micrometre.

A member that is final but absent (a project with no board has no stackup, no
routing and no placements) leaves its part of the summary empty rather than failing.
Bundle reads and JSON parsing block, so callers run ``load`` and ``summarize`` in a
worker thread.
"""

from __future__ import annotations

from typing import Any, Iterable

from app.services.design_query import index as design_index

STACKUP = "projections/stackup.json"
ROUTE_METRICS = "projections/route-metrics.json"
PLACEMENTS = "projections/placements.json"
PROJECT = "projections/project.json"
MEMBERS = (STACKUP, ROUTE_METRICS, PLACEMENTS, PROJECT)

#: The stackup layers a reviewer reads: copper, the dielectrics between, and the mask.
LAYER_KINDS = frozenset({"copper", "dielectric", "soldermask"})
#: Nets listed with their routing when none are asked for.
DEFAULT_TOP_NETS = 20
MAX_TOP_NETS = 200
MAX_NETS = 100
_NM = 1_000_000.0


def load(project: Any, commit: str) -> tuple[dict[str, Any], dict[str, Any]]:
    """``(members, headers)``: each ready bundle member's parsed JSON by path, and the read's response headers.

    Raises ``DesignDataPending`` / ``DesignDataFailed`` like every bundle read.
    """

    from app.services.design_bundle import consumer

    read = consumer.bundle_read("PROJECT_METADATA", str(project.id), commit, MEMBERS)
    members = {path: read.json(path) for path in MEMBERS if read.ready(path)}
    return members, read.response_headers()


def _mm(value: Any) -> float | None:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    return round(float(value) / _NM, 3)


def _outline(placements: dict[str, Any]) -> dict[str, Any] | None:
    bounds = placements.get("outlineBounds")
    if not isinstance(bounds, dict):
        return None
    low, high = bounds.get("minNm") or {}, bounds.get("maxNm") or {}
    values = [_mm(low.get("xNm")), _mm(low.get("yNm")), _mm(high.get("xNm")), _mm(high.get("yNm"))]
    if any(value is None for value in values):
        return None
    x0, y0, x1, y1 = values
    return {
        "minXMm": x0,
        "minYMm": y0,
        "maxXMm": x1,
        "maxYMm": y1,
        "widthMm": round(x1 - x0, 3),
        "heightMm": round(y1 - y0, 3),
    }


def _stackup(member: dict[str, Any]) -> dict[str, Any]:
    layers = []
    for layer in member.get("layers") or []:
        if layer.get("kind") not in LAYER_KINDS:
            continue  # one row per sub-layer: each counts toward the board thickness
        layers.append(
            {
                "name": str(layer.get("name") or ""),
                "kind": str(layer.get("kind") or ""),
                "type": str(layer.get("type") or ""),
                "material": str(layer.get("material") or ""),
                "thicknessMm": _mm(layer.get("thicknessNm")),
                "epsilonR": layer.get("epsilonR") if isinstance(layer.get("epsilonR"), (int, float)) else None,
            }
        )
    copper = [str(name) for name in member.get("copperLayers") or []]
    return {
        "present": bool(member.get("present", bool(layers))),
        "boardThicknessMm": _mm(member.get("boardThicknessNm")),
        "copperLayerCount": len(copper),
        "copperLayers": copper,
        "layers": layers,
    }


def _routing(member: dict[str, Any]) -> list[dict[str, Any]]:
    rows = []
    for entry in member.get("nets") or []:
        if not isinstance(entry, dict) or not entry.get("netName"):
            continue
        length = entry.get("routeLengthNm")
        rows.append(
            {
                "net": str(entry["netName"]),
                "lengthMm": _mm(length) if isinstance(length, (int, float)) else 0.0,
                "vias": int(entry.get("viaCount") or 0),
                "layers": [str(layer) for layer in entry.get("usedLayers") or []],
            }
        )
    return rows


def _find(rows: list[dict[str, Any]], name: str) -> dict[str, Any] | None:
    """The routing row for a net, under either spelling (``a/b`` or ``a{slash}b``) and without case."""

    plain = design_index.unescape_net_name(name)
    folded = plain.casefold()
    exact = None
    for row in rows:
        if row["net"] == name:
            return row
        printed = design_index.unescape_net_name(row["net"])
        if printed == plain:
            exact = exact or row
        elif exact is None and printed.casefold() == folded:
            exact = row
    return exact


def _net_classes(project: dict[str, Any]) -> list[dict[str, Any]]:
    rows = []
    for entry in project.get("netClasses") or []:
        if not isinstance(entry, dict) or not entry.get("name"):
            continue
        rows.append(
            {
                "name": str(entry["name"]),
                "trackWidthMm": _mm(entry.get("trackWidthNm")),
                "clearanceMm": _mm(entry.get("clearanceNm")),
                "viaDiameterMm": _mm(entry.get("viaDiameterNm")),
                "viaDrillMm": _mm(entry.get("viaDrillNm")),
            }
        )
    return rows


def summarize(
    members: dict[str, Any],
    index: dict[str, Any],
    *,
    nets: Iterable[str] | None = None,
    top_nets: int = DEFAULT_TOP_NETS,
) -> dict[str, Any]:
    """The summary: ``board``, ``stackup``, ``counts``, ``netClasses``, per-net ``routing`` and the nets asked for but not routed.

    ``nets`` names the nets whose routing is wanted; without it the ``top_nets``
    longest routes are listed (``0`` lists none). ``counts.vias`` is every via of the
    board, not only those on the nets listed.
    """

    stackup = _stackup(members.get(STACKUP) or {})
    placements = members.get(PLACEMENTS) or {}
    routing = _routing(members.get(ROUTE_METRICS) or {})
    project = members.get(PROJECT) or {}
    footprints = [item for item in placements.get("footprints") or [] if isinstance(item, dict)]
    spans = (members.get(STACKUP) or {}).get("viaSpans") or []
    vias = sum(int(span.get("count") or 0) for span in spans if isinstance(span, dict)) or sum(row["vias"] for row in routing)

    asked = [name for name in dict.fromkeys(nets or []) if name]
    missing: list[str] = []
    if asked:
        listed = []
        for name in asked[:MAX_NETS]:
            row = _find(routing, name)
            if row is None:
                missing.append(name)
            elif row not in listed:
                listed.append(row)
    else:
        limit = max(0, min(int(top_nets), MAX_TOP_NETS))
        listed = sorted(routing, key=lambda row: (-row["lengthMm"], -row["vias"], design_index.natural_key(row["net"])))[:limit]

    return {
        "project": {"name": project.get("projectName") or None, "file": project.get("projectFile") or None},
        "board": {"present": bool(members.get(PLACEMENTS)) or stackup["present"], "outline": _outline(placements)},
        "stackup": stackup,
        "counts": {
            "components": len(index.get("components") or []),
            "placements": len(footprints),
            "dnp": sum(1 for item in footprints if item.get("dnp")),
            "nets": len(index.get("nets") or []),
            "routedNets": len(routing),
            "vias": vias,
            "routeLengthMm": round(sum(row["lengthMm"] for row in routing), 3),
        },
        "netClasses": _net_classes(project),
        "routing": listed,
        "routingTotal": len(routing),
        "missingNets": missing,
    }
