//! P2-03: harness parts, gauges and the wiring helpers (PHASE2-DESIGN §5).

mod common;

use common::{case, document};
use prism_systems::document::Document;
use prism_systems::ops;
use prism_systems::sources::Sources;
use serde_json::{Value, json};

const NOW: &str = "2026-12-04T00:00:00Z";

/// The `aligned` case, unmated, with a housing paired with both board connectors and one
/// contact in the housing's family.
fn setup() -> (Document, Sources) {
    let (doc, mut sources, _) = case("aligned");
    let catalog: prism_systems::sources::Catalog = serde_json::from_value(json!({
        "parts": {
            "hsg-1": { "componentId": "h", "mpn": "HSG-1", "mount": "cable",
                       "harness": { "role": "housing", "cavities": 60, "contactFamily": "Fam" } },
            "ct-1": { "componentId": "c", "mpn": "CT-1",
                      "harness": { "role": "contact", "contactFamily": "Fam",
                                   "gaugeMinAwg": "22", "gaugeMaxAwg": "24" } },
        },
        "pairs": { "m|h": {}, "f|h": {} },
        "contacts": { "fam": ["CT-1"] },
    }))
    .unwrap();
    sources.catalog.parts.extend(catalog.parts);
    sources.catalog.pairs.extend(catalog.pairs);
    sources.catalog.contacts = catalog.contacts;
    let doc: Document = serde_json::from_value(doc).unwrap();
    let doc = ops::apply(
        &doc,
        &[
            json!({ "op": "disconnect", "id": "m1" }),
            json!({ "op": "add-harness", "id": "h1", "name": "H", "defaults": { "awg": 26 } }),
            json!({ "op": "add-harness-end", "harness": "h1", "id": "e1", "occ": "base", "conn": "J1" }),
            json!({ "op": "add-harness-end", "harness": "h1", "id": "e2", "occ": "top", "conn": "J1" }),
            json!({ "op": "add-bundle", "harness": "h1", "id": "b1", "a": "e1", "b": "e2", "lengthMm": 100 }),
        ],
        "ana",
        NOW,
    )
    .unwrap();
    (doc, sources)
}

fn with(doc: &Document, sources: &Sources, batch: Value) -> Result<Document, ops::Refusal> {
    ops::apply_checked(
        doc,
        batch.as_array().unwrap(),
        "ana",
        NOW,
        None,
        Some(sources),
    )
}

fn view(doc: &Document, sources: &Sources) -> Value {
    json!(prism_systems::view(&document(&json!(doc)), sources))
}

fn finding<'a>(view: &'a Value, key: &str) -> Option<&'a Value> {
    view["findings"]
        .as_array()
        .unwrap()
        .iter()
        .find(|f| f["key"] == key)
}

#[test]
fn an_end_proposes_catalog_housings_and_their_contacts() {
    let (doc, sources) = setup();
    let v = view(&doc, &sources);
    let end = &v["harnesses"][0]["ends"][0];
    assert_eq!(end["proposals"]["housing"][0], "HSG-1");
    assert_eq!(end["proposals"]["contact"], json!(["CT-1"]));
    let missing = finding(&v, "harness.housing-missing:h1/e1").expect("housing finding");
    let action = &missing["action"];
    assert_eq!(action["kind"], "set-harness-end-parts");
    assert_eq!(action["op"]["housing"], "HSG-1");
    assert_eq!(action["op"]["end"], "e1");
}

#[test]
fn a_wire_outside_the_contact_gauges_is_an_error() {
    let (doc, sources) = setup();
    let doc = with(
        &doc,
        &sources,
        json!([
            { "op": "set-harness-end-parts", "harness": "h1", "end": "e1", "housing": "HSG-1", "contact": "CT-1" },
            { "op": "add-wire", "harness": "h1", "id": "w1", "a": { "end": "e1", "cavity": "A01" },
              "b": { "end": "e2", "cavity": "A01" } },
            { "op": "add-wire", "harness": "h1", "id": "w2", "a": { "end": "e1", "cavity": "A02" },
              "b": { "end": "e2", "cavity": "A02" }, "awg": 24 },
        ]),
    )
    .unwrap();
    let v = view(&doc, &sources);
    let f = finding(&v, "harness.gauge-out-of-range:h1/e1").expect("gauge finding");
    assert_eq!(f["severity"], "error");
    let message = f["message"].as_str().unwrap();
    assert!(
        message.contains("w1 26 AWG") && !message.contains("w2"),
        "{message}"
    );
    assert!(finding(&v, "harness.housing-missing:h1/e1").is_none());
    assert!(finding(&v, "harness.gauge-out-of-range:h1/e2").is_none());
}

#[test]
fn autowire_joins_pins_with_the_same_signal() {
    let (doc, sources) = setup();
    let doc = with(
        &doc,
        &sources,
        json!([{ "op": "autowire", "harness": "h1", "from": "e1", "to": "e2", "fallback": "none" }]),
    )
    .unwrap();
    let wires = &doc.harnesses[0].wires;
    assert!(!wires.is_empty());
    let v = view(&doc, &sources);
    for wire in v["harnesses"][0]["wires"].as_array().unwrap() {
        assert!(!wire["signal"].as_str().unwrap().contains(" / "), "{wire}");
    }
    assert!(finding(&v, "harness.net-name-differs:h1").is_none());
    let again = with(
        &doc,
        &sources,
        json!([{ "op": "autowire", "harness": "h1", "from": "e1", "to": "e2", "fallback": "none" }]),
    )
    .unwrap_err();
    assert_eq!(again.reason, "nothing-to-wire");
}

#[test]
fn ops_that_read_boards_need_sources() {
    let (doc, sources) = setup();
    for op in [
        json!({ "op": "autowire", "harness": "h1", "from": "e1", "to": "e2" }),
        json!({ "op": "colour-wires", "harness": "h1", "policy": "function" }),
    ] {
        let refusal = ops::apply(&doc, std::slice::from_ref(&op), "ana", NOW).unwrap_err();
        assert_eq!(refusal.reason, "needs-sources", "{op}");
    }
    let wired = with(
        &doc,
        &sources,
        json!([{ "op": "autowire", "harness": "h1", "from": "e1", "to": "e2" },
               { "op": "colour-wires", "harness": "h1", "policy": "function" }]),
    )
    .unwrap();
    assert!(wired.harnesses[0].wires.iter().all(|w| w.colour.is_some()));
}
