//! 3D placement ops (PHASE3-DESIGN §3): the root occurrence and free poses (D49, D50).
//!
//! A free pose of an occurrence that a mate chain places is kept but not used:
//! the view raises `place.pose-ignored` for it, so a mate added later never
//! fights a stored pose. `set-pose` patches: fields left out keep their stored
//! value (0 for a new pose). The first pose pins the root, because poses are
//! stored in the root's frame and an implicit root moves when occurrences do.

use super::{Batch, Op, Step, position, reject};
use crate::document::FreePose;
use serde_json::Value;

/// The farthest a free pose may be from the root, mm.
pub(super) const MAX_OFFSET_MM: f64 = 100_000.0;

pub(super) const HANDLERS: [(&str, super::Handler); 3] = [
    ("set-root", set_root),
    ("set-pose", set_pose),
    ("clear-pose", clear_pose),
];

/// Drop a removed occurrence's pose, and the root when it was the root.
pub(super) fn forget(b: &mut Batch<'_>, occ: &str) {
    b.doc.layout3d.remove(occ);
    if b.doc.root_occurrence.as_deref() == Some(occ) {
        b.doc.root_occurrence = None;
    }
}

fn set_root(b: &mut Batch<'_>, op: &Op) -> Step {
    if op.get("id").is_some_and(Value::is_null) {
        b.doc.root_occurrence = None;
        return Ok(());
    }
    let at = position(&b.doc.occurrences, op.get("id"), "occurrence")?;
    b.doc.root_occurrence = Some(b.doc.occurrences[at].id.clone());
    Ok(())
}

pub(super) fn coordinate(
    pose: &serde_json::Map<String, Value>,
    field: &str,
    stored: f64,
    limit: f64,
) -> Step<f64> {
    let value = match pose.get(field) {
        None => stored,
        Some(v) => v
            .as_f64()
            .filter(|n| n.is_finite())
            .ok_or_else(|| reject("invalid", format!("pose.{field} must be a number")))?,
    };
    if value.abs() > limit {
        return Err(reject(
            "invalid",
            format!("pose.{field} must be within ±{limit}"),
        ));
    }
    Ok(value)
}

/// A free pose `{x, y, z, rx, ry, rz}` within bounds; absent fields keep `was`.
pub(super) fn free_pose(value: Option<&Value>, was: FreePose) -> Step<FreePose> {
    let Some(pose) = value.and_then(Value::as_object) else {
        return Err(reject(
            "invalid",
            "pose must be an object {x, y, z, rx, ry, rz}",
        ));
    };
    if let Some(unknown) = pose
        .keys()
        .find(|k| !["x", "y", "z", "rx", "ry", "rz"].contains(&k.as_str()))
    {
        return Err(reject("invalid", format!("pose has no field {unknown}")));
    }
    Ok(FreePose {
        x: coordinate(pose, "x", was.x, MAX_OFFSET_MM)?,
        y: coordinate(pose, "y", was.y, MAX_OFFSET_MM)?,
        z: coordinate(pose, "z", was.z, MAX_OFFSET_MM)?,
        rx: coordinate(pose, "rx", was.rx, 360.0)?,
        ry: coordinate(pose, "ry", was.ry, 360.0)?,
        rz: coordinate(pose, "rz", was.rz, 360.0)?,
    })
}

fn set_pose(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.occurrences, op.get("id"), "occurrence")?;
    let id = b.doc.occurrences[at].id.clone();
    let was = b.doc.layout3d.get(&id).copied().unwrap_or_default();
    let free = free_pose(op.get("pose"), was)?;
    if b.doc.root_occurrence.is_none() {
        b.doc.root_occurrence = b.doc.occurrences.first().map(|o| o.id.clone());
    }
    b.doc.layout3d.insert(id, free);
    Ok(())
}

fn clear_pose(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.occurrences, op.get("id"), "occurrence")?;
    let id = b.doc.occurrences[at].id.clone();
    if b.doc.layout3d.remove(&id).is_none() {
        return Err(reject("not-found", format!("{id} has no free pose")));
    }
    Ok(())
}
