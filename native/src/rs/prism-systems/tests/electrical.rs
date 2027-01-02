//! What the boards' names and symbols say is wrong on a net two boards share, and when they
//! say nothing.

use prism_systems::document::Document;
use prism_systems::sources::Sources;
use serde_json::{Value, json};

/// `(reference, [(pin, net, type)])`; a reference starting with J is a connector.
type Parts<'a> = &'a [(&'a str, &'a [(&'a str, &'a str, &'a str)])];

fn board(parts: Parts<'_>) -> Value {
    let component = |(reference, pins): &(&str, &[(&str, &str, &str)])| {
        let pins: Vec<Value> = pins
            .iter()
            .map(|(pad, net, kind)| json!({ "pad": pad, "nets": [net], "pinTypes": [kind] }))
            .collect();
        let lib = if reference.starts_with('J') {
            "Connector:C"
        } else {
            "Device:X"
        };
        json!({ "reference": reference, "portKey": format!("/{reference}"), "libId": lib, "pins": pins })
    };
    let components: Vec<Value> = parts.iter().map(component).collect();
    json!({ "status": "ready", "systemInterface": { "components": components }, "occurrences": { "symbols": [] } })
}

/// Boards A and B mated J1 to J1 by pin number: the electrical findings, as `code: message`.
fn found(a: Parts<'_>, b: Parts<'_>) -> Vec<String> {
    let findings = view(a, b)["findings"].clone();
    let all = findings.as_array().unwrap().iter();
    all.filter_map(|f| {
        let code = f["code"].as_str()?.strip_prefix("electrical.")?;
        Some(format!("{code}: {}", f["message"].as_str()?))
    })
    .collect()
}

fn view(a: Parts<'_>, b: Parts<'_>) -> Value {
    let occ = |id: &str| json!({ "id": id, "name": id.to_uppercase(), "kind": "board", "source": { "projectId": id, "commit": "c" } });
    let pins = a.iter().find(|p| p.0 == "J1").unwrap().1;
    let map: serde_json::Map<String, Value> =
        pins.iter().map(|p| (p.0.to_owned(), json!(p.0))).collect();
    let document: Document = serde_json::from_value(json!({
        "occurrences": [occ("a"), occ("b")],
        "connections": [{ "id": "m1", "kind": "mate", "a": { "occ": "a", "conn": "J1" },
                          "b": { "occ": "b", "conn": "J1" }, "mapping": { "kind": "pin-map", "pinMap": map } }],
    }))
    .unwrap();
    let sources: Sources =
        serde_json::from_value(json!({ "boards": { "a@c": board(a), "b@c": board(b) } })).unwrap();
    json!(prism_systems::view(&document, &sources))
}

/// Two boards whose J1 pin 1 is on these nets.
fn named(a: &str, b: &str) -> Vec<String> {
    found(
        &[("J1", &[("1", a, "passive")])],
        &[("J1", &[("1", b, "passive")])],
    )
}

#[test]
fn supplies_and_grounds_must_agree() {
    assert_eq!(
        named("/Power/+5V", "VDD_3V3"),
        ["voltage: Different voltages joined: +5V on A, VDD_3V3 on B"]
    );
    assert_eq!(
        named("PGND", "CAN_H"),
        ["ground: Ground meets another net: PGND on A; CAN_H on B"]
    );
    for (a, b) in [
        ("+3V3", "3.3V_MAIN"),
        ("AGND", "GND_2"),
        ("+5V", "VBUS"),
        ("+5V", "12V_EN"),
        ("GND", "Net-(J1-Pad1)"),
    ] {
        assert_eq!(named(a, b), Vec::<String>::new(), "{a} {b}");
    }
}

#[test]
fn a_control_must_be_active_low_on_both_boards_or_neither() {
    assert_eq!(
        named("~{HEATER_EN}", "HTR_EN"),
        ["active-level: Named active-low on one side only: ~{HEATER_EN} on A; not HTR_EN on B"]
    );
    assert_eq!(named("RST_N", "nRESET"), Vec::<String>::new());
    // A reset on one board and an interrupt on the other are two names, not two levels.
    assert_eq!(named("RST_N", "INT"), Vec::<String>::new());
}

#[test]
fn a_pair_swapped_between_boards_is_found_on_both_legs() {
    let swapped = found(
        &[("J1", &[("1", "TX_P", ""), ("2", "TX_N", "")])],
        &[("J1", &[("1", "RX_N", ""), ("2", "RX_P", "")])],
    );
    assert_eq!(swapped.len(), 2, "{swapped:?}");
    assert_eq!(
        swapped[1],
        "pair-swapped: Pair swapped: TX_P on A; RX_N on B"
    );
    // `GPIO_N` with no `GPIO_P` on its board is no leg.
    assert_eq!(named("TX_P", "GPIO_N"), Vec::<String>::new());
}

const J: (&str, &[(&str, &str, &str)]) = ("J1", &[("1", "S", "passive")]);

#[test]
fn outputs_on_two_boards_fight() {
    let u: (&str, &[(&str, &str, &str)]) = ("U1", &[("4", "S", "output")]);
    assert_eq!(
        found(&[J, u], &[J, u]),
        ["outputs-joined: S: outputs joined: A U1.4, B U1.4"]
    );
    // Two nets of one board that only the other board joins.
    let (own, other): (&[_], &[_]) = (
        &[("1", "S", "passive"), ("2", "T", "passive")],
        &[("1", "N", "passive"), ("2", "N", "passive")],
    );
    let two: (&str, &[(&str, &str, &str)]) = ("U1", &[("4", "S", "output"), ("5", "T", "output")]);
    let joined = found(&[("J1", own), two], &[("J1", other)]);
    assert!(
        joined.iter().any(|f| f.starts_with("outputs-joined")),
        "{joined:?}"
    );
    // An FPGA symbol that calls even its grounds outputs says nothing about its pins.
    let untyped: (&str, &[(&str, &str, &str)]) =
        ("U1", &[("4", "S", "output"), ("9", "GND", "output")]);
    assert_eq!(found(&[J, u], &[J, untyped]), Vec::<String>::new());
}

#[test]
fn an_open_drain_needs_a_pull_up_on_some_board() {
    let drain: (&str, &[(&str, &str, &str)]) = ("U1", &[("4", "S", "open_collector")]);
    let reads: (&str, &[(&str, &str, &str)]) = ("U2", &[("1", "S", "input")]);
    let to = |net: &'static str| [("1", "S", "passive"), ("2", net, "passive")];
    assert_eq!(
        found(&[J, drain], &[J, reads]),
        ["no-pull-up: S: open drain with no pull-up: A U1.4"]
    );
    let up = to("+3V3");
    assert_eq!(
        found(&[J, drain], &[J, reads, ("R1", &up)]),
        Vec::<String>::new()
    );
    let down = to("GND");
    assert_eq!(found(&[J, drain], &[J, reads, ("R1", &down)]).len(), 1);
    // The pull-up may be on the far side of a series resistor.
    let series = to("S_RAW");
    assert_eq!(
        found(&[J, drain], &[J, reads, ("R1", &series)]),
        Vec::<String>::new()
    );
}

#[test]
fn inputs_with_nothing_else_on_the_net_are_undriven() {
    let reads: (&str, &[(&str, &str, &str)]) = ("U2", &[("1", "S", "input")]);
    assert_eq!(
        found(&[J, reads], &[J]),
        ["undriven: S: nothing drives A U2.1"]
    );
    // A coupling capacitor, a pin of no stated type, a pull resistor, or a connector with nothing
    // plugged in: each may be what drives it.
    let series: (&str, &[(&str, &str, &str)]) = ("C1", &[("1", "S", ""), ("2", "RAW", "")]);
    let vague: (&str, &[(&str, &str, &str)]) = (
        "U9",
        &[("7", "S", "passive"), ("8", "X", ""), ("9", "Y", "")],
    );
    let pull: (&str, &[(&str, &str, &str)]) = ("R1", &[("1", "S", ""), ("2", "GND", "")]);
    let open: (&str, &[(&str, &str, &str)]) = ("J7", &[("3", "S", "passive")]);
    for more in [series, vague, pull, open] {
        assert_eq!(
            found(&[J, reads], &[J, more]),
            Vec::<String>::new(),
            "{more:?}"
        );
    }
}

#[test]
fn a_finding_names_its_net_and_reopens_when_the_names_change() {
    let one = view(
        &[("J1", &[("1", "+5V", "")])],
        &[("J1", &[("1", "+12V", "")])],
    );
    let finding = |v: &Value| {
        let all = v["findings"].as_array().unwrap().iter();
        all.clone()
            .find(|f| f["code"] == "electrical.voltage")
            .unwrap()
            .clone()
    };
    let first = finding(&one);
    assert_eq!(first["severity"], "warning");
    assert_eq!(first["items"], json!(["a", "a/J1/1", "b"]));
    let two = view(
        &[("J1", &[("1", "+5V", "")])],
        &[("J1", &[("1", "+15V", "")])],
    );
    assert_eq!(finding(&two)["key"], first["key"]);
    assert_ne!(finding(&two)["fingerprint"], first["fingerprint"]);
}

#[test]
fn a_supply_does_not_go_to_a_signal_pin() {
    let on = |supply: &str, net: &str, kind: &str| {
        found(
            &[("J1", &[("1", supply, "passive")])],
            &[
                ("J1", &[("1", net, "passive")]),
                ("U3", &[("5", net, kind)]),
            ],
        )
    };
    assert_eq!(
        on("+12V", "HTR_EN", "input"),
        ["supply-on-signal: Supply on a signal: +12V on A; B U3.5"]
    );
    assert_eq!(on("+3V3", "USB_D", "bidirectional").len(), 1);
    // The board has the supply too, on the pin next to it.
    let both = found(
        &[("J1", &[("1", "+12V", "passive"), ("2", "+12V", "passive")])],
        &[
            (
                "J1",
                &[("1", "VIN_12V", "passive"), ("2", "SEL", "passive")],
            ),
            ("U3", &[("5", "SEL", "input")]),
        ],
    );
    assert_eq!(
        both,
        ["supply-on-signal: Supply on a signal: +12V on A, VIN_12V on B; B U3.5"]
    );
    // Behind a resistor there: the board's own supply comes back on another of its nets.
    let returned = |supply: &str, net: &str| {
        found(
            &[("J1", &[("1", supply, "passive"), ("2", net, "passive")])],
            &[("J1", &[("1", "IN", "passive"), ("2", "IN", "passive")])],
        )
    };
    assert_eq!(
        returned("+12V", "SEL"),
        ["supply-on-signal: Supply on a signal: +12V on A; SEL on A"]
    );
    for (supply, net) in [
        ("+3V3", "SLOT_ID0"),
        ("+12V", "V_SENSE"),
        ("+12V", "12V_SW"),
    ] {
        assert_eq!(
            returned(supply, net),
            Vec::<String>::new(),
            "{supply} {net}"
        );
    }
    // Tied high on purpose; a supply by another name; one that only says it is about a supply.
    for (supply, net, kind) in [
        ("+3V3", "HTR_EN", "input"),
        ("+12V", "VIN", "power_in"),
        ("+12V", "SENSE", "passive"),
        ("12V_MON", "ADC1", "input"),
    ] {
        let said = on(supply, net, kind);
        assert!(
            !said.iter().any(|f| f.starts_with("supply-on-signal")),
            "{supply} {net}: {said:?}"
        );
    }
}

#[test]
fn pins_on_other_nets_in_the_pcb_are_counted_and_listed() {
    let mut a = board(&[(
        "J1",
        &[
            ("1", "/A", "passive"),
            ("2", "/B", "passive"),
            ("3", "/IO{slash}3", "passive"),
        ],
    )]);
    let pins = &mut a["systemInterface"]["components"][0]["pins"];
    pins[0]["pcbNets"] = json!(["/A"]);
    pins[1]["pcbNets"] = json!(["/C"]);
    pins[2]["pcbNets"] = json!([]);
    let b = board(&[("J1", &[("1", "/A", "passive")])]);
    let occ = |id: &str| json!({ "id": id, "name": id.to_uppercase(), "kind": "board", "source": { "projectId": id, "commit": "c" } });
    let document: Document = serde_json::from_value(json!({
        "occurrences": [occ("a"), occ("b")],
        "connections": [{ "id": "m1", "kind": "mate", "a": { "occ": "a", "conn": "J1" }, "b": { "occ": "b", "conn": "J1" }, "mapping": { "kind": "by-number" } }],
    }))
    .unwrap();
    let sources: Sources =
        serde_json::from_value(json!({ "boards": { "a@c": a, "b@c": b } })).unwrap();
    let view = json!(prism_systems::view(&document, &sources));
    let all = view["findings"].as_array().unwrap();
    let finding = all
        .iter()
        .find(|f| f["code"] == "board.pcb-net-mismatch")
        .unwrap();
    assert_eq!(
        finding["message"],
        "A J1: 2 pins have different nets in schematic and PCB"
    );
    assert_eq!(
        finding["pins"],
        json!([{ "number": "2", "schematic": "/B", "pcb": ["/C"] }, { "number": "3", "schematic": "/IO/3", "pcb": [] }])
    );
    assert!(
        all.iter()
            .filter(|f| f["code"] != "board.pcb-net-mismatch")
            .all(|f| f.get("pins").is_none())
    );
}
