"""What each analysis of a setup depends on, as flat facts, and what changed between two setups.

A stored result answers for the setup it froze. :func:`facts_of` lists the
facts one analysis reads, keyed like provenance (``loads/u7/current_a``), so a
run is out of date exactly when one of them differs, and an edit the analysis
never reads (a name, another rail's capacitor) leaves it standing. It works on
the stored documents, not on models: a run may be older than the contract.
"""

from __future__ import annotations

from typing import Any, Callable, Iterable, Mapping, Optional

from app.sim_studio.board_facts import BoardFacts, split_ref
from app.sim_studio.tree_names import element_name, rail_name

Document = Mapping[str, Any]
Facts = dict[str, Any]

_AC_LIMITS = ("limits/ripple_pct",)
_BAND = ("tolerance_pct", "limits/min_v", "limits/max_v")
_CONVERTER = ("component", "input_rail", "output_source", "kind", "efficiency", "quiescent_current_a")


def analysis_of(document: Document, analysis_id: str) -> Optional[Mapping[str, Any]]:
    return next((item for item in document.get("analyses") or [] if item.get("id") == analysis_id), None)


def _value(item: Mapping[str, Any], path: str) -> Any:
    node: Any = item
    for token in path.split("/"):
        node = node.get(token) if isinstance(node, Mapping) else None
    return node


class _Reader:
    def __init__(self, document: Document, board: BoardFacts | None) -> None:
        self.document, self.board = document, board
        self.out: Facts = {}
        self.rails = {item["id"]: item for item in document.get("rails") or []}
        self.sources = {item["id"]: item for item in document.get("sources") or []}
        self.terminals = {item["id"]: item for item in document.get("terminals") or []}

    def put(self, key: str, value: Any) -> None:
        if value is not None:
            self.out[key] = value

    def take(self, collection: str, item: Mapping[str, Any], paths: Iterable[str]) -> None:
        for path in paths:
            self.put(f"{collection}/{item['id']}/{path}", _value(item, path))

    def pins(self, terminal: Any) -> Any:
        found = self.terminals.get(terminal)
        return {side: sorted(found.get(side) or []) for side in ("positive", "reference")} if found else terminal

    def below(self, rails: Iterable[str]) -> list[str]:
        """``rails`` and every rail fed from them, whose currents they carry."""

        queue: list[str] = list(rails)
        seen: dict[str, None] = {}
        while queue:
            here = queue.pop(0)
            if here in seen:
                continue
            seen[here] = None
            queue += [
                self.sources[item["output_source"]]["rail"] for item in self.document.get("converters") or []
                if item["input_rail"] == here and item["output_source"] in self.sources
            ]
        return list(seen)

    def parts_on(self, nets: set[str], named: set[str]) -> Callable[[str], bool]:
        """Whether a component reference stands on one of ``nets``, or is named; all do when the board is unknown."""

        if self.board is None:
            return lambda _ref: True
        found = {key.partition(".")[0] for key, net in self.board.pad_nets.items() if net in nets} | named
        return lambda ref: split_ref(ref)[1] in found

    # ------------------------------------------------------------ building blocks

    def common(self, analysis: Mapping[str, Any]) -> None:
        self.put("board_id", _value(self.document, "bundle/board_id"))
        self.put("materials", self.document.get("materials"))
        self.put(f"analyses/{analysis['id']}/settings", analysis.get("settings") or None)

    def currents(self, rails: Iterable[str], *, switching: bool = False) -> None:
        """What draws from ``rails`` and from the rails below them."""

        reached = set(self.below(rails))
        for ident in reached & set(self.rails):
            self.take("rails", self.rails[ident], ("voltage_v",))
        for load in self.document.get("loads") or []:
            if load["rail"] in reached:
                self.take("loads", load, ("rail", "current_a"))
        for converter in self.document.get("converters") or []:
            if converter["input_rail"] in reached:
                self.take("converters", converter, (*_CONVERTER, *(("switching_hz",) if switching else ())))

    # ------------------------------------------------------------------- kinds

    def dc_drop(self, analysis: Mapping[str, Any]) -> None:
        self.common(analysis)
        solved = set(analysis.get("rails") or [])
        self.put(f"analyses/{analysis['id']}/rails", sorted(solved))
        for ident in solved & set(self.rails):
            self.take("rails", self.rails[ident], ("net", "voltage_v", "limits/dc_drop_pct", *_BAND))
        self.currents(solved)
        for source in self.sources.values():
            if source["rail"] in solved:
                self.put(f"sources/{source['id']}/pins", self.pins(source["terminal"]))
                self.put(f"sources/{source['id']}/sense", self.pins(source.get("sense_terminal")))
        for load in self.document.get("loads") or []:
            if load["rail"] in solved:
                self.put(f"loads/{load['id']}/pins", self.pins(load["terminal"]))
        for converter in self.document.get("converters") or []:
            if converter["input_rail"] in solved:
                self.put(f"converters/{converter['id']}/pins", self.pins(converter["input_terminal"]))
            elif _value(self.sources.get(converter["output_source"], {}), "rail") in solved:
                self.take("converters", converter, _CONVERTER)
        self._current_ratings()
        for name in ("current_density_a_per_mm2", "via_current_a"):
            self.put(f"limits/{name}", _value(self.document, f"limits/{name}"))
        ports = {port["id"]: port for port in self.document.get("ports") or []}
        for ident in analysis.get("ports") or []:
            self.put(f"ports/{ident}", ports.get(ident, ident))
        nets = {split_ref(self.rails[ident]["net"])[1] for ident in solved & set(self.rails)}
        here = self.parts_on(nets, set())
        for ref, item in (self.document.get("components") or {}).items():
            if here(ref):
                self.put(f"components/{ref}/dc", _value(item, "model/dc"))
                self._joined(ref, item)

    def _joined(self, ref: str, item: Mapping[str, Any]) -> None:
        """The model of a part that joins two rails, which a direct current passes too."""

        if _value(item, "model/ac/kind") == "series":
            self.put(f"components/{ref}/model/series", _value(item, "model/ac"))

    def _current_ratings(self) -> None:
        for converter in self.document.get("converters") or []:
            self.take("converters", converter, ("max_output_current_a",))
        for ref, item in (self.document.get("part_facts") or {}).items():
            self.put(f"part_facts/{ref}/max_current_a", item.get("max_current_a"))

    def impedance(self, analysis: Mapping[str, Any]) -> None:
        self.common(analysis)
        own = f"analyses/{analysis['id']}"
        rails = [self.rails[ident] for ident in analysis.get("rails") or [] if ident in self.rails]
        for rail in rails:
            self.take("rails", rail, ("net", "voltage_v", *_AC_LIMITS))
        for name in ("reference", "vrm"):
            self.put(f"{own}/{name}", analysis.get(name))
        self.put(f"{own}/vrm_terminal", self.pins(analysis.get("vrm_terminal")))
        self.put(f"{own}/probes", sorted(analysis.get("probes") or []) or None)
        targets = {target["id"]: target for target in self.document.get("targets") or []}
        named = {name.rpartition(":")[2] for name in [*(analysis.get("probes") or []), analysis.get("vrm") or ""] if name}
        for load in analysis.get("loads") or []:
            named.add(load["part"])
            self.put(f"{own}/loads/{load['id']}", {"part": load["part"], "rail": load["rail"]})
            if load.get("target"):
                self.put(f"targets/{load['target']}", targets.get(load["target"], load["target"]))
        ids = {rail["id"] for rail in rails}
        for load in self.document.get("loads") or []:
            # The engine takes a port's step from the tree's load on the same part and rail.
            if load["rail"] in ids and load.get("component") and split_ref(load["component"])[1] in named:
                self.take("loads", load, ("step",))
        for converter in self.document.get("converters") or []:
            if converter["input_rail"] in ids and split_ref(converter["component"])[1] in named:
                self.take("converters", converter, ("input_step",))
        if not analysis.get("vrm"):
            for source in self.sources.values():
                if source["rail"] in ids:
                    self.put(f"sources/{source['id']}/pins", self.pins(source["terminal"]))
                    self.take("sources", source, ("component",))
        for source in self.sources.values():
            if source["rail"] in ids:
                self.put(f"sources/{source['id']}/sense", self.pins(source.get("sense_terminal")))
        for converter in self.document.get("converters") or []:
            if _value(self.sources.get(converter["output_source"], {}), "rail") in ids:
                self.take("converters", converter, ("output_source", "input_rail", "kind", "switching_hz", "output_inductance_h", "control_bandwidth_hz"))
                self.take("rails", self.rails.get(converter["input_rail"], {"id": converter["input_rail"]}), ("voltage_v",))
        self._models(self.parts_on({split_ref(rail["net"])[1] for rail in rails}, named))

    def _impedance_named(self, analysis: Mapping[str, Any]) -> list[str]:
        """The facts of the impedance check an analysis works on; the rails it covers."""

        check = analysis_of(self.document, analysis.get("impedance") or "")
        self.put(f"analyses/{analysis['id']}/impedance", analysis.get("impedance"))
        if check is None:
            return []
        self.impedance(check)
        return list(check.get("rails") or [])

    def decoupling(self, analysis: Mapping[str, Any]) -> None:
        self._impedance_named(analysis)
        self.put(f"analyses/{analysis['id']}/settings", analysis.get("settings") or None)
        for part in self.document.get("library") or []:
            self.take("library", part, [name for name in part if name != "id"])

    def droop(self, analysis: Mapping[str, Any]) -> None:
        rails = self._impedance_named(analysis)
        self.put(f"analyses/{analysis['id']}/settings", analysis.get("settings") or None)
        for ident in rails:
            if ident in self.rails:
                self.take("rails", self.rails[ident], _BAND)
        self.currents(rails, switching=True)
        waveforms = {item["id"]: item for item in self.document.get("stimuli") or []}
        for name in analysis.get("stimuli") or []:
            self.put(f"stimuli/{name}", waveforms.get(name, name))
        here = self.parts_on({split_ref(self.rails[ident]["net"])[1] for ident in rails if ident in self.rails}, set())
        for ref, item in (self.document.get("part_facts") or {}).items():
            if here(ref):
                self.put(f"part_facts/{ref}/max_ripple_current_a", item.get("max_ripple_current_a"))

    def thermal(self, analysis: Mapping[str, Any]) -> None:
        dc = analysis_of(self.document, analysis.get("dc") or "")
        if dc is not None:
            self.dc_drop(dc)
        self.common(analysis)
        for name in ("heat_sources", "over_time"):
            self.put(f"analyses/{analysis['id']}/{name}", analysis.get(name) or None)
        # A part's heat comes from its load power or its converter's loss, on any rail.
        self.currents(self.rails)
        self._current_ratings()
        for ref, item in (self.document.get("components") or {}).items():
            self._joined(ref, item)
        for load in self.document.get("loads") or []:
            self.take("loads", load, ("component",))
        for name, value in (self.document.get("thermal_environment") or {}).items():
            self.put(f"thermal_environment/{name}", value)
        self.put("limits/board_c", _value(self.document, "limits/board_c"))
        for ref, item in (self.document.get("part_facts") or {}).items():
            for name in ("dissipation_w", "thermal", "body", "emissivity", "heat_capacity_j_per_k", "max_junction_c", "max_case_c"):
                self.put(f"part_facts/{ref}/{name}", item.get(name))

    def loops(self, analysis: Mapping[str, Any]) -> None:
        """Each converter's loop: its part and nets, how fast it switches, and the capacitors that can carry it."""

        self.common(analysis)
        own = f"analyses/{analysis['id']}"
        for name in ("region", "frequencies", "switching_frequency_hz"):
            self.put(f"{own}/{name}", analysis.get(name))
        named = set(analysis.get("converters") or [])
        self.put(f"{own}/converters", sorted(named))
        nets: set[str] = set()
        parts: set[str] = set()
        for converter in self.document.get("converters") or []:
            if converter["id"] not in named:
                continue
            self.take("converters", converter, ("component", "kind", "input_rail", "output_source", "switching_hz", "max_loop_inductance_h"))
            self.put(f"converters/{converter['id']}/pins", self.pins(converter["input_terminal"]))
            parts.add(split_ref(converter["component"])[1])
            source = self.sources.get(converter["output_source"]) or {}
            if source:
                self.put(f"sources/{source['id']}/pins", self.pins(source["terminal"]))
            for ident in (converter["input_rail"], source.get("rail")):
                if ident in self.rails:
                    # The voltage is the bias on the loop's capacitors.
                    self.take("rails", self.rails[ident], ("net", "voltage_v"))
                    nets.add(split_ref(self.rails[ident]["net"])[1])
        self._models(self.parts_on(nets, parts))

    def _models(self, here: Callable[[str], bool]) -> None:
        for ref, item in (self.document.get("components") or {}).items():
            if not here(ref):
                continue
            model = item.get("model") or {}
            kept = {name: model[name] for name in ("ac", "derating", "file_sha256") if model.get(name)}
            if item.get("source") == "ignored":
                kept["ignored"] = True
            self.put(f"components/{ref}/model", kept or None)


_KINDS: dict[str, Callable[[_Reader, Mapping[str, Any]], None]] = {
    "dc-drop": _Reader.dc_drop, "pi-ac": _Reader.impedance, "decoupling": _Reader.decoupling,
    "pdn-transient": _Reader.droop, "thermal": _Reader.thermal, "loop-inductance": _Reader.loops,
}


def facts_of(document: Document, analysis_id: str, board: BoardFacts | None = None) -> Facts | None:
    """The facts ``analysis_id`` reads from ``document``; ``None`` when the setup does not have it."""

    analysis = analysis_of(document, analysis_id)
    kind = _KINDS.get(str(analysis.get("kind"))) if analysis else None
    if analysis is None or kind is None:
        return None
    reader = _Reader(document, board)
    kind(reader, analysis)
    return reader.out


def changed(before: Facts | None, now: Facts | None) -> list[str]:
    """The keys whose value differs; every key when one side does not have the analysis."""

    before, now = before or {}, now or {}
    return sorted(key for key in before.keys() | now.keys() if before.get(key) != now.get(key))


def rests_on(facts: Facts, key: str) -> bool:
    """Whether a provenance ``key`` names one of ``facts``, or a part of one."""

    return any(own == key or own.startswith(f"{key}/") or key.startswith(f"{own}/") for own in facts)


_FIELDS = {
    "voltage_v": "voltage", "tolerance_pct": "tolerance", "limits/ripple_pct": "ripple limit", "limits/dc_drop_pct": "allowed drop",
    "limits/min_v": "lowest voltage", "limits/max_v": "highest voltage", "current_a": "current", "step": "current step", "input_step": "input current step",
    "efficiency": "efficiency", "quiescent_current_a": "quiescent current", "switching_hz": "switching frequency",
    "max_loop_inductance_h": "loop inductance limit",
    "input_rail": "input rail", "output_source": "output", "net": "net", "pins": "pins", "sense": "sense pins", "kind": "type",
    "model": "model", "model/series": "resistance", "dc": "resistance", "dissipation_w": "heat", "thermal": "thermal model", "body": "body size",
    "emissivity": "case emissivity", "heat_capacity_j_per_k": "heat capacity", "over_time": "phases", "max_junction_c": "junction limit",
    "max_case_c": "case limit", "max_ripple_current_a": "ripple current rating", "max_voltage_v": "voltage rating",
    "max_current_a": "current rating", "max_output_current_a": "current rating", "output_inductance_h": "output inductor",
    "control_bandwidth_hz": "control bandwidth", "settings": "settings",
    "vrm": "regulator", "vrm_terminal": "regulator pins", "converters": "converters", "frequencies": "frequencies", "component": "part",
}
_OWNERS = {
    "loads": "Load", "sources": "Source", "converters": "Converter", "components": "", "part_facts": "",
    "library": "Library part", "analyses": "", "targets": "Target", "stimuli": "Waveform", "ports": "Port",
}
_WHOLE = {
    "materials": "Materials", "board_id": "Board", "limits/board_c": "Highest board temperature",
    "limits/current_density_a_per_mm2": "Current density limit", "limits/via_current_a": "Via current limit",
    "thermal_environment": "Cooling", "library": "Capacitor library",
}


def label(key: str, document: Mapping[str, Any]) -> str:
    """A fact's key in words: ``loads/u7/current_a`` is "U7 current on +3V3"."""

    if key in _WHOLE:
        return _WHOLE[key]
    collection, _, rest = key.partition("/")
    if collection == "thermal_environment":
        return f"Cooling {rest.replace('_c', '').replace('_', ' ').replace('/', ' ')}"
    ident, _, field = rest.partition("/")
    name = ident.rpartition(":")[2]
    if collection == "analyses" and field.startswith("loads/"):
        return f"{name} load {field.partition('/')[2]}"
    words = _FIELDS.get(field, field.replace("_", " ").replace("/", " "))
    if collection == "rails":
        return f"{rail_name(document, ident)} {words}"
    if named := element_name(document, collection, ident):
        return f"{named[0]} {words}" + (f" on {named[1]}" if named[1] else "")
    return " ".join(word for word in (_OWNERS.get(collection, collection), name, words) if word)
