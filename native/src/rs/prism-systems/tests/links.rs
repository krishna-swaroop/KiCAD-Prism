//! Links: the electrical connections a harness will carry (R-06). Only a stored mapping
//! joins their pins; names only propose.

mod common;

use common::{case, document};
use prism_systems::ops;
use prism_systems::out::{ConnectionOut, View};
use prism_systems::sources::Sources;
use serde_json::{Value, json};

fn apply(doc: &Value, sources: &Sources, batch: &Value) -> Result<Value, ops::Refusal> {
    let batch = batch.as_array().expect("a batch");
    let now = "2026-12-22T00:00:00Z";
    ops::apply_checked(&document(doc), batch, "ana", now, None, Some(sources)).map(|d| json!(d))
}

fn view(doc: &Value, sources: &Sources) -> View {
    prism_systems::view(&document(doc), sources)
}

fn link(view: &View) -> &ConnectionOut {
    let found = view.connections.iter().find(|c| c.id == "l1");
    found.expect("the link")
}

/// The aligned pair with its mate replaced by an unmapped link `l1`.
fn linked() -> (Value, Sources) {
    let (doc, sources, _) = case("aligned");
    let (a, b) = (&doc["connections"][0]["a"], &doc["connections"][0]["b"]);
    let batch = json!([
        { "op": "disconnect", "id": "m1" },
        { "op": "connect", "id": "l1", "kind": "link", "a": a, "b": b },
    ]);
    let doc = apply(&doc, &sources, &batch).expect("the link applies");
    (doc, sources)
}

#[test]
fn an_unmapped_link_proposes_pairs_and_joins_nothing() {
    let (doc, sources) = linked();
    let view = view(&doc, &sources);
    let link = link(&view);
    assert_eq!(link.status, "unmapped");
    assert!(link.pins.is_empty());
    assert!(!link.proposed.is_empty(), "the nets share names");
    assert!(view.nets.is_empty(), "a proposal is not a connection");
    for side in ["a", "b"] {
        assert!(
            link.unpaired.iter().any(|u| u.side == side),
            "{side}'s pins are free"
        );
    }
    let said = view
        .findings
        .iter()
        .find(|f| f.code == "mate.unmapped-pins");
    assert_eq!(
        said.expect("it is reported").message,
        "l1: no pins are joined"
    );
}

#[test]
fn a_mapped_link_joins_exactly_its_pins() {
    let (doc, sources) = linked();
    let first = view(&doc, &sources);
    let pair = &link(&first).proposed[0];
    let batch = json!([{ "op": "set-mapping", "id": "l1",
        "mapping": { pair.a.number.clone(): pair.b.number } }]);
    let doc = apply(&doc, &sources, &batch).expect("the mapping applies");
    let view = view(&doc, &sources);
    let left = link(&first).proposed.len() - 1;
    let link = link(&view);
    assert_eq!((link.status, link.pins.len()), ("partial", 1));
    assert_eq!(
        link.proposed.len(),
        left,
        "the other pairs are still offered"
    );
    assert_eq!(view.nets.len(), 1);
    assert!(
        !view.findings.iter().any(|f| f.code == "mate.unmapped-pins"),
        "a link's unused pins are not a problem"
    );
}

#[test]
fn a_mapped_pin_that_no_longer_exists_is_an_error() {
    let (doc, sources) = linked();
    let batch = json!([{ "op": "set-mapping", "id": "l1", "mapping": { "Z99": "A01" } }]);
    let doc = apply(&doc, &sources, &batch).expect("the mapping applies");
    let view = view(&doc, &sources);
    let found = view
        .findings
        .iter()
        .find(|f| f.code == "mate.mapped-pin-missing")
        .expect("the lost pin is reported");
    assert!(found.message.contains("-Z99"), "{}", found.message);
}

#[test]
fn names_propose_only_when_they_agree_exactly() {
    let device = |pins: &[(&str, &str)]| {
        let pins: Vec<Value> = pins
            .iter()
            .map(|(n, name)| json!({ "pin": n, "name": name }))
            .collect();
        json!({ "found": true, "isDevice": true, "connectors": [{ "name": "P1", "pins": pins }] })
    };
    let sources: Sources = serde_json::from_value(json!({ "catalog": { "devices": {
        "radio|r1": device(&[("1", "CAN-H"), ("2", "TX+"), ("3", "GND_3"), ("4", "VIN"), ("5", "VIN")]),
        "obc|r1": device(&[("7", "can_h"), ("8", "TX_P"), ("9", "GND"), ("10", "VIN")]),
    } } }))
    .expect("the sources read");
    let place = |id: &str| {
        json!({ "op": "add-occurrence", "id": id, "kind": "device", "name": id,
            "source": { "componentId": id, "revisionId": "r1" } })
    };
    let batch = json!([place("radio"), place("obc"),
        { "op": "connect", "id": "l1", "kind": "link",
          "a": { "occ": "radio", "conn": "P1" }, "b": { "occ": "obc", "conn": "P1" } }]);
    let empty = json!(prism_systems::document::Document::empty());
    let doc = apply(&empty, &sources, &batch).expect("the batch applies");
    let view = view(&doc, &sources);
    let pairs: Vec<(&str, &str)> = link(&view)
        .proposed
        .iter()
        .map(|p| (p.a.number.as_str(), p.b.number.as_str()))
        .collect();
    // GND_3 is not GND, two VIN pins against one is the author's call, and TX does not go to TX.
    assert_eq!(pairs, [("1", "7")]);
}

#[test]
fn a_connector_cannot_be_mated_and_linked_at_once() {
    let (doc, sources, _) = case("aligned");
    let mut doc = doc;
    let (a, mut c) = (
        doc["connections"][0]["a"].clone(),
        doc["connections"][0]["b"].clone(),
    );
    let mut third = doc["occurrences"][1].clone();
    third["id"] = json!("third");
    c["occ"] = json!("third");
    doc["occurrences"].as_array_mut().unwrap().push(third);
    let batch = json!([{ "op": "connect", "id": "l1", "kind": "link", "a": a, "b": c }]);
    let mut doc = apply(&doc, &sources, &batch).expect("the link applies");
    let said = |doc: &Value| -> Vec<String> {
        let found = view(doc, &sources).findings.into_iter();
        found
            .filter(|f| f.code == "link.conn-mated")
            .map(|f| f.message)
            .collect()
    };
    let found = said(&doc);
    assert_eq!(found.len(), 1, "{found:?}");
    assert!(found[0].ends_with("is mated by M1 and linked by L1"));
    // A test harness plugs in while the boards are apart.
    doc["connections"][1]["testOnly"] = json!(true);
    assert_eq!(said(&doc), Vec::<String>::new());
}

#[test]
fn a_mate_with_no_mapping_and_no_catalog_parts_says_it_joins_nothing() {
    let (mut doc, sources, _) = case("unknown-mpn");
    doc["connections"][0]["mapping"] = Value::Null;
    let view = view(&doc, &sources);
    assert!(view.connections[0].pins.is_empty());
    let found = view
        .findings
        .iter()
        .find(|f| f.code == "mate.unmapped-pins");
    assert_eq!(found.unwrap().message, "m1: no pins are joined");
}
