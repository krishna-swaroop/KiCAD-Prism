"""``pi-ac`` analyses from the power tree: one per rail that has loads.

The tree's loads and converter inputs on a rail are that rail's impedance
loads, when the board has their part's pads on the rail and the reference (a
pull-up the DC tree draws current through is not one); its source's part is
the regulator. A refresh keeps what the user set
on an analysis it re-derives (targets of loads that remain, probes, reference,
settings) and drops derived analyses whose rail lost its loads. Analyses with
other ids are the user's and stay as they are.
"""

from __future__ import annotations

from typing import Any

from app.sim_studio.board_facts import BoardFacts, split_ref
from app.sim_studio.models import PiAcAnalysis, SimSetup
from app.sim_studio.pi_validation import DEFAULT_REFERENCE, part_nets

PREFIX = "z-"


def analysis_id(rail_id: str) -> str:
    return (PREFIX + rail_id)[:80]


def _loads(setup: SimSetup, rail_id: str, ports: "Ports") -> list[tuple[str, str]]:
    """(load id, part) of the rail's loads and converter inputs that can be ports, one per part."""

    found: list[tuple[str, str]] = []
    seen: set[str] = set()
    for load_id, component in [(load.id, load.component) for load in setup.loads if load.rail == rail_id] + [
        (converter.id, converter.component) for converter in setup.converters if converter.input_rail == rail_id
    ]:
        part = split_ref(component)[1] if component else ""
        if part and part not in seen and ports(part, rail_id):
            seen.add(part)
            found.append((load_id, part))
    return found


def _derived(setup: SimSetup, rail_id: str, before: PiAcAnalysis | None, ports: "Ports") -> dict[str, Any] | None:
    loads = _loads(setup, rail_id, ports)
    if not loads:
        return None
    targets = {target.id for target in setup.targets or []}
    kept = {load.id: load.target for load in before.loads} if before else {}
    analysis: dict[str, Any] = {
        "id": analysis_id(rail_id), "kind": "pi-ac", "rails": [rail_id],
        "loads": [
            {"id": load_id, "part": part, "rail": rail_id}
            | ({"target": kept[load_id]} if kept.get(load_id) in targets else {})
            for load_id, part in loads
        ],
    }
    source = next((source for source in setup.sources if source.rail == rail_id and source.component), None)
    if source and source.component:
        vrm = split_ref(source.component)[1]
        analysis["vrm"] = vrm
        # a regulator behind its output inductor (the source's pins are another
        # part's: its own pin on the rail, if any, only senses): the port stands
        # at the source's terminal
        terminal = next((t for t in setup.terminals if t.id == source.terminal), None)
        if terminal and any(split_ref(pin)[1].partition(".")[0] != vrm for pin in terminal.positive):
            analysis["vrm_terminal"] = terminal.id
    if before:
        for key in ("reference", "probes", "settings"):
            value = getattr(before, key)
            if value:
                analysis[key] = value.model_dump(mode="json", exclude_none=True) if key == "settings" else value
    return analysis


class Ports:
    """Whether a part has pads on a rail's net and the reference; every part when the board is unknown."""

    def __init__(self, setup: SimSetup, facts: BoardFacts | None) -> None:
        self.facts = facts
        self.nets = {rail.id: split_ref(rail.net)[1] for rail in setup.rails}

    def __call__(self, part: str, rail_id: str) -> bool:
        if self.facts is None:
            return True
        nets = part_nets(self.facts, part)
        return self.nets.get(rail_id) in nets and DEFAULT_REFERENCE in nets


def refresh(document: dict[str, Any], facts: BoardFacts | None = None) -> dict[str, Any]:
    """``document`` with its derived ``pi-ac`` analyses rebuilt from its tree."""

    setup = SimSetup.model_validate(document)
    ports = Ports(setup, facts)
    derived_ids = {analysis_id(rail.id) for rail in setup.rails}
    before = {a.id: a for a in setup.analyses if isinstance(a, PiAcAnalysis)}
    kept = [item for item in document["analyses"] if not (item.get("kind") == "pi-ac" and item.get("id") in derived_ids)]
    fresh = [a for rail in setup.rails if (a := _derived(setup, rail.id, before.get(analysis_id(rail.id)), ports))]
    if not kept and not fresh:
        raise ValueError("The power tree has no rail with loads, so there is nothing to check.")
    return {**document, "analyses": kept + fresh}
