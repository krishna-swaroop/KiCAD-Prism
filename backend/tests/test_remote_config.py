import unittest

from app.services.catalog.remote_config import (
    DEFAULT_DOC,
    DEFAULT_LAYOUT,
    validate_layout,
    validate_layout_doc,
    validate_profile,
    visible_layout_doc,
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

    def test_a_custom_filter_is_part_of_the_order(self):
        layout = {
            "levels": DEFAULT_LAYOUT["levels"],
            "filters": [
                {
                    "key": "voltage",
                    "label": "Voltage",
                    "source": "extra_fields.voltage",
                    "display": "buttons",
                }
            ],
            "order": ["voltage", "kind", "mounting", "size"],
        }
        result = validate_layout(layout)
        self.assertEqual(result["filters"][0]["key"], "voltage")
        self.assertEqual(result["order"][0], "voltage")

    def test_a_custom_filter_needs_a_known_source(self):
        layout = {
            "levels": DEFAULT_LAYOUT["levels"],
            "filters": [
                {"key": "bad", "label": "Bad", "source": "unknown", "display": "buttons"}
            ],
        }
        with self.assertRaises(ValueError):
            validate_layout(layout)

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

    def test_presets_are_visible_by_role(self):
        doc = {
            "version": 3,
            "active": "Default",
            "presets": [
                {"name": "Default", "layout": DEFAULT_LAYOUT, "roles": []},
                {
                    "name": "Designers",
                    "layout": DEFAULT_LAYOUT,
                    "roles": ["designer"],
                },
            ],
        }
        viewer = visible_layout_doc(doc, "viewer")
        self.assertEqual([preset["name"] for preset in viewer["presets"]], ["Default"])
        designer = visible_layout_doc(doc, "designer")
        self.assertEqual(
            [preset["name"] for preset in designer["presets"]],
            ["Default", "Designers"],
        )
        self.assertEqual(
            [preset["name"] for preset in visible_layout_doc(doc, "admin")["presets"]],
            ["Default", "Designers"],
        )

    def test_an_unknown_preset_role_is_rejected(self):
        doc = {
            "active": "Default",
            "presets": [
                {"name": "Default", "layout": DEFAULT_LAYOUT, "roles": ["unknown"]}
            ],
        }
        with self.assertRaises(ValueError):
            validate_layout_doc(doc)

    def test_the_profile_needs_a_family_extractor(self):
        self.assertEqual(validate_profile({"family": []}), {"family": []})
        with self.assertRaises(ValueError):
            validate_profile({})


if __name__ == "__main__":
    unittest.main()
