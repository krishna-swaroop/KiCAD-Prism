//! Packages place as one body (P3-02b, D53): a release freezes its scene and each
//! export's connector frame in its root body frame, and a mate on a package port
//! places the package by that frame.
//!
//! The fixture boards as in `place.rs`: BASE J1 (ADM6-30) on the top side at
//! (125, −105), TOP J1 (ADF6-30) on the bottom side at the same point, 1.6 mm
//! boards, pair gap 5.0 mm. Mated directly, TOP sits at z = 6.6, upright. Neither J1
//! is at its board's origin, so a package that mistook its port's library datum for
//! its body frame would land far off.

mod common;

use common::{case, document};
use prism_systems::pose::Pose;
use prism_systems::release::release;
use prism_systems::sources::{Release, Sources};
use serde_json::{Value, json};

fn board(id: &str, project: &str) -> Value {
    json!({ "id": id, "kind": "board", "name": id.to_uppercase(),
            "source": { "projectId": project, "commit": "abcdef0" } })
}

fn package(id: &str, system: &str) -> Value {
    json!({ "id": id, "kind": "package", "name": id.to_uppercase(),
            "source": { "systemId": system, "release": 1 } })
}

fn export(name: &str, occ: &str, conn: &str) -> Value {
    json!({ "id": format!("x-{name}"), "name": name, "end": { "occ": occ, "conn": conn } })
}

/// A parent with BASE as its root and `pkg` mated on BASE J1 through `port`.
fn parent(system: &str, port: &str) -> Value {
    json!({
        "occurrences": [board("base", "base"), package("pkg", system)],
        "connections": [{ "id": "m1", "kind": "b2b",
                          "a": { "occ": "base", "conn": "J1" }, "b": { "occ": "pkg", "conn": port } }],
    })
}

/// The fixture boards and parts, with no releases.
fn pool() -> Sources {
    case("aligned").1
}

/// Release `doc` as `key` into `sources`, as the backend stores and reads it back.
fn freeze(doc: &Value, sources: &mut Sources, key: &str) -> Value {
    let made = release(&document(doc), sources, key.split('@').next().unwrap());
    assert!(made.blockers.is_empty(), "{:?}", made.blockers);
    let body = made.scene.as_ref().and_then(|s| s.body_box_mm);
    let stored =
        json!({ "exports": made.view.exports, "contains": made.contains, "bodyBoxMm": body });
    let read: Release = serde_json::from_value(stored.clone()).unwrap();
    sources.releases.insert(key.to_owned(), read);
    json!({ "stored": stored, "scene": made.scene })
}

fn view(doc: &Value, sources: &Sources) -> Value {
    json!(prism_systems::view(&document(doc), sources))
}

fn placed<'a>(view: &'a Value, occ: &str) -> &'a Value {
    view["placement"]["occurrences"]
        .as_array()
        .unwrap()
        .iter()
        .find(|o| o["occ"] == occ)
        .unwrap()
}

fn matrix(view: &Value, occ: &str) -> Vec<f64> {
    placed(view, occ)["pose"]["matrix"]
        .as_array()
        .unwrap()
        .iter()
        .map(|v| v.as_f64().unwrap())
        .collect()
}

fn assert_pose(view: &Value, occ: &str, expected: &Pose) {
    let got = matrix(view, occ);
    for (g, e) in got.iter().zip(expected.matrix()) {
        assert!(
            (g - e).abs() < 1e-6,
            "{occ}: {got:?} != {:?}",
            expected.matrix()
        );
    }
}

/// Where TOP sits when mated straight onto BASE: the chain a package must reproduce.
fn direct() -> Pose {
    Pose::from_euler([0.0, 0.0, 6.6], [0.0; 3])
}

fn codes(view: &Value) -> Vec<String> {
    view["findings"]
        .as_array()
        .unwrap()
        .iter()
        .filter_map(|f| f["code"].as_str().filter(|c| c.starts_with("place.")))
        .map(str::to_owned)
        .collect()
}

#[test]
fn a_one_board_package_lands_where_its_board_would() {
    let mut sources = pool();
    let inner =
        json!({ "occurrences": [board("top", "top")], "exports": [export("MEZZ", "top", "J1")] });
    freeze(&inner, &mut sources, "sys_in@1");
    let v = view(&parent("sys_in", "MEZZ"), &sources);
    assert_eq!(placed(&v, "pkg")["source"], "mate");
    assert_pose(&v, "pkg", &direct());
    assert!(codes(&v).is_empty(), "{:?}", codes(&v));
}

/// TOP free at `q` in a package rooted at BASE, exporting TOP J1.
fn offset_inner(q: Value) -> Value {
    json!({
        "occurrences": [board("base", "base"), board("top", "top")],
        "layout3d": { "top": q },
        "exports": [export("MEZZ", "top", "J1")],
    })
}

fn q() -> (Value, Pose) {
    (
        json!({ "x": 10.0, "y": 20.0, "z": 3.0, "rx": 0.0, "ry": 15.0, "rz": 90.0 }),
        Pose::from_euler([10.0, 20.0, 3.0], [0.0, 15.0, 90.0]),
    )
}

#[test]
fn a_port_away_from_the_package_root_places_the_whole_body() {
    let mut sources = pool();
    let (q_json, q) = q();
    let frozen = freeze(&offset_inner(q_json), &mut sources, "sys_in@1");
    // The frozen datum is TOP J1's frame in the package's body: Q ∘ footprint ∘ datum.
    let body = &frozen["stored"]["exports"][0]["connector"]["bodyDatum"];
    let origin: Vec<f64> = serde_json::from_value(body["origin"].clone()).unwrap();
    let expected = q.point([125.0, -105.0, -1.6]);
    for i in 0..3 {
        assert!(
            (origin[i] - expected[i]).abs() < 1e-6,
            "{origin:?} != {expected:?}"
        );
    }
    let v = view(&parent("sys_in", "MEZZ"), &sources);
    // pose(pkg) ∘ Q puts TOP where the direct mate does.
    assert_pose(&v, "pkg", &direct().then(&q.inverse()));
    assert!(codes(&v).is_empty(), "{:?}", codes(&v));
}

#[test]
fn a_package_nested_two_levels_flattens_to_the_same_chain() {
    let mut sources = pool();
    let (q_json, q) = q();
    freeze(&offset_inner(q_json), &mut sources, "sys_in@1");
    let q2 = Pose::from_euler([-5.0, 7.0, 2.0], [30.0, 0.0, -30.0]);
    let mid = json!({
        "occurrences": [board("base", "base"), package("inner", "sys_in")],
        "layout3d": { "inner": { "x": -5.0, "y": 7.0, "z": 2.0, "rx": 30.0, "ry": 0.0, "rz": -30.0 } },
        "exports": [export("OUTER", "inner", "MEZZ")],
    });
    let frozen = freeze(&mid, &mut sources, "sys_mid@1");
    // F20: the port remembers where it comes from, outermost first, through both releases.
    assert_eq!(
        frozen["stored"]["exports"][0]["path"],
        json!(["INNER", "TOP"])
    );
    let v = view(&parent("sys_mid", "OUTER"), &sources);
    assert_eq!(placed(&v, "pkg")["source"], "mate");
    assert_pose(&v, "pkg", &direct().then(&q2.then(&q).inverse()));
}

#[test]
fn a_release_without_frozen_frames_cannot_be_placed_by_a_mate() {
    let mut sources = pool();
    let (q_json, _) = q();
    freeze(&offset_inner(q_json), &mut sources, "sys_in@1");
    let old = sources.releases.get_mut("sys_in@1").unwrap();
    for e in &mut old.exports {
        e.connector.as_mut().unwrap().body_datum = None;
    }
    let v = view(&parent("sys_in", "MEZZ"), &sources);
    assert_eq!(placed(&v, "pkg")["source"], "unplaced");
    assert_eq!(codes(&v), ["place.datum-missing"]);
}

#[test]
fn a_release_freezes_its_scene_and_leaves_unplaced_parts_unplaced() {
    let mut sources = pool();
    let (q_json, q) = q();
    let mut inner = offset_inner(q_json);
    inner["occurrences"]
        .as_array_mut()
        .unwrap()
        .push(board("spare", "top"));
    inner["occurrences"][0]["source"]["follow"] = json!(true);
    inner["exports"]
        .as_array_mut()
        .unwrap()
        .push(export("LOOSE", "spare", "J1"));
    let frozen = freeze(&inner, &mut sources, "sys_in@1");
    let scene = &frozen["scene"];
    assert_eq!(scene["root"], "base");
    let by: Vec<(&str, &str)> = scene["occurrences"]
        .as_array()
        .unwrap()
        .iter()
        .map(|o| (o["occ"].as_str().unwrap(), o["placedBy"].as_str().unwrap()))
        .collect();
    assert_eq!(
        by,
        [("base", "root"), ("top", "free"), ("spare", "unplaced")]
    );
    let top = &scene["occurrences"][1];
    assert_eq!(top["kind"], "board");
    assert_eq!(
        top["source"],
        json!({ "projectId": "top", "commit": "abcdef0" })
    );
    let m: Vec<f64> = serde_json::from_value(top["pose"]["matrix"].clone()).unwrap();
    assert!(m.iter().zip(q.matrix()).all(|(a, b)| (a - b).abs() < 1e-6));
    assert!(scene["occurrences"][0]["source"].get("follow").is_none());
    // An export on an unplaced occurrence freezes no body datum.
    let exports = &frozen["stored"]["exports"];
    assert!(exports[0]["connector"].get("bodyDatum").is_some());
    assert!(exports[1]["connector"].get("bodyDatum").is_none());
}

fn at(z: f64) -> Value {
    json!({ "x": 0.0, "y": 0.0, "z": z, "rx": 0.0, "ry": 0.0, "rz": 0.0 })
}

fn bounds(frozen: &Value) -> [[f64; 3]; 2] {
    let b = &frozen["scene"]["bodyBoxMm"];
    [
        serde_json::from_value(b["minMm"].clone()).unwrap(),
        serde_json::from_value(b["maxMm"].clone()).unwrap(),
    ]
}

#[test]
fn a_release_freezes_the_box_round_its_bodies_and_a_package_collides_with_it() {
    let mut sources = pool();
    let one =
        json!({ "occurrences": [board("top", "top")], "exports": [export("MEZZ", "top", "J1")] });
    let [lo, hi] = bounds(&freeze(&one, &mut sources, "sys_in@1"));
    assert!(
        (lo[2] + 1.6).abs() < 1e-9 && hi[2].abs() < 1e-9,
        "{lo:?} {hi:?}"
    );
    assert!(lo[0] < hi[0] && lo[1] < hi[1]);
    let two = offset_inner(at(30.0));
    let [lo2, hi2] = bounds(&freeze(&two, &mut sources, "sys_two@1"));
    assert!((lo2[2] + 1.6).abs() < 1e-9 && (hi2[2] - 30.0).abs() < 1e-9);

    // The package free 50 mm over BASE; a route up past it and back onto its port goes through it.
    let ops: Vec<Value> = serde_json::from_value(json!([
        { "op": "add-harness", "id": "h1", "name": "BASE to PKG" },
        { "op": "add-harness-end", "harness": "h1", "id": "e1", "occ": "base", "conn": "J1" },
        { "op": "add-harness-end", "harness": "h1", "id": "e2", "occ": "pkg", "conn": "MEZZ" },
        { "op": "add-bundle", "harness": "h1", "id": "b1", "a": "e1", "b": "e2" },
    ]))
    .unwrap();
    let mut doc = json!({
        "occurrences": [board("base", "base"), package("pkg", "sys_in")],
        "layout3d": { "pkg": at(50.0) },
    });
    doc = json!(
        prism_systems::ops::apply(&document(&doc), &ops, "ana", "2026-12-06T00:00:00Z").unwrap()
    );
    let v = view(&doc, &sources);
    let suggested = &v["harnesses"][0]["bundles"][0]["suggestedMm"];
    assert!(suggested.is_array(), "{suggested}");
    let route: Vec<Value> = serde_json::from_value(json!([
        { "op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": [{ "x": 125, "y": -105, "z": 60 }] }
    ]))
    .unwrap();
    doc = json!(
        prism_systems::ops::apply(&document(&doc), &route, "ana", "2026-12-06T00:00:00Z").unwrap()
    );
    let found: Vec<String> = view(&doc, &sources)["findings"]
        .as_array()
        .unwrap()
        .iter()
        .filter(|f| f["code"] == "harness.route-collides")
        .map(|f| f["message"].as_str().unwrap().to_owned())
        .collect();
    assert_eq!(found, ["BASE to PKG: b1 passes through PKG"]);
}
