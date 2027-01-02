"""Which questions a setup's power tree can answer now, and exactly what it lacks.

One report serves the setup canvas (markers and the list of what is missing)
and a setup agent: apply ``prepare``, then the ``patch`` of each fact with its
``null`` values replaced, through the setup's JSON Patch endpoint, and ask
again. A load current of 0 with a provenance is an answer; one without is a
placeholder. Values marked ``assumed`` are listed for someone to confirm.
"""

from __future__ import annotations

from collections import defaultdict
from typing import Any, Iterable, Iterator, Literal, Mapping, Optional

from pydantic import Field

from app.services.supply.bom_fields import identity_of as part_identity
from app.sim_studio import copper_connectivity, derivation, setup_warnings, validation
from app.sim_studio.board_facts import BoardFacts, split_pin_ref, split_ref
from app.sim_studio.copper_connectivity import NetCopper
from app.sim_studio.model_base import Strict
from app.sim_studio.models import Converter, Load, PiAcAnalysis, Rail, SetupIssue, SimSetup, Source
from app.sim_studio.pi_validation import DEFAULT_REFERENCE, judged, only_regulated, sites, steps
from app.sim_studio.power_tree import _is_connector, _prefix
from app.sim_studio.rail_links import Supplies, joins, unknown
from app.sim_studio.readiness_facts import Facts, MissingFact, Need, NeededFor, PatchOperation, QuestionId
from app.sim_studio.setup_warnings import ConfirmedWarning, SetupWarning
from app.sim_studio.supply_currents import Overload, overloads
from app.sim_studio.tree_names import phrase
from app.sim_studio.tree_validation import has_heat_path

#: ``ready``: nothing it needs is missing. ``partial``: it runs, but something
#: is not judged. ``blocked``: it cannot run. ``off``: it does not apply.
Status = Literal["ready", "partial", "blocked", "off"]

TITLES: dict[QuestionId, str] = {
    "dc-drop": "DC drop", "impedance": "Impedance", "decoupling": "Decoupling", "droop": "Droop", "thermal": "Thermal",
    "converter-layout": "Converter layout", "sign-off": "Sign-off",
}
_KINDS: dict[str, QuestionId] = {
    "dc-drop": "dc-drop", "pi-ac": "impedance", "decoupling": "decoupling", "pdn-transient": "droop", "thermal": "thermal",
    "loop-inductance": "converter-layout",
}
#: Problems the missing facts already say in better words.
_SAID = frozenset({"missing-efficiency", "analysis-without-rails"})
_RANK: dict[str, int] = {"answer": 0, "verdict": 1, "accuracy": 2}


class Subject(Strict):
    """A rail or part a question is about, or the whole board."""

    kind: Literal["rail", "part", "board"]
    id: str
    status: Status
    missing: list[str]
    #: Why the question does not apply, or what it cannot say.
    reason: Optional[str] = None


class Question(Strict):
    question: QuestionId
    title: str
    status: Status
    subjects: list[Subject]
    problems: list[SetupIssue] = Field(default_factory=list)


class SetupReadiness(Strict):
    setup_id: str
    revision: int
    etag: str
    questions: list[Question]
    missing: list[MissingFact]
    #: What the parts ``missing`` names are, by the first of each group: what to look up.
    parts: dict[str, PartName]
    #: Creates the parents the patches of ``missing`` write into; apply it first, in the same request or before.
    prepare: list[PatchOperation]
    #: Provenance keys of values marked ``assumed``.
    unconfirmed: list[str]
    #: Supplies whose loads already draw more than their rating.
    overloads: list[Overload] = Field(default_factory=list)
    #: Pre-run setup checks that look wrong and can be fixed or confirmed once with a note.
    warnings: list[SetupWarning] = Field(default_factory=list)
    #: Warnings that have been confirmed for their current values, with the recorded note.
    confirmed_warnings: list[ConfirmedWarning] = Field(default_factory=list)

    def lacking(self) -> dict[Need, int]:
        """How many facts are missing, by what each is needed for at most."""

        worst = [min((need.need for need in fact.needed_for), key=_RANK.__getitem__) for fact in self.missing]
        return {need: worst.count(need) for need in ("answer", "verdict", "accuracy") if need in worst}


class PartName(Strict):
    value: Optional[str] = None
    part_number: Optional[str] = None
    package: Optional[str] = None
    #: The rail the fact was asked for on.
    rail: Optional[str] = None
    #: How many like parts it stands for.
    count: int = 1


Key = tuple[str, str]


class TreeUpdate(Strict):
    """What an edit of the tree or its facts left behind."""

    setup_id: str
    revision: int
    etag: str
    #: The elements (``load:u7``) or facts (``loads/u7/step``) it wrote or removed.
    changed: list[str]
    questions: dict[QuestionId, Status]
    #: How many facts are still missing, by what they are needed for.
    missing: dict[Need, int]
    problems: list[str]
    #: Supplies whose loads already draw more than their rating.
    overloads: list[str] = Field(default_factory=list)
    #: Pre-run setup warnings.
    warnings: list[str] = Field(default_factory=list)
    #: Facts that could not be entered, by the key they were given at, and why. The others were.
    refused: dict[str, str] = Field(default_factory=dict)


class _Ledger:
    """What each question's subjects lack."""

    def __init__(self) -> None:
        self.facts: dict[str, MissingFact] = {}
        self.needs: dict[QuestionId, dict[Key, dict[str, Need]]] = {question: {} for question in TITLES}
        self.reasons: dict[tuple[QuestionId, Key], str] = {}
        self.off: set[tuple[QuestionId, Key]] = set()

    def subject(self, question: QuestionId, key: Key, reason: str | None = None, off: bool = False) -> None:
        self.needs[question].setdefault(key, {})
        if reason:
            self.reasons[(question, key)] = reason
        if off:
            self.off.add((question, key))

    def ask(self, question: QuestionId, key: Key, need: Need, fact: MissingFact) -> None:
        kept = self.facts.setdefault(fact.key, fact)
        mine = self.needs[question].setdefault(key, {})
        if fact.key not in mine or _RANK[need] < _RANK[mine[fact.key]]:
            mine[fact.key] = need
        known = next((item for item in kept.needed_for if item.question == question), None)
        if known is None:
            kept.needed_for.append(NeededFor(question=question, need=need))
        elif _RANK[need] < _RANK[known.need]:
            known.need = need

    def status(self, question: QuestionId, key: Key) -> Status:
        if (question, key) in self.off:
            return "off"
        needs = self.needs[question][key].values()
        return "blocked" if "answer" in needs else "partial" if "verdict" in needs else "ready"


def _overall(statuses: Iterable[Status], problems: list[SetupIssue]) -> Status:
    asked = {status for status in statuses if status != "off"}
    if problems and asked:
        return "blocked"
    if not asked:
        return "off"
    return asked.pop() if len(asked) == 1 else "partial"


class _Reader:
    def __init__(self, document: Mapping[str, Any], board: BoardFacts, inferred: Mapping[str, Any]) -> None:
        # A setup saved before its analyses were derived reads as if they were.
        self.setup = SimSetup.model_validate(derivation.derive(dict(document), board))
        self.board = board
        self.facts = Facts(document, self.setup, board, inferred)
        self.inferred = inferred
        self.ledger = _Ledger()
        self.provenance = self.setup.provenance or {}
        self.rails = {rail.id: rail for rail in self.setup.rails}
        self.supplies = Supplies(self.setup)
        self.impedance = {
            analysis.id: analysis for analysis in self.setup.analyses if isinstance(analysis, PiAcAnalysis)
        }

    # ----------------------------------------------------------------- helpers

    def loads(self, rail: str) -> list[Load]:
        return [load for load in self.setup.loads if load.rail == rail]

    def drawing(self, rail: str) -> list[Converter]:
        return [converter for converter in self.setup.converters if converter.input_rail == rail]

    def feeding(self, rail: str) -> Iterator[str]:
        """The rail and every rail fed from it, whose currents it carries."""

        seen: set[str] = set()
        queue = [rail]
        while queue:
            here = queue.pop()
            if here in seen:
                continue
            seen.add(here)
            yield here
            outputs = {converter.output_source for converter in self.drawing(here)}
            queue += [source.rail for source in self.setup.sources if source.id in outputs]

    def has_current(self, load: Load) -> bool:
        return load.current_a > 0 or f"loads/{load.id}/current_a" in self.provenance

    def connector(self, ref: str) -> bool:
        part = split_ref(ref)[1]
        return _is_connector(part, self.board.parts.get(part, {}))

    def part_fact(self, ref: str, name: str) -> Any:
        return getattr((self.setup.part_facts or {}).get(ref), name, None)

    # ------------------------------------------------------------ the questions

    def dc_drop(self) -> None:
        ledger, facts = self.ledger, self.facts
        solved = {rail for analysis in self.setup.analyses if analysis.kind == "dc-drop" for rail in analysis.rails}
        for rail in self.setup.rails:
            key = ("rail", rail.id)
            ledger.subject("dc-drop", key)
            source = any(item.rail == rail.id for item in self.setup.sources)
            draws = bool(self.loads(rail.id) or self.drawing(rail.id))
            if not source:
                ledger.ask("dc-drop", key, "answer", facts.element("sources", rail))
            for fact in () if draws else self._what_draws(rail):
                ledger.ask("dc-drop", key, "answer", fact)
            if source and draws and rail.id not in solved:
                ledger.ask("dc-drop", key, "answer", facts.solve_rail(rail))
            for fact in self._currents(rail.id):
                ledger.ask("dc-drop", key, "answer", fact)
            limits = rail.limits
            if rail.tolerance_pct is None and not (limits and (limits.dc_drop_pct is not None or limits.min_v is not None)):
                ledger.ask("dc-drop", key, "verdict", facts.tolerance(rail))
        for link in self.supplies.links:
            for ref in unknown(self.setup, link):
                ledger.ask("dc-drop", ("rail", link.output_rail), "accuracy", facts.link_model(ref, link.converter))
        board = ("board", self.board.board_id)
        ledger.subject("dc-drop", board)
        for name in ("current_density_a_per_mm2", "via_current_a"):
            if getattr(self.setup.limits, name, None) is None:
                ledger.ask("dc-drop", board, "verdict", facts.board_limit(name))
        for note in self.inferred["notes"]:
            if note["code"] == "rail-voltage-unknown" and (fact := facts.unnamed_supply(note)):
                ledger.ask("dc-drop", board, "accuracy", fact)

    def _what_draws(self, rail: Rail) -> list[MissingFact]:
        """The facts that give an idle rail its current: converters the netlist proposes on it, else a load."""

        fed = self.facts.proposed_outputs(rail)
        return [self.facts.element("sources", output) for output in fed] or [self.facts.element("loads", rail)]

    def _currents(self, rail: str) -> Iterator[MissingFact]:
        for here in self.feeding(rail):
            for load in self.loads(here):
                if not self.has_current(load):
                    yield self.facts.current(load)
            for converter in self.drawing(here):
                if converter.kind != "linear" and converter.efficiency is None:
                    yield self.facts.efficiency(converter)

    def ac(self) -> None:
        """Impedance, decoupling and droop of each rail: one extraction per supply, so mostly the same facts."""

        droops = {item.impedance: item for item in self.setup.analyses if item.kind == "pdn-transient"}
        for rail in self.setup.rails:
            key = ("rail", rail.id)
            questions: tuple[QuestionId, ...] = ("impedance", "decoupling", "droop")
            whole = set(self.supplies.rails(rail.id))
            covering = [analysis for analysis in self.impedance.values() if rail.id in analysis.rails]
            analysis = next((item for item in covering if set(item.rails) == whole), None) or next(iter(covering), None)
            if analysis is None or not any(load.rail == rail.id for load in analysis.loads):
                self._no_ports(rail, questions)
                continue
            for question in questions:
                self.ledger.subject(question, key)
            self._models(rail, analysis, questions)
            droop = droops.get(analysis.id)
            self._steps(rail, analysis, bool(droop and droop.stimuli))
            self._library(key)

    def _no_ports(self, rail: Rail, questions: Iterable[QuestionId]) -> None:
        draws = bool(self.loads(rail.id) or self.drawing(rail.id))
        why = "No load on this rail draws current from pads on both the rail and ground."
        if onward := [link for link in self.supplies.links if link.input_rail == rail.id]:
            why = f"Its current goes on through {', '.join(split_ref(link.converter.component)[1] for link in onward)}, and is judged at the loads there."
        for question in questions:
            if draws:
                self.ledger.subject(question, ("rail", rail.id), why, off=True)
            for fact in () if draws else self._what_draws(rail):
                self.ledger.ask(question, ("rail", rail.id), "answer", fact)

    def capacitors(self, rail: Rail, analysis: PiAcAnalysis | None) -> list[list[str]]:
        """The rail's fitted capacitors to ground, like ones together."""

        named = {load.part for load in analysis.loads} | {analysis.vrm} | set(analysis.probes or []) if analysis else set()
        reference = (analysis.reference if analysis else None) or DEFAULT_REFERENCE
        alike: dict[tuple[str, str, str], list[str]] = defaultdict(list)
        for part in sites(self.board, split_ref(rail.net)[1], reference):
            ref = f"{self.board.board_id}:{part}"
            item = self.setup.components.get(ref)
            if (_prefix(part) != "C" or part in named or part in self.board.unpopulated or (item and item.source == "ignored")):
                continue
            info = self.board.parts.get(part, {})
            number = part_identity(self.board.fields.get(part, {}))[1]
            alike[(info.get("value", ""), info.get("footprint", ""), number)].append(ref)
        return list(alike.values())

    def _supply(self, source: Source) -> str:
        """The canvas element of a rail's supply: the converter that makes it, or the source itself."""

        converter = next((item for item in self.setup.converters if item.output_source == source.id), None)
        return f"converter:{converter.id}" if converter else f"source:{source.id}"

    def _models(self, rail: Rail, analysis: PiAcAnalysis, questions: Iterable[QuestionId]) -> None:
        wanted: list[tuple[Need, MissingFact]] = []
        for here, group in [(self.rails[name], group) for name in analysis.rails for group in self.capacitors(self.rails[name], analysis)]:
            models = {ref: (self.setup.components[ref].model if ref in self.setup.components else None) for ref in group}
            bare = [ref for ref, model in models.items() if model is None or model.ac is None]
            if bare:
                wanted.append(("answer", self.facts.capacitor_model(bare, here)))
            flat = [ref for ref, model in models.items() if model and model.ac and model.ac.kind == "rlc"
                    and not (model.derating and model.derating.dc_bias) and not _class_one(model.ac.dielectric)]
            if flat:
                wanted.append(("accuracy", self.facts.derating(flat, here)))
        wanted += [("answer", self.facts.link_model(ref, link.converter))
                   for link in self.supplies.between(analysis.rails) for ref in unknown(self.setup, link)]
        fed, source = self.rails[self.supplies.root(rail.id)], self.supplies.source(rail.id)
        if source is None:
            wanted.append(("answer", self.facts.element("sources", fed)))
        elif analysis.vrm is None:
            why = (f"Its source, {split_ref(source.component)[1] if source.component else source.id}, has no pad on ground, so its regulator is left open. "
                   "Droop here needs a source that has pads on both the rail and ground.")
            for question in questions:
                self.ledger.subject(question, ("rail", rail.id), why)
            # Without a regulator, what the rail settles to after a step is unknown.
            self.ledger.subject("droop", ("rail", rail.id), why, off=True)
            if only_regulated(self.setup, [load for load in analysis.loads if load.rail == rail.id]):
                slow = "Its loads change so slowly that only its source holds the voltage, and that has no model: its capacitors have nothing to be judged by."
                for question in ("impedance", "decoupling"):
                    self.ledger.subject(question, ("rail", rail.id), slow, off=True)
        else:
            ref = f"{self.board.board_id}:{analysis.vrm}"
            item = self.setup.components.get(ref)
            if not (item and item.source != "ignored" and item.model and item.model.ac):
                converter = next((item for item in self.setup.converters if self.stepping_down(item, source, fed)), None)
                wanted += self._converter(converter) if converter else [("answer", self.facts.regulator_model(ref, self._supply(source)))]
        for question in questions:
            for need, fact in wanted:
                self.ledger.ask(question, ("rail", rail.id), need, fact)

    def _steps(self, rail: Rail, analysis: PiAcAnalysis, own_waveforms: bool) -> None:
        """Target impedance and droop: the step of each load and converter input, and the rail's ripple limit."""

        key = ("rail", rail.id)
        tree: dict[str, MissingFact] = {converter.id: self.facts.input_step(converter) for converter in self.drawing(rail.id)}
        tree |= {load.id: self.facts.step(load) for load in self.loads(rail.id)}
        ports = [load for load in analysis.loads if load.rail == rail.id]
        stepping = [load for load in ports if load.id in tree]
        any_target = any(judged(self.setup, load) for load in ports)
        explicit = {load.id for load in ports if load.target}
        still = [load.id for load in stepping if not steps(self.setup, load)]
        # A step of 0 is held as a source without a value: someone said this current does not change.
        silent = [ident for ident in still if tree[ident].key not in self.provenance]
        if stepping and len(still) == len(stepping) and not silent and not any_target and not own_waveforms:
            why = "Nothing on this rail steps its current, so there is no target to judge it by."
            self.ledger.subject("impedance", key, why)
            for question in ("decoupling", "droop"):
                self.ledger.subject(question, key, why, off=True)
            return
        for ident in silent:
            if ident not in explicit:
                self.ledger.ask("impedance", key, "verdict", tree[ident])
                self.ledger.ask("decoupling", key, "verdict" if any_target else "answer", tree[ident])
            if not own_waveforms:
                self.ledger.ask("droop", key, "answer" if len(still) == len(stepping) else "verdict", tree[ident])
        if not (rail.limits and rail.limits.ripple_pct):
            fact = self.facts.rail_limit(rail, "ripple_pct")
            if set(tree) & {load.id for load in ports} - explicit:
                self.ledger.ask("impedance", key, "verdict", fact)
                self.ledger.ask("decoupling", key, "verdict" if any_target else "answer", fact)
            self.ledger.ask("droop", key, "verdict", fact)

    def _converter(self, converter: Converter) -> Iterator[tuple[Need, MissingFact]]:
        """What the averaged model of a step-down converter lacks."""

        if converter.output_inductance_h is None:
            yield "answer", self.facts.output_inductance(converter)
        if converter.switching_hz is None:
            yield "answer", self.facts.switching(converter)
        if converter.control_bandwidth_hz is None:
            yield "accuracy", self.facts.control_bandwidth(converter)

    def stepping_down(self, converter: Converter, source: Source, rail: Rail) -> bool:
        """Whether ``converter`` switches its input down to ``rail`` through ``source``."""

        return (converter.output_source == source.id and converter.kind != "linear"
                and self.rails[converter.input_rail].voltage_v > rail.voltage_v)

    def _library(self, key: Key) -> None:
        if ("decoupling", key) in self.ledger.off:
            return
        if self.setup.library is None:
            self.ledger.ask("decoupling", key, "accuracy", self.facts.library())
        for position, part in enumerate(self.setup.library or []):
            if part.max_voltage_v is None:
                self.ledger.ask("decoupling", key, "accuracy", self.facts.library_voltage(part.id, position))

    def heated(self) -> Iterator[tuple[str, str, list[Load], list[Converter]]]:
        """(part, canvas element, its loads, its converters) of every part on the tree that can give off heat."""

        loads: dict[str, list[Load]] = defaultdict(list)
        converters: dict[str, list[Converter]] = defaultdict(list)
        for load in self.setup.loads:
            if load.component:
                loads[load.component].append(load)
        for converter in self.setup.converters:
            converters[converter.component].append(converter)
        for ref in dict.fromkeys([*converters, *loads]):
            node = f"converter:{converters[ref][0].id}" if ref in converters else f"load:{loads[ref][0].id}"
            yield ref, node, loads.get(ref, []), converters.get(ref, [])

    def thermal(self) -> None:
        ledger, facts = self.ledger, self.facts
        board = ("board", self.board.board_id)
        ledger.subject("thermal", board)
        environment = self.setup.thermal_environment
        if environment is None:
            ledger.ask("thermal", board, "answer", facts.environment())
        elif has_heat_path(environment):
            # A face without its own takes its outer slice's; with neither, and always at the edges, the run stops.
            sliced = any(item.thermal and item.thermal.emissivity is not None for item in self.setup.materials.slices.values())
            for name in ("top", "bottom", "edges"):
                face = getattr(environment, name)
                if face is not None and face.emissivity is None:
                    ledger.ask("thermal", board, "accuracy" if sliced and name != "edges" else "answer", facts.emissivity(name))
        if getattr(self.setup.limits, "board_c", None) is None:
            ledger.ask("thermal", board, "verdict", facts.board_limit("board_c"))
        # The copper's own heat comes from the DC drop run it names.
        for needs in list(ledger.needs["dc-drop"].values()):
            for name, need in needs.items():
                if need == "answer":
                    ledger.ask("thermal", board, "answer", ledger.facts[name])
        for ref, node, loads, converters in self.heated():
            self._part_heat(ref, node, loads, converters)

    def _part_heat(self, ref: str, node: str, loads: list[Load], converters: list[Converter]) -> None:
        ledger, facts, key = self.ledger, self.facts, ("part", ref)
        ledger.subject("thermal", key)
        if any(joins(converter) for converter in converters):
            # Its heat follows from its resistance.
            for link in self.supplies.links:
                for part in unknown(self.setup, link) if ref in link.parts else ():
                    ledger.ask("thermal", key, "accuracy", facts.link_model(part, link.converter))
            return
        heat = self.part_fact(ref, "dissipation_w")
        if heat is None:
            if not converters and self.connector(ref):
                # Its current feeds something off the board, so its load power is not heat here.
                ledger.ask("thermal", key, "answer", facts.part([ref], "dissipation_w", node, 0.0))
                return
            for load in loads:
                if not self.has_current(load):
                    ledger.ask("thermal", key, "answer", facts.current(load))
            for converter in converters:
                if converter.kind != "linear" and converter.efficiency is None:
                    ledger.ask("thermal", key, "answer", facts.efficiency(converter))
        elif heat == 0:
            return
        by_case = self.part_fact(ref, "max_junction_c") is None and self.part_fact(ref, "max_case_c") is not None
        if self.part_fact(ref, "max_junction_c") is None and not by_case:
            ledger.ask("thermal", key, "verdict", facts.part([ref], "max_junction_c", node))
        if self.part_fact(ref, "thermal") is None:
            ledger.ask("thermal", key, "accuracy" if by_case else "verdict", facts.thermal_model(ref, node))
        if self.part_fact(ref, "body") is None and self._has_case(ref):
            ledger.ask("thermal", key, "accuracy", facts.body(ref, node))

    def _has_case(self, ref: str) -> bool:
        """Whether the part's model gives off heat from its case; one still to be entered will."""

        model = self.part_fact(ref, "thermal")
        return model is None or model.kind == "two-resistor" or model.theta_jc_k_per_w is not None

    def converter_layout(self) -> None:
        """The hot loop of each switching converter: where its current returns, how fast it switches, what its capacitors are."""

        ledger, facts, question = self.ledger, self.facts, "converter-layout"
        switching = [converter for converter in self.setup.converters if converter.kind != "linear"]
        if not switching:
            ledger.subject(question, ("board", self.board.board_id), "No switching converter is on the tree.", off=True)
        ports = {rail: analysis for analysis in self.impedance.values() for rail in analysis.rails}
        for converter in switching:
            key = ("part", converter.component)
            ledger.subject(question, key)
            if not derivation.loop_closes(self.setup, converter, self.board):
                ledger.ask(question, key, "answer", facts.return_pins(
                    converter.input_terminal, converter.component, f"converter:{converter.id}",
                    f"{phrase(self.facts.document, 'converters', converter.id)} has no return pins on one net.", "Its hot loop closes through them."))
            if converter.switching_hz is None:
                ledger.ask(question, key, "verdict", facts.switching(converter))
            rail = self._switched(converter)
            for group in self.capacitors(rail, ports.get(rail.id)) if rail else ():
                bare = [ref for ref in group if not ((item := self.setup.components.get(ref)) and item.model and item.model.ac)]
                if bare:
                    ledger.ask(question, key, "accuracy", facts.capacitor_model(bare, rail))

    def _switched(self, converter: Converter) -> Rail | None:
        """The rail whose capacitors carry the switched current: the higher one, a buck's input or a boost's output."""

        output = next((source.rail for source in self.setup.sources if source.id == converter.output_source), None)
        rails = [self.rails[name] for name in (converter.input_rail, output) if name in self.rails]
        return max(rails, key=lambda rail: rail.voltage_v, default=None)

    def sign_off(self) -> None:
        """Every check of every other question, and the parts' own ratings."""

        ledger, facts = self.ledger, self.facts
        for question in ("dc-drop", "impedance", "decoupling", "droop", "thermal", "converter-layout"):
            for key, needs in ledger.needs[question].items():
                if (question, key) in ledger.off:
                    continue
                ledger.subject("sign-off", key)
                for name, need in needs.items():
                    if need != "accuracy":
                        ledger.ask("sign-off", key, need, ledger.facts[name])
        ports = {rail: analysis for analysis in self.impedance.values() for rail in analysis.rails}
        for rail in self.setup.rails:
            for group in self.capacitors(rail, ports.get(rail.id)):
                for name in ("max_voltage_v", "max_ripple_current_a"):
                    unknown = [ref for ref in group if self.part_fact(ref, name) is None]
                    if unknown:
                        ledger.ask("sign-off", ("rail", rail.id), "verdict", facts.part(unknown, name, f"rail:{rail.id}"))
        for ref, node in self._carriers().items():
            ledger.subject("sign-off", ("part", ref))
            if self.part_fact(ref, "max_current_a") is None:
                ledger.ask("sign-off", ("part", ref), "verdict", facts.part([ref], "max_current_a", node))

        for converter in self.setup.converters:
            ledger.subject("sign-off", ("part", converter.component))
            if converter.max_output_current_a is None:
                ledger.ask("sign-off", ("part", converter.component), "verdict", facts.output_rating(converter))

    def _carriers(self) -> dict[str, str]:
        """Connectors on the tree and converters' output inductors: parts a rail's whole current flows through."""

        found: dict[str, str] = {}
        terminals = {terminal.id: terminal for terminal in self.setup.terminals}
        # A converter's output has no element of its own on the canvas.
        outputs = {converter.output_source: f"converter:{converter.id}" for converter in self.setup.converters}
        for kind, items in (("source", self.setup.sources), ("load", self.setup.loads)):
            for item in items:
                if item.component and self.connector(item.component):
                    node = outputs.get(item.id) if kind == "source" else None
                    found.setdefault(item.component, node or f"{kind}:{item.id}")
        for source in self.setup.sources:
            for pin in getattr(terminals.get(source.terminal), "positive", []):
                board, part, _ = split_pin_ref(pin)
                if _prefix(part) == "L":
                    found.setdefault(f"{board}:{part}", outputs.get(source.id, f"source:{source.id}"))
        return found

    # -------------------------------------------------------------- the report

    def problems(self, copper: Mapping[str, NetCopper] | None = None) -> dict[QuestionId, list[SetupIssue]]:
        errors = [item for item in validation.validate(self.setup, self.board) if item.severity == "error" and item.code not in _SAID]
        if copper:
            dc_pos = next((pos for pos, item in enumerate(self.setup.analyses) if item.kind == "dc-drop"), None)
            if dc_pos is not None:
                found = copper_connectivity.disconnected(self.setup, self.board, copper)
                for group in copper_connectivity.group_disconnected(self.setup, found):
                    errors.append(SetupIssue(
                        severity="error",
                        code="disconnected-copper",
                        path=f"/analyses/{dc_pos}/rails",
                        message=group.message,
                        refs=list(group.refs) or None,
                    ))
        out: dict[QuestionId, list[SetupIssue]] = {question: [] for question in TITLES}
        for analysis in self.setup.analyses if errors else ():
            question = _KINDS.get(analysis.kind)
            for item in validation.concerning(self.setup, analysis.id, errors) if question else ():
                for asked in (question, "sign-off"):
                    if item not in out[asked]:
                        out[asked].append(item)
        return out


def _class_one(dielectric: str | None) -> bool:
    """A dielectric whose capacitance does not fall with voltage."""

    return bool(dielectric) and dielectric.upper().replace("0", "O") in {"COG", "NPO"}


def _parts(missing: Iterable[MissingFact], board: BoardFacts) -> dict[str, PartName]:
    found: dict[str, PartName] = {}
    for fact in missing:
        ref = fact.refs[0] if fact.refs else ""
        name = split_ref(ref)[1]
        if name not in board.components or ref in found:
            continue
        info = board.parts.get(name, {})
        found[ref] = PartName(
            value=info.get("value") or None, part_number=part_identity(board.fields.get(name, {}))[1] or None,
            package=info.get("footprint", "").rpartition(":")[2] or None, rail=fact.node[5:] if fact.node.startswith("rail:") else None, count=len(fact.refs),
        )
    return found


def read(document: Mapping[str, Any], board: BoardFacts, inferred: Mapping[str, Any],
         setup_id: str = "", revision: int = 0, etag: str = "",
         copper: Mapping[str, NetCopper] | None = None) -> SetupReadiness:
    """The readiness of one setup; ``inferred`` is ``power_tree.infer`` of its board, for proposals."""

    reader = _Reader(document, board, inferred)
    reader.dc_drop()
    reader.ac()
    reader.thermal()
    reader.converter_layout()
    reader.sign_off()
    ledger, problems = reader.ledger, reader.problems(copper)
    active_warnings, confirmed_warnings = setup_warnings.evaluate(reader.setup, board, copper)
    questions = []
    for question, title in TITLES.items():
        subjects = [
            Subject(kind=kind, id=ident, status=ledger.status(question, (kind, ident)),
                    missing=[] if (question, (kind, ident)) in ledger.off else list(needs),
                    reason=ledger.reasons.get((question, (kind, ident))))
            for (kind, ident), needs in ledger.needs[question].items()
        ]
        questions.append(Question(question=question, title=title, subjects=subjects, problems=problems[question],
                                  status=_overall((item.status for item in subjects), problems[question])))
    return SetupReadiness(
        setup_id=setup_id, revision=revision, etag=etag, questions=questions, missing=list(ledger.facts.values()), parts=_parts(ledger.facts.values(), board),
        prepare=reader.facts.prepare(), unconfirmed=sorted(key for key, item in reader.provenance.items() if item.source == "assumed"),
        overloads=overloads(reader.setup), warnings=active_warnings, confirmed_warnings=confirmed_warnings,
    )
