"""Unit tests for scripts/check_changed.py."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from check_changed import ROOT, plan_steps  # noqa: E402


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
        self.assertIn("--related", steps[1].argv)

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


if __name__ == "__main__":
    unittest.main()
