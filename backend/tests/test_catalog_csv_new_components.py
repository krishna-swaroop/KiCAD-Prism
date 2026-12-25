"""A metadata CSV row without a component id creates a component, or edits the one it names."""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor, TimeoutError as FutureTimeout
import csv
import io
from pathlib import Path
import uuid

import pytest

from app.services.catalog.locking import PostgresCatalogLocks
from app.services.catalog.metadata_csv import CatalogMetadataCsv
from app.services.catalog_job_service import CatalogJobService
from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService
from support.postgres import CATALOG_URL, requires_scratch_postgres

ACTOR = "designer@example.com"
SYMBOL = '(kicad_symbol_lib (version 20231120) (generator "tests")\n  (symbol "{name}" (in_bom yes) (on_board yes))\n)\n'
FOOTPRINT = '(footprint "{name}" (version 20240108) (generator "tests") (layer "F.Cu"))\n'


def _csv(*rows: dict[str, str]) -> str:
    out = io.StringIO()
    writer = csv.DictWriter(out, fieldnames=list(dict.fromkeys(key for row in rows for key in row)), restval="")
    writer.writeheader()
    writer.writerows(rows)
    return out.getvalue()


def _row(mpn: str, **extra: str) -> dict[str, str]:
    return {
        "Value": "10k", "Manufacturer": "CSV Maker", "Manufacturer Part Number": mpn,
        "Description": "Resistor", "Datasheet": "https://example.com/r.pdf", **extra,
    }


FIELDS = [
    {"key": "mpn", "label": "Manufacturer Part Number", "type": "text"},
    {"key": "datasheet_url", "label": "Datasheet", "type": "url"},
    {"key": "package_name", "label": "Package / Footprint", "type": "text"},
    {"key": "aec_grade", "label": "AEC Grade", "type": "text"},
]


@pytest.mark.parametrize(
    ("header", "key"),
    [
        ("mpn", "mpn"), ("MPN", "mpn"), ("manufacturer_part_number", "mpn"), ("Part Number", "mpn"),
        ("Datasheet", "datasheet_url"), ("Datasheet URL", "datasheet_url"), ("Package", "package_name"),
        ("AEC grade", "aec_grade"), ("custom:aec_grade", "aec_grade"),
    ],
)
def test_a_column_is_known_by_key_label_or_common_name(header: str, key: str) -> None:
    parsed = CatalogMetadataCsv.parse_preview(f"{header}\nX\n", FIELDS)
    assert parsed.parsed_rows[0].patch == {key: "X"}
    assert parsed.proposed_fields == []


def test_two_columns_for_one_field_are_refused() -> None:
    with pytest.raises(ValueError, match="MPN and Part Number are the same field"):
        CatalogMetadataCsv.parse_preview("MPN,Part Number\nA,B\n", FIELDS)


def test_the_same_header_twice_is_refused() -> None:
    with pytest.raises(ValueError, match="same field"):
        CatalogMetadataCsv.parse_preview("mpn,mpn\nA,B\n", FIELDS)


@pytest.mark.parametrize("header", ["3D model", "3dmodel", "3d_model"])
def test_columns_that_name_library_files_are_not_metadata(header: str) -> None:
    row = CatalogMetadataCsv.parse_preview(f"MPN,Symbol,{header}\nA,Lib:R,Lib:r.step\n", FIELDS).parsed_rows[0]
    assert row.assets == {"symbol": "Lib:R", "3dmodel": "Lib:r.step"}


@pytest.mark.parametrize("archived", [True, False])
def test_a_custom_field_does_not_take_a_standard_column(archived: bool) -> None:
    own = [*FIELDS, *({"key": key, "label": key.title(), "type": "text", "archived": archived} for key in ("datasheet", "footprint"))]
    parsed = CatalogMetadataCsv.parse_preview("Datasheet,Footprint,custom:datasheet,custom:package\nu,Lib:R,x,y\n", own)
    assert parsed.parsed_rows[0].patch == {"datasheet_url": "u", "datasheet": "x", "package": "y"}
    assert parsed.parsed_rows[0].assets == {"footprint": "Lib:R"}
    assert [field["key"] for field in parsed.proposed_fields] == ["package"]


def test_a_header_without_latin_letters_only_matches_its_own_field() -> None:
    own = [*FIELDS, {"key": "f_1", "label": "\u6e29\u5ea6", "type": "text"}, {"key": "pct", "label": "%", "type": "text"}]
    parsed = CatalogMetadataCsv.parse_preview("MPN,\u6e29\u5ea6,\u5907\u6ce8,,\nA,85,note,,\n", own)
    assert parsed.parsed_rows[0].patch == {"mpn": "A", "f_1": "85"}


def test_a_column_that_would_become_an_existing_key_is_not_proposed() -> None:
    own = [*FIELDS, {"key": "aec_q", "label": "AEC Q", "type": "text", "archived": True}]
    parsed = CatalogMetadataCsv.parse_preview("AEC Q\nyes\n", own)
    assert (parsed.parsed_rows[0].patch, parsed.proposed_fields) == ({"aec_q": "yes"}, [])
    with pytest.raises(ValueError, match="custom:SAP Code is a standard field: name it sap_code"):
        CatalogMetadataCsv.parse_preview("custom:SAP Code\nX\n", FIELDS)


def test_a_label_two_fields_share_is_refused() -> None:
    own = [*FIELDS, *({"key": key, "label": "Grade", "type": "text"} for key in ("g1", "g2"))]
    with pytest.raises(ValueError, match="Grade matches more than one field"):
        CatalogMetadataCsv.parse_preview("Grade\nA\n", own)


def test_blank_lines_are_skipped_and_half_an_id_is_refused() -> None:
    parsed = CatalogMetadataCsv.parse_preview("component_id,expected_revision_id,MPN\n,,\n,,A\n", FIELDS)
    assert [row.number for row in parsed.parsed_rows] == [3]
    with pytest.raises(ValueError, match="Row 2: fill both"):
        CatalogMetadataCsv.parse_preview("component_id,expected_revision_id,MPN\nc1,,A\n", FIELDS)


def test_a_finished_job_is_completed_when_its_batch_has_blocked_rows() -> None:
    row = {"job_id": "j", "kind": "catalog_metadata_batch", "status": "completed",
           "result_metadata": {"status": "partial", "applied": 1}}
    job = CatalogJobService._decode(row)
    assert (job["status"], job["result"]["status"], job["applied"]) == ("completed", "partial", 1)


@requires_scratch_postgres("CSV component creation")
class TestCsvCreatesComponents:
    @pytest.fixture(autouse=True)
    def _service(self, tmp_path: Path):
        self.token = uuid.uuid4().hex[:8]
        self.service = ComponentCatalogPostgresService(store_root=tmp_path / "components", database_url=CATALOG_URL)
        self.service.initialize()
        yield
        # Other tests read the whole catalog in this database.
        for component in self.service.list_components(query=self.token, page_size=50)["items"]:
            self.service.deactivate_component(component["id"], actor=ACTOR, reason="test clean-up")
        self.service.close()

    def _stage(self, *rows: dict[str, str]) -> dict:
        return self.service.preview_metadata_csv(_csv(*rows), actor=ACTOR, change_summary="Import parts")

    def _apply(self, batch: dict) -> dict:
        self.service.apply_metadata_batch(batch["id"], actor=ACTOR)
        return self.service.get_metadata_batch(batch["id"])

    def _created(self, batch: dict) -> dict:
        (item,) = batch["items"]
        return self.service.get_component(item["component_id"])

    def _store(self, kind: str, library: str, name: str) -> None:
        files, runtime = self.service.asset_files, self.service.runtime
        path = files.symbol_destination(runtime, library, name) if kind == "symbol" else files.footprint_destination(
            runtime, library, name
        )
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text((SYMBOL if kind == "symbol" else FOOTPRINT).format(name=name), encoding="utf-8")

    def test_a_new_row_creates_an_open_component_once(self) -> None:
        mpn = f"NEW-{self.token}"
        batch = self._stage(_row(mpn, Category="Resistors"))
        (item,) = batch["items"]
        assert (item["action"], item["component_id"], item["validation_status"], item["mpn"]) == ("create", "", "valid", mpn)
        assert self.service.list_components(query=mpn)["total"] == 0

        applied = self._apply(batch)
        assert (applied["status"], applied["items"][0]["action"]) == ("completed", "create")
        component = self._created(applied)
        assert (component["mpn"], component["name"], component["category"]) == (mpn, mpn, "Resistors")
        assert (component["workflow_stage"], component["created_by"], component["change_summary"]) == ("open", ACTOR, "Import parts")

        self._apply(batch)
        assert self.service.list_components(query=mpn)["total"] == 1
        again = self._stage(_row(mpn, Category="Resistors"))
        assert (again["total_items"], again["skipped_unchanged_rows"]) == (0, 1)

    def test_a_row_naming_an_existing_part_edits_only_its_filled_cells(self) -> None:
        mpn = f"OLD-{self.token}"
        before = self._created(self._apply(self._stage(_row(mpn, Category="Resistors", Vendor="Shop"))))
        batch = self._stage({"Manufacturer": "csv maker", "MPN": mpn.lower(), "Category": "", "Vendor": "Other"})
        (item,) = batch["items"]
        assert (item["action"], item["component_id"]) == ("update", before["id"])
        assert item["patch"] == {"vendor": "Other"}
        after = self._created(self._apply(batch))
        assert (after["vendor"], after["category"], after["revision"]) == ("Other", "Resistors", before["revision"] + 1)

    def test_bad_rows_say_which_row_and_why_and_do_not_block_the_others(self) -> None:
        good = f"GOOD-{self.token}"
        batch = self._stage(
            _row(good),
            {**_row(f"BAD-{self.token}"), "Datasheet": "TBD", "Description": ""},
            {**_row(good), "Value": "22k"},
            {**_row(f"CAD-{self.token}"), "Symbol": "Nowhere:Missing"},
        )
        errors = {item["error_message"] for item in batch["items"]}
        assert errors == {
            "", "Row 3: Description: Required; Datasheet: Enter a valid HTTP(S) URL",
            "Row 4: Same part as row 2", "Row 5: Symbol: Nowhere:Missing is not in the library",
        }
        assert self._apply(batch)["applied_items"] == 1

    def test_new_components_link_stored_library_files(self) -> None:
        library, mpn = f"Lib{self.token}", f"CAD-{self.token}"
        self._store("symbol", library, "R")
        self._store("footprint", library, "R_0603")
        row = _row(mpn, Symbol=f"{library}:R", Footprint=f"{library}:R_0603")
        batch = self._stage(row)
        assert batch["valid_items"] == 1, batch["items"]
        component = self._created(self._apply(batch))
        assert component["revision"] == 1
        assert component["missing_assets"] == []
        (representation,) = component["representations"]
        assert (representation["symbol"]["target_name"], representation["footprint"]["target_name"]) == ("R", "R_0603")
        assert representation["label"] == "R"
        # The same file again changes nothing; another footprint is refused, not ignored.
        assert self._stage(row)["skipped_unchanged_rows"] == 1
        (item,) = self._stage({**row, "Footprint": f"{library}:R_0805"})["items"]
        assert item["validation_status"] == "invalid"
        assert f"Footprint: link {library}:R_0805 on the component" in item["error_message"]

    @pytest.mark.parametrize("name", ["Lib/:R", "../Lib:R", "Lib:/R", "Lib:../R", "Lib", "Lib:" + "R" * 300, "Lib" + "L" * 300 + ":R", "Lib:" + "\u6e29" * 100])
    def test_only_the_exact_name_of_a_stored_file_is_accepted(self, name: str) -> None:
        self._store("symbol", f"Lib{self.token}", "R")
        (item,) = self._stage(_row(f"NAME-{self.token}", Symbol=name.replace("Lib", f"Lib{self.token}", 1)))["items"]
        assert item["error_message"].endswith("is not in the library")

    def test_a_retired_part_is_restored_with_the_values_the_row_leaves_blank(self) -> None:
        mpn = f"RET-{self.token}"
        retired = self._created(self._apply(self._stage(_row(mpn, Category="Resistors", Vendor="Shop"))))
        assert self.service.deactivate_component(retired["id"], actor=ACTOR, reason="test")
        batch = self._stage(_row(mpn, Category="", Vendor="Other"))
        (item,) = batch["items"]
        assert (item["action"], item["component_id"]) == ("restore", retired["id"])
        assert [(change["before"], change["after"]) for change in item["diff"]] == [("Shop", "Other")]
        applied = self._apply(batch)
        restored = self._created(applied)
        assert (applied["items"][0]["action"], restored["id"], restored["is_active"]) == ("restore", retired["id"], True)
        assert (restored["category"], restored["vendor"], restored["workflow_stage"]) == ("Resistors", "Other", "open")

    def test_a_restore_waits_for_someone_creating_the_same_part(self) -> None:
        """**New** locks the identity, then the component; a restore in the other order would deadlock with it."""
        mpn = f"LOCK-{self.token}"
        retired = self._created(self._apply(self._stage(_row(mpn))))
        assert self.service.deactivate_component(retired["id"], actor=ACTOR, reason="test")
        batch = self._stage(_row(mpn))
        locks = PostgresCatalogLocks()
        with self.service.connection() as conn, ThreadPoolExecutor(1) as pool:
            locks.lock_component_identity(conn, "csv maker", mpn)
            applying = pool.submit(self._apply, batch)
            with pytest.raises(FutureTimeout):
                applying.result(timeout=1)
            locks.lock_component_for_mutation(conn, retired["id"])
            conn.rollback()
            assert applying.result(timeout=20)["applied_items"] == 1

    def test_an_exported_row_and_a_new_row_for_one_retired_part_do_not_stop_the_batch(self) -> None:
        mpn, good = f"TWO-{self.token}", f"TWOB-{self.token}"
        retired = self._created(self._apply(self._stage(_row(mpn))))
        assert self.service.deactivate_component(retired["id"], actor=ACTOR, reason="test")
        batch = self._stage(
            {**_row(mpn), "component_id": retired["id"], "expected_revision_id": retired["revision_id"]}, _row(mpn), _row(good)
        )
        assert {item["error_message"] for item in batch["items"]} == {
            "", "Row 2: Component is inactive", "Row 3: Same part as row 2",
        }
        assert self._apply(batch)["applied_items"] == 1

    def test_a_part_added_after_the_preview_is_a_conflict(self) -> None:
        raced = f"RACE-{self.token}"
        first, second = self._stage(_row(raced)), self._stage(_row(raced))
        self._apply(first)
        (item,) = self._apply(second)["items"]
        assert (item["validation_status"], item["component_id"]) == ("conflict", "")

    def test_a_new_column_needs_approval_and_is_filled_on_the_new_component(self) -> None:
        key = f"grade_{self.token}"
        batch = self._stage(_row(f"FLD-{self.token}", **{key: "A1"}))
        assert (batch["status"], [field["key"] for field in batch["unknown_fields"]]) == ("needs_fields", [key])
        try:
            self.service.approve_metadata_batch_fields(batch["id"], actor=ACTOR)
            assert self._created(self._apply(batch))["extra_fields"][key] == "A1"
        finally:
            for field in self.service.list_metadata_fields():
                if field["key"] == key:
                    self.service.set_metadata_field_archived(field["id"], True, actor=ACTOR)

    def test_an_unedited_export_changes_nothing(self) -> None:
        self._apply(self._stage(_row(f"EXP-{self.token}", Vendor="0207", Mass="1.5")))
        provisional = self.service.create_manual_component(
            value="p", description="No part number yet", datasheet="https://example.com/p.pdf", manufacturer="CSV Maker",
            manufacturer_part_number="", identity_kind="provisional_ipn", identity_source="test",
            source_internal_part_number=f"IPN-{self.token}", name=f"IPN-{self.token}", actor=ACTOR,
        )
        batch = self.service.preview_metadata_csv(self.service.export_metadata_csv(), actor=ACTOR, change_summary="")
        assert provisional["id"] and batch["source_rows"] >= 2
        assert (batch["total_items"], batch["skipped_unchanged_rows"]) == (0, batch["source_rows"])

    def test_an_unknown_component_id_is_a_blocked_row_not_a_failure(self) -> None:
        batch = self._stage({"component_id": "no-such", "expected_revision_id": "r1", "value": "1k"})
        (item,) = batch["items"]
        assert (item["action"], item["validation_status"]) == ("update", "invalid")
        assert "no-such was not found" in item["error_message"]
