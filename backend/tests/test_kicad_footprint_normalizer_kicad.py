"""Footprint normalisation with KiCad itself, and the interpreter it runs in.

The live tests need a Python that imports ``pcbnew``: the one that
``kicad_tools.locate_kicad_python`` selects (``PRISM_KICAD_PYTHON``, else
KiCad's Python). Without one they skip, with the reason. The live KiCad CI job
sets ``PRISM_REQUIRE_KICAD_PYTHON``, so a missing ``pcbnew`` fails there.

``fixtures/footprint_normalizer/Placed.kicad_pcb`` holds ``Part.kicad_mod``
placed three times by KiCad: rotated 90 degrees, flipped to the back, and
flipped and rotated. Normalised, each copy must have the library's land
pattern, as the bundle importer compares it.

These tests show that KiCad's Python runs the normaliser and that the result is
the library form. They do not show which ``pcbnew`` call gives that form: with
these fixtures, ``FootprintLoad`` and ``FootprintSave`` alone already do (KiCad
10.0.8), so a test still passes without the explicit ``Flip`` and
``SetOrientationDegrees`` calls.
"""

from __future__ import annotations

import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services import kicad_footprint_normalizer  # noqa: E402
from app.services.kicad_library_reader import iter_forms, library_header  # noqa: E402
from app.services import kicad_tools  # noqa: E402
from app.services.kicad_tools import locate_kicad_python  # noqa: E402
from app.services.project_component_asset_extractor import (  # noqa: E402
    footprint_land_pattern,
    sanitize_board_footprint,
)

FIXTURES = Path(__file__).resolve().parent / "fixtures" / "footprint_normalizer"


def _kicad_python() -> tuple[str | None, str]:
    """The interpreter that the normaliser selects, when it imports pcbnew, or why not. No mock."""
    candidate = locate_kicad_python()
    if not candidate:
        return None, "no KiCad Python found"
    try:
        probe = subprocess.run([candidate, "-I", "-c", "import pcbnew"], capture_output=True, text=True, timeout=120)
    except (OSError, subprocess.SubprocessError) as error:
        return None, f"{candidate}: {error}"
    if probe.returncode != 0:
        return None, f"{candidate}: {(probe.stderr.strip().splitlines() or ['exit code %d' % probe.returncode])[-1]}"
    return candidate, ""


KICAD_PYTHON, WHY_NOT = _kicad_python()
if not KICAD_PYTHON and os.environ.get("PRISM_REQUIRE_KICAD_PYTHON"):
    raise RuntimeError(f"PRISM_REQUIRE_KICAD_PYTHON is set, but no KiCad Python imports pcbnew: {WHY_NOT}")


def _placed() -> dict[str, bytes]:
    """The board copies of Part, by reference, as the bundle importer reads them."""
    text = (FIXTURES / "Placed.kicad_pcb").read_text(encoding="utf-8")
    version = library_header(text)[0]
    copies: dict[str, bytes] = {}
    for block in iter_forms(text, "footprint"):
        reference = block.split('(property "Reference" "', 1)[1].split('"', 1)[0]
        _, payload, _ = sanitize_board_footprint(block, "Test:Part", version=version)
        copies[reference] = payload
    return copies


@unittest.skipUnless(KICAD_PYTHON, "no KiCad Python with pcbnew (set PRISM_KICAD_PYTHON to point at one)")
class KicadNormalisationTests(unittest.TestCase):
    def setUp(self) -> None:
        self.library = footprint_land_pattern((FIXTURES / "Part.kicad_mod").read_bytes())
        self.copies = _placed()

    def _normalize(self, reference: str) -> kicad_footprint_normalizer.NormalizedFootprint:
        result = kicad_footprint_normalizer.normalize_footprint(self.copies[reference], "Part")
        self.assertEqual(result.error, "")
        self.assertTrue(result.changed)
        return result

    def test_the_placed_copies_differ_from_the_library(self) -> None:
        # Without this, the tests below could pass on copies that need no work.
        for reference, payload in self.copies.items():
            with self.subTest(reference=reference):
                self.assertNotEqual(footprint_land_pattern(payload), self.library)

    def test_a_rotated_copy_returns_to_orientation_0(self) -> None:
        result = self._normalize("rotated")
        self.assertEqual((result.flipped, result.rotated, result.rotation_degrees), (False, True, 90.0))
        self.assertEqual(footprint_land_pattern(result.payload), self.library)

    def test_a_back_copy_returns_to_the_front(self) -> None:
        result = self._normalize("back")
        self.assertTrue(result.flipped)
        self.assertEqual(footprint_land_pattern(result.payload), self.library)
        self.assertNotIn(b'"B.', result.payload)

    def test_a_back_and_rotated_copy_returns_to_the_library_form(self) -> None:
        result = self._normalize("back_rotated")
        self.assertTrue(result.flipped and result.rotated)
        self.assertEqual(footprint_land_pattern(result.payload), self.library)
        self.assertNotIn(b'"B.', result.payload)

    def test_the_footprint_keeps_its_name(self) -> None:
        # The temporary file name drops punctuation; the footprint must not.
        for name in ("HDR+123", "QFN-32(42)", "Part"):
            with self.subTest(name=name):
                result = kicad_footprint_normalizer.normalize_footprint(self.copies["back"], name)
                self.assertEqual(result.error, "")
                self.assertTrue(result.payload.startswith(f'(footprint "{name}"'.encode()))

    def test_one_copy_always_gives_the_same_bytes(self) -> None:
        # The importer reuses a revision when the bytes hash the same.
        first = self._normalize("back_rotated").payload
        second = self._normalize("back_rotated").payload
        self.assertEqual(first, second)
        self.assertNotIn(b"(uuid", first)


    def test_a_batch_gives_the_bytes_of_single_runs_in_one_process(self) -> None:
        names = list(self.copies)
        single = [self._normalize(name) for name in names]
        with patch.object(kicad_footprint_normalizer.subprocess, "run", side_effect=subprocess.run) as run:
            batch = kicad_footprint_normalizer.normalize_footprints([(self.copies[name], "Part") for name in names])
        self.assertEqual(run.call_count, 1)
        self.assertEqual(batch, single)

    def test_an_unreadable_footprint_does_not_stop_the_batch(self) -> None:
        broken = b'(footprint "Part"\n\t(at 0 0 90)\n\t(nonsense'
        good = self.copies["back"]
        first, bad, last = kicad_footprint_normalizer.normalize_footprints(
            [(good, "Part"), (broken, "Part"), (good, "Part")]
        )
        self.assertTrue(first.changed and last.changed)
        self.assertFalse(bad.changed)
        self.assertEqual(bad.payload, broken)
        self.assertTrue(bad.error)


#: Stands in for pcbnew: a footprint named Crash ends the process, like a segfault.
_FAKE_PCBNEW = """
import os, pathlib, types
class Footprint:
    def __init__(self, text): self.text = text
    IsFlipped = lambda self: False
    SetOrientationDegrees = lambda self, _: None
    SetFPID = lambda self, _: None
CreateEmptyBoard = lambda: types.SimpleNamespace(Add=lambda _: None)
LIB_ID = lambda _, name: name
def FootprintLoad(directory, stem):
    text = (pathlib.Path(directory) / f"{stem}.kicad_mod").read_text()
    if "Crash" in text: os._exit(139)
    return Footprint(text)
class Plugin:
    def FootprintSave(self, directory, footprint):
        (pathlib.Path(directory) / "out.kicad_mod").write_text(footprint.text.replace("(at 0 0 90)", ""))
PCB_IO_MGR = types.SimpleNamespace(KICAD_SEXP=0, FindPlugin=lambda _: Plugin())
"""


class BatchIsolationTests(unittest.TestCase):
    """What a crash costs, with a stand-in for pcbnew that crashes on request."""

    def _normalize(self, names: list[str], module: str) -> tuple[list, int]:
        with tempfile.TemporaryDirectory() as tmp:
            (Path(tmp) / "pcbnew.py").write_text(module, encoding="utf-8")
            wrapper = Path(tmp) / "python"
            # -I hides PYTHONPATH, so the stand-in is put on the path here.
            wrapper.write_text(
                f"#!/bin/sh\nshift\nexec '{sys.executable}' -c "
                f"'import runpy, sys; sys.path.insert(0, \"{tmp}\"); sys.argv = sys.argv[1:]; "
                "runpy.run_path(sys.argv[0], run_name=\"__main__\")' \"$@\"\n",
                encoding="utf-8",
            )
            wrapper.chmod(0o755)
            with (
                patch.object(kicad_tools, "locate_kicad_python", return_value=str(wrapper)),
                patch.object(kicad_footprint_normalizer.subprocess, "run", side_effect=subprocess.run) as run,
            ):
                results = kicad_footprint_normalizer.normalize_footprints(
                    [(f'(footprint "{name}"\n\t(at 0 0 90)\n)'.encode(), name) for name in names]
                )
            return results, run.call_count

    def test_a_crash_costs_only_the_footprint_that_caused_it(self) -> None:
        results, runs = self._normalize(["A", "Crash", "B", "C"], _FAKE_PCBNEW)
        self.assertEqual([result.changed for result in results], [True, False, True, True])
        self.assertIn("139", results[1].error)
        self.assertIn(b'"C"', results[3].payload)
        # The batch, the crasher alone, and the rest.
        self.assertEqual(runs, 3)

    def test_a_pcbnew_that_does_not_load_is_not_tried_for_each_footprint(self) -> None:
        results, runs = self._normalize(["A", "B", "C"], 'raise ImportError("no pcbnew here")')
        self.assertEqual(runs, 1)
        self.assertTrue(all("no pcbnew here" in result.error for result in results))


class InterpreterTests(unittest.TestCase):
    """The subprocess runs in the Python that kicad_tools selects, never in the backend Python."""

    def setUp(self) -> None:
        self.payload = _placed()["back"]

    def _normalize_with(self, python: str | None) -> kicad_footprint_normalizer.NormalizedFootprint:
        with patch.object(kicad_tools, "locate_kicad_python", return_value=python):
            return kicad_footprint_normalizer.normalize_footprint(self.payload, "Part")

    def test_without_a_kicad_python_the_copy_is_kept_and_an_error_is_given(self) -> None:
        result = self._normalize_with(None)
        self.assertFalse(result.changed)
        self.assertEqual(result.payload, self.payload)
        self.assertIn("PRISM_KICAD_PYTHON", result.error)

    def test_the_selected_python_is_the_one_that_runs(self) -> None:
        result = self._normalize_with("/nonexistent/kicad/python3")
        self.assertFalse(result.changed)
        self.assertEqual(result.payload, self.payload)
        self.assertIn("/nonexistent/kicad/python3", result.error)


if __name__ == "__main__":
    unittest.main()
