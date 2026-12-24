//! Connectors the catalog does not know: named ends are connectors,
//! an authored mapping decides a mate the catalog cannot, and each missing part is
//! one finding per MPN with the catalog import that files it.

mod common;

use common::{case, document};
use prism_systems::ops;
use serde_json::{Value, json};

fn view(doc: &Value, sources: &prism_systems::sources::Sources) -> Value {
    json!(prism_systems::view(&document(doc), sources))
}

fn findings<'a>(view: &'a Value, code: &str) -> Vec<&'a Value> {
    view["findings"]
        .as_array()
        .unwrap()
        .iter()
        .filter(|f| f["code"] == code)
        .collect()
}

fn with_ops(doc: &Value, batch: Value) -> Result<Value, ops::Refusal> {
    let batch = batch.as_array().unwrap().clone();
    ops::apply(&document(doc), &batch, "ana", "2026-12-03T00:00:00Z").map(|d| json!(d))
}

#[test]
fn a_named_end_is_a_connector_even_when_not_detected() {
    let (doc, sources, _) = case("not-a-connector");
    let view = view(&doc, &sources);
    assert!(findings(&view, "mate.end-missing").is_empty());
    let base = &view["occurrences"][0];
    assert!(
        base["connectors"]
            .as_array()
            .unwrap()
            .iter()
            .any(|c| c["name"] == "J1")
    );
    let unresolved = findings(&view, "conn.part-unresolved");
    assert_eq!(unresolved.len(), 1);
    assert_eq!(unresolved[0]["key"], "conn.part-unresolved:base/J1");
    assert_eq!(unresolved[0]["message"], "BASE J1 has no MPN");
    assert_eq!(unresolved[0]["severity"], "warning");
    assert_eq!(unresolved[0]["action"], Value::Null);
    assert_eq!(unresolved[0]["items"], json!(["base", "base/J1", "m1"]));
}

#[test]
fn an_uncatalogued_mpn_is_one_finding_with_its_catalog_import() {
    let (doc, sources, _) = case("unknown-mpn");
    let view = view(&doc, &sources);
    let unresolved = findings(&view, "conn.part-unresolved");
    assert_eq!(unresolved.len(), 1, "{unresolved:?}");
    let finding = unresolved[0];
    assert_eq!(finding["key"], "conn.part-unresolved:mpn:xyz-1");
    assert_eq!(finding["message"], "XYZ-1 is not in the catalog: BASE J1");
    assert_eq!(finding["severity"], "warning");
    assert_eq!(
        finding["action"],
        json!({"kind": "catalog-import", "scope": "component", "projectId": "base",
               "sourceRevision": "abcdef0", "selection": {"reference": "J1"}})
    );
    assert!(findings(&view, "conn.datum-missing").is_empty());
}

#[test]
fn an_unused_uncatalogued_board_connector_is_info() {
    let (mut doc, sources, _) = case("unknown-mpn");
    doc["connections"] = json!([]);
    let view = view(&doc, &sources);
    let unresolved = findings(&view, "conn.part-unresolved");
    assert_eq!(unresolved.len(), 1, "{unresolved:?}");
    assert_eq!(unresolved[0]["severity"], "info");
    assert_eq!(unresolved[0]["key"], "conn.part-unresolved:mpn:xyz-1");
    assert_eq!(unresolved[0]["items"], json!(["base", "base/J1"]));
}

#[test]
fn an_authored_mapping_maps_a_mate_the_catalog_cannot() {
    let (doc, sources, _) = case("unpaired");
    let before = view(&doc, &sources);
    assert_eq!(findings(&before, "mate.pair-missing").len(), 1);
    let doc = with_ops(
        &doc,
        json!([{"op": "set-mapping", "id": "m1", "mapping": "by-number"}]),
    )
    .unwrap();
    assert_eq!(
        doc["connections"][0]["mapping"],
        json!({"kind": "by-number"})
    );
    let after = view(&doc, &sources);
    let connection = &after["connections"][0];
    assert_eq!(connection["basis"], "system");
    assert_eq!(connection["mapping"], json!({"kind": "by-number"}));
    assert_eq!(connection["status"], "mapped");
    assert!(findings(&after, "mate.pair-missing").is_empty());
    assert!(findings(&after, "conn.datum-missing").is_empty());
    for row in connection["pins"].as_array().unwrap() {
        assert_eq!(row["a"]["number"], row["b"]["number"]);
    }
}

#[test]
fn a_stored_mapping_can_be_sent_back_as_it_was_read() {
    let (doc, _, _) = case("unpaired");
    for sent in [json!("by-number"), json!({ "A01": "A02" })] {
        let set =
            |mapping: &Value| json!([{ "op": "set-mapping", "id": "m1", "mapping": mapping }]);
        let first = with_ops(&doc, set(&sent)).unwrap();
        let stored = &first["connections"][0]["mapping"];
        let again = with_ops(&doc, set(stored)).unwrap();
        assert_eq!(&again["connections"][0]["mapping"], stored);
    }
}

#[test]
fn an_authored_mapping_that_differs_from_the_catalog_is_a_finding() {
    let (doc, sources, _) = case("pin-map");
    let catalog = view(&doc, &sources);
    assert_eq!(catalog["connections"][0]["basis"], "pin-map");
    let by_number = with_ops(
        &doc,
        json!([{"op": "set-mapping", "id": "m1", "mapping": "by-number"}]),
    )
    .unwrap();
    let differs = findings(&view(&by_number, &sources), "mate.mapping-differs")
        .into_iter()
        .cloned()
        .collect::<Vec<_>>();
    assert_eq!(differs.len(), 1);
    assert_eq!(
        differs[0]["message"],
        "m1: the authored mapping differs from the catalog's pin-map mapping"
    );
    let same = with_ops(
        &doc,
        json!([{"op": "set-mapping", "id": "m1", "mapping": {"A01": "A02", "A02": "A01"}}]),
    )
    .unwrap();
    assert!(findings(&view(&same, &sources), "mate.mapping-differs").is_empty());
    let cleared = with_ops(
        &same,
        json!([{"op": "set-mapping", "id": "m1", "mapping": null}]),
    )
    .unwrap();
    assert!(cleared["connections"][0].get("mapping").is_none());
    assert_eq!(
        view(&cleared, &sources)["connections"][0]["basis"],
        "pin-map"
    );
}

#[test]
fn set_mapping_refuses_what_is_not_a_mapping() {
    let (doc, _, _) = case("aligned");
    let refused = |mapping: Value| {
        with_ops(
            &doc,
            json!([{"op": "set-mapping", "id": "m1", "mapping": mapping}]),
        )
        .unwrap_err()
        .detail
    };
    assert_eq!(
        refused(json!("sideways")),
        "mapping must be 'by-number', a pin map {a pin: b pin} or null"
    );
    assert_eq!(
        refused(json!({})),
        "mapping must be 'by-number', a pin map {a pin: b pin} or null"
    );
    assert_eq!(
        refused(json!({"1": "2", "3": "2"})),
        "a b pin is mapped twice"
    );
    assert_eq!(
        refused(json!({"1": 2})),
        "a pin map joins pin numbers to pin numbers"
    );
    assert_eq!(
        refused(json!({" ": "2"})),
        "a pin map joins pin numbers to pin numbers"
    );
    let unknown = with_ops(
        &doc,
        json!([{"op": "set-mapping", "id": "m9", "mapping": "by-number"}]),
    )
    .unwrap_err();
    assert_eq!(unknown.reason, "not-found");
    let trimmed = with_ops(
        &doc,
        json!([{"op": "set-mapping", "id": "m1", "mapping": {" A01 ": " A02 "}}]),
    )
    .unwrap();
    assert_eq!(
        trimmed["connections"][0]["mapping"],
        json!({"kind": "pin-map", "pinMap": {"A01": "A02"}})
    );
}

#[test]
fn pins_without_a_partner_are_listed_per_side() {
    let (doc, sources, _) = case("pin-map");
    let partial = view(&doc, &sources);
    let connection = &partial["connections"][0];
    assert_eq!(connection["status"], "partial");
    let unpaired = connection["unpaired"].as_array().unwrap();
    let sides: Vec<&str> = unpaired
        .iter()
        .map(|u| u["side"].as_str().unwrap())
        .collect();
    let first_b = sides.iter().position(|s| *s == "b").unwrap();
    assert!(sides[..first_b].iter().all(|s| *s == "a"));
    assert!(sides[first_b..].iter().all(|s| *s == "b"));
    let numbers = |side: &str| -> Vec<String> {
        unpaired
            .iter()
            .filter(|u| u["side"] == side)
            .map(|u| u["pin"]["number"].as_str().unwrap().to_owned())
            .collect()
    };
    for row in connection["pins"].as_array().unwrap() {
        assert!(!numbers("a").contains(&row["a"]["number"].as_str().unwrap().to_owned()));
        assert!(!numbers("b").contains(&row["b"]["number"].as_str().unwrap().to_owned()));
    }
    let connectors = |occ: &str| {
        partial["occurrences"]
            .as_array()
            .unwrap()
            .iter()
            .find(|o| o["id"] == occ)
            .unwrap()["connectors"]
            .clone()
    };
    let end = &connection["a"];
    let pins_a = connectors(end["occ"].as_str().unwrap())
        .as_array()
        .unwrap()
        .iter()
        .find(|c| c["name"] == end["conn"])
        .unwrap()["pinCount"]
        .as_u64()
        .unwrap() as usize;
    assert_eq!(
        numbers("a").len() + connection["pins"].as_array().unwrap().len(),
        pins_a
    );
    let mapped = with_ops(
        &doc,
        json!([{"op": "set-mapping", "id": "m1", "mapping": "by-number"}]),
    )
    .unwrap();
    let full = view(&mapped, &sources);
    if full["connections"][0]["status"] == "mapped" {
        assert_eq!(full["connections"][0]["unpaired"], json!([]));
    }
}

#[test]
fn a_connector_used_twice_names_what_uses_it_as_people_do() {
    let (doc, sources, _) = case("reused-and-missing");
    let view = view(&doc, &sources);
    let found = findings(&view, "mate.conn-reused");
    assert_eq!(found[0]["message"], "BASE J1 is used by M1, M2");
}

#[test]
fn boards_connectors_nothing_is_on_share_one_note() {
    let part = |name: &str| {
        json!({ "reference": name, "portKey": format!("/{name}"), "libId": "Connector:C",
                "pins": [{ "pad": "1", "nets": ["A"], "pinTypes": ["passive"] }] })
    };
    let doc = json!({ "occurrences": [
        { "id": "base", "name": "BASE", "kind": "board", "source": { "projectId": "base", "commit": "c" } },
    ] });
    let sources = serde_json::from_value(json!({ "boards": { "base@c": { "status": "ready",
        "systemInterface": { "components": [part("J1"), part("J99")] },
        "occurrences": { "symbols": [] } } } }))
    .unwrap();
    let view = view(&doc, &sources);
    let found = findings(&view, "conn.part-unresolved");
    assert_eq!(found.len(), 1, "{found:?}");
    assert_eq!(found[0]["severity"], "info");
    assert_eq!(found[0]["key"], "conn.part-unresolved:base");
    assert_eq!(found[0]["message"], "BASE: J1, J99 have no MPN");
}

#[test]
fn a_mate_can_say_that_it_joins_nothing() {
    let (doc, sources, _) = case("unpaired");
    let none = json!({ "kind": "pin-map", "pinMap": {} });
    let doc = with_ops(
        &doc,
        json!([{"op": "set-mapping", "id": "m1", "mapping": none}]),
    )
    .unwrap();
    assert_eq!(doc["connections"][0]["mapping"], none);
    let view = view(&doc, &sources);
    assert_eq!(view["connections"][0]["pins"], json!([]));
    assert_eq!(findings(&view, "mate.unmapped-pins").len(), 1);
    assert!(
        with_ops(
            &doc,
            json!([{"op": "set-mapping", "id": "m1", "mapping": {}}])
        )
        .is_err()
    );
}
