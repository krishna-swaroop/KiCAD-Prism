//! Undo and redo (F23): `restore-harness` puts back one harness as a snapshot had it, with
//! its layout, as a new revision. Ids it brings back stop being retired; ids it drops retire.

use super::super::{Batch, Op, Step, reject};
use super::harness_at;
use crate::document::FreePose;
use crate::harness::Harness;
use serde_json::Value;
use std::collections::BTreeMap;

pub(super) fn restore_harness(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let id = b.doc.harnesses[at].id.clone();
    let mut snapshot: Harness = op
        .get("snapshot")
        .cloned()
        .and_then(|v| serde_json::from_value(v).ok())
        .ok_or_else(|| reject("invalid", "snapshot must be a harness"))?;
    if snapshot.id != id {
        return Err(reject(
            "invalid",
            format!("the snapshot is of {}, not {id}", snapshot.id),
        ));
    }
    snapshot.upgrade();
    for end in &snapshot.ends {
        if let Some((occ, _)) = end.bound()
            && !b.doc.occurrences.iter().any(|o| o.id == occ)
        {
            return Err(reject(
                "unknown-occurrence",
                format!("{} binds {occ}, which is gone", end.id),
            ));
        }
    }
    let layout = items(op, "layout", Ok)?;
    let layout3d = items(op, "layout3d", |v| {
        serde_json::from_value::<FreePose>(v).map_err(|_| reject("invalid", "layout3d holds poses"))
    })?;
    let prefix = format!("{id}/");
    if layout
        .keys()
        .chain(layout3d.keys())
        .any(|k| !k.starts_with(&prefix))
    {
        return Err(reject(
            "invalid",
            format!("layout keys must start with {prefix}"),
        ));
    }

    let current = &b.doc.harnesses[at];
    let live: Vec<&str> = snapshot.ids().collect();
    let mut retired: Vec<String> = current
        .retired_ids
        .iter()
        .chain(&snapshot.retired_ids)
        .map(String::as_str)
        .chain(current.ids())
        .filter(|r| !live.contains(r))
        .map(str::to_owned)
        .collect();
    retired.sort();
    retired.dedup();
    snapshot.retired_ids = retired;
    b.doc.harnesses[at] = snapshot;

    b.doc.layout.retain(|k, _| !k.starts_with(&prefix));
    b.doc.layout.extend(layout);
    b.doc.layout3d.retain(|k, _| !k.starts_with(&prefix));
    b.doc.layout3d.extend(layout3d);
    Ok(())
}

/// `op[field]` as a key → value map (absent or null: empty).
fn items<T>(op: &Op, field: &str, read: impl Fn(Value) -> Step<T>) -> Step<BTreeMap<String, T>> {
    match op.get(field) {
        None | Some(Value::Null) => Ok(BTreeMap::new()),
        Some(Value::Object(map)) => map
            .clone()
            .into_iter()
            .map(|(k, v)| Ok((k, read(v)?)))
            .collect(),
        Some(_) => Err(reject("invalid", format!("{field} must be an object"))),
    }
}
