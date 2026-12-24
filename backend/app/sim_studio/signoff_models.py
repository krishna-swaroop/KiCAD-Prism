"""The sign-off report of one setup, and the comparison of two."""

from __future__ import annotations

from typing import Any, Literal, Optional

from pydantic import Field

from app.sim_studio.model_base import Strict
from app.sim_studio.readiness_facts import QuestionId

Severity = Literal["fail", "warn", "info"]
#: ``not_judged``: a limit or fact is missing, so nothing says it passes.
#: ``stale``: what the run read has changed since. ``off``: the question does not apply.
State = Literal["pass", "fail", "not_judged", "not_run", "stale", "running", "failed", "off"]
Verdict = Literal["pass", "fail", "not_judged"]
RowKind = Literal["board", "rail", "load", "converter"]

#: The questions a run answers, in the order the runs depend on each other.
QUESTIONS: dict[QuestionId, str] = {
    "dc-drop": "DC drop", "impedance": "Impedance", "decoupling": "Decoupling", "droop": "Droop", "thermal": "Thermal",
    "converter-layout": "Converter layout",
}
QUESTION_OF: dict[str, QuestionId] = {
    "dc-drop": "dc-drop", "pi-ac": "impedance", "decoupling": "decoupling", "pdn-transient": "droop", "thermal": "thermal",
    "loop-inductance": "converter-layout",
}


class Margin(Strict):
    """The distance to the limit; negative is a violation."""

    value: float
    unit: str
    #: As a share of the limit, percent: how margins of different units are ranked.
    pct: Optional[float] = None
    #: The load, part or net it is of.
    of: Optional[str] = None


class SignoffFact(Strict):
    """A missing fact: the readiness item with the same key holds the patch that enters it."""

    key: str
    node: str
    title: str
    message: str


class Check(Strict):
    question: QuestionId
    state: State
    analysis_id: Optional[str] = None
    #: The run the verdict, margin and finding are of.
    run_id: Optional[str] = None
    #: What that run says, also when it is out of date or a newer one is going.
    verdict: Optional[Verdict] = None
    margin: Optional[Margin] = None
    #: Id of the finding that decides it.
    finding: Optional[str] = None
    reason: Optional[str] = None
    #: Keys of the missing facts that keep it from being run or judged.
    missing: list[str] = Field(default_factory=list)


class Row(Strict):
    """The board, a rail, or a part on the tree; ``node`` is its element on the canvas."""

    node: str
    kind: RowKind
    id: str
    label: str
    #: The rail the row is on: its own, or the one the part draws from.
    rail: Optional[str] = None
    #: What stays the same across revisions: the rail's net, or the part and the net it draws from.
    match: str
    checks: list[Check]


class SignoffFinding(Strict):
    id: str
    #: The same for the same problem in another run or revision.
    key: str
    question: QuestionId
    #: The engine's own name of the check, e.g. ``plane_noise``.
    check: str
    kind: str
    severity: Severity
    text: str
    #: Absent for a problem read from the power tree alone, such as a rating.
    analysis_id: Optional[str] = None
    run_id: Optional[str] = None
    #: The run is out of date.
    stale: bool = False
    rail: Optional[str] = None
    load: Optional[str] = None
    value: Optional[float] = None
    limit: Optional[float] = None
    unit: Optional[str] = None
    margin_pct: Optional[float] = None
    margin_db: Optional[float] = None
    at_hz: Optional[float] = None
    at_s: Optional[float] = None
    at: Optional[dict[str, Any]] = None
    objects: list[str] = Field(default_factory=list)
    fixes: list[dict[str, Any]] = Field(default_factory=list)
    assumptions: list[str] = Field(default_factory=list)


class Assumption(Strict):
    """A value marked ``assumed``, and the questions whose answer reads it."""

    key: str
    label: str
    value: Any = None
    note: Optional[str] = None
    questions: list[QuestionId]
    #: The analyses that read it.
    analyses: list[str]


class AnalysisState(Strict):
    analysis_id: str
    question: QuestionId
    rails: list[str]
    state: Literal["done", "not_run", "stale", "running", "failed"]
    run_id: Optional[str] = None
    #: The setup revision and commit the run answered for.
    revision: Optional[int] = None
    commit: Optional[str] = None
    finished_at: Optional[str] = None
    message: Optional[str] = None
    #: What changed since the run, in words; "Board" when its copper did.
    changed: list[str] = Field(default_factory=list)


class SignoffReport(Strict):
    setup_id: str
    name: str
    revision: int
    etag: str
    commit: Optional[str] = None
    board_id: str
    state: State
    #: How many checks are in each state: the board's, the rails', and the parts' temperatures and converter loops.
    counts: dict[State, int]
    rows: list[Row]
    findings: list[SignoffFinding]
    assumptions: list[Assumption]
    #: Facts sign-off still needs, for a check or for a part's own rating.
    missing: list[SignoffFact]
    analyses: list[AnalysisState]
    #: What no check looks at.
    not_covered: list[str]


Change = Literal["better", "worse", "same", "only_base", "only_head", "unknown"]


class Side(Strict):
    """One report being compared."""

    setup_id: str
    name: str
    commit: Optional[str] = None
    run_id: Optional[str] = None
    state: State


class DeltaRow(Strict):
    match: str
    label: str
    kind: RowKind
    question: QuestionId
    base: Optional[Check] = None
    head: Optional[Check] = None
    #: Head minus base, in ``unit``; absent when either has no margin.
    delta: Optional[float] = None
    unit: Optional[str] = None
    change: Change


class SignoffComparison(Strict):
    base: Side
    head: Side
    rows: list[DeltaRow]
    new: list[SignoffFinding]
    resolved: list[SignoffFinding]
    #: Findings on both sides.
    kept: int
    #: Findings of a question only one side has answered: neither new nor resolved.
    unmatched: list[SignoffFinding]


class SignoffRevision(Strict):
    """Results a report can be compared with: a setup at a commit it was run on."""

    setup_id: str
    name: str
    commit: Optional[str] = None
    analyses: int
    ran_at: str


class StartedRun(Strict):
    analysis_id: str
    question: QuestionId
    rails: list[str]
    run_id: str


class SkippedRun(Strict):
    analysis_id: str
    question: QuestionId
    rails: list[str]
    reason: str
    missing: list[str] = Field(default_factory=list)


class RunAllResult(Strict):
    setup_id: str
    revision: int
    started: list[StartedRun]
    skipped: list[SkippedRun]
    #: Analyses whose last run still answers.
    current: list[str]
