"""Stage 2 acceptance: the Documentation Engine.

The decisive properties are that a sheet is *reproducible* -- two renders of
the same inputs are byte-identical, and nothing build-time reaches the page --
and that placed artwork is placed at a stated, measurable scale.
"""

from __future__ import annotations

import contextlib
import io
import json
import os
import re
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

REPO_ROOT = Path(__file__).resolve().parents[1]
if str(REPO_ROOT) not in sys.path:  # pragma: no cover - import bootstrap
    sys.path.insert(0, str(REPO_ROOT))

from app.release_studio.documents import compose, render_pdf, render_svg  # noqa: E402
from app.release_studio.documents import engine as engine_module  # noqa: E402


@contextlib.contextmanager
def _svg_only_pdf():
    """Skip fontTools TTF subsetting in tests that inspect SVG/warnings, not PDF bytes."""
    with mock.patch.object(engine_module, "render_pdf_pages", lambda sheets, **_kw: b"%PDF-1.4\n"):
        yield
from app.release_studio.documents import artwork as artwork_module  # noqa: E402
from app.release_studio.documents import fonts as fonts_module  # noqa: E402
from app.release_studio.documents import sheets as sheet_templates  # noqa: E402
from app.release_studio.documents import worksheet as worksheet_module  # noqa: E402
from app.release_studio.documents.layout import (  # noqa: E402
    Rect,
    SheetBuilder,
    Table,
    draw_table,
    fit_text,
    fmt,
    text_width,
)
from tests.kicad_tool_fakes import FakeTool  # noqa: E402
from tests.release_studio_support import documents_stub  # noqa: E402

#: The Documentation Engine now takes its lettering and frame from
#: ``prism-kicad``. The module's cases compose real documents, so they run
#: against the reference stub unless a case installs its own copy.
_DOCUMENTS_STUB = contextlib.ExitStack()


def setUpModule() -> None:  # noqa: N802 - unittest protocol
    _DOCUMENTS_STUB.enter_context(documents_stub())


def tearDownModule() -> None:  # noqa: N802 - unittest protocol
    _DOCUMENTS_STUB.close()

#: Stand-ins for tests whose acquirers are faked: only presence matters.
CLI = FakeTool(name="kicad-cli")


def _page(result, key: str) -> str:
    """Decode the in-memory SVG for one composed page."""

    return result.page_svg(key).decode("utf-8")

try:  # pragma: no cover - exercised by whichever branch the environment takes
    import pikepdf  # noqa: F401

    _HAS_PIKEPDF = True
except ImportError:  # pragma: no cover
    _HAS_PIKEPDF = False

CONTEXT = {
    "title": "Example Board",
    "document_number": "DOC-1",
    "revision": "A",
    "commit_sha": "a" * 40,
    "variant": "default",
    "commit_date": "2026-08-11",
}
# These mirror the *actual* shapes the R5 projections return for a real board:
# `board` holds pre-formatted strings with units, and `drill_holes` is a list of
# hole groups rather than a summary object. Inventing a friendlier shape here is
# exactly what let the engine ship a table that crashed on real input.
STATS = {
    "board": {
        "width": "50.0000 mm",
        "height": "40.0000 mm",
        "area": "2000.00 mm²",
        "board_thickness": "1.6000 mm",
        "min_drill_diameter": "0.3000 mm",
        "min_track_width": "0.2000 mm",
        "min_track_clearance": "0.2000 mm",
    },
    "pads": {"through_hole": 18, "smd": 119, "npth": 2, "castellated": 0, "press_fit": 0},
    "components": {"total": {"front": 37, "back": 0, "total": 37}},
    "drill_holes": [
        {"count": 21, "plated": True, "shape": "Round", "source": "Via",
         "start_layer": "F.Cu", "stop_layer": "B.Cu",
         "x_size": "0.3000 mm", "y_size": "0.3000 mm"},
        {"count": 12, "plated": True, "shape": "Round", "source": "Pad",
         "start_layer": "F.Cu", "stop_layer": "B.Cu",
         "x_size": "0.4000 mm", "y_size": "0.4000 mm"},
    ],
}
def _stats(width_mm: float, height_mm: float) -> dict:
    """The projection shape for a board of *width_mm* × *height_mm*."""

    return {
        **STATS,
        "board": {
            **STATS["board"],
            "width": f"{width_mm:.4f} mm",
            "height": f"{height_mm:.4f} mm",
        },
    }


STACKUP = {
    "board_thickness": 1.6,
    "copper_layer_count": 2,
    "settings": {
        "copper_finish": "ENIG",
        "dielectric_constraints": True,
        "edge_connector": None,
        "edge_plating": False,
    },
    "layers": [
        {"name": "F.Cu", "kind": "copper", "type": "signal",
         "thickness": None, "material": None, "epsilon_r": None, "user_name": None},
        {"name": "B.Cu", "kind": "copper", "type": "signal",
         "thickness": None, "material": None, "epsilon_r": None, "user_name": None},
    ],
}
VARIANTS = {"variants": ["default", "lite"], "diverged": False}
PLACEMENTS = [{"side": "top"}] * 3 + [{"side": "bottom"}]
MEMBERS = [
    {"path": "fabrication/gerbers/board-F_Cu.gbr", "canonicalizer": "gerber",
     "released_digest": "a" * 64},
]


def _svg_artwork(width_mm: float, height_mm: float, *, units_per_mm: float = 1.0):
    """A minimal stand-in for `kicad-cli pcb export svg` output."""

    vw = width_mm * units_per_mm
    vh = height_mm * units_per_mm
    text = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width_mm}mm" '
        f'height="{height_mm}mm" viewBox="0 0 {vw} {vh}">'
        f'<rect x="0" y="0" width="{vw}" height="{vh}" fill="none" stroke="black"/>'
        "</svg>"
    )
    return artwork_module.AcquiredArtwork(
        layers=("Edge.Cuts",),
        svg_text=text,
        pdf_bytes=b"",
        view_x=0.0,
        view_y=0.0,
        view_width=width_mm,
        view_height=height_mm,
        digest="d" * 64,
    )




class SerializerTests(unittest.TestCase):
    def _sheet(self):
        builder = SheetBuilder("t", "Test Sheet", "A4")
        builder.rect(Rect(10, 10, 100, 50))
        builder.text(20, 20, "Hello (world)")
        draw_table(
            builder,
            Table(columns=("A", "B"), rows=(("1", "2"),), widths=(20.0, 20.0)),
            (10.0, 70.0),
        )
        return builder.build()

    def test_svg_and_pdf_are_both_reproducible(self) -> None:
        sheet = self._sheet()
        self.assertEqual(render_svg(sheet), render_svg(sheet))
        self.assertEqual(render_pdf(sheet), render_pdf(sheet))

    def test_no_timestamp_or_generator_metadata_reaches_the_output(self) -> None:
        sheet = self._sheet()
        svg = render_svg(sheet)
        pdf = render_pdf(sheet)
        for banned in ("CreationDate", "ModDate", "Producer", "Creator"):
            self.assertNotIn(banned, svg)
            self.assertNotIn(banned.encode("ascii"), pdf)
        # A fixed /ID is what keeps the trailer from varying per render.
        self.assertIn(b"/ID [<00000000000000000000000000000000>", pdf)

    def test_the_default_pdf_is_searchable_from_its_embedded_face(self) -> None:
        """Geist sets the visible glyphs, so the text layer is the real text."""

        from pypdf import PdfReader

        pdf = render_pdf(self._sheet())
        text = PdfReader(io.BytesIO(pdf)).pages[0].extract_text()
        self.assertIn("Hello (world)", text)
        self.assertIn(b"/Subtype /Type0", pdf)
        self.assertIn(b"/FontFile2", pdf)
        self.assertIn(b"/ToUnicode", pdf)

    def test_a_newstroke_pdf_stays_searchable_behind_its_vectors(self) -> None:
        """NewStroke draws paths, so search relies on a hidden Base-14 layer.

        The shim exists because the pinned Monkey wheel ships stroke data but no
        embeddable NewStroke face; it goes away once upstream packages one.
        """

        from pypdf import PdfReader

        builder = SheetBuilder("t", "Test Sheet", "A4", typography="kicad-newstroke")
        builder.text(20, 20, "Hello (world)")
        pdf = render_pdf(builder.build())
        text = PdfReader(io.BytesIO(pdf)).pages[0].extract_text()
        self.assertIn("Hello (world)", text)
        self.assertIn(b"/Subtype /Type1", pdf)
        self.assertIn(b"/BaseFont /Helvetica", pdf)
        self.assertIn(b"/Encoding /WinAnsiEncoding", pdf)
        self.assertNotIn(b"/FontFile", pdf)

    def test_pdf_declares_the_sheet_size_in_points(self) -> None:
        sheet = self._sheet()
        pdf = render_pdf(sheet)
        match = re.search(rb"/MediaBox \[0 0 ([0-9.]+) ([0-9.]+)\]", pdf)
        self.assertIsNotNone(match)
        width = float(match.group(1))  # type: ignore[union-attr]
        self.assertAlmostEqual(width, 297.0 * 72.0 / 25.4, places=2)


class ArtworkPlacementTests(unittest.TestCase):
    def test_extents_are_reported_in_millimetres(self) -> None:
        art = _svg_artwork(50.0, 40.0, units_per_mm=10.0)
        x, y, width, height = artwork_module.extents(art.svg_text)
        self.assertAlmostEqual(width, 50.0, places=6)
        self.assertAlmostEqual(height, 40.0, places=6)
        self.assertEqual((x, y), (0.0, 0.0))
        self.assertAlmostEqual(artwork_module.user_units_per_mm(art.svg_text), 10.0, places=6)

    def test_a_one_to_one_placement_measures_the_board(self) -> None:
        """The scale oracle: 50.000 mm of board occupies 50.000 mm of sheet."""

        art = _svg_artwork(50.0, 40.0, units_per_mm=10.0)
        window = Rect(0.0, 0.0, 200.0, 150.0)
        element, used = artwork_module.place(art, window, scale=1.0)

        self.assertEqual(used, 1.0)
        # The artwork is 10 user units per millimetre, so a 1:1 sheet placement
        # is a group scale of 1/10 -- get this wrong and the drawing lies.
        self.assertAlmostEqual(element.scale, 0.1, places=9)
        # 50 board-mm at scale 1.0, centred in a 200 mm window.
        self.assertAlmostEqual(element.offset_x, 75.0, places=6)
        self.assertAlmostEqual(element.offset_y, 55.0, places=6)

    def test_an_omitted_scale_fits_the_window_and_is_reported(self) -> None:
        art = _svg_artwork(100.0, 50.0)
        element, used = artwork_module.place(art, Rect(0.0, 0.0, 50.0, 50.0))
        self.assertAlmostEqual(used, 0.5, places=9)
        self.assertAlmostEqual(element.scale, 0.5, places=9)

    def test_acquisition_strips_the_plot_time_from_artwork(self) -> None:
        """KiCad stamps the plot time into the SVG title; placing it would make
        every composed sheet differ per build, and hashing it would move the
        clip-path id as well."""

        from app.release_studio.documents.artwork import sanitize_artwork

        raw = (
            '<svg xmlns="http://www.w3.org/2000/svg" width="10mm" height="10mm" '
            'viewBox="0 0 10 10">\n'
            "<title>SVG Image created as board.svg date 2026-08-11T17:09:53 </title>\n"
            "<!-- Created by KiCad, date 2026-08-11 -->\n"
            '<rect x="0" y="0" width="10" height="10"/>\n'
            "</svg>"
        )
        cleaned = sanitize_artwork(raw)
        self.assertNotIn("2026-08-11", cleaned)
        self.assertNotIn("SVG Image created", cleaned)
        # Semantically null: the geometry survives untouched.
        self.assertIn('<rect x="0" y="0" width="10" height="10"/>', cleaned)

    def test_scale_labels_read_the_way_a_drawing_states_them(self) -> None:
        self.assertEqual(artwork_module.scale_label(1.0), "1:1")
        self.assertEqual(artwork_module.scale_label(0.5), "1:2")
        self.assertEqual(artwork_module.scale_label(2.0), "2:1")

    def test_placed_artwork_keeps_the_source_geometry_verbatim(self) -> None:
        art = _svg_artwork(50.0, 40.0)
        sheet, _scale, _over = sheet_templates.fabrication_sheet(CONTEXT, STATS, STACKUP, art)
        svg = render_svg(sheet)
        # The acquired markup is inlined, not re-projected.
        self.assertIn('<rect x="0" y="0" width="50.0" height="40.0"', svg)
        self.assertIn("clip-path", svg)




def _plot_paths(origin_x: float, origin_y: float, width: float, height: float) -> str:
    """Four subpaths of one outline, in KiCad's two separator styles.

    Stroked outlines are written ``M126.0000 90.0000`` and filled shapes
    ``M 0.0000,0.0000`` -- an offset reader that understands only one of them
    finds nothing at all on an outline-only plot, which is the drill sheet.
    """

    corners = (
        (origin_x, origin_y),
        (origin_x + width, origin_y),
        (origin_x + width, origin_y + height),
        (origin_x, origin_y + height),
    )
    return "".join(
        f'<path d="M{x:.4f} {y:.4f}\nL{x:.4f} {y:.4f}" />'
        if index % 2
        else f'<path d="M {x:.4f},{y:.4f}\n{x:.4f},{y:.4f}"/>'
        for index, (x, y) in enumerate(corners)
    )


def _page_svg(offset_x: float, offset_y: float, width: float, height: float,
              page: tuple[float, float] = (297.0, 210.0)) -> str:
    """A full-page plot of the same geometry `_cropped_svg` crops to."""

    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{page[0]}mm" '
        f'height="{page[1]}mm" viewBox="0 0 {page[0]} {page[1]}">'
        + _plot_paths(offset_x, offset_y, width, height)
        + "</svg>"
    )


def _cropped_svg(width: float, height: float, *, units_per_mm: float = 1.0) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}mm" '
        f'height="{height}mm" viewBox="0 0 {width * units_per_mm} {height * units_per_mm}">'
        + _plot_paths(0.0, 0.0, width * units_per_mm, height * units_per_mm)
        + "</svg>"
    )


class ArtworkPageOffsetTests(unittest.TestCase):
    """`pcb export pdf` cannot crop, so the artwork has to be located on its page.

    Without this the PDF composite fits KiCad's *whole page* into the artwork
    window, which draws the board at the ratio of board-to-page -- about eight
    times smaller than the SCALE the sheet prints, and disagreeing with the SVG
    rendering of the very same sheet.
    """

    def test_the_offset_is_the_translation_between_the_two_plots(self) -> None:
        offset = artwork_module.page_offset(
            _cropped_svg(38.0, 30.0), _page_svg(108.6, 95.6, 38.0, 30.0)
        )
        self.assertEqual(offset, (108.6, 95.6))

    def test_both_of_kicads_separator_styles_are_read(self) -> None:
        """An outline-only plot writes `M126.0000 90.0000`, with no comma."""

        pairs = artwork_module._coordinate_pairs(_cropped_svg(38.0, 30.0))
        self.assertEqual(len(pairs), 4)

    def test_differing_user_units_are_reconciled_before_comparing(self) -> None:
        offset = artwork_module.page_offset(
            _cropped_svg(38.0, 30.0, units_per_mm=10.0),
            _page_svg(108.6, 95.6, 38.0, 30.0),
        )
        self.assertIsNotNone(offset)
        self.assertAlmostEqual(offset[0], 108.6, places=3)  # type: ignore[index]

    def test_a_board_edge_on_half_a_micron_still_has_one_offset(self) -> None:
        """Equal shifts of 36.9745 mm round to 36.974 or 36.975 by float noise (#1442)."""

        def plot(shift: float, page: float) -> str:
            points = "".join(f'<path d="M{x / 10 + shift:.4f} {x / 10 + shift:.4f}"/>' for x in range(1, 60))
            return f'<svg width="{page}mm" height="{page}mm" viewBox="0 0 {page} {page}">{points}</svg>'

        offset = artwork_module.page_offset(plot(0.0, 10.0), plot(36.9745, 100.0))
        self.assertIsNotNone(offset)
        self.assertAlmostEqual(offset[0], 36.9745, delta=0.001)  # type: ignore[index]
        self.assertIsNone(artwork_module.page_offset(plot(0.0, 10.0), plot(36.9745, 100.0).replace("M37.0745", "M37.0845")))

    def test_plots_that_do_not_line_up_yield_no_offset(self) -> None:
        """A wrong offset would be worse than no composite."""

        # Same number of subpaths, but not the same geometry: the deltas
        # disagree, so there is no single translation between the two plots.
        mismatched = (
            '<svg xmlns="http://www.w3.org/2000/svg" width="297mm" height="210mm" '
            'viewBox="0 0 297 210">'
            + _plot_paths(108.6, 95.6, 12.0, 9.0)
            + "</svg>"
        )
        self.assertIsNone(artwork_module.page_offset(_cropped_svg(38.0, 30.0), mismatched))
        self.assertIsNone(artwork_module.page_offset(_cropped_svg(38.0, 30.0), "<svg></svg>"))


@unittest.skipUnless(_HAS_PIKEPDF, "pikepdf is required to composite artwork")
class ArtworkCompositeTests(unittest.TestCase):
    def _overlay(self, page_mm: tuple[float, float] = (297.0, 210.0)) -> bytes:
        import pikepdf

        from app.release_studio.documents.pdf import MM_TO_PT

        pdf = pikepdf.new()
        pdf.add_blank_page(page_size=(page_mm[0] * MM_TO_PT, page_mm[1] * MM_TO_PT))
        out = io.BytesIO()
        pdf.save(out)
        return out.getvalue()

    def _art(self) -> artwork_module.AcquiredArtwork:
        return artwork_module.AcquiredArtwork(
            layers=("Edge.Cuts",),
            svg_text=_cropped_svg(38.0, 30.0),
            pdf_bytes=self._overlay(),
            view_x=0.0, view_y=0.0, view_width=38.0, view_height=30.0,
            digest="d" * 64,
            page_offset_x=108.6,
            page_offset_y=95.6,
        )

    def _cm(self, pdf_bytes: bytes) -> tuple[float, ...]:
        import pikepdf

        with pikepdf.open(io.BytesIO(pdf_bytes)) as document:
            content = pikepdf.Page(document.pages[0]).obj["/Contents"]
            streams = content if isinstance(content, pikepdf.Array) else [content]
            text = b"".join(bytes(stream.read_bytes()) for stream in streams).decode("latin-1")
        match = re.findall(
            r"([-0-9.]+) 0 0 ([-0-9.]+) ([-0-9.]+) ([-0-9.]+) cm\n/PrismArtwork0 Do", text
        )
        self.assertEqual(len(match), 1, "expected exactly one artwork placement")
        return tuple(float(value) for value in match[0])

    def test_the_composite_uses_the_stated_ratio_not_the_page_ratio(self) -> None:
        from app.release_studio.documents.pdf import MM_TO_PT

        sheet, used, _over = sheet_templates.fabrication_sheet(
            CONTEXT, STATS, STACKUP, self._art(), size="A3"
        )
        window = sheet_templates.artwork_window("A3", sheet_templates.TABLE_WIDTHS["fabrication"])
        composed = artwork_module.composite_pdf(
            render_pdf(sheet), self._art(), window, used
        )
        sx, sy, tx, ty = self._cm(composed)

        # The board is drawn at the ratio the sheet states. Fitting the whole
        # A4 overlay page into the window instead would give 252/297 = 0.85.
        self.assertAlmostEqual(sx, used, places=4)
        self.assertAlmostEqual(sy, used, places=4)

        # And the artwork's left edge lands where the SVG backend puts it.
        drawn_width = 38.0 * used
        expected_left = window.x + (window.width - drawn_width) / 2
        placed_left = (sx * 108.6 * MM_TO_PT + tx) / MM_TO_PT
        self.assertAlmostEqual(placed_left, expected_left, places=3)

    def test_an_artwork_of_unknown_page_position_is_refused(self) -> None:
        art = artwork_module.AcquiredArtwork(
            layers=("Edge.Cuts",), svg_text=_cropped_svg(38.0, 30.0),
            pdf_bytes=self._overlay(), view_x=0.0, view_y=0.0,
            view_width=38.0, view_height=30.0, digest="d" * 64,
        )
        sheet, used, _over = sheet_templates.fabrication_sheet(CONTEXT, STATS, STACKUP, art, size="A3")
        window = sheet_templates.artwork_window("A3", sheet_templates.TABLE_WIDTHS["fabrication"])
        with self.assertRaises(artwork_module.ArtworkError):
            artwork_module.composite_pdf(render_pdf(sheet), art, window, used)

    def test_compositing_is_byte_reproducible(self) -> None:
        sheet, used, _over = sheet_templates.fabrication_sheet(
            CONTEXT, STATS, STACKUP, self._art(), size="A3"
        )
        window = sheet_templates.artwork_window("A3", sheet_templates.TABLE_WIDTHS["fabrication"])
        base = render_pdf(sheet)
        first = artwork_module.composite_pdf(base, self._art(), window, used)
        second = artwork_module.composite_pdf(base, self._art(), window, used)
        self.assertEqual(first, second)






class DocumentSetTests(unittest.TestCase):
    _default_result = None

    @classmethod
    def setUpClass(cls) -> None:
        cls._default_result = compose(
            context=CONTEXT, stats=STATS, stackup=STACKUP, variants=VARIANTS,
            placements=PLACEMENTS, members=MEMBERS,
        )

    def _compose(self, *, fresh: bool = False, **overrides):
        if not overrides and not fresh:
            return self._default_result
        payload = dict(
            context=CONTEXT, stats=STATS, stackup=STACKUP, variants=VARIANTS,
            placements=PLACEMENTS, members=MEMBERS,
        )
        payload.update(overrides)
        return compose(**payload)

    def test_a_preset_bom_prints_the_columns_it_exported(self) -> None:
        headers = ["Ref Des", "Qty", "Description", "Mfr", "Mfr P/N", "Supplier P/N"]
        rows = [["C1, C2", "2", "100nF 50V X7R", "Murata", "GRM155R71H104KE14D", "490-1234-1-ND"]]
        preset = _page(self._compose(bom_headers=headers, bom_rows=rows, bom_as_exported=True), "bom")
        for text in ("Ref Des", "Mfr P/N", "Supplier P/N", "C1, C2", "GRM155R71H104KE14D", "490-1234-1-ND"):
            self.assertIn(text, preset)
        fixed = _page(self._compose(bom_headers=headers, bom_rows=rows), "bom")
        self.assertNotIn("GRM155R71H104KE14D", fixed)
        self.assertIn("Footprint", fixed)

    def test_bom_with_unsupported_unicode_renders_valid_pdf_with_warning(self) -> None:
        from pypdf import PdfReader

        headers = ["Reference", "Qty", "Value", "Manufacturer", "MPN", "Footprint"]
        rows = [["C1", "1", "100nF ⌀ 表面処理", "村田 Murata", "GRM155R71H104KE14D", "C_0402"]]
        result = self._compose(bom_headers=headers, bom_rows=rows)
        files = result.files()
        self.assertIn("documentation/bom.pdf", files)
        reader = PdfReader(io.BytesIO(files["documentation/bom.pdf"]))
        self.assertGreaterEqual(len(reader.pages), 1)
        extracted = "\n".join(page.extract_text() or "" for page in reader.pages)
        self.assertIn("GRM155R71H104KE14D", extracted)
        self.assertIn("Murata", extracted)
        self.assertIn("?", extracted)
        self.assertTrue(
            any("bom.pdf" in w and "U+8868" in w and "U+2300" in w for w in result.warnings),
            result.warnings,
        )

    def test_wrap_cell_ellipsizes_overflowing_text_at_max_lines(self) -> None:
        from app.release_studio.documents.layout import wrap_cell

        size = 2.2
        limit = 18.0
        long_path = "fabrication/gerbers/nested/very_long_copper_layer_filename_F_Cu.gbr"
        long_token = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
        for text in (long_path, long_token):
            for max_lines in (1, 2, 4):
                with self.subTest(text=text[:16], max_lines=max_lines):
                    wrapped = wrap_cell(
                        text, limit, size, family="mono", max_lines=max_lines
                    )
                    self.assertEqual(len(wrapped), max_lines)
                    self.assertTrue(wrapped[-1].endswith("…"), wrapped)
                    for line in wrapped:
                        self.assertLessEqual(
                            text_width(line, size, family="mono"),
                            limit + 1e-6,
                            f"{line!r} exceeded {limit} mm",
                        )

        short = "F_Cu.gbr"
        self.assertEqual(wrap_cell(short, limit, size, family="mono", max_lines=2), [short])

    def test_the_full_sheet_set_is_produced_as_pdfs(self) -> None:
        result = self._compose()
        keys = [output.key for output in result.outputs]
        self.assertEqual(
            keys,
            ["cover", "fabrication", "assembly", "testpoint", "drill"],
        )
        paths = sorted(result.files())
        self.assertEqual(
            paths,
            [
                "documentation/assembly.pdf",
                "documentation/cover.pdf",
                "documentation/drill.pdf",
                "documentation/fabrication.pdf",
                "documentation/testpoint.pdf",
            ],
        )
        self.assertTrue(all(path.endswith(".pdf") for path in paths))
        self.assertIn("cover", result.page_svgs())
        self.assertIn("fabrication", result.page_svgs())

    def test_the_document_set_is_byte_reproducible(self) -> None:
        first = self._compose().files()
        second = self._compose(fresh=True).files()
        self.assertEqual(first, second)

    def test_missing_artwork_degrades_one_sheet_and_is_stated(self) -> None:
        result = self._compose()
        self.assertTrue(any("kicad-cli unavailable" in w for w in result.warnings))
        svg = _page(result, "fabrication")
        self.assertIn("board artwork unavailable", svg)


    def test_the_opening_fabrication_page_names_the_copper_layer_it_plots(self) -> None:
        plain = _page(self._compose(), "fabrication")
        self.assertNotIn("FABRICATION DRAWING — F.Cu", plain, "no plot: the page shows no layer")
        for size, table_beside_the_drawing in (("A3", True), ("A4", False)):
            with self.subTest(size=size), tempfile.TemporaryDirectory() as tmp:
                pages = self._compose(
                    sheet_size=size, board=Path(tmp) / "board.kicad_pcb", workdir=Path(tmp), cli=CLI,
                    acquirer=lambda *_a, **_k: _svg_artwork(50.0, 40.0),
                    drill_acquirer=lambda *_a, **_k: _svg_artwork(50.0, 40.0),
                    board_render_acquirer=lambda *_a, **_k: None,
                ).page_svgs()
                texts = {key: svg.decode("utf-8") if isinstance(svg, bytes) else svg for key, svg in pages.items()}
                self.assertTrue("FABRICATION DRAWING — F.Cu" in texts["fabrication"])
                marked = {key for key, svg in texts.items() if "&gt; F.Cu" in svg}
                self.assertEqual(marked, {"fabrication"} if table_beside_the_drawing else set())

    def test_the_cover_states_the_commit_date_not_a_render_date(self) -> None:
        svg = _page(self._compose(), "cover")
        self.assertIn("2026-08-11", svg)
        self.assertIn(CONTEXT["commit_sha"][:12], svg)

    def test_the_cover_lists_released_members_with_digests(self) -> None:
        svg = _page(self._compose(), "cover")
        self.assertIn("RELEASED MEMBERS", svg)
        self.assertIn("a" * 16, svg)

    def test_the_assembly_sheets_count_only_their_own_side(self) -> None:
        result = self._compose()
        top = _page(result, "assembly-top")
        bottom = _page(result, "assembly-bottom")
        self.assertIn("ASSEMBLY DRAWING — TOP", top)
        self.assertIn("ASSEMBLY DRAWING — BOTTOM", bottom)
        # Three top placements, one bottom.
        self.assertRegex(top, r">3<")
        self.assertRegex(bottom, r">1<")

    def test_a_variant_disagreement_is_reported_rather_than_resolved(self) -> None:
        result = self._compose(variants={"variants": ["default"], "diverged": True})
        svg = _page(result, "cover")
        self.assertIn("disagree", svg)


    def test_no_build_identity_reaches_a_sheet(self) -> None:
        """A sheet carrying a build id or a render time would not be reproducible."""

        # Scan for identity and time *shapes* rather than words: the notes
        # legitimately mention approvers, and a keyword scan would flag prose
        # while missing an actual leaked id.
        leaks = {
            "record id": re.compile(r"\b(?:build|cand|eval|appr|rel|wv)-[0-9a-f]{12,}\b"),
            "wall-clock time": re.compile(r"\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}"),
        }
        result = self._compose()
        for key, payload in result.page_svgs().items():
            text = payload.decode("utf-8", errors="replace")
            for label, pattern in leaks.items():
                found = pattern.search(text)
                self.assertIsNone(found, f"{label} leaked into {key}: {found}")
        for path, payload in result.files().items():
            text = payload.decode("utf-8", errors="replace")
            for label, pattern in leaks.items():
                found = pattern.search(text)
                self.assertIsNone(found, f"{label} leaked into {path}: {found}")

    def test_every_sheet_text_survives_the_pdf_backend(self) -> None:
        """The two backends must show the same text, not near-enough text.

        The PDF backend emits glyph IDs, so the ToUnicode map is what makes the
        resulting technical drawing searchable and copyable.
        """

        from pypdf import PdfReader
        from app.release_studio.documents.layout import Text

        sheets = [
            sheet_templates.technical_cover(CONTEXT, STATS, STACKUP, VARIANTS, MEMBERS)[0],
            sheet_templates.fabrication_sheet(CONTEXT, STATS, STACKUP, None)[0],
            sheet_templates.assembly_sheet(CONTEXT, "top", None, PLACEMENTS)[0],
            sheet_templates.drill_sheet(CONTEXT, STATS, STACKUP, None)[0],
        ]
        for sheet in sheets:
            extracted = PdfReader(io.BytesIO(render_pdf(sheet))).pages[0].extract_text()
            for element in sheet.elements:
                if not isinstance(element, Text) or not element.value:
                    continue
                self.assertIn(element.value, extracted, f"{sheet.key}: {element.value!r}")


class TypographyTests(unittest.TestCase):
    def test_a_bundled_face_is_the_default_and_travels_with_the_sheet(self) -> None:
        """The default sheet embeds its face rather than naming a host font."""

        svg = compose(
            context=CONTEXT, stats=STATS, stackup=STACKUP, variants=VARIANTS,
            placements=PLACEMENTS, members=MEMBERS,
        ).page_svg("cover").decode("utf-8")
        self.assertIn('data-typography="geist-pixel-square"', svg)
        # Embedded, so the SVG renders identically on a machine that has never
        # heard of Geist.
        self.assertIn("data:font/ttf;base64,", svg)

    def test_newstroke_draws_vectors_instead_of_embedding_a_face(self) -> None:
        svg = compose(
            context=CONTEXT, stats=STATS, stackup=STACKUP, variants=VARIANTS,
            placements=PLACEMENTS, members=MEMBERS,
            typography="kicad-newstroke",
        ).page_svg("cover").decode("utf-8")
        self.assertIn('data-typography="kicad-newstroke"', svg)
        self.assertIn('data-renderer="kicad-monkey.newstroke"', svg)
        self.assertNotIn("data:font/ttf;base64,", svg)

    def test_a_legacy_bundled_face_remains_a_technical_configuration_choice(self) -> None:
        common = dict(
            context=CONTEXT, stats=STATS, stackup=STACKUP, variants=VARIANTS,
            placements=PLACEMENTS, members=MEMBERS,
        )
        square = compose(**common, typography="kicad-newstroke")
        grid = compose(**common, typography="geist-pixel-grid")
        self.assertNotEqual(square.page_svg("cover"), grid.page_svg("cover"))
        self.assertNotEqual(
            square.files()["documentation/cover.pdf"], grid.files()["documentation/cover.pdf"]
        )

    def test_an_unknown_preset_fails_before_document_generation(self) -> None:
        with self.assertRaisesRegex(ValueError, "unknown typography preset"):
            compose(
                context=CONTEXT, stats=STATS, stackup=STACKUP, variants=VARIANTS,
                placements=PLACEMENTS, members=MEMBERS, typography="host-font",
            )



class ConfiguredNotesTests(unittest.TestCase):
    def setUp(self) -> None:
        self.enterContext(_svg_only_pdf())

    """D5: the issuing organization's own text reaches the sheet."""

    def _svg(self, key: str, **overrides) -> str:
        payload = dict(
            context=CONTEXT, stats=STATS, stackup=STACKUP, variants=VARIANTS,
            placements=PLACEMENTS, members=MEMBERS,
        )
        payload.update(overrides)
        return compose(**payload).page_svg(key).decode("utf-8")

    def test_configured_notes_replace_the_default_ones(self) -> None:
        svg = self._svg("drill", notes={"drill": ["All holes plated unless noted."]})
        self.assertIn("All holes plated unless noted.", svg)
        self.assertNotIn("finished diameters", svg)

    def test_a_note_can_interpolate_the_revision_and_the_board(self) -> None:
        svg = self._svg(
            "fabrication",
            notes={"fabrication": ["Built to {{release.revision}} at {{board.board_thickness}}."]},
            fields={"ipc_class": "3"},
        )
        self.assertIn("Built to A at 1.6000 mm.", svg)

    def test_a_configured_field_reaches_the_title_block_of_every_sheet(self) -> None:
        result = compose(
            context=CONTEXT, stats=STATS, stackup=STACKUP, variants=VARIANTS,
            placements=PLACEMENTS, members=MEMBERS,
            fields={"ipc_class": "3", "customer": "Acme"},
        )
        for key in ("cover", "fabrication", "assembly-top", "drill"):
            with self.subTest(sheet=key):
                svg = _page(result, key)
                self.assertIn("IPC CLASS", svg)
                self.assertIn("Acme", svg)

    def test_fields_are_drawn_in_key_order_not_declaration_order(self) -> None:
        # `technical_config_digest` canonicalizes with sorted keys, so two
        # configurations that differ only in field order share a build key --
        # and must therefore produce the same sheet.
        forward = self._svg("cover", fields={"alpha": "1", "beta": "2"})
        reverse = self._svg("cover", fields={"beta": "2", "alpha": "1"})
        self.assertEqual(forward, reverse)
        self.assertLess(forward.index("ALPHA"), forward.index("BETA"))

    def test_an_unresolvable_note_keeps_the_default_and_says_why(self) -> None:
        result = compose(
            context=CONTEXT, stats=STATS, stackup=STACKUP, variants=VARIANTS,
            placements=PLACEMENTS, members=MEMBERS,
            notes={"drill": ["Class {{fields.missing}}"]},
        )
        svg = _page(result, "drill")
        # Never the raw token: a released drawing must not carry braces.
        self.assertNotIn("{{", svg)
        self.assertIn("finished diameters", svg)
        self.assertTrue(
            any("configured notes for drill were not used" in w for w in result.warnings),
            result.warnings,
        )

    def test_newstroke_sets_the_whole_drawing_vocabulary(self) -> None:
        """`kicad-newstroke` is the face to select when a note needs symbols.

        KiCad's own font covers the drawing vocabulary, which the default text
        face does not.  This is the property that makes it worth keeping as a
        selectable preset rather than deleting it.
        """

        note = "All holes ⌀ 0.3 mm ±0.05, 90° chamfer, Ω-pads ✓"
        result = compose(
            context=CONTEXT, stats=STATS, stackup=STACKUP, variants=VARIANTS,
            placements=PLACEMENTS, members=MEMBERS,
            typography="kicad-newstroke",
            notes={"drill": [note]},
        )
        self.assertEqual(len(result.files()), 5)
        drill = _page(result, "drill")
        for symbol in ("⌀", "±", "°", "Ω", "✓"):
            with self.subTest(symbol=symbol):
                self.assertIn(symbol, drill)
        self.assertEqual([w for w in result.warnings if "notes" in w], [])

    def test_the_default_face_names_the_symbols_it_cannot_set(self) -> None:
        """Geist has no U+2300, and the sheet says so instead of guessing.

        The failure is scoped and legible: the standard note is drawn, the set
        is intact, and the warning names the codepoint so the author can either
        reword the note or select `kicad-newstroke`.
        """

        result = compose(
            context=CONTEXT, stats=STATS, stackup=STACKUP, variants=VARIANTS,
            placements=PLACEMENTS, members=MEMBERS,
            notes={"drill": ["All holes ⌀ 0.3 mm minimum."]},
        )
        self.assertEqual(len(result.files()), 5)
        drill = _page(result, "drill")
        self.assertNotIn("⌀", drill)
        self.assertIn("finished diameters", drill)
        self.assertTrue(
            any("U+2300" in warning for warning in result.warnings), result.warnings
        )

    def test_an_unsupported_note_glyph_falls_back_without_losing_documents(self) -> None:
        """A glyph the face genuinely lacks costs one note, never the set."""

        result = compose(
            context=CONTEXT, stats=STATS, stackup=STACKUP, variants=VARIANTS,
            placements=PLACEMENTS, members=MEMBERS,
            notes={"drill": ["表面処理 immersion gold"]},
        )
        # All five PDFs still present: the degradation is scoped to the note.
        self.assertEqual(len(result.files()), 5)
        drill = _page(result, "drill")
        self.assertNotIn("表面処理", drill)
        self.assertIn("finished diameters", drill)
        self.assertTrue(
            any("U+8868" in warning for warning in result.warnings),
            result.warnings,
        )

    def test_notes_for_a_sheet_that_does_not_exist_are_reported(self) -> None:
        result = compose(
            context=CONTEXT, stats=STATS, stackup=STACKUP, variants=VARIANTS,
            placements=PLACEMENTS, members=MEMBERS,
            notes={"pick-and-place": ["Never rendered"]},
        )
        self.assertTrue(
            any("not a sheet in this set" in w for w in result.warnings), result.warnings
        )

    def test_a_field_naming_the_build_time_cannot_be_interpolated(self) -> None:
        # The substitution namespaces are the guard against a released sheet
        # moving for a reason that has nothing to do with the design.
        result = compose(
            context={**CONTEXT, "built_at": "2026-08-12T09:00:00"},
            stats=STATS, stackup=STACKUP, variants=VARIANTS,
            placements=PLACEMENTS, members=MEMBERS,
            fields={"stamp": "{{release.built_at}}"},
        )
        svg = _page(result, "cover")
        self.assertNotIn("2026-08-12T09:00:00", svg)
        self.assertTrue(
            any("title-block field 'stamp' was not drawn" in w for w in result.warnings),
            result.warnings,
        )

    def test_extra_fields_grow_the_title_block_instead_of_overlapping(self) -> None:
        from app.release_studio.documents import sheets as sheet_templates
        from app.release_studio.documents.layout import TitleBlockField

        extra = tuple(TitleBlockField(f"F{index}", "x") for index in range(6))
        plain = sheet_templates.title_block_height(CONTEXT)
        grown = sheet_templates.title_block_height(CONTEXT, extra)
        self.assertGreater(grown, plain)
        # And the body shrinks by exactly as much, so nothing is drawn under it.
        self.assertAlmostEqual(
            sheet_templates.body_rect("A3", plain).height
            - sheet_templates.body_rect("A3", grown).height,
            grown - plain,
        )

#: A stand-in for one `prism-kicad artwork` assembly view.
#:
#: Kept as a real-looking SVG so place-as-is tests exercise the same constructs
#: the artwork emits (paths, groups, circles, rotated designators) without
#: asking Prism to interpret them.
ASSEMBLY_VIEW_SVG = (
    '<?xml version="1.0" encoding="UTF-8"?>\n'
    '<svg xmlns="http://www.w3.org/2000/svg" width="20mm" height="10mm" '
    'viewBox="0 0 20 10" data-source="board.kicad_pcb">'
    '<metadata id="pcb-enrichment-a0"></metadata>'
    '<path d="M 0 0 L 20 0 L 20 10 L 0 10 Z" fill="none" stroke="#000000" '
    'stroke-width="0.15" data-feature="board-outline" />'
    '<g style="fill:none; stroke:#000000; stroke-width:0.12">'
    '<line x1="2" y1="2" x2="6" y2="2"/>'
    "</g>"
    '<g transform="translate(10 5) rotate(90)">'
    '<circle cx="0" cy="0" r="0.3" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="0"/>'
    "</g>"
    '<polygon points="1,1 3,1 3,2 1,2" fill="#000000" stroke="none" stroke-width="0"/>'
    '<path d="M 4 4 A 1 1 0 0 1 6 4" fill="none" stroke="#000000" stroke-width="0.1"/>'
    '<text x="5" y="5" font-size="1.6" text-anchor="middle" '
    'dominant-baseline="central" fill="#000000" '
    "font-family=\"Consolas, 'Liberation Mono', monospace\" font-weight=\"700\" "
    'transform="rotate(-90 5 5)" data-component="R1">R1</text>'
    "</svg>"
)


def _assembly_artwork(svg_text: str = ASSEMBLY_VIEW_SVG) -> artwork_module.AcquiredArtwork:
    """Wrap an artwork SVG the way `_drawing` does."""

    import hashlib

    x, y, width, height = artwork_module.extents(svg_text)
    try:
        pdf_bytes = artwork_module.render_pdf_page(svg_text)
        page_offset_x = 0.0
        page_offset_y = 0.0
    except Exception:  # noqa: BLE001 - unit tests may lack cairo
        # Without a PDF page the composite is skipped; the SVG sheet still
        # carries the artwork, which is what these tests assert.
        pdf_bytes = b""
        page_offset_x = None
        page_offset_y = None
    return artwork_module.AcquiredArtwork(
        layers=("Assembly.Top",),
        svg_text=svg_text,
        pdf_bytes=pdf_bytes,
        view_x=x,
        view_y=y,
        view_width=width,
        view_height=height,
        digest=hashlib.sha256(svg_text.encode("utf-8")).hexdigest(),
        page_offset_x=page_offset_x,
        page_offset_y=page_offset_y,
    )









class AssemblySheetTests(unittest.TestCase):
    """Assembly sheets place the artwork as-is, not KiCad's F.Fab layer."""

    def setUp(self) -> None:
        self.art = _assembly_artwork()

    def test_the_sheet_carries_artwork_bytes_unchanged(self) -> None:
        sheet, _used, _over = sheet_templates.assembly_sheet(
            CONTEXT, "top", self.art, PLACEMENTS, size="A3", scale=1.0
        )
        rendered = render_svg(sheet)
        self.assertIn(">R1<", rendered)
        self.assertIn('data-component="R1"', rendered)
        # Place-as-is: the artwork's own markup is what the sheet carries.
        self.assertIn("Consolas", rendered)

    def test_a_missing_view_states_its_absence(self) -> None:
        sheet, used, _over = sheet_templates.assembly_sheet(
            CONTEXT, "top", None, PLACEMENTS, size="A3"
        )
        self.assertEqual(used, 1.0)
        self.assertIn("assembly artwork unavailable", render_svg(sheet))

    def test_each_side_states_the_direction_it_is_viewed_from(self) -> None:
        top, _used, _over = sheet_templates.assembly_sheet(
            CONTEXT, "top", self.art, PLACEMENTS, size="A3", scale=1.0
        )
        bottom, _used, _over = sheet_templates.assembly_sheet(
            CONTEXT, "bottom", self.art, PLACEMENTS, size="A3", scale=1.0
        )
        self.assertIn("VIEWED FROM TOP", render_svg(top))
        self.assertIn("VIEWED FROM BOTTOM (MIRRORED)", render_svg(bottom))

    def test_the_dnp_legend_appears_only_when_the_side_has_dnp_parts(self) -> None:
        population = {
            "sides": {
                "top": {
                    "components": 5,
                    "fitted": 3,
                    "dnp": 2,
                    "absent_from_position_file": 0,
                },
                "bottom": {
                    "components": 4,
                    "fitted": 4,
                    "dnp": 0,
                    "absent_from_position_file": 0,
                },
            }
        }
        with_dnp, _used, _over = sheet_templates.assembly_sheet(
            CONTEXT, "top", self.art, PLACEMENTS, size="A3", scale=1.0,
            population=population,
        )
        without_dnp, _used, _over = sheet_templates.assembly_sheet(
            CONTEXT, "bottom", self.art, PLACEMENTS, size="A3", scale=1.0,
            population=population,
        )
        rendered = render_svg(with_dnp)
        self.assertIn("Do not populate — hatched, designator in red", rendered)
        # The swatch takes the artwork's own DNP colour, not a second constant.
        self.assertIn("#B00020", rendered)
        self.assertNotIn(
            "Do not populate — hatched, designator in red", render_svg(without_dnp)
        )

    def test_no_population_means_no_dnp_legend(self) -> None:
        sheet, _used, _over = sheet_templates.assembly_sheet(
            CONTEXT, "top", self.art, PLACEMENTS, size="A3", scale=1.0
        )
        self.assertNotIn(
            "Do not populate — hatched, designator in red", render_svg(sheet)
        )

    def test_the_engine_asks_for_both_sides(self) -> None:
        calls: list[tuple] = []

        def fake(*args, **_kwargs):
            calls.append(args)
            return {f"{kind}-{side}": _assembly_artwork()
                    for kind in ("assembly", "testpoint")
                    for side in ("top", "bottom")}

        result = compose(
            context=CONTEXT, stats=STATS, stackup=STACKUP, variants=VARIANTS,
            placements=PLACEMENTS, members=MEMBERS,
            board=Path("/nonexistent/board.kicad_pcb"),
            workdir=Path("/tmp"),
            assembly_acquirer=fake,
        )
        # One invocation for every view: the bundle load dominates the cost.
        self.assertEqual(len(calls), 1)
        # Both sides are pages of one assembly document, each carrying the
        # digest of the exact artwork bytes placed on it.
        assembly = next(o for o in result.outputs if o.key == "assembly")
        self.assertEqual(
            [page.key for page in assembly.pages], ["assembly-top", "assembly-bottom"]
        )
        self.assertTrue(all(len(page.artwork_digest) == 64 for page in assembly.pages))

    def test_copper_pages_survive_kicad_calling_the_layers_signal(self) -> None:
        """The stackup's own classification decides copper, not KiCad's type.

        A `.kicad_pcb` describes F.Cu as type "signal"; only the projection's
        `kind` says "copper". Reading `type` first dropped every copper page
        from the fabrication document and left its opening page stating that
        board artwork was unavailable -- on any board whose stackup is
        authored this way, which is most of them.
        """

        from app.release_studio.documents.engine import fabrication_layers

        self.assertEqual(STACKUP["layers"][0]["type"], "signal")
        pages = fabrication_layers(STACKUP)
        self.assertEqual([page for page in pages if page.endswith(".Cu")],
                         ["F.Cu", "B.Cu"])
        # Copper leads: the opening fabrication page is the first copper plot.
        self.assertEqual(pages[0], "F.Cu")

    def test_the_drill_map_is_not_cropped_to_the_board(self) -> None:
        """A drill map is a page -- board plus hole legend -- not a plot.

        Cropping it to a board-sized window centred on the page keeps a patch
        of the middle and discards the map.  Placing it at the board's set ratio
        overruns the window instead (JTYU-OBC at 2:1), so it fits itself.
        """

        from unittest.mock import patch

        import app.release_studio.documents.engine as engine_module

        board_w, board_h = 50.0, 40.0
        # Three times the board, which is what `--generate-map` emits once the
        # legend sits beside the outline.
        map_art = _svg_artwork(150.0, 120.0)
        cropped: list[float] = []
        real_content_view = engine_module.content_view

        def spy(art, width, height):
            cropped.append(art.view_width)
            return real_content_view(art, width, height)

        with patch.object(engine_module, "content_view", spy):
            result = compose(
                context=CONTEXT, stats=STATS, stackup=STACKUP, variants=VARIANTS,
                placements=PLACEMENTS, members=MEMBERS,
                board=Path("/nonexistent/board.kicad_pcb"),
                cli=CLI,
                workdir=Path("/tmp"),
                acquirer=lambda *_a, **_k: _svg_artwork(board_w, board_h),
                drill_acquirer=lambda *_a, **_k: map_art,
                board_render_acquirer=lambda *_a, **_k: None,
            )

        # Layer plots are still board-cropped; the map never enters that path.
        self.assertNotIn(map_art.view_width, cropped)
        drill = next(output for output in result.outputs if output.key == "drill")
        page = drill.pages[0]
        self.assertNotIn(b"unavailable", page.svg_bytes)
        # It fits itself, so the ratio it states is one its own artwork honours
        # rather than the board ratio the fabrication sheets share.
        self.assertLessEqual(
            page.scale * map_art.view_width, sheet_templates.SHEET_SIZES["A4"][0]
        )

    def test_a_failed_view_degrades_one_sheet_and_says_so(self) -> None:
        def fake(*_args, **_kwargs):
            raise artwork_module.ArtworkError("geometer refused the board")

        result = compose(
            context=CONTEXT, stats=STATS, stackup=STACKUP, variants=VARIANTS,
            placements=PLACEMENTS, members=MEMBERS,
            board=Path("/nonexistent/board.kicad_pcb"),
            workdir=Path("/tmp"),
            assembly_acquirer=fake,
        )
        self.assertEqual(len(result.outputs), 5)
        self.assertTrue(
            any("geometer refused the board" in warning for warning in result.warnings),
            result.warnings,
        )

    def test_one_failed_layer_plot_keeps_the_other_documents(self) -> None:
        def acquirer(_cli, _board, layers, _workdir, **_kwargs):
            if "F.Cu" in layers:
                raise artwork_module.ArtworkError("plotter refused F.Cu")
            return _svg_artwork(50.0, 40.0)

        result = compose(
            context=CONTEXT, stats=STATS, stackup=STACKUP, variants=VARIANTS,
            placements=PLACEMENTS, members=MEMBERS,
            board=Path("/nonexistent/board.kicad_pcb"),
            cli=CLI,
            workdir=Path("/tmp"),
            acquirer=acquirer,
            drill_acquirer=lambda *_a, **_k: _svg_artwork(50.0, 40.0),
            board_render_acquirer=lambda *_a, **_k: None,
        )
        self.assertEqual(
            [output.key for output in result.outputs],
            ["cover", "fabrication", "assembly", "testpoint", "drill"],
        )
        self.assertTrue(
            any("plotter refused F.Cu" in warning for warning in result.warnings),
            result.warnings,
        )
        self.assertIn("board artwork unavailable", _page(result, "fabrication"))
        self.assertIn("fabrication-B_Cu", result.page_svgs())


class AcquisitionBoundaryTests(unittest.TestCase):
    def test_one_failed_job_leaves_the_other_views(self) -> None:
        from app.release_studio.documents.acquisition import (
            AcquisitionRequest,
            acquire_views,
            fabrication_layers,
            layer_artwork_key,
        )

        def acquirer(_cli, _board, layers, _workdir, **_kwargs):
            if "F.Cu" in layers:
                raise artwork_module.ArtworkError("plotter refused F.Cu")
            return _svg_artwork(50.0, 40.0)

        result = acquire_views(
            AcquisitionRequest(
                board=Path("/nonexistent/board.kicad_pcb"),
                workdir=Path("/tmp"),
                layer_pages=fabrication_layers(STACKUP),
                cli=CLI,
                acquirer=acquirer,
                drill_acquirer=lambda *_a, **_k: _svg_artwork(50.0, 40.0),
                board_render_acquirer=lambda *_a, **_k: None,
            )
        )
        self.assertTrue(
            any("plotter refused F.Cu" in warning for warning in result.warnings),
            result.warnings,
        )
        self.assertNotIn(layer_artwork_key("F.Cu"), result.layers)
        self.assertIn(layer_artwork_key("B.Cu"), result.layers)
        self.assertIn("drill", result.layers)


class DocumentPipelineTests(unittest.TestCase):
    def setUp(self) -> None:
        self.enterContext(_svg_only_pdf())

    def test_complete_composition_failure_fails_the_documents_step(self) -> None:
        import tempfile
        from unittest.mock import patch

        from app.release_studio.document_pipeline import with_documents
        from app.release_studio.steps import DOCUMENT_STEP_SPEC

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with patch(
                "app.release_studio.document_pipeline.compose_documents",
                side_effect=RuntimeError("renderer exploded"),
            ):
                outputs, warnings, _projections = with_documents(
                    [],
                    closure_root=root,
                    config={"board": ""},
                    candidate={"commit_sha": "a" * 40, "variant": ""},
                    output_root=root,
                    cli=None,
                    staging=root,
                )
        doc = next(
            output for output in outputs if output.step_id == DOCUMENT_STEP_SPEC.step_id
        )
        self.assertEqual(doc.returncode, 1)
        self.assertIn("compose failed", doc.skipped_reason)
        self.assertTrue(any("no sheets were composed" in warning for warning in warnings))

    def test_missing_acquisitions_still_write_the_document_set(self) -> None:
        import tempfile
        from unittest.mock import patch

        from app.release_studio import bundle_projections
        from app.release_studio import document_pipeline
        from app.release_studio.document_pipeline import with_documents
        from app.release_studio.steps import DOCUMENT_STEP_SPEC

        empty = {
            "stackup": {},
            "variants": {},
            "testpoints": {},
            "population": {},
            "designators": (),
        }
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with patch(
                "app.release_studio.bundle_design.for_candidate", return_value=object()
            ), patch.object(
                bundle_projections, "board_projections_from_design", return_value=empty
            ), patch.object(
                bundle_projections, "semantic_scope_from_design", return_value={}
            ):
                outputs, warnings, _projections = with_documents(
                    [],
                    closure_root=root,
                    config={"board": "", "document_number": "DOC-1"},
                    candidate={"commit_sha": "a" * 40, "variant": ""},
                    output_root=root,
                    cli=None,
                    staging=root,
                )
        doc = next(
            output for output in outputs if output.step_id == DOCUMENT_STEP_SPEC.step_id
        )
        self.assertEqual(doc.returncode, 0)
        self.assertGreater(len(doc.files), 0)
        self.assertTrue(any("kicad-cli unavailable" in warning for warning in warnings))

    def test_the_cover_render_gets_the_model_paths_of_the_builds_bundle(self) -> None:
        import tempfile
        from types import SimpleNamespace
        from unittest.mock import patch

        from app.release_studio import document_pipeline

        archive = object()
        design = SimpleNamespace(opened=SimpleNamespace(archive=archive))
        with tempfile.TemporaryDirectory() as tmp, patch.object(
            document_pipeline, "_gather_document_inputs", return_value=(object(), [], {})
        ), patch.object(document_pipeline, "_skip_optional_sources"), patch.object(
            document_pipeline.stage_models, "model_references", return_value="paths"
        ) as references, patch.object(
            document_pipeline, "compose_documents", side_effect=RuntimeError("far enough")
        ) as compose:
            document_pipeline.with_documents(
                [], closure_root=Path(tmp), config={}, candidate={"_bundle_design": design},
                output_root=Path(tmp), cli=None, staging=Path(tmp),
            )
        references.assert_called_once_with(archive)
        self.assertEqual(compose.call_args.kwargs["board_render_acquirer"].keywords, {"models": "paths"})








if __name__ == "__main__":  # pragma: no cover
    unittest.main()


class PrismKicadDocumentsTests(unittest.TestCase):
    """The document renderer's ``prism-kicad`` seam: batching, caching, parity.

    Each case installs its own stub so the invocation log and the derived
    caches start empty; the module-level stub only keeps the other cases
    composing.
    """

    def setUp(self) -> None:
        self.log = self.enterContext(documents_stub())

    def _entries(self, command: str) -> list[dict]:
        if not self.log.exists():
            return []
        entries = [
            json.loads(line)
            for line in self.log.read_text(encoding="utf-8").splitlines()
            if line.strip()
        ]
        return [entry for entry in entries if entry["args"][:1] == [command]]

    def _calls(self, command: str) -> list[list[str]]:
        return [entry["args"] for entry in self._entries(command)]

    def _compose(self, **overrides):
        payload = dict(
            context=CONTEXT,
            stats=STATS,
            stackup=STACKUP,
            variants=VARIANTS,
            placements=PLACEMENTS,
            members=MEMBERS,
        )
        payload.update(overrides)
        return compose(**payload)

    def test_newstroke_metrics_and_runs_are_batched_once_per_document(self) -> None:
        result = self._compose(typography="kicad-newstroke")

        metrics = self._calls("stroke-text")
        metrics = [args for args in metrics if "--metrics" in args]
        self.assertEqual(len(metrics), 1, "metrics are loaded once per generator")

        requests = [args for args in self._calls("stroke-text") if "--request" in args]
        self.assertEqual(
            len(requests),
            len(result.outputs),
            "one batched stroke-text call per document, not one per run",
        )
        run_counts = [
            entry.get("runs", 0)
            for entry in self._entries("stroke-text")
            if "--request" in entry["args"]
        ]
        self.assertEqual(len(run_counts), len(requests))
        self.assertGreater(
            max(run_counts),
            1,
            "a document's runs reach the CLI together, not one string at a time",
        )

    def test_the_metrics_table_is_read_from_the_generator_cache(self) -> None:
        from app.release_studio.documents.fonts import advance_width

        first = advance_width(
            "SCALE 2:1", 2.0, role="sans", typography="kicad-newstroke"
        )
        self.assertEqual(
            len([a for a in self._calls("stroke-text") if "--metrics" in a]), 1
        )
        # A fresh process would read the disk entry; clearing memory proves the
        # second measurement did not spawn another CLI.
        fonts_module._reset_stroke_caches()
        second = advance_width(
            "SCALE 2:1", 2.0, role="sans", typography="kicad-newstroke"
        )
        self.assertEqual(first, second)
        self.assertEqual(
            len([a for a in self._calls("stroke-text") if "--metrics" in a]), 1
        )

    def test_a_repeated_worksheet_request_is_answered_from_memory(self) -> None:
        sheet = worksheet_module.default_worksheet_elements(
            width_mm=297.0,
            height_mm=210.0,
            paper_name="A4",
            title="Example Board",
            key="cover",
            context=CONTEXT,
            style="prism",
        )
        again = worksheet_module.default_worksheet_elements(
            width_mm=297.0,
            height_mm=210.0,
            paper_name="A4",
            title="Example Board",
            key="cover",
            context=CONTEXT,
            style="prism",
        )
        self.assertEqual(sheet, again)
        self.assertEqual(len(self._calls("drawing-sheet")), 1)
