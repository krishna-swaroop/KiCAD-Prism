"""Findings of every result kind in one shape, ranked, with a key that holds across runs and revisions."""

from __future__ import annotations

import math
import re
from collections import Counter
from typing import Any, Iterable, Mapping, Optional

from app.sim_studio.signoff_models import QUESTION_OF, SignoffFinding

_SEVERITY = {"fail": 0, "warn": 1, "info": 2}
#: A via is named by its position in the solved geometry, which another revision numbers anew.
_HOLE = re.compile(r":hole-\d+$")

_FIELDS = ("rail", "load", "value", "limit", "unit", "margin_pct", "at_hz", "at_s", "at")


def share_of_db(margin_db: float) -> float:
    """A margin in dB under a limit as a share of the limit, percent."""

    return 100.0 * (1.0 - 10.0 ** (-margin_db / 20.0))


def _scaled(value: float, steps: Iterable[tuple[float, str]]) -> str:
    size = abs(value)
    scale, unit = next(((scale, unit) for scale, unit in steps if size >= scale), (1.0, ""))
    return f"{value / scale:.3g} {unit}"


def hertz(value: float) -> str:
    return _scaled(value, ((1e9, "GHz"), (1e6, "MHz"), (1e3, "kHz"), (0.0, "Hz"))) if value else "0 Hz"


def ohms(value: float) -> str:
    return _scaled(value, ((1.0, "Ω"), (1e-3, "mΩ"), (1e-6, "µΩ"))) if value >= 1e-6 else "0 Ω"


def _impedance_text(item: Mapping[str, Any], names: Mapping[str, str]) -> str:
    """A pi-ac finding in one sentence; the engine sends only its numbers."""

    where = names.get(item.get("load") or "", item.get("load") or "The rail")
    at = f" at {hertz(item['at_hz'])}" if item.get("at_hz") else ""
    parts = ", ".join(names.get(name, name.rpartition(":")[2]) for name in item.get("objects") or [])
    value, limit = item.get("value_ohm"), item.get("limit_ohm")
    against = f": {ohms(value)}" + (f" against a target of {ohms(limit)}" if limit is not None else "") if value is not None else ""
    between = f" between {parts}" if parts else ""
    kinds = {
        "over_target": f"{where} is over its target{at}{against}.",
        "anti_resonance": f"{where} has an anti-resonance{between}{at}{against}.",
        "vrm_peak": f"{where} peaks where the regulator hands over to the capacitors{at}{against}.",
        "redundant_part": f"{parts or 'A part'} can go without costing margin.",
        "above_validity": f"{where} is judged above the frequency the model holds to{at}.",
        "unmodelled_part": f"{parts or 'A part'} has no model and was left open.",
        "unmodelled_regulator": f"{parts or 'The regulator'} has no output impedance, so the rail is judged from 100 kHz up.",
        "regulator_oscillates": f"The control loop of {parts or 'the regulator'} oscillates on this board: it senses beyond a resonance.",
        "sense_ignored": f"{parts or 'The regulator'} is taken to sense at its output: its sense pins are off this rail or share its own ground pins.",
        "mode_at_load": f"{where} sits on a plane resonance{at}{against}.",
        "coupling": f"{where} couples to {parts or 'another load'}{at}{against}.",
    }
    kind = str(item.get("kind") or "")
    return kinds.get(kind, f"{where}: {kind.replace('_', ' ')}{at}{against}.")


#: Findings about a set of parts: the same problem when the set grows by one.
_ABOUT_SETS = frozenset({"idle-capacitor", "idle-capacitors", "parts-without-model", "no-set-found"})


def _objects_key(item: Mapping[str, Any]) -> str:
    if item.get("kind") in _ABOUT_SETS:
        return ""
    named = sorted({_HOLE.sub(":via", str(name)) for name in item.get("objects") or [] if name != item.get("load")})
    layer = (item.get("at") or {}).get("slice_key") or ""
    return "+".join([*named, layer])


def _converter_of(summary: Mapping[str, Any], item: Mapping[str, Any]) -> str | None:
    """The converter of the loop a finding names; a loop that was not found goes by its converter's id."""

    named = item.get("loop")
    return next((loop["converter"] for loop in summary.get("converters") or [] if loop["loop"] == named), named)


def summary_findings(summary: Mapping[str, Any]) -> list[Mapping[str, Any]]:
    if summary.get("kind") == "dc-drop":
        return list((summary.get("checks") or {}).get("findings") or [])
    return list(summary.get("findings") or [])


def read(summary: Mapping[str, Any], analysis: Mapping[str, Any], run_id: str, rail_nets: Mapping[str, str], load_parts: Mapping[str, str],
         stale: bool, converters: Mapping[str, tuple[str, str]] | None = None) -> list[SignoffFinding]:
    """One result's findings; ``rail_nets`` is rail id to net reference, for findings that only name copper;
    ``load_parts`` is load id to component, because another revision's tree may choose other ids;
    ``converters`` is converter id to its component and input rail."""

    question = QUESTION_OF[str(summary["kind"])]
    parts = {**load_parts, **{load["id"]: load["part"] for load in summary.get("loads") or [] if load.get("id") and load.get("part")}}
    load_rails = {ident: load.get("rail") for load in summary.get("loads") or [] if (ident := load.get("id") or load.get("load"))}
    rail_of_net = {net: rail for rail, net in rail_nets.items()}
    out: list[SignoffFinding] = []
    seen: Counter[str] = Counter()
    for position, item in enumerate(summary_findings(summary)):
        fields = {name: item[name] for name in _FIELDS if item.get(name) is not None}
        impedance = summary["kind"] == "pi-ac"
        if impedance:
            fields |= {name: item[own] for name, own in (("value", "value_ohm"), ("limit", "limit_ohm")) if item.get(own) is not None}
            fields["unit"] = "Ω"
            fields["load"] = item.get("load")
            if (margin := item.get("margin_db")) is not None:
                fields |= {"margin_db": margin, "margin_pct": share_of_db(margin)}
        elif fields.get("unit") == "dB" and "margin_pct" not in fields and "value" in fields:
            # Decoupling states the margin itself as the value, the limit being its guard.
            margin = fields["value"] - fields.get("limit", 0.0)
            fields |= {"margin_db": margin, "margin_pct": share_of_db(margin)}
        if summary["kind"] == "loop-inductance" and (ident := _converter_of(summary, item)) in (converters or {}):
            fields |= {"load": ident, "rail": (converters or {})[ident][1]}
        if not fields.get("rail"):
            rails = analysis.get("rails") or []
            named = [rail_of_net[name] for name in item.get("objects") or [] if name in rail_of_net]
            fields["rail"] = load_rails.get(item.get("load")) or (named[0] if named else rails[0] if rails and summary["kind"] != "dc-drop" else None)
        severity = str(item.get("severity"))
        base = "|".join((question, str(item.get("kind")), str(rail_nets.get(fields["rail"] or "", fields["rail"] or "")),
                         str(parts.get(fields.get("load") or "", fields.get("load") or "")), _objects_key(item)))
        seen[base] += 1
        out.append(SignoffFinding(
            id=f"{run_id}:{position}", key=base if seen[base] == 1 else f"{base}#{seen[base]}", question=question,
            check=str(item.get("check") or question), kind=str(item.get("kind")),
            severity=severity if severity in _SEVERITY else "info",  # type: ignore[arg-type]
            text=str(item.get("text") or _impedance_text(item, parts)), analysis_id=str(analysis["id"]), run_id=run_id, stale=stale,
            objects=[str(name) for name in item.get("objects") or []], fixes=_fixes(item), assumptions=list(item.get("assumptions") or []),
            **fields,
        ))
    return out


def _fixes(item: Mapping[str, Any]) -> list[dict[str, Any]]:
    """Ranked fixes; a pi-ac fix names its site and gets the sentence the others carry."""

    out = []
    for fix in item.get("fixes") or []:
        fix = dict(fix)
        if "text" not in fix:
            gain = fix.get("predicted_margin_db")
            fix["text"] = f"{str(fix.get('kind', 'change')).replace('_', ' ').replace('-', ' ').capitalize()} at {fix.get('site')}" + (
                f": {gain:+.1f} dB margin." if gain is not None else ".")
        out.append(fix)
    return out


def rank(finding: SignoffFinding) -> tuple[int, float, str]:
    """Fail, warn, info; the smallest margin first; those without one last."""

    margin: Optional[float] = finding.margin_pct
    return _SEVERITY[finding.severity], margin if margin is not None and math.isfinite(margin) else math.inf, finding.key
