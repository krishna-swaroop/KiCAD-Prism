"""``pi-ac`` analyses from the power tree: one per rail that has loads.

The tree's loads and converter inputs on a rail are that rail's impedance
loads; its source's part is the regulator. A refresh keeps what the user set
on an analysis it re-derives (targets of loads that remain, probes, reference,
settings) and drops derived analyses whose rail lost its loads. Analyses with
other ids are the user's and stay as they are.
"""

from __future__ import annotations

from typing import Any

from app.sim_studio.board_facts import split_ref
from app.sim_studio.models import PiAcAnalysis, SimSetup

PREFIX = "z-"


def analysis_id(rail_id: str) -> str:
    return (PREFIX + rail_id)[:80]


def _loads(setup: SimSetup, rail_id: str) -> list[tuple[str, str]]:
    """(load id, part) of the rail's loads and converter inputs, one per part."""

    found: list[tuple[str, str]] = []
    seen: set[str] = set()
    for load_id, component in [(load.id, load.component) for load in setup.loads if load.rail == rail_id] + [
        (converter.id, converter.component) for converter in setup.converters if converter.input_rail == rail_id
    ]:
        part = split_ref(component)[1] if component else ""
        if part and part not in seen:
            seen.add(part)
            found.append((load_id, part))
    return found


def _derived(setup: SimSetup, rail_id: str, before: PiAcAnalysis | None) -> dict[str, Any] | None:
    loads = _loads(setup, rail_id)
    if not loads:
        return None
    targets = {target.id for target in setup.targets or []}
    kept = {load.id: load.target for load in before.loads} if before else {}
    analysis: dict[str, Any] = {
        "id": analysis_id(rail_id), "kind": "pi-ac", "rails": [rail_id],
        "loads": [
            {"id": load_id, "part": part, "rail": rail_id}
            | ({"target": kept[load_id]} if kept.get(load_id) in targets else {})
            for load_id, part in loads
        ],
    }
    vrm = next((split_ref(source.component)[1] for source in setup.sources
                if source.rail == rail_id and source.component), None)
    if vrm:
        analysis["vrm"] = vrm
    if before:
        for key in ("reference", "probes", "settings"):
            value = getattr(before, key)
            if value:
                analysis[key] = value.model_dump(mode="json", exclude_none=True) if key == "settings" else value
    return analysis


def refresh(document: dict[str, Any]) -> dict[str, Any]:
    """``document`` with its derived ``pi-ac`` analyses rebuilt from its tree."""

    setup = SimSetup.model_validate(document)
    derived_ids = {analysis_id(rail.id) for rail in setup.rails}
    before = {a.id: a for a in setup.analyses if isinstance(a, PiAcAnalysis)}
    kept = [item for item in document["analyses"] if not (item.get("kind") == "pi-ac" and item.get("id") in derived_ids)]
    fresh = [a for rail in setup.rails if (a := _derived(setup, rail.id, before.get(analysis_id(rail.id))))]
    if not kept and not fresh:
        raise ValueError("The power tree has no rail with loads, so there is nothing to check.")
    return {**document, "analyses": kept + fresh}
