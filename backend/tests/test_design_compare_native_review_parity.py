"""End-to-end Rust vs Python parity test for `prism-kicad compare --review-out`."""

from __future__ import annotations

import json
import os
import subprocess
from pathlib import Path

import pytest

from app.api.design_compare_review import RESULT_SCHEMA, with_references
from app.services.design_compare_bundle_path import REVIEW_SIDECAR_SCHEMA
from app.services.design_query.review_groups import REVIEW_GROUPS_VERSION, review_groups

BASE_KEY = "1" * 64
HEAD_KEY = "2" * 64

SCH_BASE = """(kicad_sch
  (version 20260306)
  (generator "eeschema")
  (uuid "6c5f0000-0000-4000-8000-000000000001")
  (paper "A4")
  (lib_symbols
    (symbol "Device:R"
      (property "Reference" "R" (at 0 0 0))
      (property "Value" "R" (at 0 0 0))
      (symbol "R_1_1"
        (pin passive line (at 0 2.54 270) (length 1.27) (name "~") (number "1"))
        (pin passive line (at 0 -2.54 90) (length 1.27) (name "~") (number "2"))
      )
    )
  )
  (symbol
    (lib_id "Device:R")
    (at 50.8 50.8 0)
    (unit 1)
    (in_bom yes)
    (on_board yes)
    (uuid "11111111-1111-4111-8111-111111111111")
    (property "Reference" "R2" (at 50.8 48.26 0))
    (property "Value" "10k" (at 50.8 53.34 0))
    (property "Footprint" "Resistor_SMD:R_0603_1608Metric" (at 50.8 50.8 0))
    (pin "1" (uuid "11111111-1111-4111-8111-111111111112"))
    (pin "2" (uuid "11111111-1111-4111-8111-111111111113"))
  )
  (symbol
    (lib_id "Device:R")
    (at 70.8 50.8 0)
    (unit 1)
    (in_bom yes)
    (on_board yes)
    (uuid "22222222-2222-4222-8222-222222222221")
    (property "Reference" "R10" (at 70.8 48.26 0))
    (property "Value" "10k" (at 70.8 53.34 0))
    (property "Footprint" "Resistor_SMD:R_0603_1608Metric" (at 70.8 50.8 0))
    (pin "1" (uuid "22222222-2222-4222-8222-222222222222"))
    (pin "2" (uuid "22222222-2222-4222-8222-222222222223"))
  )
  (label "OLD_NET" (at 50.8 48.26 0) (uuid "33333333-3333-4333-8333-333333333331"))
  (wire (pts (xy 50.8 48.26) (xy 70.8 48.26)) (uuid "44444444-4444-4444-8444-444444444441"))
)
"""

SCH_HEAD = SCH_BASE.replace('"10k"', '"4.7k"').replace('"OLD_NET"', '"NEW_NET"')


def _cli_binary() -> Path | None:
    env = os.environ.get("PRISM_DESIGN_BUNDLE_CLI_PATH")
    if env:
        candidate = Path(env)
        if candidate.is_file():
            return candidate
    return None


def test_native_compare_review_out_matches_python_review_groups_and_references(tmp_path: Path) -> None:
    binary = _cli_binary()
    if binary is None:
        pytest.skip("PRISM_DESIGN_BUNDLE_CLI_PATH not set")

    base_dir = tmp_path / "base"
    head_dir = tmp_path / "head"
    base_dir.mkdir()
    head_dir.mkdir()
    (base_dir / "demo.kicad_pro").write_text("{}", encoding="utf-8")
    (base_dir / "demo.kicad_sch").write_text(SCH_BASE, encoding="utf-8")
    (head_dir / "demo.kicad_pro").write_text("{}", encoding="utf-8")
    (head_dir / "demo.kicad_sch").write_text(SCH_HEAD, encoding="utf-8")

    result_path = tmp_path / "result.json"
    review_path = tmp_path / "review.json"
    completed = subprocess.run(
        [
            str(binary),
            "compare",
            "--base-src",
            str(base_dir / "demo.kicad_pro"),
            "--base-source-root",
            str(base_dir),
            "--base-revision-key",
            BASE_KEY,
            "--head-src",
            str(head_dir / "demo.kicad_pro"),
            "--head-source-root",
            str(head_dir),
            "--head-revision-key",
            HEAD_KEY,
            "-o",
            str(result_path),
            "--review-out",
            str(review_path),
            "--quiet",
        ],
        capture_output=True,
        text=True,
        check=False,
    )
    assert completed.returncode == 0, completed.stderr + completed.stdout

    result = json.loads(result_path.read_text(encoding="utf-8"))
    review = json.loads(review_path.read_text(encoding="utf-8"))

    assert result["schema"] == RESULT_SCHEMA
    assert review["schema"] == REVIEW_SIDECAR_SCHEMA
    assert review["groupsVersion"] == REVIEW_GROUPS_VERSION

    expected_sch = with_references(review_groups(result, "sch"), result, "sch")
    expected_pcb = with_references(review_groups(result, "pcb"), result, "pcb")

    assert review["sch"] == expected_sch
    assert review["pcb"] == expected_pcb
    assert any(group["references"] == ["R2", "R10"] for group in review["sch"])
