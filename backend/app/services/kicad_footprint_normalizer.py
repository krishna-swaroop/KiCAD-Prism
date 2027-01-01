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
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path
from typing import Any

logger = logging.getLogger(__name__)

#: For one footprint; a batch gets a second more for each further one.
NORMALIZE_TIMEOUT_SECONDS = 60
#: Footprints in one KiCad process. Bounds what a crash or a hang holds up.
BATCH_SIZE = 100

#: The report line of a footprint that was written.
_OK = "ok"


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
    """``normalize_footprints`` for one footprint."""

    return normalize_footprints([(payload, target_name)])[0]


def normalize_footprints(footprints: Sequence[tuple[bytes, str]]) -> list[NormalizedFootprint]:
    """Return library footprint bytes: front side, orientation 0, or unchanged.

    Takes ``(payload, target name)`` pairs and answers in the same order. A
    footprint already on the front at orientation 0 is returned verbatim
    without spawning KiCad. The others are rewritten by KiCad itself, which
    owns the geometry that a correct flip and un-rotation require, up to
    ``BATCH_SIZE`` in one process: loading ``pcbnew`` takes seconds and a
    rewrite takes milliseconds.

    A result keeps its target name and has no item UUIDs, so one board copy
    always gives the same bytes: the importer reuses a revision by their hash.
    """
    results = [NormalizedFootprint(payload=payload, changed=False) for payload, _ in footprints]
    placed: list[tuple[int, bool, float]] = []
    for index, (payload, _) in enumerate(footprints):
        flipped, rotation = _looks_back_side(payload), _footprint_rotation_degrees(payload)
        if flipped or rotation != 0:
            placed.append((index, flipped, rotation))

    for start in range(0, len(placed), BATCH_SIZE):
        batch = placed[start:start + BATCH_SIZE]
        outcomes = _normalize_batch([footprints[index] for index, _, _ in batch])
        for (index, flipped, rotation), outcome in zip(batch, outcomes, strict=True):
            payload, name = footprints[index]
            if isinstance(outcome, bytes):
                results[index] = NormalizedFootprint(
                    payload=outcome,
                    changed=True,
                    flipped=flipped,
                    rotated=rotation != 0,
                    rotation_degrees=rotation,
                )
            else:
                logger.warning("Footprint normalisation failed for %s: %s", name, outcome)
                results[index] = NormalizedFootprint(
                    payload=payload, changed=False, error=outcome, flipped=flipped, rotated=rotation != 0
                )
    return results


def _normalize_batch(footprints: Sequence[tuple[bytes, str]]) -> list[bytes | str]:
    """Each footprint's normalised bytes, or why it has none.

    A footprint that ends the process (``pcbnew`` crashes, or hangs until the
    timeout) has no report. It is tried again alone, so only its own fault
    counts against it, and the ones after it go on in a new process.
    """
    # Imported here: the subprocess runs this file as a script, in KiCad's
    # Python, without the backend packages.
    from app.services import kicad_tools  # noqa: PLC0415

    # KiCad's Python, not the backend venv's: the venv cannot import pcbnew.
    # On Windows and macOS it is None when KiCad is not installed; there is no
    # fall back to the backend Python.
    python = kicad_tools.locate_kicad_python()
    if not python:
        return ["no KiCad Python with pcbnew (set PRISM_KICAD_PYTHON)"] * len(footprints)

    outcomes: list[bytes | str] = []
    while len(outcomes) < len(footprints):
        rest = footprints[len(outcomes):]
        reported, started, error = _run_kicad(python, rest)
        outcomes.extend(reported)
        if len(reported) == len(rest):
            break
        if not started:
            outcomes.extend([error] * (len(rest) - len(reported)))
            break
        if len(rest) > 1:
            alone, _, error = _run_kicad(python, rest[len(reported):len(reported) + 1])
            outcomes.extend(alone or [error])
        else:
            outcomes.append(error)
    return outcomes


def _run_kicad(python: str, footprints: Sequence[tuple[bytes, str]]) -> tuple[list[bytes | str], bool, str]:
    """Run one KiCad process over ``footprints``.

    Returns the outcomes of the leading footprints it reported, whether
    ``pcbnew`` loaded, and the reason when it did not report all of them.
    """
    from app.services import kicad_tools  # noqa: PLC0415

    with tempfile.TemporaryDirectory(prefix="prism-fp-normalize-") as tmp:
        root = Path(tmp)
        for index, (payload, name) in enumerate(footprints):
            source = root / str(index) / "source.pretty"
            source.mkdir(parents=True)
            (root / str(index) / "output.pretty").mkdir()
            (source / "footprint.kicad_mod").write_bytes(payload)
            (root / str(index) / "name").write_text(name, encoding="utf-8")

        report = root / "report"
        error = ""
        try:
            # -I: KiCad's Python must not load the backend's PYTHONPATH or
            # site packages, which are built for another Python.
            completed = subprocess.run(
                [python, "-I", str(Path(__file__).resolve()), str(root), str(len(footprints))],
                capture_output=True,
                text=True,
                timeout=NORMALIZE_TIMEOUT_SECONDS + len(footprints) - 1,
                env=kicad_tools.isolated_env(root),
            )
        except (subprocess.SubprocessError, OSError) as failure:
            error = str(failure)
        else:
            detail = (completed.stderr or "").strip().splitlines()
            error = detail[-1] if detail else f"exit code {completed.returncode}"

        lines = report.read_text(encoding="utf-8").splitlines() if report.is_file() else []
        outcomes: list[bytes | str] = []
        for index, line in enumerate(lines[1:]):
            if line != _OK:
                outcomes.append(line)
                continue
            produced = sorted((root / str(index) / "output.pretty").glob("*.kicad_mod"))
            outcomes.append(
                _UUID.sub(b"", produced[0].read_bytes())
                if len(produced) == 1
                else "normaliser produced no footprint"
            )
        return outcomes, bool(lines), error


# KiCad gives each item a new UUID when it loads a footprint. A library
# footprint does not need them; KiCad makes them again on load.
_UUID = re.compile(rb'\n[ \t]*\(uuid "[^"]*"\)')


def _normalize_one(pcbnew: Any, source_dir: str, output_dir: str, footprint_name: str) -> None:
    # A footprint must belong to a board before it is transformed; pcbnew segfaults
    # on an orphaned footprint rather than raising.
    board = pcbnew.CreateEmptyBoard()
    footprint = pcbnew.FootprintLoad(source_dir, "footprint")
    if footprint is None:
        raise ValueError(f"could not load footprint {footprint_name}")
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


def _main(argv: list[str]) -> int:
    """Subprocess entry point. Runs inside the KiCad runtime, never in the API process.

    Writes ``report``: one line when ``pcbnew`` is loaded, then one per
    footprint as it finishes, so the parent knows how far a crash got.
    """
    if len(argv) != 2:
        print("usage: kicad_footprint_normalizer.py <batch directory> <count>", file=sys.stderr)
        return 2
    root = Path(argv[0])

    import pcbnew  # noqa: PLC0415 - deliberately loaded only in this subprocess

    with (root / "report").open("w", encoding="utf-8", buffering=1) as report:
        report.write("loaded\n")
        for index in range(int(argv[1])):
            item = root / str(index)
            try:
                _normalize_one(
                    pcbnew,
                    str(item / "source.pretty"),
                    str(item / "output.pretty"),
                    (item / "name").read_text(encoding="utf-8"),
                )
            except Exception as error:  # noqa: BLE001 - one bad footprint must not stop the others
                report.write(f"failed: {' '.join(str(error).split())}\n")
            else:
                report.write(f"{_OK}\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(_main(sys.argv[1:]))
