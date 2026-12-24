"""What each supply on a tree has to give, from the currents entered so far.

Enough to see an overload while the tree is filled in. A run finds the exact
current; here a current or an efficiency nobody entered counts as nothing lost,
so a supply that is over its rating already is over it whatever comes next.
"""

from __future__ import annotations

from typing import Optional

from app.sim_studio.board_facts import split_ref
from app.sim_studio.model_base import Strict
from app.sim_studio.models import Converter, SimSetup


class Overload(Strict):
    """A supply whose loads draw more than its rating."""

    #: The canvas element: ``converter:u3`` or ``source:j1``.
    node: str
    current_a: float
    rating_a: float
    message: str


def best_efficiency(converter: Converter, input_v: float) -> Optional[float]:
    """The one number given, or the best the curve nearest this input voltage gets to."""

    if not isinstance(converter.efficiency, list):
        return converter.efficiency
    nearest = min(converter.efficiency, key=lambda curve: abs(curve.input_v - input_v))
    return max(point.efficiency for point in nearest.points)


def overloads(setup: SimSetup) -> list[Overload]:
    volts = {rail.id: rail.voltage_v for rail in setup.rails}
    supplies: dict[str, list[str]] = {}
    for source in setup.sources:
        supplies.setdefault(source.rail, []).append(source.id)
    rail_of = {source.id: source.rail for source in setup.sources}

    def drawn(rail: str, above: tuple[str, ...] = ()) -> float:
        if rail in above:
            return 0.0
        total = sum(load.current_a for load in setup.loads if load.rail == rail)
        for converter in setup.converters:
            out = rail_of.get(converter.output_source)
            # What two supplies of one rail share is not known here.
            if converter.input_rail != rail or out is None or len(supplies[out]) > 1:
                continue
            current = drawn(out, (*above, rail))
            if converter.kind == "linear":
                total += current + (converter.quiescent_current_a or 0.0)
            else:
                total += current * volts[out] / (volts[rail] * (best_efficiency(converter, volts[rail]) or 1.0))
        return total

    makers = {converter.output_source: converter for converter in setup.converters}
    found = []
    for source in setup.sources:
        if len(supplies[source.rail]) > 1:
            continue
        maker = makers.get(source.id)
        component = maker.component if maker else source.component
        part = (setup.part_facts or {}).get(component or "")
        rating = maker.max_output_current_a if maker else part.max_current_a if part else None
        current = drawn(source.rail)
        if rating is not None and component and current > rating * (1 + 1e-9):
            found.append(Overload(
                node=f"converter:{maker.id}" if maker else f"source:{source.id}", current_a=current, rating_a=rating,
                message=f"{split_ref(component)[1]} has to give {current:.3g} A to {source.rail}; it is rated {rating:.3g} A.",
            ))
    return found
