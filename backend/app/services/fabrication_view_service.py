"""View model for one fabrication package: layers, board extent, drill tools.

Design Comparison already parses Gerber and Excellon files and draws them as SVG,
but only as a two-revision diff.  This module answers the single-revision
question: what is in this package, how big is the board, which holes does it
drill, and what does each layer look like.  It adds no parser of its own; the
parsing, layer discovery and drawing all belong to ``fabrication_compare_service``.

Pure: files in, view model and SVG out.  Where the files come from (a Release
Studio build, committed outputs) is the caller's business.
"""

from __future__ import annotations

import json
import logging
import os
import re
import tempfile
import threading
from collections import Counter, OrderedDict
from dataclasses import dataclass, field, replace
from pathlib import Path
from typing import Any, Dict, List, Mapping, Optional, Sequence, Tuple

from app.core import errors
from app.services import fabrication_compare_service as fab

logger = logging.getLogger(__name__)
_NATIVE_VIEW_TIMEOUT_MS = 120_000
_NATIVE_VIEW_TIMEOUT_SECONDS = _NATIVE_VIEW_TIMEOUT_MS / 1000.0


def _bundle_cli():
    try:
        from app.services.design_bundle import cli as bundle_cli
    except ImportError:
        return None
    return bundle_cli


def render_engine() -> str:
    """Active rendering engine namespace: ``"native"`` when ``prism-kicad`` is located, else ``"python"``."""

    bundle_cli = _bundle_cli()
    if bundle_cli is not None and bundle_cli.locate() is not None:
        return "native"
    return "python"

#: Role names the viewer groups and colours by.
ROLES = ("silk", "paste", "mask", "copper", "outline", "drill", "other")

#: KiCad's own colours, as the Visualizer and Design Comparison draw them, so a layer
#: is the same colour wherever it is looked at. Each is drawn fully opaque.
_COLOURS = {
    ("copper", "top"): "#c83434",
    ("copper", "bottom"): "#4d7fc4",
    ("copper", "inner"): "#7fc87f",
    ("mask", "top"): "#d864ff",
    ("mask", "bottom"): "#02ffee",
    ("silk", "top"): "#f2eda1",
    ("silk", "bottom"): "#e8b2a7",
    ("paste", "top"): "#b4a09a",
    ("paste", "bottom"): "#00c2c2",
    ("outline", "both"): "#d0d2cd",
    ("drill", "both"): "#e3b72e",
}
#: The rest of KiCad's layers, by layer id.
_OTHER_COLOURS = {
    "f.adhesive": "#840084",
    "b.adhesive": "#000084",
    "f.fab": "#afafaf",
    "b.fab": "#585d84",
    "f.courtyard": "#ff26e2",
    "b.courtyard": "#26e9ff",
    "margin": "#ff26e2",
    "user.drawings": "#c2c2c2",
    "user.comments": "#5994dc",
    "user.eco1": "#b4dbd2",
    "user.eco2": "#d8c852",
    "user.1": "#c2c2c2",
    "user.2": "#5994dc",
    "user.3": "#b4dbd2",
    "user.4": "#d8c852",
    "user.5": "#c2c2c2",
    "user.6": "#5994dc",
    "user.7": "#b4dbd2",
    "user.8": "#d8c852",
    "user.9": "#e8b2a7",
}
_FALLBACK_COLOUR = "#afafaf"

#: The plot is first drawn white on black. A layer with nothing cleared is then drawn
#: straight in its colour; one with clear polarity (or an aperture with a hole) uses
#: that plot as a mask and fills its colour through it, so a cleared area cuts the
#: layer's own artwork without painting over the layers behind it. Either way the SVG
#: is its colour, fully opaque, where something is plotted and transparent elsewhere.
_MASK_ON = "#ffffff"
_MASK_OFF = "#000000"
_MASK_ID = "layer"

#: Bump whenever `svg()` draws differently. Layer URLs carry it, so a browser that
#: holds a year-long cached SVG from an older drawing fetches the new one instead
#: of stacking stale artwork (an opaque black layer once hid everything under it).
#: 4: drill maps left out of a package, which changes the extent layers are drawn on.
#: 5: Rust prism-gerber renderer (aperture hole cut-outs, mask compositing, inline min-stroke ladder).
RENDER_VERSION = 5

#: A drawn line is never thinner than this on screen. A 0.1 mm silkscreen or outline
#: line is a fraction of a pixel when the whole board is in view, and anti-aliasing
#: then dims it well below its layer colour. 1.5 px always leaves at least three
#: quarters of a pixel fully covered, so the line reads in its own colour.
MIN_STROKE_PX = 1.5
#: How an SVG learns the size it is drawn at: an image SVG evaluates `width` media
#: queries against its own rendered width. One rule per step, each setting the
#: length of a pixel; steps are 20 % apart, so the line is at most 1.8 px.
_LADDER_FROM_PX = 160.0
_LADDER_TO_PX = 30000.0
_LADDER_STEP = 1.2
_POLYLINE_STROKE = re.compile(r'(<polyline\b[^>]*?) stroke-width="([0-9.]+)"')
_CIRCLE_RADIUS = re.compile(r'(<circle\b[^>]*?) r="([0-9.]+)"')


def with_minimum_stroke(svg: str, extent_mm: float, holes: bool = False) -> str:
    """The SVG with every drawn line at least ``MIN_STROKE_PX`` wide where it is shown.

    Only polylines (tracks, legend, profile, outlines); the lines inside an
    aperture macro are part of a pad's shape and keep their size. Beyond the
    ladder, or in a viewer that ignores it, a line is just its own width.

    ``holes`` gives a drill layer's circles the same minimum as a diameter: a
    0.3 mm hole is a dot smaller than a pixel with the whole board in view, and
    dims the same way a thin line does. Pads and vias are left true to size.
    """

    rules = []
    width = _LADDER_FROM_PX
    while width <= _LADDER_TO_PX:
        pixel_mm = MIN_STROKE_PX * extent_mm / width
        rules.append(f"@media (min-width:{round(width)}px){{svg{{--m:{pixel_mm:.6f}px}}}}")
        width *= _LADDER_STEP

    def widen(match: "re.Match[str]") -> str:
        value = match.group(2)
        return (
            f'{match.group(1)} stroke-width="{value}"'
            f' style="stroke-width:max({value}px,var(--m,0px))"'
        )

    def enlarge(match: "re.Match[str]") -> str:
        value = match.group(2)
        return f'{match.group(1)} r="{value}" style="r:max({value}px,calc(var(--m,0px)/2))"'

    body = _POLYLINE_STROKE.sub(widen, svg)
    if holes:
        body = _CIRCLE_RADIUS.sub(enlarge, body)
    head = body.index(">", body.index("<svg")) + 1
    return body[:head] + "<style>" + "".join(rules) + "</style>" + body[head:]


#: Top of the stack first. Within a side the order follows how a board is built.
_ROLE_RANK = {"silk": 0, "paste": 1, "mask": 2, "copper": 3}
_SIDE_RANK = {"top": 0, "inner": 1, "bottom": 2, "both": 3}


class FabricationViewError(errors.NotFound):
    """The package holds nothing the viewer can draw."""


@dataclass(frozen=True)
class LayerInfo:
    id: str
    name: str
    function: str
    role: str
    side: str
    colour: str
    filename: str
    kind: str

    def as_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "function": self.function,
            "role": self.role,
            "side": self.side,
            "colour": self.colour,
            "file": self.filename,
            "kind": self.kind,
        }


#: Protel extensions, the convention KiCad, Altium and most CAM tools share.
_EXTENSION_ROLES: Dict[str, Tuple[str, str]] = {
    "gtl": ("copper", "top"), "gbl": ("copper", "bottom"),
    "gts": ("mask", "top"), "gbs": ("mask", "bottom"),
    "gto": ("silk", "top"), "gbo": ("silk", "bottom"),
    "gtp": ("paste", "top"), "gbp": ("paste", "bottom"),
    "gm1": ("outline", "both"), "gko": ("outline", "both"),
}
_TOKEN = re.compile(r"[A-Z]+(?![a-z])|[A-Z]?[a-z]+|\d+")
_TOP = {"top", "front", "f"}
_BOTTOM = {"bottom", "bot", "back", "b"}


def _classify_by_name(filename: str, name: str) -> Optional[Tuple[str, str]]:
    """Role and side of a layer a CAM tool named but did not attribute.

    Gerber X2 says what a file is.  Older exports and plugins (the JLCPCB one
    writes ``CuTop.gbr``, ``SilkBottom.gbr``) say it only in the name, so this
    reads the extension first and then the words in the name.  It is a fallback
    for files with no declared function, never an override of one.
    """

    suffix = Path(filename).suffix.lstrip(".").casefold()
    if suffix in _EXTENSION_ROLES:
        return _EXTENSION_ROLES[suffix]
    if re.fullmatch(r"g\d+", suffix):
        return "copper", "inner"
    tokens = [token.casefold() for token in _TOKEN.findall(name)]
    joined = "".join(tokens)
    if any(word in joined for word in ("edge", "outline", "profile")):
        return "outline", "both"
    side = "top" if _TOP & set(tokens) else "bottom" if _BOTTOM & set(tokens) else "both"
    for word, role in (("mask", "mask"), ("paste", "paste"), ("silk", "silk"), ("legend", "silk")):
        if word in joined:
            return role, side
    if {"cu", "copper"} & set(tokens):
        inner = bool(re.search(r"(?<![a-z])(in|inner|l)\d+", joined))
        return "copper", "inner" if inner and side == "both" else side
    return None


def classify(
    function: str, kind: str, filename: str = "", name: str = ""
) -> Tuple[str, str]:
    """Role and side of a layer from its Gerber X2 file function.

    ``Copper,L1,Top`` / ``Soldermask,Bot`` / ``Legend,Top`` / ``Profile,NP`` /
    ``NCDrill``.  A layer with no declared function falls back to its file name.
    Anything still unrecognised is ``other`` rather than dropped, so a package the
    viewer does not understand lists every file it holds.
    """

    if kind == "excellon":
        return "drill", "both"
    if function.startswith("Unknown"):
        guessed = _classify_by_name(filename, name or filename)
        if guessed:
            return guessed
    parts = [part.strip() for part in function.split(",")]
    head = parts[0].casefold()
    tail = parts[-1].casefold()
    side = {"top": "top", "bot": "bottom", "inr": "inner"}.get(tail, "both")
    if head == "copper":
        return "copper", side
    if head == "soldermask":
        return "mask", side
    if head == "legend":
        return "silk", side
    if head in {"paste", "solderpaste"}:
        return "paste", side
    if head == "profile":
        return "outline", "both"
    return "other", side if side != "inner" else "both"


def _natural(name: str) -> Tuple[Any, ...]:
    """``In2.Cu`` before ``In10.Cu``: digit runs compare as numbers."""

    return tuple(int(part) if part.isdigit() else part.casefold() for part in re.split(r"(\d+)", name))


def _sort_key(info: LayerInfo) -> Tuple[Any, ...]:
    if info.role in _ROLE_RANK:
        # Group by side first so the list reads top to bottom through the board.
        return (_SIDE_RANK[info.side], _ROLE_RANK[info.role], _natural(info.name))
    return (10 + ROLES.index(info.role), 0, _natural(info.name))


_PLATING = re.compile(r"(?<![a-z])(n?pth)(?![a-z])", re.IGNORECASE)


def _board_prefix(filenames: Sequence[str]) -> str:
    """The board name every file of the package starts with, through its last ``-`` or ``_``.

    ``USB-PD-Trigger-Board-PTH.drl`` and ``USB-PD-Trigger-Board-NPTH.drl`` share
    ``USB-PD-Trigger-Board-``. A package of one file has no shared name.
    """

    stems = [Path(name).stem for name in filenames]
    if len(stems) < 2:
        return ""
    shared = os.path.commonprefix(stems)
    cut = max(shared.rfind("-"), shared.rfind("_"))
    return shared[: cut + 1] if cut >= 0 else ""


def display_names(layers: Sequence[fab.FabricationLayer]) -> List[str]:
    """A name for each layer that a reader can tell apart from the others.

    Discovery names a layer by its Gerber function or by KiCad's file-name
    convention. A drill program is named by its plating (``Drill (PTH)``). Where
    two layers still read the same, the file name without the board name the
    package shares is used, and the whole file name only if that is ambiguous too.
    """

    prefix = _board_prefix([layer.filename for layer in layers])

    def label(layer: fab.FabricationLayer) -> str:
        stem = Path(layer.filename).stem
        return stem[len(prefix):] if prefix and stem.startswith(prefix) else stem

    names: List[str] = []
    for layer in layers:
        name = layer.name
        if layer.kind == "excellon":
            plating = _PLATING.search(label(layer))
            name = f"Drill ({plating.group(1).upper()})" if plating else name
        names.append(name)
    for fallback in (
        lambda layer: f"Drill ({label(layer)})" if layer.kind == "excellon" else label(layer).replace("_", "."),
        lambda layer: layer.filename,
    ):
        counts = Counter(names)
        names = [
            fallback(layer) if counts[name] > 1 else name for layer, name in zip(layers, names)
        ]
    return names


def _unique_ids(layers: Sequence[fab.FabricationLayer]) -> List[str]:
    seen: Counter = Counter()
    ids: List[str] = []
    for layer in layers:
        base = fab.safe_name(layer.name).casefold()
        seen[base] += 1
        ids.append(base if seen[base] == 1 else f"{base}-{seen[base]}")
    return ids


#: A drill map declares itself in its header (KiCad writes ``%TF.FileFunction,Drillmap*%``).
_DRILL_MAP_FUNCTION = re.compile(rb"%TF\.FileFunction,Drillmap", re.IGNORECASE)
_DRILL_MAP_NAME = re.compile(r"(drl|drill)[-_]?map", re.IGNORECASE)
#: The header is where a Gerber file's attributes are; no need to scan a whole plot.
_HEADER_BYTES = 4096


def is_drill_map(name: str, data: bytes) -> bool:
    """A drill map is a drawing of the holes with a legend, not a layer of the board.

    Drawn with the layers, its legend sets the board's extent and its symbols
    sit over the holes, so it is left out of a package.
    """

    return bool(
        _DRILL_MAP_NAME.search(Path(name).name) or _DRILL_MAP_FUNCTION.search(data[:_HEADER_BYTES])
    )


_DRILL_SUFFIXES = (".drl", ".xln")


def _parent(path: str) -> str:
    return path.rsplit("/", 1)[0] if "/" in path else ""


def _within(folder: str, root: str) -> bool:
    return root == "" or folder == root or folder.startswith(f"{root}/")


def nearest_export(paths: Sequence[str]) -> List[str]:
    """The files of one Gerber export among the layer files under an opened folder.

    Each folder holding Gerbers is an export. The shallowest one is shown (by
    depth, then name), with its own subfolders; a folder of Gerbers nested in it
    or beside it is another export and is left out, so two exports (KiCad's
    plots beside a vendor pack's renamed copies, or an older revision) are never
    drawn as one board. Drill files outside every other export (a sibling
    ``Drill`` folder) belong to the shown one. With no Gerbers at all, every
    drill file is the package.
    """

    def gerber(path: str) -> bool:
        name = path.rsplit("/", 1)[-1].casefold()
        return not name.endswith(_DRILL_SUFFIXES + (".gbrjob",)) and not _DRILL_MAP_NAME.search(name)

    exports = {_parent(path) for path in paths if gerber(path)}
    if not exports:
        return list(paths)
    shown = min(exports, key=lambda folder: (0 if folder == "" else folder.count("/") + 1, folder))

    def owner(folder: str) -> Optional[str]:
        """The deepest export holding ``folder``."""

        holding = [export for export in exports if _within(folder, export)]
        return max(holding, key=len) if holding else None

    kept: List[str] = []
    for path in paths:
        found = owner(_parent(path))
        if found == shown or (found is None and path.casefold().endswith(_DRILL_SUFFIXES)):
            kept.append(path)
    return kept


def _write_flat_package(root: Path, files: Mapping[str, bytes]) -> int:
    """Write deduplicated non-drill-map package files flat under ``root``."""

    written: set[str] = set()
    for name in sorted(files, key=lambda item: (item.count("/"), item)):
        data = files[name]
        filename = Path(name).name
        if filename in written or is_drill_map(filename, data):
            continue
        written.add(filename)
        (root / filename).write_bytes(data)
    return len(written)


def layers_from_files(files: Mapping[str, bytes]) -> List[fab.FabricationLayer]:
    """Discover layers in an in-memory file set, by the same rules as a directory.

    Members arrive with their path (a dossier member, or a file in a subfolder of
    an output folder); only the file name matters to discovery, so the set is
    laid out flat. When two files share a name, the one nearest the top wins.
    Drill maps are not layers and are left out.
    """

    with tempfile.TemporaryDirectory(prefix="prism-fab-view-") as scratch:
        root = Path(scratch)
        _write_flat_package(root, files)
        return fab.read_layers(root)


def _from_files_native(
    files: Mapping[str, bytes],
    *,
    svg_dir: Optional[Path] = None,
    render_svgs: bool = True,
) -> Optional["FabricationPackage"]:
    """Build a ``FabricationPackage`` via ``prism-kicad fabrication view`` when installed."""

    bundle_cli = _bundle_cli()
    if bundle_cli is None or bundle_cli.locate() is None:
        return None
    with tempfile.TemporaryDirectory(prefix="prism-fab-view-in-") as scratch_in:
        in_root = Path(scratch_in)
        if _write_flat_package(in_root, files) == 0:
            raise FabricationViewError("No Gerber or drill files in this package")

        if not render_svgs and svg_dir is None:
            return _run_native_view(in_root, None, persist_dir=False)

        if svg_dir is not None:
            svg_dir.mkdir(parents=True, exist_ok=True)
            return _run_native_view(in_root, svg_dir, persist_dir=True)

        with tempfile.TemporaryDirectory(prefix="prism-fab-view-svg-") as scratch_svg:
            return _run_native_view(in_root, Path(scratch_svg), persist_dir=False)


def _package_from_view_doc(
    doc: Dict[str, Any],
    *,
    svg_dir: Optional[Path] = None,
    rendered_svgs: Optional[Dict[str, str]] = None,
    engine: str = "native",
) -> "FabricationPackage":
    layer_dicts = doc.get("layers") or []
    infos = [
        LayerInfo(
            id=str(item["id"]),
            name=str(item["name"]),
            function=str(item["function"]),
            role=str(item["role"]),
            side=str(item["side"]),
            colour=str(item["colour"]),
            filename=str(item["file"]),
            kind=str(item["kind"]),
        )
        for item in layer_dicts
    ]
    stubs = [
        fab.FabricationLayer(
            function=info.function,
            name=info.name,
            filename=info.filename,
            text="",
            kind=info.kind,
        )
        for info in infos
    ]
    raw_bounds = doc.get("bounds")
    bounds = (
        tuple(float(v) for v in raw_bounds)
        if isinstance(raw_bounds, list) and len(raw_bounds) == 4
        else None
    )
    warnings = {str(item["id"]): list(item.get("warnings") or []) for item in layer_dicts}

    if svg_dir is not None:
        svg_ids = frozenset(
            path.name.removesuffix(".svg")
            for path in svg_dir.glob("*.svg")
            if path.is_file()
        )
        return FabricationPackage(
            layers=stubs,
            infos=infos,
            _warnings=warnings,
            _bounds=bounds,
            _native_view=doc,
            _svg_dir=svg_dir,
            _svg_ids=svg_ids,
            _engine=engine,
        )

    return FabricationPackage(
        layers=stubs,
        infos=infos,
        _warnings=warnings,
        _bounds=bounds,
        _native_view=doc,
        _rendered_svgs=rendered_svgs,
        _svg_ids=frozenset(rendered_svgs or ()),
        _engine=engine,
    )


def _run_native_view(
    in_root: Path,
    render_root: Optional[Path],
    *,
    persist_dir: bool,
) -> Optional["FabricationPackage"]:
    bundle_cli = _bundle_cli()
    if bundle_cli is None:
        return None
    args = [
        "fabrication",
        "view",
        "--in",
        str(in_root),
        "--limit",
        f"timeout-ms={_NATIVE_VIEW_TIMEOUT_MS}",
    ]
    if render_root is not None:
        args.extend(["--render-dir", str(render_root)])
    outer_timeout = _NATIVE_VIEW_TIMEOUT_SECONDS + bundle_cli.OUTER_TIMEOUT_MARGIN_SECONDS
    try:
        done = bundle_cli.run_plain(args, timeout_seconds=outer_timeout)
    except bundle_cli.CliUnavailable:
        return None
    except bundle_cli.CliFailure as error:
        if error.code == "no-fabrication-layers":
            raise FabricationViewError("No Gerber or drill files in this package") from error
        bounded = fab.bounded_native_failure(error)
        if bounded is not None:
            raise bounded from error
        logger.warning("prism-kicad fabrication view failed, falling back to Python: %s", error)
        return None

    doc = done.document
    if not isinstance(doc, dict):
        return None

    if render_root is None:
        return _package_from_view_doc(doc)

    if persist_dir:
        return _package_from_view_doc(doc, svg_dir=render_root)

    rendered = {
        path.name.removesuffix(".svg"): path.read_text(encoding="utf-8")
        for path in render_root.glob("*.svg")
        if path.is_file()
    }
    return _package_from_view_doc(doc, rendered_svgs=rendered)


@dataclass
class FabricationPackage:
    """Parsed layers plus the extents every layer is drawn against."""

    layers: List[fab.FabricationLayer]
    infos: List[LayerInfo] = field(default_factory=list)
    _parsed: Dict[str, fab.GerberLayer] = field(default_factory=dict)
    _warnings: Dict[str, List[str]] = field(default_factory=dict)
    _bounds: Optional[Tuple[float, float, float, float]] = None
    _outline: Optional[Dict[str, Any]] = None
    _native_view: Optional[Dict[str, Any]] = None
    _rendered_svgs: Optional[Dict[str, str]] = None
    _svg_dir: Optional[Path] = None
    _svg_ids: frozenset[str] = field(default_factory=frozenset)
    _engine: str = "python"

    @classmethod
    def from_disk_cache(
        cls, bucket_dir: Path, *, engine: str = "native"
    ) -> Optional["FabricationPackage"]:
        """Load a published immutable disk cache bucket without re-parsing Gerbers."""

        if not (bucket_dir / ".ready").is_file():
            return None
        view_path = bucket_dir / "view.json"
        if not view_path.is_file():
            return None
        try:
            doc = json.loads(view_path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return None
        if not isinstance(doc, dict) or not isinstance(doc.get("layers"), list):
            return None
        try:
            return _package_from_view_doc(doc, svg_dir=bucket_dir, engine=engine)
        except (KeyError, TypeError, ValueError):
            return None

    @classmethod
    def from_files(
        cls,
        files: Mapping[str, bytes],
        *,
        svg_dir: Optional[Path] = None,
        render_svgs: bool = True,
    ) -> "FabricationPackage":
        native = _from_files_native(files, svg_dir=svg_dir, render_svgs=render_svgs)
        if native is not None:
            return native
        if svg_dir is not None and svg_dir.is_dir():
            # Wipe any partial SVGs a mid-render native crash may have left behind.
            for leftover in svg_dir.glob("*.svg"):
                leftover.unlink(missing_ok=True)
        layers = layers_from_files(files)
        if not layers:
            raise FabricationViewError("No Gerber or drill files in this package")
        package = cls(layers=layers)
        package._load()
        if svg_dir is not None and package._bounds is not None:
            svg_dir.mkdir(parents=True, exist_ok=True)
            written: set[str] = set()
            for info in package.infos:
                if info.id not in package._parsed:
                    continue
                content = package._render_python_svg(info.id)
                (svg_dir / f"{info.id}.svg").write_text(content, encoding="utf-8")
                written.add(info.id)
            package._svg_dir = svg_dir
            package._svg_ids = frozenset(written)
        return package

    def _load(self) -> None:
        infos: List[LayerInfo] = []
        names = display_names(self.layers)
        for layer, layer_id, name in zip(self.layers, _unique_ids(self.layers), names):
            role, side = classify(layer.function, layer.kind, layer.filename, layer.name)
            colour = (
                _OTHER_COLOURS.get(layer_id, _FALLBACK_COLOUR)
                if role == "other"
                else _COLOURS.get((role, side)) or _COLOURS.get((role, "both"), _FALLBACK_COLOUR)
            )
            read = fab.parse_excellon if layer.kind == "excellon" else fab.parse_gerber
            try:
                parsed = read(layer.text)
            except fab.GerberParseError as error:
                self._warnings[layer_id] = [str(error)]
            else:
                self._parsed[layer_id] = parsed
                self._warnings[layer_id] = sorted(set(parsed.warnings))
            infos.append(LayerInfo(
                id=layer_id, name=name,
                function=layer.function, role=role,
                side=side, colour=colour, filename=layer.filename, kind=layer.kind,
            ))
        infos.sort(key=_sort_key)
        self.infos = infos
        self._outline = fab.board_outline(self._outline_candidates(infos))
        self._bounds = self._extent()

    def _outline_candidates(self, infos: List[LayerInfo]) -> List[fab.FabricationLayer]:
        """The profile layer, under the name the outline finder looks for.

        It finds the board edge by KiCad's own layer name, which a plugin's
        ``EdgeCuts.gbr`` does not carry, so the layer classified as the profile
        is offered to it as ``Edge.Cuts``.
        """

        by_file = {layer.filename: layer for layer in self.layers}
        return [
            replace(by_file[info.filename], name="Edge.Cuts")
            for info in infos
            if info.role == "outline" and info.filename in by_file
        ]

    def _extent(self) -> Optional[Tuple[float, float, float, float]]:
        boxes: List[Tuple[float, float, float, float]] = []
        if self._outline:
            boxes.append(tuple(self._outline["bounds"]))  # type: ignore[arg-type]
        for parsed in self._parsed.values():
            box = fab.layer_bounds(parsed)
            if box is not None:
                # Gerber Y grows up; the board frame is KiCad's, Y down.
                boxes.append((box[0], -box[3], box[2], -box[1]))
        if not boxes:
            return None
        return (
            min(box[0] for box in boxes),
            min(box[1] for box in boxes),
            max(box[2] for box in boxes),
            max(box[3] for box in boxes),
        )

    def svg_file(self, layer_id: str) -> Optional[Path]:
        if self._svg_dir is None or layer_id not in self._svg_ids:
            return None
        candidate = self._svg_dir / f"{layer_id}.svg"
        return candidate if candidate.is_file() else None

    def svg(self, layer_id: str) -> str:
        if self._rendered_svgs is not None:
            return self._rendered_svgs[layer_id]
        if self._svg_dir is not None:
            if layer_id not in self._svg_ids:
                raise KeyError(layer_id)
            return (self._svg_dir / f"{layer_id}.svg").read_text(encoding="utf-8")
        return self._render_python_svg(layer_id)

    def _render_python_svg(self, layer_id: str) -> str:
        parsed = self._parsed.get(layer_id)
        info = next((item for item in self.infos if item.id == layer_id), None)
        if parsed is None or info is None or self._bounds is None:
            raise KeyError(layer_id)
        x0, y0, x1, y1 = self._bounds
        plot = fab.render_layer_svg(parsed, self._bounds, colour=_MASK_ON, background=_MASK_OFF)
        # The renderer's own SVG, minus its wrapper: a black rectangle, then the artwork.
        inner = plot[plot.index(">", plot.index("<svg")) + 1:plot.rindex("</svg>")]
        backdrop_end = inner.index("/>") + 2
        artwork = inner[backdrop_end:]
        box = f'x="{fab.svg_number(x0)}" y="{fab.svg_number(y0)}" width="{fab.svg_number(x1 - x0)}" height="{fab.svg_number(y1 - y0)}"'
        if f'"{_MASK_OFF}"' in artwork:
            # Something is cleared (clear polarity, or an aperture with a hole): fill the
            # colour through the plot as a mask, so the cut shows what is behind.
            body = (
                f'<defs><mask id="{_MASK_ID}" maskUnits="userSpaceOnUse" {box}>{inner}</mask></defs>'
                f'<rect {box} fill="{info.colour}" mask="url(#{_MASK_ID})"/>'
            )
        else:
            # Nothing is cleared, which is most layers: draw the artwork in the colour
            # directly. Same picture, and a mask costs the browser a second drawing.
            body = artwork.replace(f'"{_MASK_ON}"', f'"{info.colour}"')
        svg = (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{fab.svg_number(x0)} {fab.svg_number(y0)}'
            f' {fab.svg_number(x1 - x0)} {fab.svg_number(y1 - y0)}" preserveAspectRatio="xMidYMid meet">'
            f"{body}</svg>"
        )
        return with_minimum_stroke(svg, x1 - x0, holes=info.kind == "excellon")

    def drill_tools(self) -> List[Dict[str, Any]]:
        """One row per tool, hole count and slot count."""

        rows: List[Dict[str, Any]] = []
        for info in self.infos:
            parsed = self._parsed.get(info.id)
            if info.kind != "excellon" or parsed is None:
                continue
            hits: Counter = Counter()
            slots: Counter = Counter()
            for op in parsed.ops:
                (hits if op.kind == "flash" else slots)[op.aperture] += 1
            for key, aperture in parsed.apertures.items():
                if aperture.shape != "drill":
                    continue
                if not hits[key] and not slots[key]:
                    # Defined in the header and never used: nothing is drilled with it.
                    continue
                function = (aperture.macro or "").casefold()
                # The declared function decides; a file with none is read by its name,
                # where KiCad writes `-NPTH.drl` for the non-plated program.
                # The parser labels a tool with no attribute plain "drill".
                label = function if function not in ("", "drill") else info.filename.casefold()
                rows.append({
                    "diameter": aperture.params[0],
                    "plated": "nonplated" not in label and "npth" not in label,
                    "function": aperture.macro or "",
                    "hits": hits[key],
                    "slots": slots[key],
                    "file": info.filename,
                })
        rows.sort(key=lambda row: (not row["plated"], row["diameter"]))
        return rows

    def view(self) -> Dict[str, Any]:
        if self._native_view is not None:
            return self._native_view
        outline_bounds = self._outline["bounds"] if self._outline else None
        board = outline_bounds or (list(self._bounds) if self._bounds else None)
        tools = self.drill_tools()
        copper = [info for info in self.infos if info.role == "copper"]
        return {
            "present": True,
            "renderVersion": RENDER_VERSION,
            "bounds": list(self._bounds) if self._bounds else None,
            "board": board,
            "size": (
                {
                    "width": round(board[2] - board[0], 3),
                    "height": round(board[3] - board[1], 3),
                }
                if board
                else None
            ),
            "copperLayers": len(copper),
            "layers": [
                {**info.as_dict(), "warnings": self._warnings.get(info.id, [])}
                for info in self.infos
            ],
            "drill": {
                "tools": tools,
                "holes": sum(row["hits"] for row in tools),
                "slots": sum(row["slots"] for row in tools),
                "smallest": min((row["diameter"] for row in tools), default=None),
            },
        }


class BoundedCache:
    """A small bounded cache of parsed results, safe across request threads.

    A parsed package or placement view is expensive to build and cheap to hold
    only a few of, so this keeps the most recently used and drops the rest.
    """

    def __init__(self, size: int = 4) -> None:
        self._size = size
        self._items: "OrderedDict[Any, Any]" = OrderedDict()
        self._lock = threading.Lock()

    def get(self, key: Any) -> Optional[Any]:
        with self._lock:
            value = self._items.get(key)
            if value is not None:
                self._items.move_to_end(key)
            return value

    def put(self, key: Any, value: Any) -> None:
        with self._lock:
            self._items[key] = value
            while len(self._items) > self._size:
                self._items.popitem(last=False)

    def clear(self) -> None:
        with self._lock:
            self._items.clear()

    def __len__(self) -> int:
        return len(self._items)

    def __contains__(self, key: Any) -> bool:
        return key in self._items
