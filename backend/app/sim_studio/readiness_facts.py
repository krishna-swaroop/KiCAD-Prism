"""The facts a power tree can lack, each as something a person or an agent can fill in.

A ``MissingFact`` names the field (its path and its provenance key), says in
plain words what is missing and why it is needed, and carries the JSON Patch
that enters it: complete except for ``null``, which the answer replaces. The
patches rely on ``prepare`` having created the parents that are not there yet.
"""

from __future__ import annotations

from typing import Any, Iterable, Literal, Mapping, Optional

from pydantic import Field

from app.sim_studio import rail_links, stated_facts
from app.sim_studio.board_facts import BoardFacts, split_ref
from app.sim_studio.model_base import Strict
from app.sim_studio.models import Converter, Load, Rail, SimSetup
from app.sim_studio.pi_validation import DEFAULT_REFERENCE
from app.sim_studio.supply_currents import best_efficiency
from app.sim_studio.tree_names import phrase
from app.sim_studio.tree_validation import escape

QuestionId = Literal["dc-drop", "impedance", "decoupling", "droop", "thermal", "converter-layout", "sign-off"]
#: ``answer``: the question cannot be answered without it. ``verdict``: it runs
#: but nothing is judged. ``accuracy``: the answer is less exact.
Need = Literal["answer", "verdict", "accuracy"]


class PatchOperation(Strict):
    op: Literal["add"]
    path: str
    value: Any


class FactField(Strict):
    """One value to fill in: a ``null`` of this name in the patch."""

    name: str
    meaning: str
    unit: Optional[str] = None
    choices: Optional[list[str]] = None


class NeededFor(Strict):
    question: QuestionId
    need: Need


class MissingFact(Strict):
    key: str
    path: str
    #: The canvas element the fact belongs to: ``rail:3v3``, ``load:u7``, ``converter:u3``, ``source:j1`` or ``board``.
    node: str
    title: str
    message: str
    why: str
    fields: list[FactField]
    patch: list[PatchOperation]
    refs: list[str] = Field(default_factory=list)
    needed_for: list[NeededFor] = Field(default_factory=list)
    #: Values of ``fields`` usual for such a part, for someone to take as ``assumed``; never entered by themselves.
    typical: Optional[dict[str, float]] = None


def _add(path: str, value: Any) -> PatchOperation:
    return PatchOperation(op="add", path=path, value=value)


def _field(name: str, meaning: str, unit: str | None = None, choices: list[str] | None = None) -> FactField:
    return FactField(name=name, meaning=meaning, unit=unit, choices=choices)


SOURCE = _field("source", "Where the value comes from", choices=["user", "datasheet", "measurement", "vendor-tool", "project", "assumed"])
MODEL_SOURCE = _field("source", "Where the model comes from", choices=["component-db", "override", "assumed"])

_NUMBERS: dict[str, tuple[str, str | None, str, str]] = {
    # field: (title, unit, meaning, why)
    "dissipation_w": ("Heat", "W", "Heat the part gives off on this board", "It is the heat source of the thermal run."),
    "max_junction_c": ("Highest junction temperature", "°C", "Highest junction temperature allowed",
                       "Without a limit the part's temperature is shown but not judged."),
    "max_voltage_v": ("Voltage rating", "V", "Rated voltage of the part", "Sign-off compares it with the rail's highest voltage."),
    "max_current_a": ("Current rating", "A", "Rated current of the part", "The DC analysis compares it with the current through the part."),
    "max_ripple_current_a": ("Ripple current rating", "A", "Rated ripple current, RMS",
                             "Sign-off compares it with the ripple current through the capacitor."),
}


class Facts:
    """Builds the missing facts of one setup and remembers which parents they need."""

    def __init__(self, document: Mapping[str, Any], setup: SimSetup, board: BoardFacts, inferred: Mapping[str, Any]) -> None:
        self.document, self.setup, self.board, self.inferred = document, setup, board, inferred
        self._prepare: dict[str, PatchOperation] = {}
        self._net_rail = {rail.net: rail.id for rail in setup.rails}

    def prepare(self) -> list[PatchOperation]:
        """Creates each absent parent once, outermost first."""

        return [self._prepare[path] for path in sorted(self._prepare)]

    # ------------------------------------------------------------ building blocks

    def _parent(self, *tokens: str | int, empty: Any = None) -> str:
        node: Any = self.document
        path = ""
        for token in tokens:
            path += "/" + escape(str(token))
            node = node[token] if isinstance(node, list) else (node or {}).get(token)
            if node is None:
                self._prepare.setdefault(path, _add(path, {} if empty is None else empty))
        return path

    def _provenance(self, key: str, value: Mapping[str, Any] | None = None) -> PatchOperation:
        return _add(f"{self._parent('provenance')}/{escape(key)}", dict(value or {"source": None}))

    def _number(self, parent: str, key: str, node: str, title: str, unit: str | None, meaning: str, why: str,
                message: str, value: float | None = None, refs: Iterable[str] = ()) -> MissingFact:
        name = key.rpartition("/")[2]
        return MissingFact(
            key=key, path=f"{parent}/{name}", node=node, title=title, message=message, why=why,
            fields=[_field(name, meaning, unit), SOURCE], patch=[_add(f"{parent}/{name}", value), self._provenance(key)],
            refs=list(refs),
        )

    def _name(self, collection: str, ident: str) -> str:
        return phrase(self.document, collection, ident)

    def index(self, collection: str, ident: str) -> int:
        return next(i for i, item in enumerate(self.document[collection]) if item["id"] == ident)

    # ------------------------------------------------------------------- rails

    def rail_limit(self, rail: Rail, name: Literal["ripple_pct"]) -> MissingFact:
        parent = self._parent("rails", self.index("rails", rail.id), "limits")
        return self._number(parent, f"rails/{rail.id}/limits/{name}", f"rail:{rail.id}", "Ripple limit", "%",
                            "Largest AC ripple the loads accept, in percent of the rail's voltage",
                            "With a load's current step it sets the target impedance and the allowed droop.",
                            f"{self._name('rails', rail.id)} has no ripple limit.")

    def tolerance(self, rail: Rail) -> MissingFact:
        parent = f"/rails/{self.index('rails', rail.id)}"
        return self._number(parent, f"rails/{rail.id}/tolerance_pct", f"rail:{rail.id}", "Tolerance", "%",
                            "Voltage tolerance of the rail's loads, plus or minus", "The voltage at each load is judged against it.",
                            f"{self._name('rails', rail.id)} has no tolerance.")

    def unnamed_supply(self, note: Mapping[str, Any]) -> MissingFact | None:
        net = next((ref for ref in note["refs"] if split_ref(ref)[1] in self.board.nets), None)
        if net is None or net in self._net_rail:
            return None
        from app.sim_studio.drafting import _slug

        rail = _slug(split_ref(net)[1].rsplit("/", 1)[-1].lstrip("+"), {item.id for item in self.setup.rails})
        key = f"rails/{rail}/voltage_v"
        return MissingFact(
            key=key, path="/rails/-", node="board", title="Voltage of a supply",
            message=f"{split_ref(net)[1]} looks like a supply, but its name states no voltage.",
            why="Without it the supply is not on the power tree.", fields=[_field("voltage_v", "Nominal voltage", "V"), SOURCE],
            patch=[_add("/rails/-", {"id": rail, "net": net, "voltage_v": None}), self._provenance(key)], refs=[net],
        )

    def solve_rail(self, rail: Rail) -> MissingFact | None:
        """The DC drop analysis leaves a complete rail out."""

        position = next((i for i, item in enumerate(self.document["analyses"]) if item["kind"] == "dc-drop"), None)
        if position is None:
            path, value = "/analyses/-", {"id": "dc", "kind": "dc-drop", "rails": [rail.id]}
            ident = "dc"
        else:
            path, value = f"/analyses/{position}/rails/-", rail.id
            ident = self.document["analyses"][position]["id"]
        return MissingFact(
            key=f"analyses/{ident}/rails/{rail.id}", path=path.removesuffix("/-"), node=f"rail:{rail.id}", title="In the DC drop run",
            message=f"The DC drop run leaves out {self._name('rails', rail.id)}.", why="Only the rails it names are solved.", fields=[],
            patch=[_add(path, value)],
        )

    # ------------------------------------------------------- sources and loads

    def _new_ids(self, wanted: Iterable[tuple[str, str]]) -> dict[tuple[str, str], str]:
        from app.sim_studio.drafting import _slug

        taken: dict[str, set[str]] = {}
        out = {}
        for collection, ident in wanted:
            used = taken.setdefault(collection, {item["id"] for item in self.document[collection]})
            out[(collection, ident)] = _slug(ident, used)
        return out

    def _suggested(self, collection: Literal["sources", "loads"], rail: Rail) -> list[PatchOperation]:
        """What the netlist proposes for a rail, as complete operations; empty when it proposes nothing."""

        nets = {item["id"]: item["net"] for item in self.inferred["rails"]}
        found = [item for item in self.inferred[collection] if nets.get(item["rail"]) == rail.net]
        if not found:
            return []
        terminals = {item["id"]: item for item in self.inferred["terminals"]}
        converters = []
        if collection == "sources":
            fed = {item["id"] for item in found}
            have = {item.component for item in self.setup.converters}
            converters = [item for item in self.inferred["converters"] if item["output_source"] in fed
                          and nets[item["input_rail"]] in self._net_rail and item["component"] not in have]
        used = [("terminals", item["terminal"]) for item in found] + [("terminals", item["input_terminal"]) for item in converters]
        ids = self._new_ids(used + [(collection, item["id"]) for item in found] + [("converters", item["id"]) for item in converters])
        patch = [_add("/terminals/-", {**terminals[ident], "id": ids[("terminals", ident)]}) for _, ident in used]
        for item in found:
            patch.append(_add(f"/{collection}/-", {**item, "id": ids[(collection, item["id"])], "rail": rail.id,
                                                   "terminal": ids[("terminals", item["terminal"])]}))
        for item in converters:
            patch.append(_add("/converters/-", {
                **item, "id": ids[("converters", item["id"])], "input_rail": self._net_rail[nets[item["input_rail"]]],
                "input_terminal": ids[("terminals", item["input_terminal"])], "output_source": ids[("sources", item["output_source"])],
            }))
        for kind, items in ((collection, found), ("converters", converters)):
            for item in items:
                for key, value in self.inferred["provenance"].items():
                    if key.startswith(f"{kind}/{item['id']}/"):
                        patch.append(self._provenance(f"{kind}/{ids[(kind, item['id'])]}/{key.rpartition('/')[2]}", value))
        return patch

    def proposed_outputs(self, rail: Rail) -> list[Rail]:
        """Unfed rails of the tree that the netlist feeds from ``rail`` through a converter."""

        nets = {item["id"]: item["net"] for item in self.inferred["rails"]}
        outputs = {item["output_source"] for item in self.inferred["converters"] if nets[item["input_rail"]] == rail.net}
        fed = {nets[item["rail"]] for item in self.inferred["sources"] if item["id"] in outputs}
        sourced = {source.rail for source in self.setup.sources}
        return [item for item in self.setup.rails if item.net in fed and item.id not in sourced]

    def element(self, collection: Literal["sources", "loads"], rail: Rail) -> MissingFact:
        """A rail with nothing that feeds it, or nothing that draws from it."""

        one = collection[:-1]
        what = {"source": "feeds it", "load": "draws current from it"}[one]
        why = {"source": "Current has to enter the rail somewhere.", "load": "Without current there is no drop, no droop and no heat."}[one]
        suggested = self._suggested(collection, rail)
        ident = self._new_ids([(collection, f"{rail.id}-{one}")])[(collection, f"{rail.id}-{one}")]
        terminal = self._new_ids([("terminals", ident)])[("terminals", ident)]
        element = {"id": ident, "rail": rail.id, "terminal": terminal, "component": None}
        if one == "load":
            element |= {"current_a": None, "distribution": "uniform"}
        fields = [
            _field("positive", f"The part's pads on {split_ref(rail.net)[1]}, as main:U1.5"),
            _field("reference", "The part's ground pads, as main:U1.6; an empty list when it has none"), _field("component", "The part, as main:U1"),
            *([_field("current_a", "Its steady current", "A")] if one == "load" else []), SOURCE,
        ]
        key = f"{collection}/{ident}"
        message = f"Nothing on {self._name('rails', rail.id)} {what}."
        return MissingFact(
            key=key, path=f"/{collection}/-", node=f"rail:{rail.id}", title=one.capitalize(),
            message=message + (" The netlist proposes this." if suggested else ""), why=why, fields=[] if suggested else fields,
            patch=suggested or [
                _add("/terminals/-", {"id": terminal, "positive": None, "reference": None}), _add(f"/{collection}/-", element),
                self._provenance(f"{key}/{'current_a' if one == 'load' else 'terminal'}"),
            ],
        )

    def current(self, load: Load) -> MissingFact:
        return self._number(f"/loads/{self.index('loads', load.id)}", f"loads/{load.id}/current_a", f"load:{load.id}", "Current", "A",
                            "Steady current the load draws", "It sets the voltage drop and the load's heat.",
                            f"{self._name('loads', load.id)} has no current.")

    def step(self, load: Load) -> MissingFact:
        path, key = f"/loads/{self.index('loads', load.id)}/step", f"loads/{load.id}/step"
        return MissingFact(
            key=key, path=path, node=f"load:{load.id}", title="Current step", message=f"{self._name('loads', load.id)} has no current step.",
            why="It sets the target impedance, the droop and the worst case.",
            fields=[_field("amplitude_a", "Size of the largest fast change of its current; 0 when it draws steadily", "A"),
                    _field("rise_time_s", "Time the change takes, 10 to 90 %", "s"), SOURCE],
            patch=[_add(path, {"amplitude_a": None, "rise_time_s": None}), self._provenance(key)],
        )

    def input_step(self, converter: Converter) -> MissingFact:
        path, key = f"/converters/{self.index('converters', converter.id)}/input_step", f"converters/{converter.id}/input_step"
        below = self._step_below(converter)
        size = "Size of the largest change of its input current"
        if below:
            size += f"; the loads below step {below[0]:.3g} A together, which is {below[1]:.2g} A here"
        rise = "Time the change takes, 10 to 90 %: about 0.35 over the bandwidth of its control loop"
        return MissingFact(
            key=key, path=path, node=f"converter:{converter.id}", title="Input current step",
            message=f"{self._name('converters', converter.id)} has no input current step.",
            why="It sets the target impedance and the droop of the rail that feeds it.",
            fields=[_field("amplitude_a", size, "A"), _field("rise_time_s", rise, "s"), SOURCE],
            patch=[_add(path, {"amplitude_a": None, "rise_time_s": None}), self._provenance(key)],
        )

    def _step_below(self, converter: Converter) -> tuple[float, float] | None:
        """The current steps on the converter's output, taken together, there and as its input sees them; None when the tree lacks a fact."""

        rails = {rail.id: rail.voltage_v for rail in self.setup.rails}
        out = next((source.rail for source in self.setup.sources if source.id == converter.output_source), None)
        steps = [load.step for load in self.setup.loads if load.rail == out] + [
            item.input_step for item in self.setup.converters if item.input_rail == out]
        amps = sum(step.amplitude_a for step in steps if step)
        if out not in rails or converter.input_rail not in rails or not amps:
            return None
        if converter.kind == "linear":
            return amps, amps
        efficiency = best_efficiency(converter, rails[converter.input_rail])
        if efficiency is None:
            return None
        return amps, amps * rails[out] / (efficiency * rails[converter.input_rail])

    def efficiency(self, converter: Converter) -> MissingFact:
        return self._number(f"/converters/{self.index('converters', converter.id)}", f"converters/{converter.id}/efficiency",
                            f"converter:{converter.id}", "Efficiency", None, "Efficiency at this load, from 0 to 1; or its curves against output current, one per input voltage: "
                            '[{"input_v": 12, "points": [{"output_a": 0.1, "efficiency": 0.8}, …]}, …]',
                            "It sets the converter's input current and its heat.", f"{self._name('converters', converter.id)} has no efficiency.")

    def switching(self, converter: Converter) -> MissingFact:
        return self._number(f"/converters/{self.index('converters', converter.id)}", f"converters/{converter.id}/switching_hz",
                            f"converter:{converter.id}", "Switching frequency", "Hz", "Switching frequency",
                            "The hot loop is judged at it, and the control loop is laid out from it.", f"{self._name('converters', converter.id)} has no switching frequency.")

    def output_inductance(self, converter: Converter) -> MissingFact:
        return self._number(f"/converters/{self.index('converters', converter.id)}", f"converters/{converter.id}/output_inductance_h",
                            f"converter:{converter.id}", "Output inductor", "H", "Inductance of the output inductor, all phases in parallel",
                            "How fast its current can change sets how the converter holds the rail.",
                            f"{self._name('converters', converter.id)} has no output inductance.")

    def control_bandwidth(self, converter: Converter) -> MissingFact:
        return self._number(f"/converters/{self.index('converters', converter.id)}", f"converters/{converter.id}/control_bandwidth_hz",
                            f"converter:{converter.id}", "Control bandwidth", "Hz", "Frequency its control loop crosses over at",
                            "Without it, a tenth of the switching frequency is assumed.", f"{self._name('converters', converter.id)} has no control bandwidth.")

    def output_rating(self, converter: Converter) -> MissingFact:
        return self._number(f"/converters/{self.index('converters', converter.id)}", f"converters/{converter.id}/max_output_current_a",
                            f"converter:{converter.id}", "Output current rating", "A", "Highest output current the converter is rated for",
                            "The current it has to give is compared with it.", f"{self._name('converters', converter.id)} has no output current rating.")

    def ground_pads(self, component: str) -> list[str]:
        board, part = split_ref(component)
        return [f"{board}:{pad}" for pad, net in self.board.pad_nets.items() if net == DEFAULT_REFERENCE and pad.partition(".")[0] == part]

    def return_pins(self, terminal: str, component: str, node: str, message: str, why: str) -> MissingFact:
        """Where the current of a converter's terminal returns: its part's ground pads, proposed when it has any."""

        path = f"/terminals/{self.index('terminals', terminal)}/reference"
        key = f"terminals/{terminal}/reference"
        board, part = split_ref(component)
        pads = self.ground_pads(component)
        meaning = f"{part}'s ground pads, as {board}:{part}.3; all on one net"
        return MissingFact(
            key=key, path=path, node=node, title="Return pins", why=why,
            message=message + (" The netlist proposes its ground pads." if pads else ""),
            fields=[] if pads else [_field("reference", meaning), SOURCE],
            patch=[_add(path, pads or None), self._provenance(key, {"source": "project"} if pads else None)], refs=[component],
        )

    # ------------------------------------------------------------------- parts

    def part(self, refs: list[str], name: str, node: str, value: float | None = None) -> MissingFact:
        """One number of one or more like parts (the same value and footprint share a datasheet)."""

        title, unit, meaning, why = _NUMBERS[name]
        patch = []
        for ref in refs:
            patch += [_add(f"{self._parent('part_facts', ref)}/{name}", value), self._provenance(f"part_facts/{ref}/{name}")]
        parts = ", ".join(split_ref(ref)[1] for ref in refs)
        text = self.board.parts.get(split_ref(refs[0])[1], {}).get("value", "")
        return MissingFact(
            key=f"part_facts/{refs[0]}/{name}", path=f"/part_facts/{escape(refs[0])}/{name}", node=node, title=title,
            message=f"{parts}{f' ({text})' if text else ''}: {title.lower()} is not known.", why=why,
            fields=[_field(name, meaning, unit), SOURCE], patch=patch, refs=refs,
        )

    def thermal_model(self, ref: str, node: str) -> MissingFact:
        key = f"part_facts/{ref}/thermal"
        path = f"{self._parent('part_facts', ref)}/thermal"
        return MissingFact(
            key=key, path=path, node=node, title="Thermal model", message=f"{split_ref(ref)[1]} has no thermal resistances.",
            why="Without them the board under the part is computed, but not its junction.",
            fields=[_field("theta_jc_k_per_w", "Junction to case (top)", "K/W"), _field("theta_jb_k_per_w", "Junction to board", "K/W"), SOURCE],
            patch=[_add(path, {"kind": "two-resistor", "theta_jc_k_per_w": None, "theta_jb_k_per_w": None}), self._provenance(key)],
            refs=[ref],
        )

    def body(self, ref: str, node: str) -> MissingFact:
        key = f"part_facts/{ref}/body"
        path = f"{self._parent('part_facts', ref)}/body"
        return MissingFact(
            key=key, path=path, node=node, title="Case size", message=f"{split_ref(ref)[1]} has no 3D model to take its case size from.",
            why="Air cools a small case far better per area than a board.",
            fields=[_field("x_mm", "Case length", "mm"), _field("y_mm", "Case width", "mm"), _field("height_mm", "Height above the board", "mm"), SOURCE],
            patch=[_add(path, {"x_mm": None, "y_mm": None, "height_mm": None}), self._provenance(key)],
            refs=[ref],
        )

    def _model(self, ref: str, kind: str, ac: Mapping[str, Any]) -> PatchOperation:
        before = (self.document["components"].get(ref) or {}).get("model") or {}
        return _add(f"/components/{escape(ref)}", {"source": None, "model": {"kind": kind, **before, "ac": dict(ac)}})

    def capacitor_model(self, refs: list[str], rail: Rail) -> MissingFact:
        info = self.board.parts.get(split_ref(refs[0])[1], {})
        text = info.get("value", "")
        farads = stated_facts.capacitance_f(text)
        ac = {"kind": "rlc", "capacitance_f": farads, "esr_ohm": None, "esl_h": None}
        fields = [_field("esr_ohm", "Series resistance", "ohm"), _field("esl_h", "Series inductance of the part alone", "H"), MODEL_SOURCE]
        if farads is None:
            fields.insert(0, _field("capacitance_f", "Capacitance", "F"))
        parts = ", ".join(split_ref(ref)[1] for ref in refs)
        return MissingFact(
            key=f"components/{refs[0]}/model", path=f"/components/{escape(refs[0])}", node=f"rail:{rail.id}", title="Capacitor model",
            message=f"{parts}{f' ({text})' if text else ''}: no model.", why="A capacitor without a model is left open in the run.",
            fields=fields, patch=[self._model(ref, "capacitor", ac) for ref in refs], refs=refs,
            typical=stated_facts.typical_ceramic(farads, info.get("footprint", "")),
        )

    def derating(self, refs: list[str], rail: Rail) -> MissingFact:
        parts = ", ".join(split_ref(ref)[1] for ref in refs)
        return MissingFact(
            key=f"components/{refs[0]}/model/derating", path=f"/components/{escape(refs[0])}/model/derating", node=f"rail:{rail.id}",
            title="Capacitance under DC bias", message=f"{parts}: the loss of capacitance at the rail's voltage is not known.",
            why="A ceramic capacitor can lose most of its capacitance at its working voltage.",
            fields=[_field("dc_bias", "Points of {v: volts, c_ratio: share of the capacitance left}")],
            patch=[_add(f"/components/{escape(ref)}/model/derating", {"dc_bias": None}) for ref in refs], refs=refs,
        )

    def regulator_model(self, ref: str, node: str) -> MissingFact:
        phase = {"percent": 100.0, "r0_ohm": None, "l_out_h": None, "r_flat_ohm": None, "l_skew_h": None}
        return MissingFact(
            key=f"components/{ref}/model", path=f"/components/{escape(ref)}", node=node, title="Output impedance",
            message=f"{split_ref(ref)[1]} has no output impedance model.", why="Without it the regulator is left open and low frequencies are wrong.",
            fields=[_field("r0_ohm", "Output resistance inside the control loop", "ohm"),
                    _field("l_out_h", "Output inductance above the loop's bandwidth", "H"),
                    _field("r_flat_ohm", "Resistance of the flat part between the two", "ohm"),
                    _field("l_skew_h", "Inductance that shapes the flat part", "H"), MODEL_SOURCE],
            patch=[self._model(ref, "regulator", {"kind": "vrm", "phases": [phase]})], refs=[ref],
        )

    def link_model(self, ref: str, converter: Converter) -> MissingFact:
        part = split_ref(ref)[1]
        value = self.board.parts.get(part, {}).get("value", "")
        body = rail_links.body_h(part, value)
        model = rail_links.model(part, value, stated_facts.resistance_ohm(value), body)
        fields = [_field("resistance_ohm", "Its resistance, warm; a fuse's or a bead's DC resistance", "ohm")]
        if body is None:
            fields.append(_field("inductance_h", "Its inductance", "H"))
        return MissingFact(
            key=f"components/{ref}/model", path=f"/components/{escape(ref)}", node=f"converter:{converter.id}", title="Series resistance",
            message=f"{part}{f' ({value})' if value else ''} joins two rails, and its resistance is not known.",
            why="The voltage behind it, the heat it gives off and the impedance its loads see follow from it.",
            fields=[*fields, MODEL_SOURCE], patch=[_add(f"/components/{escape(ref)}", {"source": None, "model": model})], refs=[ref],
        )

    # ------------------------------------------------------------------- board

    def board_limit(self, name: str) -> MissingFact:
        title, unit, meaning, why = {
            "current_density_a_per_mm2": ("Current density limit", "A/mm²", "Highest current density in copper",
                                          "Without a limit the density is shown but not judged."),
            "via_current_a": ("Via current limit", "A", "Highest current through one via", "Without a limit via currents are shown but not judged."),
            "board_c": ("Board temperature limit", "°C", "Highest board temperature", "Without a limit the board's temperature is shown but not judged."),
        }[name]
        return self._number(self._parent("limits"), f"limits/{name}", "board", title, unit, meaning, why, f"The board has no {title.lower()}.")

    def library(self) -> MissingFact:
        model = {"kind": "capacitor", "ac": {"kind": "rlc", "capacitance_f": None, "esr_ohm": None, "esl_h": None}}
        part = {"id": "cap-1", "part": None, "max_voltage_v": None, "model": model}
        return MissingFact(
            key="library", path="/library", node="board", title="Capacitor library", message="The board has no list of capacitors to choose from.",
            why="Proposals then use only the capacitors already on the board.",
            fields=[_field("part", "Part number"), _field("max_voltage_v", "Rated voltage", "V"), _field("capacitance_f", "Capacitance", "F"),
                    _field("esr_ohm", "Series resistance", "ohm"), _field("esl_h", "Series inductance", "H")],
            patch=[_add("/library", [part])],
        )

    def library_voltage(self, ident: str, position: int) -> MissingFact:
        return self._number(f"/library/{position}", f"library/{ident}/max_voltage_v", "board", "Library part voltage rating", "V", "Rated voltage",
                            "Proposals with the part then say its rating is unknown.", f"Library part {ident} has no voltage rating.")

    def environment(self) -> MissingFact:
        face = {"convection": {"kind": None}}
        return MissingFact(
            key="thermal_environment", path="/thermal_environment", node="board", title="Surroundings",
            message="How heat leaves the board is not known.", why="The board's temperature follows from it.",
            fields=[
                _field("medium", "What surrounds the board", choices=["air", "vacuum"]), _field("ambient_c", "Its temperature", "°C"),
                _field("kind", "How a face loses heat. fixed also needs h_w_per_m2k; natural needs orientation (horizontal, or vertical "
                       "with up: +x, -x, +y or -y); forced needs air_speed_m_per_s and direction (+x, -x, +y or -y); vacuum takes none",
                       choices=["none", "fixed", "natural", "forced"]), SOURCE,
            ],
            patch=[_add("/thermal_environment", {"medium": None, "ambient_c": None, "top": face, "bottom": face}),
                   self._provenance("thermal_environment")],
        )

    def emissivity(self, face: str) -> MissingFact:
        fact = self._number(f"/thermal_environment/{face}", f"thermal_environment/{face}/emissivity", "board", "Surface emissivity", "0–1",
                            "Emissivity of the face: solder mask about 0.9, bare copper about 0.05",
                            "How well the face radiates heat. Without it the thermal run stops.",
                            f"The board's {face} {'have' if face == 'edges' else 'face has'} no emissivity.")
        fact.typical = {"emissivity": stated_facts.SOLDER_MASK_EMISSIVITY}
        return fact
