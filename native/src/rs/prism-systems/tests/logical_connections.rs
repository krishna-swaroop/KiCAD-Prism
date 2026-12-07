//! Decoupled logical connections: electrical intent on the Sheet tab without physical harnesses.

mod common;

use common::{case, document};
use prism_systems::ops;
use prism_systems::sources::Sources;
use serde_json::{Value, json};

fn apply(doc: &Value, sources: &Sources, batch: Value) -> Result<Value, ops::Refusal> {
    let doc = document(doc);
    ops::apply_checked(
        &doc,
        batch.as_array().unwrap(),
        "ana",
        "2026-12-08T00:00:00Z",
        None,
        Some(sources),
    )
    .map(|d| json!(d))
}

struct LogicalFixture {
    doc: Value,
    sources: Sources,
    occ_a: String,
    conn_a: String,
    occ_b: String,
    conn_b: String,
}

fn fixture_with_logical_subports() -> LogicalFixture {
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
    let doc = apply(
        &base_doc,
        &sources,
        json!([
            { "op": "disconnect", "id": "m1" },
            { "op": "add-subport", "id": "a-low", "occ": occ_a, "conn": conn_a, "name": "LOW", "pins": ["A01", "A02"] },
            { "op": "add-subport", "id": "a-high", "occ": occ_a, "conn": conn_a, "name": "HIGH", "pins": ["A03", "A04"] },
            { "op": "add-subport", "id": "b-low", "occ": occ_b, "conn": conn_b, "name": "LOW", "pins": ["A01", "A02"] },
            { "op": "add-subport", "id": "b-high", "occ": occ_b, "conn": conn_b, "name": "HIGH", "pins": ["A03", "A04"] },
            {
                "op": "connect",
                "id": "l-low",
                "kind": "logical",
                "a": { "occ": occ_a, "conn": conn_a, "subport": "a-low" },
                "b": { "occ": occ_b, "conn": conn_b, "subport": "b-low" },
                "requirements": { "signalClass": "power", "maxCurrentA": 5.0, "maxDropMv": 100.0, "shielded": true }
            },
            {
                "op": "connect",
                "id": "l-high",
                "kind": "logical",
                "a": { "occ": occ_a, "conn": conn_a, "subport": "a-high" },
                "b": { "occ": occ_b, "conn": conn_b, "subport": "b-high" }
            }
        ]),
    )
    .expect("logical connections apply cleanly");
    LogicalFixture {
        doc,
        sources,
        occ_a,
        conn_a,
        occ_b,
        conn_b,
    }
}

#[test]
fn logical_links_subports_build_system_nets_and_update_requirements() {
    let f = fixture_with_logical_subports();
    let view = prism_systems::view(&document(&f.doc), &f.sources);

    assert!(
        !view
            .findings
            .iter()
            .any(|item| item.code == "mate.conn-reused")
    );
    assert!(!view.nets.is_empty());

    let l_low = view.connections.iter().find(|c| c.id == "l-low").unwrap();
    assert_eq!(l_low.kind, "logical");
    assert_eq!(l_low.status, "mapped");
    assert_eq!(l_low.pins.len(), 2);
    assert_eq!(
        l_low
            .requirements
            .as_ref()
            .and_then(|r| r.signal_class.as_deref()),
        Some("power")
    );
    let alloc = l_low.allocation.as_ref().expect("allocation present");
    assert_eq!(alloc.status, "unallocated");
    assert_eq!(alloc.wired_pins, 0);
    assert_eq!(alloc.total_pins, 2);
    assert!(alloc.estimated_od_mm.unwrap_or(0.0) > 2.0);

    if let Some(placement) = view.placement.as_ref() {
        let b_place = placement
            .occurrences
            .iter()
            .find(|o| o.occ == f.occ_b)
            .unwrap();
        assert_ne!(b_place.source, "mate");
    }

    let doc = apply(
        &f.doc,
        &f.sources,
        json!([{
            "op": "set-connection-requirements",
            "id": "l-high",
            "requirements": { "signalClass": "data", "twistedPair": true }
        }]),
    )
    .unwrap();
    let view2 = prism_systems::view(&document(&doc), &f.sources);
    let l_high = view2.connections.iter().find(|c| c.id == "l-high").unwrap();
    assert_eq!(
        l_high.requirements.as_ref().and_then(|r| r.twisted_pair),
        Some(true)
    );
}

#[test]
fn logical_allocation_progresses_from_partial_to_routed() {
    let f = fixture_with_logical_subports();
    let view = prism_systems::view(&document(&f.doc), &f.sources);
    let l_low = view.connections.iter().find(|c| c.id == "l-low").unwrap();
    let (p0_a, p0_b) = (&l_low.pins[0].a.number, &l_low.pins[0].b.number);
    let (p1_a, p1_b) = (&l_low.pins[1].a.number, &l_low.pins[1].b.number);

    let doc_partial = apply(
        &f.doc,
        &f.sources,
        json!([
            { "op": "add-harness", "id": "h1", "name": "Power" },
            { "op": "add-harness-end", "harness": "h1", "id": "e1", "occ": f.occ_a, "conn": f.conn_a, "subport": "a-low" },
            { "op": "add-harness-end", "harness": "h1", "id": "e2", "occ": f.occ_b, "conn": f.conn_b, "subport": "b-low" },
            { "op": "add-bundle", "harness": "h1", "id": "b1", "a": "e1", "b": "e2" },
            { "op": "add-wire", "harness": "h1", "id": "w1", "a": { "end": "e1", "cavity": p0_a }, "b": { "end": "e2", "cavity": p0_b } }
        ]),
    )
    .unwrap();
    let v1 = prism_systems::view(&document(&doc_partial), &f.sources);
    let a1 = v1
        .connections
        .iter()
        .find(|c| c.id == "l-low")
        .unwrap()
        .allocation
        .as_ref()
        .unwrap();
    assert_eq!(a1.status, "partial");
    assert_eq!(a1.wired_pins, 1);
    assert_eq!(a1.harness_ids, vec!["h1".to_owned()]);

    let doc_routed = apply(
        &doc_partial,
        &f.sources,
        json!([
            { "op": "add-wire", "harness": "h1", "id": "w2", "a": { "end": "e1", "cavity": p1_a }, "b": { "end": "e2", "cavity": p1_b } }
        ]),
    )
    .unwrap();
    let v2 = prism_systems::view(&document(&doc_routed), &f.sources);
    let a2 = v2
        .connections
        .iter()
        .find(|c| c.id == "l-low")
        .unwrap()
        .allocation
        .as_ref()
        .unwrap();
    assert_eq!(a2.status, "routed");
    assert_eq!(a2.wired_pins, 2);
}
