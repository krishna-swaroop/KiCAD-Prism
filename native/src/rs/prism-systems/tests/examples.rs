//! The example plans in `examples/systems` apply as the docs say.

use prism_systems::document::Document;
use prism_systems::ops;
use serde_json::{Value, json};
use std::path::PathBuf;

fn plan(name: &str) -> Vec<Value> {
    let path = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("../../../../examples/systems/openswitch")
        .join(name);
    let text = std::fs::read_to_string(&path)
        .unwrap_or_else(|e| panic!("{}: {e}", path.display()))
        // The placeholders the docs ask the reader to replace.
        .replace("CARRIER_PROJECT_ID", "prj_carrier")
        .replace("CARRIER_COMMIT", "5ad024e")
        .replace("SOM_PROJECT_ID", "prj_som")
        .replace("SOM_COMMIT", "70d804c");
    serde_json::from_str::<Value>(&text)
        .expect("the plan is JSON")
        .as_array()
        .expect("a plan is a list of ops")
        .clone()
}

fn apply(doc: &Document, batch: &[Value]) -> Document {
    ops::apply_checked(doc, batch, "ana", "2026-12-04T00:00:00Z", None, None)
        .unwrap_or_else(|r| panic!("refused: {r:?}"))
}

#[test]
fn the_openswitch_plans_place_both_boards_and_mate_j202_with_j1() {
    let placed = apply(&Document::empty(), &plan("place.json"));
    let mated = apply(&placed, &plan("mate.json"));
    let doc = json!(mated);
    assert_eq!(
        doc["occurrences"]
            .as_array()
            .unwrap()
            .iter()
            .map(|o| o["id"].clone())
            .collect::<Vec<_>>(),
        [json!("carrier"), json!("som")]
    );
    assert_eq!(doc["occurrences"][0]["source"]["follow"], true);
    assert_eq!(
        doc["connections"],
        json!([{ "id": "m1", "kind": "mate",
                 "a": { "occ": "carrier", "conn": "J202" }, "b": { "occ": "som", "conn": "J1" } }])
    );
    assert_eq!(doc["layout"]["som"], json!({ "x": 152.4, "y": 50.8 }));
}
