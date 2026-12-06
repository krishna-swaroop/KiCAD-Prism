//! Harness routing ops (PHASE3-DESIGN §3, D54, D56): bundle waypoints, node poses and the
//! bend ratio. Waypoints and poses are in the root body frame, mm.

use super::super::place::{MAX_OFFSET_MM, coordinate, free_pose};
use super::{Batch, Op, Step, bundle_at, harness_at, node_at, optional, reject};
use crate::document::FreePose;
use crate::harness::{Bundle, Point};
use serde_json::Value;

/// The most waypoints one bundle's route may have.
const MAX_WAYPOINTS: usize = 1000;
/// The largest bend ratio a harness may name.
const MAX_BEND_RATIO: f64 = 1000.0;

/// A bend ratio: a positive number, at most [`MAX_BEND_RATIO`].
pub(super) fn bend_ratio(value: &Value) -> Step<f64> {
    value
        .as_f64()
        .filter(|r| r.is_finite() && *r > 0.0 && *r <= MAX_BEND_RATIO)
        .ok_or_else(|| {
            reject(
                "invalid",
                format!("bendRatio must be a number above 0, at most {MAX_BEND_RATIO}"),
            )
        })
}

fn waypoint(value: &Value, at: usize) -> Step<Point> {
    let invalid = || reject("invalid", format!("route[{at}] must be {{x, y, z}} in mm"));
    let object = value.as_object().ok_or_else(invalid)?;
    if object.len() != 3 || ["x", "y", "z"].iter().any(|k| !object.contains_key(*k)) {
        return Err(invalid());
    }
    let field = |k: &str| coordinate(object, k, 0.0, MAX_OFFSET_MM).map_err(|_| invalid());
    Ok(Point {
        x: field("x")?,
        y: field("y")?,
        z: field("z")?,
    })
}

pub(in crate::ops) fn waypoints(value: &Value) -> Step<Vec<Point>> {
    let list = value.as_array().ok_or_else(|| {
        reject(
            "invalid",
            "route must be a list of {x, y, z} (null clears it)",
        )
    })?;
    if list.len() > MAX_WAYPOINTS {
        return Err(reject(
            "invalid",
            format!("a route has at most {MAX_WAYPOINTS} waypoints"),
        ));
    }
    list.iter()
        .enumerate()
        .map(|(i, v)| waypoint(v, i))
        .collect()
}

/// `set-bundle-route {harness, bundle, route}`: waypoints from the bundle's `a` to its `b`;
/// `[]` is a straight run between them, null clears the route.
pub(super) fn set_bundle_route(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let bundle = bundle_at(&b.doc.harnesses[at], op)?;
    let Some(route) = optional(op, "route", waypoints)? else {
        return Err(reject(
            "invalid",
            "set-bundle-route takes route (null clears it)",
        ));
    };
    b.doc.harnesses[at].bundles[bundle].route = route;
    Ok(())
}

/// `set-node-pose {harness, node, pose}`: where a breakout or patch sits; null clears it.
pub(super) fn set_node_pose(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let node = node_at(&b.doc.harnesses[at], op)?;
    let pose = match op.get("pose") {
        None => {
            return Err(reject(
                "invalid",
                "set-node-pose takes pose (null clears it)",
            ));
        }
        Some(Value::Null) => None,
        Some(v) => {
            let was = b.doc.harnesses[at].nodes[node].pose.unwrap_or_default();
            Some(free_pose(Some(v), was)?)
        }
    };
    b.doc.harnesses[at].nodes[node].pose = pose;
    Ok(())
}

/// The route of `keep` and `gone` joined through the dissolved breakout `node`, from
/// `keep`'s far point to `gone`'s; None unless both have a route and the node a pose.
pub(super) fn joined(
    keep: &Bundle,
    gone: &Bundle,
    node: &str,
    pose: Option<FreePose>,
) -> Option<Vec<Point>> {
    let pose = pose?;
    let mut first = keep.route.clone()?;
    if keep.a == node {
        first.reverse();
    }
    let mut second = gone.route.clone()?;
    if gone.b == node {
        second.reverse();
    }
    first.push(Point {
        x: pose.x,
        y: pose.y,
        z: pose.z,
    });
    first.extend(second);
    Some(first)
}
