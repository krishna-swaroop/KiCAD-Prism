"""Write the docs page of System Builder's ops from ``backend/app/systems/ops.json``.

    python backend/scripts/export_system_ops_page.py
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "backend" / "app" / "systems" / "ops.json"
PAGE = ROOT / "website" / "src" / "content" / "docs" / "automate" / "system-ops.md"

_HEAD = """---
title: System Builder ops
description: Every op a script can apply to a system, with its fields and an example.
sidebar:
  order: 4
---

A script edits a system by sending ops. Apply them with `prism systems apply`, with `Client.apply_system_ops` in Python, or with the `apply_system_ops` MCP tool. [Connect boards into a system](/KiCAD-Prism/use/system-builder/) and [Design a harness](/KiCAD-Prism/use/harnesses/) explain the same steps in the browser.

This page is also in the terminal: `prism systems ops` lists the ops, and `prism systems ops connect` shows one in full.

"""


def _cell(text: str) -> str:
    return text.replace("|", "\\|")


def _takes(field: dict[str, Any]) -> str:
    """The description, with the shapes it takes as links."""
    text = _cell(field["description"])
    loose = []
    for name in field.get("shapes", ()):
        if f"`{name}`" in text:
            text = text.replace(f"`{name}`", f"[`{name}`](#{name.lower()})", 1)
        else:
            loose.append(f"[`{name}`](#{name.lower()})")
    return f"{text} See {', '.join(loose)}." if loose else text


def _fields(entry: dict[str, Any]) -> list[str]:
    if not entry["fields"]:
        return []
    return ["| Field | Required | What it is |", "| --- | --- | --- |",
            *(f"| `{f['name']}` | {'Yes' if f['required'] else ''} | {_takes(f)} |" for f in entry["fields"]), ""]


def page(reference: dict[str, Any]) -> str:
    lines = [_HEAD + "\n\n".join(reference["about"]), ""]
    group = None
    for op in reference["ops"]:
        if op["group"] != group:
            group = op["group"]
            lines += [f"## {group}", ""]
        lines += [f"### {op['op']}", "", op["description"], "", *_fields(op), "```json", json.dumps(op["example"], ensure_ascii=False), "```", ""]
    lines += ["## Shapes", "", "What the fields above take.", ""]
    for shape in reference["shapes"]:
        lines += [f"### {shape['name']}", "", shape["description"], "", *_fields(shape)]
    return "\n".join(lines).rstrip("\n") + "\n"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=PAGE)
    args = parser.parse_args()
    args.output.write_text(page(json.loads(SOURCE.read_text(encoding="utf-8"))), encoding="utf-8")


if __name__ == "__main__":
    main()
