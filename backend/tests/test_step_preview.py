import subprocess
import unittest
from unittest.mock import patch, MagicMock

# Direct unittest/pytest module runs use the same backend import root as the suite.
import sys
from pathlib import Path
_BACKEND = Path(__file__).resolve().parents[1]
if str(_BACKEND) not in sys.path:
    sys.path.insert(0, str(_BACKEND))

from app.core import errors
from app.services import step_preview


class StepPreviewTests(unittest.TestCase):
    def test_timeout_kills_the_native_process_group(self):
        process = MagicMock()
        process.wait.side_effect = subprocess.TimeoutExpired("converter", 30)
        with patch.object(step_preview.subprocess, "Popen", return_value=process), patch.object(step_preview, "kill_tree") as kill:
            with self.assertRaises(errors.BadRequest) as caught:
                step_preview.convert_step(b"STEP")
        kill.assert_called_once_with(process)
        self.assertEqual(caught.exception.status_code, 422)
        process.wait.assert_called_once_with(timeout=30)
