//! Where boards and model-only parts sit in 3D.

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

/// A harness on `link`'s two ends, taken from what the view says of it.
fn seats(doc: &Document, sources: &Sources, link: &Value) -> Vec<Value> {
    let batch = json!([
        { "op": "connect", "id": "l1", "kind": "link", "a": link["a"], "b": link["b"] },
        { "op": "add-harness", "id": "h1", "name": "Main", "links": ["l1"] },
    ]);
    let made = apply(doc, &batch).expect("a harness");
    let view = prism_systems::view(&made, sources);
    let ends = view.harnesses[0].ends.iter();
    ends.map(|e| json!(e.at)).collect()
}

fn near(got: &Value, want: &[f64]) {
    let got: Vec<f64> = got
        .as_array()
        .expect("a list")
        .iter()
        .filter_map(Value::as_f64)
        .collect();
    let off = got.iter().zip(want).any(|(g, w)| (g - w).abs() > 1e-3);
    assert!(got.len() == want.len() && !off, "{got:?} is not {want:?}");
}

#[test]
fn a_harness_end_is_on_its_connector_and_goes_where_that_goes() {
    let (doc, sources) = system(
        &[
            ("a", board([10.0, 20.0], "top", false)),
            ("b", board([50.0, 30.0], "bottom", false)),
        ],
        &[],
    );
    // `a` stands on its edge, turned a quarter about X.
    let q = std::f64::consts::FRAC_1_SQRT_2;
    let doc = apply(
        &doc,
        &json!([{ "op": "set-poses", "items": {
            "a": { "translationMm": [100.0, 0.0, 0.0], "rotation": [q, 0.0, 0.0, q] },
            "b": { "translationMm": [0.0, 0.0, 50.0], "rotation": [0.0, 0.0, 0.0, 1.0] } } }]),
    )
    .expect("placed");
    let link = json!({ "a": { "occ": "a", "conn": "J1" }, "b": { "occ": "b", "conn": "J1" } });
    let found = seats(&doc, &sources, &link);
    near(&found[0]["pointMm"], &[111.0, -0.8, 22.5]);
    near(&found[0]["normal"], &[0.0, -1.0, 0.0]);
    near(&found[1]["pointMm"], &[51.0, 32.5, 49.2]);
    near(&found[1]["normal"], &[0.0, 0.0, -1.0]);
    assert_eq!(found[0]["source"], "pads");
}

#[test]
fn a_harness_end_has_a_connector_round_all_its_contacts() {
    let (doc, sources) = system(
        &[
            ("a", board([10.0, 20.0], "top", false)),
            ("b", board([50.0, 30.0], "bottom", false)),
        ],
        &[],
    );
    let link = json!({ "a": { "occ": "a", "conn": "J1" }, "b": { "occ": "b", "conn": "J1" } });
    let found = seats(&doc, &sources, &link);
    let body = &found[0]["housing"];
    // Its contacts are 2 by 5 mm, the longer way along its rows, pin 1 at the lower end.
    near(&body["atMm"], &[11.0, 22.5, 0.8]);
    near(&body["key"], &[0.0, -1.0, 0.0]);
    near(&body["sizeMm"], &[9.8, 6.8, 10.0]);
    near(&found[1]["housing"]["key"], &[0.0, -1.0, 0.0]);
    // Every contact has its place, with a wire or without.
    let placed = found[0]["pins"].as_object().expect("contacts").len();
    assert_eq!(placed, 4);
}

#[test]
fn a_connector_whose_body_lies_to_one_side_opens_that_way() {
    // Stored as KiCad places it, so a turned or flipped footprint keeps its courtyard's frame.
    let seat = |side: &str, turn: f64, courtyard: Value| {
        let mut on = board([10.0, 20.0], side, false);
        let geometry = &mut on["systemInterface"]["components"][0]["geometry"];
        let (s, c) = turn.to_radians().sin_cos();
        for pad in geometry["pads"].as_array_mut().expect("pads") {
            let at: Vec<f64> = pad["positionMm"]
                .as_array()
                .expect("a pair")
                .iter()
                .filter_map(Value::as_f64)
                .collect();
            let (x, y) = (at[0] - 10.0, at[1] - 20.0);
            pad["positionMm"] = json!([10.0 + x * c - y * s, 20.0 + x * s + y * c]);
        }
        // A mounting pad out at the front does not hide how far the body reaches.
        geometry["pads"]
            .as_array_mut()
            .expect("pads")
            .push(json!({ "pad": "MP", "positionMm": [10.0 + 7.0 * s, 20.0 - 7.0 * c] }));
        geometry["rotationDeg"] = json!(turn);
        geometry["courtyard"] = courtyard;
        let (doc, sources) = system(&[("a", on), ("b", board([50.0, 30.0], "top", false))], &[]);
        let link = json!({ "a": { "occ": "a", "conn": "J1" }, "b": { "occ": "b", "conn": "J1" } });
        seats(&doc, &sources, &link)[0].clone()
    };
    let lying = json!({ "minMm": [-2.0, -8.0], "maxMm": [4.0, 6.0] });
    let pads = seat("top", 0.0, Value::Null);
    assert_eq!(pads["source"], "pads");
    // Its pads reach from 0 to 5: 8 mm of body below them and 1 above.
    for (side, turn, out) in [
        ("top", 0.0, [0.0, -1.0]),
        ("top", 90.0, [1.0, 0.0]),
        ("bottom", 180.0, [0.0, 1.0]),
    ] {
        let found = seat(side, turn, lying.clone());
        assert_eq!(found["source"], "body");
        near(&found["normal"], &[out[0], out[1], 0.0]);
        let at: Vec<f64> = found["pointMm"]
            .as_array()
            .expect("a point")
            .iter()
            .filter_map(Value::as_f64)
            .collect();
        let ahead = (at[0] - 10.0) * out[0] + (at[1] - 20.0) * out[1];
        assert!(
            (ahead - 8.0).abs() < 1e-3,
            "{at:?} is not the front of the body"
        );
        assert!(
            if side == "top" {
                at[2] > 0.8
            } else {
                at[2] < -0.8
            },
            "{at:?} is inside the board"
        );
    }
    // A shroud a little off centre still stands up.
    let upright = seat(
        "top",
        0.0,
        json!({ "minMm": [-2.0, -3.0], "maxMm": [4.0, 6.0] }),
    );
    assert_eq!(upright["source"], "pads");
}

#[test]
fn a_catalog_datum_says_which_way_a_right_angle_connector_faces() {
    for (side, turn, point, normal) in [
        ("top", 0.0, [10.0, 14.0, 2.8], [0.0, -1.0, 0.0]),
        ("top", 90.0, [16.0, 20.0, 2.8], [1.0, 0.0, 0.0]),
        ("bottom", 0.0, [10.0, 26.0, -2.8], [0.0, 1.0, 0.0]),
    ] {
        let mut a = board([10.0, 20.0], side, false);
        a["systemInterface"]["components"][0]["mpn"] = json!("RA-4");
        a["systemInterface"]["components"][0]["geometry"]["rotationDeg"] = json!(turn);
        let (doc, _) = system(&[("a", a.clone()), ("b", a.clone())], &[]);
        let sources: Sources = serde_json::from_value(json!({
            "boards": { "a@abcdef1": a.clone(), "b@abcdef1": a },
            "catalog": { "parts": { "ra-4": { "componentId": "c1", "mpn": "RA-4", "connector": true,
                "datum": { "origin": [0.0, 6.0, 2.0], "normal": [0.0, 1.0, 0.0], "key": [1.0, 0.0, 0.0] } } } }
        }))
        .expect("sources");
        let doc = apply(
            &doc,
            &json!([{ "op": "set-poses", "items": {
            "a": { "translationMm": [0.0, 0.0, 0.0], "rotation": [0.0, 0.0, 0.0, 1.0] } } }]),
        )
        .expect("placed");
        let link = json!({ "a": { "occ": "a", "conn": "J1" }, "b": { "occ": "b", "conn": "J1" } });
        let found = seats(&doc, &sources, &link);
        near(&found[0]["pointMm"], &point);
        near(&found[0]["normal"], &normal);
        assert_eq!(found[0]["source"], "catalog");
    }
}

#[test]
fn a_unit_without_a_marked_connector_has_no_seat() {
    let (doc, sources) = system(&[("a", board([10.0, 20.0], "top", false))], &[]);
    let at = json!({ "pointMm": [5.0, 0.0, 9.0], "normal": [0.0, 0.0, 1.0] });
    let doc = apply(
        &doc,
        &json!([
            { "op": "add-occurrence", "id": "u", "kind": "device", "name": "Unit",
              "connectors": [{ "name": "J1", "pinCount": 4 }, { "name": "J2", "pinCount": 4, "at": at }] },
            { "op": "set-poses", "items": { "u": { "translationMm": [0.0, 200.0, 0.0], "rotation": [0.0, 0.0, 0.0, 1.0] } } },
        ]),
    )
    .expect("a unit");
    let to = |conn: &str| json!({ "a": { "occ": "a", "conn": "J1" }, "b": { "occ": "u", "conn": conn } });
    assert_eq!(seats(&doc, &sources, &to("J1"))[1], Value::Null);
    let marked = &seats(&doc, &sources, &to("J2"))[1];
    near(&marked["pointMm"], &[5.0, 200.0, 9.0]);
    assert_eq!(marked["source"], "marked");
}

#[test]
fn a_package_port_is_where_its_revision_left_it() {
    let (mut inner, inner_sources) = system(&[("a", board([10.0, 20.0], "top", false))], &[]);
    inner = apply(
        &inner,
        &json!([
            { "op": "set-poses", "items": { "a": { "translationMm": [0.0, 0.0, 7.0], "rotation": [0.0, 0.0, 0.0, 1.0] } } },
            { "op": "export", "id": "x1", "name": "P1", "end": { "occ": "a", "conn": "J1" } },
        ]),
    )
    .expect("a port");
    let frozen = json!(prism_systems::view(&inner, &inner_sources))["exports"].clone();
    let (doc, _) = system(&[], &[]);
    let sources: Sources = serde_json::from_value(
        json!({ "revisions": { "sys_in@1": { "exports": frozen, "contains": [] } } }),
    )
    .expect("sources");
    let doc = apply(
        &doc,
        &json!([
            { "op": "add-occurrence", "id": "p", "kind": "package", "name": "Box", "source": { "systemId": "sys_in", "revision": 1 } },
            { "op": "add-occurrence", "id": "q", "kind": "package", "name": "Box 2", "source": { "systemId": "sys_in", "revision": 1 } },
            { "op": "set-poses", "items": {
                "p": { "translationMm": [0.0, 0.0, 0.0], "rotation": [0.0, 0.0, 0.0, 1.0] },
                "q": { "translationMm": [500.0, 0.0, 0.0], "rotation": [1.0, 0.0, 0.0, 0.0] } } },
        ]),
    )
    .expect("two boxes");
    let link = json!({ "a": { "occ": "p", "conn": "P1" }, "b": { "occ": "q", "conn": "P1" } });
    let found = seats(&doc, &sources, &link);
    near(&found[0]["pointMm"], &[11.0, 22.5, 7.8]);
    near(&found[1]["pointMm"], &[511.0, -22.5, -7.8]);
    near(&found[1]["normal"], &[0.0, 0.0, -1.0]);
}

#[test]
fn the_housing_on_a_package_port_turns_with_the_board_inside() {
    let key = |turn: [f64; 4]| {
        let (inner, mut inner_sources) = system(&[("a", board([10.0, 20.0], "top", false))], &[]);
        let part = json!({ "componentId": "k", "mpn": "M", "datum": { "origin": [0, 0, 5], "normal": [0, 0, 1], "key": [0, 1, 0] } });
        let catalog = json!({ "parts": { "m": part } });
        inner_sources.catalog = serde_json::from_value(catalog).expect("a catalog");
        let inner = apply(
            &inner,
            &json!([
                { "op": "set-poses", "items": { "a": { "translationMm": [0.0, 0.0, 0.0], "rotation": turn } } },
                { "op": "export", "id": "x1", "name": "P1", "end": { "occ": "a", "conn": "J1" } },
            ]),
        )
        .expect("a port");
        let frozen = json!(prism_systems::view(&inner, &inner_sources))["exports"].clone();
        let sources = json!({ "revisions": { "sys_in@1": { "exports": frozen, "contains": [] } } });
        let sources: Sources = serde_json::from_value(sources).expect("sources");
        let doc = apply(
            &system(&[], &[]).0,
            &json!([
                { "op": "add-occurrence", "id": "p", "kind": "package", "name": "Box", "source": { "systemId": "sys_in", "revision": 1 } },
                { "op": "add-occurrence", "id": "q", "kind": "package", "name": "Box 2", "source": { "systemId": "sys_in", "revision": 1 } },
                { "op": "set-poses", "items": { "p": { "translationMm": [0.0, 0.0, 0.0], "rotation": [0.0, 0.0, 0.0, 1.0] } } },
            ]),
        )
        .expect("two boxes");
        let link = json!({ "a": { "occ": "p", "conn": "P1" }, "b": { "occ": "q", "conn": "P1" } });
        let found: [f64; 3] =
            serde_json::from_value(seats(&doc, &sources, &link)[0]["housing"]["key"].clone())
                .expect("a key");
        found.map(f64::abs)
    };
    let (flat, turned) = (
        key([0.0, 0.0, 0.0, 1.0]),
        key([
            0.0,
            0.0,
            std::f64::consts::FRAC_1_SQRT_2,
            std::f64::consts::FRAC_1_SQRT_2,
        ]),
    );
    near(&json!(turned), &[flat[1], flat[0], 0.0]);
}

#[test]
fn a_bundle_runs_as_it_was_shaped_and_goes_where_its_connectors_go() {
    let (doc, sources) = system(
        &[
            ("a", board([10.0, 20.0], "top", false)),
            ("b", board([50.0, 30.0], "top", false)),
        ],
        &[],
    );
    let done = |doc: &Document, ops: Value| apply(doc, &ops).expect("applied");
    let pose = |x: f64| json!({ "op": "set-poses", "items": { "b": { "translationMm": [x, 0.0, 0.0], "rotation": [0.0, 0.0, 0.0, 1.0] } } });
    let doc = done(
        &doc,
        json!([
            pose(200.0),
            { "op": "connect", "id": "l1", "kind": "link", "a": { "occ": "a", "conn": "J1" }, "b": { "occ": "b", "conn": "J1" } },
            { "op": "add-harness", "id": "h1", "name": "Main", "links": ["l1"] },
            { "op": "add-harness-items", "harness": "h1", "list": "wires", "items": [{ "a": { "at": "c1", "cavity": "1" }, "b": { "at": "c2", "cavity": "1" } }] },
            { "op": "add-harness-items", "harness": "h1", "list": "bundles", "items": [{ "a": "c1", "b": "c2" }] },
        ]),
    );
    let read = |doc: &Document| {
        let view = prism_systems::view(doc, &sources);
        json!(view.harnesses[0])
    };
    let at = |harness: &Value, end: usize| harness["ends"][end]["at"]["pointMm"].clone();
    let points = |harness: &Value| -> Vec<Value> {
        harness["bundles"][0]["run"]["points"]
            .as_array()
            .expect("points")
            .clone()
    };
    let numbers = |v: &Value| -> Vec<f64> {
        v.as_array()
            .expect("a point")
            .iter()
            .filter_map(Value::as_f64)
            .collect()
    };

    // Nobody has shaped it: a way from one connector to the other, wires in its middle.
    let first = read(&doc);
    assert_eq!(first["bundles"][0]["run"]["source"], "estimated");
    assert_eq!(first["bundles"][0]["run"]["section"][0]["id"], "w1");
    assert!(first["ends"][0]["at"]["pins"]["1"].is_array());
    near(&points(&first)[0], &numbers(&at(&first, 0)));
    near(
        points(&first).last().expect("an end"),
        &numbers(&at(&first, 1)),
    );

    let (from, to) = (numbers(&at(&first, 0)), numbers(&at(&first, 1)));
    let middle = [(from[0] + to[0]) / 2.0, from[1] - 80.0, 0.0];
    let shaped = done(
        &doc,
        json!([{ "op": "set-harness-items", "harness": "h1", "list": "bundles", "ids": ["b1"],
            "set": { "lengthMm": 260.0, "measured": { "tool": "solidcraft", "design": "Sat" }, "path": [from, middle, to] } }]),
    );
    let harness = read(&shaped);
    assert_eq!(harness["bundles"][0]["run"]["source"], "cad");
    near(&points(&harness)[1], &middle);
    // It is told once, as the run.
    assert_eq!(harness["bundles"][0].get("path"), None);

    // Its end follows the board.
    let moved = read(&done(&shaped, json!([pose(230.0)])));
    assert_eq!(moved["bundles"][0]["run"]["source"], "cad");
    near(
        points(&moved).last().expect("an end"),
        &numbers(&at(&moved, 1)),
    );
    near(&points(&moved)[0], &from);

    // Of another length, it runs elsewhere.
    let typed = done(
        &shaped,
        json!([{ "op": "set-harness-items", "harness": "h1", "list": "bundles", "ids": ["b1"], "set": { "lengthMm": 300.0 } }]),
    );
    assert_eq!(read(&typed)["bundles"][0]["run"]["source"], "estimated");
}

#[test]
fn a_mate_seats_halves_whose_rows_differ_a_little_and_ignores_a_pin_with_several_pads() {
    let half = |bottom: bool, row: f64, shield: [f64; 2]| {
        let mut b = board([10.0, 10.0], if bottom { "bottom" } else { "top" }, bottom);
        let part = &mut b["systemInterface"]["components"][0];
        let pads = part["geometry"]["pads"].as_array_mut().expect("pads");
        for p in &mut pads[2..] {
            p["positionMm"][1] = json!(10.0 + row);
        }
        for x in shield {
            pads.push(json!({ "pad": "SH", "positionMm": [10.0 + x, 12.0] }));
        }
        let pins = part["pins"].as_array_mut().expect("pins");
        pins.push(json!({ "pad": "SH", "nets": ["GND"] }));
        b
    };
    let boards = [
        ("low", half(false, 5.0, [-20.0, 20.0])),
        ("high", half(true, 5.46, [-20.0, 20.0])),
    ];
    let (doc, sources) = system(&boards, &[("low", "high")]);
    let view = prism_systems::view(&doc, &sources);
    assert_eq!(place(&view, "high").source, "mate");
    assert_eq!(place(&view, "high").via.as_deref(), Some("m1"));
}

/// Three boards, the third across the way from the first's J1 to the second's, and a harness.
fn barred(z: f64, tall: Value) -> (Document, Sources) {
    let mut first = board([10.0, 10.0], "top", false);
    first["tallParts"] = tall;
    let boards = [
        ("a", first),
        ("b", board([10.0, 10.0], "top", false)),
        ("wall", board([90.0, 50.0], "top", false)),
    ];
    let (doc, sources) = system(&boards, &[]);
    let half = std::f64::consts::FRAC_1_SQRT_2;
    let batch = json!([
        { "op": "set-poses", "items": {
            "a": { "translationMm": [0.0, 0.0, 0.0], "rotation": [0.0, 0.0, 0.0, 1.0] },
            "b": { "translationMm": [300.0, 0.0, 0.0], "rotation": [0.0, 0.0, 0.0, 1.0] },
            // On its edge, square to the way between them.
            "wall": { "translationMm": [200.0, -20.0, z], "rotation": [0.0, half, 0.0, half] },
        } },
        { "op": "connect", "id": "l1", "kind": "link", "a": { "occ": "a", "conn": "J1" }, "b": { "occ": "b", "conn": "J1" } },
        { "op": "add-harness", "id": "h1", "name": "Main", "links": ["l1"] },
        { "op": "add-harness-items", "harness": "h1", "list": "bundles", "items": [{ "a": "c1", "b": "c2" }] },
    ]);
    (apply(&doc, &batch).expect("it applies"), sources)
}

fn through(view: &View) -> Vec<(&str, &[String])> {
    let found = view.findings.iter();
    found
        .filter(|f| f.code.starts_with("harness.through-"))
        .map(|f| (f.message.as_str(), f.items.as_slice()))
        .collect()
}

#[test]
fn a_bundle_goes_through_the_points_it_was_given_until_cad_has_it() {
    let (doc, sources) = barred(60.0, json!([]));
    let set = |list: &str, id: &str, set: Value| json!({ "op": "set-harness-items", "harness": "h1", "list": list, "ids": [id], "set": set });
    let points = json!([[10.0, -60.0, 30.0], [310.0, -60.0, 30.0]]);
    let measured = json!({ "tool": "solidcraft", "design": "Sat" });
    let path = json!([[10.0, 10.0, 1.0], [10.0, -90.0, 30.0], [310.0, 10.0, 1.0]]);
    let from_cad = json!({ "lengthMm": 320.0, "measured": measured, "path": path });
    let doc = apply(&doc, &json!([set("bundles", "b1", from_cad.clone())])).expect("applied");
    let shaped = apply(
        &doc,
        &json!([set("bundles", "b1", json!({ "points": points }))]),
    )
    .expect("applied");
    let bundle = |doc: &Document| json!(doc)["harnesses"][0]["bundles"][0].clone();
    let own = bundle(&shaped);
    assert_eq!(
        (own.get("path"), own.get("measured")),
        (None, None),
        "{own}"
    );
    assert_eq!(own["lengthMm"], 320.0);

    let view = prism_systems::view(&shaped, &sources);
    let run = json!(view.harnesses[0].bundles[0].run);
    assert_eq!(run["source"], "shaped");
    for p in points.as_array().expect("points") {
        assert!(run["points"].as_array().expect("a run").contains(p));
    }
    assert_eq!(through(&view), []);

    // A length is typed whatever its shape; between other ends it runs elsewhere.
    let typed = apply(
        &shaped,
        &json!([set("bundles", "b1", json!({ "lengthMm": 400.0 }))]),
    );
    assert_eq!(bundle(&typed.expect("applied"))["points"], points);
    let taken = apply(&shaped, &json!([set("bundles", "b1", from_cad)])).expect("applied");
    assert_eq!(bundle(&taken).get("points"), None);
    let both = set(
        "bundles",
        "b1",
        json!({ "points": points, "path": [[0.0, 0.0, 0.0], [1.0, 0.0, 0.0]] }),
    );
    assert!(apply(&shaped, &json!([both])).is_err());
}

#[test]
fn a_shape_says_which_cad_path_it_was_given_on() {
    let (doc, sources) = barred(60.0, json!([]));
    let with = |doc: &Document, set: Value| {
        let op = json!([{ "op": "set-harness-items", "harness": "h1", "list": "bundles", "ids": ["b1"], "set": set }]);
        apply(doc, &op).expect("applied")
    };
    let id_of = |doc: &Document| {
        json!(prism_systems::view(doc, &sources).harnesses[0].bundles[0].run)["pathId"].clone()
    };
    let path = json!([[10.0, 10.0, 1.0], [10.0, -90.0, 30.0], [310.0, 10.0, 1.0]]);
    let taken = with(&doc, json!({ "path": path }));
    let id = id_of(&taken);
    assert_eq!(id.as_str().map(str::len), Some(16));
    assert_eq!(id_of(&doc), Value::Null);
    // Every point of it counts, and not only some.
    for at in 0..3 {
        let mut other = path.clone();
        other[at][2] = json!(50.0);
        assert_ne!(id_of(&with(&taken, json!({ "path": other }))), id);
    }

    let replaces = |doc: &Document| json!(doc)["harnesses"][0]["bundles"][0]["replaces"].clone();
    let on = with(
        &taken,
        json!({ "points": [[10.0, -60.0, 30.0]], "replaces": id }),
    );
    assert_eq!(replaces(&on), id);
    assert_eq!(replaces(&with(&on, json!({ "path": path }))), Value::Null);
}

#[test]
fn a_branch_stays_where_it_was_put() {
    let (doc, sources) = barred(60.0, json!([]));
    let at = json!([150.0, -80.0, 40.0]);
    let parted = json!([
        { "op": "add-harness-items", "harness": "h1", "list": "nodes", "items": [{ "id": "bp1", "kind": "branch", "at": at }] },
        { "op": "set-harness-items", "harness": "h1", "list": "bundles", "ids": ["b1"], "set": { "b": "bp1" } },
        { "op": "add-harness-items", "harness": "h1", "list": "bundles", "items": [{ "a": "bp1", "b": "c2" }] },
    ]);
    let doc = apply(&doc, &parted).expect("applied");
    let run = |doc: &Document, n: usize| {
        json!(prism_systems::view(doc, &sources).harnesses[0].bundles[n].run)["points"].clone()
    };
    let last = |points: &Value| points.as_array().expect("points").last().cloned();
    assert_eq!(last(&run(&doc, 0)), Some(at.clone()));
    assert_eq!(run(&doc, 1)[0], at);

    // A bundle CAD has shaped says where it ends.
    let there = json!([160.0, 10.0, 90.0]);
    let path = json!([{ "op": "set-harness-items", "harness": "h1", "list": "bundles", "ids": ["b1"],
        "set": { "path": [[10.0, 10.0, 1.0], there] } }]);
    let doc = apply(&doc, &path).expect("applied");
    assert_eq!(last(&run(&doc, 0)), Some(there.clone()));
    assert_eq!(run(&doc, 1)[0], there);
}

#[test]
fn a_harness_shaped_through_a_board_is_a_problem() {
    let (doc, sources) = barred(60.0, json!([]));
    let path = |y: f64| {
        json!([{ "op": "set-harness-items", "harness": "h1", "list": "bundles", "ids": ["b1"],
            "set": { "lengthMm": 320.0, "measured": { "tool": "solidcraft", "design": "Sat" },
                "path": [[10.0, 10.0, 1.0], [10.0, y, 30.0], [310.0, y, 30.0], [310.0, 10.0, 1.0]] } }])
    };
    let shaped = apply(&doc, &path(10.0)).expect("it applies");
    let items = ["h1", "h1/b1", "wall"].map(str::to_owned);
    assert_eq!(
        through(&prism_systems::view(&shaped, &sources)),
        [("B1 passes through wall", items.as_slice())]
    );
    let beside = apply(&doc, &path(-60.0)).expect("it applies");
    assert_eq!(through(&prism_systems::view(&beside, &sources)), []);
}

#[test]
fn an_estimate_goes_round_a_board_in_its_way() {
    let (doc, sources) = barred(120.0, json!([]));
    let view = prism_systems::view(&doc, &sources);
    let run = json!(view.harnesses[0].bundles[0].run);
    assert_eq!(run["source"], "estimated");
    assert_eq!(through(&view), []);
}

/// A part on board a, `height` mm from its underside, between its connector and board b.
fn tower(height: f64) -> Value {
    json!([{ "name": "T1", "boundsMm": { "minMm": [40.0, 0.0, 1.6], "maxMm": [60.0, 30.0, height] } }])
}

#[test]
fn an_estimate_goes_past_a_tall_part_in_its_way() {
    let aside = -400.0;
    let run = |tall: Value| {
        let (doc, sources) = barred(aside, tall);
        let view = prism_systems::view(&doc, &sources);
        assert_eq!(through(&view), []);
        json!(view.harnesses[0].bundles[0].run)
    };
    let plain = run(json!([]));
    assert_ne!(run(tower(200.0)), plain, "it stands in the way");
    assert_eq!(run(tower(8.0)), plain, "it goes over that one already");
}

#[test]
fn a_harness_shaped_through_a_tall_part_is_a_problem() {
    let (doc, sources) = barred(-400.0, tower(50.0));
    let path = json!([{ "op": "set-harness-items", "harness": "h1", "list": "bundles", "ids": ["b1"],
        "set": { "lengthMm": 320.0, "measured": { "tool": "solidcraft", "design": "Sat" },
            "path": [[10.0, 10.0, 1.0], [10.0, 10.0, 30.0], [310.0, 10.0, 30.0], [310.0, 10.0, 1.0]] } }]);
    let shaped = apply(&doc, &path).expect("it applies");
    let items = ["a", "h1", "h1/b1"].map(str::to_owned);
    assert_eq!(
        through(&prism_systems::view(&shaped, &sources)),
        [("B1 passes through T1 on a", items.as_slice())]
    );
}

#[test]
fn a_bundle_shaped_tighter_than_it_may_bend_is_a_problem() {
    let (doc, sources) = barred(-400.0, json!([]));
    let run = json!(prism_systems::view(&doc, &sources).harnesses[0].bundles[0].run);
    let ends = run["points"].as_array().expect("it runs").clone();
    let at = |p: &Value| [0, 1, 2].map(|i| p[i].as_f64().expect("a number"));
    let (from, to) = (at(&ends[0]), at(&ends[ends.len() - 1]));
    // Up 60 mm from each, and round a quarter turn of 20 mm toward the other.
    let leg = |[x, y, z]: [f64; 3], way: f64| {
        let up = (0..=12).map(move |i| [x, y, z + 5.0 * f64::from(i)]);
        up.chain((1..=10).map(move |i| {
            let t = f64::from(i) * std::f64::consts::FRAC_PI_2 / 10.0;
            [
                x + way * 20.0 * (1.0 - t.cos()),
                y,
                z + 60.0 + 20.0 * t.sin(),
            ]
        }))
    };
    let back: Vec<[f64; 3]> = leg(to, -1.0).collect();
    let path: Vec<[f64; 3]> = leg(from, 1.0).chain(back.into_iter().rev()).collect();
    let bends = |ratio: f64| -> Vec<String> {
        let batch = json!([
            { "op": "set-harness", "id": "h1", "defaults": { "odMm": 2.0, "bendRatio": ratio } },
            { "op": "add-harness-items", "harness": "h1", "list": "wires",
              "items": [{ "a": { "at": "c1", "cavity": "1" }, "b": { "at": "c2", "cavity": "1" } }] },
            { "op": "set-harness-items", "harness": "h1", "list": "bundles", "ids": ["b1"],
              "set": { "lengthMm": 440.0, "measured": { "tool": "solidcraft", "design": "Sat" }, "path": path } }]);
        let shaped = apply(&doc, &batch).expect("it applies");
        let found = prism_systems::view(&shaped, &sources).findings;
        let own = found
            .into_iter()
            .filter(|f| f.code == "harness.bend-radius");
        own.map(|f| f.message).collect()
    };
    let tight = bends(15.0);
    assert!(
        tight[0].starts_with("B1 bends tighter than the "),
        "{tight:?}"
    );
    assert!(bends(1.0).is_empty());
}

#[test]
fn nothing_is_said_of_what_stands_where_there_was_room() {
    let (doc, sources) = barred(0.0, json!([]));
    let told = |poses: Value| {
        let doc = apply(&doc, &json!([{ "op": "set-poses", "items": poses }])).expect("it applies");
        through(&prism_systems::view(&doc, &sources)).len()
    };
    // Right over the first connector, which leaves no way out.
    let over = json!({ "translationMm": [-50.0, -20.0, 10.0], "rotation": [0.0, 0.0, 0.0, 1.0] });
    assert_eq!(told(json!({ "wall": over })), 1);
    assert_eq!(told(json!({ "wall": over, "b": null })), 0);
    assert_eq!(told(json!({ "wall": null })), 0);
}

#[test]
fn a_bundle_turns_before_what_its_connector_faces() {
    // A board's edge over the first connector.
    let run = |z: f64| {
        let (doc, sources) = barred(0.0, json!([]));
        let pose = json!({ "translationMm": [-85.0, -20.0, z], "rotation": [0.0, 0.0, 0.0, 1.0] });
        let batch = json!([{ "op": "set-poses", "items": { "wall": pose } }]);
        let view = prism_systems::view(&apply(&doc, &batch).expect("it applies"), &sources);
        let out = json!(view.harnesses[0].bundles[0].run)["points"][1][2].as_f64();
        (through(&view).len(), out.expect("it leaves the connector"))
    };
    let (told, free) = run(150.0);
    assert_eq!(told, 0);
    let (told, held) = run(22.0);
    assert_eq!(told, 0);
    assert!(held < 21.2 && held < free, "{held} {free}");
    // No room for the connector itself.
    assert_eq!(run(8.0).0, 1);
}

#[test]
fn a_cable_is_as_thick_in_a_cross_section_as_its_part_says() {
    let (doc, _) = system(
        &[
            ("a", board([10.0, 20.0], "top", false)),
            ("b", board([50.0, 30.0], "top", false)),
        ],
        &[],
    );
    let sources = json!({
        "boards": { "a@abcdef1": board([10.0, 20.0], "top", false), "b@abcdef1": board([50.0, 30.0], "top", false) },
        "catalog": { "parts": { "cable": { "componentId": "k", "mpn": "CABLE", "harness": { "role": "cable", "odMm": 7.5 } } } },
    });
    let sources: Sources = serde_json::from_value(sources).expect("sources");
    let pose = json!({ "translationMm": [200.0, 0.0, 0.0], "rotation": [0.0, 0.0, 0.0, 1.0] });
    let wire = |n: &str| json!({ "a": { "at": "c1", "cavity": n }, "b": { "at": "c2", "cavity": n }, "cable": "cb1", "core": n });
    let doc = apply(
        &doc,
        &json!([
            { "op": "set-poses", "items": { "b": pose } },
            { "op": "connect", "id": "l1", "kind": "link", "a": { "occ": "a", "conn": "J1" }, "b": { "occ": "b", "conn": "J1" } },
            { "op": "add-harness", "id": "h1", "name": "Main", "links": ["l1"] },
            { "op": "add-harness-items", "harness": "h1", "list": "cables", "items": [{ "kind": "cable", "part": "CABLE" }] },
            { "op": "add-harness-items", "harness": "h1", "list": "wires", "items": [wire("1"), wire("2")] },
            { "op": "add-harness-items", "harness": "h1", "list": "bundles", "items": [{ "a": "c1", "b": "c2" }] },
        ]),
    )
    .expect("a cable");
    let view = json!(prism_systems::view(&doc, &sources));
    let section = &view["harnesses"][0]["bundles"][0]["run"]["section"];
    assert_eq!(section.as_array().map(Vec::len), Some(1), "{section}");
    assert_eq!(section[0]["d"], 7.5);
}
