//! Bucket 2 hardening regression tests: fingerprinted finding acceptances,
//! restore-harness validation, board DNP/PCB-mismatch/ambiguous-net safety findings,
//! covering/cable catalog checks, harness-bound suggestions, and change review coverage.

mod common;

use common::{case, document};
use prism_systems::changes;
use prism_systems::ops;
use prism_systems::sources::{HarnessFacts, Part, Sources, board_key};
use serde_json::{Value, json};

fn view(doc: &Value, sources: &Sources) -> Value {
    json!(prism_systems::view(&document(doc), sources))
}

#[test]
fn fingerprinted_acceptance_reopens_when_underlying_faults_change() {
    let (doc_val, mut sources, _) = case("aligned");
    // Rename pin A01 on top/J1 so mate.net-name-differs fires.
    let doc = document(&doc_val);
    let top_key = board_key(&doc.occurrence("top").unwrap().source);
    let board = sources.boards.get_mut(&top_key).expect("top board");
    let si = board.system_interface.as_mut().expect("si");
    let j1 = si
        .components
        .iter_mut()
        .find(|c| c.reference == json!("J1"))
        .unwrap();
    j1.pins[0].nets = Some(vec!["/RENAMED_1".into()]);
    j1.pins[0].pcb_nets = Some(vec!["/RENAMED_1".into()]);

    let v1 = view(&doc_val, &sources);
    let f1 = v1["findings"]
        .as_array()
        .unwrap()
        .iter()
        .find(|f| f["key"] == "mate.net-name-differs:m1")
        .expect("mate.net-name-differs");
    let fp1 = f1["fingerprint"].as_str().expect("fingerprint").to_owned();

    // Accept the finding with sources (captures fingerprint automatically).
    let accepted_doc = ops::apply_checked(
        &doc,
        &[json!({
            "op": "accept-finding",
            "key": "mate.net-name-differs:m1",
            "note": "intentional rename on A01"
        })],
        "ee",
        "2026-12-07T00:00:00Z",
        None,
        Some(&sources),
    )
    .expect("accepted");
    assert_eq!(
        accepted_doc.accepted_findings[0].fingerprint.as_deref(),
        Some(fp1.as_str())
    );

    let v2 = json!(prism_systems::view(&accepted_doc, &sources));
    let f2 = v2["findings"]
        .as_array()
        .unwrap()
        .iter()
        .find(|f| f["key"] == "mate.net-name-differs:m1")
        .unwrap();
    assert!(f2["accepted"].is_object(), "same payload remains accepted");

    // Now a second pin shorts / changes on a new board revision: acceptance must reopen!
    let j1 = sources
        .boards
        .get_mut(&top_key)
        .unwrap()
        .system_interface
        .as_mut()
        .unwrap()
        .components
        .iter_mut()
        .find(|c| c.reference == json!("J1"))
        .unwrap();
    j1.pins[1].nets = Some(vec!["/+5V_SHORT".into()]);
    j1.pins[1].pcb_nets = Some(vec!["/+5V_SHORT".into()]);

    let v3 = json!(prism_systems::view(&accepted_doc, &sources));
    let f3 = v3["findings"]
        .as_array()
        .unwrap()
        .iter()
        .find(|f| f["key"] == "mate.net-name-differs:m1")
        .unwrap();
    assert!(
        f3["accepted"].is_null(),
        "stale acceptance must reopen when failing pin set changes"
    );
    assert_ne!(f3["fingerprint"].as_str(), Some(fp1.as_str()));
}

#[test]
fn board_dnp_pcb_mismatch_and_ambiguous_net_raise_errors() {
    let (doc_val, mut sources, _) = case("aligned");
    let doc = document(&doc_val);
    let base_key = board_key(&doc.occurrence("base").unwrap().source);
    let j1 = sources
        .boards
        .get_mut(&base_key)
        .unwrap()
        .system_interface
        .as_mut()
        .unwrap()
        .components
        .iter_mut()
        .find(|c| c.reference == json!("J1"))
        .unwrap();
    j1.dnp = true;
    j1.pins[0].nets = Some(vec!["/NET_A".into(), "/NET_B".into()]);
    j1.pins[1].pcb_nets = Some(vec!["/WRONG_PCB_NET".into()]);

    let v = view(&doc_val, &sources);
    let findings = v["findings"].as_array().unwrap();
    for code in [
        "conn.dnp-used",
        "board.pin-net-ambiguous",
        "board.pcb-net-mismatch",
    ] {
        let found = findings
            .iter()
            .find(|f| f["code"] == code)
            .unwrap_or_else(|| panic!("missing {code} in {findings:?}"));
        assert_eq!(found["severity"], "error");
    }
}

#[test]
fn restore_harness_rejects_cycles_duplicate_cavities_and_bad_subports() {
    let (doc_val, _, _) = case("aligned");
    let doc = ops::apply(
        &document(&doc_val),
        &[
            json!({ "op": "disconnect", "id": "m1" }),
            json!({ "op": "add-harness", "id": "h1", "name": "H1" }),
            json!({ "op": "add-harness-end", "harness": "h1", "id": "e1", "occ": "base", "conn": "J1" }),
            json!({ "op": "add-harness-end", "harness": "h1", "id": "e2", "occ": "top", "conn": "J1" }),
        ],
        "ee",
        "2026-12-07T00:00:00Z",
    )
    .unwrap();

    // Bundle cycle (e1-n1, n1-e2, e2-e1) must be refused.
    let cyclic = json!({
        "id": "h1", "name": "H1",
        "ends": [
            { "id": "e1", "occ": "base", "conn": "J1" },
            { "id": "e2", "occ": "top", "conn": "J1" }
        ],
        "nodes": [{ "id": "n1", "kind": "breakout", "name": "B1" }],
        "bundles": [
            { "id": "b1", "a": "e1", "b": "n1" },
            { "id": "b2", "a": "n1", "b": "e2" },
            { "id": "b3", "a": "e2", "b": "e1" }
        ]
    });
    let err = ops::apply(
        &doc,
        &[json!({ "op": "restore-harness", "harness": "h1", "snapshot": cyclic })],
        "ee",
        "2026-12-07T00:00:00Z",
    )
    .unwrap_err();
    assert_eq!(err.reason, "cycle");

    // Duplicate cavity across two wires must be refused.
    let dup_cavity = json!({
        "id": "h1", "name": "H1",
        "ends": [
            { "id": "e1", "occ": "base", "conn": "J1" },
            { "id": "e2", "occ": "top", "conn": "J1" }
        ],
        "wires": [
            { "id": "w1", "a": { "end": "e1", "cavity": "A01" }, "b": { "end": "e2", "cavity": "A01" } },
            { "id": "w2", "a": { "end": "e1", "cavity": "A01" }, "b": { "end": "e2", "cavity": "A02" } }
        ]
    });
    let err = ops::apply(
        &doc,
        &[json!({ "op": "restore-harness", "harness": "h1", "snapshot": dup_cavity })],
        "ee",
        "2026-12-07T00:00:00Z",
    )
    .unwrap_err();
    assert_eq!(err.reason, "cavity-taken");

    // Missing subport reference must be refused.
    let bad_subport = json!({
        "id": "h1", "name": "H1",
        "ends": [
            { "id": "e1", "occ": "base", "conn": "J1", "subport": "sp-gone" }
        ]
    });
    let err = ops::apply(
        &doc,
        &[json!({ "op": "restore-harness", "harness": "h1", "snapshot": bad_subport })],
        "ee",
        "2026-12-07T00:00:00Z",
    )
    .unwrap_err();
    assert_eq!(err.reason, "not-found");
}

fn catalog_harness_part(id: &str, mpn: &str, harness: HarnessFacts) -> Part {
    Part {
        component_id: id.into(),
        mpn: mpn.into(),
        name: None,
        manufacturer: None,
        connector: false,
        mount: None,
        datum: None,
        datum_error: None,
        footprint_datums: Default::default(),
        harness: Some(harness),
    }
}

#[test]
fn harness_bound_connectors_are_not_suggested_for_b2b_and_catalog_checks_fire() {
    let (doc_val, mut sources, _) = case("aligned");
    sources.catalog.parts.insert(
        "sleeve-tight".into(),
        catalog_harness_part(
            "c_slv",
            "SLEEVE-TIGHT",
            HarnessFacts {
                role: Some("sleeve".into()),
                diameter_min_mm: Some(0.5),
                diameter_max_mm: Some(1.0),
                ..HarnessFacts::default()
            },
        ),
    );
    sources.catalog.parts.insert(
        "cable-2c-unshielded".into(),
        catalog_harness_part(
            "c_cbl",
            "CABLE-2C-UNSHIELDED",
            HarnessFacts {
                role: Some("cable".into()),
                conductors: Some(2),
                od_mm: Some(4.0),
                shielded: Some(false),
                ..HarnessFacts::default()
            },
        ),
    );
    sources.catalog.parts.insert(
        "contact-26".into(),
        catalog_harness_part(
            "c_cnt",
            "CONTACT-26",
            HarnessFacts {
                role: Some("contact".into()),
                gauge_min_awg: Some("24".into()),
                gauge_max_awg: Some("28".into()),
                ..HarnessFacts::default()
            },
        ),
    );

    let doc = ops::apply(
        &document(&doc_val),
        &[
            json!({ "op": "disconnect", "id": "m1" }),
            json!({ "op": "add-harness", "id": "h1", "name": "H1", "defaults": { "awg": 22, "spec": { "wallMm": 0.2 } } }),
            json!({ "op": "add-harness-end", "harness": "h1", "id": "e1", "occ": "base", "conn": "J1" }),
            json!({ "op": "add-harness-end", "harness": "h1", "id": "e2", "occ": "top", "conn": "J1" }),
            json!({ "op": "set-harness-end-parts", "harness": "h1", "end": "e1", "housing": "H1", "contact": "CONTACT-26" }),
            json!({ "op": "add-bundle", "harness": "h1", "id": "b1", "a": "e1", "b": "e2", "lengthMm": 100 }),
            json!({ "op": "set-bundle-covering", "harness": "h1", "bundle": "b1", "covering": { "kind": "sleeve", "mpn": "SLEEVE-TIGHT" } }),
            json!({ "op": "add-wire", "harness": "h1", "id": "w1", "a": { "end": "e1", "cavity": "A01" }, "b": { "end": "e2", "cavity": "A01" }, "awg": 26 }),
            json!({ "op": "add-wire", "harness": "h1", "id": "w2", "a": { "end": "e1", "cavity": "A02" }, "b": { "end": "e2", "cavity": "A02" }, "awg": 26 }),
            json!({ "op": "add-wire", "harness": "h1", "id": "w3", "a": { "end": "e1", "cavity": "A03" }, "b": { "end": "e2", "cavity": "A03" }, "awg": 26 }),
            // Shield drain wire terminated at backshell with heavy gauge must NOT trigger gauge-out-of-range.
            json!({ "op": "add-wire", "harness": "h1", "id": "w4", "a": { "end": "e1", "termination": "backshell" }, "b": { "end": "e2", "termination": "open" }, "awg": 18 }),
            json!({ "op": "make-cable", "harness": "h1", "id": "cb1", "name": "CB1", "wires": ["w1", "w2", "w3"], "jacket": true, "shield": true, "mpn": "CABLE-2C-UNSHIELDED" }),
        ],
        "ee",
        "2026-12-07T00:00:00Z",
    )
    .unwrap();

    let v = json!(prism_systems::view(&doc, &sources));
    // Harness-bound J1 connectors must NOT be suggested as free B2B mates.
    assert!(
        v["suggestions"].as_array().unwrap().is_empty(),
        "bound harness connectors must not appear in B2B suggestions"
    );
    let codes: Vec<&str> = v["findings"]
        .as_array()
        .unwrap()
        .iter()
        .map(|f| f["code"].as_str().unwrap())
        .collect();
    assert!(codes.contains(&"harness.covering-fit"), "{codes:?}");
    assert!(
        codes.contains(&"harness.cable-conductors-exceeded"),
        "{codes:?}"
    );
    assert!(codes.contains(&"harness.cable-unshielded"), "{codes:?}");
    assert!(
        !codes.contains(&"harness.gauge-out-of-range"),
        "backshell/open drain wire must not trigger cavity contact gauge error: {codes:?}"
    );
}

#[test]
fn changes_review_reports_affected_harnesses_and_connector_placement_moves() {
    let (doc_val, mut sources, _) = case("aligned");
    let base_src = document(&doc_val)
        .occurrence("base")
        .unwrap()
        .source
        .clone();
    let base_proj = base_src.project_id.clone().unwrap();
    let base_a = sources.boards.get(&board_key(&base_src)).unwrap().clone();
    let mut base_c = base_a;
    let j1 = base_c
        .system_interface
        .as_mut()
        .unwrap()
        .components
        .iter_mut()
        .find(|c| c.reference == json!("J1"))
        .unwrap();
    j1.geometry.as_mut().unwrap().position_mm[0] += 5.0;
    j1.pins[0].pin_types = Some(vec!["output".into()]);
    sources
        .boards
        .insert(format!("{base_proj}@ccccccc"), base_c);
    sources.tips.insert(base_proj, "ccccccc".into());

    let doc = ops::apply(
        &document(&doc_val),
        &[
            json!({ "op": "set-follow", "id": "base", "follow": true }),
            json!({ "op": "disconnect", "id": "m1" }),
            json!({ "op": "add-harness", "id": "h1", "name": "H1" }),
            json!({ "op": "add-harness-end", "harness": "h1", "id": "e1", "occ": "base", "conn": "J1" }),
        ],
        "ee",
        "2026-12-07T00:00:00Z",
    )
    .unwrap();

    let review = json!(changes::review(&doc, &sources, Some("base")));
    let item = &review[0];
    assert_eq!(item["harnesses"], json!(["h1"]));
    let j1_diff = &item["interface"]["connectorsChanged"][0];
    assert_eq!(j1_diff["datumMoved"], true);
    assert_eq!(j1_diff["pinTypesChanged"].as_array().unwrap().len(), 1);
}
