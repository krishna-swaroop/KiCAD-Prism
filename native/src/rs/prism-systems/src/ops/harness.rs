//! Harness ops (PHASE2-DESIGN §3). Ids inside a harness are the harness's own and never reused.

use super::{Batch, MAX_NAME, Op, Step, is_id, name, py_str, reject, text};
use crate::harness::{
    Accessory, AccessoryKind, Bundle, Colour, Defaults, Harness, HarnessEnd, Node, NodeKind,
    Numbering, Side, Termination, Via, Wire, WireEnd, route,
};
use cables::{make_cable, remove_cable, set_cable, set_wire_cable};
use parts::{set_bundle_covering, set_cavity_contact, set_end_accessory};
use restore::restore_harness;
use route::{set_bundle_route, set_node_pose};
use serde_json::Value;
use std::collections::BTreeMap;
use wiring::{autowire, colour_wires};

mod cables;
mod nodes;
mod parts;
mod restore;
pub(super) mod route;
mod splices;
mod wiring;

/// The most ways a patch connector may have.
const MAX_WAYS: u64 = 1000;
/// The thinnest and thickest gauges a wire may name.
const AWG: std::ops::RangeInclusive<u64> = 0..=40;
/// The longest bundle, in millimetres.
const MAX_LENGTH_MM: f64 = 1_000_000.0;

pub(super) const HANDLERS: [(&str, super::Handler); 31] = [
    ("add-harness", add_harness),
    ("set-harness", set_harness),
    ("remove-harness", remove_harness),
    ("restore-harness", restore_harness),
    ("add-harness-end", add_end),
    ("bind-harness-end", bind_end),
    ("unbind-harness-end", unbind_end),
    ("set-harness-end", set_end),
    ("set-harness-end-parts", set_end_parts),
    ("set-end-accessory", set_end_accessory),
    ("set-cavity-contact", set_cavity_contact),
    ("remove-harness-end", remove_end),
    ("add-harness-node", add_node),
    ("set-harness-node", set_node),
    ("remove-harness-node", remove_node),
    ("add-bundle", add_bundle),
    ("set-bundle", set_bundle),
    ("set-bundle-covering", set_bundle_covering),
    ("remove-bundle", remove_bundle),
    ("split-bundle", split_bundle),
    ("set-bundle-route", set_bundle_route),
    ("set-node-pose", set_node_pose),
    ("add-wire", add_wire),
    ("set-wire", set_wire),
    ("remove-wire", remove_wire),
    ("make-cable", make_cable),
    ("set-cable", set_cable),
    ("remove-cable", remove_cable),
    ("set-wire-cable", set_wire_cable),
    ("autowire", autowire),
    ("colour-wires", colour_wires),
];

// ------------------------------------------------------------------ fields

fn harness_at(b: &Batch<'_>, op: &Op) -> Step<usize> {
    let wanted = op.get("harness").and_then(Value::as_str);
    b.doc
        .harnesses
        .iter()
        .position(|h| Some(h.id.as_str()) == wanted)
        .ok_or_else(|| {
            reject(
                "unknown-harness",
                format!(
                    "no harness {}",
                    py_str(op.get("harness").unwrap_or(&Value::Null))
                ),
            )
        })
}

/// A new id inside `harness`: well formed, not live there, never used there before.
fn inner_id(harness: &Harness, value: Option<&Value>) -> Step<String> {
    let Some(id) = value.and_then(Value::as_str).filter(|v| is_id(v)) else {
        return Err(reject(
            "invalid-id",
            "ids are lowercase letters, digits and '-', starting with a letter",
        ));
    };
    if harness.ids().any(|live| live == id) {
        return Err(reject(
            "id-taken",
            format!("{id} is already used in {}", harness.id),
        ));
    }
    if harness.retired_ids.iter().any(|r| r == id) {
        return Err(reject(
            "id-retired",
            format!(
                "{id} was used before in {}; ids are never reused",
                harness.id
            ),
        ));
    }
    Ok(id.to_owned())
}

fn retire(b: &mut Batch<'_>, at: usize, id: &str) {
    let key = format!("{}/{id}", b.doc.harnesses[at].id);
    b.doc.layout.shift_remove(&key);
    b.doc.harnesses[at].retired_ids.push(id.to_owned());
}

/// `Some(None)` when the field is null (clear it), `None` when it is absent.
fn optional<T>(op: &Op, field: &str, read: impl Fn(&Value) -> Step<T>) -> Step<Option<Option<T>>> {
    match op.get(field) {
        None => Ok(None),
        Some(Value::Null) => Ok(Some(None)),
        Some(value) => read(value).map(|v| Some(Some(v))),
    }
}

fn mpn(field: &str) -> impl Fn(&Value) -> Step<String> + '_ {
    move |value| text(Some(value), field, MAX_NAME)
}

fn awg(value: &Value) -> Step<u32> {
    value
        .as_u64()
        .filter(|n| AWG.contains(n))
        .and_then(|n| u32::try_from(n).ok())
        .ok_or_else(|| reject("invalid", "awg must be a whole gauge from 0 to 40"))
}

fn ways(value: &Value) -> Step<u32> {
    value
        .as_u64()
        .filter(|n| (1..=MAX_WAYS).contains(n))
        .and_then(|n| u32::try_from(n).ok())
        .ok_or_else(|| {
            reject(
                "invalid",
                format!("ways must be a whole number from 1 to {MAX_WAYS}"),
            )
        })
}

fn length(value: &Value) -> Step<f64> {
    value
        .as_f64()
        .filter(|l| l.is_finite() && (0.0..=MAX_LENGTH_MM).contains(l))
        .ok_or_else(|| {
            reject(
                "invalid",
                "lengthMm must be a number of millimetres, 0 or more",
            )
        })
}

fn colour(value: &Value) -> Step<Colour> {
    let invalid = || {
        reject(
            "invalid",
            "colour must be {base, stripe?} with colour names",
        )
    };
    let object = value.as_object().ok_or_else(invalid)?;
    let base = text(object.get("base"), "colour.base", MAX_NAME).map_err(|_| invalid())?;
    let stripe = match object.get("stripe") {
        None | Some(Value::Null) => None,
        Some(s) => Some(text(Some(s), "colour.stripe", MAX_NAME).map_err(|_| invalid())?),
    };
    Ok(Colour { base, stripe })
}

fn defaults(value: &Value) -> Step<Defaults> {
    let object = value.as_object().ok_or_else(|| {
        reject(
            "invalid",
            "defaults must be {awg?, type?, endAllowanceMm?, bendRatio?}",
        )
    })?;
    let mut found = Defaults::default();
    if let Some(v) = object.get("awg").filter(|v| !v.is_null()) {
        found.awg = Some(awg(v)?);
    }
    if let Some(v) = object.get("type").filter(|v| !v.is_null()) {
        found.wire_type = Some(text(Some(v), "defaults.type", MAX_NAME)?);
    }
    if let Some(v) = object.get("endAllowanceMm").filter(|v| !v.is_null()) {
        found.end_allowance_mm = Some(length(v).map_err(|_| {
            reject(
                "invalid",
                "endAllowanceMm must be a number of millimetres, 0 or more",
            )
        })?);
    }
    if let Some(v) = object.get("bendRatio").filter(|v| !v.is_null()) {
        found.bend_ratio = Some(route::bend_ratio(v)?);
    }
    Ok(found)
}

fn cavity_text(value: Option<&Value>, field: &str) -> Step<String> {
    match value {
        Some(Value::Number(n)) => Ok(n.to_string()),
        other => text(other, field, MAX_NAME),
    }
}

fn wire_end(harness: &Harness, value: Option<&Value>, field: &str) -> Step<WireEnd> {
    let object = value
        .and_then(Value::as_object)
        .ok_or_else(|| reject("invalid", format!("{field} must be {{end, cavity}}")))?;
    let end = object
        .get("end")
        .and_then(Value::as_str)
        .unwrap_or_default();
    if harness.is_splice(end) {
        if object.get("cavity").is_some_and(|c| !c.is_null()) {
            return Err(reject(
                "invalid",
                format!("{field}: a splice has no cavities"),
            ));
        }
        return Ok(WireEnd {
            end: end.to_owned(),
            ..WireEnd::default()
        });
    }
    if harness.end(end).is_none() {
        return Err(reject(
            "unknown-end",
            format!("{} has no end {end:?}", harness.id),
        ));
    }
    if let Some(term) = object.get("termination").filter(|t| !t.is_null()) {
        let termination = term.as_str().and_then(Termination::parse).ok_or_else(|| {
            reject(
                "invalid",
                format!("{field}.termination must be backshell or open"),
            )
        })?;
        if object.get("cavity").is_some_and(|c| !c.is_null()) {
            return Err(reject(
                "invalid",
                format!("{field}: name a cavity or a termination, not both"),
            ));
        }
        return Ok(WireEnd {
            end: end.to_owned(),
            cavity: String::new(),
            termination: Some(termination),
        });
    }
    Ok(WireEnd {
        end: end.to_owned(),
        cavity: cavity_text(object.get("cavity"), &format!("{field}.cavity"))?,
        termination: None,
    })
}

fn vias(harness: &Harness, value: &Value) -> Step<Vec<Via>> {
    let invalid = || reject("invalid", "via must be a list of {node, cavity}");
    let mut found: Vec<Via> = Vec::new();
    for item in value.as_array().ok_or_else(invalid)? {
        let object = item.as_object().ok_or_else(invalid)?;
        let node = object
            .get("node")
            .and_then(Value::as_str)
            .unwrap_or_default();
        match harness.node(node) {
            Some(n) if n.kind == NodeKind::Patch => {}
            Some(_) => {
                return Err(reject(
                    "not-a-patch",
                    format!("{node} is a breakout; only a patch connector has cavities"),
                ));
            }
            None => {
                return Err(reject(
                    "unknown-node",
                    format!("{} has no node {node:?}", harness.id),
                ));
            }
        }
        if found.iter().any(|v| v.node == node) {
            return Err(reject("invalid", format!("the wire passes {node} twice")));
        }
        found.push(Via {
            node: node.to_owned(),
            cavity: cavity_text(object.get("cavity"), "via.cavity")?,
        });
    }
    Ok(found)
}

/// Refuse a cavity another wire already uses: an end cavity, or a patch cavity.
fn free_cavities(harness: &Harness, wire: &Wire) -> Step {
    for other in harness.wires.iter().filter(|w| w.id != wire.id) {
        for mine in [&wire.a, &wire.b] {
            if !mine.cavity.is_empty() && [&other.a, &other.b].contains(&mine) {
                return Err(reject(
                    "cavity-taken",
                    format!(
                        "{} cavity {} is used by {}",
                        mine.end, mine.cavity, other.id
                    ),
                ));
            }
        }
        for via in &wire.via {
            if other.via.contains(via) {
                return Err(reject(
                    "cavity-taken",
                    format!("{} cavity {} is used by {}", via.node, via.cavity, other.id),
                ));
            }
        }
    }
    if wire.a == wire.b {
        return Err(reject("invalid", "a wire joins two different cavities"));
    }
    Ok(())
}

/// Refuse more wires through a patch than it has ways.
fn within_ways(harness: &Harness) -> Step {
    for node in harness.nodes.iter().filter(|n| n.kind == NodeKind::Patch) {
        let used = harness
            .wires
            .iter()
            .filter(|w| w.via.iter().any(|v| v.node == node.id))
            .count();
        if let Some(ways) = node.ways
            && used > ways as usize
        {
            return Err(reject(
                "patch-full",
                format!("{} has {ways} ways and {used} wires", node.name),
            ));
        }
    }
    Ok(())
}

/// Ids of the wires and bundles that use the point (an end or a node).
fn point_users(harness: &Harness, id: &str) -> Vec<String> {
    let wires = harness
        .wires
        .iter()
        .filter(|w| w.a.end == id || w.b.end == id || w.via.iter().any(|v| v.node == id))
        .map(|w| w.id.clone());
    let bundles = harness
        .bundles
        .iter()
        .filter(|b| b.a == id || b.b == id)
        .map(|b| b.id.clone());
    wires.chain(bundles).collect()
}

fn in_use(used: &[String]) -> Step {
    super::in_use(used)
}

// ------------------------------------------------------------------ harness

fn add_harness(b: &mut Batch<'_>, op: &Op) -> Step {
    let id = b.new_id(op.get("id"))?;
    let name = name(op, "name")?;
    let defaults = match op.get("defaults") {
        None | Some(Value::Null) => Defaults::default(),
        Some(v) => defaults(v)?,
    };
    b.doc.harnesses.push(Harness {
        id,
        name,
        defaults,
        ends: Vec::new(),
        nodes: Vec::new(),
        bundles: Vec::new(),
        wires: Vec::new(),
        cables: Vec::new(),
        numbering: optional(op, "numbering", numbering)?.flatten(),
        retired_ids: Vec::new(),
    });
    Ok(())
}

fn set_harness(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    if op.contains_key("name") {
        b.doc.harnesses[at].name = name(op, "name")?;
    }
    if let Some(v) = op.get("defaults") {
        b.doc.harnesses[at].defaults = if v.is_null() {
            Defaults::default()
        } else {
            defaults(v)?
        };
    }
    if let Some(v) = optional(op, "numbering", numbering)? {
        b.doc.harnesses[at].numbering = v;
    }
    Ok(())
}

fn numbering(value: &Value) -> Step<Numbering> {
    serde_json::from_value(value.clone())
        .map_err(|_| reject("invalid", "numbering must be static or position"))
}

fn remove_harness(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let removed = b.doc.harnesses.remove(at);
    let prefix = format!("{}/", removed.id);
    b.doc.layout.retain(|k, _| !k.starts_with(&prefix));
    b.retire(removed.id);
    Ok(())
}

// ------------------------------------------------------------------ ends

/// `{occ, conn, subport?}` of `op` as a binding for end `end` of harness `at` (D-H1).
/// A connector ends one harness end, unless every end on it binds its own sub-port
/// (D-H11); a B2B-mated connector ends none.
fn binding(b: &Batch<'_>, at: usize, end: Option<&str>, op: &Op) -> Step<super::End> {
    let wanted = b.end(Some(&Value::Object(op.clone())), "end", false)?;
    let me = (b.doc.harnesses[at].id.as_str(), end);
    for h in &b.doc.harnesses {
        for e in &h.ends {
            if (h.id.as_str(), Some(e.id.as_str())) == me
                || e.bound() != Some((wanted.occ.as_str(), wanted.conn.as_str()))
            {
                continue;
            }
            let shared = matches!((&e.subport, &wanted.subport), (Some(x), Some(y)) if x != y);
            if !shared {
                return Err(reject(
                    "conn-used",
                    format!(
                        "{}/{} already ends harness {}/{}; harnesses share a connector through distinct sub-ports",
                        wanted.occ, wanted.conn, h.id, e.id
                    ),
                ));
            }
        }
    }
    let mated = b.doc.connections.iter().find(|c| {
        c.kind == "b2b"
            && [&c.a, &c.b]
                .iter()
                .any(|e| (&e.occ, &e.conn) == (&wanted.occ, &wanted.conn))
    });
    if let Some(mate) = mated {
        return Err(reject(
            "conn-used",
            format!("{}/{} is mated by {}", wanted.occ, wanted.conn, mate.id),
        ));
    }
    Ok(wanted)
}

fn side(op: &Op) -> Step<Option<Option<Side>>> {
    optional(op, "side", |v| match v.as_str() {
        Some("left") => Ok(Side::Left),
        Some("right") => Ok(Side::Right),
        _ => Err(reject("invalid", "side must be left or right")),
    })
}

fn add_end(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let id = inner_id(&b.doc.harnesses[at], op.get("id"))?;
    let bound = if op.get("occ").is_some_and(|v| !v.is_null()) {
        Some(binding(b, at, None, op)?)
    } else {
        None
    };
    let side = side(op)?.flatten();
    b.doc.harnesses[at].ends.push(HarnessEnd {
        id,
        occ: bound.as_ref().map(|e| e.occ.clone()),
        conn: bound.as_ref().map(|e| e.conn.clone()),
        subport: bound.and_then(|e| e.subport),
        side,
        housing: None,
        contact: None,
        backshell: None,
        contacts: BTreeMap::new(),
        accessories: Vec::new(),
    });
    Ok(())
}

/// Wire a port to a connector or sub-port (D-H1). Wires keep their cavities; a cavity the
/// new connector lacks is a finding.
fn bind_end(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let end = end_at(&b.doc.harnesses[at], op)?;
    let id = b.doc.harnesses[at].ends[end].id.clone();
    let wanted = binding(b, at, Some(&id), op)?;
    let target = &mut b.doc.harnesses[at].ends[end];
    target.occ = Some(wanted.occ);
    target.conn = Some(wanted.conn);
    target.subport = wanted.subport;
    Ok(())
}

/// Leave a port unwired. Its wires stay, waiting for the next binding.
fn unbind_end(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let end = end_at(&b.doc.harnesses[at], op)?;
    let target = &mut b.doc.harnesses[at].ends[end];
    if target.bound().is_none() {
        return Err(reject("not-bound", format!("{} is not bound", target.id)));
    }
    target.occ = None;
    target.conn = None;
    target.subport = None;
    Ok(())
}

fn set_end(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let end = end_at(&b.doc.harnesses[at], op)?;
    let Some(side) = side(op)? else {
        return Err(reject("invalid", "name side: left, right or null"));
    };
    b.doc.harnesses[at].ends[end].side = side;
    Ok(())
}

fn end_at(harness: &Harness, op: &Op) -> Step<usize> {
    let wanted = op.get("end").and_then(Value::as_str);
    harness
        .ends
        .iter()
        .position(|e| Some(e.id.as_str()) == wanted)
        .ok_or_else(|| {
            reject(
                "unknown-end",
                format!(
                    "{} has no end {}",
                    harness.id,
                    py_str(op.get("end").unwrap_or(&Value::Null))
                ),
            )
        })
}

fn set_end_parts(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let end = end_at(&b.doc.harnesses[at], op)?;
    let housing = optional(op, "housing", mpn("housing"))?;
    let contact = optional(op, "contact", mpn("contact"))?;
    let backshell = optional(op, "backshell", mpn("backshell"))?;
    if housing.is_none() && contact.is_none() && backshell.is_none() {
        return Err(reject(
            "invalid",
            "name at least one of housing, contact, backshell",
        ));
    }
    let target = &mut b.doc.harnesses[at].ends[end];
    if let Some(v) = housing {
        target.housing = v;
    }
    if let Some(v) = contact {
        target.contact = v;
    }
    match backshell {
        Some(Some(mpn)) => target.put_accessory(Accessory {
            kind: AccessoryKind::Backshell,
            mpn,
            qty: None,
        }),
        Some(None) => target
            .accessories
            .retain(|a| a.kind != AccessoryKind::Backshell),
        None => {}
    }
    Ok(())
}

fn remove_end(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let end = end_at(&b.doc.harnesses[at], op)?;
    let id = b.doc.harnesses[at].ends[end].id.clone();
    in_use(&point_users(&b.doc.harnesses[at], &id))?;
    b.doc.harnesses[at].ends.remove(end);
    retire(b, at, &id);
    Ok(())
}

// ------------------------------------------------------------------ nodes

fn node_kind(op: &Op) -> Step<NodeKind> {
    match op.get("kind").and_then(Value::as_str) {
        Some("breakout") => Ok(NodeKind::Breakout),
        Some("patch") => Ok(NodeKind::Patch),
        Some("splice") => Ok(NodeKind::Splice),
        _ => Err(reject(
            "invalid",
            "kind must be one of breakout, patch, splice",
        )),
    }
}

/// A node from `{id, kind, name, ways?}` fields of `op`.
fn new_node(harness: &Harness, op: &Op) -> Step<Node> {
    let id = inner_id(harness, op.get("id"))?;
    let kind = node_kind(op)?;
    let name = name(op, "name")?;
    let ways = match op.get("ways") {
        None | Some(Value::Null) => None,
        Some(v) if kind == NodeKind::Patch => Some(ways(v)?),
        Some(_) => return Err(reject("invalid", "only a patch connector has ways")),
    };
    Ok(Node {
        id,
        kind,
        name,
        ways,
        plug: None,
        receptacle: None,
        mpn: None,
        pose: None,
    })
}

fn add_node(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let node = new_node(&b.doc.harnesses[at], op)?;
    b.doc.harnesses[at].nodes.push(node);
    Ok(())
}

fn node_at(harness: &Harness, op: &Op) -> Step<usize> {
    let wanted = op.get("node").and_then(Value::as_str);
    harness
        .nodes
        .iter()
        .position(|n| Some(n.id.as_str()) == wanted)
        .ok_or_else(|| {
            reject(
                "unknown-node",
                format!(
                    "{} has no node {}",
                    harness.id,
                    py_str(op.get("node").unwrap_or(&Value::Null))
                ),
            )
        })
}

fn set_node(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let node = node_at(&b.doc.harnesses[at], op)?;
    let edit = nodes::NodeEdit::read(op, b.doc.harnesses[at].nodes[node].kind)?;
    edit.apply(&mut b.doc.harnesses[at].nodes[node]);
    within_ways(&b.doc.harnesses[at])
}

/// A breakout or splice on exactly two bundles is dissolved: they become one, with the summed length
/// when both have one; a splice at the end of one bundle takes it along. Any other node must
/// be unused. A splice first merges the two wires that meet there.
fn remove_node(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let node = node_at(&b.doc.harnesses[at], op)?;
    if b.doc.harnesses[at].nodes[node].kind == NodeKind::Splice {
        splices::merge_through(b, at, node)?;
    }
    let harness = &b.doc.harnesses[at];
    let id = harness.nodes[node].id.clone();
    let touching: Vec<usize> = (0..harness.bundles.len())
        .filter(|&i| harness.bundles[i].a == id || harness.bundles[i].b == id)
        .collect();
    let through = harness
        .wires
        .iter()
        .any(|w| w.via.iter().any(|v| v.node == id));
    let dissolve = harness.nodes[node].kind != NodeKind::Patch && touching.len() == 2 && !through;
    let leaf = harness.nodes[node].kind == NodeKind::Splice && touching.len() == 1;
    if !dissolve {
        let dead_end = leaf.then(|| harness.bundles[touching[0]].id.clone());
        in_use(&nodes::users_but(
            point_users(harness, &id),
            dead_end.as_deref(),
        ))?;
    }
    let harness_pose = harness.nodes[node].pose;
    let mut retired = vec![id.clone()];
    if dissolve {
        retired.push(nodes::join_through(
            b,
            at,
            &id,
            touching[0],
            touching[1],
            harness_pose,
        ));
    }
    if leaf {
        retired.push(b.doc.harnesses[at].bundles.remove(touching[0]).id);
    }
    b.doc.harnesses[at].nodes.retain(|n| n.id != id);
    for gone in retired {
        retire(b, at, &gone);
    }
    Ok(())
}

// ------------------------------------------------------------------ bundles

fn point(harness: &Harness, value: Option<&Value>, field: &str) -> Step<String> {
    let id = value.and_then(Value::as_str).unwrap_or_default();
    if harness.is_point(id) {
        Ok(id.to_owned())
    } else {
        Err(reject(
            "unknown-point",
            format!("{field}: {} has no end or node {id:?}", harness.id),
        ))
    }
}

/// Refuse a bundle that would close a loop: its two points are already joined.
fn acyclic(harness: &Harness, a: &str, b: &str) -> Step {
    if a == b {
        return Err(reject("invalid", "a bundle joins two different points"));
    }
    if route(&harness.bundles, a, b).is_some() {
        return Err(reject(
            "cycle",
            format!("{a} and {b} are already joined; bundles form a tree"),
        ));
    }
    Ok(())
}

fn add_bundle(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let harness = &b.doc.harnesses[at];
    let id = inner_id(harness, op.get("id"))?;
    let (pa, pb) = (
        point(harness, op.get("a"), "a")?,
        point(harness, op.get("b"), "b")?,
    );
    acyclic(harness, &pa, &pb)?;
    let length_mm = optional(op, "lengthMm", length)?.flatten();
    b.doc.harnesses[at].bundles.push(Bundle {
        id,
        a: pa,
        b: pb,
        length_mm,
        route: None,
        covering: None,
    });
    Ok(())
}

fn bundle_at(harness: &Harness, op: &Op) -> Step<usize> {
    let wanted = op.get("bundle").and_then(Value::as_str);
    harness
        .bundles
        .iter()
        .position(|x| Some(x.id.as_str()) == wanted)
        .ok_or_else(|| {
            reject(
                "unknown-bundle",
                format!(
                    "{} has no bundle {}",
                    harness.id,
                    py_str(op.get("bundle").unwrap_or(&Value::Null))
                ),
            )
        })
}

fn set_bundle(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let bundle = bundle_at(&b.doc.harnesses[at], op)?;
    let Some(length_mm) = optional(op, "lengthMm", length)? else {
        return Err(reject(
            "invalid",
            "set-bundle takes lengthMm (null clears it)",
        ));
    };
    b.doc.harnesses[at].bundles[bundle].length_mm = length_mm;
    Ok(())
}

fn remove_bundle(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let bundle = bundle_at(&b.doc.harnesses[at], op)?;
    let id = b.doc.harnesses[at].bundles.remove(bundle).id;
    retire(b, at, &id);
    Ok(())
}

/// Insert a node in a bundle: the bundle is replaced by two (`ids`), lengths unknown. A patch
/// takes a cavity, from 1 up, for each wire whose route crosses the bundle, and its ways
/// default to that count.
fn split_bundle(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let harness = &b.doc.harnesses[at];
    let bundle = bundle_at(harness, op)?;
    let node_op = op
        .get("node")
        .and_then(Value::as_object)
        .ok_or_else(|| reject("invalid", "node must be {id, kind, name, ways?}"))?;
    let mut node = new_node(harness, node_op)?;
    let ids = op
        .get("ids")
        .and_then(Value::as_array)
        .filter(|ids| ids.len() == 2)
        .ok_or_else(|| reject("invalid", "ids must name the two new bundles"))?;
    let first = inner_id(harness, ids.first())?;
    let second = inner_id(harness, ids.get(1))?;
    if first == second || first == node.id || second == node.id {
        return Err(reject(
            "invalid",
            "the new node and bundles need three different ids",
        ));
    }
    let old = harness.bundles[bundle].clone();
    let crossing: Vec<usize> = (0..harness.wires.len())
        .filter(|&i| {
            let w = &harness.wires[i];
            route(&harness.bundles, &w.a.end, &w.b.end).is_some_and(|r| r.contains(&old.id))
        })
        .collect();
    if node.kind == NodeKind::Patch {
        let needed = u32::try_from(crossing.len()).unwrap_or(u32::MAX).max(1);
        let ways = *node.ways.get_or_insert(needed);
        if (ways as usize) < crossing.len() {
            return Err(reject(
                "patch-full",
                format!(
                    "{} has {ways} ways and {} wires cross it",
                    node.name,
                    crossing.len()
                ),
            ));
        }
    }
    let node_id = node.id.clone();
    let patch = node.kind == NodeKind::Patch;
    let target = &mut b.doc.harnesses[at];
    target.nodes.push(node);
    target.bundles.remove(bundle);
    target.bundles.push(Bundle {
        id: first,
        a: old.a.clone(),
        b: node_id.clone(),
        length_mm: None,
        route: None,
        covering: old.covering.clone(),
    });
    target.bundles.push(Bundle {
        id: second,
        a: node_id.clone(),
        b: old.b.clone(),
        length_mm: None,
        route: None,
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

// ------------------------------------------------------------------ wires

fn add_wire(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let harness = &b.doc.harnesses[at];
    let id = inner_id(harness, op.get("id"))?;
    let wire = Wire {
        id,
        a: wire_end(harness, op.get("a"), "a")?,
        b: wire_end(harness, op.get("b"), "b")?,
        awg: optional(op, "awg", awg)?.flatten().or(harness.defaults.awg),
        colour: optional(op, "colour", colour)?.flatten(),
        wire_type: optional(op, "type", mpn("type"))?
            .flatten()
            .or_else(|| harness.defaults.wire_type.clone()),
        signal: optional(op, "signal", mpn("signal"))?.flatten(),
        cable: None,
        twist: None,
        via: optional(op, "via", |v| vias(harness, v))?
            .flatten()
            .unwrap_or_default(),
    };
    free_cavities(harness, &wire)?;
    b.doc.harnesses[at].wires.push(wire);
    within_ways(&b.doc.harnesses[at])
}

fn wire_at(harness: &Harness, value: Option<&Value>) -> Step<usize> {
    let wanted = value.and_then(Value::as_str);
    harness
        .wires
        .iter()
        .position(|w| Some(w.id.as_str()) == wanted)
        .ok_or_else(|| {
            reject(
                "unknown-wire",
                format!(
                    "{} has no wire {}",
                    harness.id,
                    py_str(value.unwrap_or(&Value::Null))
                ),
            )
        })
}

fn set_wire(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let harness = &b.doc.harnesses[at];
    let index = wire_at(harness, op.get("id"))?;
    let mut wire = harness.wires[index].clone();
    if op.contains_key("a") {
        wire.a = wire_end(harness, op.get("a"), "a")?;
    }
    if op.contains_key("b") {
        wire.b = wire_end(harness, op.get("b"), "b")?;
    }
    if let Some(v) = optional(op, "awg", awg)? {
        wire.awg = v;
    }
    if let Some(v) = optional(op, "colour", colour)? {
        wire.colour = v;
    }
    if let Some(v) = optional(op, "type", mpn("type"))? {
        wire.wire_type = v;
    }
    if let Some(v) = optional(op, "signal", mpn("signal"))? {
        wire.signal = v;
    }
    if let Some(v) = optional(op, "via", |v| vias(harness, v))? {
        wire.via = v.unwrap_or_default();
    }
    free_cavities(harness, &wire)?;
    b.doc.harnesses[at].wires[index] = wire;
    within_ways(&b.doc.harnesses[at])
}

fn remove_wire(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let index = wire_at(&b.doc.harnesses[at], op.get("id"))?;
    let id = b.doc.harnesses[at].wires.remove(index).id;
    retire(b, at, &id);
    Ok(())
}

fn wire_list(harness: &Harness, op: &Op) -> Step<Vec<usize>> {
    let items = op
        .get("wires")
        .and_then(Value::as_array)
        .filter(|w| !w.is_empty())
        .ok_or_else(|| reject("invalid", "wires must be a non-empty list of wire ids"))?;
    items.iter().map(|w| wire_at(harness, Some(w))).collect()
}

/// Harness ends on the occurrence, as `harness/end` ids, for `remove-occurrence`.
pub(super) fn ends_on(b: &Batch<'_>, occ: &str) -> Vec<String> {
    b.doc
        .harnesses
        .iter()
        .flat_map(|h| {
            h.ends
                .iter()
                .filter(|e| e.occ.as_deref() == Some(occ))
                .map(move |e| format!("{}/{}", h.id, e.id))
        })
        .collect()
}

/// Whether a layout key names a live harness item (`harness/item`).
pub(super) fn is_layout_key(b: &Batch<'_>, key: &str) -> bool {
    key.split_once('/').is_some_and(|(h, item)| {
        b.doc
            .harnesses
            .iter()
            .any(|x| x.id == h && x.ids().any(|i| i == item))
    })
}
