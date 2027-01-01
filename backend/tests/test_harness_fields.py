"""What a system build reads of a catalog part's harness fields."""

from __future__ import annotations

import json
from pathlib import Path

from app.systems import engine
from app.services.catalog.harness_fields import HARNESS_FIELDS, ROLES, harness_facts


def test_values_are_read_by_their_kind_and_bad_ones_left_out() -> None:
    facts = harness_facts({
        "harness_role": "terminal", "harness_strip_mm": " 6.5 ", "harness_area_max_mm2": "1.5", "harness_voltage_v": "300",
        "harness_temperature_min_c": "-65", "harness_temperature_max_c": "0", "harness_markings": "UL 1007, CE",
        "harness_insertion_mm": "-2", "harness_wall_mm": "thin", "harness_entry_mm": "nan", "harness_cavities": "2.5",
    })
    assert facts == {
        "role": "terminal", "stripMm": 6.5, "areaMaxMm2": 1.5, "voltageV": 300.0, "temperatureMinC": -65.0,
        "temperatureMaxC": 0.0, "markings": "UL 1007, CE",
    }


def test_a_part_without_a_known_role_is_no_harness_part() -> None:
    assert harness_facts({"harness_strip_mm": "6"}) is None
    assert harness_facts({"harness_role": "gasket"}) is None


def test_keys_and_facts_are_used_once() -> None:
    assert len({f.key for f in HARNESS_FIELDS}) == len({f.fact for f in HARNESS_FIELDS}) == len(HARNESS_FIELDS)
    assert len(set(ROLES)) == len(ROLES)


def test_every_fact_the_engine_reads_is_passed_to_it() -> None:
    schema = json.loads((Path(__file__).parents[2] / "native/contracts/generated/schema/SystemEngineRequestA0.json").read_text(encoding="utf-8"))
    read = set(schema["$defs"]["SystemHarnessFacts"]["properties"])
    part = engine._part({"mpn": "X", "harness": {name: 1 for name in read | {f.fact for f in HARNESS_FIELDS}}})
    assert set(part["harness"]) == read
    assert read <= {f.fact for f in HARNESS_FIELDS}
