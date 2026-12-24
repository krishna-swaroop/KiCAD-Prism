"""The layout tools: how a target is read, what is asked of the route, and what the text says."""

from __future__ import annotations

import asyncio
import base64
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import app.main as main  # noqa: E402
from app.services.mcp import invoke, registry, tools_layout  # noqa: E402
from app.services.mcp import tools as _tools  # noqa: E402,F401 - registers the tools
from support import layout_answers  # noqa: E402


def call(name: str) -> tuple[str, list[dict], bool]:
    """The text and the images of a recorded case, through the invocation layer and the real route."""

    _board, tool, arguments = layout_answers.CASES[name]
    entry = registry.tool_named(tool)
    with layout_answers.live(name)():
        result = asyncio.run(
            invoke.call_tool(main.app, entry, {"project_id": layout_answers.PROJECT, **arguments}, authorization="")
        )
    result = registry.present(entry, arguments, result)
    text = "\n".join(block["text"] for block in result["content"] if block["type"] == "text")
    return text, [block for block in result["content"] if block["type"] == "image"], bool(result.get("isError"))


class RequestTests(unittest.TestCase):
    def test_a_target_is_a_part_a_pad_a_net_or_a_point(self) -> None:
        for text, expected in (
            ("U1", {"component": "U1"}),
            ("U1.3", {"pad": "U1.3"}),
            ("net:/A+ [0].B", {"net": "/A+ [0].B"}),
            ("118.2, -97", {"point": [118.2, -97.0]}),
        ):
            self.assertEqual(tools_layout.target(text), expected)

    def test_an_op_says_what_it_lacks(self) -> None:
        for arguments, words in (
            ({"op": "near", "target": "U1"}, "radius"),
            ({"op": "at", "target": "U1"}, "point"),
            ({"op": "area", "target": "U1"}, "net:NAME"),
            ({"op": "vias"}, "box"),
        ):
            with self.subTest(arguments), self.assertRaisesRegex(ValueError, words):
                tools_layout.measure_body(arguments)
        for arguments, words in (
            ({"around": "U1", "box": [0, 0, 1, 1]}, "not both"),
            ({"connected_to": "U1.3"}, "a part"),
        ):
            with self.subTest(arguments), self.assertRaisesRegex(ValueError, words):
                tools_layout.render_body(arguments)

    def test_a_picture_of_connections_hides_the_rest_unless_told(self) -> None:
        body = tools_layout.render_body({"connected_to": "net:A", "power_nets": True})
        self.assertEqual(body["connectedTo"], {"net": "A", "includePowerNets": True})
        self.assertEqual(body["nets"], {"show": "listed"})
        self.assertNotIn("region", body)
        faded = tools_layout.render_body({"connected_to": "U1", "depth": 2, "other_nets": "fade", "box": [1, 2, 3, 4]})
        self.assertEqual((faded["nets"], faded["region"]), ({"show": "all"}, {"box": [1, 2, 3, 4]}))
        self.assertEqual(tools_layout.render_body({"nets": ["A*"]})["nets"], {"show": "all", "list": ["A*"]})


class TextTests(unittest.TestCase):
    def test_every_recorded_answer_reads_without_a_verdict(self) -> None:
        for name in layout_answers.CASES:
            with self.subTest(name):
                text, _images, failed = call(name)
                self.assertFalse(failed, text)
                self.assertNotRegex(text.lower(), r"\b(severity|score|violation|warning|issue|pass|fail|problem)\b")

    def test_a_route_gives_lengths_ends_and_stubs(self) -> None:
        text, _, _ = call("trace")
        self.assertIn("/AUX Port/AUX_D+: 10.093 mm of track, 0 vias, F.Cu, class Default", text)
        self.assertIn("J1.", text)
        self.assertIn("stubs 1", text)
        self.assertIn("estimated from", text)

    def test_many_nets_get_a_row_each(self) -> None:
        text, _, _ = call("trace-large")
        self.assertIn("nets 46", text)
        self.assertIn("Name up to 8 nets", text)

    def test_a_cut_list_says_how_much_there_is(self) -> None:
        text, _, _ = call("plane-large")
        self.assertRegex(text, r"uncovered \d+/610")
        self.assertRegex(text, r"\nnets: \d+ matched\n")
        self.assertIn("more: inspect_planes", text)

    def test_a_picture_is_an_image_and_its_text_names_what_is_drawn(self) -> None:
        text, images, _ = call("picture-connected")
        self.assertEqual([image["mimeType"] for image in images], ["image/png"])
        self.assertEqual(base64.b64decode(images[0]["data"]), layout_answers.PNG)
        for line in ("connected_to: U11, 1 hop\n", "parts: C50,FL1,", "power_nets_not_drawn: +3V3,GND", "nets_left_out: 128", "colors 33\n"):
            self.assertIn(line, text)
        self.assertRegex(text, r"/AUX Port/AUX PHY/DIR\|#[0-9a-f]{6}\|F.Cu")
        self.assertNotIn("base64", text)

    def test_a_mark_beyond_the_edge_is_named(self) -> None:
        from app.services.mcp import text_layout

        document = layout_answers.recorded()["picture"]["document"]
        structured = {"revision": {"commit": "c"}, "picture": document}
        marks = [{"at": [0, 0], "label": "far"}, {"segment": [[0, 0], [1, 1]]}]
        text = registry.present(
            registry.tool_named("render_copper"), {"marks": marks}, invoke.success_result(structured)
        )["content"][0]["text"]
        self.assertIn("marks_outside_the_picture: far", text)
        region = document["region_mm"]
        inside = [{"at": [region["x"] + 1, region["y"] + 1]}]
        self.assertEqual(text_layout._outside(inside, region), [])


if __name__ == "__main__":
    unittest.main()
