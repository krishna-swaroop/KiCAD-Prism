//! Sections, typed devices, and what a new CAD assembly does to the things taken from an old one.

use prism_systems::assembly::{Listed, Review, State, review};
use prism_systems::document::Document;
use prism_systems::ops::apply;
use prism_systems::sources::Sources;
use serde_json::{Value, json};

fn doc(ops: Value) -> Document {
    with(&Document::empty(), ops)
}

fn with(doc: &Document, ops: Value) -> Document {
    let ops: Vec<Value> = serde_json::from_value(ops).expect("ops");
    apply(doc, &ops, "someone", "2026-01-01T00:00:00Z").expect("it applies")
}

fn reason(doc: &Document, op: Value) -> String {
    apply(doc, &[op], "someone", "2026-01-01T00:00:00Z")
        .expect_err("it is refused")
        .reason
        .to_string()
}

fn at(x: f64, y: f64) -> Value {
    json!({ "translationMm": [x, y, 0.0], "rotation": [0.0, 0.0, 0.0, 1.0] })
}

fn listed(parts: &[(&str, f64, f64)]) -> Vec<Listed> {
    let rows: Vec<Value> = parts
        .iter()
        .map(|(path, x, y)| {
            let leaf = path.rsplit('/').next().unwrap();
            let name = leaf.split('[').next().unwrap();
            json!({ "path": path, "name": name, "anchor": at(*x, *y) })
        })
        .collect();
    serde_json::from_value(json!(rows)).expect("rows")
}

/// A model for each part, taken from it and standing where it is.
fn taken(parts: &[(&str, &str, f64, f64)]) -> Document {
    let mut ops = vec![json!({ "op": "set-assembly", "assembly":
        { "file": "k", "name": "sat.step", "marks": { "BOX": "device", "DECK": "section" } } })];
    for (id, path, x, y) in parts {
        ops.push(json!({ "op": "add-body", "id": id, "name": id, "model": "m" }));
        ops.push(json!({ "op": "set-poses", "items": { *id: at(*x, *y) } }));
        ops.push(json!({ "op": "set-assembly-parts", "items": { *id: { "path": path, "at": at(*x, *y) } } }));
    }
    doc(json!(ops))
}

fn states(review: &Review) -> Vec<(&str, State, Option<&str>)> {
    review
        .parts
        .iter()
        .map(|p| (p.id.as_str(), p.state, p.path.as_deref()))
        .collect()
}

#[test]
fn a_moved_part_carries_its_thing_from_where_someone_had_put_it() {
    let doc = taken(&[("a", "DECK/BOX", 10.0, 0.0)]);
    let doc = with(
        &doc,
        json!([{ "op": "set-poses", "items": { "a": at(12.0, 5.0) } }]),
    );
    let found = review(
        &doc,
        &listed(&[("DECK", 0.0, 0.0), ("DECK/BOX", 30.0, 0.0)]),
    );
    assert_eq!(states(&found), [("a", State::Moved, Some("DECK/BOX"))]);
    let pose = found.parts[0].pose.expect("a pose");
    assert_eq!(pose.translation_mm, [32.0, 5.0, 0.0]);
    assert_eq!(found.added, ["DECK"]);
}

#[test]
fn renumbered_siblings_are_followed_by_where_they_are() {
    let doc = taken(&[("a", "D/BOX", 0.0, 0.0), ("b", "D/BOX[2]", 50.0, 0.0)]);
    let found = review(
        &doc,
        &listed(&[("D/BOX", 50.0, 0.0), ("D/BOX[2]", 0.0, 0.0)]),
    );
    assert_eq!(
        states(&found),
        [
            ("a", State::Same, Some("D/BOX[2]")),
            ("b", State::Same, Some("D/BOX"))
        ]
    );
}

#[test]
fn parts_alike_that_moved_together_are_told_apart_and_others_are_asked_about() {
    let doc = taken(&[("a", "D/BOX", 0.0, 0.0), ("b", "D/BOX[2]", 50.0, 10.0)]);
    let found = review(
        &doc,
        &listed(&[("D/BOX", 150.0, 10.0), ("D/BOX[2]", 100.0, 0.0)]),
    );
    assert_eq!(
        states(&found),
        [
            ("a", State::Moved, Some("D/BOX[2]")),
            ("b", State::Moved, Some("D/BOX"))
        ]
    );
    let found = review(
        &doc,
        &listed(&[("D/BOX", 150.0, 33.0), ("D/BOX[2]", 100.0, 0.0)]),
    );
    assert_eq!(
        states(&found),
        [("a", State::Unclear, None), ("b", State::Unclear, None)]
    );
    assert_eq!(found.parts[0].candidates, ["D/BOX", "D/BOX[2]"]);
    assert!(found.added.is_empty());
}

#[test]
fn a_renamed_part_is_found_by_its_place_and_a_missing_one_is_kept() {
    let doc = taken(&[("a", "D/BOX", 7.0, 0.0), ("b", "D/FAN", 90.0, 0.0)]);
    let found = review(
        &doc,
        &listed(&[("E/UNIT", 7.0, 0.0), ("E/UNIT/CASE", 7.0, 0.0)]),
    );
    assert_eq!(
        states(&found),
        [
            ("a", State::Renamed, Some("E/UNIT")),
            ("b", State::Gone, None)
        ]
    );
    assert!(doc.bodies.iter().any(|b| b.id == "b"));
}

#[test]
fn only_places_whose_name_has_a_use_are_new() {
    let doc = taken(&[("a", "DECK/BOX", 0.0, 0.0)]);
    let found = review(
        &doc,
        &listed(&[
            ("DECK/BOX", 0.0, 0.0),
            ("DECK/BOX/BOX", 0.0, 0.0),
            ("DECK/BOX[2]", 9.0, 0.0),
            ("DECK/BOX[2]/BOX", 9.0, 0.0),
            ("DECK/NUT", 1.0, 0.0),
        ]),
    );
    assert_eq!(found.added, ["DECK/BOX[2]"]);
}

#[test]
fn a_removed_thing_leaves_its_section_and_part_and_a_removed_section_keeps_its_things() {
    let doc = taken(&[("a", "DECK/BOX", 0.0, 0.0), ("b", "DECK/BOX[2]", 1.0, 0.0)]);
    let doc = with(
        &doc,
        json!([
            { "op": "add-section", "id": "s1", "name": "Top deck" },
            { "op": "put-in-section", "items": { "a": "s1", "b": "s1" } },
            { "op": "remove-body", "id": "a" },
        ]),
    );
    assert_eq!(doc.in_section.len(), 1);
    assert_eq!(doc.assembly_parts.len(), 1);
    let doc = with(&doc, json!([{ "op": "remove-section", "id": "s1" }]));
    assert!(doc.in_section.is_empty() && doc.bodies.len() == 1);
    assert_eq!(
        reason(
            &doc,
            json!({ "op": "put-in-section", "items": { "b": "s1" } })
        ),
        "not-found"
    );
}

#[test]
fn a_device_without_a_catalog_part_has_the_connectors_someone_typed() {
    let typed = json!({ "op": "add-occurrence", "id": "d1", "name": "Wheel", "kind": "device",
        "connectors": [{ "name": "J1", "pinCount": 3, "part": "ABC-1" }] });
    let doc = doc(json!([typed]));
    let view = prism_systems::view(&doc, &Sources::default());
    let pins: Vec<&str> = view.occurrences[0].connectors[0]
        .pins
        .iter()
        .map(|p| p.number.as_str())
        .collect();
    assert_eq!(pins, ["1", "2", "3"]);
    let placed = |normal: Value| {
        json!({ "op": "set-connectors", "id": "d1", "connectors": [{ "name": "J1", "pinCount": 3,
        "at": { "pointMm": [1.5, 0.0, 2.0], "normal": normal } }] })
    };
    let there = with(&doc, json!([placed(json!([0.0, 0.0, 1.0]))]));
    let spot = there.occurrences[0].connectors.as_ref().unwrap()[0]
        .at
        .as_ref();
    assert_eq!(spot.unwrap().point_mm, [1.5, 0.0, 2.0]);
    assert_eq!(reason(&doc, placed(json!([0.0, 0.0, 0.0]))), "invalid");
    let renamed = json!({ "op": "set-connectors", "id": "d1", "connectors": [{ "name": "J2", "pinCount": 3 }] });
    let saved = with(
        &doc,
        json!([{ "op": "set-savers", "items": { "d1/J1": {} } }]),
    );
    assert_eq!(reason(&saved, renamed), "in-use");
    let doc = with(
        &doc,
        json!([{ "op": "add-subport", "id": "p1", "occ": "d1", "conn": "J1", "name": "Power", "pins": ["1"] }]),
    );
    assert_eq!(
        reason(
            &doc,
            json!({ "op": "set-connectors", "id": "d1", "connectors": [{ "name": "J2", "pinCount": 3 }] })
        ),
        "in-use"
    );
    assert_eq!(
        reason(
            &doc,
            json!({ "op": "accept-change", "id": "d1", "to": "r2" })
        ),
        "not-in-catalog"
    );
}
