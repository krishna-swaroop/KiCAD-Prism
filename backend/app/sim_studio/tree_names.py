"""What a person calls an element of the power tree: the part's reference and the net, not the element's id."""

from __future__ import annotations

from typing import Any, Mapping

from app.sim_studio.board_facts import split_ref


def _item(document: Mapping[str, Any], collection: str, ident: str) -> Mapping[str, Any]:
    return next((item for item in document.get(collection) or [] if item["id"] == ident), {})


def rail_name(document: Mapping[str, Any], ident: str | None) -> str:
    """The rail's net without its board and sheet path."""

    net = _item(document, "rails", ident or "").get("net")
    return split_ref(net)[1].rsplit("/", 1)[-1] if net else str(ident)


def element_name(document: Mapping[str, Any], collection: str, ident: str) -> tuple[str, str | None] | None:
    """The part of a load, source or converter and, where the part alone could mean several, its rail; None when no part is named."""

    item = _item(document, collection, ident) if collection in ("loads", "sources", "converters") else {}
    component = item.get("component")
    if not component:
        return None
    rail = item.get("rail")
    if collection == "converters":
        rail = _item(document, "sources", item["output_source"]).get("rail")
    alike = sum(other.get("component") == component for other in document[collection])
    return split_ref(component)[1], rail_name(document, rail) if rail and (collection == "loads" or alike > 1) else None


def phrase(document: Mapping[str, Any], collection: str, ident: str) -> str:
    """The element as the subject of a sentence: ``IC1 on +3V3``."""

    if collection == "rails":
        return rail_name(document, ident)
    part, rail = element_name(document, collection, ident) or (f"{collection[:-1].capitalize()} {ident}", None)
    return f"{part} on {rail}" if rail else part
