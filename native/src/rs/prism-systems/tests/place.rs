//! Where boards and model-only parts sit in 3D (R-40).

use prism_systems::document::Document;
use prism_systems::ops;
use prism_systems::out::{BodyPose, View};
use prism_systems::sources::Sources;
use serde_json::{Value, json};

const FIELD: [[f64; 2]; 4] = [[0.0, 0.0], [2.0, 0.0], [0.0, 5.0], [2.0, 5.0]];

/// A 100 × 60 mm board whose J1 has its four pads around `at`, mirrored in X when `mirror`.
fn board(at: [f64; 2], side: &str, mirror: bool) -> Value {
    let x = if mirror { -1.0 } else { 1.0 };
    let pads: Vec<Value> = (1..)
        .zip(FIELD)
        .map(|(n, p)| json!({ "pad": n.to_string(), "positionMm": [at[0] + x * p[0], at[1] + p[1]] }))
        .collect();
    let pins: Vec<Value> = (1..5)
        .map(|n| json!({ "pad": n.to_string(), "nets": [format!("N{n}")] }))
        .collect();
    json!({
        "status": "ready",
        "occurrences": { "symbols": [] },
        "systemInterface": {
            "boardThicknessMm": 1.6,
            "boardOutlineMm": { "minMm": [0.0, 0.0], "maxMm": [100.0, 60.0] },
            "components": [{
                "reference": "J1", "portKey": "/j1", "libId": "Connector:Conn_02x02",
                "footprint": "Connector:X", "pins": pins,
                "geometry": { "positionMm": at, "rotationDeg": 0.0, "side": side, "pads": pads }
            }]
        }
    })
}

fn occurrence(id: &str) -> Value {
    json!({ "id": id, "name": id, "kind": "board",
        "source": { "projectId": id, "commit": "abcdef1", "follow": false } })
}

fn system(boards: &[(&str, Value)], mates: &[(&str, &str)]) -> (Document, Sources) {
    let occurrences: Vec<Value> = boards.iter().map(|(id, _)| occurrence(id)).collect();
    let connections: Vec<Value> = (1..)
        .zip(mates)
        .map(|(n, (a, b))| {
            json!({ "id": format!("m{n}"), "kind": "mate", "mapping": { "kind": "by-number" },
                "a": { "occ": a, "conn": "J1" }, "b": { "occ": b, "conn": "J1" } })
        })
        .collect();
    let pool: serde_json::Map<String, Value> = boards
        .iter()
        .map(|(id, b)| (format!("{id}@abcdef1"), b.clone()))
        .collect();
    let doc = json!({ "occurrences": occurrences, "connections": connections });
    (
        serde_json::from_value(doc).expect("a document"),
        serde_json::from_value(json!({ "boards": pool })).expect("sources"),
    )
}

fn place<'a>(view: &'a View, id: &str) -> &'a BodyPose {
    view.places
        .iter()
        .find(|p| p.id == id)
        .expect("it is placed")
}

fn apply(doc: &Document, batch: &Value) -> Result<Document, ops::Refusal> {
    ops::apply(
        doc,
        batch.as_array().expect("a batch"),
        "ana",
        "2026-12-22T00:00:00Z",
    )
}

#[test]
fn mated_boards_line_up_by_their_joined_pads() {
    let (doc, sources) = system(
        &[
            ("a", board([10.0, 20.0], "top", false)),
            ("b", board([50.0, 30.0], "top", true)),
        ],
        &[("a", "b")],
    );
    let view = prism_systems::view(&doc, &sources);
    let (a, b) = (place(&view, "a"), place(&view, "b"));
    assert_eq!(
        (a.source, b.source, b.via.as_deref()),
        ("mate", "mate", Some("m1"))
    );
    for p in FIELD {
        let on_a = a.pose.point([10.0 + p[0], 20.0 + p[1], 0.0]);
        let on_b = b.pose.point([50.0 - p[0], 30.0 + p[1], 0.0]);
        assert!((on_a[0] - on_b[0]).abs() < 1e-6 && (on_a[1] - on_b[1]).abs() < 1e-6);
        // Face to face: B is turned over, its middle 10 mm and half of each board above A's.
        assert!((on_b[2] - on_a[2] - 11.6).abs() < 1e-6, "{on_a:?} {on_b:?}");
    }
}

#[test]
fn a_mate_on_the_back_puts_the_partner_below() {
    let (doc, sources) = system(
        &[
            ("a", board([10.0, 20.0], "bottom", false)),
            ("b", board([10.0, 20.0], "top", false)),
        ],
        &[("a", "b")],
    );
    let view = prism_systems::view(&doc, &sources);
    let b = place(&view, "b").pose;
    assert!((b.point([0.0; 3])[2] - (-1.6 - 10.0)).abs() < 1e-6, "{b:?}");
}

#[test]
fn a_board_stacked_the_same_way_up_takes_the_free_side() {
    let at = [10.0, 20.0];
    let (doc, sources) = system(
        &[
            ("a", board(at, "bottom", false)),
            ("b", board(at, "top", true)),
            ("c", board(at, "top", false)),
        ],
        &[("a", "b"), ("a", "c")],
    );
    let view = prism_systems::view(&doc, &sources);
    let z = |id: &str| place(&view, id).pose.translation_mm[2];
    assert!((z("b") + 11.6).abs() < 1e-6, "{}", z("b"));
    assert!((z("c") - 11.6).abs() < 1e-6, "{}", z("c"));
}

#[test]
fn two_boards_on_one_backplane_are_not_drawn_through_each_other() {
    let far = |at| board(at, "top", true);
    let (doc, sources) = system(
        &[
            ("back", board([10.0, 20.0], "top", false)),
            ("c1", far([50.0, 30.0])),
            ("c2", far([50.0, 30.0])),
        ],
        &[("back", "c1"), ("back", "c2")],
    );
    let view = prism_systems::view(&doc, &sources);
    assert_eq!(place(&view, "c1").source, "mate");
    assert_eq!(place(&view, "c2").source, "unplaced");
}

#[test]
fn a_moved_board_takes_only_what_hangs_from_it() {
    let (doc, sources) = system(
        &[
            ("a", board([10.0, 20.0], "top", false)),
            ("b", board([50.0, 30.0], "top", true)),
            ("c", board([10.0, 20.0], "top", false)),
        ],
        &[("a", "b")],
    );
    let before = prism_systems::view(&doc, &sources);
    let moved = |id: &str| {
        let batch = json!([{ "op": "set-poses", "items": { id: {
            "translationMm": [900.0, 0.0, 500.0], "rotation": [0, 0, 0, 2],
            "measured": { "tool": "SolidCraft", "design": "Stack" } } } }]);
        let set = apply(&doc, &batch).expect("it applies");
        let view = prism_systems::view(&set, &sources);
        (set, view)
    };
    let (set, view) = moved("b");
    let b = place(&view, "b");
    assert_eq!(b.source, "set");
    assert_eq!(
        b.measured.as_ref().map(|m| m.design.as_str()),
        Some("Stack")
    );
    for still in ["a", "c"] {
        assert_eq!(place(&view, still), place(&before, still));
    }
    // The board the stack hangs from carries it.
    let (_, view) = moved("a");
    assert_eq!(place(&view, "b").source, "mate");
    assert_eq!(place(&view, "c"), place(&before, "c"));
    let apart = |v: &View| {
        let step = place(v, "a").pose.inverse().then(&place(v, "b").pose);
        step.point([7.0, 8.0, 9.0])
    };
    let (now, then) = (apart(&view), apart(&before));
    assert!((0..3).all(|i| (now[i] - then[i]).abs() < 1e-5));
    let cleared = apply(
        &set,
        &json!([{ "op": "set-poses", "items": { "b": null } }]),
    );
    assert_eq!(cleared.expect("it clears").poses.len(), 0);
}

#[test]
fn separate_stacks_stand_beside_each_other() {
    let pair = |x| {
        (
            board([10.0 + x, 20.0], "top", false),
            board([50.0, 30.0], "top", true),
        )
    };
    let ((a, b), (c, d)) = (pair(0.0), pair(0.0));
    let (doc, sources) = system(
        &[("a", a), ("b", b), ("c", c), ("d", d)],
        &[("a", "b"), ("c", "d")],
    );
    let view = prism_systems::view(&doc, &sources);
    assert!(view.places.iter().all(|p| p.source == "mate"));
    let left = |id: &str| place(&view, id).pose.point([0.0; 3])[0];
    assert!(left("c") > left("a") + 100.0);
}

#[test]
fn a_body_is_only_a_model_and_takes_its_pose_with_it() {
    let (doc, sources) = system(&[("a", board([10.0, 20.0], "top", false))], &[]);
    let batch = json!([
        { "op": "add-body", "id": "fan", "name": "Fan", "model": "abc" },
        { "op": "set-poses", "items": { "fan": { "translationMm": [1, 2, 3], "rotation": [0, 0, 0, 1] } } },
    ]);
    let doc = apply(&doc, &batch).expect("it applies");
    assert_eq!(
        place(&prism_systems::view(&doc, &sources), "fan").source,
        "set"
    );
    let doc = apply(&doc, &json!([{ "op": "remove-body", "id": "fan" }])).expect("it goes");
    assert!(doc.poses.is_empty() && doc.bodies.is_empty());
    let again = apply(
        &doc,
        &json!([{ "op": "add-body", "id": "fan", "name": "Fan", "model": "abc" }]),
    );
    assert_eq!(again.expect_err("ids are not reused").reason, "id-retired");
}

#[test]
fn a_pose_that_cannot_be_drawn_is_refused() {
    let (doc, _) = system(&[("a", board([10.0, 20.0], "top", false))], &[]);
    let set = |id: &str, pose: Value| {
        let batch = json!([{ "op": "set-poses", "items": { id: pose } }]);
        apply(&doc, &batch).expect_err("it is refused").reason
    };
    let pose = |t: Value, r: Value| json!({ "translationMm": t, "rotation": r });
    assert_eq!(
        set("a", pose(json!([0, 0, 0]), json!([0, 0, 0, 0]))),
        "invalid"
    );
    assert_eq!(
        set("a", pose(json!([1e9, 0, 0]), json!([0, 0, 0, 1]))),
        "invalid"
    );
    assert_eq!(set("a", json!({ "translationMm": [0, 0, 0] })), "invalid");
    assert_eq!(
        set("z", pose(json!([0, 0, 0]), json!([0, 0, 0, 1]))),
        "not-found"
    );
}

#[test]
fn a_nested_system_is_as_big_as_what_it_holds() {
    let inner = json!({ "translationMm": [0, 0, 11.6], "rotation": [0, 0, 0, 1],
        "boundsMm": { "minMm": [0, 0, -0.8], "maxMm": [100, 60, 0.8] } });
    let flat = json!({ "translationMm": [0, 0, 0], "rotation": [0, 0, 0, 1],
        "boundsMm": { "minMm": [0, 0, -0.8], "maxMm": [120, 60, 0.8] } });
    let package = |id: &str| {
        json!({ "id": id, "name": id, "kind": "package",
            "source": { "systemId": "sys", "revision": 1 } })
    };
    let doc = json!({ "occurrences": [package("p1"), package("p2")] });
    let sources = json!({ "revisions": { "sys@1": { "places": [inner, flat] } } });
    // As text, which is how both arrive.
    let doc: Document = serde_json::from_str(&doc.to_string()).expect("a document");
    let sources: Sources = serde_json::from_str(&sources.to_string()).expect("sources");
    let view = prism_systems::view(&doc, &sources);
    let (p1, p2) = (place(&view, "p1"), place(&view, "p2"));
    let size = p1.bounds_mm.expect("its size is known");
    assert!((size.max_mm[2] - 12.4).abs() < 1e-9 && size.max_mm[0] == 120.0);
    assert!((p2.pose.translation_mm[0] - p1.pose.translation_mm[0] - 140.0).abs() < 1e-9);
}

#[test]
fn a_saved_pose_reads_back_from_text() {
    let doc = json!({ "poses": { "a": { "translationMm": [1.5, -2.25, 1e-3], "rotation": [0.0, 0.0, 0.6, 0.8],
        "measured": { "tool": "solidcraft", "design": "Stack" } } } });
    let read: Document = serde_json::from_str(&doc.to_string()).expect("a document");
    let again: Document = serde_json::from_str(&serde_json::to_string(&read).unwrap()).unwrap();
    assert_eq!(again, read);
    assert_eq!(again.poses["a"].pose.translation_mm, [1.5, -2.25, 1e-3]);
    assert!(again.poses["a"].measured.is_some());
}
