//! Bucket 4A tests: silicon-to-silicon trace with passive-bridge traversal, test points,
//! enriched wire hops, protocol-aware TX↔RX autowire, and system-net ERC rules.

mod common;

use common::document;
use prism_systems::sources::Sources;

fn sources(v: &Value) -> Sources {
    serde_json::from_value(v.clone()).expect("test sources")
}
use prism_systems::ops::apply_checked;
use prism_systems::trace::{TraceDepth, TraceOptions, trace_with_options};
use prism_systems::view;
use serde_json::{Value, json};
use std::collections::BTreeMap;

fn board_with_parts(components: Value) -> Value {
    json!({
        "status": "ready",
        "systemInterface": {
            "boardThicknessMm": 1.6,
            "components": components,
        },
        "occurrences": { "symbols": [] },
    })
}

fn pin(pad: &str, net: &str, name: &str, ptype: &str, power_net: bool) -> Value {
    json!({
        "pad": pad,
        "nets": [net],
        "pcbNets": [net],
        "pinNames": [name],
        "pinTypes": [ptype],
        "powerNet": power_net,
    })
}

fn silicon_trace_fixture() -> (prism_systems::document::Document, Sources) {
    let obc = board_with_parts(json!([
        {
            "reference": "J1", "portKey": "/j1", "libId": "Connector:Conn_01x02", "mpn": "HDR-2",
            "pins": [
                pin("1", "CONN_TX", "TX", "passive", false),
                pin("2", "GND", "GND", "passive", true),
            ]
        },
        {
            "reference": "R1", "portKey": "/r1", "libId": "Device:R", "value": "22R", "mpn": "RC0402-22R",
            "pins": [
                pin("1", "CONN_TX", "1", "passive", false),
                pin("2", "MCU_TX", "2", "passive", false),
            ]
        },
        {
            "reference": "R_DNP", "portKey": "/rdnp", "libId": "Device:R", "value": "0R", "dnp": true,
            "pins": [
                pin("1", "CONN_TX", "1", "passive", false),
                pin("2", "ALT_NET", "2", "passive", false),
            ]
        },
        {
            "reference": "R_PU", "portKey": "/rpu", "libId": "Device:R", "value": "10k",
            "pins": [
                pin("1", "CONN_TX", "1", "passive", false),
                pin("2", "+3V3", "2", "passive", true),
            ]
        },
        {
            "reference": "TP1", "portKey": "/tp1", "libId": "Connector:TestPoint", "value": "TP_TX",
            "pins": [pin("1", "MCU_TX", "1", "passive", false)]
        },
        {
            "reference": "U1", "portKey": "/u1", "libId": "MCU:STM32H7", "mpn": "STM32H743",
            "pins": [
                pin("PA9", "MCU_TX", "USART1_TX", "output", false),
                pin("VDD", "+3V3", "VDD", "power_in", true),
            ]
        },
        {
            "reference": "U2", "portKey": "/u2", "libId": "IC:Alt", "mpn": "ALT-IC",
            "pins": [pin("1", "ALT_NET", "IN", "input", false)]
        }
    ]));
    let radio = board_with_parts(json!([
        {
            "reference": "J2", "portKey": "/j2", "libId": "Connector:Conn_01x02", "mpn": "HDR-2",
            "pins": [
                pin("1", "RADIO_RX", "RX", "passive", false),
                pin("2", "GND", "GND", "passive", true),
            ]
        },
        {
            "reference": "U3", "portKey": "/u3", "libId": "RF:Transceiver", "mpn": "SX1262",
            "pins": [pin("5", "RADIO_RX", "UART_RX", "input", false)]
        }
    ]));
    let doc = document(&json!({
        "occurrences": [
            {"id": "obc", "name": "OBC", "kind": "board", "source": {"projectId": "p_obc", "commit": "c1"}},
            {"id": "rad", "name": "RADIO", "kind": "board", "source": {"projectId": "p_rad", "commit": "c2"}},
        ],
        "harnesses": [{
            "id": "h1", "name": "COMMS",
            "ends": [
                {"id": "e1", "occ": "obc", "conn": "J1"},
                {"id": "e2", "occ": "rad", "conn": "J2"},
            ],
            "bundles": [{"id": "b1", "a": "e1", "b": "e2", "lengthMm": 120.0}],
            "wires": [{
                "id": "w1",
                "a": {"end": "e1", "cavity": "1"},
                "b": {"end": "e2", "cavity": "1"},
                "awg": 24,
                "colour": {"base": "blue", "stripe": "white"},
            }],
        }]
    }));
    let src = sources(&json!({
        "boards": { "p_obc@c1": obc, "p_rad@c2": radio },
        "catalog": { "parts": {}, "devices": {}, "pairs": {} },
    }));
    (doc, src)
}

#[test]
fn silicon_trace_bridges_series_resistor_and_stops_at_dnp_and_power() {
    let (doc, src) = silicon_trace_fixture();

    // Silicon trace with passive bridging from U1/PA9 reaches TP1, R1, J1, wire (with detail), J2, and U3/5.
    let tr = trace_with_options(
        &doc,
        &src,
        "obc/U1/PA9",
        &BTreeMap::new(),
        TraceOptions {
            depth: TraceDepth::Silicon,
            bridge_passives: true,
        },
    )
    .expect("silicon trace");
    let reached: Vec<String> = tr
        .hops
        .iter()
        .map(|h| format!("{}/{}/{}", h.pin.occ, h.pin.conn, h.pin.number))
        .collect();
    assert!(
        reached.contains(&"obc/TP1/1".to_owned()),
        "missing test point: {reached:?}"
    );
    assert!(
        reached.contains(&"obc/J1/1".to_owned()),
        "did not bridge R1: {reached:?}"
    );
    assert!(
        reached.contains(&"rad/U3/5".to_owned()),
        "did not reach far silicon: {reached:?}"
    );
    assert!(
        !reached.contains(&"obc/U2/1".to_owned()),
        "must stop at DNP passive: {reached:?}"
    );
    assert!(
        !reached.contains(&"obc/U1/VDD".to_owned()),
        "must not bridge into +3V3 power rail: {reached:?}"
    );

    let bridge_hop = tr
        .hops
        .iter()
        .find(|h| h.via.kind == "passive_bridge")
        .expect("bridge hop");
    assert_eq!(bridge_hop.via.label.as_deref(), Some("R1 (22R)"));
    let wire_hop = tr
        .hops
        .iter()
        .find(|h| h.via.kind == "wire")
        .expect("wire hop");
    let detail = wire_hop.via.detail.as_deref().unwrap_or("");
    assert!(
        detail.contains("24 AWG") && detail.contains("blue/white"),
        "wire detail: {detail}"
    );
}

#[test]
fn system_erc_catches_contention_voltage_polarity_loopback_undriven_opendrain_and_return() {
    let b1 = board_with_parts(json!([
        {
            "reference": "J1", "portKey": "/j1", "libId": "Connector:Conn_01x07",
            "pins": [
                pin("1", "DRV_NET", "DRV", "passive", false),
                pin("2", "UND_NET", "UND", "passive", false),
                pin("3", "I2C_SDA", "SDA", "passive", false),
                pin("4", "+5V", "5V", "passive", true),
                pin("5", "CAN_H", "CAN_H", "passive", false),
                pin("6", "UART1_TX", "TX", "passive", false),
                pin("7", "GND", "GND", "passive", true),
            ]
        },
        {
            "reference": "U1", "portKey": "/u1", "libId": "MCU:Main",
            "pins": [
                pin("1", "DRV_NET", "OUT1", "output", false),
                pin("2", "UND_NET", "IN1", "input", false),
                pin("3", "I2C_SDA", "SDA", "open_collector", false),
            ]
        }
    ]));
    let b2 = board_with_parts(json!([
        {
            "reference": "J2", "portKey": "/j2", "libId": "Connector:Conn_01x07",
            "pins": [
                pin("1", "DRV_NET", "DRV", "passive", false),
                pin("2", "UND_NET", "UND", "passive", false),
                pin("3", "I2C_SDA", "SDA", "passive", false),
                pin("4", "+3V3", "3V3", "passive", true),
                pin("5", "CAN_L", "CAN_L", "passive", false),
                pin("6", "UART1_TX", "TX", "passive", false),
                pin("7", "GND", "GND", "passive", true),
            ]
        },
        {
            "reference": "U2", "portKey": "/u2", "libId": "MCU:Sub",
            "pins": [
                pin("1", "DRV_NET", "OUT2", "output", false),
                pin("2", "UND_NET", "IN2", "input", false),
                pin("3", "I2C_SDA", "SDA", "input", false),
            ]
        }
    ]));
    let doc = document(&json!({
        "occurrences": [
            {"id": "b1", "name": "B1", "kind": "board", "source": {"projectId": "p1", "commit": "c1"}},
            {"id": "b2", "name": "B2", "kind": "board", "source": {"projectId": "p2", "commit": "c2"}},
        ],
        "harnesses": [{
            "id": "h1", "name": "LINK",
            "ends": [
                {"id": "e1", "occ": "b1", "conn": "J1"},
                {"id": "e2", "occ": "b2", "conn": "J2"},
            ],
            "cables": [{"id": "cbl1", "name": "SHLD-1", "mpn": "CBL-S"}],
            "bundles": [{"id": "bnd1", "a": "e1", "b": "e2", "lengthMm": 100.0}],
            "wires": [
                {"id": "w1", "a": {"end": "e1", "cavity": "1"}, "b": {"end": "e2", "cavity": "1"}},
                {"id": "w2", "a": {"end": "e1", "cavity": "2"}, "b": {"end": "e2", "cavity": "2"}},
                {"id": "w3", "a": {"end": "e1", "cavity": "3"}, "b": {"end": "e2", "cavity": "3"}},
                {"id": "w4", "a": {"end": "e1", "cavity": "4"}, "b": {"end": "e2", "cavity": "4"}},
                {"id": "w5", "a": {"end": "e1", "cavity": "5"}, "b": {"end": "e2", "cavity": "5"}},
                {"id": "w6", "a": {"end": "e1", "cavity": "6"}, "b": {"end": "e2", "cavity": "6"}},
                {
                    "id": "ws",
                    "a": {"end": "e1", "termination": "backshell"},
                    "b": {"end": "e2", "termination": "backshell"},
                    "cable": {"cable": "cbl1", "core": "S"},
                },
            ],
        }]
    }));
    let src = sources(&json!({
        "boards": { "p1@c1": b1, "p2@c2": b2 },
        "catalog": { "parts": {}, "devices": {}, "pairs": {} },
    }));
    let v = view(&doc, &src);
    let codes: Vec<&str> = v.findings.iter().map(|f| f.code).collect();
    for expected in [
        "erc.driver-contention",
        "erc.net-undriven",
        "erc.open-drain-no-pullup",
        "erc.voltage-mismatch",
        "erc.diff-polarity-swap",
        "erc.tx-rx-loopback",
        "erc.missing-return-reference",
        "erc.shield-ground-loop",
    ] {
        assert!(codes.contains(&expected), "missing {expected} in {codes:?}");
    }
}

#[test]
fn autowire_pairs_complementary_uart_tx_rx() {
    let b1 = board_with_parts(json!([{
        "reference": "J1", "portKey": "/j1", "libId": "Connector:Conn_01x02",
        "pins": [
            pin("1", "UART1_TX", "TX", "passive", false),
            pin("2", "UART1_RX", "RX", "passive", false),
        ]
    }]));
    let b2 = board_with_parts(json!([{
        "reference": "J2", "portKey": "/j2", "libId": "Connector:Conn_01x02",
        "pins": [
            pin("1", "UART1_TX", "TX", "passive", false),
            pin("2", "UART1_RX", "RX", "passive", false),
        ]
    }]));
    let b3 = board_with_parts(json!([{
        "reference": "J3", "portKey": "/j3", "libId": "Connector:Conn_01x02",
        "pins": [
            pin("1", "GPS_TX", "TX", "passive", false),
            pin("2", "GND", "GND", "passive", true),
        ]
    }]));
    let b4 = board_with_parts(json!([{
        "reference": "J4", "portKey": "/j4", "libId": "Connector:Conn_01x02",
        "pins": [
            pin("1", "GND", "GND", "passive", true),
            pin("2", "GPS_RX", "RX", "passive", false),
        ]
    }]));
    let doc = document(&json!({
        "occurrences": [
            {"id": "gps", "name": "GPS", "kind": "board", "source": {"projectId": "p3", "commit": "c3"}},
            {"id": "obc", "name": "OBC", "kind": "board", "source": {"projectId": "p4", "commit": "c4"}},
        ],
        "harnesses": [{
            "id": "h1", "name": "GPS",
            "ends": [
                {"id": "e1", "occ": "gps", "conn": "J3"},
                {"id": "e2", "occ": "obc", "conn": "J4"},
            ],
        }]
    }));
    let src = sources(&json!({
        "boards": { "p1@c1": b1, "p2@c2": b2, "p3@c3": b3, "p4@c4": b4 },
        "catalog": { "parts": {}, "devices": {}, "pairs": {} },
    }));
    let after = apply_checked(
        &doc,
        &[json!({"op": "autowire", "harness": "h1", "from": "e1", "to": "e2", "fallback": "none"})],
        "tester",
        "2026-01-01T00:00:00Z",
        None,
        Some(&src),
    )
    .expect("autowire");
    let wires: Vec<(&str, &str)> = after.harnesses[0]
        .wires
        .iter()
        .map(|w| (w.a.cavity.as_str(), w.b.cavity.as_str()))
        .collect();
    assert_eq!(wires, vec![("1", "2"), ("2", "1")]);
}
