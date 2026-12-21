//! Mate suggestions (P1-14, D28) and `accept-suggestions`.

mod common;

use common::{case, document};
use prism_systems::ops;
use prism_systems::sources::Sources;
use serde_json::{Value, json};

const KEY: &str = "sug:base/J1~top/J1";
const RIVAL: &str = "sug:base/J1~top2/J1";

/// The `aligned` case with its mate removed: BASE J1 and TOP J1 are free and paired.
fn free() -> (Value, Sources) {
    let (doc, sources, _) = case("aligned");
    (
        apply(&doc, json!([{ "op": "disconnect", "id": "m1" }]), None).unwrap(),
        sources,
    )
}

/// [`free`] with a second TOP: BASE J1 has two candidates.
fn rivals() -> (Value, Sources) {
    let (doc, sources) = free();
    let second = json!([{ "op": "add-occurrence", "id": "top2", "kind": "board", "name": "TOP 2",
                          "source": { "projectId": "top", "commit": "abcdef0" } }]);
    (apply(&doc, second, None).unwrap(), sources)
}

fn suggestions(doc: &Value, sources: &Sources) -> Vec<Value> {
    let view = json!(prism_systems::view(&document(doc), sources));
    view["suggestions"].as_array().unwrap().clone()
}

fn apply(doc: &Value, batch: Value, sources: Option<&Sources>) -> Result<Value, ops::Refusal> {
    let batch = batch.as_array().unwrap().clone();
    ops::apply_checked(
        &document(doc),
        &batch,
        "ana",
        "2026-12-04T00:00:00Z",
        None,
        sources,
    )
    .map(|d| json!(d))
}

#[test]
fn two_free_paired_connectors_are_one_unambiguous_suggestion() {
    let (doc, sources) = free();
    let found = suggestions(&doc, &sources);
    assert_eq!(found.len(), 1);
    let s = &found[0];
    assert_eq!(s["key"], KEY);
    assert_eq!(s["a"], json!({ "occ": "base", "conn": "J1" }));
    assert_eq!(s["basis"], "catalog-pair");
    assert_eq!(s["group"], 1);
    assert_eq!(s["ambiguous"], false);
    assert_eq!(s["complete"], true);
    // The fixture boards carry the same nets on all 120 pins.
    assert_eq!(s["nets"], json!({ "agree": 120, "compared": 120 }));
    // A connected connector is not free.
    let (mated, sources, _) = case("aligned");
    assert!(suggestions(&mated, &sources).is_empty());
}

#[test]
fn a_connector_with_two_candidates_is_ambiguous_until_a_rival_is_dismissed() {
    let (doc, sources) = rivals();
    let found = suggestions(&doc, &sources);
    assert_eq!(
        found.iter().map(|s| s["key"].clone()).collect::<Vec<_>>(),
        [json!(KEY), json!(RIVAL)]
    );
    assert!(
        found
            .iter()
            .all(|s| s["ambiguous"] == true && s["group"] == 1)
    );
    let refused = apply(
        &doc,
        json!([{ "op": "accept-suggestions", "all": true }]),
        Some(&sources),
    )
    .unwrap_err();
    assert_eq!(refused.reason, "invalid");
    let dismissed = apply(
        &doc,
        json!([{ "op": "dismiss-suggestion", "key": RIVAL }]),
        None,
    )
    .unwrap();
    let left = suggestions(&dismissed, &sources);
    assert_eq!(left.len(), 1);
    assert_eq!(left[0]["ambiguous"], false);
}

#[test]
fn accepting_connects_with_the_given_id_or_the_next_free_one() {
    let (doc, sources) = free();
    let given = apply(
        &doc,
        json!([{ "op": "accept-suggestions", "keys": [KEY], "ids": ["can"] }]),
        Some(&sources),
    )
    .unwrap();
    assert_eq!(
        given["connections"],
        json!([{ "id": "can", "kind": "mate", "a": { "occ": "base", "conn": "J1" }, "b": { "occ": "top", "conn": "J1" } }])
    );
    assert!(suggestions(&given, &sources).is_empty());
    // m1 is retired, so the engine picks m2.
    let all = apply(
        &doc,
        json!([{ "op": "accept-suggestions", "all": true }]),
        Some(&sources),
    )
    .unwrap();
    assert_eq!(all["connections"][0]["id"], "m2");
}

#[test]
fn a_rival_taken_in_the_same_batch_is_refused() {
    let (doc, sources) = rivals();
    let refused = apply(
        &doc,
        json!([{ "op": "accept-suggestions", "keys": [KEY, RIVAL] }]),
        Some(&sources),
    )
    .unwrap_err();
    assert_eq!(refused.reason, "not-found");
}

#[test]
fn accepting_needs_sources_and_a_current_key() {
    let (doc, sources) = free();
    let batch = json!([{ "op": "accept-suggestions", "keys": [KEY] }]);
    assert_eq!(apply(&doc, batch, None).unwrap_err().reason, "invalid");
    let stale = json!([{ "op": "accept-suggestions", "keys": ["sug:base/J1~top/J9"] }]);
    assert_eq!(
        apply(&doc, stale, Some(&sources)).unwrap_err().reason,
        "not-found"
    );
    let mismatched = json!([{ "op": "accept-suggestions", "keys": [KEY], "ids": ["a", "b"] }]);
    assert_eq!(
        apply(&doc, mismatched, Some(&sources)).unwrap_err().reason,
        "invalid"
    );
}

#[test]
fn cables_and_unpaired_parts_are_not_suggested() {
    let (doc, mut sources) = free();
    let mut unpaired = sources.clone();
    unpaired.catalog.pairs.clear();
    assert!(suggestions(&doc, &unpaired).is_empty());
    for part in sources.catalog.parts.values_mut() {
        part.mount = Some("cable".to_owned());
    }
    assert!(suggestions(&doc, &sources).is_empty());
}

#[test]
fn kicad_auto_named_nets_are_not_compared() {
    let (doc, mut sources) = free();
    for board in sources.boards.values_mut() {
        let Some(interface) = board.system_interface.as_mut() else {
            continue;
        };
        for pin in interface
            .components
            .iter_mut()
            .flat_map(|c| c.pins.iter_mut())
        {
            pin.nets = Some(vec![format!("Net-(J1-Pad{})", pin.pad)]);
        }
    }
    let found = suggestions(&doc, &sources);
    assert_eq!(found[0]["nets"], json!({ "agree": 0, "compared": 0 }));
}

#[test]
fn an_undone_removal_comes_back_under_its_own_id() {
    let (doc, sources) = free();
    let mate = json!({ "op": "connect", "id": "m1", "kind": "mate",
                       "a": { "occ": "base", "conn": "J1" }, "b": { "occ": "top", "conn": "J1" } });
    let refused = apply(&doc, json!([mate]), Some(&sources)).unwrap_err();
    assert_eq!(refused.reason, "id-retired");

    let mut back = mate.clone();
    back["restore"] = json!(true);
    let restored = apply(&doc, json!([back]), Some(&sources)).unwrap();
    assert_eq!(restored["connections"][0]["id"], "m1");
    let retired = restored.get("retiredIds").cloned().unwrap_or(json!([]));
    assert_eq!(retired, json!([]));

    // Only something this system removed can come back.
    back["id"] = json!("m9");
    let refused = apply(&doc, json!([back]), Some(&sources)).unwrap_err();
    assert_eq!(refused.reason, "not-found");
}
