"""The simulation catalog and the first draft of a setup for each kind."""

from __future__ import annotations

import copy
import re
from typing import TYPE_CHECKING, Any

from app.sim_studio.board_facts import BoardFacts, split_ref
from app.sim_studio.models import CatalogEntry

if TYPE_CHECKING:
    from app.sim_studio.power_tree import Draft

CATALOG: tuple[CatalogEntry, ...] = (
    CatalogEntry(
        kind="dc-drop",
        display_name="Power integrity",
        summary="One power tree per board: DC drop, the impedance each load sees against its target, decoupling, droop, temperature and converter loops.",
        status="available",
    ),
    CatalogEntry(
        kind="decoupling",
        display_name="Decoupling",
        summary="Which capacitors a rail needs, and where, to meet its target impedance.",
        status="planned",
    ),
    CatalogEntry(
        kind="thermal",
        display_name="Thermal with DC",
        summary="Board and component temperatures with copper heating from the DC solution.",
        status="planned",
    ),
)

AVAILABLE_KINDS = frozenset(entry.kind for entry in CATALOG if entry.status == "available")

# "+3V3", "3V3", "1V8_CORE", "VBUS_5V", "+12V", "P5V0", "3.3V". The integer
# part must start the name or follow a non-digit, and the volts marker must
# end the name or be followed by a separator.
_VOLTS = re.compile(r"(?:^|[^0-9.])(\d{1,2})(?:V(\d{1,3})|\.(\d{1,3})V|V)(?=$|[_\-/.])", re.IGNORECASE)
# "V3P3", "3P3V", "VDD_1P8": P as the decimal point, with an optional V on either side.
_VOLTS_P = re.compile(r"(?:^|[^0-9A-Z])V?(\d{1,2})P(\d{1,3})V?(?=$|[_\-/.])", re.IGNORECASE)
_GROUND = re.compile(r"^(?:A|D|P|S)?GND|^VSS|^0V$", re.IGNORECASE)
# Regulator control and switching nodes name the rail they serve but carry no
# load current: switch nodes, power-good, enables, feedback, sense, bootstrap.
_CONTROL = re.compile(r"^(?:LX|SW|PG|PGOOD|EN|FB|SENSE|SNS|BST|BOOT|SS|COMP|ILIM|VSEL)(?:[_\-]|$)", re.IGNORECASE)
# Signals that carry a rail's name: "P3V3_EN", "/power/P1V8_PG", "LED_DIN_5V", "12V_~{FLT}", "/DCDC/5V_BOOT".
_SIGNAL = re.compile(
    r"(?:^|[_\-])(?:EN|ENABLE|PEN|PG|PGOOD|PWRGD|POK|FB|SENSE|SNS|DIN|DOUT|DATA|SDA|SCL|RST|RESET|REBOOT|ALERT|IRQ|(?<!V_)(?<!V\d_)INT|CTRL"
    r"|FLT_?N?|FAULT|IMON|ILIM|ISET|OVP|UVLO|SHDN|BOOT|BST|PHASE|SW\d?$|MODE\d*|VDRV|PWM|TACH|PPS|GPIO\d*)(?:[_\-]|$)",
    re.IGNORECASE,
)
#: KiCad's markup in a name: "~{FLT}" is FLT with a bar, "V_{OUT}" is VOUT with OUT below the line.
_BAR = re.compile(r"~\{([^{}]*)\}")
_BELOW = re.compile(r"_\{([^{}]*)\}")


def rail_voltage(net: str) -> float | None:
    """Supply voltage a net's name states, if it states exactly one."""

    leaf = _BAR.sub(r"\1", net.rsplit("/", 1)[-1]).replace("#", "")
    # "Net-(J7-VDD_3V3-PadA09)" is named for a pin, not by a person for what it carries.
    if leaf.startswith("Net-("):
        return None
    if _GROUND.search(leaf) or _CONTROL.search(leaf) or _SIGNAL.search(leaf):
        return None
    # The P form wins: in "3P3V" the plain form also reads a stray "3V".
    found = {float(f"{whole}.{fraction}") for whole, fraction in _VOLTS_P.findall(leaf)} or {
        float(f"{whole}.{fraction or decimal or 0}")
        for whole, fraction, decimal in _VOLTS.findall(leaf)
    }
    if len(found) != 1:
        return None
    volts = found.pop()
    return volts if 0 < volts <= 60 else None


def _slug(text: str, taken: set[str]) -> str:
    base = re.sub(r"[^a-z0-9._-]+", "-", text.lower()).strip("-._") or "rail"
    base = base[:72]
    slug, counter = base, 2
    while slug in taken:
        slug = f"{base}-{counter}"
        counter += 1
    taken.add(slug)
    return slug


def inferred_rails(facts: BoardFacts) -> list[dict[str, Any]]:
    """A rail for every net whose name states a voltage, that reaches two or more pads and is not a logic line."""

    # Imported here: power_tree builds on this module's name rules.
    from app.sim_studio.power_tree import _Board, _named_rails

    named = _named_rails(_Board(facts))
    taken: set[str] = set()
    rails = []
    for net in sorted(named):
        volts = named[net]
        rails.append({
            "id": _slug(net, taken),
            "net": facts.net_ref(net),
            "voltage_v": volts,
            "inferred": True,
        })
    return rails


def draft(kind: str, name: str, facts: BoardFacts, seed: str | None = None) -> dict[str, Any]:
    """A first setup for ``kind``: everything Prism can propose, nothing it cannot.

    ``seed`` picks its tree: ``inferred`` takes all the netlist proposes,
    ``blank`` nothing, and without one the rails alone.
    """

    if kind != "dc-drop":
        raise ValueError(f"No setup flow for {kind!r} yet")
    from app.sim_studio.power_tree import infer

    # What the project states about its parts holds whatever tree the user builds.
    inferred = infer(facts)
    document = _document(name, facts, inferred_rails(facts) if seed is None else [], inferred)
    if seed is None:
        return document
    document["analyses"][0]["settings"] = {"mesh": {"adaptive": True}}
    if seed == "blank":
        return document
    for collection in ("rails", "terminals", "sources", "loads", "converters", "provenance"):
        document[collection] = copy.deepcopy(getattr(inferred, collection))
    document["analyses"][0]["rails"] = list(inferred.analysis_rails)
    return document


def _document(name: str, facts: BoardFacts, rails: list[dict[str, Any]], inferred: Draft) -> dict[str, Any]:
    return {
        "schema": "prism.sim.setup",
        "version": "a0",
        "name": name,
        "bundle": {"board_id": facts.board_id},
        "materials": {"slices": {}},
        "components": {},
        "rails": rails,
        "terminals": [],
        "sources": [],
        "loads": [],
        "converters": [],
        "probes": [],
        "part_facts": inferred.part_facts,
        "provenance": {
            f"rails/{rail['id']}/voltage_v": {"source": "project", "note": f"Net name {split_ref(rail['net'])[1]}"} for rail in rails
        } | {key: value for key, value in inferred.provenance.items() if key.startswith("part_facts/")},
        "analyses": [{"id": "dc", "kind": "dc-drop", "rails": []}],
    }
