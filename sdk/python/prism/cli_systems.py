"""``prism systems``: System Builder systems (list, show, create, delete, apply a plan).

Registered by :func:`prism.cli.build_parser`. Same conventions as ``cli``: a
table by default, the raw JSON body with ``--json``. A write is sent at the
revision given with ``--revision``; without it, at the revision read just
before, so a plan written against an older revision should name it.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

from .client import Client


def _print_json(data: Any) -> None:
    print(json.dumps(data, indent=2, sort_keys=True))


def _etag(client: Client, system_id: str, revision: int | None) -> str:
    if revision is None:
        return (client.get_system(system_id) or {})["etag"]
    return f'"system:{system_id}:{revision}"'


def _summary_table(items: list[dict[str, Any]]) -> None:
    from .cli import _table

    _table(["ID", "NAME", "REVISION", "UPDATED BY", "UPDATED"],
           ([item.get("id", ""), item.get("name", ""), str(item.get("revision", "")), item.get("updatedBy", ""),
             item.get("updatedAt", "")] for item in items))


def _counts(system: dict[str, Any]) -> None:
    from .cli import _table

    document = system.get("document") or {}
    _summary_table([system])
    print()
    _table(["OCCURRENCES", "CONNECTIONS", "SUB-PORTS", "EXPORTS"],
           [[str(len(document.get(key) or [])) for key in ("occurrences", "connections", "subports", "exports")]])


def _list(client: Client, args: argparse.Namespace) -> int:
    page = client.list_systems() or {}
    _print_json(page) if args.json else _summary_table(page.get("items") or [])
    return 0


def _show(client: Client, args: argparse.Namespace) -> int:
    system = client.get_system(args.system) or {}
    _print_json(system) if args.json else _counts(system)
    return 0


def _create(client: Client, args: argparse.Namespace) -> int:
    system = client.create_system(body={"name": args.name, "folderId": args.folder}) or {}
    _print_json(system) if args.json else _summary_table([system])
    return 0


def _delete(client: Client, args: argparse.Namespace) -> int:
    client.delete_system(args.system, if_match=_etag(client, args.system, args.revision))
    print(f"deleted {args.system}")
    return 0


def _plan(text: str) -> list[dict[str, Any]]:
    """A plan file (or ``-`` for stdin): a JSON list of ops, or ``{"ops": [...]}``."""

    raw = sys.stdin.read() if text == "-" else Path(text).read_text(encoding="utf-8")
    plan = json.loads(raw)
    ops = plan.get("ops") if isinstance(plan, dict) else plan
    if not isinstance(ops, list) or not ops:
        raise ValueError("a plan is a JSON list of ops, or an object with an 'ops' list")
    return ops


def _apply(client: Client, args: argparse.Namespace) -> int:
    ops = _plan(args.plan)
    result = client.apply_system_ops(args.system, body={"ops": ops, "dryRun": args.dry_run},
                                     if_match=_etag(client, args.system, args.revision)) or {}
    if args.json:
        _print_json(result)
        return 0
    _counts(result)
    state = "dry run, nothing stored" if result.get("dryRun") else ("applied" if result.get("changed") else "no change")
    print(f"\n{len(ops)} ops: {state}")
    return 0


def register(commands: Any) -> None:
    systems = commands.add_parser("systems", help="System Builder systems")
    actions = systems.add_subparsers(dest="action", required=True)

    listing = actions.add_parser("list", help="The systems you can see")
    listing.add_argument("--json", action="store_true", help="print the raw JSON")
    listing.set_defaults(handler=_list)

    show = actions.add_parser("show", help="A system's revision and what it holds")
    show.add_argument("system", help="system id")
    show.add_argument("--json", action="store_true", help="print the document as JSON")
    show.set_defaults(handler=_show)

    create = actions.add_parser("create", help="Create an empty system")
    create.add_argument("name")
    create.add_argument("--folder", help="project folder id; it decides who can see the system")
    create.add_argument("--json", action="store_true", help="print the raw JSON")
    create.set_defaults(handler=_create)

    delete = actions.add_parser("delete", help="Delete a system (its releases stay)")
    delete.add_argument("system", help="system id")
    delete.add_argument("--revision", type=int, help="the revision you read (default: the current one)")
    delete.set_defaults(handler=_delete)

    apply = actions.add_parser("apply", help="Apply a plan of ops, all or nothing")
    apply.add_argument("system", help="system id")
    apply.add_argument("plan", help="JSON file of ops, or - for stdin")
    apply.add_argument("--dry-run", action="store_true", help="show the result without storing it")
    apply.add_argument("--revision", type=int, help="the revision the plan was written against (default: current)")
    apply.add_argument("--json", action="store_true", help="print the raw JSON")
    apply.set_defaults(handler=_apply)
