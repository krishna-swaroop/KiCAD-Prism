"""``prism.compact``: the MCP grammar from SDK responses, as golden text. Standard library only."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from prism import compact  # noqa: E402

SHA = "0123456789abcdef0123456789abcdef01234567"


def _bom(count: int = 5) -> dict:
    return {
        "commit": SHA,
        "designKey": "k",
        "columns": ["Reference", "Qty", "Value", "MPN", "DNP"],
        "totalLines": 120,
        "nextCursor": "c2",
        "lines": [
            {
                "key": f"v{index}",
                "quantity": index + 1,
                "references": [f"R{index}", f"R{index + 50}"],
                "fields": {"Value": f"{index}k", "MPN": "RC0603" if index % 2 else "", "DNP": "yes" if index == 1 else "no"},
            }
            for index in range(count)
        ],
    }


class RenderTests(unittest.TestCase):
    def test_a_bom_page_names_the_command_that_continues_it(self) -> None:
        text = compact.render("bom", _bom(), project="p1", limit=5)
        self.assertEqual(
            text.splitlines(),
            [
                f"rev: {SHA}",
                "bom 5/120",
                "qty|refs|dnp|Value|MPN",
                "1|R0,R50|0|0k",  # a row stops at its last filled cell
                "2|R1,R51|1|1k|RC0603",
                "3|R2,R52|0|2k",
                "4|R3,R53|0|3k|RC0603",
                "5|R4,R54|0|4k",
                "more: prism bom p1 --limit 5 --cursor c2",
            ],
        )

    def test_a_bom_with_an_organization_preset_follows_it_and_never_prunes_a_populated_column(self) -> None:
        lines = [
            {"key": f"k{i}", "quantity": 1, "references": [f"R{i}"], "fields": {"Value": "1k", "Manufacturer": "Yageo", "Height": "1"}}
            for i in range(30)
        ]
        lines[29]["fields"].update({"Temp_min (C)": "-40", "Mass (g)": "0.002"})
        preset = {
            "name": "Thermal and sourcing",
            "columns": [
                {"field": "${ITEM_NUMBER}", "label": "#"},
                {"field": "Reference", "label": "Reference Designators"},
                {"field": "${QUANTITY}", "label": "Qty"},
                {"field": "MFR", "label": "MFR"},
                {"field": "Alt MPN", "label": "Alt MPN"},
                {"field": "Temp_min (C)", "label": "Temp_min (C)"},
                {"field": "Mass (mg)", "label": "Mass (mg)"},
            ],
            "populated": ["Temp_min (C)"],
            "firstItem": 11,
        }
        text = compact.render("bom", {"commit": SHA, "columns": ["Value"], "totalLines": 30, "lines": lines, "preset": preset}, project="p1", budget=500)
        rows = text.splitlines()
        self.assertEqual(rows[2], "#|Reference Designators|Qty|MFR|Temp_min (C)|Mass (mg)")  # Alt MPN: empty everywhere
        self.assertEqual(rows[3], "11|R0|1|Yageo")
        shown = int(rows[1].split("/")[0].split()[-1])
        self.assertLess(shown, 30)  # the byte budget cut before the line with a temperature
        self.assertNotIn("Height", text)

    def test_sparse_fields_read_one_line_per_part_and_bookkeeping_is_dropped(self) -> None:
        lines = [{"key": f"k{i}", "quantity": 1, "references": [f"R{i}"], "fields": {"Value": "1k", "Sim.Device": "R", "Mouser Price/Stock": "https://example.org"}} for i in range(5)]
        lines[3]["fields"]["Height"] = "1.75"
        text = compact.render("bom", {"commit": SHA, "columns": ["Value"], "lines": lines, "totalLines": 5}, project="p1")
        self.assertEqual(text.splitlines()[2], "qty|refs|Value")
        self.assertIn("R3: Height=1.75", text.splitlines())
        self.assertNotIn("Sim.Device", text)
        self.assertNotIn("Price/Stock", text)

    def test_the_last_page_has_no_more_line_and_a_pinned_revision_is_not_repeated(self) -> None:
        body = {**_bom(2), "nextCursor": None, "totalLines": 2}
        text = compact.render("bom", body, project="p1", revision=SHA)
        self.assertNotIn("more:", text)
        self.assertNotIn("rev:", text)

    def test_a_page_the_byte_budget_cut_asks_again_for_a_page_that_fits(self) -> None:
        text = compact.render("bom", _bom(40), project="p1", limit=40, cursor="c1", budget=400)
        shown = int(text.split("bom ")[1].split("/")[0])
        self.assertLess(shown, 40)
        self.assertTrue(text.splitlines()[-1].startswith(f"more: prism bom p1 --limit {shown} --cursor c1"), text.splitlines()[-1])

    def test_comments_keep_their_ids_and_replies_hang_off_them(self) -> None:
        body = {
            "comments": [
                {"id": "c1", "status": "open", "author": "Ana", "content": "R1 is 10k", "elementRef": "R1", "timestamp": "2026-12-21T10:00:00.5Z",
                 "replies": [{"id": "r1", "author": "Bo", "content": "ok", "timestamp": "2026-12-21T11:00:00Z"}]},
                {"id": "c2", "status": "open", "author": "Ana", "content": "x"},
            ],
            "nextCursor": "zz",
        }
        self.assertEqual(
            compact.render("comments", body, project="p1", limit=2).splitlines(),
            [
                "comments 2",
                "id|author|status|ref|at|content|replies",
                "c1|Ana|open|R1|2026-12-21T10:00:00Z|R1 is 10k|1",
                "c2|Ana|open|||x",
                "replies 1",
                "of|id|author|at|content",
                "c1|r1|Bo|2026-12-21T11:00:00Z|ok",
                "more: prism comment list p1 --limit 2 --cursor zz",
            ],
        )

    def test_a_job_drops_queue_bookkeeping(self) -> None:
        job = {"job_id": "j1", "status": "running", "kind": "sync", "percent": 40.0, "created_at": "2026-12-21T10:00:00Z", "pipeline": {"a": 1}, "message": None}
        self.assertEqual(compact.render("job", job).splitlines(), ["job_id: j1", "kind: sync", "status: running", "percent: 40"])

    def test_events_continue_from_the_next_id(self) -> None:
        page = {"events": [{"id": 5, "kind": "a", "topic": "t", "projectId": "p", "createdAt": "2026-12-21T10:00:00Z", "payload": {"x": 1}}], "next": 5}
        self.assertEqual(
            compact.render("events", page, limit=1).splitlines(),
            ["events 1", "id|kind|topic|project|at", "5|a|t|p|2026-12-21T10:00:00Z", "more: prism events --after 5 --limit 1"],
        )
        self.assertNotIn("more:", compact.render("events", page, limit=25))

    def test_projects_are_limited_here_because_the_route_has_no_limit(self) -> None:
        projects = [{"id": f"p{index}", "name": f"n{index}", "path": "/x", "thumbnail_url": "u"} for index in range(4)]
        self.assertEqual(
            compact.render("projects", projects, limit=2).splitlines(),
            ["projects 2/4", "id|name|path", "p0|n0|/x", "p1|n1|/x", "more: prism projects list --limit 4"],
        )
        self.assertNotIn("more:", compact.render("projects", projects))

    def test_a_net_lists_each_part_once_with_its_value(self) -> None:
        net = {"name": "+3V3", "netClass": "Default", "pins": [{"reference": "U1", "pin": "1", "value": "MCU"}, {"reference": "U1", "pin": "9", "value": "MCU"}, {"reference": "C1", "pin": "2", "value": "1u"}]}
        self.assertEqual(
            compact.render("net", {"revision": {"commit": SHA}, "net": net}, revision=SHA).splitlines(),
            ["net: +3V3", "pins: 3", "parts 2", "pins|value", "U1.1,U1.9|MCU", "C1.2|1u"],
        )

    def test_a_component_is_scalars_fields_and_pins(self) -> None:
        component = {"reference": "R1", "value": "10k", "footprint": "R_0603", "fields": {"MPN": "RC", "Reference": "R1"},
                     "pins": [{"pin": "1", "pinName": "~", "net": "A"}, {"pin": "2", "pinName": "~", "net": "GND"}]}
        self.assertEqual(
            compact.render("component", {"component": component}).splitlines(),
            ["ref: R1", "value: 10k", "footprint: R_0603", "fields 1", "name|value", "MPN|RC", "pins 2", "pin|name|net", "1|~|A", "2|~|GND"],
        )

    def test_a_search_that_filled_its_page_asks_for_a_larger_one(self) -> None:
        body = {"query": "u", "results": [{"kind": "component", "reference": "U1", "value": "X", "matched": "reference"}, {"kind": "net", "name": "GND", "matched": "name"}]}
        text = compact.render("search", body, project="p1", query="u", limit=2)
        self.assertEqual(text.splitlines()[-1], "more: prism design search p1 u --limit 4")
        self.assertNotIn("more:", compact.render("search", body, project="p1", query="u", limit=50))

    def test_a_tool_may_be_named_as_the_mcp_tool_is(self) -> None:
        self.assertEqual(compact.render("get_bom", _bom(1), project="p1"), compact.render("bom", _bom(1), project="p1"))
        with self.assertRaises(ValueError):
            compact.render("nonsense", {})

    def test_any_body_renders_as_scalars_and_tables(self) -> None:
        self.assertEqual(compact.render("data", {"type": "x", "data": {"jobId": "j1"}, "empty": None}).splitlines(), ["type: x", "data.jobId: j1"])

    def test_the_models_are_left_alone(self) -> None:
        body = _bom()
        before = repr(body)
        compact.render("bom", body, project="p1")
        self.assertEqual(repr(body), before)


if __name__ == "__main__":
    unittest.main()
