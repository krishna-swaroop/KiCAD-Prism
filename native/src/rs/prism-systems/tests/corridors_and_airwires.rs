//! Phase 3: 3D airwire anchors on logical connections and emergent pathway corridors + EMC checks.

mod common;

use common::{case, document};
use prism_systems::ops;
use prism_systems::sources::Sources;
use serde_json::{Value, json};

fn apply(doc: &Value, sources: &Sources, batch: Value) -> Value {
    let doc = document(doc);
    let out = ops::apply_checked(
        &doc,
        batch.as_array().unwrap(),
        "ana",
        "2026-12-08T00:00:00Z",
        None,
        Some(sources),
    )
    .expect("batch applies cleanly");
    json!(out)
}

#[test]
fn logical_connections_expose_3d_airwire_anchors_and_corridors_flag_emc_conflicts() {
    let (base_doc, sources, _) = case("aligned");
    let occ_a = base_doc["connections"][0]["a"]["occ"]
        .as_str()
        .unwrap()
        .to_owned();
    let conn_a = base_doc["connections"][0]["a"]["conn"]
        .as_str()
        .unwrap()
        .to_owned();
    let occ_b = base_doc["connections"][0]["b"]["occ"]
        .as_str()
        .unwrap()
        .to_owned();
    let conn_b = base_doc["connections"][0]["b"]["conn"]
        .as_str()
        .unwrap()
        .to_owned();

    // Place both occurrences, create two sub-port logical links (Power & RF), and add a shared pathway.
    let doc = apply(
        &base_doc,
        &sources,
        json!([
            { "op": "disconnect", "id": "m1" },
            { "op": "set-pose", "id": occ_b, "pose": { "x": 120.0, "y": 0.0, "z": 0.0, "rx": 0.0, "ry": 0.0, "rz": 0.0 } },
            { "op": "add-subport", "id": "a-pwr", "occ": occ_a, "conn": conn_a, "name": "PWR", "pins": ["A01", "A02"] },
            { "op": "add-subport", "id": "a-rf", "occ": occ_a, "conn": conn_a, "name": "RF", "pins": ["A03", "A04"] },
            { "op": "add-subport", "id": "b-pwr", "occ": occ_b, "conn": conn_b, "name": "PWR", "pins": ["A01", "A02"] },
            { "op": "add-subport", "id": "b-rf", "occ": occ_b, "conn": conn_b, "name": "RF", "pins": ["A03", "A04"] },
            {
                "op": "connect", "id": "l-pwr", "kind": "logical",
                "a": { "occ": occ_a, "conn": conn_a, "subport": "a-pwr" },
                "b": { "occ": occ_b, "conn": conn_b, "subport": "b-pwr" },
                "requirements": { "signalClass": "28V", "emcClass": "Power" }
            },
            {
                "op": "connect", "id": "l-rf", "kind": "logical",
                "a": { "occ": occ_a, "conn": conn_a, "subport": "a-rf" },
                "b": { "occ": occ_b, "conn": conn_b, "subport": "b-rf" },
                "requirements": { "signalClass": "S-Band", "emcClass": "RF" }
            },
            {
                "op": "add-pathway", "id": "p-spine", "name": "Main Spine",
                "points": [{ "x": 20.0, "y": 25.0, "z": 10.0 }, { "x": 100.0, "y": 25.0, "z": 10.0 }]
            }
        ]),
    );

    let view = prism_systems::view(&document(&doc), &sources);
    let l_pwr = view.connections.iter().find(|c| c.id == "l-pwr").unwrap();
    let alloc = l_pwr.allocation.as_ref().unwrap();
    assert!(alloc.point_a_mm.is_some());
    assert!(alloc.point_b_mm.is_some());

    // Realize both logical links into harnesses routed along the shared spine pathway.
    let pwr_p0 = (&l_pwr.pins[0].a.number, &l_pwr.pins[0].b.number);
    let l_rf = view.connections.iter().find(|c| c.id == "l-rf").unwrap();
    let rf_p0 = (&l_rf.pins[0].a.number, &l_rf.pins[0].b.number);

    let doc2 = apply(
        &doc,
        &sources,
        json!([
            { "op": "add-harness", "id": "h-pwr", "name": "Power" },
            { "op": "add-harness-end", "harness": "h-pwr", "id": "e1", "occ": occ_a, "conn": conn_a, "subport": "a-pwr" },
            { "op": "add-harness-end", "harness": "h-pwr", "id": "e2", "occ": occ_b, "conn": conn_b, "subport": "b-pwr" },
            { "op": "add-bundle", "harness": "h-pwr", "id": "b1", "a": "e1", "b": "e2" },
            { "op": "set-bundle-route", "harness": "h-pwr", "bundle": "b1", "route": [{ "x": 30.0, "y": 25.0, "z": 10.0 }, { "x": 90.0, "y": 25.0, "z": 10.0 }] },
            { "op": "add-wire", "harness": "h-pwr", "id": "w1", "a": { "end": "e1", "cavity": pwr_p0.0 }, "b": { "end": "e2", "cavity": pwr_p0.1 } },
            { "op": "add-harness", "id": "h-rf", "name": "RF" },
            { "op": "add-harness-end", "harness": "h-rf", "id": "e1", "occ": occ_a, "conn": conn_a, "subport": "a-rf" },
            { "op": "add-harness-end", "harness": "h-rf", "id": "e2", "occ": occ_b, "conn": conn_b, "subport": "b-rf" },
            { "op": "add-bundle", "harness": "h-rf", "id": "b1", "a": "e1", "b": "e2" },
            { "op": "set-bundle-route", "harness": "h-rf", "bundle": "b1", "route": [{ "x": 30.0, "y": 26.0, "z": 10.0 }, { "x": 90.0, "y": 26.0, "z": 10.0 }] },
            { "op": "add-wire", "harness": "h-rf", "id": "w1", "a": { "end": "e1", "cavity": rf_p0.0 }, "b": { "end": "e2", "cavity": rf_p0.1 } }
        ]),
    );

    let view2 = prism_systems::view(&document(&doc2), &sources);
    assert_eq!(view2.corridors.len(), 1);
    let corridor = &view2.corridors[0];
    assert_eq!(corridor.pathway_id, "p-spine");
    assert_eq!(corridor.bundle_ids, vec!["h-pwr/b1", "h-rf/b1"]);
    assert!(corridor.combined_od_mm > 4.0);
    assert!(corridor.emc_conflict.is_some());
    assert!(
        view2
            .findings
            .iter()
            .any(|f| f.code == "harness.emc-corouting")
    );
}
