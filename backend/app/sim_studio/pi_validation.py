"""Checks of a ``pi-ac`` analysis: its loads, regulator and probes against the
board, its targets, and (at preflight) which decoupling sites have no model.

A site is a two-pin part with one pad on a solved rail and one on the
reference: the engine puts a port on every one, populated or not.
"""

from __future__ import annotations

from collections import defaultdict
from typing import Any, Callable

from app.sim_studio.board_facts import BoardFacts, split_ref
from app.sim_studio.models import LoadStep, PiAcAnalysis, SimSetup
from app.sim_studio.pi_models import PiAcLoad
from app.sim_studio.rail_links import Supplies, unknown

Report = Callable[..., None]

DEFAULT_REFERENCE = "GND"


def part_nets(facts: BoardFacts, part: str) -> set[str]:
    prefix = f"{part}."
    return {net for key, net in facts.pad_nets.items() if key.startswith(prefix) and net}


def sites(facts: BoardFacts, rail_net: str, reference: str) -> list[str]:
    """Two-pin parts between ``rail_net`` and ``reference``, by reference designator."""

    pads: dict[str, list[str]] = {}
    for key, net in facts.pad_nets.items():
        pads.setdefault(key.partition(".")[0], []).append(net)
    return sorted(part for part, nets in pads.items() if len(nets) == 2 and set(nets) == {rail_net, reference})


def check(setup: SimSetup, analysis: PiAcAnalysis, path: str, rail_nets: dict[str, str], facts: BoardFacts,
          error: Report, warning: Report) -> None:
    """Board and setup references of one ``pi-ac`` analysis."""

    reference = analysis.reference or DEFAULT_REFERENCE
    if reference not in facts.nets:
        error("unknown-net", f"{path}/reference", f"Reference {reference!r} is not a net on the board.")
    targets = {target.id: target for target in setup.targets or []}
    ids = [load.id for load in analysis.loads]
    for index, load in enumerate(analysis.loads):
        here = f"{path}/loads/{index}"
        if ids.count(load.id) > 1:
            error("duplicate-id", f"{here}/id", f"Load id {load.id!r} is used more than once.")
        if load.rail not in analysis.rails:
            error("load-rail-not-solved", f"{here}/rail", f"Load {load.id!r} is on rail {load.rail!r}, which this analysis does not solve.")
        _part_on_rail(f"Load {load.id!r}", load.part, rail_nets.get(load.rail), reference, f"{here}/part", facts, error)
        if load.target is not None and load.target not in targets:
            error("unknown-target", f"{here}/target", f"Load {load.id!r} is judged against {load.target!r}, which is not a target.")
    solved = {rail_nets[rail] for rail in analysis.rails if rail in rail_nets}
    at_terminal = _vrm_terminal(setup, analysis, path, solved, facts, error)
    for label, part, at in [("Regulator", None if at_terminal else analysis.vrm, f"{path}/vrm")] + [
        ("Probe", probe, f"{path}/probes/{index}") for index, probe in enumerate(analysis.probes or [])
    ]:
        if part and part not in facts.components:
            error("unknown-component", at, f"{label} {part!r} is not a component on the board.")
        elif part and not part_nets(facts, part) & solved:
            error("part-not-on-rail", at, f"{label} {part!r} has no pad on a rail this analysis solves.")
    settings = analysis.settings
    if settings and settings.f_min_hz and settings.f_max_hz and settings.f_min_hz >= settings.f_max_hz:
        error("band-order", f"{path}/settings", "f_min_hz is not below f_max_hz.")


def _vrm_terminal(setup: SimSetup, analysis: PiAcAnalysis, path: str, solved: set[str], facts: BoardFacts,
                  error: Report) -> bool:
    """Whether the regulator stands at a terminal (checked: it exists, its positive pins on a solved rail)."""

    if not analysis.vrm_terminal:
        return False
    at = f"{path}/vrm_terminal"
    terminal = next((t for t in setup.terminals if t.id == analysis.vrm_terminal), None)
    if terminal is None:
        error("unknown-terminal", at, f"Regulator terminal {analysis.vrm_terminal!r} is not a terminal of the setup.")
    elif not terminal.reference and DEFAULT_REFERENCE not in part_nets(facts, analysis.vrm or ""):
        # The engine takes the regulator's own ground pads for a terminal that names none.
        error("terminal-no-reference", at, f"Regulator terminal {terminal.id!r} has no reference pins, and {analysis.vrm} has no pad on {DEFAULT_REFERENCE}.")
    elif not {facts.pad_nets.get(split_ref(pin)[1], "") for pin in terminal.positive} & solved:
        error("terminal-not-on-rail", at, f"Regulator terminal {terminal.id!r} has no positive pin on a rail this analysis solves.")
    if analysis.vrm and analysis.vrm not in facts.components:
        error("unknown-component", f"{path}/vrm", f"Regulator {analysis.vrm!r} is not a component on the board.")
    return True


def _part_on_rail(owner: str, part: str, rail_net: str | None, reference: str, path: str, facts: BoardFacts,
                  error: Report) -> None:
    if part not in facts.components:
        error("unknown-component", path, f"{owner}: {part!r} is not a component on the board.")
        return
    nets = part_nets(facts, part)
    if rail_net and rail_net not in nets:
        error("part-not-on-rail", path, f"{owner}: {part} has no pad on {rail_net}.")
    elif reference not in nets:
        error("part-not-on-reference", path, f"{owner}: {part} has no pad on {reference}.")


def judged(setup: SimSetup, load: PiAcLoad) -> bool:
    """Whether a load has a target: its own, or the tree's (its rail's ripple limit over its current step)."""

    if load.target is not None:
        return True
    rail = next((item for item in setup.rails if item.id == load.rail), None)
    return bool(steps(setup, load) and rail and rail.limits and rail.limits.ripple_pct)


#: A regulator holds its rail up to about here (Hz), the capacitors above: where the engine judges a rail from whose regulator has no model.
REGULATOR_REACH_HZ = 1e5


def only_regulated(setup: SimSetup, loads: list[PiAcLoad]) -> bool:
    """Whether every target of ``loads`` ends where the regulator and not the capacitors holds the rail."""

    # A ramp's content reaches to 0.35 over its rise time.
    tops = [0.35 / step.rise_time_s for load in loads for step in steps(setup, load)]
    return bool(tops) and max(tops) < REGULATOR_REACH_HZ and not any(load.target for load in loads)


def steps(setup: SimSetup, load: PiAcLoad) -> list[LoadStep]:
    """The current steps the tree gives a load's part on its rail, as a load or as a converter's input."""

    drawn = [(item.component, item.rail, item.step) for item in setup.loads]
    drawn += [(item.component, item.input_rail, item.input_step) for item in setup.converters]
    return [step for component, rail, step in drawn if step and component and split_ref(component)[1] == load.part and rail == load.rail]


def _has_averaged_model(setup: SimSetup, supplies: Supplies, analysis: PiAcAnalysis) -> bool:
    """Whether the rail's root supply is a step-down switcher with inductance and switching frequency."""

    if not analysis.rails:
        return False
    rails = {rail.id: rail for rail in setup.rails}
    root_rail = rails.get(supplies.root(analysis.rails[0]))
    source = supplies.source(analysis.rails[0])
    if root_rail is None or source is None:
        return False
    for converter in setup.converters:
        in_rail = rails.get(converter.input_rail)
        if (
            converter.output_source == source.id
            and converter.kind != "linear"
            and in_rail is not None
            and in_rail.voltage_v > root_rail.voltage_v
            and converter.output_inductance_h is not None
            and converter.switching_hz is not None
        ):
            return True
    return False


def droop_unmodelled(setup: SimSetup, analysis: PiAcAnalysis) -> tuple[str, list[str]] | None:
    """Why a droop run on ``analysis`` cannot settle: missing regulator or rail-link model, or ``None``."""

    if not analysis.rails:
        return None
    supplies = Supplies(setup)
    root_rail = supplies.root(analysis.rails[0])
    source = supplies.source(analysis.rails[0])
    if not analysis.vrm:
        name = split_ref(source.component)[1] if source and source.component else analysis.rails[0]
        return f"Regulator {name!r} has no ground reference on this rail, so droop cannot run.", (
            [source.component] if source and source.component else []
        )
    ref = f"{setup.bundle.board_id}:{analysis.vrm}"
    item = setup.components.get(ref)
    has_ac = bool(item and item.source != "ignored" and _has_ac(item.model))
    if not has_ac and not _has_averaged_model(setup, supplies, analysis):
        return f"Regulator {analysis.vrm!r} has no output model; add its output impedance or inductor and switching frequency before running droop.", [ref]
    links = supplies.between(analysis.rails)
    adjacency: dict[str, list[str]] = defaultdict(list)
    for link in links:
        if not unknown(setup, link):
            adjacency[link.input_rail].append(link.output_rail)
            adjacency[link.output_rail].append(link.input_rail)
    reached = {root_rail}
    queue = [root_rail]
    while queue:
        here = queue.pop()
        for nxt in adjacency[here]:
            if nxt not in reached:
                reached.add(nxt)
                queue.append(nxt)
    if {load.rail for load in analysis.loads} - reached:
        missing = sorted({part for link in links for part in unknown(setup, link)})
        names = ", ".join(split_ref(part)[1] for part in missing)
        return f"Series link {names} has no model, leaving loads disconnected from the regulator for droop.", missing
    return None


def preflight(setup: SimSetup, analysis: PiAcAnalysis, path: str, rail_nets: dict[str, str], facts: BoardFacts,
              warning: Report) -> None:
    """What the run will assume: loads with no target, sites with no model."""

    untargeted = [load.part for load in analysis.loads if not judged(setup, load)]
    if untargeted:
        warning("load-without-target", f"{path}/loads",
                f"{len(untargeted)} load(s) have no target, so they get curves but no verdict: {', '.join(untargeted[:12])}"
                + ("..." if len(untargeted) > 12 else "."))
    reference = analysis.reference or DEFAULT_REFERENCE
    named = {load.part for load in analysis.loads} | {analysis.vrm or ""} | set(analysis.probes or [])
    modelled = {ref.partition(":")[2] for ref, item in setup.components.items() if item.source != "ignored" and _has_ac(item.model)}
    for rail in analysis.rails:
        net = rail_nets.get(rail)
        if not net:
            continue
        bare = [part for part in sites(facts, net, reference) if part not in named and part not in modelled]
        if bare:
            warning("sites-without-model", f"{path}/rails",
                    f"{len(bare)} site(s) on {net} have no AC model and are left open: {', '.join(bare[:12])}"
                    + ("..." if len(bare) > 12 else "."), *[f"{facts.board_id}:{part}" for part in bare])
    if analysis.vrm and analysis.vrm not in modelled and not _has_averaged_model(setup, Supplies(setup), analysis):
        warning("vrm-without-model", f"{path}/vrm", f"Regulator {analysis.vrm!r} has no AC model; its port is left open.")


def _has_ac(model: Any) -> bool:
    return bool(model is not None and getattr(model, "ac", None) is not None)


def site_list(setup: SimSetup, facts: BoardFacts) -> list[dict[str, Any]]:
    """Per pi-ac analysis, its rails' sites with the board's value for each
    part and the model the setup gives it, for the workspace's Parts tab."""

    rail_nets = {rail.id: split_net(rail.net) for rail in setup.rails}
    out = []
    for analysis in setup.analyses:
        if not isinstance(analysis, PiAcAnalysis):
            continue
        reference = analysis.reference or DEFAULT_REFERENCE
        named = {load.part for load in analysis.loads} | {analysis.vrm or ""} | set(analysis.probes or [])
        parts = []
        for rail in analysis.rails:
            net = rail_nets.get(rail)
            if not net:
                continue
            for part in sites(facts, net, reference):
                if part in named:
                    continue
                item = setup.components.get(f"{facts.board_id}:{part}")
                model = item.model.model_dump(mode="json", exclude_none=True) if item and item.model else None
                info = facts.parts.get(part, {})
                parts.append({"part": part, "rail": rail, "value": info.get("value", ""),
                              "library_ref": info.get("library_ref", ""), "model": model,
                              "source": item.source if item else None})
        regulator = None
        if analysis.vrm:
            item = setup.components.get(f"{facts.board_id}:{analysis.vrm}")
            info = facts.parts.get(analysis.vrm, {})
            regulator = {"part": analysis.vrm, "value": info.get("value", ""), "library_ref": info.get("library_ref", ""),
                         "model": item.model.model_dump(mode="json", exclude_none=True) if item and item.model else None,
                         "source": item.source if item else None,
                         # a converter's output, or where the board's supply enters
                         "kind": "converter" if any(
                             c.output_source in {src.id for src in setup.sources if src.rail in analysis.rails}
                             and split_ref(c.component)[1] == analysis.vrm for c in setup.converters) else "source"}
        out.append({"analysis_id": analysis.id, "rails": analysis.rails, "reference": reference, "sites": parts,
                    "regulator": regulator})
    return out


def split_net(ref: str) -> str:
    return ref.partition(":")[2]
