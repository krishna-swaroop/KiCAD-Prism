//! P3-03: harness routes in 3D (PHASE3-DESIGN D54–D56): routed length, length source,
//! length mismatch and the bend check.
//!
//! The `aligned` boards, unmated: BASE is the root, TOP is free at z = 50. BASE J1's datum
//! origin is its footprint origin (125, −105, 0); TOP J1 is on TOP's back, 1.6 mm thick, so
//! its datum origin sits at (125, −105, 48.4) in the root frame.

mod common;

use common::{case, document};
use prism_systems::ops;
use prism_systems::sources::Sources;
use serde_json::{Value, json};

/// Four waypoints from BASE J1 to TOP J1: legs 10, 20, 30, 20 and 8.4 mm (88.4 in all), right
/// angles everywhere, the tightest turn 8.4 / 2 = 4.2 mm at the last waypoint.
fn detour() -> Value {
    json!([
        { "x": 125, "y": -105, "z": 10 },
        { "x": 125, "y": -85, "z": 10 },
        { "x": 125, "y": -85, "z": 40 },
        { "x": 125, "y": -105, "z": 40 }
    ])
}

fn apply(doc: &Value, batch: Value) -> Result<Value, ops::Refusal> {
    let batch = batch.as_array().unwrap().clone();
    ops::apply(&document(doc), &batch, "ana", "2026-12-04T00:00:00Z").map(|d| json!(d))
}

/// One harness BASE J1 → TOP J1, bundle b1 straight between them, two wires.
fn routed(extra: Value) -> (Value, Sources) {
    let (doc, sources, _) = case("aligned");
    let mut batch = vec![
        json!({ "op": "disconnect", "id": "m1" }),
        json!({ "op": "set-pose", "id": "top", "pose": { "z": 50 } }),
        json!({ "op": "add-harness", "id": "h1", "name": "BASE to TOP", "defaults": { "endAllowanceMm": 10 } }),
        json!({ "op": "add-harness-end", "harness": "h1", "id": "e1", "occ": "base", "conn": "J1" }),
        json!({ "op": "add-harness-end", "harness": "h1", "id": "e2", "occ": "top", "conn": "J1" }),
        json!({ "op": "add-bundle", "harness": "h1", "id": "b1", "a": "e1", "b": "e2" }),
        json!({ "op": "add-wire", "harness": "h1", "id": "w1", "a": { "end": "e1", "cavity": "A01" },
                "b": { "end": "e2", "cavity": "A01" }, "type": "W26" }),
        json!({ "op": "add-wire", "harness": "h1", "id": "w2", "a": { "end": "e1", "cavity": "A02" },
                "b": { "end": "e2", "cavity": "A02" }, "type": "W26" }),
    ];
    batch.extend(extra.as_array().cloned().unwrap_or_default());
    (
        apply(&doc, json!(batch)).unwrap_or_else(|r| panic!("{r:?}")),
        sources,
    )
}

/// `sources` with a wire part `W26` of this role, OD and conductor count.
fn with_wire(mut sources: Sources, harness: Value) -> Sources {
    let part = serde_json::from_value(json!({
        "componentId": "c-w26", "mpn": "W26", "harness": harness
    }))
    .unwrap();
    sources.catalog.parts.insert("w26".to_owned(), part);
    sources
}

fn view(doc: &Value, sources: &Sources) -> Value {
    json!(prism_systems::view(&document(doc), sources))
}

fn codes(view: &Value) -> Vec<String> {
    let mut found: Vec<String> = view["findings"]
        .as_array()
        .unwrap()
        .iter()
        .filter_map(|f| f["code"].as_str())
        .filter(|c| {
            ["harness.length-", "harness.tight-bend", "harness.od-"]
                .iter()
                .any(|p| c.starts_with(p))
        })
        .map(str::to_owned)
        .collect();
    found.sort();
    found
}

fn close(value: &Value, expected: f64) {
    let got = value
        .as_f64()
        .unwrap_or_else(|| panic!("{value} is not a number"));
    assert!((got - expected).abs() < 1e-6, "{got} != {expected}");
}

#[test]
fn an_empty_route_runs_straight_between_the_connector_datums() {
    let (doc, sources) = routed(json!([
        { "op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": [] }
    ]));
    let v = view(&doc, &sources);
    let h = &v["harnesses"][0];
    close(&h["bundles"][0]["routedMm"], 48.4);
    assert_eq!(h["bundles"][0]["minBendMm"], Value::Null);
    assert_eq!(h["bundles"][0]["lengthSource"], "routed");
    assert_eq!(h["bundles"][0]["lengthMm"], Value::Null);
    // The wire takes the routed length plus the end allowance at both ends.
    close(&h["wires"][0]["lengthMm"], 68.4);
    assert_eq!(h["wires"][0]["lengthSource"], "routed");
    assert!(codes(&v).is_empty(), "{:?}", codes(&v));
}

#[test]
fn an_unrouted_bundle_has_no_routed_length_but_uses_its_suggested_route() {
    let (doc, sources) = routed(json!([]));
    let b = &view(&doc, &sources)["harnesses"][0]["bundles"][0];
    assert_eq!(b["routedMm"], Value::Null);
    // Until a length is typed or a route stored, wires use the suggested route's length.
    let suggested = b["suggestedMm"].as_array().expect("a suggestion");
    let mut path = vec![b["pointsMm"][0].clone()];
    path.extend(suggested.iter().cloned());
    path.push(b["pointsMm"][1].clone());
    let along: f64 = path
        .windows(2)
        .map(|w| {
            (0..3)
                .map(|k| w[1][k].as_f64().unwrap() - w[0][k].as_f64().unwrap())
                .map(|d| d * d)
                .sum::<f64>()
                .sqrt()
        })
        .sum();
    assert_eq!(b["lengthSource"], "suggested");
    assert!(
        (b["usedMm"].as_f64().unwrap() - along).abs() < 0.01,
        "{along}"
    );
    let points = b["pointsMm"].as_array().unwrap();
    assert_eq!(points.len(), 2);
    let gap: f64 = (0..3)
        .map(|k| points[1][k].as_f64().unwrap() - points[0][k].as_f64().unwrap())
        .map(|d| d * d)
        .sum::<f64>()
        .sqrt();
    assert!((gap - 48.4).abs() < 1e-6, "{gap}");
}

#[test]
fn waypoints_give_the_polyline_length_and_its_tightest_turn() {
    let (doc, sources) = routed(json!([
        { "op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": detour() }
    ]));
    assert_eq!(doc["harnesses"][0]["bundles"][0]["route"][1]["y"], -85.0);
    let b = &view(&doc, &sources)["harnesses"][0]["bundles"][0];
    close(&b["routedMm"], 88.4);
    close(&b["minBendMm"], 4.2);
    // Both anchors and every waypoint, in order.
    assert_eq!(
        b["pointsMm"].as_array().unwrap().len(),
        detour().as_array().unwrap().len() + 2
    );
}

#[test]
fn a_typed_length_wins_and_a_far_one_is_a_mismatch() {
    let (doc, sources) = routed(json!([
        { "op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": detour() },
        { "op": "set-bundle", "harness": "h1", "bundle": "b1", "lengthMm": 100 }
    ]));
    let v = view(&doc, &sources);
    let h = &v["harnesses"][0];
    assert_eq!(h["bundles"][0]["lengthSource"], "typed");
    close(&h["wires"][0]["lengthMm"], 120.0);
    assert_eq!(h["wires"][0]["lengthSource"], "typed");
    assert_eq!(codes(&v), ["harness.length-mismatch"]);
    let finding = v["findings"]
        .as_array()
        .unwrap()
        .iter()
        .find(|f| f["code"] == "harness.length-mismatch")
        .unwrap();
    assert_eq!(finding["key"], "harness.length-mismatch:h1/b1");
    // Within 5 %: no finding.
    let near = apply(
        &doc,
        json!([{ "op": "set-bundle", "harness": "h1", "bundle": "b1", "lengthMm": 90 }]),
    )
    .unwrap();
    assert!(codes(&view(&near, &sources)).is_empty());
}

#[test]
fn each_placed_end_carries_its_connector_frame_and_an_unplaced_one_none() {
    let (doc, sources) = routed(json!([]));
    let h = &view(&doc, &sources)["harnesses"][0];
    let points = h["bundles"][0]["pointsMm"].as_array().unwrap();
    for (end, at) in h["ends"]
        .as_array()
        .unwrap()
        .iter()
        .zip([&points[0], &points[1]])
    {
        let pose = &end["pose"];
        for k in 0..3 {
            close(&pose["origin"][k], at[k].as_f64().unwrap());
        }
        let unit = |v: &Value| (0..3).map(|k| v[k].as_f64().unwrap().powi(2)).sum::<f64>();
        assert!(
            (unit(&pose["normal"]) - 1.0).abs() < 1e-9 && (unit(&pose["key"]) - 1.0).abs() < 1e-9
        );
        let dot: f64 = (0..3)
            .map(|k| pose["normal"][k].as_f64().unwrap() * pose["key"][k].as_f64().unwrap())
            .sum();
        assert!(dot.abs() < 1e-9, "{dot}");
    }
    let (doc, sources) = routed(json!([{ "op": "clear-pose", "id": "top" }]));
    let h = &view(&doc, &sources)["harnesses"][0];
    let poses: Vec<bool> = h["ends"]
        .as_array()
        .unwrap()
        .iter()
        .map(|e| e["pose"].is_null())
        .collect();
    assert_eq!(poses.iter().filter(|p| **p).count(), 1, "{poses:?}");
}

#[test]
fn an_unplaced_occurrence_anchors_nothing() {
    let (doc, sources) = routed(json!([
        { "op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": [] },
        { "op": "clear-pose", "id": "top" }
    ]));
    let v = view(&doc, &sources);
    let h = &v["harnesses"][0];
    assert_eq!(h["bundles"][0]["routedMm"], Value::Null);
    assert_eq!(h["bundles"][0]["pointsMm"], Value::Null);
    assert_eq!(h["bundles"][0]["lengthSource"], "none");
    assert_eq!(h["wires"][0]["lengthMm"], Value::Null);
    assert_eq!(h["wires"][0]["lengthSource"], "none");
    assert_eq!(codes(&v), ["harness.length-missing"]);
    let unplaced: Vec<&str> = v["findings"]
        .as_array()
        .unwrap()
        .iter()
        .filter(|f| f["code"] == "harness.unplaced")
        .filter_map(|f| f["message"].as_str())
        .collect();
    assert_eq!(unplaced.len(), 1);
    assert!(unplaced[0].contains("no 3D position for"), "{unplaced:?}");
}

#[test]
fn an_unplaced_occurrence_gets_a_warning_whose_fix_places_it() {
    let (doc, sources) = routed(json!([{ "op": "clear-pose", "id": "top" }]));
    let v = view(&doc, &sources);
    let finding = v["findings"]
        .as_array()
        .unwrap()
        .iter()
        .find(|f| f["code"] == "harness.occurrence-unplaced")
        .expect("a warning for TOP")
        .clone();
    assert_eq!(
        (&finding["severity"], &finding["items"]),
        (&json!("warning"), &json!(["top"]))
    );
    let op = finding["action"]["op"].clone();
    assert_eq!((&op["op"], &op["id"]), (&json!("set-pose"), &json!("top")));
    let placed = apply(&doc, json!([op])).unwrap();
    let after = view(&placed, &sources);
    assert!(
        !after["findings"]
            .as_array()
            .unwrap()
            .iter()
            .any(|f| f["code"] == "harness.occurrence-unplaced" || f["code"] == "harness.unplaced"),
        "{}",
        after["findings"]
    );
    assert!(
        after["harnesses"][0]["bundles"][0]["pointsMm"].is_array(),
        "the bundle can be drawn now"
    );
}

#[test]
fn a_placed_harness_has_no_unplaced_finding() {
    let (doc, sources) = routed(json!([]));
    let v = view(&doc, &sources);
    assert!(
        !v["findings"]
            .as_array()
            .unwrap()
            .iter()
            .any(|f| f["code"] == "harness.unplaced"),
        "{}",
        v["findings"]
    );
}

#[test]
fn the_bend_check_needs_a_ratio_and_an_od() {
    let route = json!([
        { "op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": detour() }
    ]);
    // No ratio: no check, whatever the OD.
    let (doc, sources) = routed(route.clone());
    assert!(codes(&view(&doc, &sources)).is_empty());
    // A ratio and no OD in the catalog: od-missing, once for the harness.
    let ratio = |r: f64| {
        let mut batch = route.as_array().unwrap().clone();
        batch.push(json!({ "op": "set-harness", "harness": "h1", "defaults": { "endAllowanceMm": 10, "bendRatio": r } }));
        routed(json!(batch))
    };
    let (doc, sources) = ratio(2.0);
    assert_eq!(doc["harnesses"][0]["defaults"]["bendRatio"], 2.0);
    assert_eq!(codes(&view(&doc, &sources)), ["harness.od-missing"]);
    // Two 1.5 mm wires side by side: packed OD 3 mm. Ratio 2 → 6 mm > 4.2 mm: tight.
    let wire = json!({ "role": "wire", "odMm": 1.5 });
    let v = view(&doc, &with_wire(sources.clone(), wire.clone()));
    assert_eq!(codes(&v), ["harness.tight-bend"]);
    assert!(
        v["findings"]
            .as_array()
            .unwrap()
            .iter()
            .any(|f| f["key"] == "harness.tight-bend:h1/b1" && f["severity"] == "warning")
    );
    let (loose, sources) = ratio(1.3);
    assert!(codes(&view(&loose, &with_wire(sources, wire))).is_empty());
    // Both wires in one two-conductor 3 mm cable: OD 3 mm. Ratio 1.5 → 4.5 mm: tight; 1.3 → 3.9 mm: fine.
    let cable = json!({ "role": "cable", "odMm": 3.0, "conductors": 2 });
    let (doc, sources) = ratio(1.5);
    assert_eq!(
        codes(&view(&doc, &with_wire(sources, cable.clone()))),
        ["harness.tight-bend"]
    );
    let (doc, sources) = ratio(1.3);
    assert!(codes(&view(&doc, &with_wire(sources, cable))).is_empty());
}

#[test]
fn a_bundle_section_packs_its_wires_and_a_jacketed_cable_counts_once() {
    let (doc, sources) = routed(json!([]));
    let unknown = view(&doc, &sources);
    assert!(unknown["harnesses"][0]["bundles"][0]["section"].is_null());
    let sources = with_wire(sources, json!({ "role": "wire", "odMm": 1.5 }));
    let v = view(&doc, &sources);
    let b1 = &v["harnesses"][0]["bundles"][0];
    assert_eq!(b1["section"]["packedMm"], 3.0);
    let members = b1["section"]["members"].as_array().unwrap();
    assert_eq!(members.len(), 2);
    assert_eq!(members[0]["kind"], "wire");
    assert_eq!(members[0]["dMm"], 1.5);
    // Both wires as cores of one jacketed 4 mm cable: one 4 mm circle.
    let cable = json!([{ "op": "make-cable", "harness": "h1", "wires": ["w1", "w2"], "id": "cb1",
                         "name": "CB1", "jacket": true, "shield": false, "mpn": "C4" }]);
    let (doc, mut sources) = routed(cable);
    let part = serde_json::from_value(json!({
        "componentId": "c-c4", "mpn": "C4", "harness": { "role": "cable", "odMm": 4.0, "conductors": 2 }
    }))
    .unwrap();
    sources.catalog.parts.insert("c4".to_owned(), part);
    let v = view(&doc, &sources);
    let section = &v["harnesses"][0]["bundles"][0]["section"];
    assert_eq!(section["packedMm"], 4.0);
    assert_eq!(section["members"][0]["id"], "cb1");
    assert_eq!(section["members"][0]["wires"], json!(["w1", "w2"]));
}

#[test]
fn nodes_anchor_at_their_pose_and_dissolving_one_joins_the_routes() {
    let (doc, sources) = routed(json!([
        { "op": "split-bundle", "harness": "h1", "bundle": "b1", "ids": ["b2", "b3"],
          "node": { "id": "n1", "kind": "breakout", "name": "B1" } },
        { "op": "set-node-pose", "harness": "h1", "node": "n1", "pose": { "x": 125, "y": -85, "z": 10 } },
        { "op": "set-bundle-route", "harness": "h1", "bundle": "b2", "route": [{ "x": 125, "y": -105, "z": 10 }] },
        { "op": "set-bundle-route", "harness": "h1", "bundle": "b3",
          "route": [{ "x": 125, "y": -85, "z": 40 }, { "x": 125, "y": -105, "z": 40 }] }
    ]));
    let v = view(&doc, &sources);
    let bundles = &v["harnesses"][0]["bundles"];
    close(&bundles[0]["routedMm"], 30.0);
    close(&bundles[1]["routedMm"], 58.4);
    close(&v["harnesses"][0]["wires"][0]["lengthMm"], 108.4);
    // Without its pose the node sits midway between the points it joins, so both bundles still
    // route and follow the parts; no unplaced finding.
    let unposed = apply(
        &doc,
        json!([{ "op": "set-node-pose", "harness": "h1", "node": "n1", "pose": null }]),
    )
    .unwrap();
    assert!(unposed["harnesses"][0]["nodes"][0].get("pose").is_none());
    let u = view(&unposed, &sources);
    let ub = &u["harnesses"][0]["bundles"];
    let first = ub[0]["pointsMm"][0].as_array().unwrap().clone();
    let last = ub[1]["pointsMm"]
        .as_array()
        .unwrap()
        .last()
        .unwrap()
        .as_array()
        .unwrap()
        .clone();
    let node = ub[0]["pointsMm"]
        .as_array()
        .unwrap()
        .last()
        .unwrap()
        .as_array()
        .unwrap()
        .clone();
    for i in 0..3 {
        close(
            &node[i],
            (first[i].as_f64().unwrap() + last[i].as_f64().unwrap()) / 2.0,
        );
    }
    assert_eq!(
        ub[1]["pointsMm"][0],
        ub[0]["pointsMm"]
            .as_array()
            .unwrap()
            .last()
            .unwrap()
            .clone()
    );
    assert!(
        !u["findings"]
            .as_array()
            .unwrap()
            .iter()
            .any(|f| f["code"] == "harness.unplaced")
    );
    // Removing the breakout joins the two routes through its pose.
    let joined = apply(
        &doc,
        json!([{ "op": "remove-harness-node", "harness": "h1", "node": "n1" }]),
    )
    .unwrap();
    assert_eq!(
        joined["harnesses"][0]["bundles"][0]["route"]
            .as_array()
            .unwrap()
            .len(),
        4
    );
    close(
        &view(&joined, &sources)["harnesses"][0]["bundles"][0]["routedMm"],
        88.4,
    );
}

#[test]
fn an_unplaced_splice_follows_the_parts_it_joins() {
    let split = json!([{ "op": "split-bundle", "harness": "h1", "bundle": "b1", "ids": ["b2", "b3"],
        "node": { "id": "sp1", "kind": "splice", "name": "SP1" } }]);
    let (doc, sources) = routed(split);
    let at = |doc: &Value| {
        let v = view(doc, &sources);
        v["harnesses"][0]["bundles"][1]["pointsMm"][0]
            .as_array()
            .unwrap()
            .iter()
            .map(|x| x.as_f64().unwrap())
            .collect::<Vec<f64>>()
    };
    let before = at(&doc);
    let moved = apply(
        &doc,
        json!([{ "op": "set-pose", "id": "top", "pose": { "x": 40, "z": 90 } }]),
    )
    .unwrap();
    let after = at(&moved);
    // The top end moved by (40, 0, 40) from z 50; the splice, midway, by half of it.
    assert!(
        (after[0] - before[0] - 20.0).abs() < 1e-6 && (after[2] - before[2] - 20.0).abs() < 1e-6,
        "{before:?} {after:?}"
    );
}

#[test]
fn an_unplaced_splice_sits_halfway_along_the_clear_route_round_a_board() {
    // TOP under BASE: the straight midpoint is inside a board; the splice takes the route round.
    let (doc, sources) = routed(json!([{ "op": "set-pose", "id": "top", "pose": { "z": -50 } }]));
    let v = view(&doc, &sources);
    let ends = v["harnesses"][0]["bundles"][0]["pointsMm"]
        .as_array()
        .unwrap()
        .clone();
    let point = |p: &Value| -> [f64; 3] { [0, 1, 2].map(|i| p[i].as_f64().unwrap()) };
    let mut path = vec![point(&ends[0])];
    path.extend(suggestion(&v));
    path.push(point(&ends[ends.len() - 1]));
    let total: f64 = path.windows(2).map(|w| dist(w[0], w[1])).sum();
    let split = apply(
        &doc,
        json!([{ "op": "split-bundle", "harness": "h1", "bundle": "b1", "ids": ["b2", "b3"],
        "node": { "id": "sp1", "kind": "splice", "name": "SP1" } }]),
    )
    .unwrap();
    let sv = view(&split, &sources);
    let at = point(&sv["harnesses"][0]["bundles"][1]["pointsMm"][0]);
    // On the route, half its length from each end.
    let mut walked = 0.0;
    let mut on = None;
    for w in path.windows(2) {
        let (run, to) = (dist(w[0], w[1]), dist(w[0], at));
        if (to + dist(at, w[1]) - run).abs() < 1e-6 {
            on = Some(walked + to);
            break;
        }
        walked += run;
    }
    let along = on.unwrap_or_else(|| panic!("{at:?} is not on {path:?}"));
    assert!((along - total / 2.0).abs() < 1e-6, "{along} of {total}");
}

fn dist(a: [f64; 3], b: [f64; 3]) -> f64 {
    ((a[0] - b[0]).powi(2) + (a[1] - b[1]).powi(2) + (a[2] - b[2]).powi(2)).sqrt()
}

#[test]
fn routes_and_poses_are_refused_out_of_bounds() {
    let (doc, _) = routed(json!([]));
    for (op, reason) in [
        (
            json!({ "op": "set-bundle-route", "harness": "h1", "bundle": "b1" }),
            "invalid",
        ),
        (
            json!({ "op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": 3 }),
            "invalid",
        ),
        (
            json!({ "op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": [{ "x": 1, "y": 2 }] }),
            "invalid",
        ),
        (
            json!({ "op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": [{ "x": 1, "y": 2, "z": "3" }] }),
            "invalid",
        ),
        (
            json!({ "op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": [{ "x": 1e9, "y": 0, "z": 0 }] }),
            "invalid",
        ),
        (
            json!({ "op": "set-bundle-route", "harness": "h1", "bundle": "b9", "route": [] }),
            "unknown-bundle",
        ),
        (
            json!({ "op": "set-bundle-route", "harness": "h9", "bundle": "b1", "route": [] }),
            "unknown-harness",
        ),
        (
            json!({ "op": "set-node-pose", "harness": "h1", "node": "e1", "pose": {} }),
            "unknown-node",
        ),
        (
            json!({ "op": "set-harness", "harness": "h1", "defaults": { "bendRatio": 0 } }),
            "invalid",
        ),
        (
            json!({ "op": "set-harness", "harness": "h1", "defaults": { "bendRatio": -2 } }),
            "invalid",
        ),
    ] {
        let refused = apply(&doc, json!([op.clone()])).unwrap_err();
        assert_eq!(refused.reason, reason, "{op}");
    }
    let many: Vec<Value> = (0..1001)
        .map(|_| json!({ "x": 0, "y": 0, "z": 0 }))
        .collect();
    let refused = apply(
        &doc,
        json!([{ "op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": many }]),
    )
    .unwrap_err();
    assert_eq!(refused.reason, "invalid");
    let cleared = apply(
        &doc,
        json!([
            { "op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": [] },
            { "op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": null }
        ]),
    )
    .unwrap();
    assert!(cleared["harnesses"][0]["bundles"][0].get("route").is_none());
}

fn suggestion(view: &Value) -> Vec<[f64; 3]> {
    serde_json::from_value(view["harnesses"][0]["bundles"][0]["suggestedMm"].clone())
        .expect("a suggestion")
}

fn collides(view: &Value) -> Vec<String> {
    view["findings"]
        .as_array()
        .unwrap()
        .iter()
        .filter(|f| f["code"] == "harness.route-collides")
        .map(|f| f["message"].as_str().unwrap().to_owned())
        .collect()
}

#[test]
fn an_unrouted_bundle_suggests_exit_legs_when_the_run_between_them_is_clear() {
    // TOP sits 50 mm over BASE: both legs are 10 mm along the datum normals, and the run
    // between them clears both boards.
    let (doc, sources) = routed(json!([]));
    let v = view(&doc, &sources);
    assert_eq!(
        suggestion(&v),
        vec![[125.0, -105.0, 10.0], [125.0, -105.0, 38.4]]
    );
    assert_eq!(
        v["harnesses"][0]["bundles"][0]["routedMm"],
        Value::Null,
        "a suggestion has no length (D55)"
    );
    let (routed_doc, sources) = routed(
        json!([{ "op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": detour() }]),
    );
    assert_eq!(
        view(&routed_doc, &sources)["harnesses"][0]["bundles"][0]["suggestedMm"],
        Value::Null
    );
}

#[test]
fn a_suggestion_goes_round_a_board_in_the_way_and_using_it_collides_with_nothing() {
    // TOP under BASE: its back-side J1 faces down, away from BASE J1, which faces up.
    let (doc, sources) = routed(json!([{ "op": "set-pose", "id": "top", "pose": { "z": -50 } }]));
    let v = view(&doc, &sources);
    let s = suggestion(&v);
    assert_eq!(s.first(), Some(&[125.0, -105.0, 10.0]));
    assert_eq!(s.last(), Some(&[125.0, -105.0, -61.6]));
    assert!(s.len() >= 3 && s.len() <= 8, "{s:?}");
    let route: Vec<Value> = s
        .iter()
        .map(|p| json!({ "x": p[0], "y": p[1], "z": p[2] }))
        .collect();
    let used = apply(
        &doc,
        json!([{ "op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": route }]),
    )
    .unwrap();
    assert!(collides(&view(&used, &sources)).is_empty());
}

#[test]
fn a_route_through_a_board_is_listed_once_per_bundle() {
    // Up past TOP and back down onto its back-side J1: the first run goes through TOP.
    let over = json!([{ "x": 125, "y": -105, "z": 60 }]);
    let (doc, sources) = routed(
        json!([{ "op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": over }]),
    );
    let found = collides(&view(&doc, &sources));
    assert_eq!(found.len(), 1, "{found:?}");
    assert!(
        found[0].starts_with("BASE to TOP: b1 passes through "),
        "{found:?}"
    );
    let (straight, sources) =
        routed(json!([{ "op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": [] }]));
    assert!(collides(&view(&straight, &sources)).is_empty());
}

fn pathway(id: &str, points: &[[f64; 3]]) -> Value {
    let points: Vec<Value> = points
        .iter()
        .map(|p| json!({ "x": p[0], "y": p[1], "z": p[2] }))
        .collect();
    json!({ "op": "add-pathway", "id": id, "name": id.to_uppercase(), "points": points })
}

#[test]
fn a_suggestion_follows_the_pathways_and_pathways_that_meet_join() {
    // TOP under BASE as above; a guide out at x = 1000 runs from level with BASE J1's leg
    // down to level with TOP J1's.
    let under = json!({ "op": "set-pose", "id": "top", "pose": { "z": -50 } });
    let (la, lb) = ([125.0, -105.0, 10.0], [125.0, -105.0, -61.6]);
    let guide = [[1000.0, -105.0, 10.0], [1000.0, -105.0, -61.6]];
    let (doc, sources) = routed(json!([under, pathway("p1", &guide)]));
    let expected = vec![la, guide[0], guide[1], lb];
    assert_eq!(suggestion(&view(&doc, &sources)), expected);
    // The same guide in two pathways that share a point.
    let mid = [1000.0, -105.0, -20.0];
    let (split, sources) = routed(json!([
        under,
        pathway("p1", &[guide[0], mid]),
        pathway("p2", &[[1000.2, -105.0, -20.0], guide[1]])
    ]));
    assert_eq!(suggestion(&view(&split, &sources)), expected);
}

#[test]
fn a_leg_hops_onto_the_nearest_point_of_a_run() {
    // A guide passing beside both legs: each leg hops straight across onto it.
    let (doc, sources) = routed(json!([pathway(
        "p1",
        &[[1000.0, -105.0, -100.0], [1000.0, -105.0, 100.0]]
    )]));
    assert_eq!(
        suggestion(&view(&doc, &sources)),
        vec![
            [125.0, -105.0, 10.0],
            [1000.0, -105.0, 10.0],
            [1000.0, -105.0, 38.4],
            [125.0, -105.0, 38.4]
        ]
    );
}

#[test]
fn pathway_ops_check_their_points_and_retire_ids() {
    let (doc, _) = routed(json!([]));
    let refused = |batch: Value| apply(&doc, batch).unwrap_err().reason;
    assert_eq!(
        refused(json!([pathway("p1", &[[0.0, 0.0, 0.0]])])),
        "invalid"
    );
    assert_eq!(
        refused(json!([pathway("h1", &[[0.0; 3], [1.0; 3]])])),
        "id-taken"
    );
    assert_eq!(
        refused(json!([{ "op": "remove-pathway", "id": "p9" }])),
        "not-found"
    );
    let made = apply(
        &doc,
        json!([
            pathway("p1", &[[0.0; 3], [1.0; 3]]),
            { "op": "set-pathway", "id": "p1", "name": "Spine", "points": [
                { "x": 0, "y": 0, "z": 0 }, { "x": 0, "y": 0, "z": 5 }, { "x": 5, "y": 0, "z": 5 }] }
        ]),
    )
    .unwrap();
    assert_eq!(made["pathways"][0]["name"], "Spine");
    assert_eq!(made["pathways"][0]["points"].as_array().unwrap().len(), 3);
    let gone = apply(&made, json!([{ "op": "remove-pathway", "id": "p1" }])).unwrap();
    assert!(gone.get("pathways").is_none());
    assert_eq!(
        apply(&gone, json!([pathway("p1", &[[0.0; 3], [1.0; 3]])]))
            .unwrap_err()
            .reason,
        "id-retired"
    );
}

#[test]
fn wire_specs_give_ods_and_a_twist_packs_as_one_member() {
    // No catalog OD: the harness default spec gives 24 AWG + 0.15 wall = 0.811 mm.
    let spec = json!([
        { "op": "set-harness", "harness": "h1", "defaults": { "awg": 24, "spec": { "conductor": "solid", "wallMm": 0.15 } } },
        { "op": "set-wire-spec", "harness": "h1", "wires": ["w2"],
          "spec": { "conductor": "stranded", "strands": 7, "strandMm": 0.2, "insulation": "PTFE" } }
    ]);
    let (doc, sources) = routed(spec.clone());
    assert_eq!(doc["harnesses"][0]["wires"][1]["spec"]["strands"], 7);
    let v = view(&doc, &sources);
    let wires = &v["harnesses"][0]["wires"];
    assert_eq!(wires[0]["odMm"], 0.811);
    // w2: 7 × 0.2 stranded = 0.6 conductor, the default wall over it: 0.9 mm, PTFE.
    assert_eq!(wires[1]["odMm"], 0.9);
    assert_eq!(wires[1]["spec"]["insulation"], "PTFE");
    assert_eq!(wires[1]["spec"]["wallMm"], 0.15);
    assert_eq!(
        v["harnesses"][0]["bundles"][0]["section"]["members"]
            .as_array()
            .unwrap()
            .len(),
        2
    );
    // Twisted with a 12 mm lay: one twist member, twice the larger wire.
    let mut batch = spec.as_array().unwrap().clone();
    batch.push(
        json!({ "op": "make-cable", "harness": "h1", "wires": ["w1", "w2"], "id": "cb1",
                       "name": "TP1", "jacket": false, "layMm": 12 }),
    );
    let (doc, sources) = routed(json!(batch));
    let section = view(&doc, &sources)["harnesses"][0]["bundles"][0]["section"].clone();
    assert_eq!(section["members"].as_array().unwrap().len(), 1);
    assert_eq!(section["members"][0]["kind"], "twist");
    assert_eq!(section["members"][0]["layMm"], 12.0);
    assert_eq!(section["packedMm"], 1.8);
    // Bad specs are refused; a good one on the same base is not.
    let (base, _) = routed(json!([]));
    let set = |spec: Value| {
        apply(
            &base,
            json!([{ "op": "set-wire-spec", "harness": "h1", "wires": ["w1"], "spec": spec }]),
        )
    };
    assert!(set(json!({ "wallMm": 0.2 })).is_ok());
    for bad in [
        json!({ "conductor": "braided" }),
        json!({ "wallMm": -1 }),
        json!({ "colour": "red" }),
    ] {
        assert!(set(bad).is_err());
    }
}

#[test]
fn cavities_have_their_pin_on_the_mating_face() {
    let (doc, sources) = routed(json!([]));
    let v = view(&doc, &sources);
    let end = &v["harnesses"][0]["ends"][0];
    let normal = end["pose"]["normal"]
        .as_array()
        .unwrap()
        .iter()
        .map(|n| n.as_f64().unwrap())
        .collect::<Vec<_>>();
    let origin = end["pose"]["origin"]
        .as_array()
        .unwrap()
        .iter()
        .map(|n| n.as_f64().unwrap())
        .collect::<Vec<_>>();
    let cavity = end["cavities"]
        .as_array()
        .unwrap()
        .iter()
        .find(|c| c["number"] == "A01")
        .unwrap();
    let at = cavity["atMm"]
        .as_array()
        .unwrap()
        .iter()
        .map(|n| n.as_f64().unwrap())
        .collect::<Vec<_>>();
    // On the datum's plane, and within the connector.
    let along: f64 = (0..3).map(|i| (at[i] - origin[i]) * normal[i]).sum();
    assert!(along.abs() < 1e-3, "{along}");
    let off = (0..3)
        .map(|i| (at[i] - origin[i]).powi(2))
        .sum::<f64>()
        .sqrt();
    assert!(off < 20.0, "{off}");
}
