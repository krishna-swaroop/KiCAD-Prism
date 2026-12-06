//! 3D placement (PHASE3-DESIGN §8): the datum chain, the root, free poses and missing data.
//!
//! The fixture boards: BASE J1 (ADM6-30) on the top side at (125, −105), TOP J1
//! (ADF6-30) on the bottom side at the same point, boards 1.6 mm thick, pair gap
//! 5.0 mm. Datums sit on the footprint origin, normal +Z, key +X.

mod common;

use common::{case, document};
use prism_systems::ops;
use prism_systems::sources::Sources;
use serde_json::{Value, json};

fn view(doc: &Value, sources: &Sources) -> Value {
    json!(prism_systems::view(&document(doc), sources))
}

fn apply(doc: &Value, batch: Value) -> Result<Value, ops::Refusal> {
    let batch = batch.as_array().unwrap().clone();
    ops::apply_checked(
        &document(doc),
        &batch,
        "ana",
        "2026-12-04T00:00:00Z",
        None,
        None,
    )
    .map(|d| json!(d))
}

fn placed<'a>(view: &'a Value, occ: &str) -> &'a Value {
    view["placement"]["occurrences"]
        .as_array()
        .unwrap()
        .iter()
        .find(|o| o["occ"] == occ)
        .unwrap()
}

fn pose(view: &Value, occ: &str) -> [f64; 6] {
    let p = &placed(view, occ)["pose"];
    ["x", "y", "z", "rx", "ry", "rz"].map(|k| p[k].as_f64().unwrap())
}

fn codes(view: &Value) -> Vec<String> {
    view["findings"]
        .as_array()
        .unwrap()
        .iter()
        .filter_map(|f| {
            f["code"]
                .as_str()
                .filter(|c| c.starts_with("place."))
                .map(str::to_owned)
        })
        .collect()
}

#[test]
fn a_mate_stacks_the_child_the_gap_and_a_board_above_the_root() {
    let (doc, sources, _) = case("aligned");
    let v = view(&doc, &sources);
    assert_eq!(v["placement"]["root"], "base");
    assert_eq!(placed(&v, "base")["source"], "root");
    assert_eq!(placed(&v, "top")["source"], "mate");
    assert_eq!(placed(&v, "top")["via"], "m1");
    // TOP's J1 is on its back: its bottom surface sits 5.0 mm up, its top 1.6 mm higher, upright.
    assert_eq!(pose(&v, "top"), [0.0, 0.0, 6.6, 0.0, 0.0, 0.0]);
    let matrix = placed(&v, "top")["pose"]["matrix"]
        .as_array()
        .unwrap()
        .len();
    assert_eq!(matrix, 16);
    assert!(codes(&v).is_empty());
}

#[test]
fn an_opposite_key_turns_the_child_half_a_turn_about_the_connector() {
    let (doc, sources, _) = case("opposite");
    let v = view(&doc, &sources);
    // A half turn about the connector at (125, −105) moves TOP's origin to (250, −210).
    assert_eq!(pose(&v, "top"), [250.0, -210.0, 6.6, 0.0, 0.0, 180.0]);
}

#[test]
fn a_right_angle_partner_stands_the_child_up() {
    let (doc, sources, _) = case("right-angle");
    let v = view(&doc, &sources);
    assert_eq!(pose(&v, "top")[3], 90.0);
}

#[test]
fn missing_data_leaves_the_child_unplaced_and_names_why() {
    for (name, code) in [
        ("either", "place.key-open"),
        ("no-gap", "place.gap-missing"),
        ("no-datums", "place.datum-missing"),
    ] {
        let (doc, sources, _) = case(name);
        let v = view(&doc, &sources);
        assert_eq!(placed(&v, "top")["source"], "unplaced", "{name}");
        assert_eq!(codes(&v), [code], "{name}");
    }
}

#[test]
fn the_root_can_be_any_occurrence() {
    let (doc, sources, _) = case("aligned");
    let doc = apply(&doc, json!([{ "op": "set-root", "id": "top" }])).unwrap();
    assert_eq!(doc["rootOccurrence"], "top");
    let v = view(&doc, &sources);
    assert_eq!(v["placement"]["root"], "top");
    assert_eq!(pose(&v, "base"), [0.0, 0.0, -6.6, 0.0, 0.0, 0.0]);
    let cleared = apply(&doc, json!([{ "op": "set-root", "id": null }])).unwrap();
    assert!(cleared.get("rootOccurrence").is_none());
}

#[test]
fn an_unmated_occurrence_takes_its_free_pose() {
    let (doc, sources, _) = case("aligned");
    let doc = apply(
        &doc,
        json!([{ "op": "add-occurrence", "id": "spare", "kind": "board", "name": "SPARE",
                 "source": { "projectId": "top", "commit": "abcdef0" } }]),
    )
    .unwrap();
    assert_eq!(placed(&view(&doc, &sources), "spare")["source"], "unplaced");
    let posed = apply(
        &doc,
        json!([{ "op": "set-pose", "id": "spare", "pose": { "x": 200, "z": 10, "rz": 90 } }]),
    )
    .unwrap();
    assert_eq!(
        posed["layout3d"]["spare"],
        json!({ "x": 200.0, "y": 0.0, "z": 10.0, "rx": 0.0, "ry": 0.0, "rz": 90.0 })
    );
    let v = view(&posed, &sources);
    assert_eq!(placed(&v, "spare")["source"], "free");
    assert_eq!(pose(&v, "spare"), [200.0, 0.0, 10.0, 0.0, 0.0, 90.0]);
    let cleared = apply(&posed, json!([{ "op": "clear-pose", "id": "spare" }])).unwrap();
    assert!(cleared.get("layout3d").is_none());
    let removed = apply(
        &posed,
        json!([{ "op": "remove-occurrence", "id": "spare" }]),
    )
    .unwrap();
    assert!(removed.get("layout3d").is_none());
}

#[test]
fn a_free_pose_on_a_mated_occurrence_is_kept_but_not_used() {
    let (doc, sources, _) = case("aligned");
    let doc = apply(
        &doc,
        json!([{ "op": "set-pose", "id": "top", "pose": { "x": 1 } }]),
    )
    .unwrap();
    let v = view(&doc, &sources);
    assert_eq!(pose(&v, "top")[0], 0.0);
    assert_eq!(codes(&v), ["place.pose-ignored"]);
}

#[test]
fn the_root_moves_to_its_stored_pose_and_its_mates_go_with_it() {
    let (doc, sources, _) = case("aligned");
    let before = view(&doc, &sources);
    let moved = apply(
        &doc,
        json!([{ "op": "set-pose", "id": "base", "pose": { "x": 10 } }]),
    )
    .unwrap();
    let v = view(&moved, &sources);
    assert_eq!(placed(&v, "base")["source"], "root");
    assert_eq!(pose(&v, "base")[0], 10.0);
    assert_eq!(pose(&v, "top")[0], pose(&before, "top")[0] + 10.0);
    assert!(codes(&v).is_empty());
}

#[test]
fn a_pose_must_be_numbers_within_bounds() {
    let (doc, _, _) = case("aligned");
    for pose in [
        json!({ "x": "1" }),
        json!({ "w": 1 }),
        json!({ "rz": 400 }),
        json!(3),
    ] {
        let refused = apply(
            &doc,
            json!([{ "op": "set-pose", "id": "top", "pose": pose }]),
        )
        .unwrap_err();
        assert_eq!(refused.reason, "invalid", "{pose}");
    }
    let missing = apply(&doc, json!([{ "op": "clear-pose", "id": "top" }])).unwrap_err();
    assert_eq!(missing.reason, "not-found");
}

#[test]
fn a_pose_patch_keeps_the_fields_it_leaves_out_and_pins_the_root() {
    let (doc, _, _) = case("aligned");
    let doc = apply(
        &doc,
        json!([{ "op": "set-pose", "id": "top", "pose": { "x": 1, "rz": 30 } },
               { "op": "set-pose", "id": "top", "pose": { "z": 2 } }]),
    )
    .unwrap();
    assert_eq!(
        doc["layout3d"]["top"],
        json!({ "x": 1.0, "y": 0.0, "z": 2.0, "rx": 0.0, "ry": 0.0, "rz": 30.0 })
    );
    assert_eq!(doc["rootOccurrence"], "base");
}

#[test]
fn an_offset_datum_is_mirrored_into_the_body_frame() {
    // Both datums 3 mm along +X and 2 mm down (KiCad's +Y) from the footprint origin.
    // BASE's sits at (128, −107); TOP's J1 is on the back, so its datum is at
    // (128, −103) in TOP's frame, and TOP moves 4 mm down to bring them together.
    let (doc, mut sources, _) = case("aligned");
    for part in sources.catalog.parts.values_mut() {
        if let Some(d) = part.datum.as_mut() {
            d.origin = [3.0, 2.0, 0.0];
        }
    }
    let v = view(&doc, &sources);
    assert_eq!(pose(&v, "top"), [0.0, -4.0, 6.6, 0.0, 0.0, 0.0]);
}

#[test]
fn a_second_mate_on_the_same_chain_closes_with_a_zero_tolerance() {
    let (mut doc, mut sources, _) = case("aligned");
    for pair in sources.catalog.pairs.values_mut() {
        pair.mated_gap_tol_mm = Some(0.0);
    }
    let mut again = doc["connections"][0].clone();
    again["id"] = json!("m2");
    doc["connections"].as_array_mut().unwrap().push(again);
    let v = view(&doc, &sources);
    let loops = v["placement"]["loops"].as_array().unwrap();
    assert_eq!(loops.len(), 1);
    assert_eq!(loops[0]["connection"], "m2");
    assert_eq!(loops[0]["offsetMm"], 0.0);
    assert!(!codes(&v).contains(&"place.loop-mismatch".to_owned()));
}

#[test]
fn a_skewed_key_within_the_catalog_tolerance_is_squared_up() {
    let (doc, mut sources, _) = case("aligned");
    for part in sources.catalog.parts.values_mut() {
        if let Some(d) = part.datum.as_mut() {
            d.key = [1.0, 0.0, 0.005];
        }
    }
    let v = view(&doc, &sources);
    assert_eq!(placed(&v, "top")["source"], "mate");
    for part in sources.catalog.parts.values_mut() {
        if let Some(d) = part.datum.as_mut() {
            d.key = [1.0, 0.0, 0.1];
        }
    }
    let v = view(&doc, &sources);
    assert_eq!(placed(&v, "top")["source"], "unplaced");
    assert!(codes(&v).contains(&"place.datum-skew".to_owned()));
}

// Footprint datums (D61): one MPN drawn with different footprint origins on different boards.

const BASE_FOOTPRINT: &str = "PrismFixture:Samtec_ADM6-30-03.5-L-4-0-A";

/// The `aligned` case with BASE J1's footprint id replaced and ADM6-30's footprint datums set;
/// the part datum moves to a far origin, so a view that uses it shows.
fn footprint_case(footprint: &str, datums: Value) -> (Value, Sources) {
    let record = common::record();
    let mut boards = record["boards"].as_object().unwrap().clone();
    let mut case = record["cases"]
        .as_array()
        .unwrap()
        .iter()
        .find(|c| c["name"] == "aligned")
        .unwrap()
        .clone();
    let digest = case["sources"]["boards"]["base@abcdef0"]["board"]
        .as_str()
        .unwrap()
        .to_owned();
    let board = boards.get_mut(&digest).unwrap();
    for component in board[0]["components"].as_array_mut().unwrap() {
        if component["reference"] == "J1" {
            component["footprint"] = json!(footprint);
        }
    }
    let part = &mut case["sources"]["catalog"]["parts"]["adm6-30"];
    part["datum"]["origin"] = json!([40.0, 0.0, 0.0]);
    part["footprintDatums"] = datums;
    let pool = common::sources(&case, &boards);
    (case["document"].clone(), pool)
}

fn at(x: f64) -> Value {
    json!({ "datum": { "origin": [x, 0.0, 0.0], "normal": [0.0, 0.0, 1.0], "key": [1.0, 0.0, 0.0] } })
}

#[test]
fn one_mpn_with_two_footprints_places_by_each_footprints_datum() {
    let datums = json!({ BASE_FOOTPRINT: at(0.0), "PrismAlt:Samtec_ADM6-30_Shifted": at(3.0) });
    let (doc, sources) = footprint_case(BASE_FOOTPRINT, datums.clone());
    let v = view(&doc, &sources);
    assert_eq!(pose(&v, "top"), [0.0, 0.0, 6.6, 0.0, 0.0, 0.0]);
    assert!(codes(&v).is_empty());
    // The same part on a board whose footprint origin sits 3 mm off: its own datum puts the
    // partner board 3 mm along +X.
    let (doc, sources) = footprint_case("PrismAlt:Samtec_ADM6-30_Shifted", datums);
    let v = view(&doc, &sources);
    assert_eq!(pose(&v, "top"), [3.0, 0.0, 6.6, 0.0, 0.0, 0.0]);
    assert!(codes(&v).is_empty());
}

#[test]
fn a_footprint_key_matches_the_full_id_first_then_the_name() {
    // A board that renamed its library still matches on the name after the colon.
    let (doc, sources) = footprint_case(
        "Renamed:Samtec_ADM6-30-03.5-L-4-0-A",
        json!({ BASE_FOOTPRINT: at(2.0) }),
    );
    assert_eq!(pose(&view(&doc, &sources), "top")[0], 2.0);
    // The full id wins over a key that only shares the name.
    let (doc, sources) = footprint_case(
        BASE_FOOTPRINT,
        json!({ "Other:Samtec_ADM6-30-03.5-L-4-0-A": at(2.0), BASE_FOOTPRINT: at(1.0) }),
    );
    assert_eq!(pose(&view(&doc, &sources), "top")[0], 1.0);
    // A key written as the name alone matches any library.
    let (doc, sources) = footprint_case(
        "Renamed:Samtec_ADM6-30-03.5-L-4-0-A",
        json!({ "Samtec_ADM6-30-03.5-L-4-0-A": at(4.0), "Other:Samtec_ADM6-30-03.5-L-4-0-A": at(2.0) }),
    );
    assert_eq!(pose(&view(&doc, &sources), "top")[0], 4.0);
    // Two library keys share the board's name and neither is its full id: ambiguous, so the
    // part datum is used.
    let (doc, sources) = footprint_case(
        "Renamed:Samtec_ADM6-30-03.5-L-4-0-A",
        json!({ "A:Samtec_ADM6-30-03.5-L-4-0-A": at(2.0), "B:Samtec_ADM6-30-03.5-L-4-0-A": at(4.0) }),
    );
    assert_eq!(pose(&view(&doc, &sources), "top")[0], 40.0);
}

#[test]
fn a_footprint_without_a_datum_falls_back_to_the_part_datum() {
    let (doc, sources) = footprint_case(BASE_FOOTPRINT, json!({ "Other:Elsewhere": at(1.0) }));
    let v = view(&doc, &sources);
    assert_eq!(pose(&v, "top"), [40.0, 0.0, 6.6, 0.0, 0.0, 0.0]);
    let (doc, sources) = footprint_case(BASE_FOOTPRINT, json!({}));
    assert_eq!(pose(&view(&doc, &sources), "top")[0], 40.0);
}

#[test]
fn an_unreadable_footprint_datum_is_reported_for_that_footprint_and_not_replaced() {
    let (doc, sources) = footprint_case(
        BASE_FOOTPRINT,
        json!({ BASE_FOOTPRINT: { "datumError": "Normal and Key must be perpendicular" } }),
    );
    let v = view(&doc, &sources);
    assert_eq!(placed(&v, "top")["source"], "unplaced");
    let messages: Vec<&str> = v["findings"]
        .as_array()
        .unwrap()
        .iter()
        .filter(|f| f["code"] == "place.datum-missing")
        .filter_map(|f| f["message"].as_str())
        .collect();
    assert_eq!(messages.len(), 1);
    assert!(
        messages[0].contains(&format!(
            "footprint {BASE_FOOTPRINT}: Normal and Key must be perpendicular"
        )),
        "{}",
        messages[0]
    );
    let base = v["occurrences"]
        .as_array()
        .unwrap()
        .iter()
        .find(|o| o["id"] == "base")
        .unwrap();
    assert_eq!(base["connectors"][0]["hasDatum"], false);
}
