"""The unit of the Mass field on KiCad symbols, chosen per installation.

The catalog stores mass in grams (``mass_g``). ``CATALOG_MASS_UNIT`` decides
what Prism writes onto placed symbols and reads back from imported ones:
``g`` writes ``Mass (g)`` with the stored value, ``mg`` writes ``Mass (mg)``
with the value times 1000. Only this boundary converts; the catalog, its API
and its exports keep grams.
"""

from __future__ import annotations

from decimal import Decimal, InvalidOperation

from app.core.config import settings

GRAMS_LABEL = "Mass (g)"
MILLIGRAMS_LABEL = "Mass (mg)"
SYMBOL_LABELS = (GRAMS_LABEL, MILLIGRAMS_LABEL)
_FACTOR = Decimal(1000)


def in_milligrams() -> bool:
    return str(settings.CATALOG_MASS_UNIT).strip().lower() == "mg"


def symbol_label() -> str:
    """The symbol field Prism writes the mass into."""
    return MILLIGRAMS_LABEL if in_milligrams() else GRAMS_LABEL


def _format(value: Decimal) -> str:
    text = format(value.normalize(), "f")
    return text.rstrip("0").rstrip(".") if "." in text else text


def _scaled(value: str, factor: Decimal, *, multiply: bool) -> str:
    """``value`` scaled by ``factor``; text that is not a number (``NA``) is kept as written."""
    text = str(value or "").strip()
    if not text:
        return ""
    try:
        number = Decimal(text)
    except InvalidOperation:
        return text
    if not number.is_finite():
        return text
    return _format(number * factor if multiply else number / factor)


def symbol_value(grams: str) -> str:
    """The stored grams as the symbol shows them."""
    return _scaled(grams, _FACTOR, multiply=True) if in_milligrams() else str(grams or "")


def grams_from_symbol(fields: dict[str, str]) -> str:
    """Grams from a symbol's fields: ``Mass (g)`` as written, else ``Mass (mg)`` divided by 1000."""
    grams = str(fields.get(GRAMS_LABEL) or "").strip()
    if grams:
        return grams
    return _scaled(str(fields.get(MILLIGRAMS_LABEL) or ""), _FACTOR, multiply=False)


__all__ = [
    "GRAMS_LABEL",
    "MILLIGRAMS_LABEL",
    "SYMBOL_LABELS",
    "grams_from_symbol",
    "in_milligrams",
    "symbol_label",
    "symbol_value",
]
