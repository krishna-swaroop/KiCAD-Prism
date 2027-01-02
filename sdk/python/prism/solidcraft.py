"""Reads a harness's cables from a running SolidCraft: its 3D sketches and cable routes.

SolidCraft's own command-line tool speaks MCP on stdio and connects to the open
app once its user allows it (Preferences > Assistant > Agents through MCP). What is
written to a design is in :mod:`prism.cad_link`.
"""

from __future__ import annotations

import json
import math
import os
import select
import shutil
import subprocess
import time
import uuid
from pathlib import Path
from typing import Any, Iterable, Iterator, Mapping

from . import step_curves

_MAC = "/Applications/SolidCraft.app/Contents/MacOS/solidcraft-cli"
CLOSED = ("SolidCraft is not connected. Open it and turn on Preferences > Assistant > Agents through MCP > "
          "Let AI agents connect")


#: What only asks. Anything else may still be done after it is given up on, so it gets as long as the largest design takes.
_QUESTIONS = {"document.list", "document.revision", "document.inspect", "component.list", "component.metadata", "route.list", "timeline.inspect"}
_LONGEST_S = 3600.0
#: How old something half written must be before no link can still be writing it.
_LEFT_BEHIND_S = 24 * 3600


class SolidCraftError(Exception):
    """SolidCraft cannot be reached or refused a read."""


def find() -> str:
    """The command-line tool: ``SOLIDCRAFT_CLI``, the app's own, then the PATH, where an older one may be left."""
    found = os.environ.get("SOLIDCRAFT_CLI") or (_MAC if Path(_MAC).exists() else None) or shutil.which("solidcraft-cli")
    if not found:
        raise SolidCraftError("solidcraft-cli was not found; set SOLIDCRAFT_CLI to its path")
    return found


def cache_folder() -> Path:
    """Where files pass between Prism and SolidCraft. They hold whole designs, so only their owner may read them."""
    folder = Path.home() / ".cache" / "prism" / "cad"
    folder.mkdir(parents=True, exist_ok=True)
    folder.chmod(0o700)
    # What a link that was cut off left half written.
    for entry in [*folder.glob("*.json"), *folder.glob("*.step"), *folder.glob("out-*/*"), *folder.glob("*/.*")]:
        try:
            if time.time() - entry.stat().st_mtime > _LEFT_BEHIND_S:
                entry.unlink()
                if entry.parent != folder:
                    entry.parent.rmdir()
        except OSError:
            continue
    return folder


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

    def __init__(self, command: list[str] | None = None, *, headless: bool = False,
                 read_timeout: float = 30.0) -> None:
        self._headless = headless
        self._read_timeout = read_timeout
        self._has_document_revision: bool | None = None
        self._has_sketch_curves: bool | None = None
        self._buf = bytearray()
        self._count = 0
        self._process = subprocess.Popen(command or [find(), "mcp", "--compact"], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                         stderr=subprocess.DEVNULL, bufsize=0,
                                         # Ctrl-C stops the link, which still has to tidy up through this.
                                         start_new_session=True)
        try:
            self._ask("initialize", {"protocolVersion": "2025-06-18", "capabilities": {},
                                     "clientInfo": {"name": "prism-link", "version": "1"}})
            self._send({"jsonrpc": "2.0", "method": "notifications/initialized"})
        except BaseException:
            # Nobody has it yet to close it.
            self.close()
            raise

    def close(self) -> None:
        self._process.terminate()
        self._process.communicate()

    def _send(self, message: dict[str, Any]) -> None:
        assert self._process.stdin is not None
        try:
            self._process.stdin.write((json.dumps(message) + "\n").encode("utf-8"))
            self._process.stdin.flush()
        except OSError as failure:
            raise SolidCraftError("SolidCraft closed the connection") from failure

    def _readline(self, deadline: float | None) -> str:
        assert self._process.stdout is not None
        stdout = self._process.stdout
        while True:
            nl = self._buf.find(b"\n")
            if nl >= 0:
                raw = bytes(self._buf[:nl + 1])
                del self._buf[:nl + 1]
                return raw.decode("utf-8")
            try:
                fd = stdout.fileno()
            except (AttributeError, OSError, ValueError):
                line = stdout.readline()
                return line.decode("utf-8") if isinstance(line, bytes) else line
            wait = None if deadline is None else max(0.0, deadline - time.monotonic())
            if wait == 0.0 and deadline is not None:
                raise SolidCraftError("SolidCraft timed out")
            ready, _, _ = select.select([fd], [], [], wait)
            if not ready:
                raise SolidCraftError("SolidCraft timed out")
            chunk = os.read(fd, 65536)
            if not chunk:
                if self._buf:
                    raw = bytes(self._buf)
                    self._buf.clear()
                    return raw.decode("utf-8")
                return ""
            self._buf.extend(chunk)

    def _ask(self, method: str, params: dict[str, Any], *, longest: float = 0.0) -> dict[str, Any]:
        self._count += 1
        self._send({"jsonrpc": "2.0", "id": self._count, "method": method, "params": params})
        deadline = time.monotonic() + max(self._read_timeout, longest) if self._read_timeout > 0 else None
        while True:
            if deadline is not None and time.monotonic() >= deadline:
                raise SolidCraftError("SolidCraft timed out")
            line = self._readline(deadline)
            if not line:
                break
            answer = json.loads(line)
            if answer.get("id") == self._count and "method" not in answer:
                if "error" in answer:
                    raise SolidCraftError(str(answer["error"].get("message")))
                return answer["result"]
        raise SolidCraftError("SolidCraft closed the connection")

    def _tool(self, name: str, arguments: dict[str, Any]) -> dict[str, Any]:
        asks = name in ("inspect_design", "measure") or arguments.get("id") in _QUESTIONS
        result = self._ask("tools/call", {"name": name, "arguments": arguments}, longest=0.0 if asks else _LONGEST_S)
        texts = [part.get("text", "") for part in result.get("content") or []]
        if result.get("isError"):
            raise SolidCraftError(f"{arguments.get('id', name)}: {texts[0] if texts else 'failed'}")
        # Without the app it answers from an empty session of its own, and says so after the data.
        if not self._headless and any("headless" in text for text in texts[1:]):
            raise SolidCraftError(CLOSED)
        return json.loads(texts[0])

    def command(self, name: str, document: str | None = None, /, **params: Any) -> dict[str, Any]:
        return self._tool("call_command", {"id": name, "params": params, **({"document": document} if document else {})})

    def batch(self, commands: list[dict[str, Any]], document: str | None = None, *,
              coalesce_parameters: bool = False) -> list[dict[str, Any]]:
        """Run several commands in one MCP call."""
        steps = [{"command": c.get("command") or c["id"], "params": c.get("params") or {}} for c in commands]
        args: dict[str, Any] = {"commands": steps, "verbose": False}
        if document:
            args["document"] = document
        if coalesce_parameters:
            args["coalesce_parameters"] = True
        reply = self._tool("batch", args)
        return list(reply.get("results") or [])

    def designs(self) -> list[dict[str, Any]]:
        return self.command("document.list")["documents"]

    def revision(self, document: str) -> int:
        """A number that moves with every change. Costs about a millisecond."""
        if self._has_document_revision is not False:
            try:
                found = self.command("document.revision", document)
                if "revision" in found:
                    self._has_document_revision = True
                    return int(found["revision"])
                self._has_document_revision = False
            except SolidCraftError:
                self._has_document_revision = False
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
        found = self._tool("inspect_design", {"document": document, "measure": False, "sketches": sketches, "timeline": False,
                                              "bodies": False, "joints": False})
        for sketch in found.get("sketches") or []:
            if "wires" in sketch:
                # A loose point is listed as a wire, but is no curve and has no length.
                sketch["wires"] = [w for w in sketch["wires"] if w.get("points") != 1]
        return found

    def _measure_items(self, document: str, items: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """Measure each item independently: SolidCraft's ``measure`` treats 2+ items as a pair/circle."""
        if not items:
            return []
        if len(items) == 1:
            return list(self._tool("measure", {"document": document, "items": items})["items"])
        results = self.batch(
            [{"command": "inspect.measure", "params": {"items": [item]}} for item in items],
            document,
        )
        return [res["items"][0] for res in results]

    def curves(self, document: str, sketch: int, wires: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
        """A sketch's 3D curves as Prism takes them, in one call. SolidCraft measures them, so a spline's length is exact."""
        return self.all_curves(document, {sketch: wires}).get(sketch, {})

    def all_curves(self, document: str, sketches: Mapping[int, list[dict[str, Any]]]) -> dict[int, dict[str, dict[str, Any]]]:
        """``curves`` of several sketches, in one call."""
        every = [(sketch, w) for sketch, wires in sketches.items() for w in wires]
        found: dict[int, dict[str, dict[str, Any]]] = {}
        items = [{"type": "sketch_curve", "sketch": sketch, "id": w["id"]} for sketch, w in every]
        for (sketch, w), m in zip(every, self._measure_items(document, items)):
            found.setdefault(sketch, {})[w["id"]] = {"from": w["start"], "to": w["end"], "lengthMm": float(m["length_mm"])}
        return found

    def paths(self, document: str, sketch: int, folder: Path, *,
              wires: list[dict[str, Any]] | None = None) -> dict[str, list[list[float]]]:
        """The points along each 3D curve of a sketch, close together.

        SolidCraft only tells the ends of a curve. From 0.76 it writes the curves of one sketch to a file; before
        that they are read from a copy of the whole design, boards and all.
        """
        if wires is None:
            wires = [w for s in self.inspect(document, sketches=True)["sketches"] if s["id"] == sketch for w in s["wires"]]
        ends = {w["id"]: [w["start"], w["end"]] for w in wires}

        def these(found: Mapping[str, list[list[float]]]) -> bool:
            return ends.keys() <= found.keys() and all(
                math.dist(p, q) < 0.01 for c, pair in ends.items() for p, q in zip(pair, (found[c][0], found[c][-1])))

        alone = self._sketch_curves(document, sketch, folder)
        if alone is not None and these(alone):
            return alone
        path = folder / f"design-{uuid.uuid4().hex}.json"
        try:
            self.command("file.export", document, path=str(path), format="json")
            design = json.loads(path.read_text(encoding="utf-8"))
        finally:
            path.unlink(missing_ok=True)
        # The copy does not number its sketches, so the one with these very curves is taken.
        for found_wires in _wires(design):
            found = {w["id"]: w["pts"] for w in found_wires if w.get("pts")}
            if these(found):
                return found
        return {}

    def _sketch_curves(self, document: str, sketch: int, folder: Path) -> dict[str, list[list[float]]] | None:
        """One sketch's curves from a STEP file of them. None where SolidCraft cannot write one."""
        if self._has_sketch_curves is False:
            return None
        components = self.command("component.list", document)["components"]
        # Without a body named, every board would be written too. The design's own are a harness's tubes, mostly.
        small = [b for c in sorted(components, key=lambda c: c["id"] != 0) if not c["name"].startswith("Parts") for b in c["bodies"]]
        path = folder / f"curves-{uuid.uuid4().hex}.step"
        try:
            self.command("file.export_step", document, path=str(path), sketch_curves=[sketch], **({"bodies": small[:1]} if small else {}))
            return step_curves.read(path.read_text(encoding="utf-8"))
        except SolidCraftError as failure:
            if "sketch_curves" in str(failure):
                self._has_sketch_curves = False
            return None
        except (OSError, ValueError, KeyError, IndexError, ZeroDivisionError):
            return None
        finally:
            path.unlink(missing_ok=True)

    def routes(self, document: str, *, skip: int | Iterable[int] | None = None,
               state: dict[str, Any] | None = None) -> list[dict[str, Any]]:
        """Every 3D sketch and cable route, as Prism's CAD link takes them.

        SolidCraft has no way to edit a cable route by hand, so a sketch is what a person draws.
        """
        skips = {skip} if isinstance(skip, int) else set(skip or ())
        inspected = state if state is not None else self.inspect(document, sketches=True)
        sketches = [s for s in inspected.get("sketches") or [] if s.get("wires") and s["id"] not in skips]
        items = [{"type": "sketch_curve", "sketch": s["id"], "id": w["id"]} for s in sketches for w in s["wires"]]
        measured = self._measure_items(document, items)
        cursor = 0
        drawn = []
        for sketch in sketches:
            count = len(sketch["wires"])
            chunk = measured[cursor:cursor + count]
            cursor += count
            drawn.append({
                "name": sketch["name"],
                "curves": [
                    {"from": w["start"], "to": w["end"], "lengthMm": float(m["length_mm"])}
                    for w, m in zip(sketch["wires"], chunk)
                ],
            })
        return drawn + [{
            "name": route["name"], "odMm": route.get("od"), "lengthsMm": route.get("lengths"),
            "anchors": [{"at": anchor.get("at"), "roundMm": anchor.get("radius") if anchor.get("round") else None}
                        for anchor in route["anchors"]],
        } for route in self.command("route.list", document)["routes"]]
