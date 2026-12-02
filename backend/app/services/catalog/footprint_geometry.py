"""Footprint geometry evidence: courtyard clearance and pad pitch.

The KLC F5.3 checker tests that a courtyard exists, is closed, and is drawn
with the correct line and grid. It does not compare the clearance between the
courtyard and the pads or the body with the clearances that the F5.3 text
gives. This module adds that comparison, and a pad pitch check, to the KLC
run of a footprint asset, so that the release gate sees them.

``footprint_geometry_probe`` measures the footprint with ``pcbnew`` in a
subprocess. This module applies the limits and makes the findings. It is pure
apart from the subprocess call, so the rules are testable without KiCad.

The check fails closed: when the probe cannot run or does not complete, the
result is one error finding, not silence.
"""

from __future__ import annotations

from dataclasses import dataclass
import json
import logging
import math
import re
import subprocess
import tempfile
from pathlib import Path
from typing import Any

from app.services import kicad_library_reader, kicad_tools

logger = logging.getLogger(__name__)

GEOMETRY_TIMEOUT_SECONDS = 60

#: Two lengths closer than this are equal. The probe rounds to 0.1 µm.
TOLERANCE_MM = 0.001

#: KLC F5.3 puts courtyard lines on a 0.01 mm grid, so a courtyard drawn from
#: the nominal size can be up to one grid step nearer than the clearance.
COURTYARD_GRID_MM = 0.01

RULE_GEOMETRY = "PRISM-FP-GEOMETRY"
RULE_CLEARANCE = "PRISM-CRTYD-CLEARANCE"
RULE_OUTSIDE = "PRISM-CRTYD-OUTSIDE"
RULE_PITCH_NAME = "PRISM-PITCH-NAME"
RULE_PITCH_UNIFORM = "PRISM-PITCH-UNIFORM"
RULE_PITCH_UNKNOWN = "PRISM-PITCH-UNKNOWN"

#: The version of these rules. A footprint run without it predates them (or
#: used other limits), so the release gate does not accept it as current.
GEOMETRY_RULES = "prism-fp-geometry/1"

SEVERITY_ERROR = "error"
SEVERITY_WARNING = "warning"
SEVERITY_INFO = "info"

# The KLC F5.3 clearance classes (klc/content/footprint/F5/F5.3.adoc).
# The class comes from the footprint name only: the name is part of the
# footprint asset, so a run stays valid while the asset does not change.
_BGA = re.compile(r"bga|wlcsp|(?:^|[_-])csp", re.IGNORECASE)
_CONNECTOR = re.compile(
    r"connector|^conn_|pinheader|pinsocket|^jst_|^usb_|terminalblock|^idc-header|^rj\d", re.IGNORECASE
)
_CRYSTAL = re.compile(r"crystal|^xtal", re.IGNORECASE)
_CANNED_CAPACITOR = re.compile(r"^cp_elec", re.IGNORECASE)
_PITCH_TAG = re.compile(r"(?:^|_)P(\d+(?:\.\d+)?)(?:x(\d+(?:\.\d+)?))?mm(?=_|$)")


def footprint_run_is_current(asset_type: str, tool_version: str) -> bool:
    """False for a footprint run that was not judged by these geometry rules."""
    return asset_type != "footprint" or GEOMETRY_RULES in tool_version.split()


@dataclass(frozen=True)
class CourtyardLimit:
    """The KLC F5.3 courtyard clearance for one footprint, and why."""

    value: float
    footprint_class: str


def minimum_clearance(width: float, height: float) -> CourtyardLimit:
    """The clearance under which a courtyard is an error: 0.25 mm, 0.15 mm for small parts.

    The connector, crystal, canned-capacitor and BGA clearances of F5.3 are
    larger. The KiCad library does not keep to them (most of its crystals and
    canned capacitors have 0.25 mm), so they give a warning, not an error.
    """
    if max(width, height) < 1.5:
        return CourtyardLimit(0.15, "smaller than 1.5 mm")
    return CourtyardLimit(0.25, "default")


def courtyard_limit(footprint_name: str, width: float, height: float) -> CourtyardLimit:
    """The KLC F5.3 clearance for this footprint.

    F5.3: 0.25 mm unless otherwise specified, 0.15 mm for parts smaller than
    1.5 mm; connectors, canned capacitors and crystals 0.5 mm; BGA devices,
    WLCSP and similar 1.0 mm. The class comes from the footprint name, as in
    the KiCad library names. ``width`` and ``height`` are the pad and body
    extents.
    """
    if _BGA.search(footprint_name):
        return CourtyardLimit(1.0, "BGA or WLCSP")
    if _CONNECTOR.search(footprint_name):
        return CourtyardLimit(0.5, "connector")
    if _CRYSTAL.search(footprint_name):
        return CourtyardLimit(0.5, "crystal")
    if _CANNED_CAPACITOR.search(footprint_name):
        return CourtyardLimit(0.5, "canned capacitor")
    return minimum_clearance(width, height)


def pitch_tag(footprint_name: str) -> list[float]:
    """The pitches that a KiCad footprint name states, for example ``_P0.5mm``."""
    # The last tag counts: a name can hold more than one "_P" part.
    matches = list(_PITCH_TAG.finditer(footprint_name))
    if not matches:
        return []
    return [float(value) for value in matches[-1].groups() if value is not None]


def _close(a: float, b: float) -> bool:
    return abs(a - b) <= TOLERANCE_MM


def pitch_rows(pads: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Rows of equal copper pads along the footprint axes, with their pitch.

    A row is two or more pads on the same copper sides, with the same size and
    rotation, whose centers have the same ``y`` (a row along ``x``) or the same
    ``x`` (a row along ``y``). Mechanical holes and pads without copper are not in a row.
    The pitch of a row is the smallest distance between consecutive centers;
    ``uniform`` is false when the gaps are not all equal.
    """
    groups: dict[tuple[Any, ...], list[dict[str, Any]]] = {}
    for pad in pads:
        # Mechanical holes and pads without copper are not in a row.
        if pad.get("type") == "np_thru_hole" or pad.get("sides") == []:
            continue
        # Not the shape: pin 1 is often a rectangle in a row of round pads.
        # The side is in the key, so pads on opposite sides never form a row.
        key = (
            tuple(pad.get("sides", ["front"])),
            round(float(pad["size_x"]), 3),
            round(float(pad["size_y"]), 3),
            round(float(pad.get("rotation", 0.0)) % 180.0, 1),
        )
        groups.setdefault(key, []).append(pad)

    rows: list[dict[str, Any]] = []
    for group in groups.values():
        for axis, along, across in (("x", "x", "y"), ("y", "y", "x")):
            lines: list[list[dict[str, Any]]] = []
            for pad in sorted(group, key=lambda item: float(item[across])):
                if lines and _close(float(lines[-1][0][across]), float(pad[across])):
                    lines[-1].append(pad)
                else:
                    lines.append([pad])
            for line in lines:
                ordered = sorted(line, key=lambda item: float(item[along]))
                gaps = [
                    round(float(b[along]) - float(a[along]), 3)
                    for a, b in zip(ordered, ordered[1:])
                    if not _close(float(a[along]), float(b[along]))
                ]
                if not gaps:
                    continue
                rows.append(
                    {
                        "axis": axis,
                        "pads": [str(pad["number"]) for pad in ordered],
                        "pitch": min(gaps),
                        "uniform": all(_close(gap, gaps[0]) for gap in gaps),
                    }
                )
    rows.sort(key=lambda row: (row["pitch"], row["axis"], row["pads"]))
    return rows


def _finding(severity: str, rule: str, message: str, object_name: str, details: list[Any]) -> dict[str, Any]:
    return {
        "severity": severity,
        "rule_code": rule,
        "rule_url": "",
        "message": f"{rule}: {message}",
        "details": details,
        "object_name": object_name,
    }


def _courtyard_summary(measurement: dict[str, Any]) -> dict[str, Any]:
    courtyard = measurement["courtyard"]
    candidates: list[tuple[float, str, str]] = [
        (float(pad["courtyard_distance"]), "pad", str(pad["number"]))
        for pad in measurement["pads"]
        if pad.get("courtyard_distance") is not None
    ]
    if courtyard.get("body_distance") is not None:
        candidates.append((float(courtyard["body_distance"]), "body", ""))
    if not candidates:
        return {"minimum": None, "source": "", "pad": ""}
    distance, source, pad = min(candidates, key=lambda item: (item[0], item[1] != "pad"))
    return {"minimum": round(distance, 3), "source": source, "pad": pad}


def geometry_findings(
    measurement: dict[str, Any],
    *,
    object_name: str,
) -> list[dict[str, Any]]:
    """Findings for one measured footprint. The first is always the evidence record."""
    name = str(measurement.get("name") or object_name)
    # F5.3 sizes the part from its nominal body; without a body outline, the
    # copper extent is the nearest measure.
    size = measurement.get("body_bounds") or measurement.get("bounds") or {}
    width, height = float(size.get("width", 0)), float(size.get("height", 0))
    limit = courtyard_limit(name, width, height)
    minimum = minimum_clearance(width, height)
    courtyard = measurement["courtyard"]
    closed = "closed" in (courtyard.get("front"), courtyard.get("back"))
    summary = _courtyard_summary(measurement) if closed else {"minimum": None, "source": "", "pad": ""}
    rows = pitch_rows(measurement["pads"])
    tagged = pitch_tag(name)
    evidence = {
        **measurement,
        "limit": {
            "value": minimum.value,
            "class": minimum.footprint_class,
            "recommended": limit.value,
            "recommended_class": limit.footprint_class,
        },
        "clearance": summary,
        "pitch": {
            "rows": rows,
            "minimum": rows[0]["pitch"] if rows else None,
            "tag": tagged,
        },
    }
    findings = [
        _finding(
            SEVERITY_INFO,
            RULE_GEOMETRY,
            "Footprint geometry measured with KiCad",
            object_name,
            [evidence],
        )
    ]

    # A missing or open courtyard is a KLC F5.3 error already; do not repeat it.
    if closed:
        outside = [str(pad["number"]) for pad in measurement["pads"] if not pad.get("inside", True)]
        body_outside = courtyard.get("body_measured") and not courtyard.get("body_inside", True)
        if outside or body_outside:
            parts = []
            if outside:
                parts.append("pads " + ", ".join(outside))
            if body_outside:
                parts.append("the body")
            findings.append(
                _finding(
                    SEVERITY_ERROR,
                    RULE_OUTSIDE,
                    f"{' and '.join(parts)} not inside the courtyard",
                    object_name,
                    [{"pads": outside, "body": bool(body_outside)}],
                )
            )
        elif summary["minimum"] is not None:
            nearest = f"pad {summary['pad']}" if summary["source"] == "pad" else "the body"
            measured = f"courtyard clearance {summary['minimum']:.3f} mm at {nearest}"
            if summary["minimum"] < minimum.value - COURTYARD_GRID_MM - TOLERANCE_MM:
                findings.append(
                    _finding(
                        SEVERITY_ERROR,
                        RULE_CLEARANCE,
                        f"{measured} is less than {minimum.value:.2f} mm ({minimum.footprint_class})",
                        object_name,
                        [{**summary, "limit": minimum.value, "class": minimum.footprint_class}],
                    )
                )
            elif summary["minimum"] < limit.value - COURTYARD_GRID_MM - TOLERANCE_MM:
                findings.append(
                    _finding(
                        SEVERITY_WARNING,
                        RULE_CLEARANCE,
                        f"{measured} is less than the {limit.value:.2f} mm that KLC F5.3 recommends "
                        f"for a {limit.footprint_class}",
                        object_name,
                        [{**summary, "limit": limit.value, "class": limit.footprint_class}],
                    )
                )

    missing = [value for value in tagged if not any(_close(row["pitch"], value) for row in rows)]
    if missing and not rows:
        # No row was found, so nothing contradicts the name. Say so; do not
        # block on what the check cannot see.
        findings.append(
            _finding(
                SEVERITY_INFO,
                RULE_PITCH_UNKNOWN,
                f"name states pitch {', '.join(f'{value:g}' for value in missing)} mm, "
                "but no pad row was found to compare; check it by hand",
                object_name,
                [{"tag": tagged}],
            )
        )
    elif missing:
        found = ", ".join(f"{pitch:.3f}" for pitch in sorted({row["pitch"] for row in rows})) or "none"
        # A warning: staggered rows, missing pins and single-position parts make
        # rows that do not show the stated pitch (the KiCad library has many).
        findings.append(
            _finding(
                SEVERITY_WARNING,
                RULE_PITCH_NAME,
                f"name states pitch {', '.join(f'{value:g}' for value in missing)} mm, "
                f"but the pad rows have {found} mm",
                object_name,
                [{"tag": tagged, "rows": rows}],
            )
        )
    uneven = [row for row in rows if not row["uniform"]]
    if uneven:
        findings.append(
            _finding(
                SEVERITY_INFO,
                RULE_PITCH_UNIFORM,
                f"{len(uneven)} pad row(s) do not have equal gaps",
                object_name,
                [{"rows": uneven}],
            )
        )
    return findings


def failure_finding(message: str, object_name: str) -> dict[str, Any]:
    """The finding for a check that did not complete. It blocks like a KLC error."""
    return _finding(
        SEVERITY_ERROR,
        RULE_GEOMETRY,
        f"Footprint geometry check did not complete: {message}",
        object_name,
        [],
    )


PROBE_SCRIPT = Path(__file__).with_name("footprint_geometry_probe.py")


def _python_executable() -> str | None:
    """The Python that imports ``pcbnew``: KiCad's, not the backend venv's.

    The backend venv is a pinned Python that KiCad's ``pcbnew`` module was not
    built for. ``PRISM_KICAD_PYTHON`` selects another interpreter.
    """
    return kicad_tools.locate_kicad_python()


def _probe_command(library: Path, name: str) -> list[str]:
    python = _python_executable()
    if not python:
        raise RuntimeError("no KiCad Python with pcbnew (set PRISM_KICAD_PYTHON)")
    # The probe runs as a script: it needs only the standard library and pcbnew,
    # not the backend packages. -I: KiCad's Python must not load the backend's
    # PYTHONPATH or site packages, which are built for another Python.
    return [python, "-I", str(PROBE_SCRIPT), str(library), name]


def _finite(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def _size_ok(size: Any) -> bool:
    return isinstance(size, dict) and _finite(size.get("width")) and _finite(size.get("height"))


def _check_measurement(measurement: Any) -> dict[str, Any]:
    """Refuse a probe output that does not have the fields the rules and the UI read.

    A malformed output must not pass as evidence: each field that a rule
    compares is required, and each number must be finite.
    """
    if not isinstance(measurement, dict):
        raise RuntimeError("probe output is not an object")
    courtyard = measurement.get("courtyard")
    pads = measurement.get("pads")
    if not isinstance(courtyard, dict) or not isinstance(pads, list):
        raise RuntimeError("probe output has no courtyard or pads")
    if not _size_ok(measurement.get("bounds")):
        raise RuntimeError("probe output has no finite bounds")
    body_bounds = measurement.get("body_bounds")
    if body_bounds is not None and not _size_ok(body_bounds):
        raise RuntimeError("probe output has malformed body bounds")
    for key in ("front", "back"):
        if courtyard.get(key) not in {"closed", "open", "missing"}:
            raise RuntimeError(f"probe output has no {key} courtyard state")
    if not isinstance(courtyard.get("body_measured"), bool) or not isinstance(courtyard.get("body_inside"), bool):
        raise RuntimeError("probe output has no body state")
    body_distance = courtyard.get("body_distance")
    if courtyard["body_measured"] and courtyard["body_inside"] and not _finite(body_distance):
        raise RuntimeError("probe output has a measured body without a finite distance")
    for pad in pads:
        if not isinstance(pad, dict) or not all(
            _finite(pad.get(key)) for key in ("x", "y", "size_x", "size_y", "rotation")
        ):
            raise RuntimeError("probe output has a pad without a finite position, size, or rotation")
        if not isinstance(pad.get("number"), str) or not isinstance(pad.get("sides"), list):
            raise RuntimeError("probe output has a pad without a number or sides")
        if not isinstance(pad.get("inside"), bool) or not isinstance(pad.get("measured"), bool):
            raise RuntimeError("probe output has a pad without an inside or measured state")
        distance = pad.get("courtyard_distance")
        # An outside pad has no distance; a measured pad inside must have one.
        if pad["measured"] and pad["inside"] and not _finite(distance):
            raise RuntimeError(f"probe output has a measured pad {pad['number']} without a finite distance")
        if distance is not None and not _finite(distance):
            raise RuntimeError(f"probe output has a non-finite distance at pad {pad['number']}")
    return measurement


def _reject_constant(value: str) -> Any:
    raise RuntimeError(f"probe output has the non-finite number {value}")


def measure_footprint(path: Path) -> dict[str, Any]:
    """Measure the footprint in ``path`` with KiCad. Raises ``RuntimeError`` on failure."""
    payload = path.read_bytes()
    # The name in the file, not the stored file name, selects the limit class,
    # as in KLC.
    name = kicad_library_reader.footprint_name(payload.decode("utf-8", errors="replace")) or path.stem
    with tempfile.TemporaryDirectory(prefix="prism-fp-geometry-") as tmp:
        library = Path(tmp) / "probe.pretty"
        library.mkdir()
        (library / "probe.kicad_mod").write_bytes(payload)
        command = _probe_command(library, "probe")
        try:
            completed = subprocess.run(
                command,
                capture_output=True,
                text=True,
                timeout=GEOMETRY_TIMEOUT_SECONDS,
                check=False,
                env=kicad_tools.isolated_env(Path(tmp)),
            )
        except subprocess.TimeoutExpired as exc:
            raise RuntimeError(f"timed out after {GEOMETRY_TIMEOUT_SECONDS}s") from exc
        except OSError as exc:
            raise RuntimeError(str(exc)) from exc
    if completed.returncode != 0:
        lines = (completed.stderr or "").strip().splitlines()
        raise RuntimeError(lines[-1] if lines else f"exit code {completed.returncode}")
    try:
        measurement = _check_measurement(json.loads(completed.stdout, parse_constant=_reject_constant))
    except json.JSONDecodeError as exc:
        raise RuntimeError(f"unreadable probe output: {exc}") from exc
    measurement["name"] = name
    return measurement


def check_footprint(path: Path, *, object_name: str) -> list[dict[str, Any]]:
    """Measure one footprint and return its findings. Never raises."""
    try:
        measurement = measure_footprint(path)
        return geometry_findings(measurement, object_name=object_name)
    except (RuntimeError, OSError, KeyError, TypeError, ValueError) as exc:
        logger.warning("Footprint geometry check failed for %s: %s", object_name, exc)
        return [failure_finding(str(exc) or type(exc).__name__, object_name)]
