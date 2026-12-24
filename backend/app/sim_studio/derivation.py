"""The analyses a setup's power tree gives rise to, kept in step with it.

Per rail that something draws from: an impedance check (``pi-ac``, ``z-<rail>``) and, on
its extraction, capacitor proposals (``decoupling``, ``caps-<rail>``) and the
droop (``pdn-transient``, ``droop-<rail>``). With a thermal environment: one
``thermal`` analysis naming the first ``dc-drop`` analysis. With switching
converters: one ``loop-inductance`` analysis naming those whose loop can close.

The tree's loads and converter inputs on a rail are that rail's impedance
loads, when the board has their part's pads on the rail and the reference (a
pull-up the DC tree draws current through is not one); its source's part is
the regulator. Deriving again keeps what the user set on a derived analysis
(targets of loads that remain, probes, reference, stimuli, heat sources,
settings) and drops one whose facts are gone. Analyses with other ids are the
user's and stay first, as they are. Parts that give off heat get the case size
of their 3D model unless one is given. Deriving twice changes nothing.
"""

from __future__ import annotations

from typing import Any, Iterable, Mapping

from app.sim_studio.board_facts import BoardFacts, split_pin_ref, split_ref
from app.sim_studio.models import Converter, Load, SimSetup
from app.sim_studio.pi_validation import DEFAULT_REFERENCE, part_nets

IMPEDANCE, DECOUPLING, DROOP, THERMAL, LOOPS = "z-", "caps-", "droop-", "thermal", "loops"

_FROM_MODEL = {"source": "project", "note": "3D model"}
#: What a user may set on each derived kind, kept when it is derived again.
_KEPT = {
    "pi-ac": ("reference", "probes", "settings"),
    "decoupling": ("settings",),
    "pdn-transient": ("stimuli", "settings"),
    "thermal": ("heat_sources", "over_time", "settings"),
    "loop-inductance": ("region", "frequencies", "settings"),
}


def analysis_id(prefix: str, rail_id: str) -> str:
    return (prefix + rail_id)[:80]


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

    def grounded(self, part: str) -> bool:
        return self.facts is None or DEFAULT_REFERENCE in part_nets(self.facts, part)


def idle(setup: SimSetup, load: Load) -> bool:
    """Whether someone said the load draws nothing: 0 A with a source (without one it is a placeholder) and no step."""

    return load.current_a == 0 and load.step is None and f"loads/{load.id}/current_a" in (setup.provenance or {})


def impedance_loads(setup: SimSetup, rail_id: str, ports: Ports) -> list[tuple[str, str]]:
    """(tree id, part) of the rail's loads and converter inputs that can be ports, one per part."""

    found: list[tuple[str, str]] = []
    seen: set[str] = set()
    for load_id, component in [(load.id, load.component) for load in setup.loads if load.rail == rail_id and not idle(setup, load)] + [
        (converter.id, converter.component) for converter in setup.converters if converter.input_rail == rail_id
    ]:
        part = split_ref(component)[1] if component else ""
        if part and part not in seen and ports(part, rail_id):
            seen.add(part)
            found.append((load_id, part))
    return found


def _regulator(setup: SimSetup, rail_id: str, ports: Ports) -> dict[str, str]:
    """The rail's regulator port, or nothing when it could not stand on the board."""

    source = next((source for source in setup.sources if source.rail == rail_id and source.component), None)
    if source is None or source.component is None:
        return {}
    vrm = split_ref(source.component)[1]
    terminal = next((t for t in setup.terminals if t.id == source.terminal), None)
    # A regulator behind its output inductor (the source's pins are another
    # part's: its own pin on the rail, if any, only senses): the port stands
    # at the source's terminal, and returns through the regulator's own ground
    # pads when that names none.
    if terminal and (terminal.reference or ports.grounded(vrm)) and any(split_pin_ref(pin)[1] != vrm for pin in terminal.positive):
        return {"vrm": vrm, "vrm_terminal": terminal.id}
    return {"vrm": vrm} if ports(vrm, rail_id) else {}


def _impedance(setup: SimSetup, rail_id: str, before: Mapping[str, Any], ports: Ports) -> dict[str, Any] | None:
    loads = impedance_loads(setup, rail_id, ports)
    if not loads:
        return None
    targets = {target.id for target in setup.targets or []}
    kept = {load["id"]: load.get("target") for load in before.get("loads") or []}
    return {
        "id": analysis_id(IMPEDANCE, rail_id), "kind": "pi-ac", "rails": [rail_id],
        "loads": [
            {"id": load_id, "part": part, "rail": rail_id} | ({"target": kept[load_id]} if kept.get(load_id) in targets else {})
            for load_id, part in loads
        ],
        **_regulator(setup, rail_id, ports),
    }


def loop_closes(setup: SimSetup, converter: Converter, facts: BoardFacts | None) -> bool:
    """Whether a converter's input says where its current returns: pins on one net. Without that the engine refuses the whole run."""

    pins = next((terminal.reference for terminal in setup.terminals if terminal.id == converter.input_terminal), [])
    nets = {facts.pad_nets.get(pin.partition(":")[2]) for pin in pins} if facts else set()
    return bool(pins) and len(nets) <= 1


def _kept_from(before: Mapping[str, Any], kind: str) -> dict[str, Any]:
    return {key: before[key] for key in _KEPT[kind] if before.get(key)}


def _fresh(setup: SimSetup, before: Mapping[str, Mapping[str, Any]], ports: Ports, dc: str | None) -> Iterable[dict[str, Any]]:
    for rail in setup.rails:
        old = before.get(analysis_id(IMPEDANCE, rail.id), {})
        impedance = _impedance(setup, rail.id, old, ports)
        if impedance is None:
            continue
        yield impedance | _kept_from(old, "pi-ac")
        for prefix, kind in ((DECOUPLING, "decoupling"), (DROOP, "pdn-transient")):
            own = analysis_id(prefix, rail.id)
            yield {"id": own, "kind": kind, "impedance": impedance["id"]} | _kept_from(before.get(own, {}), kind)
    if setup.thermal_environment:
        yield {"id": THERMAL, "kind": "thermal", **({"dc": dc} if dc else {})} | _kept_from(before.get(THERMAL, {}), "thermal")
    looped = [converter.id for converter in setup.converters if converter.kind != "linear" and loop_closes(setup, converter, ports.facts)]
    if looped:
        yield {"id": LOOPS, "kind": "loop-inductance", "converters": looped} | _kept_from(before.get(LOOPS, {}), "loop-inductance")


def derived_ids(setup: SimSetup) -> dict[str, str]:
    """Id -> kind of every analysis the tree could give rise to."""

    return {
        analysis_id(prefix, rail.id): kind
        for rail in setup.rails
        for prefix, kind in ((IMPEDANCE, "pi-ac"), (DECOUPLING, "decoupling"), (DROOP, "pdn-transient"))
    } | {THERMAL: "thermal", LOOPS: "loop-inductance"}


def _stale(item: Mapping[str, Any], rails: set[str]) -> bool:
    """A derived analysis whose rail was removed or renamed."""

    if item["kind"] == "pi-ac":
        return len(item["rails"]) == 1 and item["id"] == analysis_id(IMPEDANCE, item["rails"][0]) and item["rails"][0] not in rails
    prefix = {"decoupling": DECOUPLING, "pdn-transient": DROOP}.get(item["kind"])
    if not prefix or not item["impedance"].startswith(IMPEDANCE):
        return False
    rail = item["impedance"].removeprefix(IMPEDANCE)
    return item["id"] == analysis_id(prefix, rail) and rail not in rails


def _with_bodies(document: dict[str, Any], setup: SimSetup, facts: BoardFacts | None) -> dict[str, Any]:
    """``document`` with the case size of each part that can give off heat, from its 3D model, unless one is given."""

    if not facts or not facts.bodies or not setup.thermal_environment:
        return document
    parts, provenance = dict(document.get("part_facts") or {}), dict(document.get("provenance") or {})
    heated = {item.component for item in (*setup.loads, *setup.converters) if item.component}
    heated |= {ref for ref, fact in (setup.part_facts or {}).items() if fact.dissipation_w}
    for ref in sorted(heated):
        body, key = facts.bodies.get(ref.partition(":")[2]), f"part_facts/{ref}/body"
        ours = provenance.get(key) == _FROM_MODEL
        if body is None or parts.get(ref, {}).get("dissipation_w") == 0 or ("body" in parts.get(ref, {}) and not ours):
            continue
        parts[ref] = {**parts.get(ref, {}), "body": body._asdict()}
        provenance[key] = dict(_FROM_MODEL)
    return {**document, "part_facts": parts, "provenance": provenance} if parts else document


def derive(document: dict[str, Any], facts: BoardFacts | None = None) -> dict[str, Any]:
    """``document`` with its derived analyses rebuilt from its tree."""

    setup = SimSetup.model_validate(document)
    ids = derived_ids(setup)
    rails = {rail.id for rail in setup.rails}
    mine = [item for item in document["analyses"] if ids.get(item["id"]) != item["kind"] and not _stale(item, rails)]
    taken = {item["id"] for item in mine}
    before = {item["id"]: item for item in document["analyses"] if ids.get(item["id"]) == item["kind"]}
    dc = next((item["id"] for item in mine if item["kind"] == "dc-drop"), None)
    fresh = [item for item in _fresh(setup, before, Ports(setup, facts), dc) if item["id"] not in taken]
    # A derived id the user gave another kind: what would work on it is not derived either.
    checks = {item["id"] for item in (*mine, *fresh) if item["kind"] == "pi-ac"}
    fresh = [item for item in fresh if "impedance" not in item or item["impedance"] in checks]
    return {**_with_bodies(document, setup, facts), "analyses": (mine + fresh) or [{"id": "dc", "kind": "dc-drop", "rails": []}]}

