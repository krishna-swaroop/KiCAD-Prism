"""Voltage ratings against the rail: the one check of sign-off that needs no run."""

from __future__ import annotations

from typing import Any, Mapping

from app.sim_studio.board_facts import BoardFacts, split_ref
from app.sim_studio.pi_validation import DEFAULT_REFERENCE, part_nets
from app.sim_studio.signoff_models import SignoffFinding


def highest_voltage(rail: Mapping[str, Any]) -> float:
    """The rail's stated upper limit, or its nominal voltage with its tolerance."""

    stated = (rail.get("limits") or {}).get("max_v")
    return float(stated) if stated is not None else float(rail["voltage_v"]) * (1 + float(rail.get("tolerance_pct") or 0) / 100)


def read(document: Mapping[str, Any], board: BoardFacts) -> list[SignoffFinding]:
    """The parts between a rail and ground whose voltage rating is below the rail's highest voltage."""

    out = []
    rated = {ref: facts["max_voltage_v"] for ref, facts in (document.get("part_facts") or {}).items() if facts.get("max_voltage_v")}
    for ref, rating in sorted(rated.items()):
        part = split_ref(ref)[1]
        nets = part_nets(board, part)
        if DEFAULT_REFERENCE not in nets:
            continue  # the voltage across it is not the rail's
        for rail in document["rails"]:
            volts = highest_voltage(rail)
            if split_ref(rail["net"])[1] in nets and abs(volts) > rating:
                out.append(SignoffFinding(
                    id=f"rating:{ref}:{rail['id']}", key=f"sign-off|over-rated-voltage|{rail['net']}|{ref}", question="sign-off", check="rating",
                    kind="over-rated-voltage", severity="fail", text=f"{part} is rated for {rating:g} V on a rail of up to {abs(volts):.3g} V.",
                    rail=rail["id"], value=abs(volts), limit=rating, unit="V", margin_pct=100 * (rating - abs(volts)) / rating, objects=[ref]))
    return out
