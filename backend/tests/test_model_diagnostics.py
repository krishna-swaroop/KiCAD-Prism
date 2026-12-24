"""Per-footprint 3D model diagnostics (#1404).

The reasons are judged on synthetic paths and on golden-board placements. The
security tests pin that an absolute path is never looked up: the answer is the
same whether the file exists, and no file-system call names it.
"""

from __future__ import annotations

import asyncio
import builtins
import csv
import io
import json
import os
import tempfile
import unittest
from contextlib import contextmanager
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

from app.api import project_model_diagnostics as api
from app.core.errors import BadRequest
from app.services import kicad_variables, model_diagnostics
from app.services.design_bundle import stage_models
from app.services.mcp import tools as _tools  # noqa: F401 - registers the tools
from app.services.mcp import text_design

GOLDENS = Path(__file__).resolve().parents[2] / "native" / "parity" / "goldens"
COMMIT = "abcdef0123456789abcdef0123456789abcdef01"


def _golden(name: str) -> dict:
    return json.loads((GOLDENS / name / "placements.json").read_text())


def _placements(*paths: str) -> dict:
    return {"footprints": [{"reference": f"U{i + 1}", "models": [{"path": path}]} for i, path in enumerate(paths)]}


class _Library(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.lib = self.tmp / "lib"
        (self.lib / "Parts.3dshapes").mkdir(parents=True)
        for name in ("there.step", "there.stl", "noext"):
            (self.lib / "Parts.3dshapes" / name).write_bytes(b"x" * 2048)

    def folder_of(self, name: str) -> Path | None:
        return self.lib if name == "LIB" else None

    def problem(self, path: str, text_variables: dict | None = None) -> dict | None:
        return kicad_variables.model_problem(path, text_variables or {}, self.folder_of)


class ReasonTests(_Library):
    def test_each_reason(self):
        cases = {
            "${LIB}/Parts.3dshapes/there.step": None,
            "${LIB}/Parts.3dshapes/gone.step": "missing_in_library",
            "${LIB}/Parts.3dshapes/there.stl": "conversion_failed",
            "${LIB}/Parts.3dshapes/noext": "conversion_failed",
            "${NOPE}/a.step": "undefined_variable",
            "$(NOPE)/a.step": "undefined_variable",
            ":NOPE:a.step": "undefined_variable",
            "a.step": "bare_filename",
            "models/a.step": None,
            "models\\a.wrl": None,
            "models/a.stl": "conversion_failed",
            "${KIPRJMOD}/models/a.step": None,
            "kicad-embed://a.step": None,
        }
        for path, reason in cases.items():
            with self.subTest(path=path):
                found = self.problem(path)
                self.assertEqual(found and found["reason"], reason)

    def test_text_variables_are_expanded_first(self):
        self.assertIsNone(self.problem("${MODELS}/a.step", {"MODELS": "models"}))
        found = self.problem("${MODELS}/a.step", {"MODELS": "${NOPE}/sub"})
        self.assertEqual((found["reason"], found["variable"]), ("undefined_variable", "NOPE"))

    def test_entries_carry_the_footprint_and_count_every_model(self):
        found = kicad_variables.model_diagnostics(
            _placements("${LIB}/Parts.3dshapes/there.step", "a.step"), {}, self.folder_of
        )
        self.assertEqual(found["models"], 2)
        (entry,) = found["entries"]
        self.assertEqual((entry["reference"], entry["raw_path"], entry["status"]), ("U2", "a.step", "unresolved"))

    def test_the_counts_of_the_existing_status_are_unchanged(self):
        placements = _placements("/abs/a.step", "a.step", "${LIB}/Parts.3dshapes/gone.step", "${NOPE}/a.step")
        self.assertEqual(kicad_variables.missing_models(placements, {}, self.folder_of), {"LIB": 1})


class GoldenBoardTests(_Library):
    def test_a_server_without_the_library_names_every_footprint(self):
        found = kicad_variables.model_diagnostics(_golden("rs-usb-pd"), {}, lambda name: None)
        self.assertEqual(found["models"], 36)
        self.assertEqual({entry["reason"] for entry in found["entries"]}, {"undefined_variable"})
        self.assertEqual(len(found["entries"]), 31)
        self.assertEqual(found["entries"][0]["reference"], "C1")

    def test_files_in_the_library_drop_out(self):
        shapes = self.lib / "Capacitor_SMD.3dshapes"
        shapes.mkdir()
        (shapes / "C_1210_3225Metric.step").write_bytes(b"x" * 2048)
        found = kicad_variables.model_diagnostics(
            _golden("rs-usb-pd"), {}, lambda name: self.lib if name == "KICAD9_3DMODEL_DIR" else None
        )
        self.assertEqual({entry["reason"] for entry in found["entries"]}, {"missing_in_library"})
        self.assertNotIn("C1", [entry["reference"] for entry in found["entries"]])
        self.assertLess(len(found["entries"]), 31)


class AbsolutePathSecurityTests(_Library):
    def setUp(self) -> None:
        super().setUp()
        self.secret = self.tmp / "secret"
        self.secret.mkdir()
        (self.secret / "there.step").write_bytes(b"x" * 2048)

    @contextmanager
    def _no_probe(self, forbidden: str):
        """Fail on any file-system call that names something under ``forbidden``."""

        def guard(real):
            def call(path, *args, **kwargs):
                if isinstance(path, (str, os.PathLike)) and forbidden in os.fspath(path):
                    raise AssertionError(f"looked up {os.fspath(path)}")
                return real(path, *args, **kwargs)

            return call

        with mock.patch.object(os, "stat", guard(os.stat)), mock.patch.object(os, "lstat", guard(os.lstat)), \
                mock.patch.object(builtins, "open", guard(builtins.open)), \
                mock.patch.object(os.path, "isfile", guard(os.path.isfile)), \
                mock.patch.object(os.path, "exists", guard(os.path.exists)), \
                mock.patch.object(os.path, "getsize", guard(os.path.getsize)), \
                mock.patch.object(os.path, "realpath", guard(os.path.realpath)):
            yield

    def test_an_absolute_path_reads_the_same_whether_the_file_exists(self):
        forms = ("{root}/{name}", "file://{root}/{name}")
        with self._no_probe(str(self.secret)):
            for form in forms:
                with self.subTest(form=form):
                    there = self.problem(form.format(root=self.secret, name="there.step"))
                    gone = self.problem(form.format(root=self.secret, name="gone.step"))
                    self.assertEqual(there, gone)
                    self.assertEqual(
                        (there["status"], there["reason"], there["detail"]),
                        ("not_checked", "absolute_path", "absolute path, not looked up"),
                    )

    def test_every_absolute_spelling_is_not_looked_up(self):
        for path in (
            "/Users/someone/a.step",
            "~/a.step",
            "C:\\Users\\someone\\a.step",
            "c:/a.stl",
            "\\\\server\\share\\a.step",
            "\\a.step",
            "file:///etc/passwd",
        ):
            with self.subTest(path=path):
                self.assertEqual(self.problem(path)["reason"], "absolute_path")

    def test_a_project_variable_cannot_smuggle_an_absolute_path(self):
        with self._no_probe(str(self.secret)):
            found = self.problem("${MODELS}/there.step", {"MODELS": str(self.secret)})
        self.assertEqual((found["status"], found["reason"]), ("not_checked", "absolute_path"))

    def test_leaving_a_library_folder_reads_as_missing_without_a_look(self):
        with self._no_probe(str(self.secret)):
            there = self.problem("${LIB}/../secret/there.step")
            gone = self.problem("${LIB}/../secret/gone.step")
        self.assertEqual(there, gone)
        self.assertEqual(there["reason"], "missing_in_library")


class ServiceTests(unittest.TestCase):
    ENTRY = {"reference": "U1", "raw_path": "a.step", "status": "unresolved", "reason": "bare_filename", "detail": "d", "variable": None}

    def _read(self, *, ready=True, record=None, outdated=False, archive=object()):
        opened = SimpleNamespace(
            project_id="p1", revision_key="k", archive_revision_key="k", generator_digest="g", archive=archive, commit=COMMIT
        )
        read = SimpleNamespace(opened=opened, ready=lambda member: ready)
        computed = {"models": 3, "entries": [self.ENTRY, self.ENTRY]}
        with mock.patch.object(model_diagnostics.consumer, "bundle_read", return_value=read), \
                mock.patch.object(model_diagnostics.store, "read_models_record", return_value=record), \
                mock.patch.object(model_diagnostics.reader, "models_outdated", return_value=outdated), \
                mock.patch.object(model_diagnostics.kicad_libraries, "current"), \
                mock.patch.object(model_diagnostics.stage_models, "model_diagnostics", return_value=computed):
            return model_diagnostics.diagnostics("p1", COMMIT)

    def test_the_recorded_list_answers_while_its_libraries_are_bound(self):
        record = {"diagnostics": {"models": 1, "entries": [self.ENTRY]}}
        found = self._read(record=record)
        self.assertEqual((found["source"], found["models"], found["counts"]), ("recorded", 1, {"bare_filename": 1}))
        self.assertEqual(self._read(record=record, outdated=True)["source"], "computed")

    def test_a_bundle_without_a_record_is_computed(self):
        found = self._read()
        self.assertEqual((found["source"], found["models"], found["counts"]), ("computed", 3, {"bare_filename": 2}))

    def test_a_revision_without_a_board_is_empty(self):
        found = self._read(ready=False)
        self.assertEqual((found["boardAvailable"], found["entries"]), (False, []))

    def test_the_stage_reads_placements_and_project_variables_from_the_archive(self):
        members = {
            "projections/placements.json": _placements("${MODELS}/a.step"),
            "sources/p.kicad_pro": {"text_variables": {"MODELS": "${NOPE}"}},
        }
        archive = SimpleNamespace(
            manifest={"config": {"project_file": "p.kicad_pro"}},
            read=lambda path, structured=False: json.dumps(members[path]).encode(),
        )
        found = stage_models.model_diagnostics(archive, SimpleNamespace(folder_of=lambda name: None))
        self.assertEqual(found["entries"][0]["reason"], "undefined_variable")


class RouteTests(unittest.TestCase):
    def setUp(self) -> None:
        entries = [
            {"reference": "=U1", "raw_path": "@evil,\"x\".step", "status": "unresolved", "reason": "bare_filename", "detail": "d", "variable": None},
            {"reference": "U2", "raw_path": "/a.step", "status": "not_checked", "reason": "absolute_path", "detail": "d", "variable": None},
        ]
        found = {
            "commit": COMMIT, "models": 5, "source": "computed", "boardAvailable": True,
            "counts": {"bare_filename": 1, "absolute_path": 1}, "entries": entries,
        }
        for patch in (
            mock.patch.object(api, "get_project_for_role_or_404", return_value=SimpleNamespace(id="p1")),
            mock.patch.object(api.model_diagnostics, "diagnostics", return_value=found),
        ):
            self.enterContext(patch)
        self.resolve = self.enterContext(mock.patch.object(api.design_revision, "resolve", return_value=COMMIT))

    def _get(self, **query):
        arguments = {"revision": None, "status": None, "format": "json", "limit": 100, "cursor": None, **query}
        return asyncio.run(api.get_model_diagnostics("p1", user=SimpleNamespace(role="viewer", email="v"), **arguments))

    def test_json_filters_pages_and_renders(self):
        first = self._get(limit=1)
        api.ModelDiagnosticsOut(**first)
        self.assertEqual((first["matched"], len(first["entries"])), (2, 1))
        self.assertEqual(self._get(limit=1, cursor=first["nextCursor"])["entries"][0]["reference"], "U2")
        self.assertEqual(self._get(status="not_checked")["matched"], 1)
        text = text_design._model_diagnostics({"project_id": "p1"}, first).render(8000)
        self.assertIn("bare_filename", text)

    def test_csv_is_the_whole_list_with_formulas_defused(self):
        response = self._get(format="csv", limit=1)
        rows = list(csv.reader(io.StringIO(response.body.decode())))
        self.assertEqual(rows[0], ["reference", "raw_path", "status", "reason", "variable", "detail"])
        self.assertEqual(len(rows), 3)
        self.assertEqual(rows[1][:2], ["'=U1", "'@evil,\"x\".step"])
        self.assertIn(".csv", response.headers["Content-Disposition"])

    def test_an_unknown_revision_is_a_400(self):
        self.resolve.side_effect = ValueError("nope")
        with self.assertRaises(BadRequest):
            self._get(revision="nope")


if __name__ == "__main__":
    unittest.main()
