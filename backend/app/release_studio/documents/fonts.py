"""Deterministic typography for Release Studio drawing sheets.

No font is resolved through fontconfig or the host operating system. KiCad
NewStroke comes from ``prism-kicad``, whose generator id covers the stroke font;
legacy OpenType faces are bundled with Prism and digest checked. Typography is a
technical configuration value and therefore part of the reproducible build.

NewStroke is measured from ``prism-kicad stroke-text --metrics`` (one process per
generator, cached in memory and on disk) and drawn from one batched
``prism-kicad stroke-text --request`` per document. Neither path runs a process
per string.
"""

from __future__ import annotations

import base64
import hashlib
import json
import os
import tempfile
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Literal, Mapping, Sequence

from fontTools.ttLib import TTFont

FontRole = Literal["display", "sans", "mono"]

FONT_ROOT = Path(__file__).with_name("fonts") / "geist-1.7.0"
NEWSTROKE_TYPOGRAPHY = "kicad-newstroke"

#: The typography a configuration gets when it declares none.
#:
#: Geist reads better than NewStroke at the sizes these sheets use, which is a
#: legibility judgement rather than a technical one -- NewStroke is a single
#: stroke weight designed for a plotter, and it thins out in a table.
#:
#: The trade is glyph coverage: NewStroke is KiCad's own font and sets the whole
#: drawing vocabulary, while Geist Mono has no U+2300 DIAMETER SIGN and no
#: U+2713 CHECK MARK.  A configured note using those degrades to the standard
#: note with the codepoint named, rather than rendering -- so a project that
#: writes "⌀ 0.3 mm" in its drill notes should select `kicad-newstroke`
#: explicitly.
DEFAULT_TYPOGRAPHY = "geist-pixel-square"


@dataclass(frozen=True, slots=True)
class FontAsset:
    key: str
    family: str
    filename: str
    sha256: str

    @property
    def path(self) -> Path:
        return FONT_ROOT / self.filename

    def bytes(self) -> bytes:
        payload = self.path.read_bytes()
        actual = hashlib.sha256(payload).hexdigest()
        if actual != self.sha256:
            raise RuntimeError(
                f"bundled font {self.filename} failed its digest check: "
                f"expected {self.sha256}, got {actual}"
            )
        return payload


@dataclass(frozen=True, slots=True)
class TypographyPreset:
    key: str
    label: str
    description: str
    display: FontAsset | None
    body: FontAsset | None
    body_bold: FontAsset | None

    def asset(self, role: FontRole, bold: bool = False) -> FontAsset:
        selected = self.display if role == "display" else (
            self.body_bold if bold else self.body
        )
        if selected is None:
            raise ValueError(f"typography preset {self.key!r} is vector-backed")
        return selected


_GEIST_MONO = FontAsset(
    "geist-mono-regular",
    "Geist Mono",
    "GeistMono-Regular.ttf",
    "bbb6715a406975fbde66d4d49bf3f77f746c1626f6121cb2998b759b9db91974",
)
_GEIST_MONO_BOLD = FontAsset(
    "geist-mono-semibold",
    "Geist Mono",
    "GeistMono-SemiBold.ttf",
    "5f73c5da73e5cfdd19319433253976c928c155190d1fb09dfc84a3adda65724b",
)

_PIXEL_ASSETS = {
    "square": FontAsset(
        "geist-pixel-square", "Geist Pixel Square", "GeistPixel-Square.ttf",
        "7a21a245a212e4fc7d806065df5fc2d264fc83f1ea9c376b10e66988db0c9f98",
    ),
    "grid": FontAsset(
        "geist-pixel-grid", "Geist Pixel Grid", "GeistPixel-Grid.ttf",
        "043e1a8873840785fe10515d8ef41d3de21b7bf2464c6a703a3438df5999de30",
    ),
    "circle": FontAsset(
        "geist-pixel-circle", "Geist Pixel Circle", "GeistPixel-Circle.ttf",
        "d2be9b9ff1b90876cdae5387d6f230ba4d67536544c23871eec0caca22b12de8",
    ),
    "triangle": FontAsset(
        "geist-pixel-triangle", "Geist Pixel Triangle", "GeistPixel-Triangle.ttf",
        "e5a3a66392aa3e93dcb03c0842aba6ec851eccc2a5f66d410d3a9aa8895db878",
    ),
    "line": FontAsset(
        "geist-pixel-line", "Geist Pixel Line", "GeistPixel-Line.ttf",
        "c10d082906b91337a2743bc3addee3acb1d11f6be40222c2c0efa26752aecd3e",
    ),
}

_DESCRIPTIONS = {
    "square": "Crisp technical labels with a classic digital-instrument character.",
    "grid": "A gridded drafting-display treatment for covers and section labels.",
    "circle": "Rounded indicator pixels inspired by lamps and dot-matrix panels.",
    "triangle": "Angular display pixels for a sharper electronics-instrument look.",
    "line": "A restrained segmented-line treatment reminiscent of test equipment.",
}

_GEIST_PRESETS: Mapping[str, TypographyPreset] = {
    f"geist-pixel-{variant}": TypographyPreset(
        key=f"geist-pixel-{variant}",
        label=f"Geist Pixel {variant.title()}",
        description=_DESCRIPTIONS[variant],
        display=asset,
        body=_GEIST_MONO,
        body_bold=_GEIST_MONO_BOLD,
    )
    for variant, asset in _PIXEL_ASSETS.items()
}

TYPOGRAPHY_PRESETS: Mapping[str, TypographyPreset] = {
    NEWSTROKE_TYPOGRAPHY: TypographyPreset(
        key=NEWSTROKE_TYPOGRAPHY,
        label="KiCad NewStroke",
        description=(
            "KiCad's native technical stroke lettering, rendered from the "
            "pinned kicad-monkey glyph data."
        ),
        display=None,
        body=None,
        body_bold=None,
    ),
    **_GEIST_PRESETS,
}


def typography_preset(key: str | None = None) -> TypographyPreset:
    selected = str(key or DEFAULT_TYPOGRAPHY).strip().lower()
    try:
        return TYPOGRAPHY_PRESETS[selected]
    except KeyError as exc:
        supported = ", ".join(sorted(TYPOGRAPHY_PRESETS))
        raise ValueError(f"unknown typography preset {selected!r}; choose one of: {supported}") from exc


def is_newstroke(key: str | None = None) -> bool:
    return typography_preset(key).key == NEWSTROKE_TYPOGRAPHY


#: Bound on one ``prism-kicad stroke-text``/``drawing-sheet`` invocation. Both
#: are CPU work over a sheet's runs and never touch the network, so the limit is
#: generous rather than load-sensitive.
CLI_TIMEOUT_SECONDS = 120.0


def _bundle_cli():
    """The design-bundle CLI seam: one locator and one process contract."""

    from app.services.design_bundle import cli as bundle_cli

    return bundle_cli


def prism_kicad_generator_digest() -> str:
    """``prism-kicad version``'s generator digest (cli-spec.md §5.1).

    The stroke font and the default worksheet are compiled into the CLI, so the
    generator id is what identifies them; there is no separate glyph corpus.
    """

    return _bundle_cli().generator().digest


def resource_bundle_digest() -> str:
    """Identity of every bundled resource that can affect released documents."""

    assets = {
        asset.filename: asset.sha256
        for preset in TYPOGRAPHY_PRESETS.values()
        for asset in (preset.display, preset.body, preset.body_bold)
        if asset is not None
    }
    # The stroke font and the default drawing sheet are part of prism-kicad, so
    # its generator digest stands in for their bytes. A host without the CLI
    # cannot compose a release document at all (the drawing sheet comes from
    # it), so falling back to an empty marker only keeps configuration-only
    # callers -- which never reach a released digest -- working.
    try:
        assets["prism-kicad/generator"] = prism_kicad_generator_digest()
    except (_bundle_cli().CliUnavailable, _bundle_cli().CliFailure):
        assets["prism-kicad/generator"] = ""
    canonical = "".join(
        f"{filename}\0{digest}\n" for filename, digest in sorted(assets.items())
    )
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


# ---------------------------------------------------------------------------
# NewStroke metrics: one `stroke-text --metrics` per generator
# ---------------------------------------------------------------------------


@dataclass(frozen=True, slots=True)
class _StrokeFontMetrics:
    """The per-glyph advance table (cli-spec.md §5.9)."""

    space_width: float
    super_sub_size_multiplier: float
    advances: Mapping[int, float]

    def _plain(self, text: str, scale: float) -> float:
        total = 0.0
        for char in text:
            if char == " ":
                total += self.space_width * scale
            else:
                total += self.advances.get(ord(char), 0.0) * scale
        return total

    def _nodes(
        self, text: str, index: int, *, stop: bool, styled: bool
    ) -> tuple[float, int]:
        """KiCad markup's contribution: ``^{}``/``_{}`` shrink, ``~{}`` does not."""

        total = 0.0
        while index < len(text):
            char = text[index]
            if stop and char == "}":
                return total, index + 1
            if index + 1 < len(text) and char in "^_~" and text[index + 1] == "{":
                inner, index = self._nodes(
                    text, index + 2, stop=True, styled=styled or char in "^_"
                )
                total += inner
                continue
            total += self._plain(char, self.super_sub_size_multiplier if styled else 1.0)
            index += 1
        return total, index

    def advance(self, text: str) -> float:
        """The string's advance in nominal sizes, as ``_calculate_text_width``."""

        if not any(marker in text for marker in ("~{", "^{", "_{")):
            return self._plain(text, 1.0)
        return self._nodes(text, 0, stop=False, styled=False)[0]


_METRICS: dict[str, _StrokeFontMetrics] = {}


def _metrics_cache_path(generator: str) -> Path:
    from app.core.config import settings

    return (
        Path(settings.KICAD_PROJECTS_ROOT).expanduser()
        / ".kicad-prism"
        / "stroke-text-metrics"
        / f"{generator}.json"
    )


def _parse_metrics(document: Mapping[str, object]) -> _StrokeFontMetrics:
    if document.get("schema") != "prism.cli.stroke_font_metrics.a0":
        raise ValueError("stroke font metrics document has the wrong schema")
    advances = document["advances"]
    if not isinstance(advances, Mapping):
        raise ValueError("stroke font metrics has no advance table")
    return _StrokeFontMetrics(
        space_width=float(document["space_width"]),
        super_sub_size_multiplier=float(document["super_sub_size_multiplier"]),
        advances={int(code): float(value) for code, value in advances.items()},
    )


def _write_metrics_cache(path: Path, document: Mapping[str, object]) -> None:
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        payload = json.dumps(document, sort_keys=True, separators=(",", ":"))
        with tempfile.NamedTemporaryFile(
            "w",
            encoding="utf-8",
            dir=path.parent,
            prefix=f".{path.name}.",
            suffix=".tmp",
            delete=False,
        ) as handle:
            handle.write(payload)
            temporary = Path(handle.name)
        os.replace(temporary, path)
    except OSError:
        # A read-only projects root costs the next process one invocation, not
        # correctness: the cache is derived state only.
        return


def _stroke_metrics() -> _StrokeFontMetrics:
    """The NewStroke advance table for the current generator, cached."""

    generator = prism_kicad_generator_digest()
    cached = _METRICS.get(generator)
    if cached is not None:
        return cached

    path = _metrics_cache_path(generator)
    try:
        document = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        document = None
    if isinstance(document, dict):
        try:
            metrics = _parse_metrics(document)
        except (KeyError, TypeError, ValueError):
            metrics = None
        if metrics is not None:
            _METRICS[generator] = metrics
            return metrics

    document = _bundle_cli().run(
        ["stroke-text", "--metrics"],
        timeout_seconds=CLI_TIMEOUT_SECONDS,
        expect="prism.cli.stroke_font_metrics.a0",
    ).document
    if document is None:  # pragma: no cover - the CLI contract guarantees one
        raise RuntimeError("prism-kicad stroke-text --metrics printed no document")
    metrics = _parse_metrics(document)
    _write_metrics_cache(path, document)
    _METRICS[generator] = metrics
    return metrics


# ---------------------------------------------------------------------------
# NewStroke polylines: one `stroke-text --request` per batch
# ---------------------------------------------------------------------------

#: ``(text, x, y, size, anchor)``: the fields a rendered run depends on.
StrokeTextRun = tuple[str, float, float, float, str]


@dataclass(frozen=True, slots=True)
class StrokeTextBatch:
    """The polylines of one batch of NewStroke runs, keyed by run."""

    by_run: Mapping[StrokeTextRun, tuple[tuple[tuple[float, float], ...], ...]]

    def polylines(
        self,
        value: str,
        *,
        x: float,
        y: float,
        size: float,
        anchor: str = "start",
    ) -> tuple[tuple[tuple[float, float], ...], ...]:
        return self.by_run.get((value, x, y, size, anchor), ())


EMPTY_STROKE_TEXT = StrokeTextBatch({})


def render_stroke_text(runs: Sequence[StrokeTextRun]) -> StrokeTextBatch:
    """Render every run of one document in a single ``stroke-text --request``."""

    unique = list(dict.fromkeys(runs))
    if not unique:
        return EMPTY_STROKE_TEXT
    request = {
        "schema": "prism.stroke_text.request.a0",
        "runs": [
            {
                "text": text,
                "x_mm": x,
                "y_mm": y,
                "size_mm": size,
                "h_align": {"start": "left", "middle": "center", "end": "right"}.get(
                    anchor, "left"
                ),
                "v_align": "bottom",
            }
            for text, x, y, size, anchor in unique
        ],
    }
    with tempfile.NamedTemporaryFile(
        "w", encoding="utf-8", suffix=".json", prefix="prism-stroke-text-", delete=False
    ) as handle:
        json.dump(request, handle, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
        path = handle.name
    try:
        document = _bundle_cli().run(
            ["stroke-text", "--request", path],
            timeout_seconds=CLI_TIMEOUT_SECONDS,
            expect="prism.cli.stroke_text_result.a0",
        ).document
    finally:
        try:
            os.unlink(path)
        except OSError:
            pass
    if document is None:  # pragma: no cover - the CLI contract guarantees one
        raise RuntimeError("prism-kicad stroke-text --request printed no document")
    results = document["runs"]
    if len(results) != len(unique):
        raise RuntimeError(
            "prism-kicad stroke-text returned "
            f"{len(results)} runs for a request of {len(unique)}"
        )
    by_run = {
        run: tuple(
            tuple((float(px), float(py)) for px, py in line)
            for line in result["polylines_mm"]
        )
        for run, result in zip(unique, results)
    }
    return StrokeTextBatch(by_run)


def _reset_stroke_caches() -> None:
    """Drop the in-memory metrics table (tests swap the CLI between cases)."""

    _METRICS.clear()


@lru_cache(maxsize=None)
def ttfont(asset: FontAsset) -> TTFont:
    """Load a verified bundled face without recalculating it for every glyph."""

    # Lazy loading keeps configuration-only API processes from paying the font
    # parser cost until a document is actually composed.
    asset.bytes()
    return TTFont(asset.path, lazy=False, recalcBBoxes=False, recalcTimestamp=False)


@lru_cache(maxsize=None)
def character_map(asset: FontAsset) -> dict[int, str]:
    """Codepoint to glyph name. Every run of text asks, and fontTools searches the tables each time."""

    return ttfont(asset).getBestCmap() or {}


@lru_cache(maxsize=None)
def _advances(asset: FontAsset) -> tuple[dict[int, int], int, float]:
    """Advance of each codepoint, of a missing glyph, and the units per em."""

    font = ttfont(asset)
    metrics = font["hmtx"].metrics
    missing = metrics[font.getGlyphName(0)][0]
    widths = {code: metrics[glyph][0] if glyph in metrics else missing for code, glyph in character_map(asset).items()}
    return widths, missing, float(font["head"].unitsPerEm)


def advance_width(
    value: str,
    size: float,
    *,
    role: FontRole,
    bold: bool = False,
    typography: str = DEFAULT_TYPOGRAPHY,
) -> float:
    """Return the real OpenType advance width in millimetres."""

    if is_newstroke(typography):
        return _stroke_metrics().advance(value) * size

    asset = typography_preset(typography).asset(role, bold)
    widths, missing, units = _advances(asset)
    return sum(widths.get(ord(char), missing) for char in value) / units * size


#: Cap height of the KiCad NewStroke uppercase alphabet, as a fraction of the
#: nominal size.  Monkey draws NewStroke from a baseline with capitals reaching
#: this far above it; it is a property of the glyph data, not a tunable.
_NEWSTROKE_CAP_RATIO = 0.667


def cap_height(
    size: float,
    *,
    role: FontRole = "sans",
    bold: bool = False,
    typography: str = DEFAULT_TYPOGRAPHY,
) -> float:
    """Height of a capital letter above the baseline, in millimetres.

    Vertically centring text means centring the *ink*, and the ink of a run of
    capitals is its cap height.  Using the em box instead leaves designators
    sitting visibly low inside their components, because the em box reserves
    descender space no reference designator uses.
    """

    if is_newstroke(typography):
        return size * _NEWSTROKE_CAP_RATIO

    font = ttfont(typography_preset(typography).asset(role, bold))
    units = float(font["head"].unitsPerEm)
    os2 = font.get("OS/2")
    height = float(getattr(os2, "sCapHeight", 0) or 0)
    if height <= 0:
        # `sCapHeight` is optional before OS/2 version 2.  Measuring `H` is the
        # same quantity read off the outline instead of the table.
        glyphs = font.getGlyphSet()
        name = (font.getBestCmap() or {}).get(ord("H"))
        if name and name in glyphs:
            from fontTools.pens.boundsPen import BoundsPen

            pen = BoundsPen(glyphs)
            glyphs[name].draw(pen)
            if pen.bounds:
                height = float(pen.bounds[3])
    if height <= 0:
        height = units * 0.7
    return height / units * size


def unsupported_codepoints(
    value: str,
    *,
    role: FontRole = "sans",
    bold: bool = False,
    typography: str = DEFAULT_TYPOGRAPHY,
) -> tuple[int, ...]:
    """Return codepoints the selected bundled face cannot actually render."""

    layout_controls = {"\n", "\r", "\t"}
    if is_newstroke(typography):
        advances = _stroke_metrics().advances
        return tuple(
            sorted(
                {
                    ord(char)
                    for char in value
                    if char not in layout_controls
                    and char != " "
                    and ord(char) not in advances
                }
            )
        )

    asset = typography_preset(typography).asset(role, bold)
    cmap = character_map(asset)
    return tuple(
        sorted(
            {
                ord(char)
                for char in value
                if char not in layout_controls and ord(char) not in cmap
            }
        )
    )


def svg_font_css(preset_key: str) -> str:
    """Standalone ``@font-face`` declarations with verified embedded bytes."""

    preset = typography_preset(preset_key)
    if preset.key == NEWSTROKE_TYPOGRAPHY:
        return ""
    faces = (
        (preset.display, "PrismDisplay", 400),
        (preset.body, "PrismBody", 400),
        (preset.body_bold, "PrismBody", 600),
    )
    rules: list[str] = []
    for asset, family, weight in faces:
        if asset is None:  # pragma: no cover - guarded by preset key above
            raise RuntimeError(f"typography preset {preset.key!r} has no font asset")
        encoded = base64.b64encode(asset.bytes()).decode("ascii")
        rules.append(
            f"@font-face{{font-family:'{family}';font-style:normal;font-weight:{weight};"
            f"src:url(data:font/ttf;base64,{encoded}) format('truetype')}}"
        )
    return "".join(rules)


def newstroke_polylines(
    value: str,
    *,
    x: float,
    y: float,
    size: float,
    anchor: str = "start",
    batch: StrokeTextBatch | None = None,
) -> tuple[tuple[tuple[float, float], ...], ...]:
    """Render one text run, or look it up in an already-rendered batch.

    Renderers pass *batch* so a document's runs reach the CLI in one call; a
    direct caller without one pays a call of its own.
    """

    if not value:
        return ()
    if batch is None:
        batch = render_stroke_text([(value, x, y, size, anchor)])
    return batch.polylines(value, x=x, y=y, size=size, anchor=anchor)


def newstroke_width(size: float, *, bold: bool = False) -> float:
    """KiCad-like visible pen width for vector-backed sheet text."""

    return max(0.15, size / (5.0 if bold else 8.0))


__all__ = [
    "DEFAULT_TYPOGRAPHY",
    "EMPTY_STROKE_TEXT",
    "FONT_ROOT",
    "FontAsset",
    "FontRole",
    "NEWSTROKE_TYPOGRAPHY",
    "StrokeTextBatch",
    "StrokeTextRun",
    "TYPOGRAPHY_PRESETS",
    "TypographyPreset",
    "advance_width",
    "cap_height",
    "is_newstroke",
    "newstroke_polylines",
    "newstroke_width",
    "prism_kicad_generator_digest",
    "render_stroke_text",
    "resource_bundle_digest",
    "svg_font_css",
    "ttfont",
    "typography_preset",
    "unsupported_codepoints",
]
