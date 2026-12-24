"""Edits of the power tree by part and net: what a script or an agent asks for, turned into setup entries.

The canvas does the same with its own model (``power-tree-model.ts``), where an
element may wait unfinished. Here every change is complete or refused, with a
message that says what is missing, so a list of changes applies as a whole.
"""

from __future__ import annotations

import copy
from typing import Annotated, Any, Iterable, Literal, Optional

from pydantic import Field

from app.sim_studio.board_facts import BoardFacts, split_ref
from app.sim_studio.drafting import _slug, rail_voltage
from app.sim_studio.model_base import PositiveFloat, Strict
from app.sim_studio.models import FactSource
from app.sim_studio.power_tree import _Board

ElementKind = Literal["rail", "source", "converter", "load"]
_COLLECTION = {"rail": "rails", "source": "sources", "converter": "converters", "load": "loads"}
#: What a linear regulator has no use for: it passes its output current.
_SWITCHING_ONLY = ("efficiency", "switching_hz", "max_loop_inductance_h", "output_inductance_h", "control_bandwidth_hz")


class TreeChange(Strict):
    """One change. A net is named as on the board (``+3V3``) or by its rail's id."""

    op: Literal["add", "change", "remove"]
    #: ``rail:3v3``, ``load:u7-3v3``: what to change or remove.
    element: Optional[str] = None
    #: What to add.
    kind: Optional[ElementKind] = None
    part: Optional[str] = None
    #: The rail a source feeds or a load draws from, or a rail's own net.
    net: Optional[str] = None
    input_net: Optional[str] = None
    output_net: Optional[str] = None
    type: Optional[Literal["switching", "linear"]] = None
    voltage_v: Optional[PositiveFloat] = None
    #: The part where a supply regulates its rail, or ``output``.
    sense_at: Optional[str] = None
    in_dc_drop: Optional[bool] = None
    source: FactSource = "user"
    note: Optional[Annotated[str, Field(max_length=500)]] = None


class TreeEditError(ValueError):
    """A change that cannot be made as asked."""


def apply(document: dict[str, Any], changes: Iterable[TreeChange], facts: BoardFacts) -> tuple[dict[str, Any], list[str]]:
    """``document`` with ``changes`` made in order, and the elements they left (``kind:id``), the removed ones too."""

    editor = _Editor(copy.deepcopy(document), facts)
    touched = []
    for position, change in enumerate(changes):
        try:
            touched += editor.make(change)
        except TreeEditError as exc:
            raise TreeEditError(f"Change {position + 1} ({change.op} {change.element or change.kind or ''}): {exc}") from None
    return editor.document, list(dict.fromkeys(touched))


def dc_analysis(document: dict[str, Any]) -> dict[str, Any]:
    """The DC drop analysis the tree's rails are solved in, made when there is none."""

    found = next((item for item in document["analyses"] if item["kind"] == "dc-drop"), None)
    if found is None:
        found = {"id": "dc", "kind": "dc-drop", "rails": []}
        document["analyses"].insert(0, found)
    return found


class _Editor:
    def __init__(self, document: dict[str, Any], facts: BoardFacts) -> None:
        self.document, self.facts, self.board = document, facts, _Board(facts)

    def make(self, change: TreeChange) -> list[str]:
        if change.op == "add":
            if change.kind is None:
                raise TreeEditError("say which kind to add: rail, source, converter or load.")
            before = {rail["id"] for rail in self.document["rails"]}
            ident = getattr(self, f"_add_{change.kind}")(change)
            # A rail an element brought with it.
            brought = [f"rail:{rail['id']}" for rail in self.document["rails"] if rail["id"] not in before]
            return [*brought, f"{change.kind}:{ident}"]
        kind, item = self._element(change.element)
        node = f"{kind}:{item['id']}"
        if change.op == "remove":
            self._remove(kind, item)
        else:
            self._change(kind, item, change)
        return [node]

    # ---------------------------------------------------------------- finding

    def _element(self, node: str | None) -> tuple[ElementKind, dict[str, Any]]:
        kind, _, ident = (node or "").replace("/", ":", 1).partition(":")
        kind = next((name for name, collection in _COLLECTION.items() if collection == kind), kind)  # loads/u7, as its facts are keyed
        if not ident:  # an id alone will do when only one element has it
            having = [name for name, collection in _COLLECTION.items() if any(item["id"] == node for item in self.document[collection])]
            if len(having) > 1:
                raise TreeEditError(f"{node} could be {_some(f'{name}:{node}' for name in having)}.")
            kind, ident = (having or [""])[0], node or ""
        if kind not in _COLLECTION:
            raise TreeEditError(f"the tree has no element {node!r}; name one by its id, such as u7-3v3 or load:u7-3v3.")
        items = self.document[_COLLECTION[kind]]
        found = next((item for item in items if item["id"] == ident), None)
        if found is None:
            raise TreeEditError(f"the tree has no {kind} {ident!r}; it has {_some(item['id'] for item in items)}.")
        return kind, found  # type: ignore[return-value]

    def _part(self, name: str | None) -> str:
        """The refdes of a part, given with or without its board."""

        if not name:
            raise TreeEditError("name the part, such as U7.")
        ref = name.removeprefix(f"{self.facts.board_id}:")
        if ref not in self.facts.components:
            raise TreeEditError(f"{ref} is not a part on the board.")
        return ref

    def _net(self, name: str) -> str:
        """The board's name of a net, given in full or by its last part when only one net has it."""

        net = name.removeprefix(f"{self.facts.board_id}:")
        if net in self.facts.nets:
            return net
        alike = sorted(item for item in self.facts.nets if item.rsplit("/", 1)[-1].lower() == net.rsplit("/", 1)[-1].lower())
        if len(alike) == 1:
            return alike[0]
        raise TreeEditError(f"{net} is not a net on the board." if not alike else f"{net} could be {_some(alike)}.")

    def _rail(self, name: str | None, what: str) -> dict[str, Any]:
        """The rail with this id or net, added when its net's name states a voltage."""

        if not name:
            raise TreeEditError(f"name {what}.")
        rails = self.document["rails"]
        if found := next((rail for rail in rails if rail["id"] == name), None):
            return found
        net = self._net(name)
        if found := next((rail for rail in rails if split_ref(rail["net"])[1] == net), None):
            return found
        if rail_voltage(net) is None:
            raise TreeEditError(f"{net} is not a rail yet and its name states no voltage; add it first, with voltage_v.")
        return self._new_rail(net, TreeChange(op="add", kind="rail"))

    # ----------------------------------------------------------------- adding

    def _taken(self, collection: str) -> set[str]:
        return {item["id"] for item in self.document[collection]}

    def _draws(self) -> set[str]:
        """What draws from a rail shares one set of ids."""

        return self._taken("loads") | self._taken("converters")

    def _terminal(self, name: str, positive: list[str], reference: list[str]) -> str:
        ident = _slug(name, self._taken("terminals"))
        self.document["terminals"].append({"id": ident, "positive": positive, "reference": reference})
        return ident

    def _says(self, key: str, change: TreeChange, note: str | None = None) -> None:
        said = change.note or note
        self.document.setdefault("provenance", {})[key] = {"source": change.source, **({"note": said} if said else {})}

    def _new_rail(self, net: str, change: TreeChange) -> dict[str, Any]:
        ident = _slug(net.rsplit("/", 1)[-1].lstrip("+"), self._taken("rails"))
        stated = rail_voltage(net)
        volts = change.voltage_v or stated
        if volts is None:
            raise TreeEditError(f"{net} states no voltage in its name; give voltage_v.")
        rail = {"id": ident, "net": self.facts.net_ref(net), "voltage_v": volts}
        self.document["rails"].append(rail)
        dc_analysis(self.document)["rails"].append(ident)
        key = f"rails/{ident}/voltage_v"
        if change.voltage_v is None:
            self.document.setdefault("provenance", {})[key] = {"source": "project", "note": f"Net name {net}"}
        else:
            self._says(key, change)
        return rail

    def _add_rail(self, change: TreeChange) -> str:
        if not change.net:
            raise TreeEditError("name the rail's net.")
        net = self._net(change.net)
        if any(split_ref(rail["net"])[1] == net for rail in self.document["rails"]):
            raise TreeEditError(f"{net} is already a rail.")
        rail = self._new_rail(net, change)
        self._solve(rail["id"], change.in_dc_drop)
        return rail["id"]

    def _supply_pads(self, part: str, rail: dict[str, Any]) -> list[str]:
        net = split_ref(rail["net"])[1]
        if pads := self.board.on(part, net):
            return pads
        raise TreeEditError(f"{part} has no pad on {net}; it is on {_some({pin.net for pin in self.board.pins.get(part, ()) if pin.net})}.")

    def _output_pads(self, part: str, rail: dict[str, Any]) -> tuple[list[str], bool]:
        """Where a regulator's output meets a rail, and whether that is behind an inductor."""

        net = split_ref(rail["net"])[1]
        if pads := self.board.on(part, net):
            return pads, False
        own = {pin.net for pin in self.board.pins.get(part, ())}
        behind = [self.facts.pin_ref(ref, pad) for ref, pad, other in self.board.series_across(net) if other in own]
        if not behind:
            raise TreeEditError(f"{part} reaches {net} neither directly nor through an inductor.")
        return behind, True

    def _add_source(self, change: TreeChange) -> str:
        part, rail = self._part(change.part), self._rail(change.net, "the net it feeds")
        pads = self._supply_pads(part, rail)
        ident = _slug(f"{part}-{rail['id']}", self._taken("sources"))
        entry = {"id": ident, "rail": rail["id"], "terminal": self._terminal(f"{ident}-in", pads, self.board.ground_pads(part)),
                 "component": f"{self.facts.board_id}:{part}"}
        self.document["sources"].append(entry)
        self._says(f"sources/{ident}/terminal", change)
        self._sense(entry, change)
        return ident

    def _add_load(self, change: TreeChange) -> str:
        part, rail = self._part(change.part), self._rail(change.net, "the net it draws from")
        if any(load["rail"] == rail["id"] and load.get("component") == f"{self.facts.board_id}:{part}" for load in self.document["loads"]):
            raise TreeEditError(f"{part} is already a load on {rail['id']}.")
        pads = self._supply_pads(part, rail)
        ident = _slug(f"{part}-{rail['id']}", self._draws())
        self.document["loads"].append({
            "id": ident, "rail": rail["id"], "terminal": self._terminal(f"{ident}-t", pads, self.board.ground_pads(part)),
            "current_a": 0.0, "distribution": "uniform", "component": f"{self.facts.board_id}:{part}",
        })
        self._says(f"loads/{ident}/terminal", change)
        return ident

    def _add_converter(self, change: TreeChange) -> str:
        part = self._part(change.part)
        into, out = self._rail(change.input_net, "its input_net"), self._rail(change.output_net, "its output_net")
        kind = change.type
        pads, behind_inductor = self._output_pads(part, out)
        if kind is None:
            if not behind_inductor:
                raise TreeEditError(f"{part} is on {out['id']} with no inductor between: say type linear, or switching for a module with its inductor inside.")
            kind = "switching"
        supply, ground = self._supply_pads(part, into), self.board.ground_pads(part)
        ident = _slug(f"{part}-{out['id']}", self._draws())
        output = {"id": _slug(f"{ident}-out", self._taken("sources")), "rail": out["id"], "terminal": self._terminal(f"{ident}-out", pads, ground),
                  "component": f"{self.facts.board_id}:{part}"}
        self.document["sources"].append(output)
        self.document["converters"].append({
            "id": ident, "component": output["component"], "input_rail": into["id"], "input_terminal": self._terminal(f"{ident}-in", supply, ground),
            "output_source": output["id"], "kind": kind,
        })
        self._says(f"converters/{ident}/kind", change)
        self._sense(output, change)
        return ident

    # --------------------------------------------------------------- changing

    def _change(self, kind: ElementKind, item: dict[str, Any], change: TreeChange) -> None:
        before = copy.deepcopy(item)
        asked = {name for name in change.model_fields_set if getattr(change, name) is not None} - {"op", "element", "source", "note"}
        unused = asked - {"rail": {"net", "voltage_v", "in_dc_drop"}, "source": {"part", "net", "sense_at"}, "load": {"part", "net"},
                          "converter": {"part", "input_net", "output_net", "type", "sense_at"}}[kind]
        if unused or not asked:
            raise TreeEditError(f"a {kind} takes no {', '.join(sorted(unused))} here." if unused else "say what to change.")
        if kind == "rail":
            self._change_rail(item, change)
        elif kind == "converter":
            self._change_converter(item, change)
        elif {"part", "net"} & asked:
            part = self._part(change.part or split_ref(item.get("component") or "")[1])
            rail = self._rail(change.net or item["rail"], "its net")
            self._set_terminal(item["terminal"], self._supply_pads(part, rail), self.board.ground_pads(part))
            item |= {"rail": rail["id"], "component": f"{self.facts.board_id}:{part}"}
            self._says(f"{_COLLECTION[kind]}/{item['id']}/terminal", change)
        if kind == "source":
            self._moved_sense(before, item)
            self._sense(item, change)

    def _change_rail(self, rail: dict[str, Any], change: TreeChange) -> None:
        if change.net:
            net = self._net(change.net)
            if any(other is not rail and split_ref(other["net"])[1] == net for other in self.document["rails"]):
                raise TreeEditError(f"{net} is already a rail.")
            if hung := self._on_rail(rail["id"]):
                raise TreeEditError(f"{_some(hung)} hang on its present net; move or remove them first.")
            rail["net"] = self.facts.net_ref(net)
        if change.voltage_v is not None:
            rail["voltage_v"] = change.voltage_v
            rail.pop("inferred", None)
            self._says(f"rails/{rail['id']}/voltage_v", change)
        self._solve(rail["id"], change.in_dc_drop)

    def _change_converter(self, converter: dict[str, Any], change: TreeChange) -> None:
        output = next(source for source in self.document["sources"] if source["id"] == converter["output_source"])
        before = copy.deepcopy(output)
        if change.part or change.input_net or change.output_net:
            part = self._part(change.part or split_ref(converter["component"])[1])
            into = self._rail(change.input_net or converter["input_rail"], "its input_net")
            out = self._rail(change.output_net or output["rail"], "its output_net")
            ground = self.board.ground_pads(part)
            self._set_terminal(converter["input_terminal"], self._supply_pads(part, into), ground)
            self._set_terminal(output["terminal"], self._output_pads(part, out)[0], ground)
            component = f"{self.facts.board_id}:{part}"
            converter |= {"component": component, "input_rail": into["id"]}
            output |= {"component": component, "rail": out["id"]}
            self._says(f"sources/{output['id']}/terminal", change)
        if change.type:
            converter["kind"] = change.type
            self._says(f"converters/{converter['id']}/kind", change)
            for name in _SWITCHING_ONLY if change.type == "linear" else ("quiescent_current_a",):
                converter.pop(name, None)
                self._forget(f"converters/{converter['id']}/{name}")
        self._moved_sense(before, output)
        self._sense(output, change)

    def _set_terminal(self, ident: str, positive: list[str], reference: list[str]) -> None:
        next(item for item in self.document["terminals"] if item["id"] == ident).update(positive=positive, reference=reference)

    def _solve(self, rail: str, wanted: bool | None) -> None:
        """Take a rail into the DC drop run or out of it."""

        if wanted is not None:
            analysis = dc_analysis(self.document)
            analysis["rails"] = [item for item in analysis["rails"] if item != rail] + ([rail] if wanted else [])

    # ------------------------------------------------------- where it regulates

    def _moved_sense(self, before: dict[str, Any], source: dict[str, Any]) -> None:
        """A supply moved to another rail no longer regulates where it did."""

        if source["rail"] != before["rail"] and (old := source.pop("sense_terminal", None)):
            self._drop_terminals(old)
            self._forget(f"sources/{source['id']}/sense_terminal")

    def _sense(self, source: dict[str, Any], change: TreeChange) -> None:
        if not change.sense_at:
            return
        pads = None if change.sense_at.lower() == "output" else self._sense_pads(self._part(change.sense_at), source)
        old, key = source.pop("sense_terminal", None), f"sources/{source['id']}/sense_terminal"
        self._drop_terminals(old)
        self._forget(key)
        if pads:
            source["sense_terminal"] = self._terminal(f"{source['id'].removesuffix('-out')}-sense", *pads)
            self._says(key, change)

    def _sense_pads(self, part: str, source: dict[str, Any]) -> tuple[list[str], list[str]]:
        """A part's pads on the rail and its ground; a divider's upper resistor returns at the lower one."""

        rail = next(rail for rail in self.document["rails"] if rail["id"] == source["rail"])
        net = split_ref(rail["net"])[1]
        positive = self._supply_pads(part, rail)
        if ground := self.board.ground_pads(part):
            return positive, ground
        middles = {pin.net for pin in self.board.pins.get(part, ()) if pin.net != net}
        for middle in middles if len(self.board.pins[part]) == 2 else ():
            for lower in self.board.divider(middle, net)[1]:
                return positive, self.board.ground_pads(lower)
        raise TreeEditError(f"{part} has no ground to sense against; name a part between {net} and ground, or the feedback divider's upper resistor.")

    # --------------------------------------------------------------- removing

    def _on_rail(self, rail: str) -> list[str]:
        outputs = {converter["output_source"] for converter in self.document["converters"]}
        return [
            *(f"source:{item['id']}" for item in self.document["sources"] if item["rail"] == rail and item["id"] not in outputs),
            *(f"converter:{item['id']}" for item in self.document["converters"]
              if item["input_rail"] == rail or any(s["id"] == item["output_source"] and s["rail"] == rail for s in self.document["sources"])),
            *(f"load:{item['id']}" for item in self.document["loads"] if item["rail"] == rail),
        ]

    def _remove(self, kind: ElementKind, item: dict[str, Any]) -> None:
        ident = item["id"]
        if kind == "rail":
            if hung := self._on_rail(ident):
                raise TreeEditError(f"{_some(hung)} hang on it; remove or move them first.")
            self._leave_analyses(ident)
        if kind == "source" and any(converter["output_source"] == ident for converter in self.document["converters"]):
            raise TreeEditError("it is a converter's output; remove the converter.")
        self._take_out(_COLLECTION[kind], ident)
        gone = [item.get("terminal"), item.get("sense_terminal"), item.get("input_terminal")]
        if kind == "converter":
            output = next((source for source in self.document["sources"] if source["id"] == item["output_source"]), None)
            self._take_out("sources", item["output_source"])
            gone += [output.get("terminal"), output.get("sense_terminal")] if output else []
        self._drop_terminals(*gone)

    def _take_out(self, collection: str, ident: str) -> None:
        self.document[collection] = [item for item in self.document[collection] if item["id"] != ident]
        self._forget(f"{collection}/{ident}/", under=True)

    def _forget(self, key: str, under: bool = False) -> None:
        said = self.document.get("provenance") or {}
        self.document["provenance"] = {name: value for name, value in said.items() if not (name.startswith(key) if under else name == key)}

    def _drop_terminals(self, *idents: str | None) -> None:
        """Remove those of ``idents`` that nothing uses any more."""

        used = {source.get(name) for source in self.document["sources"] for name in ("terminal", "sense_terminal")}
        used |= {load["terminal"] for load in self.document["loads"]} | {item["input_terminal"] for item in self.document["converters"]}
        used |= {probe["terminal"] for probe in self.document["probes"]} | {port.get("terminal") for port in self.document.get("ports") or []}
        self.document["terminals"] = [item for item in self.document["terminals"] if item["id"] not in idents or item["id"] in used]

    def _leave_analyses(self, rail: str) -> None:
        """Take a rail out of every analysis; an impedance check of only that rail goes, and what works on it."""

        gone = {item["id"] for item in self.document["analyses"] if item["kind"] == "pi-ac" and item["rails"] == [rail]}
        for item in self.document["analyses"]:
            if item.get("rails"):
                item["rails"] = [name for name in item["rails"] if name != rail]
            if item["kind"] == "pi-ac":
                item["loads"] = [load for load in item["loads"] if load["rail"] != rail]
        self.document["analyses"] = [item for item in self.document["analyses"] if item["id"] not in gone and item.get("impedance") not in gone]


def _some(names: Iterable[str], most: int = 8) -> str:
    listed = sorted(names)
    return (", ".join(listed[:most]) + (f" and {len(listed) - most} more" if len(listed) > most else "")) or "none"
