//! HB-1: harness ends as the ports of a harness block (D-H1, D-H2, D-H11).

mod common;

use common::{case, document};
use prism_systems::ops;
use prism_systems::sources::Sources;
use serde_json::{Value, json};

/// The `aligned` boards unmated, with sub-ports LOW (A01–A02) and HIGH (A03–A04) on BASE J1.
fn boards() -> (Value, Sources) {
    let (doc, sources, _) = case("aligned");
    let doc = apply(
        &doc,
        &sources,
        json!([
            { "op": "disconnect", "id": "m1" },
            { "op": "add-subport", "id": "low", "occ": "base", "conn": "J1", "name": "LOW", "pins": ["A01", "A02"] },
            { "op": "add-subport", "id": "high", "occ": "base", "conn": "J1", "name": "HIGH", "pins": ["A03", "A04"] },
        ]),
    )
    .unwrap();
    (doc, sources)
}

fn apply(doc: &Value, sources: &Sources, batch: Value) -> Result<Value, ops::Refusal> {
    let doc: prism_systems::document::Document = serde_json::from_value(doc.clone()).unwrap();
    ops::apply_checked(
        &doc,
        batch.as_array().unwrap(),
        "ana",
        "2026-12-04T00:00:00Z",
        None,
        Some(sources),
    )
    .map(|d| json!(d))
}

fn refused(doc: &Value, sources: &Sources, batch: Value) -> String {
    apply(doc, sources, batch).unwrap_err().reason
}

fn view(doc: &Value, sources: &Sources) -> Value {
    json!(prism_systems::view(&document(doc), sources))
}

fn finding<'a>(view: &'a Value, key: &str) -> Option<&'a Value> {
    view["findings"]
        .as_array()
        .unwrap()
        .iter()
        .find(|f| f["key"] == key)
}

#[test]
fn a_port_starts_unbound_and_binds_later() {
    let (doc, sources) = boards();
    let doc = apply(
        &doc,
        &sources,
        json!([
            { "op": "add-harness", "id": "h1", "name": "H1" },
            { "op": "add-harness-end", "harness": "h1", "id": "p1" },
            { "op": "add-harness-end", "harness": "h1", "id": "p2" },
        ]),
    )
    .unwrap();
    assert!(doc["harnesses"][0]["ends"][0].get("occ").is_none());
    let v = view(&doc, &sources);
    let ends = &v["harnesses"][0]["ends"];
    assert_eq!(ends[0]["status"], "unbound");
    assert_eq!(
        (ends[0]["side"].as_str(), ends[1]["side"].as_str()),
        (Some("left"), Some("right"))
    );
    assert!(finding(&v, "harness.end-unbound:h1/p1").is_some());

    let doc = apply(
        &doc,
        &sources,
        json!([
            { "op": "bind-harness-end", "harness": "h1", "end": "p1", "occ": "base", "conn": "J1" },
            { "op": "set-harness-end", "harness": "h1", "end": "p2", "side": "left" },
        ]),
    )
    .unwrap();
    let v = view(&doc, &sources);
    let ends = &v["harnesses"][0]["ends"];
    assert_eq!(
        (ends[0]["status"].as_str(), ends[0]["conn"].as_str()),
        (Some("ok"), Some("J1"))
    );
    assert_eq!(ends[1]["side"], "left");
    assert!(finding(&v, "harness.end-unbound:h1/p1").is_none());
}

#[test]
fn harnesses_share_a_connector_through_distinct_sub_ports() {
    let (doc, sources) = boards();
    let doc = apply(
        &doc,
        &sources,
        json!([
            { "op": "add-harness", "id": "h1", "name": "H1" },
            { "op": "add-harness", "id": "h2", "name": "H2" },
            { "op": "add-harness-end", "harness": "h1", "id": "p1", "occ": "base", "conn": "J1", "subport": "low" },
            { "op": "add-harness-end", "harness": "h2", "id": "p1", "occ": "base", "conn": "J1", "subport": "high" },
        ]),
    )
    .unwrap();
    let v = view(&doc, &sources);
    let cavities = |h: usize| -> Vec<String> {
        v["harnesses"][h]["ends"][0]["cavities"]
            .as_array()
            .unwrap()
            .iter()
            .map(|c| c["number"].as_str().unwrap().to_owned())
            .collect()
    };
    assert_eq!(cavities(0), ["A01", "A02"]);
    assert_eq!(cavities(1), ["A03", "A04"]);
    assert_eq!(v["harnesses"][1]["ends"][0]["subport"], "high");
    assert!(
        v["findings"]
            .as_array()
            .unwrap()
            .iter()
            .all(|f| f["code"] != "harness.subport-overlap")
    );

    let whole = json!([{ "op": "add-harness-end", "harness": "h2", "id": "p2", "occ": "base", "conn": "J1" }]);
    assert_eq!(refused(&doc, &sources, whole), "conn-used");
    let same = json!([{ "op": "add-harness-end", "harness": "h2", "id": "p2", "occ": "base", "conn": "J1", "subport": "low" }]);
    assert_eq!(refused(&doc, &sources, same), "conn-used");
    let delete = json!([{ "op": "delete-subport", "id": "low" }]);
    assert_eq!(refused(&doc, &sources, delete), "in-use");
}

#[test]
fn overlapping_sub_ports_and_cavities_outside_one_are_errors() {
    let (doc, sources) = boards();
    let doc = apply(
        &doc,
        &sources,
        json!([
            { "op": "add-subport", "id": "mid", "occ": "base", "conn": "J1", "name": "MID", "pins": ["A02", "A03"] },
            { "op": "add-harness", "id": "h1", "name": "H1" },
            { "op": "add-harness", "id": "h2", "name": "H2" },
            { "op": "add-harness-end", "harness": "h1", "id": "p1", "occ": "base", "conn": "J1", "subport": "low" },
            { "op": "add-harness-end", "harness": "h1", "id": "p2", "occ": "top", "conn": "J1" },
            { "op": "add-harness-end", "harness": "h2", "id": "p1", "occ": "base", "conn": "J1", "subport": "mid" },
            { "op": "add-wire", "harness": "h1", "id": "w1", "a": { "end": "p1", "cavity": "A04" }, "b": { "end": "p2", "cavity": "A04" } },
        ]),
    )
    .unwrap();
    let v = view(&doc, &sources);
    let overlap = finding(&v, "harness.subport-overlap:h2/p1").expect("overlap");
    assert_eq!(overlap["severity"], "error");
    assert!(overlap["message"].as_str().unwrap().contains("A02"));
    assert_eq!(
        finding(&v, "harness.cavity-outside-subport:h1/p1").expect("outside")["severity"],
        "error"
    );
}

#[test]
fn unbinding_keeps_the_wires_and_harness_connections_are_gone() {
    let (doc, sources) = boards();
    let doc = apply(
        &doc,
        &sources,
        json!([
            { "op": "add-harness", "id": "h1", "name": "H1" },
            { "op": "add-harness-end", "harness": "h1", "id": "p1", "occ": "base", "conn": "J1" },
            { "op": "add-harness-end", "harness": "h1", "id": "p2", "occ": "top", "conn": "J1" },
            { "op": "add-wire", "harness": "h1", "id": "w1", "a": { "end": "p1", "cavity": "A01" }, "b": { "end": "p2", "cavity": "A01" } },
            { "op": "unbind-harness-end", "harness": "h1", "end": "p1" },
        ]),
    )
    .unwrap();
    assert_eq!(doc["harnesses"][0]["wires"].as_array().unwrap().len(), 1);
    let v = view(&doc, &sources);
    assert_eq!(v["harnesses"][0]["wires"][0]["a"]["occ"], "");
    let again = json!([{ "op": "unbind-harness-end", "harness": "h1", "end": "p1" }]);
    assert_eq!(refused(&doc, &sources, again), "not-bound");
    let side = json!([{ "op": "set-harness-end", "harness": "h1", "end": "p1", "side": "up" }]);
    assert_eq!(refused(&doc, &sources, side), "invalid");
    let connect = json!([{ "op": "connect", "id": "c9", "kind": "harness",
        "a": { "occ": "base", "conn": "J1" }, "b": { "occ": "top", "conn": "J1" } }]);
    assert_eq!(refused(&doc, &sources, connect), "invalid");
}
