"""Unit tests for System Builder revision/release diff and trace route options."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from app.api import systems as systems_api  # noqa: E402
from app.core.security import AuthenticatedUser  # noqa: E402
from app.systems.diff import diff_views  # noqa: E402


def _view(
    *,
    commit: str = "aaa111",
    wires: list[dict] | None = None,
    nets: list[dict] | None = None,
    findings: list[dict] | None = None,
    connections: list[dict] | None = None,
) -> dict:
    return {
        "occurrences": [
            {"id": "obc", "name": "OBC", "kind": "board", "source": {"projectId": "p1", "commit": commit}},
            {"id": "rad", "name": "Radio", "kind": "board", "source": {"projectId": "p2", "commit": "bbb222"}},
        ],
        "connections": connections or [],
        "harnesses": [
            {
                "id": "h1",
                "name": "COMMS",
                "wires": wires
                if wires is not None
                else [
                    {
                        "id": "w1",
                        "a": {"end": "e1", "cavity": "1"},
                        "b": {"end": "e2", "cavity": "1"},
                        "signal": "UART_TX",
                        "awg": 24,
                        "colour": {"base": "blue", "stripe": "white"},
                        "lengthMm": 120.0,
                    }
                ],
                "bom": [
                    {"assembly": "h1", "kind": "housing", "mpn": "JST-2P", "quantity": 2, "unit": "pcs"},
                ],
            }
        ],
        "nets": nets
        if nets is not None
        else [
            {"id": "n1", "label": "UART_TX", "nets": [{"occ": "obc", "net": "UART_TX"}], "pins": ["obc/J1/1", "rad/J2/1"]},
        ],
        "findings": findings or [],
    }


class SystemsDiffTests(unittest.TestCase):
    def test_identical_views_have_none_impact_and_zero_re_ring_out(self) -> None:
        v = _view()
        res = diff_views("sys_1", "release/1", v, "working@r2", v)
        self.assertEqual(res["summary"]["firmwareImpact"], "none")
        self.assertEqual(res["summary"]["reRingOutCount"], 0)
        self.assertEqual(res["summary"]["reworkHarnesses"], [])

    def test_added_wire_and_net_is_additive_and_counts_re_ring_out(self) -> None:
        before = _view()
        after = _view(
            wires=[
                before["harnesses"][0]["wires"][0],
                {
                    "id": "w2",
                    "a": {"end": "e1", "cavity": "2"},
                    "b": {"end": "e2", "cavity": "2"},
                    "signal": "UART_RX",
                    "awg": 24,
                    "colour": {"base": "green"},
                    "lengthMm": 120.0,
                },
            ],
            nets=[
                *before["nets"],
                {"id": "n2", "label": "UART_RX", "nets": [{"occ": "obc", "net": "UART_RX"}], "pins": ["obc/J1/2", "rad/J2/2"]},
            ],
            findings=[{"key": "erc.tx-rx-loopback:h1/w2", "code": "erc.tx-rx-loopback", "severity": "warning", "message": "Loopback"}],
        )
        res = diff_views("sys_1", "release/1", before, "working@r3", after)
        self.assertEqual(res["summary"]["firmwareImpact"], "additive")
        self.assertEqual(res["summary"]["reRingOutCount"], 1)
        self.assertEqual(res["summary"]["reworkHarnesses"], ["h1"])
        self.assertEqual(res["summary"]["findingsOpened"], 1)
        self.assertEqual(len(res["harnesses"]["changed"][0]["wiresAdded"]), 1)

    def test_moved_wire_or_changed_commit_is_breaking(self) -> None:
        before = _view()
        after = _view(
            commit="ccc333",
            wires=[
                {
                    "id": "w1",
                    "a": {"end": "e1", "cavity": "1"},
                    "b": {"end": "e2", "cavity": "3"},
                    "signal": "UART_TX",
                    "awg": 24,
                    "colour": {"base": "blue", "stripe": "white"},
                    "lengthMm": 140.0,
                }
            ],
        )
        res = diff_views("sys_1", "release/1", before, "working@r4", after)
        self.assertEqual(res["summary"]["firmwareImpact"], "breaking")
        self.assertEqual(res["summary"]["reRingOutCount"], 1)
        self.assertEqual(len(res["occurrences"]["changed"]), 1)
        self.assertEqual(len(res["harnesses"]["changed"][0]["wiresChanged"]), 1)

    def test_api_diff_and_batch_trace_endpoints(self) -> None:
        user = AuthenticatedUser(email="ee@example.com", name="EE", role="viewer", auth_type="session")
        fake_store = mock.Mock()
        fake_store.releases.return_value = [{"number": 1}]
        fake_store.release_record.return_value = {"number": 1, "revision": 2, "view": _view()}
        fake_store.read.return_value = {"id": "sys_1", "revision": 3, "document": {}}

        fake_engine = mock.Mock()
        fake_engine.view.return_value = _view(commit="ddd444")
        fake_engine.trace.return_value = {
            "systemId": "sys_1",
            "revision": 3,
            "pin": "net:n1",
            "net": {"id": "n1", "label": "UART_TX"},
            "members": [],
            "hops": [],
        }

        with mock.patch.object(systems_api, "_store", fake_store), mock.patch.object(
            systems_api, "_view_service", return_value=fake_engine
        ):
            diff = systems_api.diff_system_revisions("sys_1", base=None, head="working", user=user)
            self.assertEqual(diff["fromRef"], "release/1")
            self.assertEqual(diff["toRef"], "working@r3")
            self.assertEqual(diff["summary"]["firmwareImpact"], "breaking")

            tr = systems_api.trace_system_net(
                "sys_1", pin=None, net="n1", depth="silicon", bridgePassives=True, release=None, user=user
            )
            self.assertEqual(tr["pin"], "net:n1")
            fake_engine.trace.assert_called_with(
                fake_store.read.return_value, "net:n1", depth="silicon", bridge_passives=True, role="viewer"
            )

            batch = systems_api.batch_trace_system_nets(
                "sys_1",
                systems_api.SystemBatchTraceRequest(pins=["net:n1"], depth="silicon", bridgePassives=True),
                user=user,
            )
            self.assertEqual(len(batch["items"]), 1)
            self.assertTrue(batch["items"][0]["found"])


if __name__ == "__main__":
    unittest.main()
