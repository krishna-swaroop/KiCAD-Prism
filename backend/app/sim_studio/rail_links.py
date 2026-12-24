"""Rails joined by a part: a shunt, a 0 ohm resistor, a net tie, a fuse, a ferrite bead.

On the tree such a part is a ``linear`` converter that only passes its current
on. With a series model (its resistance, and its inductance) it joins the two
rails into one supply: the regulator and the capacitors of either count for
both, so they share one impedance check.
"""

from __future__ import annotations

from typing import Any, Mapping, NamedTuple, Optional

from app.sim_studio import stated_facts
from app.sim_studio.board_facts import BoardFacts, split_pin_ref, split_ref
from app.sim_studio.models import ComponentAssignment, Converter, SimSetup, Source
from app.sim_studio.power_tree import _FERRITE, _prefix

#: Inductance taken for the body of a part whose own is not known, H.
BODY_H = 5e-10
_FROM_VALUE = "From its value"
_JOINING = frozenset({"R", "F", "FB", "L", "NT", "JP"})
_COILS = ("ferrite-bead", "inductor")


class Link(NamedTuple):
    converter: Converter
    #: The parts side by side between the two rails, as ``board:ref``.
    parts: tuple[str, ...]
    input_rail: str
    output_rail: str


def joins(converter: Converter) -> bool:
    """Whether a converter is only a part between two rails."""

    return converter.kind == "linear" and _prefix(split_ref(converter.component)[1]) in _JOINING


def links_of(setup: SimSetup) -> list[Link]:
    pins = {terminal.id: {"{}:{}".format(*split_pin_ref(pin)[:2]) for pin in terminal.positive} for terminal in setup.terminals}
    sources = {source.id: source for source in setup.sources}
    found = []
    for converter in setup.converters:
        output = sources.get(converter.output_source)
        if output is None or not joins(converter):
            continue
        both = pins.get(converter.input_terminal, set()) & pins.get(output.terminal, set())
        parts = (converter.component, *sorted(both - {converter.component}))
        found.append(Link(converter, parts, converter.input_rail, output.rail))
    return found


class Supplies:
    """Which rails one supply feeds, itself or through parts that join them."""

    def __init__(self, setup: SimSetup) -> None:
        self.setup = setup
        self.links = links_of(setup)
        self._order = [rail.id for rail in setup.rails]
        self._through = {link.converter.output_source for link in self.links}
        self._group = {rail: {rail} for rail in self._order}
        for link in self.links:
            if link.input_rail in self._group and link.output_rail in self._group:
                joined = self._group[link.input_rail] | self._group[link.output_rail]
                self._group.update(dict.fromkeys(joined, joined))

    def root(self, rail: str) -> str:
        """The rail of ``rail``'s supply that a source of its own feeds; without one, the rail nothing joins from above."""

        group = [name for name in self._order if name in self._group[rail]]
        fed = {source.rail for source in self.setup.sources if source.id not in self._through}
        behind = {link.output_rail for link in self.links}
        return next((name for name in group if name in fed), None) or next((name for name in group if name not in behind), group[0])

    def rails(self, rail: str) -> list[str]:
        """Every rail of ``rail``'s supply, its root first."""

        root = self.root(rail)
        return [root, *(name for name in self._order if name in self._group[rail] and name != root)]

    def source(self, rail: str) -> Source | None:
        """What feeds the supply: the root's own source, not a part that joins it to another rail."""

        root = self.root(rail)
        feeds = [source for source in self.setup.sources if source.rail == root and source.id not in self._through]
        return next((source for source in feeds if source.component), None) or next(iter(feeds), None)

    def between(self, rails: list[str]) -> list[Link]:
        return [link for link in self.links if link.input_rail in rails and link.output_rail in rails]


# --------------------------------------------------------------------- models


def resistance(item: ComponentAssignment | None) -> Optional[float]:
    """The resistance a part's model passes a direct current with, as the engine reads it."""

    model = item.model if item else None
    if model is None or model.kind in ("capacitor", "regulator", "load"):
        return None
    if model.dc:
        return model.dc.resistance_ohm
    return model.ac.resistance_ohm if model.ac and model.ac.kind == "series" else None


def kind_of(part: str, value: str) -> str:
    prefix = _prefix(part)
    if prefix == "FB" or _FERRITE.search(value):
        return "ferrite-bead"
    if prefix == "R":
        return "jumper" if stated_facts.resistance_ohm(value) == 0 else "shunt"
    return {"L": "inductor", "NT": "jumper", "JP": "jumper"}.get(prefix, "resistor")


def body_h(part: str, value: str) -> Optional[float]:
    """The inductance to take for a part whose own is not stated; none for a coil, whose inductance is the point of it."""

    kind = kind_of(part, value)
    return None if kind in _COILS else 0.0 if _prefix(part) == "NT" else BODY_H


def model(part: str, value: str, resistance_ohm: Optional[float], inductance_h: Optional[float]) -> dict[str, Any]:
    return {"kind": kind_of(part, value), "ac": {"kind": "series", "resistance_ohm": resistance_ohm, "inductance_h": inductance_h}}


def _from_board(part: str, value: str) -> tuple[dict[str, Any], str] | None:
    """The model a board states for a part that joins two rails, and what it was read from."""

    if _prefix(part) == "NT":
        return model(part, value, 0.0, 0.0), f"{_FROM_VALUE}: a net tie is copper"
    ohm = stated_facts.resistance_ohm(value) if _prefix(part) == "R" and not _FERRITE.search(value) else None
    if ohm is None:
        return None
    return model(part, value, ohm, BODY_H), f"{_FROM_VALUE}, {value}; {BODY_H * 1e9:g} nH taken for its body"


def with_models(document: dict[str, Any], setup: SimSetup, facts: BoardFacts | None) -> dict[str, Any]:
    """``document`` with the model of each part that joins two rails, read from its value, unless one is given.

    One whose resistance is not known gives off no heat, rather than what two nominal voltages happen to differ by.
    """

    links = links_of(setup)
    if facts is None or not links:
        return document
    components, parts, provenance = (dict(document.get(name) or {}) for name in ("components", "part_facts", "provenance"))
    for ref in sorted({ref for link in links for ref in link.parts}):
        part = split_ref(ref)[1]
        key, heat = f"components/{ref}/model", f"part_facts/{ref}/dissipation_w"
        ours = str((provenance.get(key) or {}).get("note", "")).startswith(_FROM_VALUE)
        stated = _from_board(part, facts.parts.get(part, {}).get("value", "")) if ours or ref not in components else None
        if stated:
            components[ref] = {"source": "assumed", "model": stated[0]}
            provenance[key] = {"source": "assumed", "note": stated[1]}
        known = resistance(ComponentAssignment.model_validate(components[ref])) is not None if ref in components else False
        unheated = {"source": "assumed", "note": f"The resistance of {part} is not known"}
        fact = dict(parts.get(ref) or {})
        if not known and "dissipation_w" not in fact:
            parts[ref] = {**fact, "dissipation_w": 0.0}
            provenance[heat] = unheated
        elif known and provenance.get(heat) == unheated:
            del fact["dissipation_w"], provenance[heat]
            parts[ref] = fact
            if not fact:
                del parts[ref]
    return {**document, "components": components, **({"part_facts": parts} if parts or "part_facts" in document else {}),
            **({"provenance": provenance} if provenance or "provenance" in document else {})}


def unknown(setup: SimSetup, link: Link) -> list[str]:
    """The parts of a link without a model someone could work with; one that is to be ignored is left alone."""

    items: Mapping[str, ComponentAssignment] = setup.components
    return [ref for ref in link.parts
            if not ((item := items.get(ref)) and (item.source == "ignored" or (item.model and (item.model.ac or item.model.dc))))]
