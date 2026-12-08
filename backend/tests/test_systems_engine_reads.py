"""System views read each board once per commit and trust the CLI's own check of its result."""

from __future__ import annotations

import json
import unittest
from unittest import mock

from app.services.design_bundle import cli
from app.systems import engine

SHA = "a" * 40


class _Answer:
    def __init__(self, project: str, commit: str) -> None:
        self.project, self.commit = project, commit

    def json(self, name: str) -> dict[str, str]:
        return {"project": self.project, "commit": self.commit, "name": name}


class BoardCacheTests(unittest.TestCase):
    def setUp(self) -> None:
        engine._boards.clear()
        self.addCleanup(engine._boards.clear)

    def test_a_full_commit_is_read_once_and_the_cache_stays_bounded(self) -> None:
        with mock.patch("app.services.design_bundle.consumer.bundle_read",
                        side_effect=lambda _c, project, commit, _p: _Answer(project, commit)) as read:
            first = engine.load_board("p1", SHA)
            self.assertIs(engine.load_board("p1", SHA), first)
            self.assertEqual(read.call_count, 1)
            engine.load_board("p1", "main")
            engine.load_board("p1", "main")
            self.assertEqual(read.call_count, 3, "a branch name or short commit is read every time")
            for n in range(engine.BOARD_CACHE_SIZE):
                engine.load_board(f"q{n}", SHA)
        self.assertEqual(len(engine._boards), engine.BOARD_CACHE_SIZE)
        self.assertNotIn(("p1", SHA), engine._boards)


class RevalidateTests(unittest.TestCase):
    def test_without_revalidate_only_the_schema_id_is_checked(self) -> None:
        run = cli.CliRun(argv=("system",), exit_code=0, document=None)
        good = json.dumps({"schema": "prism.system_engine.result.a0", "result": {"anything": 1}}).encode()
        with mock.patch.object(cli.schemas, "validate") as validate:
            self.assertEqual(cli._interpret(run, good, "prism.system_engine.result.a0", revalidate=False)
                             .document["result"], {"anything": 1})
            validate.assert_not_called()
            other = json.dumps({"schema": "prism.cli.version.a0"}).encode()
            with self.assertRaises(cli.CliFailure):
                cli._interpret(run, other, "prism.system_engine.result.a0", revalidate=False)


class EngineCachingTests(unittest.TestCase):
    def test_view_cache_deduplicates_same_revision_and_invalidates_on_new_revision(self) -> None:
        calls = 0

        def fake_run(_req: dict) -> dict:
            nonlocal calls
            calls += 1
            return {"kind": "view", "view": {"status": "ready", "occurrences": [], "connections": [],
                                             "nets": [], "exports": [], "findings": [], "counts": {}}}

        eng = engine.Engine(
            read_board=lambda _p, _c: ({}, {}),
            read_catalog=lambda _m, _d: {},
            read_release=lambda _s, _n: None,
            run=fake_run,
            cache_views=True,
        )
        sys_v1 = {"id": "sys_1", "revision": 1, "etag": '"1"', "document": {"occurrences": []}}
        sys_v2 = {"id": "sys_1", "revision": 2, "etag": '"2"', "document": {"occurrences": []}}

        a = eng.view(sys_v1)
        b = eng.view(sys_v1)
        self.assertIs(a, b)
        self.assertEqual(calls, 1)

        eng.view(sys_v2)
        self.assertEqual(calls, 2)

    def test_changes_short_circuits_when_no_occurrence_follows_or_tracks_updates(self) -> None:
        calls = 0

        def fake_run(_req: dict) -> dict:
            nonlocal calls
            calls += 1
            return {"kind": "changes", "changes": []}

        eng = engine.Engine(
            read_board=lambda _p, _c: ({}, {}),
            read_catalog=lambda _m, _d: {},
            read_release=lambda _s, _n: None,
            run=fake_run,
        )
        pinned = {
            "id": "sys_1", "revision": 1, "etag": '"1"',
            "document": {"occurrences": [{"id": "obc", "kind": "board", "source": {"projectId": "p1", "commit": SHA, "follow": False}}]},
        }
        res = eng.changes(pinned)
        self.assertEqual(res["changes"], [])
        self.assertEqual(calls, 0)

        followed = {
            "id": "sys_1", "revision": 2, "etag": '"2"',
            "document": {"occurrences": [{"id": "obc", "kind": "board", "source": {"projectId": "p1", "commit": SHA, "follow": True}}]},
        }
        eng.changes(followed)
        self.assertEqual(calls, 1)
