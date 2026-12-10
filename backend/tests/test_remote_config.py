import unittest

from app.services.catalog.remote_config import (
    DEFAULT_LAYOUT,
    validate_layout,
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

    def test_the_profile_needs_a_family_extractor(self):
        self.assertEqual(validate_profile({"family": []}), {"family": []})
        with self.assertRaises(ValueError):
            validate_profile({})


if __name__ == "__main__":
    unittest.main()
