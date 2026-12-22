//! Where things sit in 3D, and the parts that are only a model (R-32, R-40, R-44).

use super::{Batch, Op, Step, name, position, reject, text};
use crate::document::{Body, Placed};
use serde_json::Value;

/// The farthest a pose may be from the system's origin, mm.
const MAX_OFFSET_MM: f64 = 100_000.0;
/// The longest model key, in characters.
const MAX_MODEL: usize = 200;

/// `items`: occurrence, body or patch connector id → `{translationMm, rotation, measured?}`, or null to let the mates place it.
pub(super) fn set_poses(b: &mut Batch<'_>, op: &Op) -> Step {
    let items = op
        .get("items")
        .and_then(Value::as_object)
        .filter(|i| !i.is_empty())
        .ok_or_else(|| reject("invalid", "items must map ids to poses or null"))?;
    for (id, value) in items {
        if !super::assembly::placeable(b, id) {
            return Err(reject(
                "not-found",
                format!("no occurrence, body or patch connector {id}"),
            ));
        }
        if value.is_null() {
            b.doc.poses.remove(id);
            continue;
        }
        let placed: Placed = serde_json::from_value(value.clone())
            .map_err(|e| reject("invalid", format!("the pose of {id}: {e}")))?;
        let pose = placed.pose.canonical(MAX_OFFSET_MM).ok_or_else(|| {
            reject(
                "invalid",
                format!("the pose of {id} needs a rotation, and to be within {MAX_OFFSET_MM} mm"),
            )
        })?;
        b.doc.poses.insert(id.clone(), Placed { pose, ..placed });
    }
    Ok(())
}

pub(super) fn add_body(b: &mut Batch<'_>, op: &Op) -> Step {
    let id = b.new_id(op)?;
    let body = Body {
        id,
        name: name(op, "name")?,
        model: text(op.get("model"), "model", MAX_MODEL)?,
    };
    b.doc.bodies.push(body);
    Ok(())
}

/// Change a body's `name`, its `model`, or both.
pub(super) fn set_body(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.bodies, op.get("id"), "body")?;
    if !op.contains_key("name") && !op.contains_key("model") {
        return Err(reject("invalid", "give a name or a model"));
    }
    if op.contains_key("name") {
        b.doc.bodies[at].name = name(op, "name")?;
    }
    if op.contains_key("model") {
        b.doc.bodies[at].model = text(op.get("model"), "model", MAX_MODEL)?;
    }
    Ok(())
}

pub(super) fn remove_body(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.bodies, op.get("id"), "body")?;
    let id = b.doc.bodies.remove(at).id;
    b.retire(id);
    Ok(())
}
