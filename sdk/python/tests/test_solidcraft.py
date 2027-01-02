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


#: A spline, a line and half a circle, as SolidCraft 0.80 writes them.
CURVES = """DATA;
#10=CARTESIAN_POINT('',(0.0,0.0,0.0));
#11=CARTESIAN_POINT('',(1.0,1.0,0.0));
#12=CARTESIAN_POINT('',(2.0,1.0,0.0));
#13=CARTESIAN_POINT('',(3.0,0.0,0.0));
#14=CARTESIAN_POINT('',(3.0,5.0,0.0));
#15=DIRECTION('',(0.0,0.0,1.0));
#16=DIRECTION('',(1.0,0.0,0.0));
#17=AXIS2_PLACEMENT_3D('',#10,#15,#16);
#20=B_SPLINE_CURVE_WITH_KNOTS('w1',3,(#10,#11,#12,#13),.UNSPECIFIED.,.F.,.U.,(4,4),(0.0,1.E0),.UNSPECIFIED.);
#21=VECTOR('',#16,1.0);
#22=LINE('',#13,#21);
#23=TRIMMED_CURVE('w2',#22,(#13,PARAMETER_VALUE(0.0)),(#14,PARAMETER_VALUE(5.0)),.T.,.PARAMETER.);
#24=CIRCLE('',#17,1.0);
#25=TRIMMED_CURVE('w3',#24,(#10,PARAMETER_VALUE(0.0)),(#10,PARAMETER_VALUE(3.141592653589793)),.T.,.PARAMETER.);
#30=GEOMETRIC_CURVE_SET('H',(#20,#23,#25));
ENDSEC;
"""


class SolidCraftTests(unittest.TestCase):
    def setUp(self) -> None:
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)

    def command(self, extra: str = "[]") -> list[str]:
        script = self.folder / "stand_in.py"
        script.write_text(f"EXTRA = {extra}\n{STAND_IN}")
        return [sys.executable, str(script)]

    def opening(self):
        """What each connection was asked for with, and what makes one."""
        real, asked, command = solidcraft.SolidCraft, [], self.command()
        return asked, lambda wanted: (asked.append(wanted), real(command))[1]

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

    def test_a_connection_that_is_refused_leaves_no_process(self) -> None:
        script = self.folder / "refuses.py"
        script.write_text("import json, sys, time\nask = json.loads(sys.stdin.readline())\n"
                          "print(json.dumps({'jsonrpc': '2.0', 'id': ask['id'], 'error': {'message': 'no'}}), flush=True)\ntime.sleep(60)\n")
        real, started = solidcraft.subprocess.Popen, []
        with (patch.object(solidcraft.subprocess, "Popen", lambda *args, **options: started.append(real(*args, **options)) or started[-1]),
              self.assertRaises(solidcraft.SolidCraftError)):
            solidcraft.SolidCraft([sys.executable, str(script)])
        self.assertIsNotNone(started[0].poll())

    def test_link_once_sends_the_active_design(self) -> None:
        calls = []

        def transport(method, url, headers, body):
            calls.append((method, url, json.loads(body)))
            answer = {"link": {}, "bundles": [{"bundle": f"b{n}", "state": s} for n, s in enumerate(("changed", "missing", "broken"))], "unmatched": []}
            return 200, {"content-type": "application/json"}, json.dumps(answer).encode()

        asked, opened = self.opening()
        error = io.StringIO()
        client = Client("https://prism.example", token="t", transport=transport)
        with (patch.object(solidcraft, "SolidCraft", opened), patch.object(solidcraft, "find", lambda: "x"),
              patch.object(Path, "home", lambda: self.folder), patch.object(cli, "Client", lambda: client),
              redirect_stderr(error), redirect_stdout(io.StringIO())):
            code = cli.main(["systems", "link", "sys_1", "h1", "--once", "--read-only"])
        self.assertEqual(code, 0)
        # It may read the design by its folder, and nothing beside that and the cache.
        self.assertEqual(asked, [["x", "mcp", "--compact"], ["x", "mcp", "--compact", "--allow-path", str(self.folder / ".cache" / "prism" / "cad"),
                                                             "--allow-path", "/cad"]])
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

        asked, opened = self.opening()
        client = Client("https://prism.example", token="t", transport=transport)
        with (patch.object(solidcraft, "SolidCraft", opened), patch.object(solidcraft, "find", lambda: "x"),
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

    def followed(self, edits, slow, seconds=40.0, **options):
        """When the link looks at a harness edited at ``edits``, each look taking ``slow``."""
        from prism import cad_follow

        clock, looks = [100.0], []

        class Cad:
            def revision(self, _document):
                return 1 + sum(100 + e <= clock[0] for e in edits)

            def close(self):
                pass

        class Drawing:
            document, design = "d1", {"name": "Sat", "document_id": "d1"}

            def __init__(self, cad, *_, **__):
                self.cad = cad

            def busy(self):
                return False

            def look(self):
                return None

            redrawn: set = set()

            def read(self, _look=None):
                looks.append((round(clock[0] - 100, 1), self.cad.revision("d1")))
                clock[0] += slow
                return {"routes": [], "sketch": None}

            def adopt(self, _shape):
                pass

            def draw(self, *_, **__):
                return []

            follow = draw

        class Server:
            def keep_connection(self):
                pass

            def get_system_if_changed(self, _system, etag):
                return None if etag else {"etag": "e1", "document": {}}

            def get_system_view(self, _system, harness):
                return {"harnesses": [{"id": harness, "ends": []}]}

            def put_harness_cad(self, *_, body):
                return {"bundles": []}

            def put_cad_seen(self, _system, body):
                return body

        def sleep(wait):
            clock[0] += wait
            if clock[0] > 100 + seconds:
                raise KeyboardInterrupt

        with (patch.object(solidcraft, "SolidCraft", lambda command: Cad()), patch.object(solidcraft, "find", lambda: "x"),
              patch.object(cad_follow, "Drawing", Drawing), patch("prism.cli_systems._design", lambda *_: Drawing.design),
              patch.object(Path, "home", lambda: self.folder), patch.object(cli, "Client", Server), patch.object(time, "sleep", sleep),
              patch.object(time, "monotonic", lambda: clock[0]), redirect_stderr(io.StringIO())):
            self.assertEqual(cli.main(["systems", "link", "sys_1", "h1", *options.get("more", ())]), 0)
        return [look for look in looks if look[0] >= edits[0]]

    def test_every_edit_is_read_once_the_design_is_still(self) -> None:
        for more in ((), ("--read-only",)):
            with self.subTest(more=more):
                # Quick to read: at once, and again after the last of a run of edits.
                quick = self.followed([10.0, 10.1, 10.15], 0.01, more=more)
                self.assertEqual((quick[0][1] < 4, quick[-1][1], quick[-1][0] < 10.6), (True, 4, True))
                # Slow to read: once, after being still for as long as it takes.
                slow, = self.followed([10.0, 10.1, 10.2], 2.0, more=more)
                self.assertEqual(slow[1], 4)
                self.assertAlmostEqual(slow[0], 12.2, delta=0.2)
                # However slow, it does not wait for ever.
                (at, last), = self.followed([80.0], 25.0, 130.0, more=more)
                self.assertEqual((last, 95 <= at < 96), (2, True))

    def test_the_curves_of_a_sketch_are_read_from_its_own_file(self) -> None:
        asked = []
        cad = solidcraft.SolidCraft(self.command())
        self.addCleanup(cad.close)
        wires = [{"id": "w1", "start": [0, 0, 0], "end": [3, 0, 0]}, {"id": "w2", "start": [3, 0, 0], "end": [3, 5, 0]}, {"id": "w3", "start": [1, 0, 0], "end": [-1, 0, 0]}]

        def command(name, _document, **params):
            asked.append((name, params.get("bodies"), params.get("sketch_curves")))
            if name == "component.list":
                return {"components": [{"id": 4, "name": "Board", "bodies": ["Board"]}, {"id": 0, "name": "Sat", "bodies": ["B1", "B2"]}]}
            if name == "file.export":
                raise AssertionError("the whole design was copied")
            Path(params["path"]).write_text(CURVES)
            return {}

        with patch.object(cad, "command", command):
            found = cad.paths("d2", 7, self.folder, wires=wires)
        self.assertEqual(asked, [("component.list", None, None), ("file.export_step", ["B1"], [7])])
        self.assertEqual({c: (len(p), [round(v, 6) for v in p[len(p) // 2]]) for c, p in found.items()},
                         {"w1": (25, [1.5, 0.75, 0.0]), "w2": (2, [3.0, 5.0, 0.0]), "w3": (49, [0.0, 1.0, 0.0])})
        self.assertEqual(list(self.folder.glob("*.step")), [])

    def test_an_older_solidcraft_is_asked_for_the_curves_alone_only_once(self) -> None:
        cad = solidcraft.SolidCraft(self.command())
        self.addCleanup(cad.close)
        asked = []

        def command(name, _document, **params):
            asked.append(name)
            if name == "component.list":
                return {"components": []}
            if name == "file.export_step":
                raise solidcraft.SolidCraftError("file.export_step: unknown key `sketch_curves`")
            Path(params["path"]).write_text(json.dumps({"wires": [{"id": "w1", "pts": [[0, 0, 0], [1, 1, 0], [3, 0, 0]]}]}))
            return {}

        with patch.object(cad, "command", command):
            for _ in range(2):
                self.assertEqual(len(cad.paths("d2", 7, self.folder, wires=[{"id": "w1", "start": [0, 0, 0], "end": [3, 0, 0]}])["w1"]), 3)
        self.assertEqual(asked, ["component.list", "file.export_step", "file.export", "file.export"])


if __name__ == "__main__":
    unittest.main()
