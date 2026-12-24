"""The nets a picture draws when it is asked for what a part or a net connects to.

The walk is the one ``get_neighborhood`` and ``get_net(follow_passives)`` make
(``design_query.neighborhood``, ``design_query.through``), taken before either
cuts its rows. The nets go to the engine by exact name, so no character of a net
name is read as a pattern.
"""

from __future__ import annotations

from typing import Any, Callable, Mapping, TypeVar

from app.core.errors import BadRequest, NotFound
from app.services.design_query import index as design_index
from app.services.design_query import neighborhood, through

_Answer = TypeVar("_Answer")


def of_component(
    index: dict[str, Any], reference: str, *, depth: int = 1, include_power_nets: bool = False
) -> dict[str, Any]:
    """The nets around a part, its own first (``component-not-found`` when there is no such part)."""

    try:
        return neighborhood.connected_nets(index, reference, depth, include_power_nets)
    except neighborhood.ReferenceNotFound as error:
        raise NotFound("Component not found", code="component-not-found") from error


def of_net(index: dict[str, Any], name: str, *, include_power_nets: bool = False) -> dict[str, Any]:
    """The net and what its series passives reach (``net-not-found`` when there is no such net)."""

    record = design_index.net_record(index, name)
    if record is None:
        raise NotFound("Net not found", code="net-not-found")
    return through.connected_nets(index, record, include_power_nets)


def request(render: Mapping[str, Any], found: Mapping[str, Any], *, with_part: bool = True) -> dict[str, Any]:
    """The engine's request: ``render`` with the connected nets drawn and, without a region, framed.

    The frame holds the part too, unless ``with_part`` is off.
    """

    names = list(dict.fromkeys(found["nets"]))
    asked = render.get("nets") or {}
    shaped = {
        **render,
        "nets": {**asked, "show": asked.get("show") or "listed", "exact": [*(asked.get("exact") or []), *names]},
    }
    if shaped.get("region") is None:
        around: dict[str, Any] = {"listed": True}
        if with_part and found.get("reference"):
            around["component"] = found["reference"]
        shaped["region"] = {"around": around}
    return shaped


def draw(
    render: Mapping[str, Any], found: Mapping[str, Any], run: Callable[[dict[str, Any]], _Answer]
) -> tuple[_Answer, dict[str, Any]]:
    """The picture and what it connects.

    Only the engine knows which parts have a footprint, so a part it cannot find is
    left out of the frame and reported (``onBoard`` false), not refused.
    """

    framed = found.get("reference") is not None and render.get("region") is None
    try:
        return run(request(render, found)), {**found, **({"onBoard": True} if framed else {})}
    except BadRequest as error:
        if not framed or error.code != "unknown-component":
            raise
    return run(request(render, found, with_part=False)), {**found, "onBoard": False}


__all__ = ["draw", "of_component", "of_net", "request"]
