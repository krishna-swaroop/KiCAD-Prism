"""Two sign-off reports of the same board side by side: margin deltas, new and resolved findings.

Rows are matched by what stays the same across revisions (the rail's net, the
part and the net it draws from), not by ids, which a new inference may choose
differently. A finding counts as resolved only when the head answered its
question for that rail; one the head never looked at is ``unmatched``.
"""

from __future__ import annotations

from typing import Iterable, Optional

from app.sim_studio.signoff_models import (
    Change, Check, DeltaRow, Row, Side, SignoffComparison, SignoffFinding, SignoffReport,
)

#: The size below which two margins of a kind are the same, per unit.
_SAME = {"V": 1e-5, "dB": 0.01, "K": 0.05, "%": 0.05}
_ORDER = {"fail": 0, "not_judged": 1, "pass": 2}


def _by_key(report: SignoffReport) -> dict[tuple[str, str], tuple[Row, Check]]:
    return {(row.match, check.question): (row, check) for row in report.rows for check in row.checks}


def _delta(base: Check, head: Check) -> tuple[Optional[float], Optional[str]]:
    if base.margin is None or head.margin is None:
        return None, None
    if base.margin.unit == head.margin.unit:
        return head.margin.value - base.margin.value, head.margin.unit
    # The worst item moved from one kind of limit to another: their shares compare.
    if base.margin.pct is not None and head.margin.pct is not None:
        return head.margin.pct - base.margin.pct, "%"
    return None, None


def _change(base: Check, head: Check, delta: float | None, unit: str | None) -> Change:
    if base.verdict and head.verdict and base.verdict != head.verdict and "not_judged" not in (base.verdict, head.verdict):
        return "better" if _ORDER[head.verdict] > _ORDER[base.verdict] else "worse"
    if delta is None:
        return "same" if base.state == head.state == "off" else "unknown"
    if abs(delta) <= _SAME.get(unit or "", 0.0):
        return "same"
    return "better" if delta > 0 else "worse"


def _answered(report: SignoffReport) -> set[tuple[str, str]]:
    """(question, rail net or "") that a run has answered in ``report``."""

    nets = {row.id: row.match.partition(":")[2] for row in report.rows if row.kind == "rail"}
    return {(check.question, nets.get(row.rail or "", "")) for row in report.rows for check in row.checks if check.verdict is not None}


def _split(mine: Iterable[SignoffFinding], theirs: set[str], answered: set[tuple[str, str]], nets: dict[str, str]) -> tuple[
        list[SignoffFinding], list[SignoffFinding]]:
    """Findings only one side has: those the other side looked for, and those it did not."""

    looked, unseen = [], []
    for item in mine:
        if item.key not in theirs:
            (looked if (item.question, nets.get(item.rail or "", "")) in answered else unseen).append(item)
    return looked, unseen


def compare(base: SignoffReport, head: SignoffReport, base_side: Side, head_side: Side) -> SignoffComparison:
    before, after = _by_key(base), _by_key(head)
    rows = []
    for key in [*after, *(key for key in before if key not in after)]:
        old, new = before.get(key), after.get(key)
        row = (new or old)[0]  # type: ignore[index]
        delta, unit = _delta(old[1], new[1]) if old and new else (None, None)
        change: Change = "only_head" if old is None else "only_base" if new is None else _change(old[1], new[1], delta, unit)
        rows.append(DeltaRow(match=row.match, label=row.label, kind=row.kind, question=key[1],  # type: ignore[arg-type]
                             base=old[1] if old else None, head=new[1] if new else None, delta=delta, unit=unit, change=change))
    nets = [{row.id: row.match.partition(":")[2] for row in report.rows if row.kind == "rail"} for report in (base, head)]
    old_keys, new_keys = ({item.key for item in report.findings} for report in (base, head))
    resolved, unseen = _split(base.findings, new_keys, _answered(head), nets[0])
    fresh, unseen_before = _split(head.findings, old_keys, _answered(base), nets[1])
    return SignoffComparison(base=base_side, head=head_side, rows=rows, new=fresh, resolved=resolved, kept=len(old_keys & new_keys),
                             unmatched=[*unseen_before, *unseen])
