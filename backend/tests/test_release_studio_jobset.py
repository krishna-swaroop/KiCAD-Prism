"""Tests for the Release Studio jobset constants."""

from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from app.release_studio.jobset import WORKFLOW_OUTPUT_IDS


REPO_ROOT = Path(__file__).resolve().parents[2]
REFERENCE_JOBSET = REPO_ROOT / "fixtures" / "release-studio" / "Outputs.kicad_jobset"


class ReleaseStudioJobsetTests(unittest.TestCase):
    def test_workflow_output_ids_exist_in_reference_jobset(self) -> None:
        payload = json.loads(REFERENCE_JOBSET.read_text(encoding="utf-8"))
        output_ids = {output["id"] for output in payload["outputs"]}
        for output_id in WORKFLOW_OUTPUT_IDS.values():
            self.assertIn(output_id, output_ids)

        from app.services import project_service

        self.assertIs(project_service._WORKFLOW_OUTPUT_IDS, WORKFLOW_OUTPUT_IDS)
        with self.assertRaises(TypeError):
            WORKFLOW_OUTPUT_IDS["new-workflow"] = "must-not-mutate"  # type: ignore[index]


class CatalogueHermeticityTests(unittest.TestCase):
    def test_a_missing_named_jobset_does_not_fail_the_catalogue(self) -> None:
        from app.services.release_studio_build_service import _hermeticity

        with tempfile.TemporaryDirectory() as temporary:
            hermetic, reasons = _hermeticity(
                Path(temporary), {"jobset": "missing.kicad_jobset"}
            )
        self.assertTrue(hermetic, reasons)
        self.assertEqual(reasons, [])


if __name__ == "__main__":
    unittest.main()
