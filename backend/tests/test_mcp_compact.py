"""The compaction layer (``services.mcp.compact``) and what each compact tool keeps.

No database: the presenters are run on route bodies built here. What matters is
that a result is small *and* that the handles the next call needs survive: cursors,
ids, job ids, revisions, ``REF[id]`` for a duplicated reference.
"""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.mcp import compact, registry  # noqa: E402
from app.services.mcp import tools as _tools  # noqa: E402,F401 - registers the tools
from support.mcp_text import parse, result_text, split_row  # noqa: E402

COMMIT = "0123456789abcdef0123456789abcdef01234567"


def shaped(tool: str, structured: dict, **arguments: object) -> str:
    result = registry.present(registry.tool_named(tool), arguments, {"structuredContent": structured})
    assert "structuredContent" not in result, "a compact result has no structuredContent"
    return result_text(result)


class ScalarTests(unittest.TestCase):
    def test_numbers_use_their_fewest_digits(self) -> None:
        self.assertEqual([compact.number(value) for value in (3, 3.0, 0.1000001, -0.0, 27.11, 1e-9, 2.5)], ["3", "3", "0.1", "0", "27.11", "0", "2.5"])

    def test_a_cell_is_quoted_only_when_it_holds_a_separator(self) -> None:
        self.assertEqual(compact.cell("plain"), "plain")
        self.assertEqual(compact.cell("a|b"), '"a|b"')
        self.assertEqual(compact.cell("two\nlines"), '"two\\nlines"')
        self.assertEqual(compact.cell(True), "1")
        self.assertEqual(compact.cell(False), "0")
        self.assertEqual(compact.cell(None), "")
        self.assertEqual(compact.cell("2026-12-21T10:15:30.123456+00:00"), "2026-12-21T10:15:30Z")
        self.assertTrue(compact.cell("x" * 2000).endswith("…"))

    def test_a_quoted_cell_survives_the_row_split(self) -> None:
        row = "|".join(compact.cell(value) for value in ("a|b", "plain", "c\nd", ""))
        self.assertEqual(split_row(row), ["a|b", "plain", "c\nd", ""])

    def test_lists_cut_with_a_count(self) -> None:
        self.assertEqual(compact.items(["a", "b", "c"], cap=5), "a,b,c")
        self.assertEqual(compact.items(list("abcdefgh"), cap=3), "a,b,c +5")

    def test_pins_and_parts(self) -> None:
        self.assertEqual(compact.pin("U1", 4), "U1.4")
        self.assertEqual(compact.pin("R1", "2", "uuid-1"), "R1[uuid-1].2")
        self.assertEqual(compact.part("C3"), "C3")
        self.assertEqual(compact.duplicates(["R1", "R2", "R1", "", ""]), {"R1", ""})

    def test_an_error_is_one_line(self) -> None:
        self.assertEqual(compact.error_line("not_found", "Project\nnot found"), "error: not_found Project not found")

    def test_the_revision_is_stated_unless_the_caller_pinned_a_full_sha(self) -> None:
        self.assertEqual(compact.revision_line({}, COMMIT), COMMIT)
        self.assertEqual(compact.revision_line({"revision": "main"}, COMMIT), COMMIT)
        self.assertIsNone(compact.revision_line({"revision": COMMIT}, COMMIT))


class OutputTests(unittest.TestCase):
    def test_scalars_leave_out_what_is_empty(self) -> None:
        out = compact.Output().scalars({"a": 1, "b": None, "c": "", "d": [], "e": False, "f": True, "g": 0})
        self.assertEqual(out.render(), "a: 1\nf: 1\ng: 0")

    def test_a_column_empty_in_every_printed_row_is_not_printed(self) -> None:
        rows = [[1, "a", None, ""], [2, "b", None, ""], [3, "c", "late", ""]]
        whole = parse(compact.Output().table("rows", ["id", "name", "note", "gone"], rows).render())
        self.assertEqual(whole.tables["rows"].header, ["id", "name", "note"])
        cut = compact.Output().table("rows", ["id", "name", "note"], rows, limit=2)  # the row with a note is not printed
        self.assertEqual(parse(cut.render()).tables["rows"].header, ["id", "name"])

    def test_a_row_leaves_out_its_trailing_empty_cells_and_the_header_stays_whole(self) -> None:
        header = ["ref", "value", "mpn", "dnp", "note"]
        rows = [["R1", "10k", "RC0603", None, None], ["R2", "4.7k", None, True, None], ["C1", None, None, None, "late"], ["C2", "", "", "", ""]]
        text = compact.Output().table("lines", header, rows).render()
        self.assertEqual(text.splitlines(), ["lines 4", "ref|value|mpn|dnp|note", "R1|10k|RC0603", "R2|4.7k||1", "C1||||late", "C2"])
        parsed = parse(text).tables["lines"]
        self.assertEqual(parsed.rows[1], ["R2", "4.7k", "", "1", ""])  # a missing trailing cell is empty
        self.assertEqual(parsed.column("note"), ["", "", "late", ""])
        quoted = compact.Output().table("lines", ["a", "b"], [["x|y", ""], ["", "z|"]]).render()
        self.assertEqual(quoted.splitlines()[2:], ['"x|y"', '|"z|"'])  # a quoted cell ends in a quote, never in a bar

    def test_dropping_trailing_cells_makes_room_for_rows_in_the_budget(self) -> None:
        rows = [[f"R{index}", "", "", "", "", "", "", ""] for index in range(40)]
        wide = compact.Output().table("lines", ["ref", "a", "b", "c", "d", "e", "f", "g"], rows).render(budget=140)
        self.assertGreaterEqual(parse(wide).tables["lines"].shown, 14)  # 8 bytes a row, not 15

    def test_a_table_has_one_header_and_says_when_it_was_cut(self) -> None:
        out = compact.Output().table("rows", ["id", "name"], [[index, f"n{index}"] for index in range(100)])
        text = out.render(budget=300)
        parsed = parse(text)
        table = parsed.tables["rows"]
        self.assertEqual(table.header, ["id", "name"])
        self.assertTrue(0 < table.shown < 100)
        self.assertEqual((table.shown, table.total), (len(table.rows), 100))
        self.assertLessEqual(len(text.encode()), 300 + 40)
        self.assertEqual(out.cut["rows"], (table.shown, 100))

    def test_a_table_the_route_paged_is_not_a_cut(self) -> None:
        out = compact.Output().table("rows", ["id"], [[1], [2]], total=9)
        out.more = lambda shaped_out: "next" if not shaped_out.cut else "smaller"
        self.assertEqual(out.render(), "rows 2/9\nid\n1\n2\nmore: next")

    def test_a_cut_table_says_how_to_get_more_and_only_once(self) -> None:
        out = compact.Output().table("a", ["x"], [[index] for index in range(500)]).table("b", ["y"], [[index] for index in range(500)])
        out.more = "narrow it"
        text = out.render(budget=400)
        self.assertEqual(text.count("more: narrow it"), 1)
        self.assertEqual(compact.Output().table("a", ["x"], [[1]]).render(), "a 1\nx\n1")

    def test_small_tables_are_whole_and_big_ones_share_the_rest(self) -> None:
        out = compact.Output().table("small", ["x"], [[1], [2]]).table("big", ["y"], [["z" * 20] for _ in range(500)])
        parsed = parse(out.render(budget=1_000))
        self.assertEqual(parsed.tables["small"].shown, 2)
        self.assertTrue(0 < parsed.tables["big"].shown < 500)

    def test_a_primary_table_is_filled_before_the_others(self) -> None:
        out = compact.Output().table("first", ["x"], [["a" * 30] for _ in range(20)], primary=True).table("second", ["y"], [["b" * 30] for _ in range(20)])
        parsed = parse(out.render(budget=900))
        self.assertEqual(parsed.tables["first"].shown, 20)
        self.assertLess(parsed.tables["second"].shown, 20)

    def test_a_table_never_shows_fewer_than_a_few_rows(self) -> None:
        out = compact.Output().table("rows", ["x"], [["w" * 400] for _ in range(10)])
        self.assertEqual(parse(out.render(budget=50)).tables["rows"].shown, compact.MIN_ROWS)

    def test_text_lines_are_a_section_without_a_header(self) -> None:
        text = compact.Output().text("log", ["one", "two"]).render()
        self.assertEqual(text, "log 2\none\ntwo")

    def test_the_more_line_of_a_paged_tool_never_skips_cut_rows(self) -> None:
        more = compact.page_more("get_x", "rows", {"cursor": "c1"}, "c2")
        out = compact.Output().table("rows", ["x"], [["w" * 100] for _ in range(50)])
        out.more = more
        self.assertIn("more: get_x(limit=", out.render(budget=500))
        self.assertIn("cursor=c1", out.more(out))
        last = compact.Output().table("rows", ["x"], [[1]])
        last.more = compact.page_more("get_x", "rows", {}, None)
        self.assertNotIn("more:", last.render())
        nxt = compact.Output().table("rows", ["x"], [[1]])
        nxt.more = compact.page_more("get_x", "rows", {}, "c9")
        self.assertTrue(nxt.render().endswith("more: get_x(cursor=c9)"))


class AutoTests(unittest.TestCase):
    def test_bookkeeping_and_empties_are_dropped_and_nested_objects_flatten(self) -> None:
        body = {"id": "x1", "name": "n", "created_at": "2026-12-21T10:00:00Z", "empty": "", "none": None, "flag": False, "info": {"a": 1, "b": {"c": "deep"}}}
        text = compact.auto(body, compact.Spec(drop=frozenset({"created_at"}))).render()
        self.assertEqual(text.splitlines(), ["id: x1", "name: n", "info.a: 1", "info.b.c: deep"])

    def test_a_list_of_objects_is_a_table_with_the_id_first_and_no_empty_columns(self) -> None:
        body = {"rows": [{"zz": "1", "id": "a", "gone": None}, {"zz": "2", "id": "b", "gone": ""}]}
        text = compact.auto(body).render()
        self.assertEqual(text, "rows 2\nid|zz\na|1\nb|2")

    def test_a_column_that_is_the_same_everywhere_is_printed_once(self) -> None:
        body = {"rows": [{"id": str(index), "kind": "pcb"} for index in range(6)]}
        parsed = parse(compact.auto(body).render())
        self.assertEqual(parsed.scalars["rows.kind"], "pcb")
        self.assertEqual(parsed.tables["rows"].header, ["id"])

    def test_nested_lists_of_objects_become_a_child_table_keyed_by_the_parent(self) -> None:
        body = {"threads": [{"id": "t1", "replies": [{"id": "r1", "text": "a"}, {"id": "r2", "text": "b"}]}, {"id": "t2", "replies": []}]}
        parsed = parse(compact.auto(body).render())
        self.assertEqual(parsed.tables["replies"].header, ["of", "id", "text"])
        self.assertEqual(parsed.tables["replies"].column("of"), ["t1", "t1"])

    def test_an_object_of_objects_is_a_table_keyed_by_name(self) -> None:
        body = {"parts": {"C1": {"kind": "cap"}, "C2": {"kind": "cap"}, "R1": {"kind": "res"}}}
        parsed = parse(compact.auto(body).render())
        self.assertEqual(parsed.tables["parts"].column("key"), ["C1", "C2", "R1"])

    def test_a_cell_with_a_pipe_is_quoted_in_a_row(self) -> None:
        text = compact.auto({"rows": [{"id": "a", "note": "x|y"}]}).render()
        self.assertEqual(parse(text).tables["rows"].dicts(), [{"id": "a", "note": "x|y"}])


class ToolHandleTests(unittest.TestCase):
    """What a follow-up call needs is still in the text."""

    def test_a_bom_page_keeps_its_cursor_and_says_how_many_lines_there_are(self) -> None:
        text = shaped(
            "get_bom",
            {"commit": COMMIT, "columns": ["Reference", "Qty", "Value"], "totalLines": 40, "nextCursor": "abc", "lines": [{"key": "k", "quantity": 2, "references": ["C1", "C2"], "fields": {"Value": "1uF", "Reference": "Mixed"}}]},
            project_id="p", revision="main",
        )
        parsed = parse(text)
        self.assertEqual(parsed.scalars["rev"], COMMIT)
        self.assertEqual((parsed.tables["bom"].shown, parsed.tables["bom"].total), (1, 40))
        self.assertEqual(parsed.tables["bom"].dicts(), [{"qty": "2", "refs": "C1,C2", "Value": "1uF"}])
        self.assertEqual(parsed.more, "get_bom(cursor=abc)")

    def test_bom_flags_are_columns_of_1_and_0_only_where_lines_differ(self) -> None:
        def line(ref: str, **fields: str) -> dict:
            return {"key": ref, "quantity": 1, "references": [ref], "fields": {"Value": "v", **fields}}

        body = {"commit": COMMIT, "columns": ["Value", "DNP", "In BOM"], "totalLines": 3}
        mixed = parse(shaped("get_bom", {**body, "lines": [line("R1", DNP="No", **{"In BOM": "Yes"}), line("R2", DNP="Yes", **{"In BOM": "Yes"}), line("TP1", DNP="No", **{"In BOM": "No"})]}, project_id="p"))
        self.assertEqual(mixed.tables["bom"].header, ["qty", "refs", "dnp", "bom", "Value"])
        self.assertEqual([row["dnp"] + row["bom"] for row in mixed.tables["bom"].dicts()], ["01", "11", "00"])
        usual = parse(shaped("get_bom", {**body, "lines": [line("R1", DNP="No", **{"In BOM": "Yes"}), line("R2", **{"In BOM": "Yes"})]}, project_id="p"))
        self.assertEqual(usual.tables["bom"].header, ["qty", "refs", "Value"])
        self.assertNotIn("dnp", usual.scalars)
        unusual = parse(shaped("get_bom", {**body, "lines": [line("R1", DNP="Yes"), line("R2", DNP="Yes")]}, project_id="p"))
        self.assertEqual(unusual.scalars["dnp"], "1")
        self.assertEqual(unusual.tables["bom"].header, ["qty", "refs", "Value"])

    def test_a_duplicated_reference_carries_its_id(self) -> None:
        text = shaped(
            "get_components",
            {
                "revision": {"commit": COMMIT},
                "missing": ["X9"],
                "components": [
                    {"reference": "R1", "componentUid": "uid-a", "value": "1k", "pins": [{"pin": "1", "net": "GND"}]},
                    {"reference": "R1", "componentUid": "uid-b", "value": "2k", "pins": [{"pin": "1", "net": "VCC"}]},
                    {"reference": "C1", "componentUid": "uid-c", "value": "1u", "pins": []},
                ],
            },
            project_id="p", references=["R1", "C1", "X9"],
        )
        parsed = parse(text)
        rows = parsed.tables["components"].dicts()
        self.assertEqual([(row["ref"], row.get("id", "")) for row in rows], [("R1", "uid-a"), ("R1", "uid-b"), ("C1", "")])
        self.assertEqual(parsed.tables["pins"].column("pin"), ["R1[uid-a].1", "R1[uid-b].1"])
        self.assertEqual(parsed.scalars["missing"], "X9")

    def test_a_net_lists_pins_as_ref_dot_pin_and_the_whole_net_is_counted(self) -> None:
        pins = [{"reference": f"C{index}", "pin": "2"} for index in range(60)]
        text = shaped("get_nets", {"revision": {"commit": COMMIT}, "nets": [{"name": "GND", "netClass": "Default", "pins": pins}]}, project_id="p", names=["GND"])
        row = parse(text).tables["nets"].dicts()[0]
        self.assertEqual(row["pinCount"], "60")
        self.assertTrue(row["pins"].startswith("C0.2,C1.2") and row["pins"].endswith(" +20"))

    def test_comments_keep_their_ids_anchors_and_the_cursor_and_drop_the_forge_plumbing(self) -> None:
        comment = {
            "id": "c-1", "author": "ana", "status": "OPEN", "content": "check | this\nplease", "elementRef": "R12",
            "elementId": "fp-uuid", "semanticItemId": "item-1", "timestamp": "2026-12-21T10:00:00.5Z",
            "forgeProvider": "github", "forgeSyncState": "synced", "permissions": {"canEdit": True},
            "tracker": {"syncState": "synced", "externalId": "9"}, "anchor": {"commit": COMMIT, "designKey": "k"},
            "replies": [{"id": "r-1", "author": "bo", "content": "done", "timestamp": "2026-12-21T11:00:00Z"}],
        }
        text = shaped("list_comments", {"comments": [comment], "nextCursor": "page2", "cursor": 0, "meta": {"version": "1"}}, project_id="p")
        parsed = parse(text)
        row = parsed.tables["comments"].dicts()[0]
        self.assertEqual((row["id"], row["ref"], row["element"], row["item"]), ("c-1", "R12", "fp-uuid", "item-1"))
        self.assertEqual(row["content"], "check | this\nplease")
        self.assertEqual(parsed.tables["replies"].dicts()[0]["of"], "c-1")
        self.assertEqual(parsed.more, "list_comments(cursor=page2)")
        for noise in ("forge", "tracker", "permissions", "designKey", "meta"):
            self.assertNotIn(noise, text)

    def test_a_written_comment_returns_its_id_and_state(self) -> None:
        text = shaped("add_comment", {"id": "c-9", "status": "OPEN", "elementRef": "R1", "revision": 3, "link": "https://x/y", "content": "hello"}, project_id="p")
        self.assertEqual(parse(text).scalars, {"comment": "c-9", "status": "OPEN", "ref": "R1", "version": "3", "link": "https://x/y"})

    def test_a_comparison_hands_back_its_job_and_pages_by_cursor(self) -> None:
        started = parse(shaped("compare_revisions", {"job_id": "job-1"}, project_id="p", base="a", head="b"))
        self.assertEqual(started.scalars["job_id"], "job-1")
        self.assertEqual(started.scalars["status"], "queued")
        groups = [{"id": f"g{index}", "kind": "changed", "impact": "electrical", "section": "Power", "title": f"T{index}", "references": ["R1"], "summary": "S" * 200} for index in range(400)]
        page = parse(shaped("get_changes", {"groups": groups}, project_id="p", job_id="job-1", domain="pcb"))
        table = page.tables["changes"]
        self.assertTrue(table.shown < 50)
        self.assertEqual(table.total, 400)
        self.assertIn(f"limit={table.shown}", page.more)  # a cursor would skip the cut rows

    def test_jobs_keep_their_id_status_and_error_and_drop_the_queue_plumbing(self) -> None:
        job = {"job_id": "j-1", "status": "failed", "kind": "bundle", "stage": "parse", "percent": 40.0, "error_code": "boom", "error_message": "it broke", "lease_owner": "w1", "fence": 3, "worker_pool": "p", "payload": {"x": 1}, "created_at": "2026-12-21T10:00:00Z"}
        scalars = parse(shaped("get_job", job, job_id="j-1")).scalars
        self.assertEqual(scalars["job_id"], "j-1")
        self.assertEqual((scalars["status"], scalars["error_code"], scalars["error_message"]), ("failed", "boom", "it broke"))
        for noise in ("lease_owner", "fence", "worker_pool", "payload", "created_at"):
            self.assertNotIn(noise, scalars)

    def test_a_catalog_component_keeps_the_handle_a_write_needs(self) -> None:
        component = {"id": "cmp-1", "name": "R", "current_revision_id": "rev-1", "mpn": "M1", "assets": [{"id": "a-1", "asset_type": "symbol", "name": "R", "sha256": "f" * 64, "required": True}], "created_by": "x", "previews": [{"asset_id": "a-1", "svg": "<svg/>"}], "is_active": True}
        parsed = parse(shaped("get_catalog_component", component, component_id="cmp-1"))
        self.assertEqual((parsed.scalars["id"], parsed.scalars["current_revision_id"]), ("cmp-1", "rev-1"))
        self.assertEqual(parsed.tables["assets"].dicts()[0]["id"], "a-1")
        for noise in ("sha256", "created_by", "previews", "is_active"):
            self.assertNotIn(noise, "\n".join(parsed.lines))

    def test_a_catalog_search_names_the_next_page(self) -> None:
        items = [{"id": f"c{index}", "name": f"part {index}", "mpn": f"M{index}", "manufacturer": "Acme", "assets": [{"id": "a"}]} for index in range(5)]
        parsed = parse(shaped("search_catalog", {"items": items, "page": 1, "pages": 3, "total": 11}, query="part"))
        self.assertEqual((parsed.scalars["page"], parsed.scalars["pages"], parsed.scalars["total"]), ("1", "3", "11"))
        self.assertEqual(parsed.more, "search_catalog(page=2)")

    def test_every_tool_that_returns_a_result_is_compact(self) -> None:
        self.assertEqual([tool.name for tool in registry.tools() if not tool.compact], [])


if __name__ == "__main__":
    unittest.main()
