//! The edit reference (`backend/app/systems/ops.json`) says what the engine does: every
//! op is in it, every example applies, and a shape has the fields the engine reads.

mod common;

use common::{case, document};
use prism_systems::document::Document;
use prism_systems::ops;
use serde_json::{Value, json};
use std::collections::BTreeSet;

const NOW: &str = "2026-12-04T00:00:00Z";

fn reference() -> Value {
    serde_json::from_str(include_str!("../../../../../backend/app/systems/ops.json"))
        .expect("the reference is JSON")
}

fn apply(doc: &Document, batch: &Value) -> Result<Document, ops::Refusal> {
    let batch = batch.as_array().expect("a batch");
    ops::apply_checked(doc, batch, "ana", NOW, None, None)
}

/// A system holding everything the examples name.
fn system() -> Document {
    let key = "0".repeat(64);
    let pins = |n: usize| json!({ "name": format!("J{n}"), "pinCount": 4 });
    let batch = json!([
        { "op": "add-occurrence", "id": "carrier", "kind": "board", "name": "Carrier",
          "source": { "projectId": "prj_carrier", "commit": "5ad024e" } },
        { "op": "add-occurrence", "id": "module", "kind": "board", "name": "Module",
          "source": { "projectId": "prj_module", "commit": "5ad024e" } },
        { "op": "add-occurrence", "id": "fan", "kind": "device", "name": "Fan", "connectors": [pins(1), pins(2)] },
        { "op": "add-occurrence", "id": "spare", "kind": "device", "name": "Spare", "connectors": [pins(1)] },
        { "op": "add-subport", "id": "sp1", "occ": "carrier", "conn": "J5", "name": "CAN", "pins": ["1"] },
        { "op": "export", "id": "x1", "name": "Console", "end": { "occ": "carrier", "conn": "J8" } },
        { "op": "connect", "id": "l1", "kind": "link", "mapping": "by-number",
          "a": { "occ": "carrier", "conn": "J4" }, "b": { "occ": "fan", "conn": "J1" } },
        { "op": "connect", "id": "l2", "kind": "link", "mapping": "by-number",
          "a": { "occ": "carrier", "conn": "J9" }, "b": { "occ": "module", "conn": "J9" } },
        { "op": "connect", "id": "m1", "kind": "mate",
          "a": { "occ": "carrier", "conn": "J1" }, "b": { "occ": "module", "conn": "J1" } },
        { "op": "add-body", "id": "cover", "name": "Cover", "model": key },
        { "op": "add-section", "id": "deck", "name": "Deck" },
        { "op": "add-patch", "id": "pc1", "name": "Panel", "pinCount": 9 },
        { "op": "add-patch", "id": "pc2", "name": "Spare", "pinCount": 9 },
        { "op": "add-harness", "id": "h1", "name": "Fan", "links": ["l1"] },
        { "op": "add-harness-items", "harness": "h1", "list": "cables", "items": [{ "id": "tw1", "kind": "twist" }] },
        { "op": "add-harness-items", "harness": "h1", "list": "wires", "items": [
            { "id": "w1", "a": { "at": "c1", "cavity": "1" }, "b": { "at": "c2", "cavity": "1" } },
            { "id": "w2", "a": { "at": "c1", "cavity": "2" }, "b": { "at": "c2", "cavity": "2" } } ] },
    ]);
    apply(&Document::empty(), &batch).unwrap_or_else(|r| panic!("the system is refused: {r:?}"))
}

/// What has to have happened before an example makes sense.
fn before(op: &str) -> Value {
    let through = json!([{ "op": "set-through", "id": "l2", "through": [{ "patch": "pc1" }] }]);
    match op {
        "set-patch-pins" => through,
        "move-patch-pins" => json!([
            through[0],
            { "op": "set-patch-pins", "id": "pc1", "pins": { "1": [{ "link": "l2", "pin": "1" }] } },
        ]),
        "unaccept-finding" => {
            json!([{ "op": "accept-finding", "key": "electrical.voltage:n4", "note": "ok" }])
        }
        "restore-suggestion" => {
            json!([{ "op": "dismiss-suggestion", "key": "sug:carrier/J1~module/J1" }])
        }
        "set-assembly-parts" => {
            json!([{ "op": "set-assembly", "assembly": { "file": "0".repeat(64), "name": "Chassis.step" } }])
        }
        _ => json!([]),
    }
}

#[test]
fn the_reference_has_every_op_and_no_other() {
    let reference = reference();
    let told: Vec<&str> = reference["ops"]
        .as_array()
        .unwrap()
        .iter()
        .map(|op| op["op"].as_str().unwrap())
        .collect();
    let known: BTreeSet<&str> = ops::names().collect();
    assert_eq!(told.iter().copied().collect::<BTreeSet<_>>(), known);
    assert_eq!(told.len(), known.len(), "an op is there twice");
}

#[test]
fn every_example_applies_and_uses_only_fields_the_reference_lists() {
    for op in reference()["ops"].as_array().unwrap() {
        let (name, example) = (op["op"].as_str().unwrap(), &op["example"]);
        let fields = op["fields"].as_array().unwrap();
        for given in example.as_object().unwrap().keys().filter(|k| *k != "op") {
            assert!(
                fields.iter().any(|f| f["name"] == **given),
                "{name}: {given}"
            );
        }
        // Its suggestion comes from real boards.
        if name == "accept-suggestions" {
            let (doc, sources, _) = case("aligned");
            let doc = apply(
                &document(&doc),
                &json!([{ "op": "disconnect", "id": "m1" }]),
            )
            .unwrap();
            let batch =
                json!([{ "op": name, "keys": ["sug:base/J1~top/J1"], "ids": example["ids"] }]);
            ops::apply_checked(
                &doc,
                batch.as_array().unwrap(),
                "ana",
                NOW,
                None,
                Some(&sources),
            )
            .unwrap();
            continue;
        }
        let doc =
            apply(&system(), &before(name)).unwrap_or_else(|r| panic!("before {name}: {r:?}"));
        apply(&doc, &json!([example])).unwrap_or_else(|r| panic!("{name}: {r:?}"));
        for field in fields.iter().filter(|f| f["required"] == true) {
            let mut without = example.clone();
            let field = field["name"].as_str().unwrap();
            assert!(
                without.as_object_mut().unwrap().remove(field).is_some(),
                "{name}: no {field}"
            );
            assert!(
                apply(&doc, &json!([without])).is_err(),
                "{name} applies without {field}"
            );
        }
    }
}

/// The fields the engine says it expects where it finds one it does not know.
fn expected(batch: Value) -> BTreeSet<String> {
    let doc = apply(&system(), &before("set-patch-pins")).unwrap();
    let refused = apply(&doc, &batch).expect_err("an unknown field is refused");
    let (_, list) = refused
        .detail
        .split_once("expected ")
        .unwrap_or_else(|| panic!("{refused:?}"));
    list.split('`')
        .skip(1)
        .step_by(2)
        .map(str::to_owned)
        .collect()
}

#[test]
fn a_shape_has_the_fields_the_engine_reads() {
    let add = |list: &str, item: Value| json!([{ "op": "add-harness-items", "harness": "h1", "list": list, "items": [item] }]);
    let device = |connector: Value| json!([{ "op": "add-occurrence", "id": "new", "kind": "device", "name": "New", "connectors": [connector] }]);
    let asked = [
        ("connector", device(json!({ "zz": 1 }))),
        (
            "pin",
            device(json!({ "name": "J1", "pinCount": 1, "pins": [{ "zz": 1 }] })),
        ),
        (
            "spot",
            device(json!({ "name": "J1", "pinCount": 1, "at": { "zz": 1 } })),
        ),
        (
            "faces",
            json!([{ "op": "set-mate", "id": "m1", "faces": { "zz": 1 } }]),
        ),
        (
            "through",
            json!([{ "op": "set-through", "id": "l2", "through": [{ "zz": 1 }] }]),
        ),
        (
            "linkPin",
            json!([{ "op": "set-patch-pins", "id": "pc1", "pins": { "1": [{ "zz": 1 }] } }]),
        ),
        (
            "stretch",
            json!([{ "op": "add-harness", "id": "h9", "name": "H", "links": [{ "zz": 1 }] }]),
        ),
        (
            "assembly",
            json!([{ "op": "set-assembly", "assembly": { "zz": 1 } }]),
        ),
        (
            "assemblyPart",
            json!([{ "op": "set-assembly-parts", "items": { "fan": { "zz": 1 } } }]),
        ),
        (
            "defaults",
            json!([{ "op": "set-harness", "id": "h1", "defaults": { "zz": 1 } }]),
        ),
        (
            "note",
            json!([{ "op": "set-harness", "id": "h1", "notes": [{ "zz": 1 }] }]),
        ),
        (
            "picture",
            json!([{ "op": "set-harness", "id": "h1", "pictures": [{ "zz": 1 }] }]),
        ),
        ("wire", add("wires", json!({ "zz": 1 }))),
        ("wireEnd", add("wires", json!({ "a": { "zz": 1 } }))),
        (
            "ownLengths",
            add("ends", json!({ "kind": "lead", "lengths": { "zz": 1 } })),
        ),
        ("bundle", add("bundles", json!({ "zz": 1 }))),
        ("node", add("nodes", json!({ "kind": "branch", "zz": 1 }))),
        ("cable", add("cables", json!({ "kind": "cable", "zz": 1 }))),
        (
            "harnessEnd",
            add("ends", json!({ "kind": "lead", "zz": 1 })),
        ),
        (
            "fitting",
            add(
                "bundles",
                json!({ "a": "c1", "b": "c2", "coverings": [{ "zz": 1 }] }),
            ),
        ),
    ];
    // Read by hand in the engine, or without naming a field it does not know.
    let unasked = ["source", "end", "mapping", "place", "pose"];
    let reference = reference();
    let mut left: BTreeSet<&str> = reference["shapes"]
        .as_array()
        .unwrap()
        .iter()
        .map(|s| s["name"].as_str().unwrap())
        .collect();
    for (name, batch) in asked {
        let shape = reference["shapes"]
            .as_array()
            .unwrap()
            .iter()
            .find(|s| s["name"] == name)
            .unwrap();
        let told: BTreeSet<String> = shape["fields"]
            .as_array()
            .unwrap()
            .iter()
            .map(|f| f["name"].as_str().unwrap().to_owned())
            .collect();
        assert_eq!(told, expected(batch), "{name}");
        left.remove(name);
    }
    assert_eq!(left, BTreeSet::from(unasked));
}
