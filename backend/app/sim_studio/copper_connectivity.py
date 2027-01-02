"""Copper connectivity of a setup's DC rails and return nets, from the design bundle.

Uses ``prism-kicad layout route-topology`` on ``materialization/board.kmpack``
when the revision's board stage is built and the CLI is installed. Results are
cached per bundle revision and net set; when no materialized board or CLI is
available, checks skip gracefully rather than blocking readiness.
"""

from __future__ import annotations

import logging
import re
import threading
from collections import OrderedDict, defaultdict
from dataclasses import dataclass
from typing import Any, Iterable, Mapping, Sequence

from app.sim_studio.board_facts import BoardFacts, split_pin_ref, split_ref
from app.sim_studio.models import SimSetup

logger = logging.getLogger(__name__)

_CACHE_SIZE = 32
_CACHE_LOCK = threading.Lock()
_CACHE: "OrderedDict[tuple[str, frozenset[str]], dict[str, NetCopper]]" = OrderedDict()


@dataclass(frozen=True)
class NetCopper:
    """Connected copper clusters of one net, as ``route-topology`` reports them.

    Every pad not listed in ``islands`` and not in ``missing_pads`` lies on the
    main cluster (``"main"``). Each entry of ``islands`` is a separate island.
    """

    islands: tuple[frozenset[str], ...] = ()
    missing_pads: frozenset[str] = frozenset()

    def cluster(self, pad: str) -> int | str | None:
        if pad in self.missing_pads:
            return None
        for index, members in enumerate(self.islands):
            if pad in members:
                return index
        return "main"


@dataclass(frozen=True)
class DisconnectedLoad:
    """A load or converter input whose supply or return pads share no copper with a source."""

    kind: str  # "load" | "converter"
    id: str
    component: str
    terminal_id: str
    rail_id: str
    net: str
    side: str  # "supply" | "return"
    pads: tuple[str, ...]


@dataclass(frozen=True)
class DisconnectedGroup:
    """One or more disconnected loads grouped into a single readiness or preflight finding."""

    key: str
    node: str
    nodes: tuple[str, ...]
    fact_key: str
    message: str
    refs: tuple[str, ...]


_BOARD_COLLAPSE_MIN = 6
_PREVIEW_PARTS = 4


def _natural_key(text: str) -> list[int | str]:
    return [int(token) if token.isdigit() else token.lower() for token in re.split(r"(\d+)", text)]


def _part_label(component: str, fallback: str) -> str:
    return split_ref(component)[1] if ":" in component else (component or fallback)


def _preview(parts: Sequence[str], limit: int = _PREVIEW_PARTS) -> str:
    shown = ", ".join(parts[:limit])
    return f"{shown} +{len(parts) - limit} more" if len(parts) > limit else shown


def _dc_elements(setup: SimSetup) -> list[tuple[str, str, str, str, str]]:
    solved = {rail for analysis in setup.analyses if analysis.kind == "dc-drop" for rail in analysis.rails}
    rails = {rail.id for rail in setup.rails if not solved or rail.id in solved}
    return [
        ("load", load.id, load.component or load.id, load.terminal, load.rail)
        for load in setup.loads if load.rail in rails
    ] + [
        ("converter", converter.id, converter.component, converter.input_terminal, converter.input_rail)
        for converter in setup.converters if converter.input_rail in rails
    ]


def group_disconnected(setup: SimSetup, items: Sequence[DisconnectedLoad]) -> list[DisconnectedGroup]:
    """Group disconnected loads so unrouted boards do not flood readiness or preflight.

    Collapses to one board-level line when most loads are affected, otherwise one
    line per ``(net, side)`` (preserving single-part detail when a group has one item).
    """

    if not items:
        return []
    total = len(_dc_elements(setup))
    affected = {(item.kind, item.id) for item in items}
    if len(affected) >= _BOARD_COLLAPSE_MIN and len(affected) * 2 > total:
        parts = sorted({_part_label(item.component, item.id) for item in items}, key=_natural_key)
        nodes = tuple(dict.fromkeys(f"{item.kind}:{item.id}" for item in items))
        return [DisconnectedGroup(
            key="disconnected-copper/board",
            node="board",
            nodes=nodes,
            fact_key="analyses",
            message=f"{len(affected)} of {total} loads not joined by copper ({_preview(parts)})",
            refs=tuple(sorted({item.component for item in items})),
        )]

    by_net_side: dict[tuple[str, str], list[DisconnectedLoad]] = defaultdict(list)
    for item in items:
        by_net_side[(item.net, item.side)].append(item)

    groups: list[DisconnectedGroup] = []
    for (net, side), members in sorted(by_net_side.items(), key=lambda entry: (_natural_key(entry[0][0]), entry[0][1])):
        net_leaf = net.rsplit("/", 1)[-1]
        if len(members) == 1:
            one = members[0]
            part = _part_label(one.component, one.id)
            element_node = f"{one.kind}:{one.id}"
            groups.append(DisconnectedGroup(
                key=f"disconnected-copper/{element_node}/{one.side}",
                node=element_node,
                nodes=(element_node,),
                fact_key=f"terminals/{one.terminal_id}/reference",
                message=f"{part} on {net_leaf}: {one.side} pad not joined by copper",
                refs=(one.component,),
            ))
            continue
        parts = sorted({_part_label(item.component, item.id) for item in members}, key=_natural_key)
        element_nodes = tuple(dict.fromkeys(f"{item.kind}:{item.id}" for item in members))
        rail_ids = {item.rail_id for item in members}
        single_rail = next(iter(rail_ids)) if len(rail_ids) == 1 else None
        node = f"rail:{single_rail}" if single_rail else "board"
        nodes = (node, *element_nodes) if single_rail else element_nodes
        fact_key = f"rails/{single_rail}/net" if single_rail else "analyses"
        groups.append(DisconnectedGroup(
            key=f"disconnected-copper/net/{net}/{side}",
            node=node,
            nodes=nodes,
            fact_key=fact_key,
            message=f"{net_leaf}: {len(members)} {side} pads not joined by copper ({_preview(parts)})",
            refs=tuple(sorted({item.component for item in members})),
        ))
    return groups


def parse_topology(document: Mapping[str, Any]) -> dict[str, NetCopper]:
    """Parse ``prism-kicad layout route-topology`` output into per-net cluster tables."""

    out: dict[str, NetCopper] = {}
    for entry in document.get("nets") or ():
        net = str(entry.get("net") or "")
        if not net:
            continue
        islands = tuple(
            frozenset(str(pad) for pad in (island.get("pads") or ()))
            for island in (entry.get("islands") or ())
        )
        missing = frozenset(
            str(item.get("pad"))
            for item in (entry.get("unrouted") or ())
            if item.get("reason") == "no-pad-on-board" and item.get("pad")
        )
        out[net] = NetCopper(islands=islands, missing_pads=missing)
    return out


def _pad_key(pin_ref: str) -> str:
    _, refdes, pad = split_pin_ref(pin_ref)
    return f"{refdes}.{pad}"


def _pad_net(pin_ref: str, board: BoardFacts) -> str:
    return board.pad_nets.get(_pad_key(pin_ref), "")


def nets_to_check(setup: SimSetup, board: BoardFacts) -> set[str]:
    """Supply and return nets referenced by solved DC rails and their terminals."""

    solved = {rail for analysis in setup.analyses if analysis.kind == "dc-drop" for rail in analysis.rails}
    rails = {rail.id: split_ref(rail.net)[1] for rail in setup.rails if not solved or rail.id in solved}
    terminals = {terminal.id: terminal for terminal in setup.terminals}
    nets: set[str] = set(rails.values())
    for source in setup.sources:
        if source.rail in rails and (term := terminals.get(source.terminal)):
            nets |= {_pad_net(pin, board) for pin in term.reference}
    for load in setup.loads:
        if load.rail in rails and (term := terminals.get(load.terminal)):
            nets |= {_pad_net(pin, board) for pin in term.reference}
    for converter in setup.converters:
        if converter.input_rail in rails and (term := terminals.get(converter.input_terminal)):
            nets |= {_pad_net(pin, board) for pin in term.reference}
    return {net for net in nets if net and net in board.nets}


def disconnected(
    setup: SimSetup,
    board: BoardFacts,
    copper: Mapping[str, NetCopper],
    *,
    skip_return_mismatch: bool = False,
) -> list[DisconnectedLoad]:
    """Loads and converter inputs whose supply or return pads share no copper with any source."""

    if not copper:
        return []
    solved = {rail for analysis in setup.analyses if analysis.kind == "dc-drop" for rail in analysis.rails}
    rails = {rail.id: rail for rail in setup.rails if not solved or rail.id in solved}
    terminals = {terminal.id: terminal for terminal in setup.terminals}

    source_pos_by_rail: dict[str, set[str]] = {}
    source_ref_by_rail_net: dict[tuple[str, str], set[str]] = {}
    source_ref_by_net: dict[str, set[str]] = {}
    rail_ref_nets: dict[str, set[str]] = {}

    for source in setup.sources:
        term = terminals.get(source.terminal)
        if term is None:
            continue
        if source.rail in rails:
            rail_net = split_ref(rails[source.rail].net)[1]
            for pin in term.positive:
                if _pad_net(pin, board) == rail_net:
                    source_pos_by_rail.setdefault(source.rail, set()).add(_pad_key(pin))
        for pin in term.reference:
            net = _pad_net(pin, board)
            if not net:
                continue
            pad = _pad_key(pin)
            source_ref_by_net.setdefault(net, set()).add(pad)
            if source.rail in rails:
                source_ref_by_rail_net.setdefault((source.rail, net), set()).add(pad)
                rail_ref_nets.setdefault(source.rail, set()).add(net)

    found: list[DisconnectedLoad] = []
    elements = _dc_elements(setup)

    for kind, ident, component, terminal_id, rail_id in elements:
        term = terminals.get(terminal_id)
        if term is None:
            continue
        rail_net = split_ref(rails[rail_id].net)[1]
        # Supply side
        src_pos = source_pos_by_rail.get(rail_id)
        net_copper = copper.get(rail_net)
        if src_pos and net_copper is not None:
            load_pos = [_pad_key(pin) for pin in term.positive if _pad_net(pin, board) == rail_net]
            if load_pos:
                src_clusters = {c for pad in src_pos if (c := net_copper.cluster(pad)) is not None}
                load_clusters = {c for pad in load_pos if (c := net_copper.cluster(pad)) is not None}
                if src_clusters and not (src_clusters & load_clusters):
                    found.append(DisconnectedLoad(
                        kind=kind, id=ident, component=component, terminal_id=terminal_id,
                        rail_id=rail_id, net=rail_net, side="supply", pads=tuple(sorted(load_pos)),
                    ))
        # Return side
        ref_by_net: dict[str, list[str]] = {}
        for pin in term.reference:
            net = _pad_net(pin, board)
            if net:
                ref_by_net.setdefault(net, []).append(_pad_key(pin))
        expected_refs = rail_ref_nets.get(rail_id, set())
        for net, load_refs in sorted(ref_by_net.items()):
            if skip_return_mismatch and len(expected_refs) == 1 and net not in expected_refs:
                continue
            net_copper = copper.get(net)
            if net_copper is None:
                continue
            src_refs = source_ref_by_rail_net.get((rail_id, net)) or source_ref_by_net.get(net)
            if not src_refs:
                continue
            src_clusters = {c for pad in src_refs if (c := net_copper.cluster(pad)) is not None}
            load_clusters = {c for pad in load_refs if (c := net_copper.cluster(pad)) is not None}
            if src_clusters and not (src_clusters & load_clusters):
                found.append(DisconnectedLoad(
                    kind=kind, id=ident, component=component, terminal_id=terminal_id,
                    rail_id=rail_id, net=net, side="return", pads=tuple(sorted(load_refs)),
                ))
    return found


def load_for_revision(project_id: str, commit: str | None, nets: Iterable[str]) -> dict[str, NetCopper]:
    """Read copper islands for ``nets`` from the revision's design bundle; empty when unavailable."""

    wanted = frozenset(net for net in nets if net)
    if not wanted:
        return {}
    from app.core.errors import DomainError
    from app.services.design_bundle import cli, reader
    from app.services.layout_review import engine

    if not cli.locate():
        return {}
    try:
        opened = reader.open_revision(project_id, commit or None, queue=False)
        state = opened.readiness([engine.BOARD])[engine.BOARD].state
        if state != "ready" or opened.archive is None:
            return {}
        bundle_key = str(opened.revision_key or opened.bundle_key or opened.archive.path)
        cache_key = (bundle_key, wanted)
        with _CACHE_LOCK:
            cached = _CACHE.get(cache_key)
            if cached is not None:
                _CACHE.move_to_end(cache_key)
                return cached
        bundle = engine.Bundle(opened.archive_file(), opened.revision_key, {})
        # Query exact net names one batch at a time; route-topology supports patterns,
        # so escape nothing and filter by exact net name in parse_topology.
        answer = engine.run(bundle, "route-topology", {"nets": sorted(wanted), "report": ["islands", "unrouted"]})
        parsed = {net: item for net, item in parse_topology(answer.document).items() if net in wanted}
    except (LookupError, OSError, ValueError, RuntimeError, DomainError, cli.CliUnavailable):
        logger.debug("Copper connectivity unavailable for %s@%s", project_id, commit, exc_info=True)
        return {}
    with _CACHE_LOCK:
        _CACHE[cache_key] = parsed
        _CACHE.move_to_end(cache_key)
        while len(_CACHE) > _CACHE_SIZE:
            _CACHE.popitem(last=False)
    return parsed
