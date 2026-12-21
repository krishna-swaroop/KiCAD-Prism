//! Sub-port suggestions (P1-15, D33) and the typed B2B rule (D32).

mod common;

use common::{document, record, sources};
use prism_systems::ops;
use prism_systems::sources::Sources;
use serde_json::{Value, json};

/// The `aligned` case with BASE J1's first four pins renamed: two nets in the `Power`
/// sheet and a `CAN_H`/`CAN_L` family.
fn fixture() -> (Value, Sources) {
    let mut record = record();
    let case = record["cases"]
        .as_array()
        .unwrap()
        .iter()
        .find(|c| c["name"] == "aligned")
        .unwrap()
        .clone();
    let digest = case["sources"]["boards"]["base@abcdef0"]["board"]
        .as_str()
        .unwrap()
        .to_owned();
    let board = &mut record["boards"][&digest][0];
    let j1 = board["components"]
        .as_array_mut()
        .unwrap()
        .iter_mut()
        .find(|c| c["reference"] == "J1")
        .unwrap();
    let renamed = ["/Power/VBUS", "/Power/EN", "/CAN_H", "/CAN_L"];
    for (pin, net) in j1["pins"].as_array_mut().unwrap().iter_mut().zip(renamed) {
        pin["nets"] = json!([net]);
    }
    let boards = record["boards"].as_object().unwrap().clone();
    (case["document"].clone(), sources(&case, &boards))
}

fn suggestions(doc: &Value, sources: &Sources) -> Vec<Value> {
    let view = json!(prism_systems::view(&document(doc), sources));
    view["subportSuggestions"].as_array().unwrap().clone()
}

fn by_key<'a>(found: &'a [Value], key: &str) -> Option<&'a Value> {
    found.iter().find(|s| s["key"] == key)
}

fn apply(doc: &Value, batch: Value, sources: Option<&Sources>) -> Result<Value, ops::Refusal> {
    let batch = batch.as_array().unwrap().clone();
    ops::apply_checked(
        &document(doc),
        &batch,
        "ana",
        "2026-12-03T00:00:00Z",
        None,
        sources,
    )
    .map(|d| json!(d))
}

#[test]
fn a_sheet_and_a_net_family_are_suggested() {
    let (doc, sources) = fixture();
    let found = suggestions(&doc, &sources);
    let sheet = by_key(&found, "sps:base/J1/sheet-Power").expect("sheet suggestion");
    assert_eq!(sheet["name"], "Power");
    assert_eq!(sheet["basis"], "sheet");
    assert_eq!(sheet["pins"], json!(["A01", "A02"]));
    assert_eq!(sheet["nets"], json!(["/Power/VBUS", "/Power/EN"]));
    let can = by_key(&found, "sps:base/J1/net-CAN").expect("family suggestion");
    assert_eq!(can["basis"], "net-family");
    assert_eq!(can["pins"], json!(["A03", "A04"]));
    assert_eq!(can["accept"]["op"], "accept-subport-suggestion");
    // A family that is the whole connector is not a sub-port.
    assert!(by_key(&found, "sps:top/J1/net-B").is_none());
}

#[test]
fn accepting_stores_the_sub_port_and_the_suggestion_leaves() {
    let (doc, sources) = fixture();
    let found = suggestions(&doc, &sources);
    let mut accept = by_key(&found, "sps:base/J1/net-CAN").unwrap()["accept"].clone();
    accept["id"] = json!("sp1");
    let stored = apply(&doc, json!([accept]), None).unwrap();
    assert_eq!(
        stored["subports"],
        json!([{ "id": "sp1", "occ": "base", "conn": "J1", "name": "CAN", "pins": ["A03", "A04"] }])
    );
    assert!(by_key(&suggestions(&stored, &sources), "sps:base/J1/net-CAN").is_none());
}

#[test]
fn a_dismissed_suggestion_is_not_offered_and_accepting_restores_it() {
    let (doc, sources) = fixture();
    let key = "sps:base/J1/sheet-Power";
    let dismissed = apply(
        &doc,
        json!([{ "op": "dismiss-subport-suggestion", "key": key }]),
        None,
    )
    .unwrap();
    assert!(by_key(&suggestions(&dismissed, &sources), key).is_none());
    let accepted = apply(
        &dismissed,
        json!([{ "op": "accept-subport-suggestion", "key": key, "id": "sp1", "occ": "base",
                 "conn": "J1", "name": "Power", "pins": ["A01", "A02"] }]),
        None,
    )
    .unwrap();
    assert_eq!(accepted["dismissedSubportSuggestions"], json!([]));
}

#[test]
fn a_key_of_another_connector_is_refused() {
    let (doc, _) = fixture();
    let refused = apply(
        &doc,
        json!([{ "op": "accept-subport-suggestion", "key": "sps:top/J1/net-CAN", "id": "sp1",
                 "occ": "base", "conn": "J1", "name": "CAN", "pins": ["A03", "A04"] }]),
        None,
    )
    .unwrap_err();
    assert_eq!(refused.reason, "invalid");
}

#[test]
fn mate_with_a_cable_connector_is_refused_when_sources_are_read() {
    let (doc, mut sources) = fixture();
    let unplugged = apply(&doc, json!([{ "op": "disconnect", "id": "m1" }]), None).unwrap();
    let connect = json!([{ "op": "connect", "id": "m2", "kind": "mate",
                           "a": { "occ": "base", "conn": "J1" }, "b": { "occ": "top", "conn": "J1" } }]);
    assert!(apply(&unplugged, connect.clone(), Some(&sources)).is_ok());
    for part in sources.catalog.parts.values_mut() {
        part.mount = Some("cable".to_owned());
    }
    let refused = apply(&unplugged, connect.clone(), Some(&sources)).unwrap_err();
    assert_eq!(refused.reason, "cable-connector");
    // Without sources the engine cannot read mounts, and the op is stored.
    assert!(apply(&unplugged, connect, None).is_ok());
}
