"""Contract tests for the Forgejo Actions design review workflow example."""

from __future__ import annotations

import unittest
from pathlib import Path

import yaml

REPO_ROOT = Path(__file__).resolve().parents[2]


class ForgejoCiWorkflowContractTests(unittest.TestCase):
    def test_forgejo_and_github_ci_examples_share_cli_and_artifact_contract(self) -> None:
        gh_path = REPO_ROOT / "sdk" / "examples" / "ci" / "github-actions" / "prism-design-review.yml"
        fj_path = REPO_ROOT / "sdk" / "examples" / "ci" / "forgejo" / "prism-design-review.yml"
        gh = yaml.safe_load(gh_path.read_text(encoding="utf-8"))
        fj = yaml.safe_load(fj_path.read_text(encoding="utf-8"))

        # YAML 1.1 parses `on:` as boolean True.
        self.assertIn("pull_request", fj.get("on", fj.get(True, {})))
        gh_runs = [step["run"] for step in gh["jobs"]["design-review"]["steps"] if "run" in step]
        fj_runs = [step["run"] for step in fj["jobs"]["design-review"]["steps"] if "run" in step]
        self.assertEqual(fj_runs, gh_runs)

        gh_upload = gh["jobs"]["design-review"]["steps"][-1]
        fj_upload = fj["jobs"]["design-review"]["steps"][-1]
        self.assertEqual(fj_upload["with"], gh_upload["with"])
        self.assertEqual(fj_upload["with"]["name"], "prism-design-review")
        self.assertIn("comparison.json", fj_upload["with"]["path"])
        self.assertIn("bom.csv", fj_upload["with"]["path"])
        # Forgejo uses a Forgejo-compatible upload-artifact action (not upstream GitHub v4).
        self.assertIn("forgejo/upload-artifact", fj_upload["uses"])


if __name__ == "__main__":
    unittest.main()
