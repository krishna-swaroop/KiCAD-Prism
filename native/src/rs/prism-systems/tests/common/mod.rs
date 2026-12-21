//! The parity record's boards and cases, shared by the integration tests.

#![allow(dead_code, reason = "each test file uses its own subset")]

use prism_systems::document::Document;
use prism_systems::sources::Sources;
use serde_json::{Map, Value, json};

pub fn record() -> Value {
    let packed = include_bytes!("../parity/python-engine.json.zz");
    let bytes = miniz_oxide::inflate::decompress_to_vec_zlib(packed).expect("the record inflates");
    // The record was made with V4's names for the schema and the connection kinds, and
    // its refusals cited a design note. It called a revision a release; a device's
    // `latestReleased` is the catalog's own word and stays.
    let text = String::from_utf8(bytes)
        .expect("the record is UTF-8")
        .replace("prism.system.v4", "prism.system.v5")
        .replace(
            "a B2B connection joins whole connectors (D32)",
            "a mate joins whole connectors",
        )
        .replace(" (D19)", "")
        .replace("b2b", "mate")
        .replace("latestReleased", "latestDevice")
        .replace("Release", "Revision")
        .replace("release", "revision")
        .replace("latestDevice", "latestReleased");
    serde_json::from_str(&text).expect("the record is JSON")
}

/// The case's sources, with each ready board's two projections filled in from the record.
pub fn sources(case: &Value, boards: &Map<String, Value>) -> Sources {
    let mut pool = case["sources"].clone();
    for entry in pool["boards"]
        .as_object_mut()
        .into_iter()
        .flat_map(|b| b.values_mut())
    {
        if let Some(digest) = entry
            .get("board")
            .and_then(Value::as_str)
            .map(str::to_owned)
        {
            let board = &boards[&digest];
            entry["systemInterface"] = board[0].clone();
            entry["occurrences"] = board[1].clone();
        }
    }
    for device in pool["catalog"]["devices"]
        .as_object_mut()
        .into_iter()
        .flat_map(|d| d.values_mut())
    {
        let connectors = device.pointer("/interface/connectors").cloned();
        let is_device = device["isDevice"].as_bool().unwrap_or(false) && connectors.is_some();
        device["connectors"] = connectors.unwrap_or_else(|| json!([]));
        device["isDevice"] = json!(is_device);
    }
    serde_json::from_value(pool).expect("the sources read")
}

pub fn document(value: &Value) -> Document {
    serde_json::from_value(value.clone()).expect("the document reads")
}

/// One recorded case by name, with its sources filled in.
pub fn case(name: &str) -> (Value, Sources, Value) {
    let record = record();
    let boards = record["boards"].as_object().expect("boards").clone();
    let case = record["cases"]
        .as_array()
        .expect("cases")
        .iter()
        .find(|c| c["name"] == name)
        .unwrap_or_else(|| panic!("no case {name}"))
        .clone();
    let pool = sources(&case, &boards);
    (case["document"].clone(), pool, case["sources"].clone())
}
