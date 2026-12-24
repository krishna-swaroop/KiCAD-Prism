"""What each edit of a system takes: ``ops.json``, which the API, the SDK, the CLI, MCP and the docs all read.

``native/src/rs/prism-systems/tests/reference.rs`` holds the file to the engine: every op is in it, every example
applies, and each shape has the fields the engine reads.
"""

from __future__ import annotations

import functools
import json
from pathlib import Path
from typing import Any, Iterable

from app.core import errors

_FILE = Path(__file__).with_name("ops.json")


class UnknownOp(errors.NotFound):
    code = "system_op_not_found"


@functools.cache
def reference() -> dict[str, Any]:
    return json.loads(_FILE.read_text(encoding="utf-8"))


def read(names: Iterable[str] = ()) -> dict[str, Any]:
    """The whole reference, or only the ops in ``names`` and the shapes they take."""
    whole = reference()
    wanted = list(dict.fromkeys(names))
    if not wanted:
        return whole
    ops = {op["op"]: op for op in whole["ops"]}
    if unknown := [name for name in wanted if name not in ops]:
        raise UnknownOp(f"No op is called {', '.join(unknown)}. They are: {', '.join(ops)}")
    shapes = {shape["name"]: shape for shape in whole["shapes"]}
    found = [ops[name] for name in wanted]
    taken: set[str] = set()
    left = list(found)
    while left:
        for field in left.pop()["fields"]:
            for name in field.get("shapes", ()):
                if name not in taken:
                    taken.add(name)
                    left.append(shapes[name])
    return {"about": whole["about"], "ops": found, "shapes": [shape for name, shape in shapes.items() if name in taken]}


__all__ = ["UnknownOp", "read", "reference"]
