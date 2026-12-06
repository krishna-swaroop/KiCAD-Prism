//! Pathway ops (R4): the guides harness routes follow, in the root body frame, mm.

use super::harness::route::waypoints;
use super::{Batch, Op, Step, name, reject};
use crate::document::Pathway;
use crate::harness::Point;
use serde_json::Value;

pub(super) const HANDLERS: [(&str, super::Handler); 3] = [
    ("add-pathway", add_pathway),
    ("set-pathway", set_pathway),
    ("remove-pathway", remove_pathway),
];

/// A pathway's points: at least two waypoints.
fn points(value: Option<&Value>) -> Step<Vec<Point>> {
    let list = waypoints(value.unwrap_or(&Value::Null))
        .map_err(|_| reject("invalid", "points must be a list of {x, y, z} in mm"))?;
    if list.len() < 2 {
        return Err(reject("invalid", "a pathway has at least two points"));
    }
    Ok(list)
}

fn at(b: &Batch<'_>, op: &Op) -> Step<usize> {
    let wanted = op.get("id").and_then(Value::as_str);
    b.doc
        .pathways
        .iter()
        .position(|p| Some(p.id.as_str()) == wanted)
        .ok_or_else(|| {
            reject(
                "not-found",
                format!("no pathway {}", wanted.unwrap_or("null")),
            )
        })
}

/// `add-pathway {id, name, points}`.
fn add_pathway(b: &mut Batch<'_>, op: &Op) -> Step {
    let id = b.new_id(op.get("id"))?;
    let name = name(op, "name")?;
    let points = points(op.get("points"))?;
    b.doc.pathways.push(Pathway { id, name, points });
    Ok(())
}

/// `set-pathway {id, name?, points?}`: fields left out are kept.
fn set_pathway(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = at(b, op)?;
    if op.contains_key("name") {
        b.doc.pathways[at].name = name(op, "name")?;
    }
    if op.contains_key("points") {
        b.doc.pathways[at].points = points(op.get("points"))?;
    }
    Ok(())
}

/// `remove-pathway {id}`.
fn remove_pathway(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = at(b, op)?;
    let removed = b.doc.pathways.remove(at);
    b.retire(removed.id);
    Ok(())
}
