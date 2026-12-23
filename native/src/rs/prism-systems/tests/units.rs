//! What a bought-in unit calls its pins, from its pin list to wires, patch connectors and traces.

use prism_systems::document::Document;
use prism_systems::ops::apply;
use prism_systems::sources::Sources;
use prism_systems::trace::{Start, search, trace};
use serde_json::{Value, json};
use std::collections::BTreeMap;

fn with(doc: &Document, ops: Value) -> Result<Document, String> {
    let ops: Vec<Value> = serde_json::from_value(ops).expect("ops");
    apply(doc, &ops, "someone", "2026-01-01T00:00:00Z").map_err(|e| e.detail)
}

fn unit(id: &str, pins: Value) -> Value {
    let count = pins.as_array().unwrap().len();
    json!({ "op": "add-occurrence", "id": id, "name": id.to_uppercase(), "kind": "device",
        "connectors": [{ "name": "J1", "pinCount": count, "pins": pins }] })
}

fn pins(names: &[(&str, &str)]) -> Value {
    names
        .iter()
        .map(|(number, name)| match *name {
            "" => json!({ "number": number }),
            name => json!({ "number": number, "name": name }),
        })
        .collect()
}

/// A wheel linked to a hub through a patch connector, a harness on each side.
fn linked() -> Document {
    let end = |occ| json!({ "occ": occ, "conn": "J1" });
    with(
        &Document::empty(),
        json!([
            unit("wheel", pins(&[("A", "PWR_28V"), ("B", ""), ("c", "TACH")])),
            unit("hub", pins(&[("1", "1"), ("2", "RETURN"), ("3", "SPEED")])),
            { "op": "connect", "id": "l1", "kind": "link", "a": end("wheel"), "b": end("hub") },
            { "op": "set-mapping", "id": "l1", "mapping": { "A": "1", "B": "2", "c": "3" } },
            { "op": "add-patch", "id": "pc1", "name": "PC1", "pinCount": 3 },
            { "op": "set-through", "id": "l1", "through": [{ "patch": "pc1", "half": "a" }] },
            { "op": "set-patch-pins", "id": "pc1", "pins": { "1": [{ "link": "l1", "pin": "A" }],
                "2": [{ "link": "l1", "pin": "B" }], "3": [{ "link": "l1", "pin": "c" }] } },
            { "op": "add-harness", "id": "h1", "name": "Near", "links": [{ "link": "l1", "to": "pc1" }] },
            { "op": "add-harness", "id": "h2", "name": "Far", "links": [{ "link": "l1", "from": "pc1" }] }
        ]),
    )
    .expect("it applies")
}

/// `linked` with every proposed wire made.
fn wired() -> Document {
    let doc = linked();
    let view = json!(prism_systems::view(&doc, &Sources::default()));
    let ops: Value = view["harnesses"]
        .as_array()
        .unwrap()
        .iter()
        .map(|h| {
            let wires: Value = h["proposed"].as_array().unwrap().iter()
                .map(|w| json!({ "a": w["a"], "b": w["b"] })).collect();
            json!({ "op": "add-harness-items", "harness": h["id"], "list": "wires", "items": wires })
        })
        .collect();
    with(&doc, ops).expect("wires")
}

#[test]
fn a_units_pin_names_are_what_its_wires_carry_on_both_sides_of_a_patch_connector() {
    let before = json!(prism_systems::view(&linked(), &Sources::default()));
    assert_eq!(before["harnesses"][0]["proposed"][0]["signal"], "PWR_28V");
    let view = json!(prism_systems::view(&wired(), &Sources::default()));
    for h in view["harnesses"].as_array().unwrap() {
        let carried: Vec<&str> = h["wires"]
            .as_array()
            .unwrap()
            .iter()
            .map(|w| w["signal"].as_str().unwrap())
            .collect();
        // The link's first unit names a signal, and the other one what that leaves unnamed.
        assert_eq!(carried, ["PWR_28V", "RETURN", "TACH"]);
    }
    let on: Vec<&Value> = view["patches"][0]["pins"]
        .as_array()
        .unwrap()
        .iter()
        .map(|p| &p["net"])
        .collect();
    assert_eq!(on, ["PWR_28V", "RETURN", "TACH"]);
    // Two makers calling one pin differently is not a conflict of nets.
    assert_eq!(
        view["findings"]
            .as_array()
            .unwrap()
            .iter()
            .filter(|f| f["severity"] == "error")
            .count(),
        0
    );
}

#[test]
fn a_units_pin_is_found_and_traced_by_its_name() {
    let (doc, none) = (wired(), BTreeMap::new());
    let found = search(&doc, &Sources::default(), &none, "tach", 10);
    assert_eq!(found.total, 1);
    assert_eq!(
        (found.nets[0].label.as_str(), &found.nets[0].names),
        ("J1 c TACH", &vec!["SPEED".to_owned()])
    );
    let start = Start {
        at: "wheel".into(),
        conn: Some("J1".into()),
        pin: Some("c".into()),
        ..Start::default()
    };
    let trace = trace(&doc, &Sources::default(), &none, &start, &[]).unwrap();
    assert_eq!(trace.names, ["TACH", "SPEED"]);
}

#[test]
fn a_pin_list_is_whole_and_names_each_pin_once() {
    let refused = |c: Value| {
        let op = json!([{ "op": "add-occurrence", "id": "u", "name": "U", "kind": "device", "connectors": [c] }]);
        with(&Document::empty(), op).unwrap_err()
    };
    let one = |pins: Value| json!({ "name": "J1", "pinCount": 2, "pins": pins });
    assert_eq!(
        refused(one(pins(&[("1", "")]))),
        "J1 has 2 pins and lists 1"
    );
    assert_eq!(
        refused(one(pins(&[("1", ""), ("1", "X")]))),
        "1 cannot name a pin of J1"
    );
    assert_eq!(
        refused(one(pins(&[("1", ""), ("a/b", "X")]))),
        "a/b cannot name a pin of J1"
    );
}

#[test]
fn a_wire_or_a_patch_connector_pin_is_found_by_its_number_and_traced() {
    let marked = json!([{ "op": "set-harness-items", "harness": "h2", "list": "wires", "ids": ["w3"], "set": { "markers": ["TAG-9"] } }]);
    let (doc, none) = (with(&wired(), marked).expect("marked"), BTreeMap::new());
    let find = |query: &str| {
        let found = search(&doc, &Sources::default(), &none, query, 10);
        let nets = found.nets.into_iter();
        nets.map(|n| (n.label, n.board, n.start))
            .collect::<Vec<_>>()
    };
    let labels = |query: &str| find(query).into_iter().map(|(l, ..)| l).collect::<Vec<_>>();
    // Both harnesses have a W3; the whole number tells them apart.
    assert_eq!(labels("w3"), ["H1-W3", "H2-W3"]);
    assert_eq!(labels("H2-W3"), ["H2-W3"]);
    assert_eq!(labels("Far W3"), ["H2-W3"]);
    assert_eq!(labels("tag-9"), ["H2-W3"]);
    assert_eq!(labels("PC1-3"), ["PC1 3"]);
    assert!(labels("W").iter().all(|l| !l.contains("-W")));
    let (_, board, start) = find("H2-W3").remove(0);
    assert_eq!(
        (board, start.at.as_str(), start.item.as_deref()),
        (vec!["Far".to_owned()], "", Some("h2/w3"))
    );
    for item in ["h2/w3", "pc1/3"] {
        let start = Start {
            item: Some(item.into()),
            ..Start::default()
        };
        let found = trace(&doc, &Sources::default(), &none, &start, &[]).unwrap();
        assert_eq!(found.names, ["TACH", "SPEED"]);
        let crossed = found.segments[1]
            .from
            .as_ref()
            .unwrap()
            .connection
            .as_ref()
            .unwrap();
        assert_eq!(crossed.patches, ["PC1 3"]);
    }
    let gone = Start {
        item: Some("h2/w9".into()),
        ..Start::default()
    };
    assert!(trace(&doc, &Sources::default(), &none, &gone, &[]).is_none());
}

/// What the maker of a catalogue device lists for its mating connector is offered to the harness.
#[test]
fn a_devices_own_mating_parts_are_offered_to_its_harness() {
    let device = json!({ "op": "add-occurrence", "id": "radio", "name": "Radio", "kind": "device",
        "source": { "componentId": "c1", "revisionId": "r1" } });
    let end = |occ| json!({ "occ": occ, "conn": "J1" });
    let doc = with(
        &Document::empty(),
        json!([
            device,
            unit("hub", pins(&[("1", "RX")])),
            { "op": "connect", "id": "l1", "kind": "link", "a": end("radio"), "b": end("hub") },
            { "op": "add-harness", "id": "h1", "name": "Radio", "links": ["l1"] }
        ]),
    )
    .expect("it applies");
    let sources: Sources = serde_json::from_value(json!({ "catalog": {
        "parts": { "plug-9s": { "componentId": "c2", "mpn": "PLUG-9S", "name": "Plug", "connector": true } },
        "devices": { "c1|r1": { "found": true, "isDevice": true, "errors": [], "connectors": [{
            "name": "J1", "part": "SOCKET-9P", "matingParts": ["PLUG-9S", "PLUG-9S-ALT"],
            "contacts": ["CRIMP-24"], "backshell": "SHELL-9", "pins": [{ "pin": "1", "name": "TX" }], "pads": [] }] } },
        "pairs": {} } }))
    .expect("sources");
    let radio = |doc: &Document| {
        let view = json!(prism_systems::view(doc, &sources));
        view["harnesses"][0]["ends"]
            .as_array()
            .unwrap()
            .iter()
            .find(|e| e["occ"] == "radio")
            .unwrap()
            .clone()
    };
    let bare = radio(&doc);
    assert_eq!(bare["proposedParts"][0]["componentId"], "c2");
    assert_eq!(bare["proposedParts"][1]["mpn"], "PLUG-9S-ALT");
    assert_eq!(bare["proposedParts"][1]["componentId"], Value::Null);
    assert_eq!(bare["proposedContacts"][0]["mpn"], "CRIMP-24");
    assert_eq!(bare["proposedBackshell"]["mpn"], "SHELL-9");

    let fit = |set: Value| {
        with(&doc, json!([{ "op": "set-harness-items", "harness": "h1", "list": "ends", "ids": [bare["id"]], "set": set }]))
            .expect("it applies")
    };
    let fitted = radio(&fit(json!({ "part": "PLUG-9S", "contacts": ["CRIMP-24"],
        "accessories": [{ "kind": "backshell", "part": "SHELL-9" }] })));
    assert_eq!(fitted["proposedParts"], json!([]));
    assert_eq!(fitted["proposedContacts"], json!([]));
    assert_eq!(fitted["proposedBackshell"], Value::Null);
    // Another maker's plug takes other contacts.
    let other = radio(&fit(json!({ "part": "SOMETHING-ELSE" })));
    assert_eq!(other["proposedContacts"], json!([]));
}
