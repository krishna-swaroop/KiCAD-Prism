"""Checks a setup against the board it names (``validate``) and as a power tree (``preflight``).

Each finding is a ``SetupIssue`` with a stable code and a JSON Pointer, so the
setup UI can attach it to the field and a script can act on it.
"""

from __future__ import annotations

from collections import Counter
from typing import Any, Iterable, Mapping

from app.sim_studio import copper_connectivity, model_files, pi_validation, setup_warnings, tree_validation
from app.sim_studio.board_facts import BoardFacts, split_pin_ref, split_ref
from app.sim_studio.copper_connectivity import NetCopper
from app.sim_studio.models import Converter, DcDropAnalysis, PiAcAnalysis, SetupIssue, SimSetup
from app.sim_studio.pi_models import PdnTransientAnalysis
from app.sim_studio.tree_validation import escape as _escape


class _Issues:
    def __init__(self) -> None:
        self.items: list[SetupIssue] = []

    def error(self, code: str, path: str, message: str, *refs: str) -> None:
        self.items.append(SetupIssue(severity="error", code=code, path=path, message=message, refs=list(refs) or None))

    def warning(self, code: str, path: str, message: str, *refs: str) -> None:
        self.items.append(SetupIssue(severity="warning", code=code, path=path, message=message, refs=list(refs) or None))


_COLLECTIONS = ("rails", "terminals", "sources", "loads", "converters", "probes", "analyses")


def _duplicate_ids(setup: SimSetup, issues: _Issues) -> None:
    for collection in _COLLECTIONS:
        items = getattr(setup, collection)
        counts = Counter(item.id for item in items)
        for position, item in enumerate(items):
            if counts[item.id] > 1:
                issues.error("duplicate-id", f"/{collection}/{position}/id", f"{collection} id {item.id!r} is used more than once.")
    converters = {item.id for item in setup.converters}
    for position, load in enumerate(setup.loads):
        if load.id in converters:
            issues.error("duplicate-id", f"/loads/{position}/id", f"A load and a converter share the id {load.id!r}; results could not tell them apart.")


def _board(ref: str, facts: BoardFacts, path: str, issues: _Issues) -> bool:
    board = ref.partition(":")[0]
    if board != facts.board_id:
        issues.error("unknown-board", path, f"{ref} names board {board!r}; this setup's board is {facts.board_id!r}.", ref)
        return False
    return True


def _pin_net(ref: str, facts: BoardFacts, path: str, issues: _Issues) -> str | None:
    if not _board(ref, facts, path, issues):
        return None
    _, refdes, pad = split_pin_ref(ref)
    key = f"{refdes}.{pad}"
    if key not in facts.pad_nets:
        issues.error("unknown-pin", path, f"{ref} is not a pad on the board.", ref)
        return None
    net = facts.pad_nets[key]
    if not net:
        issues.warning("pin-without-net", path, f"{ref} is not connected to any net.", ref)
    return net


def _check_references(setup: SimSetup, facts: BoardFacts, issues: _Issues) -> dict[str, str]:
    """Board references; returns rail id -> net name for the rails that resolve."""

    if setup.bundle.board_id != facts.board_id:
        issues.error("unknown-board", "/bundle/board_id", f"This project's board is {facts.board_id!r}.")
    rail_nets: dict[str, str] = {}
    for position, rail in enumerate(setup.rails):
        path = f"/rails/{position}/net"
        if not _board(rail.net, facts, path, issues):
            continue
        net = split_ref(rail.net)[1]
        if net not in facts.nets:
            issues.error("unknown-net", path, f"{rail.net} is not a net on the board.", rail.net)
            continue
        rail_nets[rail.id] = net
    for ref in setup.components:
        path = f"/components/{_escape(ref)}"
        if _board(ref, facts, path, issues) and split_ref(ref)[1] not in facts.components:
            issues.error("unknown-component", path, f"{ref} is not a component on the board.", ref)
    for collection in ("sources", "loads", "converters"):
        for position, item in enumerate(getattr(setup, collection)):
            ref = item.component
            path = f"/{collection}/{position}/component"
            if ref and _board(ref, facts, path, issues) and split_ref(ref)[1] not in facts.components:
                issues.error("unknown-component", path, f"{ref} is not a component on the board.", ref)
    for ref in setup.materials.slices:
        _board(ref, facts, f"/materials/slices/{_escape(ref)}", issues)
    return rail_nets


def _terminal_nets(setup: SimSetup, facts: BoardFacts, issues: _Issues) -> dict[str, tuple[set[str], set[str]]]:
    """terminal id -> (nets of positive pads, nets of reference pads)."""

    nets: dict[str, tuple[set[str], set[str]]] = {}
    for position, terminal in enumerate(setup.terminals):
        positive: set[str] = set()
        reference: set[str] = set()
        for side, target in (("positive", positive), ("reference", reference)):
            for index, ref in enumerate(getattr(terminal, side)):
                net = _pin_net(ref, facts, f"/terminals/{position}/{side}/{index}", issues)
                if net:
                    target.add(net)
        if len(reference) > 1:
            issues.warning("mixed-reference-nets", f"/terminals/{position}/reference",
                           f"Terminal {terminal.id!r} has reference pads on several nets: {', '.join(sorted(reference))}.")
        if positive & reference:
            issues.error("reference-on-positive-net", f"/terminals/{position}/reference",
                         f"Terminal {terminal.id!r} has reference pads on its own positive net.")
        nets[terminal.id] = (positive, reference)
    return nets


def _on_rail(kind: str, owner: str, path: str, terminal: str, rail: str,
             terminals: dict[str, tuple[set[str], set[str]]], rail_nets: dict[str, str],
             setup: SimSetup, issues: _Issues) -> None:
    rail_ids = {item.id for item in setup.rails}
    if terminal not in terminals and terminal not in {item.id for item in setup.terminals}:
        issues.error("unknown-terminal", f"{path}/{kind}_terminal" if kind in ("input", "sense") else f"{path}/terminal",
                     f"{owner} refers to terminal {terminal!r}, which is not defined.")
        return
    if rail not in rail_ids:
        issues.error("unknown-rail", f"{path}/rail" if kind != "input" else f"{path}/input_rail",
                     f"{owner} refers to rail {rail!r}, which is not defined.")
        return
    net = rail_nets.get(rail)
    positive = terminals.get(terminal, (set(), set()))[0]
    stray = sorted(positive - {net}) if net else []
    if stray:
        issues.error("terminal-not-on-rail", f"{path}",
                     f"{owner}: terminal {terminal!r} has positive pads on {', '.join(stray)}, not on rail {rail!r} ({net}).")


def _loads_at_a_source(setup: SimSetup, issues: _Issues) -> None:
    """A load on the very pins that feed its rail: none of its current crosses the board, so there is nothing to solve."""

    pins = {terminal.id: set(terminal.positive) for terminal in setup.terminals}
    for position, load in enumerate(setup.loads):
        own = pins.get(load.terminal)
        for source in setup.sources:
            if own and source.rail == load.rail and own <= pins.get(source.terminal, set()):
                issues.error("load-on-source-pins", f"/loads/{position}/terminal",
                             f"Load {load.id!r} sits on the pins that feed its rail ({', '.join(sorted(own))}), so its current "
                             "never crosses the board. Put the source on the part that supplies the rail, or remove the load.")


def _efficiency_curves(converter: Converter, position: int, issues: _Issues) -> None:
    """The engine reads curves by rising input voltage and their points by rising current."""

    if not isinstance(converter.efficiency, list):
        return
    path = f"/converters/{position}/efficiency"

    def rising(values: list[float]) -> bool:
        return all(a < b for a, b in zip(values, values[1:]))

    if not rising([curve.input_v for curve in converter.efficiency]):
        issues.error("efficiency-curves-order", path, f"The efficiency curves of {converter.id!r} have to come by rising input voltage, one for each.")
    for index, curve in enumerate(converter.efficiency):
        if not rising([point.output_a for point in curve.points]):
            issues.error("efficiency-curve-order", f"{path}/{index}/points",
                         f"The points of {converter.id!r}'s efficiency curve at {curve.input_v:g} V have to come by rising output current.")


def validate(setup: SimSetup, facts: BoardFacts) -> list[SetupIssue]:
    issues = _Issues()
    _duplicate_ids(setup, issues)
    rail_nets = _check_references(setup, facts, issues)
    terminals = _terminal_nets(setup, facts, issues)
    for collection in ("sources", "loads"):
        for position, item in enumerate(getattr(setup, collection)):
            _on_rail(collection, f"{collection[:-1].capitalize()} {item.id!r}", f"/{collection}/{position}",
                     item.terminal, item.rail, terminals, rail_nets, setup, issues)
    for position, source in enumerate(setup.sources):
        if source.sense_terminal:
            _on_rail("sense", f"Source {source.id!r}", f"/sources/{position}", source.sense_terminal, source.rail, terminals, rail_nets, setup, issues)
    _loads_at_a_source(setup, issues)
    source_ids = {source.id for source in setup.sources}
    for position, converter in enumerate(setup.converters):
        if (converter.kind or "switching") == "switching" and converter.efficiency is None:
            issues.error("missing-efficiency", f"/converters/{position}/efficiency",
                         f"Switching converter {converter.id!r} needs its efficiency.")
        _efficiency_curves(converter, position, issues)
        if converter.output_source not in source_ids:
            issues.error("unknown-source", f"/converters/{position}/output_source",
                         f"Converter {converter.id!r} outputs through {converter.output_source!r}, which is not a source.")
        if converter.control_bandwidth_hz and converter.switching_hz and 2 * converter.control_bandwidth_hz >= converter.switching_hz:
            issues.error("bandwidth-too-high", f"/converters/{position}/control_bandwidth_hz",
                         f"The control loop of {converter.id!r} has to cross over below half its switching frequency.")
        _on_rail("input", f"Converter {converter.id!r}", f"/converters/{position}",
                 converter.input_terminal, converter.input_rail, terminals, rail_nets, setup, issues)
    for position, probe in enumerate(setup.probes):
        if probe.terminal not in terminals:
            issues.error("unknown-terminal", f"/probes/{position}/terminal",
                         f"Probe {probe.id!r} refers to terminal {probe.terminal!r}, which is not defined.")
    _check_analyses(setup, issues)
    for position, analysis in enumerate(setup.analyses):
        if isinstance(analysis, PiAcAnalysis):
            pi_validation.check(setup, analysis, f"/analyses/{position}", rail_nets, facts, issues.error, issues.warning)
    _check_targets(setup, issues)
    tree_validation.check(setup, facts, issues.error)
    return issues.items


def _check_targets(setup: SimSetup, issues: _Issues) -> None:
    targets = setup.targets or []
    counts = Counter(target.id for target in targets)
    for position, target in enumerate(targets):
        if counts[target.id] > 1:
            issues.error("duplicate-id", f"/targets/{position}/id", f"targets id {target.id!r} is used more than once.")
        if target.kind == "mask" and any(b.f_hz <= a.f_hz for a, b in zip(target.points, target.points[1:])):
            issues.error("mask-order", f"/targets/{position}/points", f"Mask {target.id!r} has points out of frequency order.")
        if target.kind == "flat" and target.band and target.band.f_min_hz >= target.band.f_max_hz:
            issues.error("band-order", f"/targets/{position}/band", f"Target {target.id!r} has its band ends reversed.")


def _check_analyses(setup: SimSetup, issues: _Issues) -> None:
    rail_ids = {rail.id for rail in setup.rails}
    for position, analysis in enumerate(setup.analyses):
        path = f"/analyses/{position}"
        # The other kinds name an analysis or the whole board, not rails.
        if not isinstance(analysis, (DcDropAnalysis, PiAcAnalysis)):
            continue
        if not analysis.rails:
            issues.error("analysis-without-rails", f"{path}/rails", f"Analysis {analysis.id!r} solves no rails yet; pick at least one.")
        for index, rail in enumerate(analysis.rails):
            if rail not in rail_ids:
                issues.error("unknown-rail", f"{path}/rails/{index}", f"Analysis {analysis.id!r} solves rail {rail!r}, which is not defined.")
        mesh = analysis.settings.mesh if isinstance(analysis, DcDropAnalysis) and analysis.settings else None
        if mesh and mesh.min_element_um and mesh.max_element_um and mesh.min_element_um > mesh.max_element_um:
            issues.error("mesh-size-order", f"{path}/settings/mesh", "min_element_um is larger than max_element_um.")


def preflight(
    setup: SimSetup, facts: BoardFacts, copper: Mapping[str, NetCopper] | None = None,
) -> list[SetupIssue]:
    """``validate``, then whether each solved rail is a complete power tree."""

    issues = _Issues()
    issues.items.extend(validate(setup, facts))
    _model_files(setup, issues)
    rail_nets = {rail.id: split_ref(rail.net)[1] for rail in setup.rails}
    pi_by_id = {analysis.id: analysis for analysis in setup.analyses if isinstance(analysis, PiAcAnalysis)}
    dc = False
    for position, analysis in enumerate(setup.analyses):
        if isinstance(analysis, PiAcAnalysis):
            pi_validation.preflight(setup, analysis, f"/analyses/{position}", rail_nets, facts, issues.warning)
        elif isinstance(analysis, PdnTransientAnalysis):
            impedance = pi_by_id.get(analysis.impedance)
            if impedance is not None and (problem := pi_validation.droop_unmodelled(setup, impedance)):
                issues.warning("regulator-unmodelled", f"/analyses/{position}/impedance", problem[0], *problem[1])
        elif isinstance(analysis, DcDropAnalysis):
            dc = True
            _power_tree(setup, analysis.id, analysis.rails, f"/analyses/{position}", issues)
    if dc:
        dc_pos = next(pos for pos, analysis in enumerate(setup.analyses) if isinstance(analysis, DcDropAnalysis))
        expected = copper_connectivity.nets_to_check(setup, facts)
        if copper:
            found = copper_connectivity.disconnected(setup, facts, copper)
            for group in copper_connectivity.group_disconnected(setup, found):
                issues.error("disconnected-copper", f"/analyses/{dc_pos}/rails", group.message, *group.refs)
            unchecked = sorted(expected - set(copper))
            if unchecked:
                shown = ", ".join(net.rsplit("/", 1)[-1] for net in unchecked[:4])
                if len(unchecked) > 4:
                    shown += f" and {len(unchecked) - 4} more"
                issues.warning(
                    "connectivity-not-checked",
                    "/analyses",
                    f"Copper connectivity was not checked on {shown}; "
                    "the engine checks those nets when it meshes the board.",
                )
        else:
            issues.warning("connectivity-not-checked", "/analyses",
                           "Copper connectivity from loads to sources is checked when the engine meshes the board; "
                           "this preflight checks nets and the power tree only.")
    for item in setup_warnings.check(setup, facts, copper=None):
        issues.warning(item.code, _warning_path(setup, item), item.message)
    return issues.items


def _warning_path(setup: SimSetup, warning: setup_warnings.SetupWarning) -> str:
    kind, _, ident = warning.node.partition(":")
    collection = {"rail": "rails", "load": "loads", "converter": "converters", "source": "sources"}.get(kind)
    if collection:
        index = next((pos for pos, item in enumerate(getattr(setup, collection)) if item.id == ident), None)
        if index is not None:
            return f"/{collection}/{index}"
    return "/analyses"


def _model_files(setup: SimSetup, issues: _Issues) -> None:
    """Every file a model reads is uploaded and pinned, each name to one file."""

    document = setup.document()
    for owner, name in model_files.unpinned(document):
        # The owner's path holds a component reference or a list position; neither needs escaping.
        issues.error("model-file-unpinned", owner, f"{owner.rpartition('/')[2]}: its model reads {name!r}, which has no uploaded file.")
    try:
        model_files.pins(document)
    except ValueError as exc:
        issues.error("model-file-conflict", "/components", str(exc))


def _power_tree(setup: SimSetup, analysis_id: str, rails: Iterable[str], path: str, issues: _Issues) -> None:
    solved = set(rails)
    for rail in sorted(solved):
        sources = [source for source in setup.sources if source.rail == rail]
        # A converter fed from the rail draws from it like a load.
        loads = [load for load in setup.loads if load.rail == rail] + [
            converter for converter in setup.converters if converter.input_rail == rail
        ]
        if not sources:
            issues.error("rail-without-source", path, f"{analysis_id}: rail {rail!r} has no source.")
        if not loads:
            issues.warning("rail-without-load", path, f"{analysis_id}: rail {rail!r} has no load, so no current flows on it.")
        if len(sources) > 1:
            issues.warning("parallel-sources", path, f"{analysis_id}: rail {rail!r} has {len(sources)} sources; they share the load by copper resistance alone.")
    by_output = {converter.output_source: converter for converter in setup.converters}
    for source in setup.sources:
        converter = by_output.get(source.id)
        if source.rail in solved and converter and converter.input_rail not in solved:
            issues.warning("converter-input-not-solved", path,
                           f"{analysis_id}: converter {converter.id!r} feeds {source.rail!r} from {converter.input_rail!r}, "
                           f"which this analysis does not solve; its input current is not modelled.")


#: Where a problem only touches some kinds of analysis: path prefix, codes (all when empty), the kinds.
_ONLY_FOR: tuple[tuple[str, frozenset[str], frozenset[str]], ...] = (
    ("/converters/", frozenset({"missing-efficiency", "efficiency-curves-order", "efficiency-curve-order"}), frozenset({"dc-drop", "thermal"})),
    ("/thermal_environment", frozenset(), frozenset({"thermal"})),
    ("/part_facts/", frozenset(), frozenset({"thermal"})),
    ("/library/", frozenset(), frozenset({"decoupling"})),
    ("/targets/", frozenset(), frozenset({"pi-ac", "decoupling"})),
    ("/stimuli/", frozenset(), frozenset({"pdn-transient"})),
    ("/ports/", frozenset(), frozenset({"dc-drop"})),
)


def concerning(setup: SimSetup, analysis_id: str, items: Iterable[SetupIssue]) -> list[SetupIssue]:
    """The issues that touch one analysis: its own, those of the analysis it names, and the tree's.

    The analyses are derived together, so a gap that only the thermal run
    minds must not stop a DC drop run.
    """

    by_id = {analysis.id: analysis for analysis in setup.analyses}
    kinds, positions = set(), set()
    names: list[str | None] = [analysis_id]
    while names:
        analysis = by_id.get(names.pop() or "")
        if analysis is None or analysis.kind in kinds:
            continue
        kinds.add(analysis.kind)
        positions.add(next(index for index, item in enumerate(setup.analyses) if item is analysis))
        names += [getattr(analysis, "impedance", None), getattr(analysis, "dc", None)]

    def touches(item: SetupIssue) -> bool:
        head = item.path.split("/")
        if len(head) > 2 and head[1] == "analyses":
            return int(head[2]) in positions
        return all(kinds & needing for prefix, codes, needing in _ONLY_FOR
                   if item.path.startswith(prefix) and (not codes or item.code in codes))

    return [item for item in items if touches(item)]


def report(stage: str, setup_sha256: str, items: list[SetupIssue]) -> dict[str, Any]:
    return {
        "schema": "prism.sim.setup-report",
        "version": "a0",
        "stage": stage,
        "setup_sha256": setup_sha256,
        "ok": not any(item.severity == "error" for item in items),
        "issues": [item.model_dump(mode="json", exclude_none=True) for item in items],
    }
