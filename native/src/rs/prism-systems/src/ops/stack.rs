//! Edits to how boards stack: which connectors are stack-through, the sides a mate takes and the
//! space between its boards.

use super::{Batch, Op, Step, position, reject};
use crate::derive::{Context, stack};
use crate::document::{Connection, End, Faces};
use serde_json::Value;
use std::collections::BTreeMap;

/// The most space two mated boards can have between them, mm.
const MAX_GAP_MM: f64 = 1_000.0;

/// `{a, b}`, each `top` or `bottom`; None for null or nothing.
pub(super) fn faces(value: Option<&Value>) -> Step<Option<Faces>> {
    let Some(value) = value.filter(|v| !v.is_null()) else {
        return Ok(None);
    };
    let faces: Faces = serde_json::from_value(value.clone())
        .map_err(|e| reject("invalid", format!("faces: {e}")))?;
    if faces.a.is_some() && faces.a == faces.b {
        return Err(reject("same-face", "a top plugs into a bottom"));
    }
    Ok(Some(faces).filter(|f| *f != Faces::default()))
}

pub(super) fn gap(value: Option<&Value>) -> Step<Option<f64>> {
    match value {
        None | Some(Value::Null) => Ok(None),
        Some(value) => value
            .as_f64()
            .filter(|mm| (0.0..=MAX_GAP_MM).contains(mm))
            .map(Some)
            .ok_or_else(|| reject("invalid", "gapMm must be from 0 to 1000")),
    }
}

/// Keep the sides of every mate between two stack-through connectors, so that removing another one
/// never turns the stack over. A mate to an ordinary connector goes by how that one is mounted.
/// What cannot be read here is left for the view to work out.
pub(super) fn settle(b: &mut Batch<'_>) {
    let Some(sources) = b.sources else { return };
    let interfaces = crate::sources::interfaces(&b.doc, sources);
    let cx = Context {
        document: &b.doc,
        interfaces: &interfaces,
        catalog: &sources.catalog,
    };
    let open = |c: &Connection| {
        let known = |end: &End| cx.ready(&end.occ) && cx.stacks(end);
        c.kind == "mate" && c.faces.is_none() && known(&c.a) && known(&c.b)
    };
    let open: Vec<usize> = (b.doc.connections.iter().enumerate())
        .filter_map(|(at, c)| open(c).then_some(at))
        .collect();
    if open.is_empty() {
        return;
    }
    let found = stack::derived(&cx);
    for at in open {
        let mate = &mut b.doc.connections[at];
        let faces = found.get(&mate.id).copied();
        mate.faces = faces.filter(|f| *f != Faces::default());
    }
}

/// `faces` and `gapMm` of a mate; what is left out stays, and null clears it.
pub(super) fn set_mate(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.connections, op.get("id"), "mate")?;
    let mate = &mut b.doc.connections[at];
    if mate.kind != "mate" {
        return Err(reject("not-a-mate", "only a mate has sides and a gap"));
    }
    if op.contains_key("faces") {
        mate.faces = faces(op.get("faces"))?;
    }
    if op.contains_key("gapMm") {
        mate.gap_mm = gap(op.get("gapMm"))?;
    }
    Ok(())
}

/// `items`: `occ/conn` → whether the connector is stack-through.
pub(super) fn set_stack_through(b: &mut Batch<'_>, op: &Op) -> Step {
    let items: BTreeMap<String, bool> =
        serde_json::from_value(op.get("items").cloned().unwrap_or(Value::Null))
            .map_err(|e| reject("invalid", format!("items: {e}")))?;
    for (key, stacks) in items {
        let known = key
            .split_once('/')
            .is_some_and(|(occ, conn)| !conn.trim().is_empty() && b.doc.occurrence(occ).is_some());
        if !known {
            return Err(reject("not-found", format!("no connector {key}")));
        }
        if stacks {
            b.doc.stack_through.insert(key);
        } else {
            b.doc.stack_through.remove(&key);
        }
    }
    settle(b);
    Ok(())
}
