"""Sign-off: whether every rail and part passes every check, from the latest run of each analysis.

A pure function over the setup, its board's facts, its readiness and its stored
runs. The rules, in order: a run that is going is ``running``; a failed run on
today's facts is ``failed``; a result whose facts or board changed since is
``stale``; else the result's own verdict stands, except that a pass with a fact
still missing is ``not_judged``. Nothing here is ever greener than its evidence.
"""

from __future__ import annotations

from collections import Counter
from dataclasses import dataclass, field
from typing import Any, Iterable, Mapping, Optional, Sequence

from app.sim_studio import concerns, derivation, signoff_findings, signoff_ratings
from app.sim_studio.board_facts import BoardFacts, split_ref
from app.sim_studio.readiness import SetupReadiness, Subject as ReadinessSubject
from app.sim_studio.readiness_facts import QuestionId
from app.sim_studio.signoff_checks import NO_LIMIT, OLD_RESULT, Judgement, Subject, judge
from app.sim_studio.signoff_models import (
    QUESTION_OF, QUESTIONS, AnalysisState, Assumption, Check, Row, SignoffFact, SignoffFinding, SignoffReport, State,
)

#: Worst first: what one row says when several analyses answer the same question, and the report as a whole.
_WORST: tuple[State, ...] = ("fail", "failed", "running", "stale", "not_run", "not_judged", "pass", "off")
#: Questions one analysis answers for the whole board.
_WHOLE_BOARD = frozenset({"thermal", "converter-layout"})
_ENDED = frozenset({"succeeded", "failed", "cancelled"})

NOT_COVERED = [
    "The loop of a switching converter is judged only when the tree gives its inductance a limit; otherwise it is solved and listed.",
    "Fault currents, fabrication tolerances and assembly variants are not checked.",
]


@dataclass(frozen=True)
class BoardVersion:
    """The board a report or a run is about: its commit, and a digest of its copper when known."""

    commit: Optional[str] = None
    geometry: Optional[str] = None


def same_board(run: BoardVersion, now: BoardVersion) -> bool:
    """Whether a run solved today's board. When nothing tells, it did not."""

    if run.commit and run.commit == now.commit:
        return True
    return run.geometry is not None and run.geometry == now.geometry


@dataclass
class Answer:
    """One analysis and what its runs say about it."""

    analysis: Mapping[str, Any]
    question: QuestionId
    rails: list[str]
    state: AnalysisState
    #: The newest succeeded run, also when it is out of date.
    result: Optional[Mapping[str, Any]] = None
    #: Whether that result answers for the setup and board as they are now.
    current: bool = False
    facts: concerns.Facts = field(default_factory=dict)

    @property
    def summary(self) -> Mapping[str, Any]:
        return ((self.result or {}).get("result") or {}).get("summary") or {}

    @property
    def needs_run(self) -> bool:
        """Missing, out of date or failed, or from an engine that did not judge yet."""

        old = self.state.state == "done" and self.question == "dc-drop" and not self.summary.get("checks")
        return self.state.state in ("not_run", "stale", "failed") or old


def _version(run: Mapping[str, Any]) -> BoardVersion:
    return BoardVersion(run.get("solved_commit") or run.get("source_commit"), run.get("geometry"))


def _rails(document: Mapping[str, Any], analysis: Mapping[str, Any]) -> list[str]:
    kind = analysis["kind"]
    if kind in ("decoupling", "pdn-transient"):
        analysis = concerns.analysis_of(document, analysis.get("impedance") or "") or {}
    return [] if kind == "thermal" else list(analysis.get("rails") or [])


def answers(document: Mapping[str, Any], runs: Sequence[Mapping[str, Any]], now: BoardVersion, board: BoardFacts | None) -> list[Answer]:
    """Every analysis sign-off reads, with the state of its runs; ``runs`` is newest first."""

    out = []
    for analysis in document["analyses"]:
        question = QUESTION_OF.get(analysis["kind"])
        if question is None:
            continue
        facts = concerns.facts_of(document, analysis["id"], board) or {}
        mine = [run for run in runs if run["analysis_id"] == analysis["id"]]

        def moved(run: Mapping[str, Any], own: str = analysis["id"], facts: concerns.Facts = facts) -> list[str]:
            keys = concerns.changed(concerns.facts_of(run["setup_document"], own, board), facts)
            words = list(dict.fromkeys(concerns.label(key, document) for key in keys))
            return words if same_board(_version(run), now) else ["Board", *(word for word in words if word != "Board")]

        going = next((run for run in mine if run["status"] not in _ENDED), None)
        ended = next((run for run in mine if run["status"] in ("succeeded", "failed")), None)
        result = next((run for run in mine if run["status"] == "succeeded" and (run.get("result") or {}).get("summary")), None)
        change = moved(result) if result else []
        if going is not None:
            state, shown = "running", going
        elif ended is not None and ended["status"] == "failed" and not moved(ended):
            state, shown = "failed", ended
        else:
            state, shown = ("stale" if change else "done", result) if result else ("not_run", None)
        out.append(Answer(
            analysis, question, _rails(document, analysis), result=result, current=result is not None and not change, facts=facts,
            state=AnalysisState(
                analysis_id=analysis["id"], question=question, rails=_rails(document, analysis),
                state=state,  # type: ignore[arg-type]
                run_id=str(shown["run_id"]) if shown else None, revision=int(shown["setup_revision"]) if shown else None,
                commit=_version(shown).commit if shown else None,
                finished_at=shown["updated_at"].isoformat() if shown and state != "running" and shown.get("updated_at") else None,
                message=(shown.get("message") or "The run failed.") if shown and state == "failed" else None,
                changed=change if state in ("stale", "running") else [],
            )))
    return out


class _Reader:
    def __init__(self, document: Mapping[str, Any], board: BoardFacts, readiness: SetupReadiness, found: list[Answer]) -> None:
        self.document, self.found = document, found
        self.rails = {rail["id"]: rail for rail in document["rails"]}
        self.asked: dict[tuple[QuestionId, str, str], ReadinessSubject] = {
            (item.question, subject.kind, subject.id): subject for item in readiness.questions for subject in item.subjects
        }
        self.problems = {item.question: item.problems for item in readiness.questions}
        self.missing = {fact.key: fact for fact in readiness.missing}
        self.readiness = readiness
        nets = {ident: rail["net"] for ident, rail in self.rails.items()}
        parts = {item["id"]: split_ref(item["component"])[1] for name in ("loads", "converters") for item in document[name] if item.get("component")}
        converters = {item["id"]: (item["component"], item["input_rail"]) for item in document["converters"]}
        self.over_rated = signoff_ratings.read(document, board)
        self.findings = sorted([*self.over_rated, *(
            item for answer in found if answer.result
            for item in signoff_findings.read(answer.summary, {"id": answer.state.analysis_id, "rails": answer.rails},
                                              str(answer.result["run_id"]), nets, parts, not answer.current, converters)
            if not self._off(item))], key=signoff_findings.rank)

    def _off(self, item: SignoffFinding) -> bool:
        """Whether the question does not apply to the finding's rail, whatever an earlier run said."""

        asked = self.asked.get((item.question, "rail", item.rail or ""))
        return asked is not None and asked.status == "off"

    # --------------------------------------------------------------- one check

    def gaps(self, question: QuestionId, key: tuple[str, str]) -> list[str]:
        """Keys of the missing facts that stop the question for this subject, or leave it without a verdict."""

        subject = self.asked.get((question, *key))
        return [name for name in subject.missing if any(
            need.question == question and need.need != "accuracy" for need in self.missing[name].needed_for)] if subject else []

    def _why(self, question: QuestionId, gaps: list[str]) -> str:
        first = self.missing[gaps[0]].message
        return first if len(gaps) == 1 else f"{first} {len(gaps) - 1} more missing."

    def check(self, question: QuestionId, key: tuple[str, str], subject: Subject) -> Check:
        """One question about one subject; ``key`` is the readiness subject whose facts it needs."""

        asked = self.asked.get((question, *key))
        if asked and asked.status == "off":
            return Check(question=question, state="off", reason=asked.reason)
        gaps = self.gaps(question, key)
        mine = [answer for answer in self.found if answer.question == question and (
            question in _WHOLE_BOARD or subject.rail is None or subject.rail in answer.rails)]
        if not mine:
            reason = self._why(question, gaps) if gaps else (asked.reason if asked else None) or "No analysis covers this."
            return Check(question=question, state="not_judged", reason=reason, missing=gaps)
        each = [self._answered(answer, subject, gaps, asked) for answer in mine]
        return min(each, key=lambda item: _WORST.index(item.state))

    def _answered(self, answer: Answer, subject: Subject, gaps: list[str], asked: ReadinessSubject | None) -> Check:
        question, state = answer.question, answer.state
        out = Check(question=question, state="not_run", analysis_id=state.analysis_id, missing=gaps)
        if answer.result is not None:
            found = self._judged(answer, subject, gaps, asked)
            out.run_id, out.verdict, out.margin, out.reason = str(answer.result["run_id"]), found.verdict, found.margin, found.reason
            if found.reason == OLD_RESULT:
                out.verdict = None  # it answered nothing, so a comparison must not read it as an answer
            decides = self._deciding(answer, subject, found.verdict)
            if decides and decides.severity == "fail" and out.verdict in ("pass", "not_judged") and not _is_proposal(answer):
                out.verdict, out.reason = "fail", decides.text  # e.g. a part above its rating on a rail that meets its target
            out.finding = decides.id if decides else None
        if state.state == "running":
            out.state = "running"
        elif state.state == "failed":
            return Check(question=question, state="failed", analysis_id=state.analysis_id, run_id=state.run_id, reason=state.message, missing=gaps)
        elif state.state == "stale":
            shown = ", ".join(state.changed[:3]) + (f" and {len(state.changed) - 3} more" if len(state.changed) > 3 else "")
            out.state, out.reason = "stale", f"Changed since the run: {shown}."
        elif state.state == "done":
            out.state = out.verdict or "not_judged"
        elif asked and asked.status == "blocked":
            out.state, out.reason = "not_judged", self._why(question, gaps) if gaps else asked.reason
        elif self.problems.get(question):
            out.reason = self.problems[question][0].message
        return out

    def _judged(self, answer: Answer, subject: Subject, gaps: list[str], asked: ReadinessSubject | None) -> Judgement:
        assert answer.result is not None
        frozen = answer.result["setup_document"]
        analysis = concerns.analysis_of(frozen, answer.state.analysis_id) or answer.analysis
        found = judge(answer.summary, analysis, frozen, subject)
        if found.verdict == "pass" and gaps:
            return Judgement("not_judged", found.margin, self._why(answer.question, gaps))
        if found.verdict == "not_judged" and found.reason != OLD_RESULT:
            found.reason = self._why(answer.question, gaps) if gaps else (asked.reason if asked and not subject.loads else None) or found.reason
        return found

    def _deciding(self, answer: Answer, subject: Subject, verdict: str) -> SignoffFinding | None:
        assert answer.result is not None
        run_id = str(answer.result["run_id"])

        def about(item: SignoffFinding) -> bool:
            if item.run_id != run_id:
                return False
            if subject.kind == "board":
                return item.load is None or answer.question == "thermal"
            if subject.component and answer.question == "thermal":
                # A finding on the board's own temperature names the part that heats it most.
                return not item.kind.startswith("board-") and any(name.partition(".")[0] == subject.component for name in item.objects)
            if subject.converter:
                return item.load == subject.converter
            return item.load in subject.loads if subject.kind == "part" else item.rail == subject.rail

        mine = [item for item in self.findings if about(item)]
        return next((item for item in mine if verdict != "fail" or item.severity == "fail"), None)

    # --------------------------------------------------------------- the rows

    def rows(self, board: tuple[str, str]) -> list[Row]:
        rows = [Row(node="board", kind="board", id=board[1], label="Board", match="board", checks=[
            self.check("dc-drop", board, Subject("board")), self.check("thermal", board, Subject("board"))])]
        for ident, rail in self.rails.items():
            rows.append(Row(node=f"rail:{ident}", kind="rail", id=ident, label=split_ref(rail["net"])[1], rail=ident, match=f"rail:{rail['net']}",
                            checks=[self.check(question, ("rail", ident), self._rail(question, ident)) for question in QUESTIONS if question not in _WHOLE_BOARD]))
        for kind, collection, rail_of in (("converter", "converters", "input_rail"), ("load", "loads", "rail")):
            taken: Counter[str] = Counter()
            for item in self.document[collection]:
                row = self._part(kind, item, item[rail_of])
                taken[row.match] += 1
                if taken[row.match] > 1:  # a part drawing twice from one net
                    row.match += f"#{taken[row.match]}"
                rows.append(row)
        return rows

    def _ports(self, question: QuestionId, rail: str) -> list[Mapping[str, Any]]:
        """The impedance ports on a rail that something can be judged by: those the tree draws current at, and those with a target."""

        tree = {item["id"] for name in ("loads", "converters") for item in self.document[name]}
        seen: dict[str, Mapping[str, Any]] = {}
        for answer in self.found:
            if answer.question != question or rail not in answer.rails:
                continue
            check = answer.analysis if question == "impedance" else concerns.analysis_of(self.document, answer.analysis["impedance"]) or {}
            for port in check.get("loads") or []:
                if port["rail"] == rail and (port["id"] in tree or port.get("target")):
                    seen.setdefault(port["id"], port)
        return list(seen.values())

    def _rail(self, question: QuestionId, rail: str) -> Subject:
        if question == "dc-drop":
            loads = [load["id"] for load in self.document["loads"] if load["rail"] == rail]
            loads += [item["id"] for item in self.document["converters"] if item["input_rail"] == rail]
        else:
            loads = [port["id"] for port in self._ports(question, rail)]
        return Subject("rail", rail=rail, net=self.rails[rail]["net"], loads=tuple(loads))

    def _part(self, kind: str, item: Mapping[str, Any], rail: str) -> Row:
        component = item.get("component")
        part = split_ref(component)[1] if component else item["id"]
        net = (self.rails.get(rail) or {}).get("net", rail)
        checks = [self.check("dc-drop", ("rail", rail), Subject("part", rail=rail, net=net, loads=(item["id"],), component=component))]
        for question in ("impedance", "decoupling", "droop"):
            port = next((port for port in self._ports(question, rail) if port["part"] == part), None)
            if port is not None:
                checks.append(self.check(question, ("rail", rail), Subject("part", rail=rail, net=net, loads=(port["id"],), component=component)))
        if component:
            checks.append(self._heat(component))
        if kind == "converter" and item.get("kind") != "linear":
            checks.append(self.check("converter-layout", ("part", component or ""), Subject("part", component=component, converter=item["id"])))
        return Row(node=f"{kind}:{item['id']}", kind=kind, id=item["id"], label=part, rail=rail,  # type: ignore[arg-type]
                   match=f"{kind}:{component or item['id']}@{net}", checks=checks)

    def _heat(self, component: str) -> Check:
        if ((self.document.get("part_facts") or {}).get(component) or {}).get("dissipation_w") == 0:
            return Check(question="thermal", state="off", reason="The part gives off no heat.")
        return self.check("thermal", ("part", component), Subject("part", component=component))

    # ------------------------------------------------------------- the report

    def assumptions(self) -> list[Assumption]:
        notes = {key: (item.get("note"), _at(self.document, key)) for key, item in (self.document.get("provenance") or {}).items()
                 if item.get("source") == "assumed"}
        notes |= {f"components/{ref}/model": (None, (item.get("model") or {}).get("ac") or (item.get("model") or {}).get("dc"))
                  for ref, item in self.document["components"].items() if item.get("source") == "assumed"}
        out = []
        for key, (note, value) in sorted(notes.items()):
            own = key.removesuffix("/model") if key.startswith("components/") else key
            resting = [answer for answer in self.found if concerns.rests_on(answer.facts, own)]
            if resting:
                out.append(Assumption(key=key, label=concerns.label(key, self.document), value=value, note=note, analyses=[a.state.analysis_id for a in resting],
                                      questions=[question for question in QUESTIONS if any(a.question == question for a in resting)]))
        return out

    def needed(self) -> list[SignoffFact]:
        return [SignoffFact(key=fact.key, node=fact.node, title=fact.title, message=fact.message) for fact in self.readiness.missing
                if any(need.question == "sign-off" and need.need != "accuracy" for need in fact.needed_for)]


def _is_proposal(answer: Answer) -> bool:
    assert answer.result is not None
    own = concerns.analysis_of(answer.result["setup_document"], answer.state.analysis_id) or answer.analysis
    return bool((own.get("settings") or {}).get("changes"))


def _at(document: Mapping[str, Any], key: str) -> Any:
    """The value a provenance key names; lists are entered by id."""

    node: Any = document
    for token in key.split("/"):
        if isinstance(node, list):
            node = next((item for item in node if item.get("id") == token), None)
        else:
            node = node.get(token) if isinstance(node, Mapping) else None
    return node


def _overall(checks: Iterable[Check], missing: list[SignoffFact], over_rated: list[SignoffFinding]) -> tuple[State, dict[State, int]]:
    counts: Counter[State] = Counter(check.state for check in checks)
    states = {state for state in counts if state != "off"}
    worst: State = min(states, key=_WORST.index, default="not_run")
    if over_rated:
        worst = "fail"
    elif worst == "pass" and missing:
        worst = "not_judged"
    return worst, {state: counts[state] for state in _WORST if counts[state]}


def read_with_answers(document: Mapping[str, Any], board: BoardFacts, readiness: SetupReadiness, runs: Sequence[Mapping[str, Any]],
                      now: BoardVersion) -> tuple[SignoffReport, list[Answer]]:
    """:func:`read`, with the state of every analysis for whoever runs what is missing."""

    document = derivation.derive(dict(document), board)
    found = answers(document, runs, now, board)
    reader = _Reader(document, board, readiness, found)
    rows = reader.rows(("board", board.board_id))
    missing = reader.needed()
    # A part's electrical checks are within its rail's; its temperature and its loop are its own. A loop that was solved
    # and has no limit is not a gap, so it does not hold back a pass; one that was not solved does.
    counted = [check for row in rows for check in row.checks
               if (row.kind in ("board", "rail") or check.question in _WHOLE_BOARD) and not (check.state == "not_judged" and check.reason == NO_LIMIT)]
    state, counts = _overall(counted, missing, reader.over_rated)
    report = SignoffReport(
        setup_id=readiness.setup_id, name=str(document["name"]), revision=readiness.revision, etag=readiness.etag, commit=now.commit,
        board_id=board.board_id, state=state, counts=counts, rows=rows, findings=reader.findings, assumptions=reader.assumptions(),
        missing=missing, analyses=[answer.state for answer in found], not_covered=list(NOT_COVERED),
    )
    return report, found


def read(document: Mapping[str, Any], board: BoardFacts, readiness: SetupReadiness, runs: Sequence[Mapping[str, Any]],
         now: BoardVersion) -> SignoffReport:
    """The report of a setup (``document``) from its ``runs``, newest first; what-ifs and field views are not among them."""

    return read_with_answers(document, board, readiness, runs, now)[0]
