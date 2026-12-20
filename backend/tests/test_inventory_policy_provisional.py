"""A provisional stock row (written at link time, before the first read) is neither a failure nor a confirmed read."""

from __future__ import annotations

import unittest

from app.services.catalog import inventory_policy

STAMP = "2026-06-01T12:00:00+00:00"


def _row(location: str, fetch_status: str, quantity: float = 10.0) -> dict[str, object]:
    return {
        "source": "inventree",
        "location_key": location,
        "quantity": quantity,
        "uom": "pcs",
        "inventory_status": "available",
        "fetch_status": fetch_status,
        "fetched_at": STAMP,
    }


class ProvisionalFetchStatusTests(unittest.TestCase):
    def aggregate(self, *statuses: str) -> inventory_policy.InventorySourceAggregate:
        rows = [_row(f"loc-{i}", status) for i, status in enumerate(statuses)]
        (aggregate,) = inventory_policy.aggregate_inventory_locations(rows)
        return aggregate

    def test_a_provisional_row_alone_is_provisional_not_an_error(self) -> None:
        aggregate = self.aggregate("provisional")
        self.assertEqual(aggregate.fetch_status, inventory_policy.FETCH_STATUS_PROVISIONAL)
        self.assertFalse(aggregate.mixed_fetch)

    def test_provisional_beside_a_confirmed_read_is_ok_and_not_mixed(self) -> None:
        aggregate = self.aggregate("ok", "provisional")
        self.assertEqual(aggregate.fetch_status, inventory_policy.FETCH_STATUS_OK)
        self.assertFalse(aggregate.mixed_fetch)

    def test_provisional_beside_an_error_is_still_an_error_without_mixing_in_ok(self) -> None:
        aggregate = self.aggregate("error", "provisional")
        self.assertEqual(aggregate.fetch_status, inventory_policy.FETCH_STATUS_ERROR)
        self.assertFalse(aggregate.mixed_fetch)

    def test_errors_still_flag_mixed_fetch_with_ok_rows(self) -> None:
        aggregate = self.aggregate("ok", "error", "provisional")
        self.assertEqual(aggregate.fetch_status, inventory_policy.FETCH_STATUS_ERROR)
        self.assertTrue(aggregate.mixed_fetch)

    def test_unknown_statuses_remain_errors(self) -> None:
        self.assertEqual(self.aggregate("timeout").fetch_status, inventory_policy.FETCH_STATUS_ERROR)


if __name__ == "__main__":
    unittest.main()
