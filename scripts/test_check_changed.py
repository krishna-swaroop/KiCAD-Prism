"""Unit tests for scripts/check_changed.py."""

from __future__ import annotations

import contextlib
import io
import subprocess
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent))

import check_changed  # noqa: E402
from check_changed import ROOT, _git_changed_files, main, plan_steps  # noqa: E402


class CheckChangedTest(unittest.TestCase):
    def test_docs_only_change_plans_nothing(self) -> None:
        steps = plan_steps(["README.md", "docs/README.md"], root=ROOT, has_nextest=False, has_ruff=True)
        self.assertEqual(steps, [])

    def test_single_rust_crate_scopes_clippy_and_tests_to_that_crate(self) -> None:
        steps = plan_steps(
            ["native/src/rs/prism-bundle/src/schema.rs"],
            root=ROOT,
            has_nextest=False,
            has_ruff=False,
        )
        labels = [s.label for s in steps]
        self.assertEqual(labels, ["rust fmt", "rust clippy", "rust test"])
        self.assertIn("-p", steps[1].argv)
        self.assertIn("prism-bundle", steps[1].argv)
        self.assertNotIn("--workspace", steps[1].argv)
        self.assertIn("prism-bundle", steps[2].argv)

    def test_rust_workspace_manifest_change_checks_workspace_excluding_docs_lab(self) -> None:
        steps = plan_steps(["native/Cargo.toml"], root=ROOT, has_nextest=True, has_ruff=False)
        self.assertEqual([s.label for s in steps], ["rust fmt", "rust clippy", "rust nextest"])
        self.assertIn("--workspace", steps[1].argv)
        self.assertIn("prism-docs-lab", steps[1].argv)
        self.assertEqual(steps[2].argv[:3], ("cargo", "nextest", "run"))

    def test_frontend_source_uses_vitest_related(self) -> None:
        steps = plan_steps(
            ["frontend/src/components/workspace/library-import-remediation-grid.tsx"],
            root=ROOT,
            has_nextest=False,
            has_ruff=False,
        )
        self.assertEqual([s.label for s in steps], ["frontend eslint", "frontend vitest (related)"])
        self.assertEqual(
            steps[1].argv[:5],
            ("npx", "vitest", "related", "--run", "--passWithNoTests"),
        )
        self.assertNotIn("--related", steps[1].argv)

    def test_frontend_tsconfig_triggers_typecheck(self) -> None:
        steps = plan_steps(["frontend/tsconfig.app.json"], root=ROOT, has_nextest=False, has_ruff=False)
        self.assertEqual([s.label for s in steps], ["frontend typecheck"])
        self.assertEqual(steps[0].argv, ("npx", "tsc", "-b"))

    def test_backend_module_maps_to_matching_test_file(self) -> None:
        steps = plan_steps(
            ["backend/app/services/kicad_library_reader.py"],
            root=ROOT,
            has_nextest=False,
            has_ruff=True,
        )
        self.assertEqual([s.label for s in steps], ["ruff", "backend tests"])
        self.assertIn("tests/test_kicad_library_reader.py", steps[1].argv)

    def test_scripts_change_maps_to_script_unit_test(self) -> None:
        steps = plan_steps(["scripts/check_changed.py"], root=ROOT, has_nextest=False, has_ruff=False)
        self.assertEqual([s.label for s in steps], ["scripts tests"])
        self.assertIn("scripts/test_check_changed.py", steps[0].argv)

    def test_git_diff_failure_raises_and_main_returns_nonzero_with_stderr(self) -> None:
        failed = subprocess.CompletedProcess(
            ["git", "diff", "--name-only", "nonexistent-ref", "HEAD"],
            128,
            stdout="",
            stderr="fatal: bad revision 'nonexistent-ref'\n",
        )
        with patch.object(check_changed.subprocess, "run", return_value=failed):
            with self.assertRaisesRegex(RuntimeError, "bad revision 'nonexistent-ref'"):
                _git_changed_files(ROOT, "nonexistent-ref")

            stderr = io.StringIO()
            with contextlib.redirect_stderr(stderr):
                code = main(["--base", "nonexistent-ref", "--dry-run"])
        self.assertNotEqual(code, 0)
        self.assertIn("bad revision 'nonexistent-ref'", stderr.getvalue())

    def test_deleted_backend_and_script_test_files_are_skipped(self) -> None:
        steps = plan_steps(
            [
                "backend/tests/test_deleted_nonexistent.py",
                "scripts/test_deleted_nonexistent.py",
            ],
            root=ROOT,
            has_nextest=False,
            has_ruff=True,
        )
        self.assertEqual(steps, [])

    def test_renamed_test_files_only_run_existing_targets(self) -> None:
        steps = plan_steps(
            [
                "backend/tests/test_deleted_old_name.py",
                "backend/tests/test_owner_checks.py",
                "scripts/test_deleted_old_name.py",
                "scripts/test_check_changed.py",
            ],
            root=ROOT,
            has_nextest=False,
            has_ruff=False,
        )
        self.assertEqual([s.label for s in steps], ["scripts tests", "backend tests"])
        self.assertIn("scripts/test_check_changed.py", steps[0].argv)
        self.assertNotIn("scripts/test_deleted_old_name.py", steps[0].argv)
        self.assertIn("tests/test_owner_checks.py", steps[1].argv)
        self.assertNotIn("tests/test_deleted_old_name.py", steps[1].argv)

    def test_deleted_frontend_source_and_test_files_are_skipped(self) -> None:
        steps = plan_steps(
            [
                "frontend/src/components/deleted-nonexistent.tsx",
                "frontend/src/panel/deleted-nonexistent.test.tsx",
            ],
            root=ROOT,
            has_nextest=False,
            has_ruff=False,
        )
        self.assertEqual(steps, [])

    def test_renamed_frontend_files_only_run_existing_targets(self) -> None:
        test_only = plan_steps(
            [
                "frontend/src/panel/deleted-old.test.tsx",
                "frontend/src/panel/PanelApp.test.tsx",
            ],
            root=ROOT,
            has_nextest=False,
            has_ruff=False,
        )
        self.assertEqual([s.label for s in test_only], ["frontend eslint", "frontend vitest"])
        self.assertEqual(test_only[1].argv, ("npx", "vitest", "run", "src/panel/PanelApp.test.tsx"))

        src_and_test = plan_steps(
            [
                "frontend/src/components/deleted-old.tsx",
                "frontend/src/components/workspace/library-import-remediation-grid.tsx",
                "frontend/src/panel/deleted-old.test.tsx",
                "frontend/src/panel/PanelApp.test.tsx",
            ],
            root=ROOT,
            has_nextest=False,
            has_ruff=False,
        )
        self.assertEqual([s.label for s in src_and_test], ["frontend eslint", "frontend vitest (related)"])
        self.assertEqual(
            src_and_test[1].argv,
            (
                "npx",
                "vitest",
                "related",
                "--run",
                "--passWithNoTests",
                "src/components/workspace/library-import-remediation-grid.tsx",
                "src/panel/PanelApp.test.tsx",
            ),
        )


if __name__ == "__main__":
    unittest.main()
