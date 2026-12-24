"""Checks of the power tree's facts and of the analyses that ask questions of it.

Rails, limits, part facts, the capacitor library, how heat leaves the board,
and the names a ``decoupling``, ``pdn-transient``, ``thermal`` or
``loop-inductance`` analysis uses. What the contract's schema states is
checked when the document is parsed; this is what it only says in words.
"""

from __future__ import annotations

from collections import Counter
from typing import Any, Callable, Iterable

from app.sim_studio.board_facts import BoardFacts, split_pin_ref, split_ref
from app.sim_studio.models import SimSetup
from app.sim_studio.pi_models import (
    DecouplingAnalysis, FaceBoundary, LoopInductanceAnalysis, PdnTransientAnalysis, ThermalAnalysis,
    ThermalEnvironment, ThermalOverTime,
)

Report = Callable[..., None]


def escape(token: str) -> str:
    return token.replace("~", "~0").replace("/", "~1")


def check(setup: SimSetup, facts: BoardFacts, error: Report) -> None:
    for collection in ("ports", "stimuli", "library"):
        counts = Counter(item.id for item in getattr(setup, collection) or [])
        for position, item in enumerate(getattr(setup, collection) or []):
            if counts[item.id] > 1:
                error("duplicate-id", f"/{collection}/{position}/id", f"{collection} id {item.id!r} is used more than once.")
    for position, rail in enumerate(setup.rails):
        limits = rail.limits
        if limits and limits.min_v is not None and limits.max_v is not None and limits.min_v >= limits.max_v:
            error("voltage-order", f"/rails/{position}/limits", f"Rail {rail.id!r}: its lowest voltage is not below its highest.")
    _parts(setup.part_facts or {}, "/part_facts", facts, error)
    for ref, item in (setup.part_facts or {}).items():
        if item.thermal and item.thermal.kind == "pad-resolved":
            for index, group in enumerate(item.thermal.groups):
                _pins(group.pads, f"/part_facts/{escape(ref)}/thermal/groups/{index}/pads", facts, error)
    if setup.thermal_environment:
        _environment(setup.thermal_environment, facts, error)
    _analyses(setup, facts, error)


def _parts(refs: Iterable[str], path: str, facts: BoardFacts, error: Report) -> None:
    for ref in refs:
        board, part = split_ref(ref)
        if board != facts.board_id or part not in facts.components:
            error("unknown-component", f"{path}/{escape(ref)}", f"{ref} is not a component on the board.", ref)


def _pins(refs: Iterable[str], path: str, facts: BoardFacts, error: Report) -> None:
    for index, ref in enumerate(refs):
        board, part, pad = split_pin_ref(ref)
        if board != facts.board_id or f"{part}.{pad}" not in facts.pad_nets:
            error("unknown-pin", f"{path}/{index}", f"{ref} is not a pad on the board.", ref)


def _loses_heat(face: FaceBoundary) -> bool:
    """Whether a face can lose heat. Absent emissivity is the face material's, so it may radiate."""

    convection = face.convection
    moves_air = convection.kind != "none" and not (convection.kind == "fixed" and convection.h_w_per_m2k == 0)
    return moves_air or face.emissivity != 0


def has_heat_path(environment: ThermalEnvironment) -> bool:
    # Edges that are not given are as the top face.
    faces = (environment.top, environment.bottom, environment.edges or environment.top)
    return bool(environment.mounts or environment.attachments) or any(_loses_heat(face) for face in faces)


def _environment(environment: ThermalEnvironment, facts: BoardFacts, error: Report) -> None:
    root = "/thermal_environment"
    for name in ("top", "bottom", "edges"):
        face = getattr(environment, name)
        if face is None:
            continue
        convection = face.convection
        if convection.kind == "natural" and convection.orientation == "vertical" and convection.up is None:
            error("vertical-without-up", f"{root}/{name}/convection/up", "A vertical board needs the board edge that points up.")
        if environment.medium == "vacuum" and convection.kind != "none":
            error("convection-in-vacuum", f"{root}/{name}/convection", "There is no air in vacuum: the face cannot lose heat to it.")
    if not has_heat_path(environment):
        error("no-heat-path", root, "Heat has no way off the board: give it air, radiation, a mount or a heatsink.")
    counts = Counter(mount.id for mount in environment.mounts or [])
    for position, mount in enumerate(environment.mounts or []):
        at = f"{root}/mounts/{position}"
        if counts[mount.id] > 1:
            error("duplicate-id", f"{at}/id", f"Mount id {mount.id!r} is used more than once.")
        region = mount.region
        if not (region.pads or region.components or region.holes or region.polygon):
            error("empty-region", f"{at}/region", f"Mount {mount.id!r} touches nothing: name its screws, pads, parts or outline.")
        _pins(region.pads or [], f"{at}/region/pads", facts, error)
        _parts(region.components or [], f"{at}/region/components", facts, error)
        _parts([hole.component for hole in region.holes or []], f"{at}/region/holes", facts, error)
    for position, sink in enumerate(environment.attachments or []):
        _parts([sink.component], f"{root}/attachments/{position}/component", facts, error)


def _analyses(setup: SimSetup, facts: BoardFacts, error: Report) -> None:
    kinds = {analysis.id: analysis.kind for analysis in setup.analyses}
    names: dict[str, set[str]] = {
        "port": {port.id for port in setup.ports or []},
        "stimulus": {stimulus.id for stimulus in setup.stimuli or []},
        "target": {target.id for target in setup.targets or []},
        "library part": {part.id for part in setup.library or []},
        "converter": {converter.id for converter in setup.converters},
    }

    def known(what: str, ids: Iterable[str] | None, path: str) -> None:
        for index, name in enumerate(ids or []):
            if name not in names[what]:
                error(f"unknown-{what.replace(' ', '-')}", f"{path}/{index}", f"{name!r} is not a {what} of the setup.")

    for position, analysis in enumerate(setup.analyses):
        path = f"/analyses/{position}"
        if isinstance(analysis, (DecouplingAnalysis, PdnTransientAnalysis)) and kinds.get(analysis.impedance) != "pi-ac":
            error("unknown-impedance", f"{path}/impedance",
                  f"Analysis {analysis.id!r} works on {analysis.impedance!r}, which is not an impedance check of the setup.")
        if isinstance(analysis, PdnTransientAnalysis):
            known("stimulus", analysis.stimuli, f"{path}/stimuli")
        elif isinstance(analysis, DecouplingAnalysis):
            _decoupling(analysis, path, names["library part"], known, error)
        elif isinstance(analysis, ThermalAnalysis):
            if analysis.dc is not None and kinds.get(analysis.dc) != "dc-drop":
                error("unknown-dc-drop", f"{path}/dc", f"Analysis {analysis.id!r} names {analysis.dc!r}, which is not a DC drop analysis.")
            if setup.thermal_environment is None:
                error("no-thermal-environment", "/thermal_environment", "The board needs its surroundings: air or vacuum, and how it is cooled.")
            _parts([source.component for source in analysis.heat_sources or []], f"{path}/heat_sources", facts, error)
            if analysis.over_time:
                _over_time(analysis.over_time, setup, f"{path}/over_time", facts, error)
        elif isinstance(analysis, LoopInductanceAnalysis):
            known("converter", analysis.converters, f"{path}/converters")


def _over_time(over_time: ThermalOverTime, setup: SimSetup, path: str, facts: BoardFacts, error: Report) -> None:
    environment = setup.thermal_environment
    mounts = {mount.id for mount in (environment.mounts if environment else None) or []}
    sinks = {sink.component for sink in (environment.attachments if environment else None) or []}
    loads = {load.id for load in setup.loads}
    counts = Counter(phase.id for phase in over_time.phases)
    for position, phase in enumerate(over_time.phases):
        at = f"{path}/phases/{position}"
        if counts[phase.id] > 1:
            error("duplicate-id", f"{at}/id", f"Phase id {phase.id!r} is used more than once.")
        for index, load in enumerate(phase.loads or []):
            if load.load not in loads:
                error("unknown-load", f"{at}/loads/{index}/load", f"{load.load!r} is not a load of the setup.")
        _parts([part.component for part in phase.part_power or []], f"{at}/part_power", facts, error)
        for index, held in enumerate(phase.held or []):
            if (held.mount is None) == (held.component is None):
                error("held-by-one", f"{at}/held/{index}", "Name either a mount or a part with a heatsink, not both.")
            elif held.mount is not None and held.mount not in mounts:
                error("unknown-mount", f"{at}/held/{index}/mount", f"{held.mount!r} is not a mount of the setup.")
            elif held.component is not None and held.component not in sinks:
                error("unknown-heatsink", f"{at}/held/{index}/component", f"{held.component!r} has no heatsink in the setup.")


def _decoupling(analysis: DecouplingAnalysis, path: str, library: set[str], known: Any, error: Report) -> None:
    settings = analysis.settings
    if settings is None:
        return
    for index, change in enumerate(settings.changes or []):
        if change.part is not None and change.part not in library:
            error("unknown-library-part", f"{path}/settings/changes/{index}/part", f"{change.part!r} is not a library part of the setup.")
    optimiser = settings.optimiser
    if optimiser:
        known("library part", optimiser.parts, f"{path}/settings/optimiser/parts")
        if optimiser.objective == "min-violation" and optimiser.count is None:
            error("missing-count", f"{path}/settings/optimiser/count", "Fewest violations needs the number of capacitors allowed.")
