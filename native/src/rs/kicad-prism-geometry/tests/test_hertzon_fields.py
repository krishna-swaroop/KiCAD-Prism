"""The parts of the document that Hertzon's board import reads (hertzon/pcbimport/kicad.py).

Hertzon is the package's first user, and this repository does not see its code. When a test here
fails, the change breaks its import: raise the package's minor version and tell its maintainers.
"""

import json
from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parents[5]
CONTRACT = json.loads(
    (REPO / "native/contracts/generated/schema/MaterializationDocumentA1.json").read_text(encoding="utf-8")
)

FIELDS = {
    "Stack": "slices board_thickness_nm",
    "StackSlice": "key role order kicad_layer thickness_nm relative_permittivity loss_tangent material_name "
    "dielectric_kind",
    "Net": "key name",
    "SurfaceOperation": "kind action material slice_key net_key shape offset_nm group_key affine",
    "HoleOperation": "kind shape affine plating start_slice_key end_slice_key net_key backdrills post_machining "
    "castellated",
    "BindingEntry": "operation_index source_kind source_uid",
    "DesignFacts": "zones",
    "ZoneFacts": "source_uid name net_key slice_keys fill",
    "MaterializationDiagnostic": "severity code message",
    "Affine2D": "m11 m12 m21 m22 tx_nm ty_nm",
    "Disk2d": "center_nm radius_nm",
    "Rect2d": "center_nm width_nm height_nm",
    "RoundedRect2d": "center_nm width_nm height_nm radius_nm",
    "ChamferedRect2d": "center_nm width_nm height_nm chamfer_nm chamfered_corners radius_nm",
    "Trapezoid2d": "center_nm width_nm height_nm delta_x_nm delta_y_nm",
    "Capsule2d": "start_nm end_nm radius_nm",
    "Annulus2d": "center_nm outer_radius_nm inner_radius_nm",
    "SweptPath2d": "start_nm segments width_nm cap join",
    "PlanarRegion2d": "outer holes",
    "Contour": "start_nm segments",
    "LineSegment": "end_nm",
    "ArcSegment": "mid_nm end_nm",
    "CubicSegment": "control1_nm control2_nm end_nm",
}
VALUES = {
    "SliceRole": "conductor dielectric solder_mask",
    "SurfaceMaterial": "copper dielectric",
    "MaterialAction": "add subtract",
    "HolePlating": "plated",
    "BindingSourceKind": "profile zone_fill",
    "DiagnosticSeverity": "info",
    "PathCap": "round",
    "PathJoin": "round",
}
# Hertzon refuses a board with a shape it does not know, so a new one breaks it as well.
SHAPES = {"Disk2d", "Rect2d", "RoundedRect2d", "ChamferedRect2d", "Trapezoid2d", "Capsule2d", "Annulus2d",
          "SweptPath2d", "PlanarRegion2d"}  # fmt: skip
SEGMENTS = {"LineSegment", "ArcSegment", "CubicSegment"}


@pytest.mark.parametrize("name", FIELDS)
def test_fields(name):
    assert set(FIELDS[name].split()) <= set(CONTRACT["$defs"][name]["properties"])


@pytest.mark.parametrize("name", VALUES)
def test_values(name):
    assert set(VALUES[name].split()) <= set(CONTRACT["$defs"][name]["enum"])


@pytest.mark.parametrize("name, known", [("Shape2d", SHAPES), ("PathSegment", SEGMENTS)])
def test_no_unknown_kinds(name, known):
    assert {option["$ref"].rsplit("/", 1)[1] for option in CONTRACT["$defs"][name]["anyOf"]} == known
