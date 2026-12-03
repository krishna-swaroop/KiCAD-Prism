"""A connector part's mating datum and mount (System Builder V4, scope D15, D30)."""

from __future__ import annotations

import math
import os
import tempfile
import unittest
from pathlib import Path

from app.services.catalog import connector_datum as cd

POSTGRES_URL = os.environ.get("TEST_POSTGRES_URL", "").strip()


class MountTests(unittest.TestCase):
    def test_a_mount_is_board_panel_or_cable_and_anything_else_is_unset(self) -> None:
        self.assertEqual(cd.part_mount({cd.MOUNT: " Cable "}), "cable")
        self.assertEqual(cd.part_mount({cd.MOUNT: "panel"}), "panel")
        for value in (None, "", "flex"):
            with self.subTest(value=value):
                self.assertIsNone(cd.part_mount({cd.MOUNT: value}))
        self.assertEqual(cd.RIGID_MOUNTS, {"board", "panel"})


class GrammarTests(unittest.TestCase):
    def test_an_origin_takes_three_numbers_with_spaces_or_commas(self) -> None:
        self.assertEqual(cd.parse_origin("12.5 -3 4.2"), (12.5, -3.0, 4.2))
        self.assertEqual(cd.parse_origin(" 1, 2,3 "), (1.0, 2.0, 3.0))
        self.assertEqual(cd.parse_origin("1e-1 .5 -0"), (0.1, 0.5, -0.0))
        for bad in ("1 2", "1 2 3 4", "x y z", "", "1 2 inf"):
            with self.subTest(bad=bad), self.assertRaises(cd.DatumError):
                cd.parse_origin(bad)

    def test_a_direction_is_an_axis_token_or_a_normalised_vector(self) -> None:
        self.assertEqual(cd.parse_direction("+X"), (1.0, 0.0, 0.0))
        self.assertEqual(cd.parse_direction("-z"), (0.0, 0.0, -1.0))
        self.assertEqual(cd.parse_direction("Y"), (0.0, 1.0, 0.0))
        x, y, z = cd.parse_direction("(1, 1, 0)")
        self.assertAlmostEqual(x, math.sqrt(0.5))
        self.assertAlmostEqual(y, math.sqrt(0.5))
        self.assertEqual(z, 0.0)
        for bad in ("+W", "(0,0,0)", "1 0 0", "(1,0)", ""):
            with self.subTest(bad=bad), self.assertRaises(cd.DatumError):
                cd.parse_direction(bad)

    def test_normal_and_key_must_be_perpendicular(self) -> None:
        found = cd.datum("0 0 4.2", "+Z", "+X")
        self.assertEqual(found, cd.Datum((0.0, 0.0, 4.2), (0.0, 0.0, 1.0), (1.0, 0.0, 0.0)))
        with self.assertRaisesRegex(cd.DatumError, "perpendicular"):
            cd.datum("0 0 0", "+Z", "(1, 0, 1)")

    def test_errors_name_the_field(self) -> None:
        with self.assertRaisesRegex(cd.DatumError, "^Normal: "):
            cd.datum("0 0 0", "up", "+X")

    def test_a_part_datum_needs_all_three_fields_or_none(self) -> None:
        self.assertIsNone(cd.part_datum({}))
        self.assertIsNone(cd.part_datum({cd.ORIGIN: " ", "mpn": "X"}))
        with self.assertRaisesRegex(cd.DatumError, "missing Datum normal, Datum key"):
            cd.part_datum({cd.ORIGIN: "0 0 0"})
        found = cd.part_datum({cd.ORIGIN: "0 1 2", cd.NORMAL: "-Z", cd.KEY: "+Y"})
        self.assertEqual(found.normal, (0.0, 0.0, -1.0))


@unittest.skipUnless(POSTGRES_URL, "TEST_POSTGRES_URL is required for the seeded datum fields")
class SeededFieldTests(unittest.TestCase):
    def test_the_three_fields_are_seeded_as_optional_built_in_text_fields(self) -> None:
        from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService

        with tempfile.TemporaryDirectory() as directory:
            service = ComponentCatalogPostgresService(
                store_root=Path(directory) / "components", database_url=POSTGRES_URL
            )
            service.initialize()
            try:
                fields = {f["key"]: f for f in service.list_metadata_fields()}
            finally:
                service.close()
        for key, label, field_type, unit, enum_values in cd.SEEDED_FIELDS:
            with self.subTest(key=key):
                field = fields[key]
                self.assertEqual(
                    (field["label"], field["group"], field["type"], field["unit"], field["required"], field["built_in"]),
                    (label, cd.GROUP, field_type, unit, False, True),
                )
                self.assertEqual(tuple(field.get("enum_values") or ()), enum_values)


if __name__ == "__main__":
    unittest.main()
