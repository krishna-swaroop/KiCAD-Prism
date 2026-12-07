//! Phase 4: Route-preserving 3D `split-bundle` op tests.

mod common;

use common::document;
use prism_systems::ops;
use serde_json::{Value, json};

fn apply(doc: &Value, batch: Value) -> Value {
    let doc = document(doc);
    let out = ops::apply_checked(
        &doc,
        batch.as_array().unwrap(),
        "ana",
        "2026-12-08T00:00:00Z",
        None,
        None,
    )
    .expect("batch applies cleanly");
    json!(out)
}

fn routed_harness_doc() -> Value {
    let empty = json!({"schema": "prism.system.a0", "occurrences": [], "connections": []});
    apply(
        &empty,
        json!([
            {"op": "add-harness", "id": "h1", "name": "Main Trunk"},
            {"op": "add-harness-end", "harness": "h1", "id": "e1", "name": "P1"},
            {"op": "add-harness-end", "harness": "h1", "id": "e2", "name": "P2"},
            {"op": "add-bundle", "harness": "h1", "id": "b1", "a": "e1", "b": "e2", "lengthMm": 200},
            {"op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": [
                {"x": 20.0, "y": 0.0, "z": 10.0},
                {"x": 60.0, "y": 0.0, "z": 10.0},
                {"x": 100.0, "y": 20.0, "z": 10.0}
            ]},
            {"op": "add-wire", "harness": "h1", "id": "w1", "a": {"end": "e1", "cavity": "1"}, "b": {"end": "e2", "cavity": "1"}, "signal": "CAN_H"},
            {"op": "add-wire", "harness": "h1", "id": "w2", "a": {"end": "e1", "cavity": "2"}, "b": {"end": "e2", "cavity": "2"}, "signal": "CAN_L"}
        ]),
    )
}

#[test]
fn split_bundle_3d_preserves_route_pose_catalog_parts_and_threads_cavities() {
    let doc = routed_harness_doc();
    let next = apply(
        &doc,
        json!([
            {
                "op": "split-bundle",
                "harness": "h1",
                "bundle": "b1",
                "ids": ["b2", "b3"],
                "node": {
                    "id": "n1",
                    "kind": "patch",
                    "name": "J-BULKHEAD-1",
                    "ways": 4,
                    "plug": "MDM-9PH001",
                    "receptacle": "MDM-9SH001"
                },
                "pose": {"x": 50.0, "y": 0.0, "z": 10.0, "rx": 0.0, "ry": 90.0, "rz": 0.0},
                "routes": [
                    [{"x": 20.0, "y": 0.0, "z": 10.0}],
                    [{"x": 60.0, "y": 0.0, "z": 10.0}, {"x": 100.0, "y": 20.0, "z": 10.0}]
                ],
                "splitFraction": 0.4
            }
        ]),
    );
    let h = &next["harnesses"][0];
    let node = h["nodes"]
        .as_array()
        .unwrap()
        .iter()
        .find(|n| n["id"] == "n1")
        .expect("patch node created");
    assert_eq!(node["ways"], 4);
    assert_eq!(node["plug"], "MDM-9PH001");
    assert_eq!(node["receptacle"], "MDM-9SH001");
    assert_eq!(node["pose"]["x"], 50.0);
    assert_eq!(node["pose"]["ry"], 90.0);

    let bundles = h["bundles"].as_array().unwrap();
    let b2 = bundles.iter().find(|b| b["id"] == "b2").expect("b2");
    let b3 = bundles.iter().find(|b| b["id"] == "b3").expect("b3");
    assert_eq!(b2["route"].as_array().unwrap().len(), 1);
    assert_eq!(b3["route"].as_array().unwrap().len(), 2);
    assert_eq!(b2["lengthMm"], 80.0);
    assert_eq!(b3["lengthMm"], 120.0);

    let wires = h["wires"].as_array().unwrap();
    assert_eq!(wires[0]["via"][0]["node"], "n1");
    assert_eq!(wires[0]["via"][0]["cavity"], "1");
    assert_eq!(wires[1]["via"][0]["cavity"], "2");
}

#[test]
fn split_bundle_auto_partitions_existing_route_when_only_pose_given() {
    let doc = routed_harness_doc();
    let next = apply(
        &doc,
        json!([
            {
                "op": "split-bundle",
                "harness": "h1",
                "bundle": "b1",
                "ids": ["b2", "b3"],
                "node": {"id": "n1", "kind": "breakout", "name": "BO-1"},
                "pose": {"x": 45.0, "y": 0.0, "z": 10.0}
            }
        ]),
    );
    let h = &next["harnesses"][0];
    let bundles = h["bundles"].as_array().unwrap();
    let b2 = bundles.iter().find(|b| b["id"] == "b2").expect("b2");
    let b3 = bundles.iter().find(|b| b["id"] == "b3").expect("b3");
    assert_eq!(b2["route"].as_array().unwrap().len(), 1);
    assert_eq!(b3["route"].as_array().unwrap().len(), 2);
    assert!(
        h["wires"]
            .as_array()
            .unwrap()
            .iter()
            .all(|w| w["via"].is_null() || w["via"].as_array().unwrap().is_empty())
    );
}
