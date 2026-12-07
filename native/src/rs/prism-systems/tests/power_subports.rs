//! Bucket 4B tests: bus-instance subport grouping (SPI_1 vs SPI_2) and harness power/ampacity/ΔV checks.

mod common;

use common::document;
use prism_systems::sources::Sources;
use prism_systems::view;
use serde_json::{Value, json};

fn sources(v: &Value) -> Sources {
    serde_json::from_value(v.clone()).expect("test sources")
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

#[test]
fn subport_suggestions_keep_bus_instance_numbers_distinct() {
    let board = json!({
        "status": "ready",
        "systemInterface": {
            "boardThicknessMm": 1.6,
            "components": [{
                "reference": "J1", "portKey": "/j1", "libId": "Connector:Conn_01x07", "mpn": "HDR-7",
                "pins": [
                    pin("1", "SPI_1_MOSI", "1", "passive", false),
                    pin("2", "SPI_1_MISO", "2", "passive", false),
                    pin("3", "SPI_1_SCK", "3", "passive", false),
                    pin("4", "SPI_2_MOSI", "4", "passive", false),
                    pin("5", "SPI_2_MISO", "5", "passive", false),
                    pin("6", "SPI_2_SCK", "6", "passive", false),
                    pin("7", "GND", "7", "passive", true),
                ]
            }],
        },
        "occurrences": { "symbols": [] },
    });
    let doc = document(&json!({
        "occurrences": [
            {"id": "obc", "name": "OBC", "kind": "board", "source": {"projectId": "p1", "commit": "c1"}},
        ],
    }));
    let src = sources(&json!({
        "boards": { "p1@c1": board },
        "catalog": { "parts": {}, "devices": {}, "pairs": {} },
    }));
    let v = view(&doc, &src);
    let names: Vec<&str> = v
        .subport_suggestions
        .iter()
        .map(|s| s.name.as_str())
        .collect();
    assert!(
        names.contains(&"SPI_1"),
        "expected SPI_1 subport: {names:?}"
    );
    assert!(
        names.contains(&"SPI_2"),
        "expected SPI_2 subport: {names:?}"
    );
    assert!(
        !names.contains(&"SPI"),
        "must not collapse SPI_1 and SPI_2: {names:?}"
    );
}

#[test]
fn power_checks_catch_voltage_rating_ampacity_drop_and_return_asymmetry() {
    let b1 = json!({
        "status": "ready",
        "systemInterface": {
            "boardThicknessMm": 1.6,
            "components": [{
                "reference": "J1", "portKey": "/j1", "libId": "Connector:Conn_01x04", "mpn": "PWR-4",
                "pins": [
                    pin("1", "+48V_BUS", "1", "passive", true),
                    pin("2", "+48V_BUS", "2", "passive", true),
                    pin("3", "+48V_BUS", "3", "passive", true),
                    pin("4", "GND", "4", "passive", true),
                ]
            }],
        },
        "occurrences": { "symbols": [] },
    });
    let doc = document(&json!({
        "occurrences": [
            {"id": "psu", "name": "PSU", "kind": "board", "source": {"projectId": "p1", "commit": "c1"}},
            {"id": "load", "name": "Load", "kind": "board", "source": {"projectId": "p1", "commit": "c1"}},
        ],
        "harnesses": [{
            "id": "h1", "name": "PWR",
            "ends": [
                {"id": "e1", "occ": "psu", "conn": "J1", "housing": "HSG-30V", "contact": "CNT-2A"},
                {"id": "e2", "occ": "load", "conn": "J1", "housing": "HSG-30V", "contact": "CNT-2A"},
            ],
            "bundles": [{"id": "b1", "a": "e1", "b": "e2", "lengthMm": 4000.0}],
            "wires": [
                {"id": "w1", "a": {"end": "e1", "cavity": "1"}, "b": {"end": "e2", "cavity": "1"}, "awg": 28, "currentA": 3.5},
                {"id": "w2", "a": {"end": "e1", "cavity": "2"}, "b": {"end": "e2", "cavity": "2"}, "awg": 28, "currentA": 3.5},
                {"id": "w3", "a": {"end": "e1", "cavity": "3"}, "b": {"end": "e2", "cavity": "3"}, "awg": 28, "currentA": 3.5},
                {"id": "w4", "a": {"end": "e1", "cavity": "4"}, "b": {"end": "e2", "cavity": "4"}, "awg": 28},
            ],
        }]
    }));
    let src = sources(&json!({
        "boards": { "p1@c1": b1 },
        "catalog": {
            "parts": {
                "hsg-30v": {
                    "componentId": "c1", "mpn": "HSG-30V", "connector": true, "mount": "cable",
                    "harness": { "role": "housing", "cavities": 4, "voltageRatingV": 30.0 }
                },
                "cnt-2a": {
                    "componentId": "c2", "mpn": "CNT-2A", "connector": false,
                    "harness": { "role": "contact", "currentRatingA": 2.0, "contactResistanceMohm": 15.0 }
                }
            },
            "devices": {}, "pairs": {}
        },
    }));
    let v = view(&doc, &src);
    let codes: Vec<&str> = v.findings.iter().map(|f| f.code).collect();
    assert!(
        codes.contains(&"power.voltage-rating-exceeded"),
        "missing voltage rating error: {codes:?}"
    );
    assert!(
        codes.contains(&"power.ampacity-exceeded"),
        "missing ampacity error: {codes:?}"
    );
    assert!(
        codes.contains(&"power.voltage-drop-high"),
        "missing voltage drop warning: {codes:?}"
    );
    assert!(
        codes.contains(&"power.return-asymmetry"),
        "missing return asymmetry warning: {codes:?}"
    );
}
