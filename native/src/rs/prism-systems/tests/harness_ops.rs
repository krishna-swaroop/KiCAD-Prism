//! P2-01: harness ops (PHASE2-DESIGN §3).

use prism_systems::document::Document;
use prism_systems::ops;
use serde_json::{Value, json};

fn apply(doc: &Value, batch: Value) -> Result<Value, ops::Refusal> {
    let doc: Document = serde_json::from_value(doc.clone()).unwrap();
    ops::apply(
        &doc,
        batch.as_array().unwrap(),
        "ana",
        "2026-12-04T00:00:00Z",
    )
    .map(|d| json!(d))
}

fn ok(doc: &Value, batch: Value) -> Value {
    apply(doc, batch).unwrap_or_else(|r| panic!("refused: {r:?}"))
}

fn refused(doc: &Value, batch: Value) -> String {
    apply(doc, batch).expect_err("refused").reason
}

/// Two boards and a harness with an end on each, a breakout and two bundles.
fn base() -> Value {
    ok(
        &json!({}),
        json!([
            { "op": "add-occurrence", "id": "a", "kind": "board", "name": "A",
              "source": { "projectId": "pa", "commit": "abcdef0" } },
            { "op": "add-occurrence", "id": "b", "kind": "board", "name": "B",
              "source": { "projectId": "pb", "commit": "abcdef0" } },
            { "op": "add-harness", "id": "h1", "name": "A to B", "defaults": { "awg": 26 } },
            { "op": "add-harness-end", "harness": "h1", "id": "e1", "occ": "a", "conn": "J1" },
            { "op": "add-harness-end", "harness": "h1", "id": "e2", "occ": "b", "conn": "P1" },
            { "op": "add-harness-node", "harness": "h1", "id": "n1", "kind": "breakout", "name": "B1" },
            { "op": "add-bundle", "harness": "h1", "id": "b1", "a": "e1", "b": "n1", "lengthMm": 100 },
            { "op": "add-bundle", "harness": "h1", "id": "b2", "a": "n1", "b": "e2", "lengthMm": 50.5 },
            { "op": "add-wire", "harness": "h1", "id": "w1",
              "a": { "end": "e1", "cavity": "1" }, "b": { "end": "e2", "cavity": 3 } },
            { "op": "add-wire", "harness": "h1", "id": "w2",
              "a": { "end": "e1", "cavity": "2" }, "b": { "end": "e2", "cavity": "4" },
              "awg": 24, "colour": { "base": "white", "stripe": "orange" } },
        ]),
    )
}

#[test]
fn a_harness_holds_ends_nodes_bundles_and_wires() {
    let doc = base();
    let h = &doc["harnesses"][0];
    assert_eq!(h["defaults"], json!({ "awg": 26 }));
    assert_eq!(
        h["ends"][1],
        json!({ "id": "e2", "occ": "b", "conn": "P1" })
    );
    assert_eq!(h["bundles"][1]["lengthMm"], 50.5);
    assert_eq!(
        h["wires"][0],
        json!({ "id": "w1", "a": { "end": "e1", "cavity": "1" },
                "b": { "end": "e2", "cavity": "3" }, "awg": 26 })
    );
    assert_eq!(
        h["wires"][1]["colour"],
        json!({ "base": "white", "stripe": "orange" })
    );
}

#[test]
fn a_document_without_harnesses_does_not_carry_the_group() {
    let doc = ok(
        &base(),
        json!([{ "op": "remove-harness", "harness": "h1" }]),
    );
    assert!(doc.get("harnesses").is_none());
    assert!(doc["retiredIds"].as_array().unwrap().contains(&json!("h1")));
    assert_eq!(
        refused(
            &doc,
            json!([{ "op": "add-harness", "id": "h1", "name": "again" }])
        ),
        "id-retired"
    );
}

#[test]
fn bundles_form_a_tree() {
    let doc = base();
    assert_eq!(
        refused(
            &doc,
            json!([{ "op": "add-bundle", "harness": "h1", "id": "b3", "a": "e1", "b": "e2" }])
        ),
        "cycle"
    );
    assert_eq!(
        refused(
            &doc,
            json!([{ "op": "add-bundle", "harness": "h1", "id": "b3", "a": "e1", "b": "zz" }])
        ),
        "unknown-point"
    );
}

#[test]
fn a_cavity_takes_one_wire() {
    let doc = base();
    let again = json!([{ "op": "add-wire", "harness": "h1", "id": "w3",
                         "a": { "end": "e1", "cavity": "1" }, "b": { "end": "e2", "cavity": "9" } }]);
    assert_eq!(refused(&doc, again), "cavity-taken");
    let unknown = json!([{ "op": "add-wire", "harness": "h1", "id": "w3",
                           "a": { "end": "e9", "cavity": "1" }, "b": { "end": "e2", "cavity": "9" } }]);
    assert_eq!(refused(&doc, unknown), "unknown-end");
}

#[test]
fn a_connector_ends_one_harness_and_is_not_also_mated() {
    let doc = base();
    let twice = json!([
        { "op": "add-harness", "id": "h2", "name": "other" },
        { "op": "add-harness-end", "harness": "h2", "id": "e1", "occ": "a", "conn": "J1" },
    ]);
    assert_eq!(refused(&doc, twice), "conn-used");
    let mated = ok(
        &doc,
        json!([{ "op": "connect", "id": "m1", "kind": "b2b",
                                  "a": { "occ": "a", "conn": "J9" }, "b": { "occ": "b", "conn": "J9" } }]),
    );
    let end =
        json!([{ "op": "add-harness-end", "harness": "h1", "id": "e3", "occ": "a", "conn": "J9" }]);
    assert_eq!(refused(&mated, end), "conn-used");
}

#[test]
fn an_occurrence_with_a_harness_end_is_in_use() {
    let doc = base();
    let refusal = apply(&doc, json!([{ "op": "remove-occurrence", "id": "a" }])).unwrap_err();
    assert_eq!(refusal.reason, "in-use");
    assert!(refusal.detail.contains("h1/e1"), "{}", refusal.detail);
}

#[test]
fn a_patch_split_gives_each_crossing_wire_a_cavity() {
    let doc = ok(
        &base(),
        json!([{ "op": "split-bundle", "harness": "h1", "bundle": "b2",
                 "node": { "id": "pc1", "kind": "patch", "name": "PC1" }, "ids": ["b3", "b4"] }]),
    );
    let h = &doc["harnesses"][0];
    assert_eq!(
        h["nodes"][1],
        json!({ "id": "pc1", "kind": "patch", "name": "PC1", "ways": 2 })
    );
    assert_eq!(
        h["wires"][0]["via"],
        json!([{ "node": "pc1", "cavity": "1" }])
    );
    assert_eq!(
        h["wires"][1]["via"],
        json!([{ "node": "pc1", "cavity": "2" }])
    );
    let ids: Vec<&str> = h["bundles"]
        .as_array()
        .unwrap()
        .iter()
        .map(|b| b["id"].as_str().unwrap())
        .collect();
    assert_eq!(ids, ["b1", "b3", "b4"]);
    assert!(h["retiredIds"].as_array().unwrap().contains(&json!("b2")));
    assert_eq!(
        refused(
            &doc,
            json!([{ "op": "set-harness-node", "harness": "h1", "node": "pc1", "ways": 1 }])
        ),
        "patch-full"
    );
}

#[test]
fn removing_a_breakout_on_two_bundles_joins_them() {
    let doc = ok(
        &base(),
        json!([{ "op": "remove-harness-node", "harness": "h1", "node": "n1" }]),
    );
    let h = &doc["harnesses"][0];
    assert_eq!(
        h["bundles"],
        json!([{ "id": "b1", "a": "e1", "b": "e2", "lengthMm": 150.5 }])
    );
    assert_eq!(h["nodes"], json!([]));
}

#[test]
fn parts_twists_and_layout() {
    let doc = ok(
        &base(),
        json!([
            { "op": "set-harness-end-parts", "harness": "h1", "end": "e2", "housing": "HOUSING-1", "contact": "CONTACT-1" },
            { "op": "make-cable", "harness": "h1", "wires": ["w1", "w2"], "name": "TP1" },
            { "op": "set-layout", "items": { "h1/e1": { "x": 10, "y": 20 }, "h1": { "x": 1, "y": 2 } } },
            { "op": "set-harness-end-parts", "harness": "h1", "end": "e2", "contact": null },
        ]),
    );
    let h = &doc["harnesses"][0];
    assert_eq!(h["ends"][1]["housing"], "HOUSING-1");
    assert!(h["ends"][1].get("contact").is_none());
    assert_eq!(
        h["wires"][1]["cable"],
        json!({ "cable": "cb1", "core": "2" })
    );
    assert_eq!(
        h["cables"],
        json!([{ "id": "cb1", "name": "TP1", "jacket": false, "shield": false }])
    );
    assert_eq!(doc["layout"]["h1/e1"], json!({ "x": 10, "y": 20 }));
    assert_eq!(
        refused(
            &doc,
            json!([{ "op": "set-layout", "items": { "h1/zz": { "x": 0 } } }])
        ),
        "not-found"
    );
    let gone = ok(
        &doc,
        json!([{ "op": "remove-wire", "harness": "h1", "id": "w1" },
                                { "op": "remove-wire", "harness": "h1", "id": "w2" },
                                { "op": "remove-bundle", "harness": "h1", "bundle": "b1" },
                                { "op": "remove-harness-end", "harness": "h1", "end": "e1" }]),
    );
    assert!(gone["layout"].get("h1/e1").is_none());
    assert_eq!(
        refused(
            &gone,
            json!([{ "op": "add-harness-end", "harness": "h1", "id": "e1", "occ": "a", "conn": "J1" }])
        ),
        "id-retired"
    );
}

#[test]
fn field_checks() {
    let doc = base();
    for (op, reason) in [
        (
            json!({ "op": "add-wire", "harness": "h1", "id": "w9", "a": { "end": "e1", "cavity": "7" },
                 "b": { "end": "e2", "cavity": "7" }, "awg": 99 }),
            "invalid",
        ),
        (
            json!({ "op": "set-bundle", "harness": "h1", "bundle": "b1", "lengthMm": -1 }),
            "invalid",
        ),
        (
            json!({ "op": "add-harness-node", "harness": "h1", "id": "n9", "kind": "breakout", "name": "X", "ways": 4 }),
            "invalid",
        ),
        (
            json!({ "op": "set-harness-node", "harness": "h1", "node": "n1", "plug": "P" }),
            "not-a-patch",
        ),
        (
            json!({ "op": "add-harness-end", "harness": "zz", "id": "e9", "occ": "a", "conn": "J2" }),
            "unknown-harness",
        ),
        (
            json!({ "op": "remove-harness-end", "harness": "h1", "end": "e1" }),
            "in-use",
        ),
        (
            json!({ "op": "make-cable", "harness": "h1", "wires": ["w1"] }),
            "invalid",
        ),
    ] {
        assert_eq!(refused(&doc, json!([op.clone()])), reason, "{op}");
    }
}

#[test]
fn cable_ops_guard_cores_and_the_shield() {
    let doc = ok(
        &base(),
        json!([{ "op": "make-cable", "harness": "h1", "id": "cb1", "name": "CB1", "wires": ["w1"], "jacket": true }]),
    );
    for (op, reason) in [
        (
            json!({ "op": "set-wire-cable", "harness": "h1", "wire": "w2", "cable": "cb1", "core": "S" }),
            "invalid",
        ),
        (
            json!({ "op": "set-wire-cable", "harness": "h1", "wire": "w2", "cable": "cb1", "core": "1" }),
            "core-taken",
        ),
        (
            json!({ "op": "set-wire-cable", "harness": "h1", "wire": "w2", "cable": "cb1", "core": "01" }),
            "invalid",
        ),
        (
            json!({ "op": "set-cable", "harness": "h1", "cable": "zz" }),
            "unknown-cable",
        ),
    ] {
        assert_eq!(refused(&doc, json!([op.clone()])), reason, "{op}");
    }
    let shielded = ok(
        &doc,
        json!([
            { "op": "set-cable", "harness": "h1", "cable": "cb1", "shield": true, "mpn": "CABLE-1" },
            { "op": "set-wire-cable", "harness": "h1", "wire": "w2", "cable": "cb1", "core": "S" },
        ]),
    );
    assert_eq!(
        refused(
            &shielded,
            json!([{ "op": "set-cable", "harness": "h1", "cable": "cb1", "shield": false }])
        ),
        "shield-wired"
    );
    let gone = ok(
        &shielded,
        json!([{ "op": "remove-cable", "harness": "h1", "cable": "cb1" }]),
    );
    let h = &gone["harnesses"][0];
    assert!(h.get("cables").is_none());
    assert!(h["wires"][1].get("cable").is_none());
    assert_eq!(
        refused(
            &gone,
            json!([{ "op": "make-cable", "harness": "h1", "id": "cb1", "wires": ["w1", "w2"] }])
        ),
        "id-retired"
    );
}

/// [`base`] with w1 cut at a splice on n1's bundle: e1.1 → s1 → e2.3.
fn spliced() -> Value {
    ok(
        &base(),
        json!([
            { "op": "add-harness-node", "harness": "h1", "id": "s1", "kind": "splice", "name": "SP1" },
            { "op": "add-bundle", "harness": "h1", "id": "b3", "a": "n1", "b": "s1" },
            { "op": "set-wire", "harness": "h1", "id": "w1", "b": { "end": "s1" } },
            { "op": "add-wire", "harness": "h1", "id": "w3", "a": { "end": "s1" }, "b": { "end": "e2", "cavity": "3" } },
            { "op": "set-harness-node", "harness": "h1", "node": "s1", "mpn": "SPLICE-1" },
        ]),
    )
}

#[test]
fn wires_meet_at_a_splice_and_removing_it_merges_two() {
    let doc = spliced();
    let h = &doc["harnesses"][0];
    assert_eq!(h["wires"][0]["b"], json!({ "end": "s1" }));
    assert_eq!(h["nodes"][1]["mpn"], "SPLICE-1");
    for (op, reason) in [
        (
            json!({ "op": "add-wire", "harness": "h1", "id": "w4", "a": { "end": "s1", "cavity": "1" },
                 "b": { "end": "e2", "cavity": "5" } }),
            "invalid",
        ),
        (
            json!({ "op": "set-harness-node", "harness": "h1", "node": "n1", "mpn": "X" }),
            "not-a-splice",
        ),
    ] {
        assert_eq!(refused(&doc, json!([op.clone()])), reason, "{op}");
    }
    let merged = ok(
        &doc,
        json!([{ "op": "remove-harness-node", "harness": "h1", "node": "s1" }]),
    );
    let h = &merged["harnesses"][0];
    assert_eq!(h["wires"][0]["b"], json!({ "end": "e2", "cavity": "3" }));
    assert_eq!(h["wires"].as_array().unwrap().len(), 2);
    assert!(
        h["retiredIds"]
            .as_array()
            .unwrap()
            .iter()
            .any(|r| r == "w3")
    );

    let three = ok(
        &doc,
        json!([{ "op": "add-wire", "harness": "h1", "id": "w4", "a": { "end": "s1" },
                                  "b": { "end": "e2", "cavity": "5" } }]),
    );
    assert_eq!(
        refused(
            &three,
            json!([{ "op": "remove-harness-node", "harness": "h1", "node": "s1" }])
        ),
        "in-use"
    );
}

#[test]
fn accessory_contact_and_covering_ops_check_their_fields() {
    let doc = ok(
        &base(),
        json!([
            { "op": "set-end-accessory", "harness": "h1", "end": "e1", "kind": "lock", "mpn": "L-1" },
            { "op": "set-end-accessory", "harness": "h1", "end": "e1", "kind": "boot", "mpn": "B-1", "qty": 2 },
            { "op": "set-end-accessory", "harness": "h1", "end": "e1", "kind": "boot", "mpn": "B-2" },
            { "op": "set-cavity-contact", "harness": "h1", "end": "e1", "cavity": "1", "contact": "C-1" },
            { "op": "set-bundle-covering", "harness": "h1", "bundle": "b1", "covering": { "kind": "heat-shrink" } },
        ]),
    );
    let e1 = &doc["harnesses"][0]["ends"][0];
    assert_eq!(
        e1["accessories"],
        json!([{ "kind": "boot", "mpn": "B-2" }, { "kind": "lock", "mpn": "L-1" }])
    );
    assert_eq!(e1["contacts"], json!({ "1": "C-1" }));
    assert_eq!(
        doc["harnesses"][0]["bundles"][0]["covering"],
        json!({ "kind": "heat-shrink" })
    );
    for op in [
        json!({ "op": "set-end-accessory", "harness": "h1", "end": "e1", "kind": "gasket", "mpn": "X" }),
        json!({ "op": "set-end-accessory", "harness": "h1", "end": "e1", "kind": "cavity-plug", "mpn": "X", "qty": 3 }),
        json!({ "op": "set-end-accessory", "harness": "h1", "end": "e1", "kind": "boot", "mpn": "X", "qty": 0 }),
        json!({ "op": "set-end-accessory", "harness": "h1", "end": "e1", "kind": "boot" }),
        json!({ "op": "set-cavity-contact", "harness": "h1", "end": "e1", "cavity": "1" }),
        json!({ "op": "set-bundle-covering", "harness": "h1", "bundle": "b1", "covering": { "kind": "foil" } }),
    ] {
        assert_eq!(refused(&doc, json!([op.clone()])), "invalid", "{op}");
    }
    let cleared = ok(
        &doc,
        json!([
            { "op": "set-end-accessory", "harness": "h1", "end": "e1", "kind": "boot", "mpn": null },
            { "op": "set-cavity-contact", "harness": "h1", "end": "e1", "cavity": "1", "contact": null },
            { "op": "set-bundle-covering", "harness": "h1", "bundle": "b1", "covering": null },
            { "op": "set-harness-end-parts", "harness": "h1", "end": "e1", "backshell": "BS-9" },
        ]),
    );
    let h = &cleared["harnesses"][0];
    assert_eq!(
        h["ends"][0]["accessories"],
        json!([{ "kind": "backshell", "mpn": "BS-9" }, { "kind": "lock", "mpn": "L-1" }])
    );
    assert!(h["ends"][0].get("contacts").is_none());
    assert!(h["bundles"][0].get("covering").is_none());
}

#[test]
fn a_wire_end_lands_on_a_backshell_or_stays_open_instead_of_a_cavity() {
    let doc = ok(
        &base(),
        json!([
            { "op": "set-wire", "harness": "h1", "id": "w1", "b": { "end": "e2", "termination": "backshell" } },
            { "op": "set-wire", "harness": "h1", "id": "w2", "b": { "end": "e2", "termination": "backshell" } },
            { "op": "add-wire", "harness": "h1", "id": "w3", "a": { "end": "e1", "termination": "open" },
              "b": { "end": "e2", "cavity": "5" } },
        ]),
    );
    let h = &doc["harnesses"][0];
    assert_eq!(
        h["wires"][0]["b"],
        json!({ "end": "e2", "termination": "backshell" })
    );
    assert_eq!(
        h["wires"][2]["a"],
        json!({ "end": "e1", "termination": "open" })
    );
    let back = ok(
        &doc,
        json!([{ "op": "set-wire", "harness": "h1", "id": "w1", "b": { "end": "e2", "cavity": "3" } }]),
    );
    assert_eq!(
        back["harnesses"][0]["wires"][0]["b"],
        json!({ "end": "e2", "cavity": "3" })
    );
    for end in [
        json!({ "end": "e2", "cavity": "6", "termination": "open" }),
        json!({ "end": "e2", "termination": "shell" }),
    ] {
        let op = json!({ "op": "add-wire", "harness": "h1", "id": "w9", "a": { "end": "e1", "cavity": "9" }, "b": end });
        assert_eq!(refused(&doc, json!([op.clone()])), "invalid", "{op}");
    }
}

#[test]
fn restoring_a_harness_snapshot_undoes_and_redoes_with_its_layout() {
    let before = ok(
        &base(),
        json!([{ "op": "set-layout", "items": { "h1/e1": { "sch": { "x": 10, "y": 20 } } } }]),
    );
    let after = ok(
        &before,
        json!([
            { "op": "remove-wire", "harness": "h1", "id": "w2" },
            { "op": "add-wire", "harness": "h1", "id": "w3", "a": { "end": "e1", "cavity": "5" },
              "b": { "end": "e2", "cavity": "6" } },
            { "op": "set-layout", "items": { "h1/e1": { "sch": { "x": 99, "y": 20 } }, "h1/w3": { "sch": { "points": [] } } } },
        ]),
    );
    let snapshot = |doc: &Value| doc["harnesses"][0].clone();
    let layout = |doc: &Value| {
        let mut m = serde_json::Map::new();
        for (k, v) in doc["layout"].as_object().unwrap() {
            if k.starts_with("h1/") {
                m.insert(k.clone(), v.clone());
            }
        }
        Value::Object(m)
    };
    let undone = ok(
        &after,
        json!([{ "op": "restore-harness", "harness": "h1", "snapshot": snapshot(&before), "layout": layout(&before) }]),
    );
    let h = &undone["harnesses"][0];
    let ids: Vec<&str> = h["wires"]
        .as_array()
        .unwrap()
        .iter()
        .map(|w| w["id"].as_str().unwrap())
        .collect();
    assert_eq!(ids, ["w1", "w2"]);
    assert_eq!(undone["layout"]["h1/e1"]["sch"]["x"], 10);
    assert!(undone["layout"].get("h1/w3").is_none());
    let retired: Vec<&str> = h["retiredIds"]
        .as_array()
        .unwrap()
        .iter()
        .map(|r| r.as_str().unwrap())
        .collect();
    assert!(retired.contains(&"w3") && !retired.contains(&"w2"));
    assert_eq!(
        refused(
            &undone,
            json!([{ "op": "add-wire", "harness": "h1", "id": "w3", "a": { "end": "e1", "cavity": "7" },
                                  "b": { "end": "e2", "cavity": "7" } }])
        ),
        "id-retired"
    );

    let redone = ok(
        &undone,
        json!([{ "op": "restore-harness", "harness": "h1", "snapshot": snapshot(&after), "layout": layout(&after) }]),
    );
    assert_eq!(
        redone["harnesses"][0]["wires"],
        after["harnesses"][0]["wires"]
    );
    assert_eq!(redone["layout"]["h1/e1"]["sch"]["x"], 99);

    let mut other = snapshot(&before);
    other["id"] = json!("h2");
    for (op, reason) in [
        (
            json!({ "op": "restore-harness", "harness": "h1", "snapshot": other }),
            "invalid",
        ),
        (
            json!({ "op": "restore-harness", "harness": "h1", "snapshot": snapshot(&before), "layout": { "h2/e1": {} } }),
            "invalid",
        ),
        (
            json!({ "op": "restore-harness", "harness": "h9", "snapshot": snapshot(&before) }),
            "unknown-harness",
        ),
    ] {
        assert_eq!(refused(&after, json!([op.clone()])), reason, "{op}");
    }
}
