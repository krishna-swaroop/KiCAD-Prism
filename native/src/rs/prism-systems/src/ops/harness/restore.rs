//! Undo and redo (F23): `restore-harness` puts back one harness as a snapshot had it, with
//! its layout, as a new revision. Ids it brings back stop being retired; ids it drops retire.

use super::super::place::MAX_OFFSET_MM;
use super::super::{Batch, MAX_NAME, Op, Step, is_id, reject};
use super::{AWG, MAX_LENGTH_MM, MAX_WAYS, harness_at, within_ways};
use crate::derive::nets::Union;
use crate::document::FreePose;
use crate::harness::{Harness, NodeKind, WireEnd};
use serde_json::Value;
use std::collections::{BTreeMap, HashSet};

/// Same waypoint and bend-ratio bounds as `ops/harness/route.rs`.
const MAX_WAYPOINTS: usize = 1000;
const MAX_BEND_RATIO: f64 = 1000.0;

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
    validate_harness(b, at, &snapshot)?;
    let layout = items(op, "layout", Ok)?;
    let layout3d = items(op, "layout3d", |v| {
        let pose: FreePose =
            serde_json::from_value(v).map_err(|_| reject("invalid", "layout3d holds poses"))?;
        check_pose(pose)?;
        Ok(pose)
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

/// Validate all structural, relational, and numeric invariants of a restored harness snapshot.
fn validate_harness(b: &Batch<'_>, at: usize, h: &Harness) -> Step {
    validate_defaults(h)?;
    validate_ids(h)?;
    validate_ends(b, at, h)?;
    validate_nodes(h)?;
    validate_bundles(h)?;
    validate_wires_and_cables(h)?;
    within_ways(h)
}

fn validate_defaults(h: &Harness) -> Step {
    let name = h.name.trim();
    if name.is_empty() || name.chars().count() > MAX_NAME {
        return Err(reject("invalid", "harness name must be 1..=120 characters"));
    }
    if let Some(awg) = h.defaults.awg
        && !AWG.contains(&u64::from(awg))
    {
        return Err(reject("invalid", "defaults.awg must be 0..=40"));
    }
    if let Some(a) = h.defaults.end_allowance_mm
        && !(a.is_finite() && (0.0..=MAX_LENGTH_MM).contains(&a))
    {
        return Err(reject("invalid", "defaults.endAllowanceMm is out of range"));
    }
    if let Some(r) = h.defaults.bend_ratio
        && !(r.is_finite() && r > 0.0 && r <= MAX_BEND_RATIO)
    {
        return Err(reject("invalid", "defaults.bendRatio is out of range"));
    }
    Ok(())
}

fn validate_ids(h: &Harness) -> Step {
    let mut seen: HashSet<&str> = HashSet::new();
    for id in h.ids() {
        if !is_id(id) {
            return Err(reject("invalid-id", format!("invalid inner id {id:?}")));
        }
        if !seen.insert(id) {
            return Err(reject("id-taken", format!("duplicate inner id {id}")));
        }
    }
    Ok(())
}

fn validate_ends(b: &Batch<'_>, at: usize, h: &Harness) -> Step {
    for (i, end) in h.ends.iter().enumerate() {
        if end.occ.is_some() != end.conn.is_some() {
            return Err(reject(
                "invalid",
                format!("{} must set both occ and conn or neither", end.id),
            ));
        }
        let Some((occ, conn)) = end.bound() else {
            if end.subport.is_some() {
                return Err(reject(
                    "invalid",
                    format!("unbound {} has a subport", end.id),
                ));
            }
            continue;
        };
        if !b.doc.occurrences.iter().any(|o| o.id == occ) {
            return Err(reject(
                "unknown-occurrence",
                format!("{} binds {occ}, which is gone", end.id),
            ));
        }
        if let Some(sp_id) = end.subport.as_deref() {
            let Some(sp) = b.doc.subports.iter().find(|s| s.id == sp_id) else {
                return Err(reject(
                    "not-found",
                    format!("{} names unknown sub-port {sp_id}", end.id),
                ));
            };
            if (sp.occ.as_str(), sp.conn.as_str()) != (occ, conn) {
                return Err(reject(
                    "subport-mismatch",
                    format!("{} sub-port {sp_id} is on {}/{}", end.id, sp.occ, sp.conn),
                ));
            }
        }
        check_end_conflicts(b, at, h, i, occ, conn, end.subport.as_deref())?;
    }
    Ok(())
}

fn check_end_conflicts(
    b: &Batch<'_>,
    at: usize,
    h: &Harness,
    index: usize,
    occ: &str,
    conn: &str,
    subport: Option<&str>,
) -> Step {
    if let Some(mate) = b.doc.connections.iter().find(|c| {
        c.kind == "b2b"
            && [&c.a, &c.b]
                .iter()
                .any(|e| (e.occ.as_str(), e.conn.as_str()) == (occ, conn))
    }) {
        return Err(reject(
            "conn-used",
            format!("{occ}/{conn} is mated by {}", mate.id),
        ));
    }
    let others = b
        .doc
        .harnesses
        .iter()
        .enumerate()
        .filter(|(idx, _)| *idx != at)
        .flat_map(|(_, other)| other.ends.iter().map(move |e| (other.id.as_str(), e)))
        .chain(h.ends[index + 1..].iter().map(|e| (h.id.as_str(), e)));
    for (hid, other) in others {
        if other.bound() != Some((occ, conn)) {
            continue;
        }
        let shared = matches!((other.subport.as_deref(), subport), (Some(x), Some(y)) if x != y);
        if !shared {
            return Err(reject(
                "conn-used",
                format!("{occ}/{conn} already ends {hid}/{}", other.id),
            ));
        }
    }
    Ok(())
}

fn validate_nodes(h: &Harness) -> Step {
    for node in &h.nodes {
        let name = node.name.trim();
        if name.is_empty() || name.chars().count() > MAX_NAME {
            return Err(reject("invalid", format!("node {} name invalid", node.id)));
        }
        if let Some(ways) = node.ways {
            if node.kind != NodeKind::Patch {
                return Err(reject(
                    "invalid",
                    format!("only a patch has ways: {}", node.id),
                ));
            }
            if !(1..=MAX_WAYS).contains(&u64::from(ways)) {
                return Err(reject(
                    "invalid",
                    format!("node {} ways out of range", node.id),
                ));
            }
        }
        if let Some(pose) = node.pose {
            check_pose(pose)?;
        }
    }
    Ok(())
}

fn validate_bundle_geometry(bundle: &crate::harness::Bundle) -> Step {
    if let Some(len) = bundle.length_mm
        && !(len.is_finite() && (0.0..=MAX_LENGTH_MM).contains(&len))
    {
        return Err(reject(
            "invalid",
            format!("bundle {} lengthMm invalid", bundle.id),
        ));
    }
    let Some(route) = &bundle.route else {
        return Ok(());
    };
    if route.len() > MAX_WAYPOINTS {
        return Err(reject(
            "invalid",
            format!("bundle {} exceeds {MAX_WAYPOINTS} waypoints", bundle.id),
        ));
    }
    for pt in route {
        if ![pt.x, pt.y, pt.z]
            .iter()
            .all(|v| v.is_finite() && v.abs() <= MAX_OFFSET_MM)
        {
            return Err(reject(
                "invalid",
                format!("bundle {} waypoint invalid", bundle.id),
            ));
        }
    }
    Ok(())
}

fn validate_bundles(h: &Harness) -> Step {
    let mut union = Union::default();
    for bundle in &h.bundles {
        if bundle.a == bundle.b {
            return Err(reject(
                "invalid",
                format!("bundle {} joins a point to itself", bundle.id),
            ));
        }
        if !h.is_point(&bundle.a) || !h.is_point(&bundle.b) {
            return Err(reject(
                "unknown-point",
                format!("bundle {} names an unknown point", bundle.id),
            ));
        }
        if union.find(&bundle.a) == union.find(&bundle.b) {
            return Err(reject(
                "cycle",
                format!("bundle {} closes a loop; bundles form a tree", bundle.id),
            ));
        }
        union.union(&bundle.a, &bundle.b);
        validate_bundle_geometry(bundle)?;
    }
    Ok(())
}

fn validate_wire_end(h: &Harness, end: &WireEnd, wire_id: &str) -> Step {
    if h.is_splice(&end.end) {
        if !end.cavity.is_empty() || end.termination.is_some() {
            return Err(reject(
                "invalid",
                format!("wire {wire_id}: splice has no cavity"),
            ));
        }
        return Ok(());
    }
    if h.end(&end.end).is_none() {
        return Err(reject(
            "unknown-end",
            format!("wire {wire_id} names unknown end {}", end.end),
        ));
    }
    if end.termination.is_some() {
        if !end.cavity.is_empty() {
            return Err(reject(
                "invalid",
                format!("wire {wire_id}: termination cannot also name a cavity"),
            ));
        }
    } else if end.cavity.trim().is_empty() {
        return Err(reject(
            "invalid",
            format!("wire {wire_id}: missing cavity on {}", end.end),
        ));
    }
    Ok(())
}

fn validate_cables(h: &Harness) -> Step {
    for cable in &h.cables {
        let name = cable.name.trim();
        if name.is_empty() || name.chars().count() > MAX_NAME {
            return Err(reject(
                "invalid",
                format!("cable {} name invalid", cable.id),
            ));
        }
        if let Some(lay) = cable.lay_mm
            && !(lay.is_finite() && lay > 0.0 && lay <= MAX_LENGTH_MM)
        {
            return Err(reject(
                "invalid",
                format!("cable {} layMm invalid", cable.id),
            ));
        }
    }
    Ok(())
}

fn validate_wire_via<'a>(
    h: &Harness,
    wire: &'a crate::harness::Wire,
    patch_cavities: &mut HashSet<(&'a str, &'a str)>,
) -> Step {
    let mut seen_nodes: HashSet<&str> = HashSet::new();
    for via in &wire.via {
        if h.node(&via.node).is_none_or(|n| n.kind != NodeKind::Patch) {
            return Err(reject(
                "not-a-patch",
                format!("wire {} via {} is not a patch", wire.id, via.node),
            ));
        }
        if via.cavity.trim().is_empty() || !seen_nodes.insert(via.node.as_str()) {
            return Err(reject("invalid", format!("wire {} via invalid", wire.id)));
        }
        if !patch_cavities.insert((via.node.as_str(), via.cavity.as_str())) {
            return Err(reject(
                "cavity-taken",
                format!("{} cavity {} is used twice", via.node, via.cavity),
            ));
        }
    }
    Ok(())
}

fn validate_wire_cable<'a>(
    h: &Harness,
    wire: &'a crate::harness::Wire,
    cable_cores: &mut HashSet<(&'a str, &'a str)>,
) -> Step {
    let Some(core) = &wire.cable else {
        return Ok(());
    };
    if h.cable(&core.cable).is_none() || core.core.trim().is_empty() {
        return Err(reject(
            "invalid",
            format!("wire {} names unknown cable or empty core", wire.id),
        ));
    }
    if !cable_cores.insert((core.cable.as_str(), core.core.as_str())) {
        return Err(reject(
            "invalid",
            format!("cable {} core {} is used twice", core.cable, core.core),
        ));
    }
    Ok(())
}

fn validate_wire_cavities<'a>(
    wire: &'a crate::harness::Wire,
    end_cavities: &mut HashSet<(&'a str, &'a str)>,
) -> Step {
    for side in [&wire.a, &wire.b] {
        if !side.cavity.is_empty()
            && !end_cavities.insert((side.end.as_str(), side.cavity.as_str()))
        {
            return Err(reject(
                "cavity-taken",
                format!("{} cavity {} is used twice", side.end, side.cavity),
            ));
        }
    }
    Ok(())
}

fn validate_wires_and_cables(h: &Harness) -> Step {
    validate_cables(h)?;
    let mut end_cavities: HashSet<(&str, &str)> = HashSet::new();
    let mut patch_cavities: HashSet<(&str, &str)> = HashSet::new();
    let mut cable_cores: HashSet<(&str, &str)> = HashSet::new();
    for wire in &h.wires {
        validate_wire_end(h, &wire.a, &wire.id)?;
        validate_wire_end(h, &wire.b, &wire.id)?;
        if wire.a == wire.b {
            return Err(reject(
                "invalid",
                format!("wire {} joins the same cavity", wire.id),
            ));
        }
        if let Some(awg) = wire.awg
            && !AWG.contains(&u64::from(awg))
        {
            return Err(reject(
                "invalid",
                format!("wire {} awg out of range", wire.id),
            ));
        }
        validate_wire_cavities(wire, &mut end_cavities)?;
        validate_wire_via(h, wire, &mut patch_cavities)?;
        validate_wire_cable(h, wire, &mut cable_cores)?;
    }
    Ok(())
}

fn check_pose(pose: FreePose) -> Step {
    let ok = [pose.x, pose.y, pose.z]
        .iter()
        .all(|v| v.is_finite() && v.abs() <= MAX_OFFSET_MM)
        && [pose.rx, pose.ry, pose.rz]
            .iter()
            .all(|v| v.is_finite() && v.abs() <= 360.0);
    if !ok {
        return Err(reject("invalid", "pose coordinates are out of range"));
    }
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
