import unittest

from app.services.catalog.remote_config import (
    DEFAULT_DOC,
    DEFAULT_LAYOUT,
    validate_layout,
    validate_layout_doc,
    validate_profile,
)


class RemoteConfigTests(unittest.TestCase):
    def test_the_default_layout_is_valid(self):
        result = validate_layout(DEFAULT_LAYOUT)
        self.assertEqual(result["levels"]["kind"]["mode"], "browse")
        self.assertEqual(result["levels"]["size"]["mode"], "filter")

    def test_a_level_cannot_use_an_unsupported_mode(self):
        layout = {
            "levels": {
                **DEFAULT_LAYOUT["levels"],
                "mounting": {"mode": "browse", "label": "Mounting"},
            }
        }
        with self.assertRaises(ValueError):
            validate_layout(layout)

    def test_a_missing_level_is_rejected(self):
        with self.assertRaises(ValueError):
            validate_layout({"levels": {"kind": {"mode": "browse"}}})

    def test_the_default_document_has_one_active_preset(self):
        result = validate_layout_doc(DEFAULT_DOC)
        self.assertEqual(result["active"], "Default")
        self.assertEqual(len(result["presets"]), 1)

    def test_a_preset_can_be_added_and_activated(self):
        doc = {
            "active": "Passives",
            "presets": [
                {"name": "Default", "layout": DEFAULT_LAYOUT},
                {"name": "Passives", "layout": DEFAULT_LAYOUT},
            ],
        }
        result = validate_layout_doc(doc)
        self.assertEqual(result["active"], "Passives")
        self.assertEqual([preset["name"] for preset in result["presets"]], ["Default", "Passives"])

    def test_an_unknown_active_preset_is_rejected(self):
        doc = {"active": "Missing", "presets": [{"name": "Default", "layout": DEFAULT_LAYOUT}]}
        with self.assertRaises(ValueError):
            validate_layout_doc(doc)

    def test_the_profile_needs_a_family_extractor(self):
        self.assertEqual(validate_profile({"family": []}), {"family": []})
        with self.assertRaises(ValueError):
            validate_profile({})


if __name__ == "__main__":
    unittest.main()
