"""Layout review: the routes, the engine call, ``connectedTo`` and the kept answers.

The engine is replayed (``support.layout_answers``) or stubbed at the subprocess;
``NativeEngineTests`` runs the compiled ``prism-kicad`` on a small board when there is one.
"""

from __future__ import annotations

import base64
import json
import os
import shutil
import struct
import subprocess
import sys
import tempfile
import threading
import unittest
import zipfile
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from starlette.testclient import TestClient  # noqa: E402

import app.main as main  # noqa: E402
from app.api import project_layout as api  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.core.errors import BadRequest, NotFound  # noqa: E402
from app.services.design_bundle import cli, consumer  # noqa: E402
from app.services.design_bundle.errors import DesignDataFailed, DesignDataPending  # noqa: E402
from app.services.design_query import neighborhood, through  # noqa: E402
from app.services.layout_review import cache, connected, engine  # noqa: E402
from support import layout_answers  # noqa: E402

REPO = Path(__file__).resolve().parents[2]
SYNTHETIC = REPO / "native/src/rs/prism-kicad-cli/tests/data/rs-synthetic.prism"
QUERIES = ("digest", "geometry", "route-topology", "reference-plane", "plane-voids", "render-copper")
BODIES = {
    "digest": {},
    "geometry": {"op": "area", "net": "GND"},
    "route-topology": {"nets": ["A"]},
    "reference-plane": {"nets": ["A"], "reference": {"nets": ["GND"]}},
    "plane-voids": {"reference": {"nets": ["GND"]}, "region": {"x": 0, "y": 0, "width": 50, "height": 50}, "layers": "all"},
    "render-copper": {},
}
ODD_NAMES = ["/A+ [0]", "Net-(U1{slash}PA0)", "{x}(y)*", "~{CS}/B?", "$(touch pwned)`;'\""]


def _url(query: str, search: str = "") -> str:
    return f"/api/v1/projects/p1/layout/{query}{search}"


def _done(code: int, document: object, stderr: bytes = b"") -> "subprocess.CompletedProcess[bytes]":
    return subprocess.CompletedProcess([], code, json.dumps(document).encode(), stderr)


def _wired(wiring: dict[str, list[tuple[str, str, str]]]) -> dict:
    """A semantic index of ``{ref: [(pin, net, type)]}``."""

    names = sorted({net for pins in wiring.values() for _pin, net, _type in pins})
    return {
        "components": [{"componentUid": f"cmp:{ref}", "reference": ref, "value": ""} for ref in wiring],
        "nets": [{"netUid": f"net:{name}", "name": name} for name in names],
        "terminals": [
            {"terminalUid": f"t:{ref}:{pin}", "componentUid": f"cmp:{ref}", "reference": ref, "pin": pin, "pinName": pin,
             "pinType": kind, "netUid": f"net:{net}", "netName": net}
            for ref, pins in wiring.items() for pin, net, kind in pins
        ],
    }


class RouteTestCase(unittest.TestCase):
    """The app with the project, the revision and the bundle stubbed; the engine's process is ``self.process``."""

    def setUp(self) -> None:
        self.client = TestClient(main.app)
        self.project = self.enterContext(
            mock.patch.object(api, "get_project_for_role_or_404", return_value=SimpleNamespace(id="p1", path="/repo"))
        )
        self.resolve = self.enterContext(
            mock.patch.object(api.design_revision, "resolve", return_value=layout_answers.COMMIT)
        )
        opened = SimpleNamespace(archive_file=lambda: Path("/bundles/x.prism"), revision_key="k" * 64)
        self.read = mock.Mock()
        self.read.ready.return_value = True
        self.read.opened = opened
        self.read.response_headers.return_value = {}
        self.bundle_read = self.enterContext(mock.patch.object(consumer, "bundle_read", return_value=self.read))
        self.enterContext(mock.patch.object(cli, "executable", return_value="/opt/prism-kicad"))
        self.enterContext(mock.patch.object(cache, "directory", return_value=None))
        self.process = self.enterContext(mock.patch.object(engine.subprocess, "run"))

    def post(self, query: str, body: dict | None = None, search: str = ""):
        return self.client.post(_url(query, search), json=BODIES[query] if body is None else body)


class AccessTests(RouteTestCase):
    def test_every_route_asks_for_a_viewer_and_for_the_project(self) -> None:
        for query in QUERIES:
            with self.subTest(query=query):
                self.project.side_effect = NotFound("Project not found")
                self.assertEqual(self.post(query).status_code, 404)
        self.process.assert_not_called()
        with mock.patch.object(settings, "AUTH_ENABLED_OVERRIDE", True):
            for query in QUERIES:
                with self.subTest(query=query, signed_in=False):
                    self.assertEqual(self.post(query).status_code, 401)

    def test_an_unknown_revision_is_a_400(self) -> None:
        self.resolve.side_effect = ValueError("no such revision")
        answer = self.post("digest", search="?revision=nope")
        self.assertEqual((answer.status_code, answer.json()["code"]), (400, "revision-unknown"))
        self.assertEqual(self.resolve.call_args.args[1], "nope")

    def test_an_unknown_field_is_refused_before_the_engine(self) -> None:
        for query in QUERIES:
            with self.subTest(query=query):
                self.assertEqual(self.post(query, {**BODIES[query], "bundle": "/etc/passwd"}).status_code, 422)
        self.process.assert_not_called()


class EngineErrorTests(RouteTestCase):
    def test_design_data_that_is_not_ready(self) -> None:
        self.bundle_read.side_effect = DesignDataPending([engine.BOARD], "building")
        self.assertEqual(self.post("digest").status_code, 202)
        self.bundle_read.side_effect = DesignDataFailed([engine.BOARD], "KiCad cannot read the board")
        self.assertEqual(self.post("digest").status_code, 422)

    def test_a_project_without_a_board(self) -> None:
        self.read.ready.return_value = False
        answer = self.post("digest")
        self.assertEqual((answer.status_code, answer.json()["code"]), (422, "no-board"))
        self.process.assert_not_called()

    def test_what_each_exit_becomes(self) -> None:
        unknown = {"code": "unknown-net", "message": 'no net matches "A"', "argument": "request"}
        for code, document, status, name in (
            (3, unknown, 400, "unknown-net"),
            (3, {"code": "missing-member", "message": "/srv/x.prism has no board", "argument": "bundle"}, 422, "bundle-unreadable"),
            (2, {"code": "usage", "message": "no such query"}, 503, "layout-unavailable"),
            (1, {"code": "internal", "message": "panic at /srv/x"}, 502, "layout-failed"),
            (0, [], 502, "layout-failed"),
        ):
            with self.subTest(code=code, name=name):
                self.process.return_value = _done(code, document)
                answer = self.post("route-topology")
                self.assertEqual((answer.status_code, answer.json()["code"]), (status, name))
                self.assertNotIn("/srv", answer.text)
        self.process.return_value = _done(3, unknown)
        self.assertEqual(self.post("route-topology").json()["detail"], 'no net matches "A"')

    def test_a_slow_query_is_stopped(self) -> None:
        self.process.side_effect = subprocess.TimeoutExpired("prism-kicad", 30)
        answer = self.post("digest")
        self.assertEqual((answer.status_code, answer.json()["code"]), (504, "layout-timeout"))
        self.assertEqual(self.process.call_args.kwargs["timeout"], settings.PRISM_LAYOUT_QUERY_TIMEOUT_SECONDS)

    def test_the_engine_does_not_inherit_the_images_malloc_arena_cap(self) -> None:
        self.process.return_value = _done(1, [])
        with mock.patch.dict(os.environ, {"MALLOC_ARENA_MAX": "2"}):
            self.post("digest")
        self.assertNotIn("MALLOC_ARENA_MAX", self.process.call_args.kwargs["env"])

    def test_a_server_without_the_engine(self) -> None:
        self.process.side_effect = FileNotFoundError("prism-kicad")
        self.assertEqual(self.post("digest").json()["code"], "layout-unavailable")
        with mock.patch.object(cli, "executable", side_effect=cli.CliUnavailable("none")):
            self.assertEqual(self.post("digest").status_code, 503)

    def test_no_text_of_the_caller_is_an_argument(self) -> None:
        self.process.return_value = _done(3, {"code": "unknown-net", "message": "none", "argument": "request"})
        self.post("route-topology", {"nets": ODD_NAMES})
        call = self.process.call_args
        self.assertEqual(call.args[0], ["/opt/prism-kicad", "layout", "route-topology", "--bundle", "/bundles/x.prism"])
        self.assertEqual(json.loads(call.kwargs["input"])["nets"], ODD_NAMES)
        self.assertFalse(call.kwargs.get("shell"))


class RecordedAnswerTests(unittest.TestCase):
    """The typed models keep every field of a real answer."""

    KEYS = {
        "digest": "digest", "geometry": "geometry", "route-topology": "topology",
        "reference-plane": "plane", "plane-voids": "voids", "render-copper": "picture",
    }

    def test_no_field_is_dropped(self) -> None:
        client = TestClient(main.app)
        seen = set()
        for name, case in layout_answers.recorded().items():
            query = case["query"]
            seen.add(query)
            body = dict(case["request"])
            if query == "render-copper":
                body["format"] = "png"
                # What ``connectedTo`` resolves to is the engine's word, not the route's.
                body["nets"] = {k: v for k, v in body.get("nets", {}).items() if k != "exact"} or None
                if "listed" in str(body.get("region")):
                    body["region"] = "board"
            run = mock.Mock(return_value=engine.Answer(json.loads(json.dumps(case["document"])), layout_answers.PNG))
            with self.subTest(name), layout_answers.layout_board(layout_answers.CASES[name][0], run):
                answer = client.post(_url(query), json=body)
                self.assertEqual(answer.status_code, 200, answer.text[:400])
                found = answer.json()[self.KEYS[query]]
                if query == "render-copper":
                    self.assertEqual(base64.b64decode(found.pop("png")), layout_answers.PNG)
                self.assertEqual(found, {key: value for key, value in case["document"].items() if key != "schema"})
                self.assertEqual(answer.json()["revision"], {"commit": layout_answers.COMMIT, "designKey": "e" * 64})
        self.assertEqual(seen, set(QUERIES))


class ConnectedTests(unittest.TestCase):
    """What ``connectedTo`` draws: the design queries' own walks, taken whole."""

    @classmethod
    def setUpClass(cls) -> None:
        path = layout_answers.GOLDENS / layout_answers.LARGE / "semantic-index.json"
        cls.large = json.loads(path.read_text(encoding="utf-8"))
        cls.small = _wired(
            {
                "U1": [("1", "VIN", "POWER_IN"), ("2", "GND", "POWER_IN"), ("3", ODD_NAMES[0], "OUTPUT"), ("4", ODD_NAMES[2], "INPUT")],
                "R1": [("1", ODD_NAMES[0], "PASSIVE"), ("2", ODD_NAMES[1], "PASSIVE")],
                "R2": [("1", ODD_NAMES[1], "PASSIVE"), ("2", ODD_NAMES[3], "PASSIVE")],
                "R3": [("1", ODD_NAMES[2], "PASSIVE"), ("2", "VIN", "PASSIVE")],
                "U2": [("1", ODD_NAMES[3], "INPUT"), ("2", "GND", "POWER_IN"), ("3", "VIN", "POWER_IN")],
            }
        )

    def test_a_part_draws_the_nets_of_the_neighbourhood_query(self) -> None:
        for depth in (1, 2):
            found = connected.of_component(self.large, "U11", depth=depth)
            listed = neighborhood.neighborhood(self.large, "U11", depth, ranked=True)
            walked = [net["name"] for net in listed["nets"]]
            self.assertTrue(walked)
            # The query's answer may be cut to its caps; the picture's nets are not.
            self.assertEqual(found["nets"][: len(walked)], walked)
            self.assertGreater(found["netsLeftOut"], 0)
            self.assertFalse(set(found["nets"]) & set(found["powerNets"]))
        self.assertGreater(len(found["nets"]), 60)

    def test_power_nets_are_named_and_drawn_only_when_asked(self) -> None:
        off = connected.of_component(self.small, "U1")
        on = connected.of_component(self.small, "U1", include_power_nets=True)
        self.assertEqual(off["powerNets"], ["GND", "VIN"])
        self.assertNotIn("GND", off["nets"])
        self.assertEqual(on["nets"], [*off["nets"], "GND", "VIN"])
        self.assertEqual(on["parts"], off["parts"], "a rail is never walked")

    def test_a_net_is_followed_through_its_series_parts(self) -> None:
        off = connected.of_net(self.small, ODD_NAMES[0])
        self.assertEqual(off["nets"], [ODD_NAMES[0], ODD_NAMES[1], ODD_NAMES[3]])
        self.assertEqual(set(off["parts"]), {"U1", "R1", "R2", "U2"})
        rail = connected.of_net(self.small, ODD_NAMES[2])
        self.assertEqual((rail["nets"], rail["powerNets"]), ([ODD_NAMES[2]], ["VIN"]))
        self.assertIn("VIN", connected.of_net(self.small, ODD_NAMES[2], include_power_nets=True)["nets"])

    def test_a_net_is_followed_past_the_rows_the_net_query_shows(self) -> None:
        fan = {f"R{i}": [("1", "HUB", "PASSIVE"), ("2", f"N{i}", "PASSIVE")] for i in range(through.MAX_ROWS + 7)}
        fan |= {f"U{i}": [("1", f"N{i}", "INPUT")] for i in range(through.MAX_ROWS + 7)}
        self.assertEqual(len(connected.of_net(_wired(fan), "HUB")["nets"]), through.MAX_ROWS + 8)

    def test_an_unknown_start(self) -> None:
        for call, code in (
            (lambda: connected.of_component(self.small, "U9"), "component-not-found"),
            (lambda: connected.of_net(self.small, "NOPE"), "net-not-found"),
        ):
            with self.assertRaises(NotFound) as raised:
                call()
            self.assertEqual(raised.exception.code, code)

    def test_nets_go_to_the_engine_by_exact_name_and_frame_the_picture(self) -> None:
        found = connected.of_component(self.small, "U1")
        request = connected.request({"layers": ["F.Cu"]}, found)
        self.assertEqual(request["nets"], {"show": "listed", "exact": found["nets"]})
        self.assertTrue(set(found["nets"]) & set(ODD_NAMES))
        self.assertEqual(request["region"], {"around": {"listed": True, "component": "U1"}})
        self.assertEqual(request["layers"], ["F.Cu"])

    def test_an_explicit_region_and_the_callers_nets_stay(self) -> None:
        found = connected.of_net(self.small, ODD_NAMES[0])
        window = {"box": [0, 0, 5, 5]}
        request = connected.request({"region": window, "nets": {"show": "all", "list": ["GND"]}}, found)
        self.assertEqual(request["region"], window)
        self.assertEqual(request["nets"], {"show": "all", "list": ["GND"], "exact": found["nets"]})
        self.assertEqual(connected.request({}, found)["region"], {"around": {"listed": True}})

    def test_a_part_without_a_footprint_is_reported_not_refused(self) -> None:
        found = connected.of_component(self.small, "U1")
        run = mock.Mock(side_effect=[BadRequest("no component", code="unknown-component"), "picture"])
        answer, about = connected.draw({}, found, run)
        self.assertEqual((answer, about["onBoard"]), ("picture", False))
        self.assertEqual(run.call_args.args[0]["region"], {"around": {"listed": True}})
        other = mock.Mock(side_effect=BadRequest("no layer", code="unknown-layer"))
        with self.assertRaises(BadRequest):
            connected.draw({}, found, other)
        other.assert_called_once()

    def test_the_route_reads_index_and_board_of_one_commit(self) -> None:
        run = mock.Mock(return_value=engine.Answer(layout_answers.recorded()["picture-connected"]["document"], b"x"))
        with layout_answers.layout_board(layout_answers.LARGE, run), mock.patch.object(
            api.design_index, "load", wraps=api.design_index.load
        ) as load:
            answer = TestClient(main.app).post(
                _url("render-copper"), json={"connectedTo": {"component": "U11"}, "format": "png"}
            )
            self.assertEqual(answer.status_code, 200, answer.text[:300])
            self.assertEqual(load.call_args.args[1], engine.open_bundle.call_args.args[1])
            load.assert_called_once()
            engine.open_bundle.assert_called_once()


class CacheTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.enterContext(mock.patch.object(settings, "KICAD_PROJECTS_ROOT", str(self.tmp)))
        self.digest = self.enterContext(mock.patch.object(cli, "binary_digest", return_value="a" * 64))
        self.enterContext(mock.patch.object(settings, "PRISM_LAYOUT_CACHE_MAX_BYTES", 1000))

    def entry(self, number: int, size: int, *, age: int = 0, binary: str = "a" * 64, suffix: str = "json") -> Path:
        path = cache.root() / binary / f"layout-{number:064x}.{suffix}"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(b"x" * size)
        stamp = path.stat().st_mtime - age
        os.utime(path, (stamp, stamp))
        return path

    def test_the_directory_is_named_by_the_binary(self) -> None:
        first = cache.directory()
        self.digest.return_value = "b" * 64
        self.assertNotEqual(first, cache.directory())
        self.assertEqual(first, cache.root() / ("a" * 64))
        with mock.patch.object(settings, "PRISM_LAYOUT_CACHE_MAX_BYTES", 0):
            self.assertIsNone(cache.directory())

    def test_the_least_recently_used_go_first_whatever_binary_wrote_them(self) -> None:
        old = self.entry(1, 400, age=300, binary="b" * 64)
        older_hit = self.entry(2, 400, age=10)
        new = self.entry(3, 400, suffix="png")
        self.assertLessEqual(cache.trim(), 1000)
        self.assertEqual([p.exists() for p in (old, older_hit, new)], [False, True, True])
        self.assertFalse(old.parent.exists(), "an old binary's empty directory goes")

    def test_nothing_goes_while_under_the_cap(self) -> None:
        kept = self.entry(1, 900, age=9999)
        self.assertEqual(cache.trim(), 900)
        self.assertTrue(kept.exists())

    def test_only_its_own_files_are_touched(self) -> None:
        stranger = self.entry(1, 10).with_name("notes.txt")
        stranger.write_bytes(b"x" * 5000)
        outside = cache.root() / "other" / f"layout-{1:064x}.json"
        outside.parent.mkdir()
        outside.write_bytes(b"x" * 5000)
        stale = self.entry(4, 10, age=cache.TEMPORARY_MAX_AGE_SECONDS + 60)
        stale = stale.rename(stale.with_name(f"layout-{4:064x}.png.77.tmp"))
        fresh = stale.with_name(f"layout-{5:064x}.png.78.tmp")
        fresh.write_bytes(b"x")
        cache.trim(1)
        self.assertEqual([p.exists() for p in (stranger, outside, stale, fresh)], [True, True, False, True])

    def test_trims_at_the_same_time_leave_the_newest(self) -> None:
        entries = [self.entry(number, 100, age=1000 - number) for number in range(60)]
        failures: list[BaseException] = []

        def work() -> None:
            try:
                cache.trim()
            except BaseException as error:  # noqa: BLE001 - asserted below
                failures.append(error)

        threads = [threading.Thread(target=work) for _ in range(8)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()
        self.assertEqual(failures, [])
        self.assertTrue(entries[-1].exists())
        self.assertLessEqual(sum(entry.exists() for entry in entries) * 100, 1000)

    def test_an_answer_starts_a_trim_only_now_and_then(self) -> None:
        with mock.patch.object(cache, "_checked_at", None), mock.patch.object(cache, "_added_bytes", 0), mock.patch.object(
            cache, "_trim_quietly"
        ) as trim:
            cache.answered(1)
            cache.answered(1)
            for thread in threading.enumerate():
                if thread.name == "layout-cache-trim":
                    thread.join()
            self.assertEqual(trim.call_count, 1)


def _binary() -> str | None:
    built = [REPO / "native/target" / profile / "prism-kicad" for profile in ("release", "fast-release", "debug")]
    candidates = [os.environ.get("PRISM_DESIGN_BUNDLE_CLI_PATH"), *built, shutil.which("prism-kicad")]
    for path in candidates:
        if path and os.access(path, os.X_OK):
            asked = subprocess.run([str(path), "--help"], capture_output=True, text=True, check=False)
            if "--png-out" in asked.stdout + asked.stderr:
                return str(path)
    return None


class NativeEngineTests(unittest.TestCase):
    """A small board, built and measured by the compiled binary."""

    @classmethod
    def setUpClass(cls) -> None:
        binary = _binary()
        if binary is None:
            raise unittest.SkipTest("no compiled prism-kicad with layout pictures")
        cls.tmp = Path(cls.enterClassContext(tempfile.TemporaryDirectory()))
        with zipfile.ZipFile(SYNTHETIC) as archive:
            for member in archive.namelist():
                if member.startswith("sources/"):
                    (cls.tmp / Path(member).name).write_bytes(archive.read(member))
        cls.bundle = cls.tmp / "board.prism"
        for stage in (
            [str(cls.tmp / "synthetic.kicad_pro"), "--stage", "parse", "-o", str(cls.bundle)],
            ["--stage", "board", "--in", str(cls.bundle), "-o", str(cls.bundle),
             "--refilled-board", str(cls.tmp / "synthetic.kicad_pcb"), "--refill-tool", "10.0.0"],
        ):
            subprocess.run([binary, "bundle", "build", *stage], check=True, capture_output=True)
        index = cls.tmp / "semantic-index.json"
        with zipfile.ZipFile(cls.bundle) as archive:
            index.write_bytes(archive.read("projections/semantic-index.json"))
        cls.enterClassContext(mock.patch.object(settings, "PRISM_DESIGN_BUNDLE_CLI_PATH", binary))
        cls.enterClassContext(mock.patch.object(settings, "KICAD_PROJECTS_ROOT", str(cls.tmp / "projects")))
        cls.enterClassContext(layout_answers.layout_board(layout_answers.SMALL, engine.run))
        cls.enterClassContext(mock.patch.object(engine, "open_bundle", return_value=engine.Bundle(cls.bundle, None, {})))
        cls.enterClassContext(
            mock.patch.object(api.design_index, "load", return_value=(json.loads(index.read_text()), "k"))
        )
        cls.client = TestClient(main.app)

    def post(self, query: str, body: dict):
        answer = self.client.post(_url(query), json=body)
        self.assertEqual(answer.status_code, 200, answer.text[:500])
        return answer.json()

    def test_every_query_answers_and_is_kept_by_binary(self) -> None:
        body = {
            **BODIES,
            "route-topology": {"nets": ["STATUS"]},
            "reference-plane": {"nets": ["STATUS"], "reference": {"nets": ["GND"]}},
        }
        for query in QUERIES:
            with self.subTest(query=query):
                self.assertEqual(self.post(query, body[query]), self.post(query, body[query]))
        self.assertTrue(list((cache.root() / cli.binary_digest()).glob("layout-*.json")))

    def test_a_picture_is_a_png_of_the_size_asked_for(self) -> None:
        picture = self.post("render-copper", {"format": "png", "longSide": 400})["picture"]
        png = base64.b64decode(picture["png"])
        self.assertEqual(png[:8], b"\x89PNG\r\n\x1a\n")
        self.assertEqual(struct.unpack(">II", png[16:24]), (picture["width_px"], picture["height_px"]))
        self.assertEqual(max(picture["width_px"], picture["height_px"]), 400)
        self.assertTrue(self.post("render-copper", {})["picture"]["svg"].lstrip().startswith("<svg"))

    def test_what_a_part_connects_to(self) -> None:
        picture = self.post("render-copper", {"connectedTo": {"component": "R1"}, "format": "png"})["picture"]
        self.assertEqual(picture["connected"]["onBoard"], True)
        drawn = {row["net"] for row in picture["legend"] if row.get("net")}
        self.assertEqual(drawn, set(picture["connected"]["nets"]) - set(picture["nets_without_copper"]))
        self.assertIn("STATUS", drawn)

    def test_a_refusal_names_what_was_wrong(self) -> None:
        answer = self.client.post(_url("route-topology"), json={"nets": ["NOPE"]})
        self.assertEqual((answer.status_code, answer.json()["code"]), (400, "unknown-net"))


if __name__ == "__main__":
    unittest.main()
