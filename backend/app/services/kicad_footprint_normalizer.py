"""Normalise an extracted footprint to a library footprint.

A footprint copied out of a board is stored the way the board placed it, not the
way a library stores it. Two placements leak through into the bytes:

* A part on the back of the board is stored mirrored: back copper, silk and fab
  layers, mirrored text justification, and geometry that is *not* a simple
  coordinate negation - KiCad also carries a 180 degree orientation and reorders
  items. Importing those bytes straight into the library yields a footprint that
  renders back-to-front in previews and is wrong for any other board.
* A part rotated on the board stores every pad's and text's angle *including*
  the placement angle, so a part placed at 90 degrees imports with its pads
  rotated by 90 degrees. The placement position and angle live on the
  footprint's own ``(at x y angle)``; the extractor keeps only the angle, and
  the footprint is returned to orientation 0 here.

Both transforms are reproduced with KiCad's own geometry - ``FOOTPRINT::Flip``
and ``FOOTPRINT::SetOrientationDegrees(0)`` - rather than with regular
expressions over the S-expression text. A hand-rolled geometric flip or rotation
would corrupt pad positions silently, which is far worse than the wrong preview
it set out to fix.

`pcbnew` is loaded in a subprocess. It is a heavyweight native module that
segfaults rather than raising when misused, and an import worker must not die
with it. The subprocess runs this file as a script in KiCad's Python
(``kicad_tools.locate_kicad_python``), not in the backend venv: the venv is a
pinned Python that cannot import ``pcbnew``. As a script, the module needs only
the standard library and ``pcbnew``.
"""

from __future__ import annotations

import logging
import re
import subprocess
import sys
import tempfile
from dataclasses import dataclass
from pathlib import Path

logger = logging.getLogger(__name__)

NORMALIZE_TIMEOUT_SECONDS = 60


@dataclass(frozen=True)
class NormalizedFootprint:
    payload: bytes
    changed: bool
    error: str = ""
    flipped: bool = False
    rotated: bool = False
    rotation_degrees: float = 0.0


def _looks_back_side(payload: bytes) -> bool:
    """Cheap check so front-side footprints never pay for a subprocess."""
    head = payload[:4096].decode("utf-8", errors="replace")
    for line in head.splitlines()[:12]:
        stripped = line.strip()
        if stripped.startswith("(layer "):
            return stripped.startswith('(layer "B.')
    return False


def _footprint_rotation_degrees(payload: bytes) -> float:
    """The footprint's own placement angle, or 0.0 when it carries none.

    Only the top-level ``(at …)`` of the footprint counts. A pad's or a
    property's angle is relative to the placed footprint and must not be
    mistaken for the placement rotation, so the scan tracks parenthesis depth
    and ignores everything nested below the footprint's direct children.
    """
    text = payload[:8192].decode("utf-8", errors="replace")
    depth = 0
    in_string = False
    escaped = False
    for index, char in enumerate(text):
        if in_string:
            if escaped:
                escaped = False
            elif char == "\\":
                escaped = True
            elif char == '"':
                in_string = False
            continue
        if char == '"':
            in_string = True
        elif char == "(":
            depth += 1
            follows = text[index + 3:index + 4]
            if depth == 2 and text.startswith("(at", index) and follows in ("", " ", "\t", "\n", ")"):
                end = text.find(")", index)
                tokens = text[index + 1:end].split()
                if len(tokens) >= 4:
                    try:
                        return float(tokens[3])
                    except ValueError:
                        return 0.0
                return 0.0
        elif char == ")":
            depth -= 1
    return 0.0


def normalize_footprint(payload: bytes, target_name: str) -> NormalizedFootprint:
    """Return library footprint bytes: front side, orientation 0, or unchanged.

    A footprint already on the front at orientation 0 is returned verbatim
    without spawning KiCad. Anything else is rewritten by KiCad itself, which
    owns the geometry that a correct flip and un-rotation require. The result
    keeps ``target_name`` and has no item UUIDs, so one board copy always
    gives the same bytes: the importer reuses a revision by their hash.
    """
    flipped = _looks_back_side(payload)
    rotation = _footprint_rotation_degrees(payload)
    if not flipped and rotation == 0:
        return NormalizedFootprint(payload=payload, changed=False)

    # Imported here: the subprocess runs this file as a script, in KiCad's
    # Python, without the backend packages.
    from app.services import kicad_tools  # noqa: PLC0415

    def kept(error: str) -> NormalizedFootprint:
        logger.warning("Footprint normalisation failed for %s: %s", target_name, error)
        return NormalizedFootprint(
            payload=payload, changed=False, error=error, flipped=flipped, rotated=rotation != 0
        )

    # KiCad's Python, not the backend venv's: the venv cannot import pcbnew.
    # On Windows and macOS it is None when KiCad is not installed; there is no
    # fall back to the backend Python.
    python = kicad_tools.locate_kicad_python()
    if not python:
        return kept("no KiCad Python with pcbnew (set PRISM_KICAD_PYTHON)")

    # The file name only has to load; the footprint keeps target_name.
    file_stem = "".join(char for char in target_name if char.isalnum() or char in "-_.") or "footprint"

    with tempfile.TemporaryDirectory(prefix="prism-fp-normalize-") as tmp:
        root = Path(tmp)
        source = root / "source.pretty"
        output = root / "output.pretty"
        source.mkdir()
        output.mkdir()
        (source / f"{file_stem}.kicad_mod").write_bytes(payload)

        try:
            # -I: KiCad's Python must not load the backend's PYTHONPATH or
            # site packages, which are built for another Python.
            completed = subprocess.run(
                [python, "-I", str(Path(__file__).resolve()), str(source), str(output), file_stem, target_name],
                capture_output=True,
                text=True,
                timeout=NORMALIZE_TIMEOUT_SECONDS,
                env=kicad_tools.isolated_env(root),
            )
        except (subprocess.SubprocessError, OSError) as error:
            return kept(str(error))

        if completed.returncode != 0:
            detail = (completed.stderr or "").strip().splitlines()
            return kept(detail[-1] if detail else f"exit code {completed.returncode}")

        produced = sorted(output.glob("*.kicad_mod"))
        if len(produced) != 1:
            return kept("normaliser produced no footprint")
        return NormalizedFootprint(
            payload=_UUID.sub(b"", produced[0].read_bytes()),
            changed=True,
            flipped=flipped,
            rotated=rotation != 0,
            rotation_degrees=rotation,
        )


# KiCad gives each item a new UUID when it loads a footprint. A library
# footprint does not need them; KiCad makes them again on load.
_UUID = re.compile(rb'\n[ \t]*\(uuid "[^"]*"\)')


def _main(argv: list[str]) -> int:
    """Subprocess entry point. Runs inside the KiCad runtime, never in the API process."""
    if len(argv) != 4:
        print(
            "usage: kicad_footprint_normalizer.py <source.pretty> <output.pretty> <file stem> <footprint name>",
            file=sys.stderr,
        )
        return 2
    source_dir, output_dir, name, footprint_name = argv

    import pcbnew  # noqa: PLC0415 - deliberately loaded only in this subprocess

    # A footprint must belong to a board before it is transformed; pcbnew segfaults
    # on an orphaned footprint rather than raising.
    board = pcbnew.CreateEmptyBoard()
    footprint = pcbnew.FootprintLoad(source_dir, name)
    if footprint is None:
        print(f"could not load footprint {name}", file=sys.stderr)
        return 3
    board.Add(footprint)

    # Undo the placement flip first: `Flip` mirrors about the footprint origin and
    # re-adds a 180 degree orientation, so the un-rotation has to follow it to
    # land on the library's front-side orientation 0.
    if footprint.IsFlipped():
        footprint.Flip(footprint.GetPosition(), False)
    footprint.SetOrientationDegrees(0)
    # KiCad names a loaded footprint after its file; give it back its own name.
    footprint.SetFPID(pcbnew.LIB_ID("", footprint_name))

    plugin = pcbnew.PCB_IO_MGR.FindPlugin(pcbnew.PCB_IO_MGR.KICAD_SEXP)
    plugin.FootprintSave(output_dir, footprint)
    return 0


if __name__ == "__main__":
    raise SystemExit(_main(sys.argv[1:]))
