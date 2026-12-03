"""``prism catalog``: catalog commands System Builder needs (mating pairs).

Registered by :func:`prism.cli.build_parser`. Same conventions as ``cli``:
a table by default, the raw JSON body with ``--json``.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from .client import Client

_PAIR_FIELDS = ("matedGapMm", "matedGapTolMm", "keyRelation", "pinMap")
_CLEARABLE = {"gap": "matedGapMm", "tolerance": "matedGapTolMm", "key-relation": "keyRelation", "pin-map": "pinMap"}


def _print_json(data: Any) -> None:
    print(json.dumps(data, indent=2, sort_keys=True))


def _cell(value: Any) -> str:
    if value is None:
        return "-"
    if isinstance(value, dict):
        return f"{len(value)} pins"
    return str(value)


def _mates_table(items: list[dict[str, Any]]) -> None:
    from .cli import _table

    _table(
        ["PARTNER", "MPN", "GAP MM", "TOL MM", "KEYS", "PIN MAP"],
        ([item.get("componentId", ""), item.get("mpn", ""), *(_cell(item.get(name)) for name in _PAIR_FIELDS)]
         for item in items),
    )


def _mates(client: Client, args: argparse.Namespace) -> int:
    page = client.list_mates_with(args.component) or {}
    if args.json:
        _print_json(page)
    else:
        _mates_table(page.get("items") or [])
    return 0


def _pin_map(text: str) -> dict[str, str]:
    """A JSON object, inline or ``@file``: this part's pin → the partner's pin."""

    raw = Path(text[1:]).read_text(encoding="utf-8") if text.startswith("@") else text
    value = json.loads(raw)
    if not isinstance(value, dict):
        raise ValueError("--pin-map takes a JSON object of this part's pin to the partner's pin")
    return {str(key): str(item) for key, item in value.items()}


def _pair(client: Client, args: argparse.Namespace) -> int:
    body: dict[str, Any] = {}
    if args.gap is not None:
        body["matedGapMm"] = args.gap
    if args.tolerance is not None:
        body["matedGapTolMm"] = args.tolerance
    if args.key_relation is not None:
        body["keyRelation"] = args.key_relation
    if args.pin_map is not None:
        body["pinMap"] = _pin_map(args.pin_map)
    for name in args.clear or ():
        body[_CLEARABLE[name]] = None
    page = client.set_pair_data(args.component, args.partner, body=body) or {}
    if args.json:
        _print_json(page)
    else:
        _mates_table([item for item in page.get("items") or [] if item.get("componentId") == args.partner])
    return 0


def register(commands: Any) -> None:
    catalog = commands.add_parser("catalog", help="Catalog parts System Builder uses")
    actions = catalog.add_subparsers(dest="action", required=True)

    mates = actions.add_parser("mates", help="The parts a part mates with, and how")
    mates.add_argument("component", help="catalog component id")
    mates.add_argument("--json", action="store_true", help="print the raw JSON")
    mates.set_defaults(handler=_mates)

    pair = actions.add_parser("pair", help="Set how two parts mate (pairs them if needed)")
    pair.add_argument("component", help="catalog component id")
    pair.add_argument("partner", help="the mating part's component id")
    pair.add_argument("--gap", type=float, help="signed datum-to-datum gap when fully mated, mm")
    pair.add_argument("--tolerance", type=float, help="allowed deviation of the gap, mm")
    pair.add_argument("--key-relation", choices=("aligned", "opposite", "either"))
    pair.add_argument("--pin-map", help="JSON object or @file: this part's pin to the partner's pin")
    pair.add_argument("--clear", action="append", choices=sorted(_CLEARABLE), help="clear a field (repeatable)")
    pair.add_argument("--json", action="store_true", help="print the raw JSON")
    pair.set_defaults(handler=_pair)
