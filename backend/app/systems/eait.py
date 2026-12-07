"""EAIT bench & flight test package: Continuity ring-out, Isolation matrix, Power/ΔV budget, Safe-to-Mate.

Derived deterministically from any SystemView (working revision or frozen release) so EAIT teams
get shop-floor-ready test sheets (JSON, CSV, or Release Studio PDF) tied to the exact release.
"""

from __future__ import annotations

import csv
import io
import re
from typing import Any, Mapping, Sequence

from app.release_studio.documents.layout import Table, TitleBlockField
from app.release_studio.documents.pdf import render_pdf_pages
from app.release_studio.documents.sheets import continuation_sheet
from app.systems import harness_docs

#: Copper wire DC resistance (Ω/m at 20 °C) and free-air ampacity (A) by AWG.
AWG_SPECS: dict[int, tuple[float, float]] = {
    10: (0.00328, 30.0),
    12: (0.00521, 20.0),
    14: (0.00829, 15.0),
    16: (0.01318, 10.0),
    18: (0.02095, 7.0),
    20: (0.03331, 5.0),
    22: (0.05296, 3.0),
    24: (0.08422, 2.1),
    26: (0.13390, 1.3),
    28: (0.21290, 0.8),
    30: (0.33860, 0.5),
    32: (0.53850, 0.32),
}

_DEFAULT_CONTACT_MOHM = 10.0
_VOLTAGE_RE = re.compile(r"(?:^|[^A-Z0-9])([+-]?)(\d{1,3})(?:V(\d{1,2})|\.(\d{1,2})V|V)(?:$|[^A-Z0-9])")


def bundle_derating(wire_count: int) -> float:
    if wire_count <= 3:
        return 1.0
    if wire_count <= 6:
        return 0.8
    if wire_count <= 9:
        return 0.7
    if wire_count <= 24:
        return 0.5
    return 0.45


def parse_voltage_v(name: str | None) -> float | None:
    if not name:
        return None
    short = name.rsplit("/", 1)[-1].upper()
    if any(tok in short for tok in ("GND", "VSS", "PGND", "AGND", "DGND", "CHASSIS", "SHIELD")):
        return None
    m = _VOLTAGE_RE.search(short)
    if not m:
        return None
    whole = m.group(2)
    frac = m.group(3) or m.group(4) or ""
    val = float(f"{whole}.{frac}") if frac else float(whole)
    return val if 0.0 < val <= 400.0 else None


def _end_text(h: Mapping[str, Any], side: Mapping[str, Any]) -> str:
    end_id = str(side.get("end") or "")
    des = harness_docs.ref(h, end_id)
    if side.get("termination"):
        return f"{des}:{side['termination']}"
    cav = side.get("cavity") or ""
    occ = side.get("occ") or ""
    conn = side.get("conn") or ""
    if occ and conn:
        return f"{des} ({occ}/{conn}.{cav})"
    return f"{des}.{cav}" if cav else des


def _wire_resistance_mohm(awg: int | None, length_mm: float | None, contact_mohm: float = _DEFAULT_CONTACT_MOHM) -> float | None:
    if awg is None or awg not in AWG_SPECS or length_mm is None:
        return None
    ohm_per_m, _ = AWG_SPECS[awg]
    return round(ohm_per_m * (length_mm / 1000.0) * 1000.0 + 2.0 * contact_mohm, 2)


def _max_bundle_wires(h: Mapping[str, Any], w: Mapping[str, Any]) -> int:
    route = w.get("route") or []
    by_id = {b.get("id"): len(b.get("wires") or []) for b in h.get("bundles") or []}
    return max((by_id.get(bid, 1) for bid in route), default=1)


def _continuity_rows(harnesses: Sequence[Mapping[str, Any]]) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    for h in harnesses:
        for w in h.get("wires") or []:
            awg = int(w["awg"]) if w.get("awg") is not None else None
            length_mm = float(w["lengthMm"]) if w.get("lengthMm") is not None else None
            expected = _wire_resistance_mohm(awg, length_mm)
            rows.append({
                "harness": h.get("id"),
                "harnessName": h.get("name"),
                "wire": harness_docs.ref(h, w["id"]),
                "signal": w.get("signal") or "",
                "net": w.get("net"),
                "from": _end_text(h, w.get("a") or {}),
                "to": _end_text(h, w.get("b") or {}),
                "awg": awg,
                "colour": harness_docs.colour_name(w.get("colour")),
                "lengthMm": round(length_mm, 1) if length_mm is not None else None,
                "expectedResistanceMohm": expected,
                "maxPassMohm": round(max(expected * 1.5, expected + 50.0), 1) if expected is not None else 500.0,
                "measuredMohm": None,
                "result": "",
            })
    return rows


def _isolation_matrix(harnesses: Sequence[Mapping[str, Any]]) -> list[dict[str, Any]]:
    """Distinct continuity groups per harness that must isolate (> 10 MΩ) from each other & shield."""
    matrix: list[dict[str, Any]] = []
    for h in harnesses:
        groups: dict[str, dict[str, Any]] = {}
        has_shield = any(
            (w.get("a") or {}).get("termination") == "backshell"
            or (w.get("b") or {}).get("termination") == "backshell"
            or (w.get("cable") or {}).get("core") == "S"
            for w in h.get("wires") or []
        )
        for w in h.get("wires") or []:
            key = str(w.get("net") or f"sig:{w.get('signal') or w['id']}")
            grp = groups.setdefault(key, {
                "group": w.get("signal") or key,
                "net": w.get("net"),
                "pins": [],
                "voltageV": parse_voltage_v(w.get("signal")),
            })
            for side in (w.get("a") or {}, w.get("b") or {}):
                label = _end_text(h, side)
                if label not in grp["pins"]:
                    grp["pins"].append(label)
        ordered = sorted(groups.values(), key=lambda g: (-(g["voltageV"] or 0.0), g["group"]))
        for idx, grp in enumerate(ordered):
            v = grp["voltageV"] or 0.0
            test_v = 500 if v >= 24.0 else 250 if v >= 12.0 else 100
            matrix.append({
                "harness": h.get("id"),
                "harnessName": h.get("name"),
                "groupIndex": idx + 1,
                "group": grp["group"],
                "probePin": grp["pins"][0] if grp["pins"] else "",
                "memberCount": len(grp["pins"]),
                "testAgainst": "all other groups" + (" + shield/chassis" if has_shield else ""),
                "testVoltageVdc": test_v,
                "minResistanceMohm": 10.0,
                "measuredMohm": None,
                "result": "",
            })
    return matrix


def _power_budget(harnesses: Sequence[Mapping[str, Any]]) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    for h in harnesses:
        for w in h.get("wires") or []:
            sig = str(w.get("signal") or "")
            voltage = parse_voltage_v(sig)
            current = float(w["currentA"]) if w.get("currentA") is not None else None
            if voltage is None and current is None:
                continue
            awg = int(w["awg"]) if w.get("awg") is not None else None
            length_mm = float(w["lengthMm"]) if w.get("lengthMm") is not None else None
            derate = bundle_derating(_max_bundle_wires(h, w))
            spec = AWG_SPECS.get(awg) if awg is not None else None
            ampacity = round(spec[1] * derate, 2) if spec else None
            one_way_mohm = _wire_resistance_mohm(awg, length_mm)
            rt_mohm = round(one_way_mohm * 2.0, 2) if one_way_mohm is not None else None
            drop_v = round(current * (rt_mohm / 1000.0), 3) if current is not None and rt_mohm is not None else None
            drop_pct = round((drop_v / voltage) * 100.0, 2) if drop_v is not None and voltage else None
            loss_w = round((current ** 2) * (rt_mohm / 1000.0), 3) if current is not None and rt_mohm is not None else None
            rows.append({
                "harness": h.get("id"),
                "harnessName": h.get("name"),
                "wire": harness_docs.ref(h, w["id"]),
                "signal": sig,
                "nominalV": voltage,
                "awg": awg,
                "lengthMm": round(length_mm, 1) if length_mm is not None else None,
                "deratedAmpacityA": ampacity,
                "currentA": current,
                "roundTripMohm": rt_mohm,
                "voltageDropV": drop_v,
                "voltageDropPct": drop_pct,
                "powerLossW": loss_w,
            })
    return rows


def _safe_to_mate(view: Mapping[str, Any], harnesses: Sequence[Mapping[str, Any]]) -> list[dict[str, Any]]:
    blockers = [
        {"code": f.get("code"), "message": f.get("message")}
        for f in view.get("findings") or []
        if f.get("severity") == "error" and not f.get("accepted")
    ]
    checks: list[dict[str, Any]] = []
    for h in harnesses:
        wires_by_id = {w["id"]: w for w in h.get("wires") or []}
        for end in h.get("ends") or []:
            power_pins: list[str] = []
            gnd_pins: list[str] = []
            open_cavities: list[str] = []
            for cav in end.get("cavities") or []:
                num = str(cav.get("number") or "")
                w = wires_by_id.get(cav.get("wire") or "")
                sig = str((w or {}).get("signal") or cav.get("name") or "")
                if w is None:
                    open_cavities.append(num)
                    continue
                v = parse_voltage_v(sig)
                if v is not None:
                    power_pins.append(f"pin {num} ({sig}, {v:g}V)")
                elif any(k in sig.upper() for k in ("GND", "VSS", "RTN")):
                    gnd_pins.append(f"pin {num} ({sig})")
            checks.append({
                "harness": h.get("id"),
                "harnessName": h.get("name"),
                "end": harness_docs.ref(h, end["id"]),
                "target": f"{end.get('occurrence') or end.get('occ')}/{end.get('conn')}",
                "housing": end.get("housing"),
                "powerPins": power_pins,
                "returnPins": gnd_pins,
                "openCavities": open_cavities,
                "openErrorBlockers": len(blockers),
                "safeToMate": len(blockers) == 0,
            })
    return checks


def build_eait_package(
    system_id: str,
    system_name: str,
    ref_label: str,
    view: Mapping[str, Any],
    *,
    harness_id: str | None = None,
) -> dict[str, Any]:
    """Build the complete EAIT ring-out, isolation, power budget, and safe-to-mate package."""
    harnesses = list(view.get("harnesses") or [])
    if harness_id is not None:
        harnesses = [harness_docs.harness(view, harness_id)]
    continuity = _continuity_rows(harnesses)
    isolation = _isolation_matrix(harnesses)
    power_budget = _power_budget(harnesses)
    safe_to_mate = _safe_to_mate(view, harnesses)
    open_errors = sum(
        1 for f in view.get("findings") or [] if f.get("severity") == "error" and not f.get("accepted")
    )
    return {
        "schema": "prism.system.eait_package.v1",
        "systemId": system_id,
        "systemName": system_name,
        "ref": ref_label,
        "summary": {
            "harnesses": len(harnesses),
            "continuityChecks": len(continuity),
            "isolationGroups": len(isolation),
            "powerLines": len(power_budget),
            "connectors": len(safe_to_mate),
            "openErrorBlockers": open_errors,
            "readyForMate": open_errors == 0,
        },
        "continuity": continuity,
        "isolation": isolation,
        "powerBudget": power_budget,
        "safeToMate": safe_to_mate,
    }


def eait_csv(package: Mapping[str, Any]) -> str:
    """Multi-section shop-floor CSV for ring-out, isolation, power budget, and safe-to-mate."""
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["SECTION", "HARNESS", "ITEM", "SIGNAL", "FROM", "TO", "SPEC", "EXPECTED", "LIMIT", "MEASURED", "PASS_FAIL"])
    for r in package.get("continuity") or []:
        spec = f"{r['awg']} AWG {r['colour']} {r['lengthMm'] or '?'} mm".strip()
        w.writerow(["CONTINUITY", r["harnessName"], r["wire"], r["signal"], r["from"], r["to"], spec,
                    f"{r['expectedResistanceMohm']} mOhm" if r["expectedResistanceMohm"] is not None else "",
                    f"<= {r['maxPassMohm']} mOhm", "", ""])
    for r in package.get("isolation") or []:
        w.writerow(["ISOLATION", r["harnessName"], f"G{r['groupIndex']}", r["group"], r["probePin"], r["testAgainst"],
                    f"{r['testVoltageVdc']} VDC", f">= {r['minResistanceMohm']} MOhm", f">= {r['minResistanceMohm']} MOhm", "", ""])
    for r in package.get("powerBudget") or []:
        spec = f"{r['nominalV'] or '?'}V / {r['currentA'] or '?'}A / {r['awg'] or '?'} AWG"
        w.writerow(["POWER_BUDGET", r["harnessName"], r["wire"], r["signal"], "", "", spec,
                    f"dV={r['voltageDropV']}V ({r['voltageDropPct']}%)" if r["voltageDropV"] is not None else "",
                    f"Imax={r['deratedAmpacityA']}A" if r["deratedAmpacityA"] is not None else "", "", ""])
    for r in package.get("safeToMate") or []:
        w.writerow(["SAFE_TO_MATE", r["harnessName"], r["end"], r["target"], r.get("housing") or "",
                    "; ".join(r["powerPins"]) or "No power pins", "; ".join(r["returnPins"]) or "No GND pins",
                    "SAFE" if r["safeToMate"] else f"BLOCKED ({r['openErrorBlockers']} errors)", "", "", ""])
    return buf.getvalue()


def eait_pdf(context: Mapping[str, Any], package: Mapping[str, Any]) -> bytes:
    """Render the EAIT ring-out, isolation, power budget, and safe-to-mate package as a PDF."""
    is_draft = not str(context.get("revision") or "").startswith("Release ")
    title = "EAIT TEST PACKAGE — UNRELEASED DRAFT" if is_draft else "EAIT TEST PACKAGE"
    fields = [
        TitleBlockField("SYSTEM", str(package.get("systemName") or "")),
        TitleBlockField("REF", str(package.get("ref") or "")),
        TitleBlockField("STATUS", "UNRELEASED DRAFT" if is_draft else "RELEASED"),
    ]
    tables: list[Table] = [
        Table(
            columns=("HARNESS", "WIRE", "FROM", "TO", "SIGNAL", "EXPECTED", "LIMIT", "MEAS", "P/F"),
            widths=(22.0, 12.0, 34.0, 34.0, 26.0, 16.0, 16.0, 14.0, 10.0),
            title="CONTINUITY RING-OUT CHECKLIST",
            rows=tuple(
                (str(r["harnessName"]), str(r["wire"]), str(r["from"]), str(r["to"]), str(r["signal"]),
                 f"{r['expectedResistanceMohm']} mOhm" if r["expectedResistanceMohm"] is not None else "-",
                 f"<={r['maxPassMohm']} mOhm", "", "")
                for r in package.get("continuity") or []
            ) or (("-", "", "", "", "No harness wires", "", "", "", ""),),
        ),
        Table(
            columns=("HARNESS", "GRP", "NET / SIGNAL", "PROBE PIN", "TEST AGAINST", "VDC", "MIN", "P/F"),
            widths=(24.0, 10.0, 32.0, 36.0, 42.0, 14.0, 16.0, 10.0),
            title="ISOLATION (HI-POT / MEGGER) MATRIX",
            rows=tuple(
                (str(r["harnessName"]), f"G{r['groupIndex']}", str(r["group"]), str(r["probePin"]),
                 str(r["testAgainst"]), f"{r['testVoltageVdc']}V", f">={r['minResistanceMohm']} MOhm", "")
                for r in package.get("isolation") or []
            ) or (("-", "", "No isolation groups", "", "", "", "", ""),),
        ),
        Table(
            columns=("HARNESS", "WIRE", "RAIL", "AWG", "LEN", "I_MAX", "I_LOAD", "dV", "LOSS"),
            widths=(24.0, 14.0, 32.0, 12.0, 18.0, 20.0, 20.0, 24.0, 20.0),
            title="POWER, AMPACITY & VOLTAGE-DROP BUDGET",
            rows=tuple(
                (str(r["harnessName"]), str(r["wire"]), str(r["signal"]),
                 str(r["awg"] or "-"), f"{r['lengthMm']} mm" if r["lengthMm"] is not None else "-",
                 f"{r['deratedAmpacityA']} A" if r["deratedAmpacityA"] is not None else "-",
                 f"{r['currentA']} A" if r["currentA"] is not None else "-",
                 f"{r['voltageDropV']} V ({r['voltageDropPct']}%)" if r["voltageDropV"] is not None else "-",
                 f"{r['powerLossW']} W" if r["powerLossW"] is not None else "-")
                for r in package.get("powerBudget") or []
            ) or (("-", "", "No power lines", "", "", "", "", "", ""),),
        ),
        Table(
            columns=("HARNESS", "END", "TARGET", "HOUSING", "POWER RAILS", "RETURNS", "SAFE"),
            widths=(22.0, 12.0, 30.0, 24.0, 46.0, 34.0, 16.0),
            title="SAFE-TO-MATE PRE-FLIGHT CHECKLIST",
            rows=tuple(
                (str(r["harnessName"]), str(r["end"]), str(r["target"]), str(r.get("housing") or "-"),
                 ", ".join(r["powerPins"]) or "None", ", ".join(r["returnPins"]) or "None",
                 "YES" if r["safeToMate"] else "BLOCKED")
                for r in package.get("safeToMate") or []
            ) or (("-", "", "No connectors", "", "", "", ""),),
        ),
    ]
    sheets = []
    carried = list(tables)
    while carried and len(sheets) < 40:
        sheet, rest = continuation_sheet(context, carried, key=f"eait-{len(sheets) + 1}", title=title,
                                         size="A3", fields=fields, deal=False)
        if rest == carried:
            break
        sheets.append(sheet)
        carried = list(rest)
    return render_pdf_pages(sheets)


__all__ = ["AWG_SPECS", "build_eait_package", "bundle_derating", "eait_csv", "eait_pdf", "parse_voltage_v"]
