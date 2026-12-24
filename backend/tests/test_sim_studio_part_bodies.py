"""Case sizes from the 3D models of a design bundle, and their place in a setup."""

from __future__ import annotations

import json
import math
import struct
import unittest
from dataclasses import replace
from typing import Any

from app.sim_studio import derivation
from app.sim_studio.part_bodies import Body, bodies
from tests.test_sim_studio_tree import ENVIRONMENT, small_board, small_setup

THICKNESS_M = 1.6e-3


def _glb(parts: dict[str, dict[str, Any]], boxes: list[tuple[list[float], list[float]]], **accessor: Any) -> bytes:
    """A GLB of parts that all have the same ``boxes`` (metres, y up), as KiCad nests them."""

    scene = {
        "scene": 0, "scenes": [{"nodes": [0]}],
        "nodes": [{"children": list(range(1, 2 * len(parts), 2))}]
        + [node for k, (name, place) in enumerate(parts.items()) for node in ({"name": name, "children": [2 * k + 2], **place}, {"mesh": 0})],
        "meshes": [{"primitives": [{"attributes": {"POSITION": k}} for k in range(len(boxes))]}],
        "accessors": [{"componentType": 5126, "min": low, "max": high, **accessor} for low, high in boxes],
    }
    text = json.dumps(scene).encode()
    return struct.pack("<4sIII4s", b"glTF", 2, 20 + len(text), len(text), b"JSON") + text


def _placed(*parts: tuple[str, str, float]) -> dict[str, Any]:
    return {"footprints": [{"reference": name, "side": side, "rotationDeg": turn} for name, side, turn in parts]}


#: A 3 x 1.6 x 1.4 mm case with leads that spread to 2.8 mm and end at half its height.
CASE = ([-1.5e-3, 0.0, -0.8e-3], [1.5e-3, 1.4e-3, 0.8e-3])
LEADS = ([-1.2e-3, 0.0, -1.4e-3], [1.2e-3, 0.7e-3, 1.4e-3])


class PartBodiesTest(unittest.TestCase):
    def test_a_case_is_measured_without_its_leads_along_the_footprint(self) -> None:
        half = math.radians(30) / 2
        turned = {"translation": [0.05, THICKNESS_M, 0.02], "rotation": [0, math.sin(half), 0, math.cos(half)]}
        glb = _glb({"U1": {"translation": [0.01, THICKNESS_M, 0.01]}, "U2": turned}, [CASE, LEADS])
        self.assertEqual(
            bodies(glb, _placed(("U1", "front", 0.0), ("U2", "front", 30.0)), THICKNESS_M),
            {"U1": Body(3.0, 1.6, 1.4), "U2": Body(3.0, 1.6, 1.4)},
        )

    def test_a_part_on_the_back_stands_down_from_the_other_face(self) -> None:
        glb = _glb({"U1": {"translation": [0.01, 0, 0.01], "rotation": [1, 0, 0, 0]}}, [CASE, LEADS])
        self.assertEqual(bodies(glb, _placed(("U1", "back", 0.0)), THICKNESS_M), {"U1": Body(3.0, 1.6, 1.4)})

    def test_quantized_positions_are_scaled(self) -> None:
        box = ([-32767, 0, -32767], [32767, 32767, 32767])
        glb = _glb({"U1": {"translation": [0, THICKNESS_M, 0], "scale": [1e-3, 2e-3, 3e-3]}}, [box], componentType=5122, normalized=True)
        self.assertEqual(bodies(glb, _placed(("U1", "front", 0.0)), THICKNESS_M), {"U1": Body(2.0, 6.0, 2.0)})

    def test_a_reference_on_two_parts_and_a_sunken_model_give_nothing(self) -> None:
        glb = _glb({"U1": {"translation": [0, THICKNESS_M, 0]}, "U2": {"translation": [0, -0.01, 0]}}, [CASE])
        self.assertEqual(bodies(glb, _placed(("U1", "front", 0.0), ("U1", "front", 0.0), ("U2", "front", 0.0)), THICKNESS_M), {})


class BodyInSetupTest(unittest.TestCase):
    def derived(self, facts: dict[str, Any], provenance: dict[str, Any] | None = None, environment: Any = ENVIRONMENT) -> dict[str, Any]:
        setup = small_setup()
        self.ref = setup["loads"][0]["component"]
        board = replace(small_board(), bodies={self.ref.partition(":")[2]: Body(3.0, 1.6, 1.4)})
        change = {"part_facts": {self.ref: facts}, "provenance": provenance or {}, "thermal_environment": environment}
        return derivation.derive({**setup, **{key: value for key, value in change.items() if value}}, board)

    def test_a_heated_part_gets_the_size_of_its_model(self) -> None:
        document = self.derived({"max_junction_c": 125})
        body = {"x_mm": 3.0, "y_mm": 1.6, "height_mm": 1.4}
        self.assertEqual(document["part_facts"][self.ref], {"max_junction_c": 125, "body": body})
        key = f"part_facts/{self.ref}/body"
        self.assertEqual(document["provenance"][key], {"source": "project", "note": "3D model"})
        # An older model's size follows the board; a stated one stays.
        old = {"x_mm": 9.0, "y_mm": 9.0, "height_mm": 9.0}
        self.assertEqual(self.derived({"body": old}, {key: {"source": "project", "note": "3D model"}})["part_facts"][self.ref]["body"], body)
        self.assertEqual(self.derived({"body": old}, {key: {"source": "user"}})["part_facts"][self.ref]["body"], old)

    def test_no_size_where_none_is_used(self) -> None:
        self.assertEqual(self.derived({"dissipation_w": 0.0})["part_facts"][self.ref], {"dissipation_w": 0.0})
        self.assertEqual(self.derived({"max_junction_c": 125}, environment=None)["part_facts"][self.ref], {"max_junction_c": 125})
