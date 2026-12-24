"""What one result says about the board, a rail or a part on the tree.

A pass needs evidence: every load asked about has a verdict, and nothing the
result itself reports undermines it. Anything less is ``not_judged`` with the
reason. A failure stands whatever else is missing.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field, replace
from typing import Any, Iterable, Mapping, Optional

from app.sim_studio.signoff_findings import hertz, share_of_db
from app.sim_studio.signoff_models import Margin, Verdict
from app.sim_studio.tree_names import phrase

Summary = Mapping[str, Any]
#: The engines' word for a verdict nobody could give.
_VERDICTS: dict[Any, Verdict] = {"pass": "pass", "fail": "fail"}

#: Not a gap: the limit is optional, and a loop without one is only shown.
NO_LIMIT = "Solved. The tree gives this converter's loop no limit."
OLD_RESULT = "This run was made before Prism judged DC drop. Run it again."


@dataclass(frozen=True)
class Subject:
    """What is asked about: the board, a rail, or a part on the tree by the ids results use."""

    kind: str
    rail: Optional[str] = None
    #: The rail's net reference.
    net: Optional[str] = None
    #: The ids of the loads and converter inputs that must have a verdict.
    loads: tuple[str, ...] = ()
    #: The part's component reference.
    component: Optional[str] = None
    #: The id of the converter whose loops are asked about.
    converter: Optional[str] = None
    #: What people call the elements that results name by id.
    names: Mapping[str, str] = field(default_factory=dict)


@dataclass
class Judgement:
    verdict: Verdict = "not_judged"
    margin: Optional[Margin] = None
    reason: Optional[str] = None


@dataclass
class _Tally:
    """Verdicts and margins as they are read; the worst decide."""

    names: Mapping[str, str]
    verdicts: list[Verdict] = field(default_factory=list)
    margins: list[tuple[bool, Margin]] = field(default_factory=list)
    doubts: list[str] = field(default_factory=list)

    def add(self, verdict: Any, margin: Margin | None = None) -> None:
        judged = _VERDICTS.get(verdict, "not_judged")
        self.verdicts.append(judged)
        if margin is not None and math.isfinite(margin.value):
            self.margins.append((judged == "fail", margin))

    def expect(self, wanted: Iterable[str], found: Mapping[str, Any], unjudged: str) -> None:
        """Doubt when one of ``wanted`` has no entry, or one without a verdict."""

        absent = [ident for ident in wanted if ident not in found]
        bare = [ident for ident in wanted if ident in found and found[ident].get("verdict") not in _VERDICTS]
        if absent:
            self.doubts.append(f"The run has no result for {self.named(absent)}.")
        if bare:
            self.doubts.append(f"{self.named(bare)}: {unjudged}")

    def named(self, idents: list[str]) -> str:
        called = [self.names.get(ident, _bare(ident)) for ident in idents]
        return ", ".join(called[:5]) + (f" and {len(called) - 5} more" if len(called) > 5 else "")

    def judgement(self) -> Judgement:
        # A failure's own margin says how far it is off; a comfortable one elsewhere must not hide it.
        failed = any(verdict == "fail" for verdict in self.verdicts)
        pool = [margin for bad, margin in self.margins if bad] if failed else []
        pool = pool or [margin for _bad, margin in self.margins]
        worst = min(pool, key=lambda item: item.pct if item.pct is not None else item.value, default=None)
        if failed:
            return Judgement("fail", worst)
        if self.doubts or not self.verdicts or any(verdict != "pass" for verdict in self.verdicts):
            return Judgement("not_judged", worst, " ".join(self.doubts) or "The run gave no verdict.")
        return Judgement("pass", worst)


def _number(item: Mapping[str, Any], name: str) -> Optional[float]:
    value = item.get(name)
    return float(value) if isinstance(value, (int, float)) and not isinstance(value, bool) else None


def _share(value: float | None, limit: float | None) -> Optional[float]:
    return 100.0 * (limit - value) / limit if value is not None and limit else None


def _bare(ref: str) -> str:
    return ref.rpartition(":")[2]


# ---------------------------------------------------------------- per result kind


def _dc_drop(summary: Summary, document: Mapping[str, Any], subject: Subject) -> Judgement:
    checks = summary.get("checks")
    if not checks:
        return Judgement(reason=OLD_RESULT)
    tally = _Tally(subject.names)
    if subject.kind != "board":
        found = {item["load"]: item for item in checks.get("loads") or []}
        for ident in subject.loads:
            item = found.get(ident)
            if item is None:
                continue
            margin, limit = _number(item, "margin_v"), _number(item, "limit_drop_v")
            tally.add(item.get("verdict"), Margin(value=margin, unit="V", pct=100 * margin / limit if limit else None, of=ident)
                      if margin is not None else None)
        tally.expect(subject.loads, found, "no voltage limit.")
        if not subject.loads:
            tally.doubts.append("Nothing draws from this rail.")
    if subject.kind in ("board", "rail"):
        # Copper and vias against the board's limits; on a rail only what is over them counts.
        here = [(item, "peak_a_per_mm2", "limit_a_per_mm2") for item in checks.get("hot_spots") or []]
        here += [(item, "current_a", "limit_a") for item in checks.get("vias") or []]
        for item, value, limit in here:
            if subject.kind == "rail" and (_bare(str(item.get("net"))) != _bare(subject.net or "") or item.get("verdict") != "fail"):
                continue
            share = _share(_number(item, value), _number(item, limit))
            tally.add(item.get("verdict"), Margin(value=share, unit="%", pct=share, of=_bare(str(item.get("net")))) if share is not None else None)
    if subject.kind == "board":
        limits = document.get("limits") or {}
        if any(limits.get(name) is None for name in ("current_density_a_per_mm2", "via_current_a")):
            tally.doubts.append("The board has no limit for current density or for via current.")
        elif not tally.verdicts:
            tally.verdicts.append("pass")  # judged, and nothing carries enough to be listed
    stuck = [item["converter"] for item in summary.get("converters") or [] if item.get("converged") is False]
    if stuck:
        tally.doubts.append(f"The operating point of {tally.named(stuck)} did not settle.")
    return tally.judgement()


def _impedance_loads(summary: Summary, subject: Subject, tally: _Tally) -> None:
    found = {item["id"]: item for item in summary.get("loads") or [] if subject.rail is None or item.get("rail") == subject.rail}
    for ident in subject.loads:
        item = found.get(ident)
        if item is None:
            continue
        margin = _number(item, "worst_margin_db")
        tally.add(item.get("verdict"), Margin(value=margin, unit="dB", pct=share_of_db(margin), of=ident) if margin is not None else None)
        top, band = _target_top(item), _number(summary.get("band") or {}, "f_max_hz")
        if top is not None and band is not None and top > band * (1 + 1e-9):
            tally.doubts.append(f"{tally.named([ident])} has a target up to {hertz(top)}, but the run stops at {hertz(band)}.")
    # A target that is there and has no verdict is missed only where a regulator without a model decides.
    unheld = sorted({_bare(name) for item in summary.get("findings") or [] if item.get("kind") == "unmodelled_regulator" for name in item["objects"]})
    aimed = {ident for ident, item in found.items() if (item.get("target") or item.get("tree_target")) and item.get("verdict") not in _VERDICTS}
    if unheld and aimed.intersection(subject.loads):
        tally.doubts.append(f"The regulator {', '.join(unheld)} has no output impedance, so the low frequencies it decides are not judged.")
        found = {ident: item for ident, item in found.items() if ident not in aimed}
    tally.expect([ident for ident in subject.loads if not unheld or ident not in aimed], found, "no target.")


def _target_top(load: Mapping[str, Any]) -> Optional[float]:
    return _number(load.get("tree_target") or {}, "f_max_hz")


def _impedance(summary: Summary, _document: Mapping[str, Any], subject: Subject) -> Judgement:
    tally = _Tally(subject.names)
    _impedance_loads(summary, subject, tally)
    return tally.judgement()


def _decoupling(summary: Summary, analysis: Mapping[str, Any], subject: Subject) -> Judgement:
    tally = _Tally(subject.names)
    _impedance_loads(summary, subject, tally)
    if subject.kind == "rail":
        score = summary.get("score") or {}
        if score.get("met") is False:
            margin = _number(score, "worst_margin_db")
            tally.add("fail", Margin(value=margin, unit="dB", pct=share_of_db(margin), of=score.get("worst_load")) if margin is not None else None)
        elif score.get("met") is not True:
            tally.doubts.append("The run gave no score.")
    if (analysis.get("settings") or {}).get("changes"):
        # A proposal says nothing about the board as it is, good or bad.
        return Judgement(margin=tally.judgement().margin, reason="The run scores proposed changes, not the capacitors on the board.")
    return tally.judgement()


def _droop(summary: Summary, _analysis: Mapping[str, Any], subject: Subject) -> Judgement:
    tally = _Tally(subject.names)
    found = {item["id"]: item for item in summary.get("loads") or []}
    for ident in subject.loads:
        item = found.get(ident)
        if item is None:
            continue
        cases = [case for case in (item.get("step"), item.get("worst_case")) if case and _number(case, "margin_v") is not None]
        worst = min(cases, key=lambda case: case["margin_v"], default=None)
        margin = None
        if worst is not None:
            swing = max(_number(worst, "droop_v") or 0.0, _number(worst, "overshoot_v") or 0.0)
            allowed = swing + worst["margin_v"]
            margin = Margin(value=worst["margin_v"], unit="V", pct=100 * worst["margin_v"] / allowed if allowed > 0 else None, of=ident)
        tally.add(item.get("verdict"), margin)
    tally.expect(subject.loads, found, "no limit, or no current step.")
    if subject.kind == "rail":
        for item in summary.get("capacitors") or []:
            if item.get("verdict") == "fail":
                share = _share(_number(item, "rms_current_a"), _number(item, "limit_a"))
                tally.add("fail", Margin(value=share, unit="%", pct=share, of=_bare(item["component"])) if share is not None else None)
    if (summary.get("fit") or {}).get("passive") is False:
        tally.doubts.append("The model behind the waveforms can give energy back, so a pass would not hold.")
    judged = tally.judgement()
    unrated = [item for item in summary.get("capacitors") or [] if item.get("verdict") not in _VERDICTS]
    if subject.kind == "rail" and unrated and judged.verdict == "pass":
        judged.reason = f"The ripple current of {len(unrated)} capacitors has no rating to be judged by."
    return judged


#: The contract's bound on a thermal solve: watts in against watts out.
_BALANCE = 1e-6


def _thermal(summary: Summary, document: Mapping[str, Any], subject: Subject) -> Judgement:
    """The settled board, and its hottest moment when the setup gives power over time."""

    tally = _Tally(subject.names)
    over_time = summary.get("over_time") or {}
    if subject.kind == "board":
        limit = _number(document.get("limits") or {}, "board_c")
        hottest, ambient = _number(summary, "max_temperature_c"), _number(summary, "ambient_c")
        peak = _number(over_time.get("board") or {}, "max_temperature_c")
        if hottest is not None and peak is not None:
            hottest = max(hottest, peak)
        if limit is None or hottest is None:
            tally.doubts.append("The board has no temperature limit." if limit is None else "The run gave no board temperature.")
        else:
            headroom = limit - ambient if ambient is not None else 0.0
            tally.add("pass" if hottest <= limit else "fail",
                      Margin(value=limit - hottest, unit="K", pct=100 * (limit - hottest) / headroom if headroom > 0 else None))
    else:
        found = {item["component"]: item for item in summary.get("components") or []}
        for item in [*found.values(), *(over_time.get("components") or [])]:
            if item["component"] == subject.component:
                margin = _number(item, "margin_k")
                tally.add(item.get("verdict"), Margin(value=margin, unit="K", of=_bare(item["component"])) if margin is not None else None)
        tally.expect([subject.component or ""], found, "no temperature limit, or no thermal model to judge it by.")
    balance = _number(summary.get("energy_balance") or {}, "relative_error")
    if balance is None or balance > _BALANCE:
        tally.doubts.append("The heat in and the heat out do not balance.")
    if (summary.get("coupling") or {}).get("converged") is False:
        tally.doubts.append("Copper loss and temperature did not settle.")
    return tally.judgement()


def _converter_layout(summary: Summary, subject: Subject) -> Judgement:
    """The converter's loops, one per phase, against its limit when the tree gives one."""

    solved = [item for item in summary.get("converters") or [] if item.get("converter") == subject.converter]
    if not solved:
        return Judgement(reason="The run did not solve this converter's loop.")
    if all(_number(item, "limit_h") is None for item in solved):
        return Judgement(reason=NO_LIMIT)
    inductance = {item["loop"]: _number(item, "high_frequency_inductance_h") for item in summary.get("loops") or []}
    tally = _Tally(subject.names)
    for item in solved:
        limit, now = _number(item, "limit_h"), inductance.get(item["loop"])
        tally.add(item.get("verdict"), Margin(value=limit - now, unit="H", pct=_share(now, limit), of=item["loop"])
                  if limit is not None and now is not None else None)
    return tally.judgement()


def judge(summary: Summary, analysis: Mapping[str, Any], document: Mapping[str, Any], subject: Subject) -> Judgement:
    """The verdict of one succeeded result; ``document`` is the setup it ran."""

    named = {item["id"]: phrase(document, name, item["id"]) for name in ("converters", "loads") for item in document.get(name) or []}
    found = _judged(summary, analysis, document, replace(subject, names=named))
    if found.margin and found.margin.of in named:
        found.margin.of = named[found.margin.of]
    return found


def _judged(summary: Summary, analysis: Mapping[str, Any], document: Mapping[str, Any], subject: Subject) -> Judgement:
    kind = summary.get("kind")
    if kind == "dc-drop":
        return _dc_drop(summary, document, subject)
    if kind == "pi-ac":
        return _impedance(summary, document, subject)
    if kind == "decoupling":
        return _decoupling(summary, analysis, subject)
    if kind == "pdn-transient":
        return _droop(summary, analysis, subject)
    if kind == "loop-inductance":
        return _converter_layout(summary, subject)
    return _thermal(summary, document, subject)

