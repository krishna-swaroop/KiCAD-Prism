"""Reads a harness's cables from a running SolidCraft: its 3D sketches and cable routes.

SolidCraft's own command-line tool speaks MCP on stdio and connects to the open
app once its user allows it (Preferences > Assistant > Agents through MCP). What is
written to a design is in :mod:`prism.cad_link`.
"""

from __future__ import annotations

import json
import math
import os
import shutil
import subprocess
import uuid
from pathlib import Path
from typing import Any, Iterator

_MAC = "/Applications/SolidCraft.app/Contents/MacOS/solidcraft-cli"
CLOSED = ("SolidCraft is not connected. Open it and turn on Preferences > Assistant > Agents through MCP > "
          "Let AI agents connect")


class SolidCraftError(Exception):
    """SolidCraft cannot be reached or refused a read."""


def find() -> str:
    """The command-line tool: ``SOLIDCRAFT_CLI``, the PATH, then the usual place."""
    found = os.environ.get("SOLIDCRAFT_CLI") or shutil.which("solidcraft-cli") or (_MAC if Path(_MAC).exists() else None)
    if not found:
        raise SolidCraftError("solidcraft-cli was not found; set SOLIDCRAFT_CLI to its path")
    return found


def _wires(node: Any) -> Iterator[list[dict[str, Any]]]:
    """Every list of 3D curves in a design's file."""
    if isinstance(node, dict):
        if isinstance(node.get("wires"), list):
            yield node["wires"]
        for value in node.values():
            yield from _wires(value)
    elif isinstance(node, list):
        for value in node:
            yield from _wires(value)


class SolidCraft:
    """One connection. ``headless`` accepts a session with no window, for tests."""

    def __init__(self, command: list[str] | None = None, *, headless: bool = False) -> None:
        self._headless = headless
        self._count = 0
        self._process = subprocess.Popen(command or [find(), "mcp"], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                         stderr=subprocess.DEVNULL, text=True, encoding="utf-8")
        self._ask("initialize", {"protocolVersion": "2025-06-18", "capabilities": {},
                                 "clientInfo": {"name": "prism-link", "version": "1"}})
        self._send({"jsonrpc": "2.0", "method": "notifications/initialized"})

    def close(self) -> None:
        self._process.terminate()
        self._process.communicate()

    def _send(self, message: dict[str, Any]) -> None:
        assert self._process.stdin is not None
        try:
            self._process.stdin.write(json.dumps(message) + "\n")
            self._process.stdin.flush()
        except OSError as failure:
            raise SolidCraftError("SolidCraft closed the connection") from failure

    def _ask(self, method: str, params: dict[str, Any]) -> dict[str, Any]:
        self._count += 1
        self._send({"jsonrpc": "2.0", "id": self._count, "method": method, "params": params})
        assert self._process.stdout is not None
        for line in self._process.stdout:
            answer = json.loads(line)
            if answer.get("id") == self._count and "method" not in answer:
                if "error" in answer:
                    raise SolidCraftError(str(answer["error"].get("message")))
                return answer["result"]
        raise SolidCraftError("SolidCraft closed the connection")

    def _tool(self, name: str, arguments: dict[str, Any]) -> dict[str, Any]:
        result = self._ask("tools/call", {"name": name, "arguments": arguments})
        texts = [part.get("text", "") for part in result.get("content") or []]
        if result.get("isError"):
            raise SolidCraftError(f"{arguments.get('id', name)}: {texts[0] if texts else 'failed'}")
        # Without the app it answers from an empty session of its own, and says so after the data.
        if not self._headless and any("headless" in text for text in texts[1:]):
            raise SolidCraftError(CLOSED)
        return json.loads(texts[0])

    def command(self, name: str, document: str | None = None, /, **params: Any) -> dict[str, Any]:
        return self._tool("call_command", {"id": name, "params": params, **({"document": document} if document else {})})

    def designs(self) -> list[dict[str, Any]]:
        return self.command("document.list")["documents"]

    def revision(self, document: str) -> int:
        """A number that moves with every change. Costs about a millisecond."""
        return int(self.inspect(document, sketches=False)["revision"])

    def assembly(self, document: str, folder: Path) -> bytes:
        """The whole design as a STEP assembly. The same design gives the same bytes."""
        path = folder / f"assembly-{uuid.uuid4().hex}.step"
        try:
            self.command("file.export_step", document, path=str(path), instance_suffix=False)
            data = path.read_bytes()
        finally:
            path.unlink(missing_ok=True)
        # The header says when it was written, and to which file.
        start = data.find(b"FILE_NAME(")
        end = data.find(b";", start)
        return data if start < 0 or end < 0 else data[:start] + b"FILE_NAME('','',(''),(''),'','','')" + data[end:]

    def inspect(self, document: str, *, sketches: bool) -> dict[str, Any]:
        return self._tool("inspect_design", {"document": document, "measure": False, "sketches": sketches, "timeline": False,
                                             "bodies": False, "joints": False})

    def curve(self, document: str, sketch: int, wire: dict[str, Any]) -> dict[str, Any]:
        """A sketch's 3D curve as Prism takes it. SolidCraft measures it, so a spline's length is exact."""
        item = {"type": "sketch_curve", "sketch": sketch, "id": wire["id"]}
        measured = self._tool("measure", {"document": document, "items": [item]})["items"][0]
        return {"from": wire["start"], "to": wire["end"], "lengthMm": float(measured["length_mm"])}

    def paths(self, document: str, sketch: int, folder: Path) -> dict[str, list[list[float]]]:
        """The points along each 3D curve of a sketch, close together.

        SolidCraft only tells the ends of a curve, so they are read from a copy of the design.
        """
        path = folder / f"design-{uuid.uuid4().hex}.json"
        try:
            self.command("file.export", document, path=str(path), format="json")
            design = json.loads(path.read_text(encoding="utf-8"))
        finally:
            path.unlink(missing_ok=True)
        ends = {w["id"]: [w["start"], w["end"]] for s in self.inspect(document, sketches=True)["sketches"] if s["id"] == sketch for w in s["wires"]}
        # The copy does not number its sketches, so the one with these very curves is taken.
        for wires in _wires(design):
            found = {w["id"]: w["pts"] for w in wires if w.get("pts")}
            if ends.keys() <= found.keys() and all(math.dist(p, q) < 0.01 for c, pair in ends.items() for p, q in zip(pair, (found[c][0], found[c][-1]))):
                return found
        return {}

    def routes(self, document: str, *, skip: int | None = None) -> list[dict[str, Any]]:
        """Every 3D sketch and cable route, as Prism's CAD link takes them.

        SolidCraft has no way to edit a cable route by hand, so a sketch is what a person draws.
        """
        drawn = [{"name": sketch["name"], "curves": [self.curve(document, sketch["id"], wire) for wire in sketch["wires"]]}
                 for sketch in self.inspect(document, sketches=True).get("sketches") or [] if sketch.get("wires") and sketch["id"] != skip]
        return drawn + [{
            "name": route["name"], "odMm": route.get("od"), "lengthsMm": route.get("lengths"),
            "anchors": [{"at": anchor.get("at"), "roundMm": anchor.get("radius") if anchor.get("round") else None}
                        for anchor in route["anchors"]],
        } for route in self.command("route.list", document)["routes"]]
