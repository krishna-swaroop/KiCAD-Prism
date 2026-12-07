//! Route-preserving `split-bundle` op (Phase 4): inserts a patch connector, breakout, or splice
//! into an existing bundle, optionally preserving its 3D route polyline, setting the new node's
//! 3D pose and catalog part numbers (`plug`, `receptacle`, `mpn`), splitting proportional lengths,
//! and threading crossing wires through sequential patch cavities.

use super::super::place::free_pose;
use super::{
    Batch, Op, Step, bundle_at, harness_at, inner_id, mpn, new_node, optional, reject, retire,
    route as route_ops,
};
use crate::document::FreePose;
use crate::harness::{Bundle, Node, NodeKind, Point, Via, route};
use serde_json::Value;

/// Apply optional part fields (`plug`, `receptacle`, `mpn`) from `node_op` onto `node`.
fn read_node_parts(node_op: &Op, node: &mut Node) -> Step {
    let plug = optional(node_op, "plug", mpn("plug"))?.flatten();
    let receptacle = optional(node_op, "receptacle", mpn("receptacle"))?.flatten();
    let splice_mpn = optional(node_op, "mpn", mpn("mpn"))?.flatten();
    if splice_mpn.is_some() && node.kind != NodeKind::Splice {
        return Err(reject("not-a-splice", "only a splice has an mpn"));
    }
    if (plug.is_some() || receptacle.is_some()) && node.kind != NodeKind::Patch {
        return Err(reject(
            "not-a-patch",
            "only a patch connector has a plug and a receptacle",
        ));
    }
    node.plug = plug;
    node.receptacle = receptacle;
    node.mpn = splice_mpn;
    Ok(())
}

/// Optional explicit pair of routes `[firstRoute, secondRoute]` for the two half-bundles.
fn read_split_routes(op: &Op) -> Step<Option<(Vec<Point>, Vec<Point>)>> {
    let Some(val) = op.get("routes") else {
        return Ok(None);
    };
    if val.is_null() {
        return Ok(None);
    }
    let Some(arr) = val.as_array().filter(|a| a.len() == 2) else {
        return Err(reject(
            "invalid",
            "routes must be a pair of waypoint lists [first, second]",
        ));
    };
    Ok(Some((
        route_ops::waypoints(&arr[0])?,
        route_ops::waypoints(&arr[1])?,
    )))
}

/// Optional proportional split fraction in `(0, 1)` used to split an authored `lengthMm`.
fn read_split_fraction(op: &Op) -> Step<Option<f64>> {
    let Some(val) = op.get("splitFraction") else {
        return Ok(None);
    };
    if val.is_null() {
        return Ok(None);
    }
    val.as_f64()
        .filter(|f| f.is_finite() && *f > 0.0 && *f < 1.0)
        .map(Some)
        .ok_or_else(|| reject("invalid", "splitFraction must be a number between 0 and 1"))
}

/// Squared distance from `p` to segment `a..b`.
fn seg_dist_sq(p: Point, a: Point, b: Point) -> f64 {
    let (dx, dy, dz) = (b.x - a.x, b.y - a.y, b.z - a.z);
    let len_sq = dx * dx + dy * dy + dz * dz;
    let t = if len_sq > 1e-12 {
        (((p.x - a.x) * dx + (p.y - a.y) * dy + (p.z - a.z) * dz) / len_sq).clamp(0.0, 1.0)
    } else {
        0.0
    };
    let (cx, cy, cz) = (a.x + t * dx - p.x, a.y + t * dy - p.y, a.z + t * dz - p.z);
    cx * cx + cy * cy + cz * cz
}

fn near(a: Point, b: Point) -> bool {
    let (dx, dy, dz) = (a.x - b.x, a.y - b.y, a.z - b.z);
    dx * dx + dy * dy + dz * dz <= 1e-4
}

/// Partition an existing waypoint polyline around `pose` when explicit `routes` were not given.
fn split_polyline_at_pose(pts: &[Point], pose: FreePose) -> (Vec<Point>, Vec<Point>) {
    let split = Point {
        x: pose.x,
        y: pose.y,
        z: pose.z,
    };
    if pts.is_empty() {
        return (Vec::new(), Vec::new());
    }
    if pts.len() == 1 {
        let p = pts[0];
        return if near(p, split) {
            (Vec::new(), Vec::new())
        } else {
            (vec![p], Vec::new())
        };
    }
    let mut best_seg = 0;
    let mut best_d2 = f64::INFINITY;
    for (i, pair) in pts.windows(2).enumerate() {
        let d2 = seg_dist_sq(split, pair[0], pair[1]);
        if d2 < best_d2 {
            best_d2 = d2;
            best_seg = i;
        }
    }
    let first: Vec<Point> = pts[..=best_seg]
        .iter()
        .copied()
        .filter(|&p| !near(p, split))
        .collect();
    let second: Vec<Point> = pts[(best_seg + 1)..]
        .iter()
        .copied()
        .filter(|&p| !near(p, split))
        .collect();
    (first, second)
}

/// Derive routes for the two replacement half-bundles.
fn split_routes(
    explicit: Option<(Vec<Point>, Vec<Point>)>,
    old_route: Option<&[Point]>,
    pose: Option<FreePose>,
) -> (Option<Vec<Point>>, Option<Vec<Point>>) {
    if let Some((r1, r2)) = explicit {
        return (Some(r1), Some(r2));
    }
    match (old_route, pose) {
        (Some(pts), Some(p)) => {
            let (r1, r2) = split_polyline_at_pose(pts, p);
            (Some(r1), Some(r2))
        }
        _ => (None, None),
    }
}

/// Split an authored bundle length proportionally when `split_fraction` is provided.
fn split_lengths(old_len: Option<f64>, frac: Option<f64>) -> (Option<f64>, Option<f64>) {
    match (old_len, frac) {
        (Some(len), Some(f)) => {
            let first = (len * f * 100.0).round() / 100.0;
            let second = ((len - first).max(0.0) * 100.0).round() / 100.0;
            (Some(first), Some(second))
        }
        _ => (None, None),
    }
}

fn read_pair_ids(
    harness: &crate::harness::Harness,
    op: &Op,
    node_id: &str,
) -> Step<(String, String)> {
    let ids = op
        .get("ids")
        .and_then(Value::as_array)
        .filter(|ids| ids.len() == 2)
        .ok_or_else(|| reject("invalid", "ids must name the two new bundles"))?;
    let first = inner_id(harness, ids.first())?;
    let second = inner_id(harness, ids.get(1))?;
    if first == second || first == node_id || second == node_id {
        return Err(reject(
            "invalid",
            "the new node and bundles need three different ids",
        ));
    }
    Ok((first, second))
}

fn validate_patch_ways(node: &mut Node, crossing_len: usize) -> Step {
    if node.kind != NodeKind::Patch {
        return Ok(());
    }
    let needed = u32::try_from(crossing_len).unwrap_or(u32::MAX).max(1);
    let ways = *node.ways.get_or_insert(needed);
    if (ways as usize) < crossing_len {
        return Err(reject(
            "patch-full",
            format!(
                "{} has {ways} ways and {crossing_len} wires cross it",
                node.name
            ),
        ));
    }
    Ok(())
}

/// Insert a node in a bundle: the bundle is replaced by two (`ids`). A patch takes a cavity, from
/// 1 up, for each wire whose route crosses the bundle, and its ways default to that count.
/// Optional `pose`, `routes`, and `splitFraction` preserve 3D geometry and bundle length.
pub(super) fn split_bundle(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let harness = &b.doc.harnesses[at];
    let bundle = bundle_at(harness, op)?;
    let node_op = op
        .get("node")
        .and_then(Value::as_object)
        .ok_or_else(|| reject("invalid", "node must be {id, kind, name, ways?}"))?;
    let mut node = new_node(harness, node_op)?;
    read_node_parts(node_op, &mut node)?;
    let pose = match op.get("pose").or_else(|| node_op.get("pose")) {
        None | Some(Value::Null) => None,
        Some(v) => Some(free_pose(Some(v), FreePose::default())?),
    };
    node.pose = pose;
    let explicit_routes = read_split_routes(op)?;
    let fraction = read_split_fraction(op)?;
    let (first, second) = read_pair_ids(harness, op, &node.id)?;
    let old = harness.bundles[bundle].clone();
    let crossing: Vec<usize> = (0..harness.wires.len())
        .filter(|&i| {
            let w = &harness.wires[i];
            route(&harness.bundles, &w.a.end, &w.b.end).is_some_and(|r| r.contains(&old.id))
        })
        .collect();
    validate_patch_ways(&mut node, crossing.len())?;
    let (route_a, route_b) = split_routes(explicit_routes, old.route.as_deref(), pose);
    let (len_a, len_b) = split_lengths(old.length_mm, fraction);
    let node_id = node.id.clone();
    let patch = node.kind == NodeKind::Patch;
    let target = &mut b.doc.harnesses[at];
    target.nodes.push(node);
    target.bundles.remove(bundle);
    target.bundles.push(Bundle {
        id: first,
        a: old.a.clone(),
        b: node_id.clone(),
        length_mm: len_a,
        route: route_a,
        covering: old.covering.clone(),
    });
    target.bundles.push(Bundle {
        id: second,
        a: node_id.clone(),
        b: old.b.clone(),
        length_mm: len_b,
        route: route_b,
        covering: old.covering.clone(),
    });
    if patch {
        for (n, wire) in crossing.into_iter().enumerate() {
            target.wires[wire].via.push(Via {
                node: node_id.clone(),
                cavity: (n + 1).to_string(),
            });
        }
    }
    retire(b, at, &old.id);
    Ok(())
}
