//! What two boards' names for one net are taken to say: one note per connection for names that
//! differ, a warning where names are crossed, nothing for a prefix or two grounds.

use prism_systems::document::Document;
use prism_systems::sources::Sources;
use serde_json::{Value, json};

/// Boards A and B joined J1 to J1 by pin number, with these nets on the pins.
fn system(pins: &[(&str, &str)], accepted: &Value) -> Value {
    let board = |names: Vec<&str>| {
        let pins: Vec<Value> = names
            .iter()
            .enumerate()
            .map(|(i, net)| json!({ "pad": (i + 1).to_string(), "nets": [net], "pinTypes": ["passive"] }))
            .collect();
        let j1 =
            json!({ "reference": "J1", "portKey": "/J1", "libId": "Connector:C", "pins": pins });
        json!({ "status": "ready", "systemInterface": { "components": [j1] }, "occurrences": { "symbols": [] } })
    };
    let occ = |id: &str| json!({ "id": id, "name": id, "kind": "board", "source": { "projectId": id, "commit": "c" } });
    let map: serde_json::Map<String, Value> = (1..=pins.len())
        .map(|n| (n.to_string(), json!(n.to_string())))
        .collect();
    let document: Document = serde_json::from_value(json!({
        "occurrences": [occ("a"), occ("b")],
        "connections": [{ "id": "m1", "kind": "mate", "a": { "occ": "a", "conn": "J1" },
                          "b": { "occ": "b", "conn": "J1" }, "mapping": { "kind": "pin-map", "pinMap": map } }],
        "acceptedFindings": accepted,
    }))
    .unwrap();
    let sources: Sources = serde_json::from_value(json!({ "boards": {
        "a@c": board(pins.iter().map(|p| p.0).collect()),
        "b@c": board(pins.iter().map(|p| p.1).collect()),
    } }))
    .unwrap();
    json!(prism_systems::view(&document, &sources))
}

fn finding(view: &Value, code: &str) -> Option<Value> {
    let all = view["findings"].as_array().unwrap();
    all.iter().find(|f| f["code"] == code).cloned()
}

fn message(pins: &[(&str, &str)], code: &str) -> Option<String> {
    let found = finding(&system(pins, &json!([])), code)?;
    Some(found["message"].as_str().unwrap().to_owned())
}

#[test]
fn many_different_names_are_one_note() {
    let pins = [
        ("IO1", "FAN"),
        ("IO2", "LED"),
        ("IO3", "SDA"),
        ("IO4", "SCL"),
    ];
    let view = system(&pins, &json!([]));
    let found = finding(&view, "mate.net-name-differs").unwrap();
    assert_eq!(
        (&found["key"], &found["severity"], &found["items"]),
        (
            &json!("mate.net-name-differs:m1"),
            &json!("info"),
            &json!(["m1"])
        )
    );
    assert_eq!(
        found["message"],
        "m1: 4 pins join nets with different names: J1-1 IO1 ↔ J1-1 FAN; J1-2 IO2 ↔ J1-2 LED; J1-3 IO3 ↔ J1-3 SDA; 1 more"
    );
    let accepted = json!([{ "key": "mate.net-name-differs:m1", "note": "a module", "by": "ana",
                            "at": "2026-12-04T00:00:00Z", "fingerprint": found["fingerprint"] }]);
    assert_eq!(system(&pins, &accepted)["counts"]["accepted"], 1);
}

#[test]
fn a_prefix_or_another_ground_is_no_difference() {
    for pair in [
        ("JTAG_TMS", "/Node/IN1_JTAG_TMS"),
        ("CAN-H", "can_h"),
        ("GND", "GND_3"),
        ("TX+", "SFP_TX_P"),
        ("IO1", "Net-(J1-Pad1)"),
    ] {
        assert_eq!(message(&[pair], "mate.net-name-differs"), None, "{pair:?}");
    }
    // A shared ending that is not whole words is no prefix.
    assert!(message(&[("DEN", "EN")], "mate.net-name-differs").is_some());
}

#[test]
fn a_lane_joined_to_another_lane_is_crossed() {
    let swapped = [
        ("TX0_P", "OBC_TX1_P"),
        ("TX1_P", "OBC_TX0_P"),
        ("IO3", "FAN"),
    ];
    assert_eq!(
        message(&swapped, "mate.names-crossed").unwrap(),
        "m1: 2 pins join nets named like other pins': J1-1 TX0_P ↔ J1-1 OBC_TX1_P; J1-2 TX1_P ↔ J1-2 OBC_TX0_P"
    );
    assert_eq!(
        message(&swapped, "mate.net-name-differs").unwrap(),
        "m1: 1 pin joins nets with different names: J1-3 IO3 ↔ J1-3 FAN"
    );
}

#[test]
fn names_told_from_each_board_s_own_side_are_not_crossed() {
    for pins in [
        [("UART_TX", "UART_RX"), ("UART_RX", "UART_TX")],
        // A swapped pair has a finding of its own.
        [("D_P", "D_N"), ("D_N", "D_P")],
        // Only one of the two names is found elsewhere: `EXT_` is a word of the other board's.
        [("IO_INT", "A_IO_INT"), ("EXT_INT", "B_IO_INT")],
    ] {
        assert_eq!(message(&pins, "mate.names-crossed"), None, "{pins:?}");
    }
}
