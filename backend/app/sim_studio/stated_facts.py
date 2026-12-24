"""Facts a project states about a part in plain text: its value and its symbol's fields.

Only what is written there is read. A field whose meaning is open ("Voltage"
on an IC, "Temp_max", a power rating) is left alone, a range ("2.7V ~ 5.5V") is
not a rating, and nothing is derived from a part number. Every fact names the
text it came from.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any, Mapping, Optional

_SCALE = {"p": 1e-12, "n": 1e-9, "u": 1e-6, "U": 1e-6, "µ": 1e-6, "μ": 1e-6, "m": 1e-3, "k": 1e3, "": 1.0}
# "4u7F": the prefix as the decimal point.
_CAP_INNER = re.compile(r"^(\d+)([pnuUµμ])(\d+)F?(?![A-Za-z])")
# Case matters: "M" is mega (a resistor); "m" is milli only as "mF".
_CAP_PLAIN = re.compile(r"^(\d+(?:\.\d+)?)(?:([pnuUµμ])F?|(m)F)(?![A-Za-z])")
# "2R2" and "R47" are how inductors print microhenries, but a resistor's value too, so they need the unit.
_IND_INNER = re.compile(r"^(\d+)([nuUµμ])(\d+)H?(?![A-Za-z])")
_IND_PLAIN = re.compile(r"^(\d+(?:\.\d+)?)(?:([nuUµμ])H?|(m)H)(?![A-Za-z])")
# The letter may stand for the decimal point: "0R01", "R010". "m" is milli; "M" would be mega.
_OHMS = re.compile(r"^(?:R_)?(\d*)(?:[.,RrEe](\d*))?\s*(m)?(?:[RrEeΩ]|\s*[Oo]hms?)?(?=$|[_\s@])")
_VOLTS_IN_VALUE = re.compile(r"(?:^|[\s_/,;-])(\d+)(?:\.(\d+)V|V(\d+)|V)(?:DC)?(?=$|[\s_/,;-])", re.IGNORECASE)
_UNIT = re.compile(r"\(([^)]*)\)")

_MAX_VOLTAGE = frozenset({"voltagerating", "ratedvoltage", "voltagerated", "maxvoltage", "voltagemax", "voltageratingdc"})
_MAX_CURRENT = frozenset({"currentrating", "ratedcurrent", "currentrated", "maxcurrent", "currentmax"})
_RIPPLE = frozenset({"ripplecurrent", "ripplecurrentrating", "ratedripplecurrent"})
_THETA_JC = frozenset({"rqjc", "rthjc", "rthetajc", "thetajc", "rθjc", "θjc"})
_THETA_JB = frozenset({"rqjb", "rthjb", "rthetajb", "thetajb", "rθjb", "θjb"})
_MAX_JUNCTION = frozenset({"tjmax", "maxjunctiontemperature", "junctiontemperaturemax", "maxtj"})
_DISSIPATION = frozenset({"dissipation", "powerdissipation"})


@dataclass(frozen=True)
class Stated:
    """One fact: the ``PartFacts`` member, its value, and where it was read."""

    name: str
    value: Any
    source: str
    note: str


def _scaled(number: str, prefix: str) -> float:
    """``number`` with its SI prefix applied, without the product's rounding noise."""

    return float(f"{float(number) * _SCALE[prefix]:.12g}")


def capacitance_f(value: str) -> Optional[float]:
    """Capacitance a value field states ("100nF", "4u7", "10uF_50V_1210"), else ``None``."""

    return _reactance(value, _CAP_INNER, _CAP_PLAIN)


#: How well solder mask of any colour radiates heat.
SOLDER_MASK_EMISSIVITY = 0.9

#: Series inductance of a multilayer ceramic capacitor by its inch case code, H: it follows the length and width, hardly the value.
_CASE_ESL = {"0201": 0.25e-9, "0402": 0.3e-9, "0603": 0.45e-9, "0805": 0.55e-9, "1206": 0.9e-9, "1210": 0.9e-9}
_CERAMIC_CASE = re.compile(r"(?:^|:)C_?(\d{4})(?!\d)")


def typical_ceramic(farads: Optional[float], footprint: str) -> Optional[dict[str, float]]:
    """What a ceramic capacitor of this value and case usually has; None for one that may not be ceramic.

    The series resistance at resonance falls with the capacitance (more
    electrodes in parallel): about 25 mOhm at 100 nF and 3.5 mOhm at 10 uF.
    """

    case = _CERAMIC_CASE.search(footprint)
    if case is None or case[1] not in _CASE_ESL or not farads or farads > 100e-6:
        return None
    return {"esr_ohm": float(f"{min(0.3, max(0.002, 0.009 * (1e-6 / farads) ** 0.42)):.2g}"), "esl_h": _CASE_ESL[case[1]]}


def inductance_h(value: str) -> Optional[float]:
    """Inductance an inductor's value field states ("2.2uH", "4u7", "470nH_5A"), else ``None``."""

    return _reactance(value, _IND_INNER, _IND_PLAIN)


def _reactance(value: str, inner_form: re.Pattern[str], plain_form: re.Pattern[str]) -> Optional[float]:
    text = re.sub(r"\s+", "", value)
    if inner := inner_form.match(text):
        return _scaled(f"{inner[1]}.{inner[3]}", inner[2])
    if plain := plain_form.match(text):
        return _scaled(plain[1], plain[2] or plain[3])
    return None


def resistance_ohm(value: str) -> Optional[float]:
    """Resistance a resistor's value field states in ohms or milliohms ("0R001", "R_0R010_0805", "10m_1W", "0.01"), else ``None``."""

    match = _OHMS.match(value.strip())
    if not match or not (match[1] or match[2]):
        return None
    return _scaled(f"{match[1] or 0}.{match[2] or 0}", match[3] or "")


def _volts_in(value: str) -> Optional[float]:
    found = {float(f"{whole}.{point or inner or 0}") for whole, point, inner in _VOLTS_IN_VALUE.findall(value)}
    return found.pop() if len(found) == 1 else None


def _named(fields: Mapping[str, str], names: frozenset[str]) -> Optional[tuple[str, str, str]]:
    """(field name, its unit in brackets, value) of the first field called one of ``names``."""

    for name, value in fields.items():
        unit = _UNIT.search(name)
        if re.sub(r"[^a-z0-9θ]", "", _UNIT.sub("", name).lower()) in names and value.strip():
            return name, (unit[1].strip() if unit else ""), value.strip()
    return None


def _quantity(text: str, unit: str) -> Optional[float]:
    """The one number ``text`` is, in ``unit`` ("1.5 A", "500mA", "50V DC", "3"); ``None`` for anything else."""

    match = re.fullmatch(rf"(\d+(?:\.\d+)?)\s*([munµμk]?)(?:{unit})?(?:\s*DC)?", text.strip(), re.IGNORECASE)
    if not match or match[2] == "M":  # mega in a rating is a typing slip or another unit
        return None
    value = _scaled(match[1], "k" if match[2] == "K" else match[2])
    return value if value > 0 else None


def _rating(name: str, fields: Mapping[str, str], names: frozenset[str], unit: str) -> list[Stated]:
    found = _named(fields, names)
    value = _quantity(found[2], unit) if found else None
    return [Stated(name, value, "project", f"Field {found[0]!r}: {found[2]}")] if found and value else []


def capacitor(value: str, fields: Mapping[str, str]) -> list[Stated]:
    """A capacitor's rated voltage (its field, else its value text) and ripple current."""

    rated = _rating("max_voltage_v", fields, _MAX_VOLTAGE, "V")
    if not rated and capacitance_f(value) is not None and (volts := _volts_in(value)):
        rated = [Stated("max_voltage_v", volts, "project", f"Value: {value}")]
    return rated + _rating("max_ripple_current_a", fields, _RIPPLE, "A(?:rms)?")


def carrier(fields: Mapping[str, str]) -> list[Stated]:
    """Current rating of a part the rail's current flows through: an inductor, a ferrite, a connector."""

    return _rating("max_current_a", fields, _MAX_CURRENT, "A")


def heat(fields: Mapping[str, str]) -> list[Stated]:
    """Heat, junction limit and thermal model a part's fields give.

    A "Power Dissipation (W)" field can be the heat on this board or the
    part's rating, so its value is ``assumed`` until someone confirms it.
    """

    out: list[Stated] = []
    found = _named(fields, _DISSIPATION)
    if found and found[1].upper() == "W" and (watts := _quantity(found[2], "W")):
        out.append(Stated("dissipation_w", watts, "assumed", f"Field {found[0]!r}, read as heat on this board"))
    out += _rating("max_junction_c", fields, _MAX_JUNCTION, "°?C")
    jc, jb = _named(fields, _THETA_JC), _named(fields, _THETA_JB)
    if jc and jb:
        theta = [_quantity(item[2], "(?:°?C|K)/W") for item in (jc, jb)]
        if all(theta):
            out.append(Stated("thermal", {"kind": "two-resistor", "theta_jc_k_per_w": theta[0], "theta_jb_k_per_w": theta[1]},
                              "project", f"Fields {jc[0]!r} and {jb[0]!r}"))
    return out
