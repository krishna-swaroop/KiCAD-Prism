import unittest

from app.services.catalog.remote_taxonomy import classify_component


class RemoteTaxonomyTests(unittest.TestCase):
    def test_capacitor_uses_the_dielectric_and_the_smd_package(self):
        result = classify_component(
            "Конденсаторы",
            {"capacitor_subcategory": "Керамические", "smd_package": "0603"},
            "C0603",
        )
        self.assertEqual(
            (result.family, result.kind, result.mounting, result.size),
            ("Конденсаторы", "Керамические", "SMD", "0603"),
        )

    def test_capacitor_without_smd_package_is_read_from_the_package_name(self):
        result = classify_component(
            "Конденсаторы",
            {"capacitor_subcategory": "Электролитические"},
            "CAP_D8x13",
        )
        self.assertEqual(
            (result.family, result.kind, result.mounting, result.size),
            ("Конденсаторы", "Электролитические", "THT", "D8x13"),
        )

    def test_resistor_mounting_comes_from_its_custom_field(self):
        result = classify_component(
            "Резисторы",
            {"resistor_subcategory": "SMD"},
            "R0603",
        )
        self.assertEqual(
            (result.family, result.kind, result.mounting, result.size),
            ("Резисторы", "General purpose", "SMD", "0603"),
        )

    def test_special_resistor_families_become_kinds(self):
        for category, kind in (
            ("Термисторы", "Термисторы"),
            ("Варисторы", "Варисторы"),
            ("Подстроечные резисторы", "Подстроечные резисторы"),
            ("Резистивные сборки", "Резистивные сборки"),
        ):
            with self.subTest(category=category):
                result = classify_component(category, {}, "R0603")
                self.assertEqual(result.family, "Резисторы")
                self.assertEqual(result.kind, kind)

    def test_other_categories_keep_their_name_without_a_kind(self):
        result = classify_component("Индуктивности", {}, "L0805")
        self.assertEqual(result.family, "Индуктивности")
        self.assertEqual(result.kind, "")
        self.assertEqual(result.mounting, "SMD")
        self.assertEqual(result.size, "0805")

    def test_a_library_can_supply_its_own_profile_without_code_changes(self):
        profile = {
            "version": 1,
            "family": [{"field": "category"}],
            "kind": {"default": [{"field": "extra_fields.dielectric"}]},
            "mounting": {
                "default": [
                    {"field": "extra_fields.mounting"},
                    {"package_rules": [{"pattern": "^C", "value": "SMD"}]},
                ]
            },
            "size": {
                "default": [
                    {"field": "extra_fields.size"},
                    {"package_rules": [{"pattern": "(\\d{4})", "value": "$1"}]},
                ]
            },
        }
        result = classify_component(
            "Capacitors",
            {"dielectric": "X7R", "mounting": "SMD"},
            "C0603",
            profile=profile,
        )
        self.assertEqual(
            (result.family, result.kind, result.mounting, result.size),
            ("Capacitors", "X7R", "SMD", "0603"),
        )


if __name__ == "__main__":
    unittest.main()
