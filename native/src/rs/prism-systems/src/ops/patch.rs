//! Edits to patch connectors, the way links take through them, and connector savers.

use super::{Batch, MAX_NAME, Op, Reject, Step, flag, position, reject, text};
use crate::harness::EndKind;
use crate::patch::{Patch, PatchPin, Saver, Through};
use serde::de::DeserializeOwned;
use serde_json::{Map, Value, json};
use std::collections::{BTreeMap, HashSet};

/// The most pins a patch connector may have.
const MAX_PINS: u32 = 1000;
/// The most items a patch connector may say it was put between.
const MAX_CUT: usize = 20_000;

fn read<T: DeserializeOwned>(value: Value, what: &str) -> Step<T> {
    serde_json::from_value(value).map_err(|e| reject("invalid", format!("{what}: {e}")))
}

fn sane(patch: &Patch) -> Step {
    text(Some(&json!(patch.name)), "name", MAX_NAME)?;
    if let Some(part) = &patch.part {
        text(Some(&json!(part)), "part", MAX_NAME)?;
    }
    if !(1..=MAX_PINS).contains(&patch.pin_count) {
        return Err(reject(
            "invalid",
            format!("pinCount must be 1 to {MAX_PINS}"),
        ));
    }
    if let Some(cut) = &patch.cut {
        if cut.items.len() > MAX_CUT || cut.lengths.len() > MAX_CUT {
            return Err(reject("invalid", "cut lists too many items"));
        }
        if cut.lengths.values().any(|mm| !mm.is_finite() || *mm < 0.0) {
            return Err(reject("invalid", "a length in cut must be 0 or more"));
        }
    }
    super::assembly::on_shape(&patch.name, patch.at.as_ref())
}

pub(super) fn add_patch(b: &mut Batch<'_>, op: &Op) -> Step {
    let id = b.new_id(op)?;
    let mut fields: Map<String, Value> = op.clone();
    for key in ["op", "restore", "pins"] {
        fields.shift_remove(key);
    }
    fields.insert("id".into(), json!(id));
    let patch: Patch = read(Value::Object(fields), "patch connector")?;
    sane(&patch)?;
    b.doc.patches.push(patch);
    Ok(())
}

/// Change its name, kind, mounting, part, place on its shape or number of pins.
pub(super) fn set_patch(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.patches, op.get("id"), "patch connector")?;
    let set = op.get("set").and_then(Value::as_object);
    let set = set.ok_or_else(|| reject("invalid", "set must be an object"))?;
    let mut fields = match json!(b.doc.patches[at]) {
        Value::Object(fields) => fields,
        _ => Map::new(),
    };
    for (key, value) in set {
        if key == "id" || key == "pins" {
            return Err(reject("invalid", format!("{key} is not set here")));
        }
        if value.is_null() {
            fields.shift_remove(key);
        } else {
            fields.insert(key.clone(), value.clone());
        }
    }
    let patch: Patch = read(Value::Object(fields), "patch connector")?;
    sane(&patch)?;
    if let Some(pin) = patch.pins.keys().find(|p| !patch.has(p)) {
        return Err(reject(
            "in-use",
            format!("{} pin {pin} is in use", patch.name),
        ));
    }
    b.doc.patches[at] = patch;
    // A wire may still be on a pin that went.
    hold(b)
}

pub(super) fn remove_patch(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.patches, op.get("id"), "patch connector")?;
    let id = b.doc.patches[at].id.clone();
    let through = |c: &&crate::document::Connection| c.through.iter().any(|t| t.patch == id);
    if let Some(link) = b.doc.connections.iter().find(through) {
        return Err(reject("in-use", format!("{} goes through it", link.id)));
    }
    b.doc.patches.remove(at);
    b.doc.savers.remove(&id);
    b.retire(id);
    Ok(())
}

/// `pins`: pin → the link pins on it, or null to clear it. Each link pin is on one pin.
pub(super) fn set_pins(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.patches, op.get("id"), "patch connector")?;
    let given: BTreeMap<String, Option<Vec<PatchPin>>> =
        read(op.get("pins").cloned().unwrap_or(Value::Null), "pins")?;
    let mut patch = b.doc.patches[at].clone();
    for (pin, list) in given {
        if !patch.has(&pin) {
            return Err(reject(
                "invalid",
                format!("{} has no pin {pin}", patch.name),
            ));
        }
        match list.filter(|l| !l.is_empty()) {
            Some(list) => patch.pins.insert(pin, list),
            None => patch.pins.remove(&pin),
        };
    }
    let mut seen = HashSet::new();
    for one in patch.pins.values().flatten() {
        let link = b.doc.connections.iter().find(|c| c.id == one.link);
        if !link.is_some_and(|l| l.through.iter().any(|t| t.patch == patch.id)) {
            return Err(reject(
                "not-found",
                format!("{} does not go through {}", one.link, patch.name),
            ));
        }
        if !seen.insert((&one.link, &one.pin)) {
            return Err(reject(
                "invalid",
                format!("{} pin {} is on two pins", one.link, one.pin),
            ));
        }
    }
    b.doc.patches[at] = patch;
    Ok(())
}

/// `moves`: pin → pin. What is on it goes there, in the pinout and in every harness; two pins
/// swap when each is given the other.
pub(super) fn move_pins(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.patches, op.get("id"), "patch connector")?;
    let moves: BTreeMap<String, String> =
        read(op.get("moves").cloned().unwrap_or(Value::Null), "moves")?;
    let patch = &mut b.doc.patches[at];
    if let Some(pin) = moves
        .iter()
        .flat_map(|(x, y)| [x, y])
        .find(|p| !patch.has(p))
    {
        return Err(reject(
            "invalid",
            format!("{} has no pin {pin}", patch.name),
        ));
    }
    let mut pins: BTreeMap<String, Vec<PatchPin>> = BTreeMap::new();
    for (pin, list) in std::mem::take(&mut patch.pins) {
        pins.entry(moves.get(&pin).cloned().unwrap_or(pin))
            .or_default()
            .extend(list);
    }
    patch.pins = pins;
    let id = patch.id.clone();
    for harness in &mut b.doc.harnesses {
        let here = |e: &&crate::harness::HarnessEnd| e.patch.as_ref() == Some(&id);
        let ends: HashSet<String> = harness
            .ends
            .iter()
            .filter(here)
            .map(|e| e.id.clone())
            .collect();
        for wire in &mut harness.wires {
            for end in [&mut wire.a, &mut wire.b] {
                let to = end.cavity.as_ref().and_then(|c| moves.get(c));
                if let Some(to) = to.filter(|_| ends.contains(&end.at)) {
                    end.cavity = Some(to.clone());
                }
            }
        }
    }
    hold(b)
}

/// The patch connectors a link goes through, from its `a` end. What the link had on one it no
/// longer goes through comes off it.
pub(super) fn set_through(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.connections, op.get("id"), "link")?;
    let through: Vec<Through> = read(op.get("through").cloned().unwrap_or(Value::Null), "through")?;
    let link = through_checked(b, &b.doc.connections[at].kind.clone(), &through)
        .map(|()| b.doc.connections[at].id.clone())?;
    let mut changed = b.doc.connections[at].clone();
    changed.through = through;
    for harness in b.doc.harnesses_of(&link) {
        let own = harness.links.iter().filter(|s| s.link == link);
        for stretch in own {
            // Its ends are on these halves: neither may go, nor turn round.
            if changed.stops(stretch) != b.doc.connections[at].stops(stretch) {
                return Err(reject("in-use", format!("in use by {}", harness.name)));
            }
        }
    }
    for patch in &mut b.doc.patches {
        if !changed.through.iter().any(|t| t.patch == patch.id) {
            patch.clear(&link);
        }
    }
    b.doc.connections[at] = changed;
    Ok(())
}

pub(super) fn through_checked(b: &Batch<'_>, kind: &str, through: &[Through]) -> Step {
    if kind != "link" && !through.is_empty() {
        return Err(reject("not-a-link", "a mate goes through nothing"));
    }
    let mut seen = HashSet::new();
    for t in through {
        position(&b.doc.patches, Some(&json!(t.patch)), "patch connector")?;
        if !seen.insert(&t.patch) {
            return Err(reject("invalid", format!("{} is listed twice", t.patch)));
        }
    }
    Ok(())
}

/// Whether a link is for testing only.
pub(super) fn set_link(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.connections, op.get("id"), "link")?;
    if b.doc.connections[at].kind != "link" {
        return Err(reject("not-a-link", "only a link can be for testing"));
    }
    b.doc.connections[at].test_only = flag(op.get("testOnly"), "testOnly")?;
    Ok(())
}

/// `items`: `occ/conn` or a patch connector's id → its saver, or null to take it off.
pub(super) fn set_savers(b: &mut Batch<'_>, op: &Op) -> Step {
    let items: BTreeMap<String, Option<Saver>> =
        read(op.get("items").cloned().unwrap_or(Value::Null), "items")?;
    for (key, saver) in items {
        let known = match key.split_once('/') {
            Some((occ, conn)) => !conn.trim().is_empty() && b.doc.occurrence(occ).is_some(),
            None => b.doc.patch(&key).is_some(),
        };
        if !known {
            return Err(reject("not-found", format!("no connector {key}")));
        }
        if let Some(part) = saver.as_ref().and_then(|s| s.part.as_ref()) {
            text(Some(&json!(part)), "part", MAX_NAME)?;
        }
        match saver {
            Some(saver) => b.doc.savers.insert(key, saver),
            None => b.doc.savers.remove(&key),
        };
    }
    Ok(())
}

/// Refuse when a harness on a patch connector no longer holds together.
fn hold(b: &mut Batch<'_>) -> Step {
    for at in 0..b.doc.harnesses.len() {
        let harness = b.edited(at);
        if harness.ends.iter().any(|e| e.kind == EndKind::Patch) {
            harness.check(&b.doc.patches).map_err(|(reason, detail)| {
                let reason = if reason == "invalid" {
                    "in-use"
                } else {
                    reason
                };
                Reject {
                    reason,
                    detail: format!("{}: {detail}", harness.name),
                }
            })?;
        }
    }
    Ok(())
}
