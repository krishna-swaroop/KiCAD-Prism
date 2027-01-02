"""Infer a board's power tree from its netlist: rails, sources, converters, loads.

Everything here is a proposal for the setup canvas. It reads names and the
schematic symbols' pin electrical types, values and fields, never datasheets,
so currents, steps and efficiencies stay unset for the user to fill in
(``readiness`` lists them). ``provenance`` says where each value came from.

- Rails: nets whose name states a voltage (``drafting.rail_voltage``).
- Converters: a part whose output pin (``power_out``, or named SW/LX/PHASE/
  OUT/... on a regulator or on a pin not typed as a logic signal) lands on a
  rail directly (linear) or through a two-pad inductor (switching). Its input
  is the rail on its VIN/IN pins, else its highest other rail.
- Sources: a connector on a rail that no converter feeds, else a converter
  with no input rail (a PoE or isolated module fed off-rail).
- Supplies whose name states no voltage are noted for the user to add.
- Loads: parts with ``power_in`` pins on a rail, and connectors on fed rails.
  A rail filtered through a ferrite or inductor into a sub-net is lumped as
  one load on the parent rail at the filter's pad until series elements are
  modelled.
- Links: a fuse, current shunt, 0 ohm resistor or net tie between two named
  rails passes the current of the far one on, as a linear converter that
  drops nothing. So does a ferrite that feeds a converter.
- Sense points: the rail and ground ends of the divider on a converter's
  feedback pin, else its own feedback or sense pad on the rail.
- Part facts: ratings and heat the symbols state (``stated_facts``), and no
  heat for a connector that feeds something off the board.
"""

from __future__ import annotations

import re
from collections import Counter
from dataclasses import dataclass, field
from typing import Any, Iterable

from app.services.supply.bom_fields import identity_of as part_identity
from app.sim_studio.board_facts import BoardFacts, split_pin_ref, split_ref
from app.sim_studio import stated_facts
from app.sim_studio.drafting import _BAR, _BELOW, _CONTROL, _GROUND, _SIGNAL, _slug, rail_voltage

_PREFIX = re.compile(r"^[A-Za-z]+")
_PASSIVE = frozenset({"R", "C", "L", "FB", "D", "LED", "TP", "H", "MH", "FID", "JP", "F", "Y", "NT", "SW", "RN", "RV"})
_CONNECTOR = frozenset({"J", "P", "CN", "CON", "X"})
_OSCILLATOR = re.compile(r"osc|xtal|crystal|tcxo|vcxo|\bxo\b|\d+(?:\.\d+)?\s*[mk]hz", re.IGNORECASE)
_SERIES = frozenset({"L", "FB"})
_OUTPUT_PIN = re.compile(
    r"^(?:P?SW\d*|SW_\w+|LX\d*|LX_\w+|PH\d*|PHASE\w*|V?OUT[_\d]*|VDD_?OUT|VO|VO_\w+|REG_?OUT|.*_SW|.*_RG|VREG\w*|(?:HV)?LDO\d*)$",
    re.IGNORECASE,
)
# Logic outputs are named OUT too; a name alone makes one a supply output only on a regulator.
_SIGNAL_PIN_TYPES = frozenset({"INPUT", "OUTPUT", "BIDIRECTIONAL", "TRI_STATE", "OPEN_COLLECTOR", "OPEN_EMITTER"})
_INPUT_PIN = re.compile(r"^(?:P?VIN\w*|AVIN|IN[_\d]*|\w*_IN|V(?:CC|DD)_?IN|VSUP\w*|VBAT|VS)$", re.IGNORECASE)
# Where a regulator reads its output, one per channel when it has several: FB, FB1, FB_C, BUCK2_FB, VOSNS, SENSE+, ADJ.
_FEEDBACK_PIN = re.compile(
    r"^(?:(?:(?:BUCK|BOOST|LDO|PRE|REG|CH|DCDC|SW)\d*_)?V?FB(?:_*[A-Z]?\d?)|V?(?:SNS|SENSE)\d*\+?|VOS\d*|V?O(?:UT)?\d*_?(?:S|SNS|SENSE)\d*\+?|V?ADJ\d*)$",
    re.IGNORECASE,
)
# A pin only a switching regulator has.
_SWITCH_PIN = re.compile(r"^(?:P?SW\d*|SW_\w+|LX\d*|LX_\w+|PH\d*|PHASE\w*|C?BOOT\w*|BST\w*|CB\d*)$", re.IGNORECASE)
_LDO_PIN = re.compile(r"LDO|VREG", re.IGNORECASE)
# Low enough to carry a rail ("m" is milli, not mega): "0R", "0", "R_0R_22.4A_0603", "0.01", "R_0R001_0805", "10m_1W_2512", "5mΩ".
_LOW_OHM = re.compile(
    r"^(?:R_)?(?:0+(?:[.,R]0*)?|0[.,R](?:0\d+|10*)|R0\d+|\d{1,2}(?:\.\d+)?\s*(?-i:m))(?:R|E|Ω|\s*ohms?)?(?:$|[_\s@])", re.IGNORECASE)
_FERRITE = re.compile(r"\d\s*(?:R|Ω|ohms?)?\s*@\s*\d+\s*MHz", re.IGNORECASE)
_REGULATOR = re.compile(r"regulator|buck|boost|step[- ]?(?:down|up)|ldo|dc[- ]?dc|converter|pmic|(?:load|power|high[- ]side)[- ]switch|e-?fuse", re.IGNORECASE)
_BATTERY = frozenset({"BT", "BAT"})
_LINEAR = re.compile(r"\bLDO\b|low[- ]drop(?:-?out)?|linear", re.IGNORECASE)
_CLAMP = re.compile(r"zener|tvs|esd|clamp", re.IGNORECASE)


def _auto_named(net: str) -> bool:
    return net.rsplit("/", 1)[-1].startswith("Net-(")


@dataclass
class Draft:
    rails: list[dict[str, Any]] = field(default_factory=list)
    terminals: list[dict[str, Any]] = field(default_factory=list)
    sources: list[dict[str, Any]] = field(default_factory=list)
    loads: list[dict[str, Any]] = field(default_factory=list)
    converters: list[dict[str, Any]] = field(default_factory=list)
    part_facts: dict[str, dict[str, Any]] = field(default_factory=dict)
    provenance: dict[str, dict[str, str]] = field(default_factory=dict)
    analysis_rails: list[str] = field(default_factory=list)
    notes: list[dict[str, Any]] = field(default_factory=list)

    def document(self) -> dict[str, Any]:
        return {
            "rails": self.rails, "terminals": self.terminals, "sources": self.sources,
            "loads": self.loads, "converters": self.converters,
            "part_facts": self.part_facts, "provenance": self.provenance,
            "analysis_rails": self.analysis_rails, "notes": self.notes,
        }


@dataclass(frozen=True)
class _Pin:
    pad: str
    name: str
    type: str
    net: str


def _prefix(ref: str) -> str:
    match = _PREFIX.match(ref)
    return match.group(0).upper() if match else ""


def _is_connector(ref: str, part: dict[str, str]) -> bool:
    library = part.get("library_ref", "")
    prefix = _prefix(ref)
    if prefix == "TP" or "testpoint" in library.lower().replace("_", ""):
        return False
    # An IC whose symbol happens to live in a Connector_* library is still an IC.
    if prefix in {"U", "IC"}:
        return False
    if "connector" in library.lower():
        return True
    # "X" is a connector in some libraries and an oscillator or crystal in others.
    # "J" refdes variants ("JFBP1", "JTAG1") are connectors too; "JP" is a jumper.
    if prefix.startswith("J") and not prefix.startswith("JP"):
        return True
    if prefix == "X" and _OSCILLATOR.search(" ".join((part.get("value", ""), library, part.get("description", "")))):
        return False
    return prefix in _CONNECTOR


def _is_passive(ref: str) -> bool:
    return _prefix(ref) in _PASSIVE


def _regulator(part: dict[str, str]) -> bool:
    return bool(_REGULATOR.search(" ".join((part.get("library_ref", ""), part.get("value", ""), part.get("description", "")))))


class _Board:
    def __init__(self, facts: BoardFacts) -> None:
        self.facts = facts
        self.pins: dict[str, list[_Pin]] = {}
        for key, net in sorted(facts.pad_nets.items()):
            ref, _, pad = key.partition(".")
            name, kind = facts.pins.get(key, ("", ""))
            self.pins.setdefault(ref, []).append(_Pin(pad, _BELOW.sub(r"\1", _BAR.sub(r"\1", name)), kind, net))
        self.grounds = {net for net in facts.nets if _GROUND.search(net.rsplit("/", 1)[-1])}
        #: The board's main return: the ground with the most pads.
        self.main_ground = max(sorted(self.grounds), key=lambda n: len(facts.net_pads.get(n, ())), default=None)

    def on(self, ref: str, net: str) -> list[str]:
        return [self.facts.pin_ref(ref, pin.pad) for pin in self.pins.get(ref, ()) if pin.net == net]

    def ground_pads(self, ref: str) -> list[str]:
        """``ref``'s return pads on one ground: the main one if it has a pin there, else its most used.

        Split grounds (GNDA, GND_CRYSTAL) join the main ground through a net tie, not copper, so a
        terminal spanning two would return current into an island the solve cannot reach.
        """

        pins = [pin for pin in self.pins.get(ref, ()) if pin.net in self.grounds]
        if not pins:
            return []
        counts = Counter(pin.net for pin in pins)
        pick = self.main_ground if self.main_ground in counts else max(sorted(counts), key=counts.__getitem__)
        return [self.facts.pin_ref(ref, pin.pad) for pin in pins if pin.net == pick]

    def components_on(self, net: str) -> list[str]:
        return sorted({key.partition(".")[0] for key in self.facts.net_pads.get(net, ())})

    def filters(self, ref: str) -> bool:
        """An inductor or a ferrite, which some libraries number as a resistor."""

        return _prefix(ref) in _SERIES or (_prefix(ref) == "R" and bool(_FERRITE.search(self.facts.parts.get(ref, {}).get("value", ""))))

    def links(self, ref: str) -> bool:
        """A part that joins two nets for direct current: a fuse, a net tie, a 0 ohm resistor or a current shunt."""

        return _prefix(ref) in ("F", "NT") or (
            _prefix(ref) == "R" and not self.filters(ref) and bool(_LOW_OHM.match(self.facts.parts.get(ref, {}).get("value", ""))))

    def series_across(self, net: str, links: bool = False) -> list[tuple[str, str, str]]:
        """Two-pad inductors and ferrites touching ``net``: (ref, pad on net, other net).

        With ``links``, the parts that only join two nets count too.
        """

        found = []
        for ref in self.components_on(net):
            if ref in self.facts.unpopulated:
                continue
            pins = self.pins.get(ref, [])
            if (self.filters(ref) or (links and self.links(ref))) and len(pins) == 2 and pins[0].net != pins[1].net:
                here, there = (pins[0], pins[1]) if pins[0].net == net else (pins[1], pins[0])
                found.append((ref, here.pad, there.net))
        return found

    def divider(self, net: str, rail: str, through: tuple[str, ...] = ()) -> tuple[list[str], list[str]]:
        """The resistors that end a feedback net's divider: those on ``rail`` and those on ground.

        A side may be several resistors in a row, such as the small one a loop is measured across.
        """

        above: list[str] = []
        below: list[str] = []
        for ref in self.components_on(net):
            others = {pin.net for pin in self.pins.get(ref, ())} - {net}
            if _prefix(ref) not in ("R", "JP", "FB", "NT") or len(others) != 1 or ref in self.facts.unpopulated or ref in through:
                continue
            (other,) = others
            if other == rail:
                above.append(ref)
            elif other in self.grounds:
                below.append(ref)
            elif len(through) < 2 and not self.active_on(other):
                more = self.divider(other, rail, (*through, ref))
                above += more[0]
                below += more[1]
        return above, below

    def active_on(self, net: str) -> list[str]:
        """Parts on ``net`` that are neither passive nor a connector or test point."""

        return [ref for ref in self.components_on(net) if not _is_passive(ref) and not _is_connector(ref, self.facts.parts.get(ref, {}))]

    def reach(self, net: str, ref: str, depth: int = 3) -> list[str]:
        """Nets reached through series part ``ref`` from ``net``, on through unnamed passive-only nets (pi filters)."""

        pins = self.pins.get(ref, [])
        if len(pins) != 2:
            return []
        other = next((p.net for p in pins if p.net != net), "")
        if not other or other in self.grounds:
            return []
        if depth <= 1 or not _auto_named(other) or self.consumers(other):
            return [other]
        onward = [r for r, _, _ in self.series_across(other, links=True) if r != ref]
        return [other, *(n for r in onward for n in self.reach(other, r, depth - 1))]

    def signal_only(self, net: str) -> bool:
        """Every active part's pin on ``net`` is a logic signal (a level-shifted line named for its voltage)."""

        pins = [
            p for ref in self.components_on(net)
            if not _is_passive(ref) and not _is_connector(ref, part := self.facts.parts.get(ref, {})) and not _regulator(part)
            for p in self.pins.get(ref, ()) if p.net == net
        ]
        supply_named = any(_INPUT_PIN.match(p.name) or _OUTPUT_PIN.match(p.name) for p in pins)
        return bool(pins) and not supply_named and all(p.type in _SIGNAL_PIN_TYPES for p in pins)

    def diode_feeds(self, net: str) -> list[str]:
        """Diodes whose cathode is on ``net`` and anode on another live net (diode-OR inputs), not clamps."""

        found = []
        for ref in self.components_on(net):
            part = self.facts.parts.get(ref, {})
            pins = self.pins.get(ref, [])
            if _prefix(ref) != "D" or len(pins) != 2 or _CLAMP.search(part.get("library_ref", "") + " " + part.get("value", "")):
                continue
            here = next((p for p in pins if p.net == net), None)
            there = next((p for p in pins if p.net != net), None)
            if here and there and there.net and there.net not in self.grounds and here.name.upper() in {"K", "CATHODE", "C"}:
                found.append(ref)
        return found

    def consumers(self, net: str) -> list[str]:
        return [
            ref for ref in self.components_on(net)
            if not _is_passive(ref) and any(p.net == net and p.type == "POWER_IN" for p in self.pins.get(ref, ()))
        ]


def infer(facts: BoardFacts) -> Draft:
    board = _Board(facts)
    draft = Draft()
    named = _named_rails(board)

    converters, orphans = _converters(board, named, draft)
    filtered, passed = _behind(board, named, {conv["output_net"] for conv in converters} | set(orphans), {conv["input_net"] for conv in converters})
    converters += passed
    joins = {ref for conv in passed for ref in conv["joins"]}
    fed = {conv["output_net"] for conv in converters}
    # Ids are unique within each collection, and a converter and a load never
    # share one: both draw from a rail, and results name what draws by its id.
    taken_rails: set[str] = set()
    taken_sources: set[str] = set()
    taken_draws: set[str] = set()
    rail_id = {net: _slug(net.rsplit("/", 1)[-1].lstrip("+"), taken_rails) for net in sorted(named)}
    terminal_ids: set[str] = set()

    def terminal(name: str, positive: list[str], reference: list[str]) -> str:
        tid = _slug(name, terminal_ids)
        draft.terminals.append({"id": tid, "positive": positive, "reference": reference})
        return tid

    for net in sorted(named, key=lambda n: (-named[n], n)):
        if net in filtered:
            continue
        draft.rails.append({"id": rail_id[net], "net": facts.net_ref(net), "voltage_v": named[net], "inferred": True})

    sourced: set[str] = set()
    made: set[str] = set()  # by a module fed from off the tree
    for net in sorted(named, key=lambda n: (-named[n], n)):
        if net in fed or net in filtered:
            continue
        connectors = [ref for ref in board.components_on(net) if _is_connector(ref, facts.parts.get(ref, {}))]
        if net in orphans and (not connectors or _regulator(facts.parts.get(orphans[net][0], {}))):
            # A module fed off-rail (PoE, isolated): its output is where the rail starts.
            ref, (pad_ref, pads) = orphans[net]
            tid = terminal(f"{ref}-{rail_id[net]}-out", [facts.pin_ref(pad_ref, pad) for pad in pads], board.ground_pads(ref))
            draft.sources.append({"id": _slug(f"{ref}-{rail_id[net]}", taken_sources), "rail": rail_id[net], "terminal": tid,
                                  "component": f"{facts.board_id}:{ref}"})
            draft.notes.append(_note("converter-as-source", f"{ref} feeds {net} from no rail on the board; it is the rail's source.",
                                     [facts.net_ref(net), f"{facts.board_id}:{ref}"]))
            sourced.add(net)
            made.add(net)
            continue
        diodes = [] if connectors else board.diode_feeds(net)
        if diodes:
            # Diode-OR: current enters the rail at the cathodes.
            pads = [pad for ref in diodes for pad in board.on(ref, net)]
            tid = terminal(f"{diodes[0]}-{rail_id[net]}-in", pads, [])
            draft.sources.append({"id": _slug(f"{diodes[0]}-{rail_id[net]}", taken_sources), "rail": rail_id[net],
                                  "terminal": tid, "component": f"{facts.board_id}:{diodes[0]}"})
            draft.notes.append(_note("diode-or-source", f"{net} is fed through {', '.join(diodes)}; the source is at their cathodes.",
                                     [facts.net_ref(net), *(f"{facts.board_id}:{ref}" for ref in diodes)]))
            sourced.add(net)
            continue
        if not connectors:
            if board.consumers(net):
                draft.notes.append(_note("rail-without-source", f"{net} has loads but no converter or connector feeds it.", [facts.net_ref(net)]))
            continue
        ref = connectors[0]
        tid = terminal(f"{ref}-{rail_id[net]}-in", board.on(ref, net), board.ground_pads(ref))
        draft.sources.append({"id": _slug(f"{ref}-{rail_id[net]}", taken_sources), "rail": rail_id[net], "terminal": tid,
                              "component": f"{facts.board_id}:{ref}"})
        sourced.add(net)

    by_component: dict[str, list[dict[str, Any]]] = {}
    feeding: dict[str, set[str]] = {}
    for conv in converters:
        feeding.setdefault(conv["output_net"], set()).add(conv["output_pads"][0])
        ref, out_net, in_net = conv["ref"], conv["output_net"], conv["input_net"]
        out_rail, in_rail = rail_id[out_net], rail_id[in_net]
        cid = _slug(f"{ref}-{out_rail}", taken_draws)
        out_ref, out_pads = conv["output_pads"]
        across = conv.get("joins", ())
        out_tid = terminal(f"{cid}-out", [pad for part in across for pad in board.on(part, out_net)]
                           or [facts.pin_ref(out_ref, pad) for pad in out_pads], board.ground_pads(ref))
        source_id = _slug(f"{cid}-out", taken_sources)
        draft.sources.append({"id": source_id, "rail": out_rail, "terminal": out_tid, "component": f"{facts.board_id}:{ref}"})
        in_tid = terminal(f"{cid}-in", [pad for part in across or (ref,) for pad in board.on(part, in_net)], board.ground_pads(ref))
        entry = {"id": cid, "component": f"{facts.board_id}:{ref}", "input_rail": in_rail,
                 "input_terminal": in_tid, "output_source": source_id, "kind": conv["kind"]}
        if conv["kind"] == "linear":
            entry["quiescent_current_a"] = 0.0
        draft.converters.append(entry)
        by_component.setdefault(ref, []).append(conv)
        sourced.add(out_net)

    for net in sorted(named, key=lambda n: (-named[n], n)):
        if net not in sourced:
            continue
        for ref in board.components_on(net):
            if ref in joins or ref in facts.unpopulated:
                continue
            part = facts.parts.get(ref, {})
            mine = by_component.get(ref, [])
            if mine and _regulator(part):
                continue
            pins = [p for p in board.pins.get(ref, ()) if p.net == net]
            if any(c["output_net"] == net for c in mine):
                # A chip's own regulator feeding its other supply pins.
                pins = [p for p in pins if p.type == "POWER_IN" and not _OUTPUT_PIN.match(p.name)]
                if not pins:
                    continue
            connector = _is_connector(ref, part)
            if connector and net not in fed and net not in made:
                continue
            if board.filters(ref) or board.links(ref):
                if ref not in feeding.get(net, ()):
                    _filtered_branch(board, draft, net, ref, rail_id[net], taken_draws, terminal, set(named) - filtered)
                continue
            if _is_passive(ref) or not (connector or any(p.type == "POWER_IN" for p in pins)):
                continue
            lid = _slug(f"{ref}-{rail_id[net]}", taken_draws)
            pads = [facts.pin_ref(ref, p.pad) for p in pins] if mine else board.on(ref, net)
            tid = terminal(f"{lid}-t", pads, board.ground_pads(ref))
            draft.loads.append({"id": lid, "rail": rail_id[net], "terminal": tid, "current_a": 0.0,
                                "distribution": "uniform", "component": f"{facts.board_id}:{ref}"})

    for net in _unnamed_supplies(board, named):
        feeds = [ref for ref in board.components_on(net)
                 if _is_connector(ref, facts.parts.get(ref, {})) or any(p.net == net and p.type == "POWER_OUT" for p in board.pins.get(ref, ()))]
        draft.notes.append(_note(
            "rail-voltage-unknown",
            f"{_leaf(net)} looks like a supply (fed by {', '.join(feeds)}; powers {', '.join(board.consumers(net)[:4])}) "
            "but its name states no voltage; add it as a rail and set the voltage.",
            [facts.net_ref(net)],
        ))

    for conv in converters:
        if conv["input_net"] not in sourced:
            draft.notes.append(_note(
                "converter-input-unsourced",
                f"{conv['ref']} draws from {conv['input_net']}, which nothing feeds yet.",
                [facts.net_ref(conv["input_net"]), f"{facts.board_id}:{conv['ref']}"],
            ))
    seen: set[tuple[str, ...]] = set()
    draft.notes = [n for n in draft.notes if not ((key := (n["code"], *n["refs"])) in seen or seen.add(key))]
    draft.analysis_rails = [rail_id[net] for net in sorted(named, key=lambda n: (-named[n], n)) if net in sourced]
    _record_sources(board, draft)
    _part_facts(board, draft)
    return draft


def _record_sources(board: _Board, draft: Draft) -> None:
    """Where each proposed value was read."""

    nets = {rail["id"]: split_ref(rail["net"])[1] for rail in draft.rails}
    pads = {terminal["id"]: terminal["positive"] for terminal in draft.terminals}
    outputs = {source["id"]: pads[source["terminal"]] for source in draft.sources}

    def note(key: str, text: str, source: str = "project") -> None:
        draft.provenance[key] = {"source": source, "note": text}

    for rail in draft.rails:
        note(f"rails/{rail['id']}/voltage_v", f"Net name {nets[rail['id']]}")
    for source in draft.sources:
        note(f"sources/{source['id']}/terminal", f"{split_ref(source['component'])[1]} on {nets[source['rail']]}")
    for load in draft.loads:
        note(f"loads/{load['id']}/terminal", f"{split_ref(load['component'])[1]} on {nets[load['rail']]}")
    for converter in draft.converters:
        ref = split_ref(converter["component"])[1]
        if _is_passive(ref):
            note(f"converters/{converter['id']}/kind", f"{ref} only joins the two rails")
            note(f"converters/{converter['id']}/quiescent_current_a", f"{ref} has no supply of its own")
            continue
        if converter["kind"] == "switching":
            own = next((pin.name for pin in board.pins[ref] if _SWITCH_PIN.match(pin.name)), "")
            inductor = any(_prefix(split_pin_ref(pin)[1]) == "L" for pin in outputs[converter["output_source"]])
            note(f"converters/{converter['id']}/kind",
                 f"{ref} reaches the rail through an inductor" if inductor or not own else f"{ref}'s {own} pin is a switching regulator's")
            continue
        # A module with its inductor inside also has its output pin on the rail.
        stated = _LINEAR.search(" ".join(board.facts.parts.get(ref, {}).get(key, "") for key in ("description", "library_ref")))
        if stated:
            note(f"converters/{converter['id']}/kind", f"{ref}'s symbol says {stated[0]!r}")
        else:
            note(f"converters/{converter['id']}/kind", f"{ref}'s output pin is on the rail with no inductor", "assumed")
        note(f"converters/{converter['id']}/quiescent_current_a", "Not stated by the project", "assumed")


def _part_facts(board: _Board, draft: Draft) -> None:
    """Ratings and heat the project states for the tree's parts and the parts on its rails."""

    facts = board.facts
    rails = {split_ref(rail["net"])[1] for rail in draft.rails}
    connectors = {split_ref(load["component"])[1] for load in draft.loads
                  if _is_connector(ref := split_ref(load["component"])[1], facts.parts.get(ref, {}))}
    in_tree = {split_ref(item["component"])[1] for item in (*draft.sources, *draft.loads, *draft.converters)}
    joining = {ref for item in draft.converters if _is_passive(ref := split_ref(item["component"])[1])}
    for ref in sorted(in_tree | {ref for net in rails for ref in board.components_on(net)}):
        fields = facts.fields.get(ref, {})
        kind = _prefix(ref)
        if ref in connectors:
            stated = [
                *stated_facts.carrier(fields),
                stated_facts.Stated("dissipation_w", 0.0, "project", f"{ref} is a connector: what it feeds is off the board"),
            ]
        elif ref in joining:
            stated = stated_facts.carrier(fields)
        elif kind == "C":
            stated = stated_facts.capacitor(facts.parts.get(ref, {}).get("value", ""), fields)
        elif kind in _SERIES or _is_connector(ref, facts.parts.get(ref, {})):
            stated = stated_facts.carrier(fields)
        elif ref in in_tree:
            stated = stated_facts.heat(fields)
        else:
            continue
        for item in stated:
            component = f"{facts.board_id}:{ref}"
            draft.part_facts.setdefault(component, {})[item.name] = item.value
            draft.provenance[f"part_facts/{component}/{item.name}"] = {"source": item.source, "note": item.note}
    parts = [converter["component"] for converter in draft.converters]
    for converter in draft.converters:
        if parts.count(converter["component"]) > 1:
            continue  # one figure does not say which output it is for
        for item in stated_facts.carrier(facts.fields.get(split_ref(converter["component"])[1], {})):
            converter["max_output_current_a"] = item.value
            draft.provenance[f"converters/{converter['id']}/max_output_current_a"] = {"source": item.source, "note": item.note}
    _output_inductors(board, draft)
    _sense_points(board, draft)


def _feedback_pins(board: _Board, ref: str) -> list[_Pin]:
    if _is_passive(ref) or _is_connector(ref, board.facts.parts.get(ref, {})):
        return []
    return [pin for pin in board.pins.get(ref, ()) if _FEEDBACK_PIN.match(pin.name)]


def _reads(board: _Board, ref: str, rail: str) -> tuple[_Pin, list[str], list[str]] | None:
    """The feedback pin of ``ref`` that reads ``rail``, the parts it reads it at, and the bottom of its divider."""

    pins = _feedback_pins(board, ref)
    dividers = [(pin, *board.divider(pin.net, rail)) for pin in pins if pin.net != rail and pin.net not in board.grounds]
    return next((item for item in dividers if item[1]), None) or next(((pin, [ref], []) for pin in pins if pin.net == rail), None)


def _sense_points(board: _Board, draft: Draft) -> None:
    """Where each converter regulates its rail: the ends of its feedback divider, else its own sense pad there."""

    nets = {rail["id"]: split_ref(rail["net"])[1] for rail in draft.rails}
    sources = {source["id"]: source for source in draft.sources}
    taken = {terminal["id"] for terminal in draft.terminals}
    for converter in draft.converters:
        source, ref = sources[converter["output_source"]], split_ref(converter["component"])[1]
        rail = nets.get(source["rail"])
        found = _reads(board, ref, rail) if rail else None
        if found is None and rail and converter["kind"] == "switching" and not _feedback_pins(board, ref):
            # A power stage: the controller that drives it reads the rail.
            others = [other for other in sorted(board.pins) if other != ref and _feedback_pins(board, other) and _reads(board, other, rail)]
            ref = others[0] if len(others) == 1 else ref
            found = _reads(board, ref, rail) if len(others) == 1 else None
        if rail is None or found is None:
            continue
        pin, above, below = found
        ident = _slug(f"{converter['id']}-sense", taken)
        draft.terminals.append({
            "id": ident,
            "positive": [board.facts.pin_ref(ref, pin.pad)] if above == [ref] else [pad for part in above for pad in board.on(part, rail)],
            "reference": [pad for part in below for pad in board.ground_pads(part)] or board.ground_pads(ref),
        })
        source["sense_terminal"] = ident
        draft.provenance[f"sources/{source['id']}/sense_terminal"] = {
            "source": "project", "note": f"{ref}'s {pin.name} pin" + ("" if above == [ref] else f" through {', '.join([*above, *below])}")}


def _output_inductors(board: _Board, draft: Draft) -> None:
    """Each switching converter's output inductance, when the values of all its inductors state one."""

    pins = {terminal["id"]: terminal["positive"] for terminal in draft.terminals}
    outputs = {source["id"]: {split_pin_ref(pin)[1] for pin in pins.get(source["terminal"], ())} for source in draft.sources}
    for converter in draft.converters:
        refs = sorted(ref for ref in outputs.get(converter["output_source"], ()) if _prefix(ref) == "L")
        values = {ref: board.facts.parts.get(ref, {}).get("value", "") for ref in refs}
        henries = [stated_facts.inductance_h(value) for value in values.values()]
        if converter["kind"] != "switching" or not henries or not all(henries):
            continue
        converter["output_inductance_h"] = float(f"{1 / sum(1 / item for item in henries if item):.6g}")
        draft.provenance[f"converters/{converter['id']}/output_inductance_h"] = {
            "source": "project", "note": ", ".join(f"{ref}: {value}" for ref, value in values.items())}


def _named_rails(board: _Board) -> dict[str, float]:
    """Nets whose name states a voltage, on two or more pads, that are not logic lines."""

    facts = board.facts
    return {
        net: volts for net in facts.nets
        if (volts := rail_voltage(net)) is not None and len(facts.net_pads.get(net, ())) >= 2 and not board.signal_only(net)
        and not _internal(board, net) and not _switch_node(board, net)
    }


def _internal(board: _Board, net: str) -> bool:
    """One part's own pin with its capacitor or resistor: nothing feeds it and nothing else draws from it."""

    active = board.active_on(net)
    if len(active) != 1 or len(board.components_on(net)) > len(active) + sum(_is_passive(ref) for ref in board.components_on(net)):
        return False
    pins = [pin for pin in board.pins[active[0]] if pin.net == net]
    return not board.series_across(net, links=True) and not any(pin.type == "POWER_OUT" or _OUTPUT_PIN.match(pin.name) or _INPUT_PIN.match(pin.name) for pin in pins)


def _switch_node(board: _Board, net: str) -> bool:
    """A switching pin and its inductor, however the net is named."""

    return any(_prefix(ref) == "L" for ref, _, _ in board.series_across(net)) and any(
        _SWITCH_PIN.match(pin.name) for ref in board.active_on(net) for pin in board.pins[ref] if pin.net == net)


def _behind(board: _Board, named: dict[str, float], fed: set[str], drawn: set[str]) -> tuple[set[str], list[dict[str, Any]]]:
    """Named nets that nothing feeds but another rail does, through a part between them.

    Those behind a ferrite or inductor alone are filtered: one load on the parent rail. Those behind a
    link, and those a converter draws from, stay rails of their own that pass their current on.
    """

    known = {net for net in named if net in fed or board.diode_feeds(net)
             or any(_is_connector(ref, board.facts.parts.get(ref, {})) for ref in board.components_on(net))}
    filtered: set[str] = set()
    passed: list[dict[str, Any]] = []
    while True:
        waiting = sorted(set(named) - known - filtered)
        joined = next((found for net in waiting if (found := _joined(board, net, known, net in drawn))), None)
        if joined:
            passed.append(joined)
            known.add(joined["output_net"])
            continue
        behind = {net for net in waiting for ref, _, _ in board.series_across(net, links=True)
                  if net not in drawn and set(board.reach(net, ref)) & (known | filtered)}
        if not behind:
            return filtered, passed
        filtered |= behind


def _joined(board: _Board, net: str, known: set[str], through_filters: bool) -> dict[str, Any] | None:
    """The parts that join ``net`` to a rail with a feed, as a converter that only passes the current on."""

    joins = [(other, ref) for ref, _, other in board.series_across(net, links=True)
             if other in known and (through_filters or board.links(ref))]
    if not joins:
        return None
    parent = joins[0][0]
    refs = [ref for other, ref in joins if other == parent]
    return {"ref": refs[0], "output_net": net, "input_net": parent, "kind": "linear", "output_pads": (refs[0], []), "joins": refs}


def _filtered_branch(board: _Board, draft: Draft, net: str, ref: str, rail: str, taken: set[str], terminal, rails: set[str]) -> None:
    reached = [other for other in board.reach(net, ref) if other not in rails]
    if not reached:
        return
    other = next((n for n in reached if board.consumers(n)), reached[0])
    downstream = sorted({r for n in reached for r in board.consumers(n) if r != ref})
    if not downstream:
        return
    lid = _slug(f"{ref}-{rail}", taken)
    tid = terminal(f"{lid}-t", board.on(ref, net), [])
    draft.loads.append({"id": lid, "rail": rail, "terminal": tid, "current_a": 0.0,
                        "distribution": "uniform", "component": f"{board.facts.board_id}:{ref}"})
    draft.notes.append(_note(
        "filtered-branch",
        f"{ref} feeds {other.rsplit('/', 1)[-1]} ({', '.join(downstream)}); it is one load on the parent rail.",
        [board.facts.net_ref(other), *(f"{board.facts.board_id}:{r}" for r in downstream)],
    ))


def _supply_output(pin: _Pin, regulator: bool, typed: bool = True) -> bool:
    """Whether ``pin`` gives a supply. ``typed`` is false for a symbol whose power pin types contradict each other."""

    if pin.type == "POWER_OUT" and typed:
        return True
    return bool(_OUTPUT_PIN.match(pin.name)) and (regulator or pin.type not in _SIGNAL_PIN_TYPES)


def _converters(
    board: _Board, named: dict[str, float], draft: Draft,
) -> tuple[list[dict[str, Any]], dict[str, tuple[str, tuple[str, list[str]]]]]:
    """Converters with an input rail, and outputs of those without one (net -> (ref, output pads))."""

    found: list[dict[str, Any]] = []
    orphans: dict[str, tuple[str, tuple[str, list[str]]]] = {}
    for ref in sorted(board.pins):
        part = board.facts.parts.get(ref, {})
        if _is_passive(ref) or _is_connector(ref, part) or ref in board.facts.unpopulated:
            continue
        pins = board.pins[ref]
        regulator = _regulator(part)
        # Its inductor may be inside it, or on its input or between two of its own pins.
        switching = any(_SWITCH_PIN.match(pin.name) for pin in pins)
        # A memory symbol with VDD pins of both kinds says nothing about which way its supply goes.
        typed = regulator or not ({pin.name for pin in pins if pin.type == "POWER_IN"} & {pin.name for pin in pins if pin.type == "POWER_OUT"})
        outputs: dict[str, tuple[str, tuple[str, list[str]]]] = {}
        for pin in pins:
            if pin.net in board.grounds or not _supply_output(pin, regulator, typed):
                continue
            if pin.net in named:
                kind = "switching" if switching and not _LDO_PIN.search(pin.name) else "linear"
                outputs.setdefault(pin.net, (kind, (ref, [p.pad for p in pins if p.net == pin.net and (regulator or p.type != "POWER_IN" or p.name == pin.name)])))
                continue
            for series, _, beyond in board.series_across(pin.net, links=True):
                if beyond in named:
                    pad = next(p.pad for p in board.pins[series] if p.net == beyond)
                    outputs.setdefault(beyond, ("switching" if switching or _prefix(series) == "L" else "linear", (series, [pad])))
        for out_net, (kind, output_pads) in outputs.items():
            input_net = _input_rail(pins, out_net, named, board.grounds)
            if input_net is None:
                orphans.setdefault(out_net, (ref, output_pads))
                continue
            found.append({"ref": ref, "output_net": out_net, "input_net": input_net, "kind": kind, "output_pads": output_pads})
    return found, orphans


def _input_rail(pins: Iterable[_Pin], out_net: str, named: dict[str, float], grounds: set[str]) -> str | None:
    candidates = [p for p in pins if p.net in named and p.net != out_net and p.net not in grounds]
    preferred = {p.net for p in candidates if _INPUT_PIN.match(p.name)}
    pool = preferred or {p.net for p in candidates if named[p.net] > named[out_net]}
    return max(pool, key=lambda n: (named[n], n)) if pool else None


def _unnamed_supplies(board: _Board, named: dict[str, float]) -> list[str]:
    """Nets that a connector or a power output feeds and power inputs draw from, with no voltage in the name."""

    found = []
    for net in sorted(board.facts.nets):
        leaf = net.rsplit("/", 1)[-1]
        if (net in named or net in board.grounds or leaf.startswith(("Net-(", "unconnected-"))
                or _CONTROL.search(leaf) or _SIGNAL.search(leaf)):
            continue
        consumers = board.consumers(net)
        feeds = [
            ref for ref in board.components_on(net)
            if _is_connector(ref, board.facts.parts.get(ref, {}))
            or (not _is_passive(ref) and any(p.net == net and p.type == "POWER_OUT" for p in board.pins.get(ref, ())))
        ]
        if consumers and [ref for ref in feeds if ref not in consumers or len(consumers) > 1]:
            found.append(net)
    return found


def _note(code: str, message: str, refs: list[str]) -> dict[str, Any]:
    return {"severity": "warning", "code": code, "message": message, "refs": refs}


def candidates(facts: BoardFacts) -> dict[str, list[dict[str, Any]]]:
    """What the canvas offers for each kind of element, best first, with why.

    The same rules ``infer`` uses, kept as lists for a person to pick from:

    - rails: power nets: a voltage in the name, a ``power_in``/``power_out``
      pin on them, or fed through a ferrite, inductor or 0 ohm from a rail.
      Ground, control nets (SW, FB, EN...) and switch nodes are left out.
    - converters: parts whose output reaches a rail (as ``infer`` finds
      them), then regulator-like parts whose rails could not be told.
    - sources: connectors and batteries on a rail, those on rails no
      converter feeds first.
    - loads: a (part, rail) pair per rail a non-passive part has power pads
      on, ``power_in`` pads first; a converter's own output is not a load.

    References and nets are plain (``U3``, ``+3V3``), as the board index has them.
    """

    board = _Board(facts)
    named = _named_rails(board)
    found, _ = _converters(board, named, Draft())
    switch_nodes = {
        pin.net
        for conv in found if conv["kind"] == "switching"
        for pin in board.pins.get(conv["ref"], ()) if pin.type == "POWER_OUT" or _OUTPUT_PIN.match(pin.name)
    } - set(named)
    fed_by: dict[str, list[str]] = {}
    for conv in found:
        fed_by.setdefault(conv["output_net"], []).append(conv["ref"])

    def usable(net: str) -> bool:
        leaf = net.rsplit("/", 1)[-1]
        return (bool(net) and net not in board.grounds and not _CONTROL.search(leaf) and not _SIGNAL.search(leaf)
                and net not in switch_nodes)

    rails: dict[str, dict[str, Any]] = {}
    for net in named:
        rails[net] = {"net": net, "voltage_v": named[net], "reason": "Voltage in the net name"}
    for ref, pins in board.pins.items():
        if _is_passive(ref):
            continue
        for pin in pins:
            if usable(pin.net) and pin.net not in rails and pin.type in ("POWER_IN", "POWER_OUT"):
                kind = "power output" if pin.type == "POWER_OUT" else "power input"
                rails[pin.net] = {"net": pin.net, "voltage_v": None, "reason": f"{ref}.{pin.name or pin.pad} is a {kind}"}
    for net in list(named):
        for ref, _, beyond in board.series_across(net, links=True):
            if usable(beyond) and beyond not in rails and beyond not in board.grounds:
                rails[beyond] = {"net": beyond, "voltage_v": None, "reason": f"Fed from {_leaf(net)} through {ref}"}
    for net, rail in rails.items():
        rail["pads"] = len(facts.net_pads.get(net, ()))
        rail["fed_by"] = fed_by.get(net, [])
        if rail["fed_by"]:
            rail["reason"] = f"{rail['reason']}; fed by {', '.join(rail['fed_by'])}"
        links = [f"{_leaf(other)} through {ref}" for ref, _, other in board.series_across(net, links=True) if other in rails]
        if links and not rail["reason"].startswith("Fed from"):
            rail["reason"] = f"{rail['reason']}; linked to {', '.join(links)}"
    rail_list = sorted(rails.values(), key=lambda r: (r["voltage_v"] is None, -(r["voltage_v"] or 0), -r["pads"], r["net"]))

    def part_row(ref: str) -> dict[str, Any]:
        part = facts.parts.get(ref, {})
        return {"component": ref, "value": part.get("value", ""), "library_ref": part.get("library_ref", ""),
                "part_number": part_identity(facts.fields.get(ref, {}))[1]}

    converters = [
        {**part_row(conv["ref"]), "input_net": conv["input_net"], "output_net": conv["output_net"], "kind": conv["kind"],
         "reason": f"{'Through an inductor to' if conv['kind'] == 'switching' else 'Output pin on'} {_leaf(conv['output_net'])}"}
        for conv in found
    ]
    known = {conv["ref"] for conv in found}
    for ref in sorted(board.pins):
        part = facts.parts.get(ref, {})
        if ref in known or _is_passive(ref) or _is_connector(ref, part):
            continue
        outputs = [p for p in board.pins[ref] if p.net not in board.grounds and (p.type == "POWER_OUT" or _OUTPUT_PIN.match(p.name))]
        # A pin named OUT alone is an oscillator's or a driver's: only a power output on a rail counts.
        if not (_regulator(part) or any(p.type == "POWER_OUT" and p.net in rails for p in outputs)):
            continue
        ins = sorted({p.net for p in board.pins[ref] if p.net in rails and _INPUT_PIN.match(p.name)})
        outs = sorted({p.net for p in outputs if p.net in rails})
        converters.append({**part_row(ref), "input_net": ins[0] if len(ins) == 1 else None,
                           "output_net": outs[0] if len(outs) == 1 else None, "kind": None,
                           "reason": "Regulator in its symbol" if _regulator(part) else "Has a power output pin"})

    sources = []
    for ref in sorted(board.pins):
        part = facts.parts.get(ref, {})
        if not (_is_connector(ref, part) or _prefix(ref) in _BATTERY):
            continue
        for net in sorted({p.net for p in board.pins[ref] if p.net in rails}):
            fed = bool(fed_by.get(net))
            sources.append({**part_row(ref), "net": net, "pads": len(board.on(ref, net)), "fed": fed,
                            "reason": f"On {_leaf(net)}, fed by {', '.join(fed_by[net])}" if fed else f"Feeds {_leaf(net)}; no converter does"})
    sources.sort(key=lambda s: (s["fed"], -s["pads"], s["component"]))

    # A converter's input is the converter's own draw, and a source's rail is fed, not drawn from.
    drawn_by_converter = {(conv["ref"], conv["input_net"]) for conv in found}
    supplied = {(row["component"], row["net"]) for row in sources if not row["fed"]}
    loads = []
    for net in rails:
        for ref in board.components_on(net):
            part = facts.parts.get(ref, {})
            if _is_passive(ref) or (ref, net) in drawn_by_converter or (ref, net) in supplied:
                continue
            pins = [p for p in board.pins.get(ref, ()) if p.net == net]
            if ref in fed_by.get(net, []):
                # A converter's own output: only its separate supply pins draw from it.
                pins = [p for p in pins if p.type == "POWER_IN" and not _OUTPUT_PIN.match(p.name)]
            if not pins:
                continue
            powered = sum(1 for p in pins if p.type == "POWER_IN")
            connector = _is_connector(ref, part)
            loads.append({**part_row(ref), "net": net, "pads": len(pins), "power_in": powered, "connector": connector,
                          "reason": f"{powered} power-input pad{'s' if powered != 1 else ''} on {_leaf(net)}" if powered
                          else f"{len(pins)} pad{'s' if len(pins) != 1 else ''} on {_leaf(net)}"})
    loads.sort(key=lambda load: (load["connector"], -load["power_in"], -load["pads"], load["component"], load["net"]))
    return {"rails": rail_list, "converters": converters, "sources": sources, "loads": loads}


def _leaf(net: str) -> str:
    return net.rsplit("/", 1)[-1]
