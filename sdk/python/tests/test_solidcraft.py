"""Reading SolidCraft over its MCP server, against a stand-in that answers the same way."""

from __future__ import annotations

import io
import json
import os
import sys
import tempfile
import time
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from prism import Client, PrismError, cli, solidcraft  # noqa: E402

STAND_IN = '''
import json, sys
DESIGNS = {"documents": [{"document_id": "d1", "name": "Bracket", "path": None, "active": False},
                         {"document_id": "d2", "name": "Sat", "path": "/cad/sat.sc", "active": True}]}
ROUTES = {"routes": [{"route": "r1", "name": "B1", "od": 6, "lengths": None, "anchors": [
    {"at": [0, 0, 0], "round": False}, {"at": [50, 0, 0], "radius": 20, "round": True},
    {"at": [50, 9, 0], "radius": 20, "round": False}, {"state": "broken"}]}]}
for line in sys.stdin:
    ask = json.loads(line)
    if "id" not in ask:
        continue
    params = ask["params"]
    if ask["method"] == "initialize":
        result = {}
    else:
        name = params["arguments"].get("id")
        if name == "file.export_step":
            open(params["arguments"]["params"]["path"], "w").write(f"HEADER;FILE_NAME('{params['arguments']['params']['path']}','now');ENDSEC;")
        SKETCHES = [{"id": 3, "name": "B9", "wires": [{"id": "w1", "start": [0, 0, 0], "end": [9, 0, 0]}]}, {"id": 4, "name": "Outline", "wires": []}]
        if params["name"] == "inspect_design":
            data = {"revision": 7, "sketches": SKETCHES}
        elif params["name"] == "measure":
            data = {"items": [{"length_mm": 12.5} for _ in params["arguments"]["items"]]}
        elif params["name"] == "batch":
            data = {"ok": True, "results": [
                {"items": [{"length_mm": 12.5}]} if (step.get("command") or step.get("id")) == "inspect.measure" else {}
                for step in params["arguments"]["commands"]
            ]}
        else:
            data = {"document.list": DESIGNS, "document.revision": {"revision": 7}, "route.list": ROUTES, "file.export_step": {}}[name]
        result = {"content": [{"type": "text", "text": json.dumps(data)}] + EXTRA}
    print(json.dumps({"jsonrpc": "2.0", "method": "notifications/progress"}))
    print(json.dumps({"jsonrpc": "2.0", "id": ask["id"], "result": result}), flush=True)
'''


class SolidCraftTests(unittest.TestCase):
    def setUp(self) -> None:
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)

    def command(self, extra: str = "[]") -> list[str]:
        script = self.folder / "stand_in.py"
        script.write_text(f"EXTRA = {extra}\n{STAND_IN}")
        return [sys.executable, str(script)]

    def test_a_3d_sketch_is_read_as_its_curves(self) -> None:
        cad = solidcraft.SolidCraft(self.command())
        self.addCleanup(cad.close)
        self.assertEqual(cad.routes("d2")[:-1], [{"name": "B9", "curves": [{"from": [0, 0, 0], "to": [9, 0, 0], "lengthMm": 12.5}]}])

    def test_a_route_is_read_as_its_corners(self) -> None:
        cad = solidcraft.SolidCraft(self.command())
        self.addCleanup(cad.close)
        self.assertEqual(cad.revision("d2"), 7)
        self.assertEqual(cad.routes("d2")[-1:], [{"name": "B1", "odMm": 6, "lengthsMm": None, "anchors": [
            {"at": [0, 0, 0], "roundMm": None}, {"at": [50, 0, 0], "roundMm": 20},
            {"at": [50, 9, 0], "roundMm": None}, {"at": None, "roundMm": None}]}])

    def test_a_session_without_the_app_is_not_taken_for_an_empty_design(self) -> None:
        cad = solidcraft.SolidCraft(self.command('[{"type": "text", "text": "running headless"}]'))
        self.addCleanup(cad.close)
        with self.assertRaisesRegex(solidcraft.SolidCraftError, "Let AI agents connect"):
            cad.designs()

    def test_link_once_sends_the_active_design(self) -> None:
        calls = []

        def transport(method, url, headers, body):
            calls.append((method, url, json.loads(body)))
            answer = {"link": {}, "bundles": [{"bundle": f"b{n}", "state": s} for n, s in enumerate(("changed", "missing", "broken"))], "unmatched": []}
            return 200, {"content-type": "application/json"}, json.dumps(answer).encode()

        opened = solidcraft.SolidCraft(self.command())
        error = io.StringIO()
        client = Client("https://prism.example", token="t", transport=transport)
        with (patch.object(solidcraft, "SolidCraft", lambda command: opened), patch.object(solidcraft, "find", lambda: "x"),
              patch.object(Path, "home", lambda: self.folder), patch.object(cli, "Client", lambda: client),
              redirect_stderr(error), redirect_stdout(io.StringIO())):
            code = cli.main(["systems", "link", "sys_1", "h1", "--once", "--read-only"])
        self.assertEqual(code, 0)
        (method, url, body), = calls
        self.assertEqual((method, url.split("/systems/")[1]), ("PUT", "sys_1/harnesses/h1/cad"))
        self.assertEqual((body["design"], len(body["routes"])), ({"id": "/cad/sat.sc", "name": "Sat"}, 2))
        self.assertIn("Sat: 0 agree, 1 differ, 1 not routed; cannot be measured: B2", error.getvalue())

    def test_batched_curves_skip_set_and_batch_helper(self) -> None:
        cad = solidcraft.SolidCraft(self.command())
        self.addCleanup(cad.close)
        measured = cad.curves("d2", 3, [{"id": "w1", "start": [0, 0, 0], "end": [9, 0, 0]},
                                        {"id": "w2", "start": [9, 0, 0], "end": [9, 5, 0]}])
        self.assertEqual(sorted(measured), ["w1", "w2"])
        self.assertEqual(len(cad.routes("d2", skip={3})), 1)
        self.assertEqual(len(cad.batch([{"id": "a"}, {"command": "b"}], "d2")), 2)

    def test_the_open_design_is_sent_as_an_assembly_without_what_differs_each_time(self) -> None:
        sent = []

        def transport(method, url, headers, body):
            sent.append((method, url.split("/systems/")[1], body))
            return 201, {"content-type": "application/json"}, b'{"key": "k", "name": "Sat.step"}'

        opened = solidcraft.SolidCraft(self.command())
        client = Client("https://prism.example", token="t", transport=transport)
        with (patch.object(solidcraft, "SolidCraft", lambda command: opened), patch.object(solidcraft, "find", lambda: "x"),
              patch.object(Path, "home", lambda: self.folder), patch.object(cli, "Client", lambda: client), redirect_stdout(io.StringIO())):
            self.assertEqual(cli.main(["systems", "assembly", "sys_1"]), 0)
        self.assertEqual(sent, [("POST", "sys_1/assemblies?name=Sat.step", b"HEADER;FILE_NAME('','',(''),(''),'','','');ENDSEC;")])
        self.assertEqual(list((self.folder / ".cache" / "prism" / "cad").iterdir()), [])

    def test_only_a_question_is_given_up_on_soon(self) -> None:
        cad = solidcraft.SolidCraft(self.command())
        self.addCleanup(cad.close)
        waits = {}
        with patch.object(cad, "_ask", lambda _method, params, *, longest: waits.update({params["arguments"].get("id", params["name"]): longest})
                          or {"content": [{"type": "text", "text": "{}"}]}):
            for name in ("document.revision", "file.export_step", "file.insert_mesh", "sketch.finish"):
                cad.command(name, "d2")
            cad.inspect("d2", sketches=True)
        self.assertEqual({name for name, longest in waits.items() if longest}, {"file.export_step", "file.insert_mesh", "sketch.finish"})

    def test_a_change_may_take_longer_than_a_question(self) -> None:
        slow = STAND_IN.replace("    params = ask", "    import time; time.sleep(0.6 if ask['method'] != 'initialize' else 0)\n    params = ask")
        script = self.folder / "slow.py"
        script.write_text(f"EXTRA = []\n{slow}")
        cad = solidcraft.SolidCraft([sys.executable, str(script)], read_timeout=30)
        self.addCleanup(cad.close)
        cad._read_timeout = 0.2
        with self.assertRaisesRegex(solidcraft.SolidCraftError, "timed out"):
            cad.designs()
        cad.command("file.export_step", "d2", path=str(self.folder / "x.step"))

    def test_ctrl_c_does_not_reach_solidcraft(self) -> None:
        cad = solidcraft.SolidCraft(self.command())
        self.addCleanup(cad.close)
        self.assertNotEqual(os.getpgid(cad._process.pid), os.getpgid(0))

    def test_designs_kept_between_the_two_are_only_their_owners(self) -> None:
        folder = self.folder / ".cache" / "prism" / "cad"
        (folder / "board").mkdir(parents=True)
        (folder / "out-1").mkdir()
        folder.chmod(0o755)
        kept, new = folder / "board" / "Board.kicad_pcb", folder / "design-2.json"
        left = [folder / "board" / ".half", folder / "design-1.json", folder / "assembly-1.step", folder / "out-1" / "part.glb"]
        for file in (kept, new, *left):
            file.write_text("x")
        for file in (kept, *left):
            os.utime(file, (time.time() - 90_000,) * 2)
        with patch.object(Path, "home", lambda: self.folder):
            self.assertEqual(solidcraft.cache_folder(), folder)
        self.assertEqual(folder.stat().st_mode & 0o777, 0o700)
        self.assertEqual({f for f in folder.rglob("*") if f.is_file()}, {kept, new})

    def test_an_edit_made_while_the_design_is_read_is_read_too(self) -> None:
        from test_cad_place import Design, columns, item, scene

        class Edited(Design):
            revision_now = 1

            def revision(self, _document):
                return self.revision_now

            def close(self):
                pass

            def command(self, name, document, /, **params):
                answer = super().command(name, document, **params)
                if name == "component.list" and self.revision_now == 1 and "component.create" in self.calls:
                    self.revision_now = 2
                    for at in self.occurrences.values():
                        at["at"] = columns([500, 0, 0]) if at["parent"] == 0 else at["at"]
                return answer

        sent, waits = [], [NotImplementedError]

        class Server:
            base_url, token, timeout = "", "", 1

            def keep_connection(self):
                pass

            def get_system_if_changed(self, _system, etag):
                return None if etag else {"etag": "e1", "document": {}}

            def get_system_scene(self, _system):
                return {"status": "ready", "etag": "e1", **scene(item("a"))}

            def get_system_board_file(self, _system, *, at, file):
                if file == "parts.glb" and waits:
                    waits.pop()
                    raise PrismError(409, "system_board_file_pending", "still being made")
                return b"data"

            def put_system_cad(self, _system, body):
                sent.append(body)
                if len(sent) > 5:
                    raise KeyboardInterrupt

        design = Edited()
        with (patch.object(solidcraft, "SolidCraft", lambda command: design), patch.object(solidcraft, "find", lambda: "x"),
              patch.object(Path, "home", lambda: self.folder), patch.object(cli, "Client", Server), patch.object(time, "sleep", lambda _s: None),
              redirect_stderr(io.StringIO()) as error):
            self.assertEqual(cli.main(["systems", "link", "sys_1"]), 0)
        self.assertEqual(sent[-1]["items"][0]["translationMm"], [500, 0, 0])
        # Its parts were not there yet the first time.
        self.assertIsNone(sent[0]["caughtUp"])
        self.assertEqual(sent[-1]["caughtUp"], "e1")
        self.assertEqual(error.getvalue().count("waiting for its board"), 1)


if __name__ == "__main__":
    unittest.main()
