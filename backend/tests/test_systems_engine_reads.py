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
