"""The Mass field's unit on KiCad symbols is chosen per installation.

The catalog stores grams. With ``CATALOG_MASS_UNIT=mg`` Prism writes
``Mass (mg)`` (the value times 1000) onto placed symbols, drops a ``Mass (g)``
field an earlier placement wrote, compares placed symbols in milligrams and
reads an imported ``Mass (mg)`` back as grams. ``g`` keeps today's behaviour.
"""

from __future__ import annotations

import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.catalog import mass_unit  # noqa: E402
from app.services.catalog.placement_payloads import (  # noqa: E402
    rewrite_symbol_payload,
    symbol_metadata_field_order,
    symbol_metadata_fields,
)
from app.services.catalog.project_import_acceptance import CatalogProjectImportAcceptance  # noqa: E402
from app.services.catalog.project_placements import CatalogProjectPlacements  # noqa: E402


def _unit(value: str):
    return patch("app.core.config.settings.CATALOG_MASS_UNIT", value)


SYMBOL_WITH_GRAMS = (
    '(kicad_symbol_lib (version 20231120) (generator "prism")\n'
    '  (symbol "R_Test"\n'
    '    (property "Reference" "R" (at 0 0 0)\n'
    "      (effects (font (size 1.27 1.27)))\n"
    "    )\n"
    '    (property "Value" "10k" (at 0 0 0)\n'
    "      (effects (font (size 1.27 1.27)))\n"
    "    )\n"
    '    (property "Mass (g)" "0.5" (at 0 0 0)\n'
    "      (effects (font (size 1.27 1.27)) hide)\n"
    "    )\n"
    '    (symbol "R_Test_0_1"\n'
    "      (rectangle (start -1 -2) (end 1 2))\n"
    "    )\n"
    "  )\n"
    ")\n"
)

COMPONENT = {
    "value": "10k",
    "description": "Resistor",
    "datasheet_url": "https://example.com/r.pdf",
    "manufacturer": "Prism",
    "mpn": "PG-R-1",
    "mass_g": "0.0601",
    "extra_fields": {},
}


class ConversionTests(unittest.TestCase):
    def test_milligrams_are_the_stored_grams_times_1000(self) -> None:
        with _unit("mg"):
            for grams, shown in (("0.0601", "60.1"), ("1", "1000"), ("2.5", "2500"), ("1e-3", "1"), ("0", "0")):
                with self.subTest(grams=grams):
                    self.assertEqual(mass_unit.symbol_value(grams), shown)

    def test_text_that_is_not_a_number_is_kept_as_written(self) -> None:
        with _unit("mg"):
            for text in ("NA", "", "nan", "~5"):
                with self.subTest(text=text):
                    self.assertEqual(mass_unit.symbol_value(text), text)

    def test_grams_installations_write_the_stored_value(self) -> None:
        with _unit("g"):
            self.assertEqual(mass_unit.symbol_label(), "Mass (g)")
            self.assertEqual(mass_unit.symbol_value("0.0601"), "0.0601")

    def test_imported_milligrams_are_read_back_as_grams(self) -> None:
        self.assertEqual(mass_unit.grams_from_symbol({"Mass (mg)": "60.1"}), "0.0601")
        self.assertEqual(mass_unit.grams_from_symbol({"Mass (mg)": "NA"}), "NA")
        self.assertEqual(mass_unit.grams_from_symbol({"Mass (g)": "0.5", "Mass (mg)": "9"}), "0.5")
        self.assertEqual(mass_unit.grams_from_symbol({}), "")


class PlacedSymbolTests(unittest.TestCase):
    def test_a_milligrams_installation_writes_mass_mg(self) -> None:
        with _unit("mg"):
            fields = symbol_metadata_fields(COMPONENT)
            self.assertEqual(fields["Mass (mg)"], "60.1")
            self.assertNotIn("Mass (g)", fields)
            self.assertIn("Mass (mg)", symbol_metadata_field_order())

    def test_a_grams_installation_writes_mass_g(self) -> None:
        with _unit("g"):
            fields = symbol_metadata_fields(COMPONENT)
            self.assertEqual(fields["Mass (g)"], "0.0601")
            self.assertNotIn("Mass (mg)", fields)

    def test_a_custom_mass_mg_field_does_not_override_the_built_in(self) -> None:
        component = {**COMPONENT, "extra_fields": {"Mass (mg)": "999"}}
        with _unit("mg"):
            self.assertEqual(symbol_metadata_fields(component)["Mass (mg)"], "60.1")

    def test_rewriting_drops_the_grams_field_an_earlier_placement_wrote(self) -> None:
        with _unit("mg"):
            text = rewrite_symbol_payload(SYMBOL_WITH_GRAMS.encode(), "Lib:FP", COMPONENT).decode()
        self.assertIn('(property "Mass (mg)" "60.1"', text)
        self.assertNotIn('"Mass (g)"', text)
        self.assertEqual(text.count('(property "Mass (mg)"'), 1)

    def test_a_grams_installation_keeps_rewriting_mass_g(self) -> None:
        with _unit("g"):
            text = rewrite_symbol_payload(SYMBOL_WITH_GRAMS.encode(), "Lib:FP", COMPONENT).decode()
        self.assertIn('(property "Mass (g)" "0.0601"', text)
        self.assertNotIn('"Mass (mg)"', text)


class DriftAndImportTests(unittest.TestCase):
    revision = {
        "value": "10k",
        "description": "Resistor",
        "datasheet_url": "https://example.com/r.pdf",
        "manufacturer": "Prism",
        "mpn": "PG-R-1",
        "mass_g": "0.0601",
        "extra_fields": "{}",
    }

    def _symbol(self, **mass: str) -> SimpleNamespace:
        return SimpleNamespace(properties={
            "Value": "10k",
            "Description": "Resistor",
            "Datasheet": "https://example.com/r.pdf",
            "Manufacturer": "Prism",
            "Manufacturer Part Number": "PG-R-1",
            **mass,
        })

    def test_a_placed_symbol_matches_its_revision_in_milligrams(self) -> None:
        with _unit("mg"):
            self.assertTrue(CatalogProjectPlacements._fields_match(self._symbol(**{"Mass (mg)": "60.1"}), self.revision))
            self.assertFalse(CatalogProjectPlacements._fields_match(self._symbol(**{"Mass (mg)": "61"}), self.revision))
            self.assertFalse(CatalogProjectPlacements._fields_match(self._symbol(**{"Mass (g)": "0.0601"}), self.revision))

    def test_a_placed_symbol_matches_its_revision_in_grams(self) -> None:
        with _unit("g"):
            self.assertTrue(CatalogProjectPlacements._fields_match(self._symbol(**{"Mass (g)": "0.0601"}), self.revision))

    def test_an_imported_milligrams_field_becomes_grams(self) -> None:
        proposal = {"metadata": {"value": "10k", "fields": {"Mass (mg)": "60.1"}}}
        payload = CatalogProjectImportAcceptance.build_normalized_input(proposal)
        self.assertEqual(payload["mass_g"], "0.0601")


if __name__ == "__main__":
    unittest.main()
