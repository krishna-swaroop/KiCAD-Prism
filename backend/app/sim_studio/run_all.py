"""Run every analysis that sign-off lacks, in the order the runs feed each other.

Decoupling and droop work on the impedance check's stored extraction, so the
checks are queued first; the ``sim`` slot runs jobs in the order they were
queued. What cannot be answered yet is left out, with the facts it lacks.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable

from app.sim_studio.readiness import SetupReadiness
from app.sim_studio.signoff import Answer
from app.sim_studio.signoff_models import QUESTIONS, SkippedRun

_ORDER = {question: position for position, question in enumerate(QUESTIONS)}


@dataclass(frozen=True)
class Plan:
    start: list[Answer]
    skip: list[SkippedRun]
    #: Analyses whose last run still answers.
    current: list[str]


def _blocked(answer: Answer, readiness: SetupReadiness) -> tuple[list[str], bool]:
    """The missing facts without which the analysis cannot answer, and whether any subject of it is blocked."""

    if answer.question == "converter-layout":
        return [], False  # it names only the converters whose loop can be solved
    asked = next((item for item in readiness.questions if item.question == answer.question), None)
    needed = {fact.key for fact in readiness.missing
              if any(need.question == answer.question and need.need == "answer" for need in fact.needed_for)}
    keys: dict[str, None] = {}
    stopped = False
    for subject in asked.subjects if asked else ():
        # A part's own heat or a board limit is thermal's or the board's; a rail's facts stop only what solves the rail.
        if subject.status != "blocked" or (answer.rails and (subject.kind != "rail" or subject.id not in answer.rails)):
            continue
        stopped = True
        keys |= dict.fromkeys(key for key in subject.missing if key in needed)
    return list(keys), stopped


def _off(answer: Answer, readiness: SetupReadiness) -> str | None:
    """Why the question does not apply to any rail the analysis solves; ``None`` when it does."""

    asked = next((item for item in readiness.questions if item.question == answer.question), None)
    own = [subject for subject in asked.subjects if subject.kind == "rail" and subject.id in answer.rails] if asked else []
    if not own or any(subject.status != "off" for subject in own):
        return None
    return own[0].reason or "The question does not apply to this rail."


def plan(found: Iterable[Answer], readiness: SetupReadiness, runnable: set[str] | None) -> Plan:
    """What to start and what to leave out; ``runnable`` is the kinds the installed engines run, ``None`` when unknown."""

    messages = {fact.key: fact.message for fact in readiness.missing}
    out = Plan([], [], [])
    for answer in sorted(found, key=lambda item: _ORDER[item.question]):
        state = answer.state

        def skip(reason: str, missing: list[str] | None = None, state=state) -> None:
            out.skip.append(SkippedRun(analysis_id=state.analysis_id, question=state.question, rails=state.rails, reason=reason, missing=missing or []))

        if state.state == "running":
            skip("Already queued or running.")
        elif not answer.needs_run:
            out.current.append(state.analysis_id)
        elif runnable is not None and answer.analysis["kind"] not in runnable:
            skip("No installed engine runs this analysis.")
        elif (why := _off(answer, readiness)) is not None:
            skip(why)
        else:
            missing, stopped = _blocked(answer, readiness)
            if stopped:
                skip(" ".join(messages[key] for key in missing[:3]) + (f" {len(missing) - 3} more missing." if len(missing) > 3 else "")
                     or "The power tree cannot answer it yet.", missing)
            else:
                out.start.append(answer)
    return out
