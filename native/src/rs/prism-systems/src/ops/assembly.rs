//! Sections, and what is taken from the mechanical team's CAD assembly (R-40a).

use super::{Batch, MAX_NAME, Op, Step, name, position, reject, text};
use crate::assembly::{Assembly, Part};
use crate::document::{Kind, Section, Spot, TypedConnector, TypedPin};
use serde_json::{Value, json};
use std::collections::{BTreeMap, HashSet};

/// The most connectors and pins a typed device has.
const MAX_CONNECTORS: usize = 200;
const MAX_PINS: u32 = 2000;
const MAX_PIN: usize = 40;

fn items<'a>(op: &'a Op, what: &str) -> Step<&'a serde_json::Map<String, Value>> {
    op.get("items")
        .and_then(Value::as_object)
        .filter(|i| !i.is_empty())
        .ok_or_else(|| reject("invalid", format!("items must map ids to {what} or null")))
}

/// Whether the id is a thing with a place: an occurrence, a body or a patch connector.
pub(super) fn placeable(b: &Batch<'_>, id: &str) -> bool {
    b.doc.occurrence(id).is_some()
        || b.doc.patch(id).is_some()
        || b.doc.bodies.iter().any(|x| x.id == id)
}

pub(super) fn add_section(b: &mut Batch<'_>, op: &Op) -> Step {
    let id = b.new_id(op)?;
    let name = name(op, "name")?;
    b.doc.sections.push(Section { id, name });
    Ok(())
}

pub(super) fn rename_section(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.sections, op.get("id"), "section")?;
    b.doc.sections[at].name = name(op, "name")?;
    Ok(())
}

/// What is in it stays, in no section.
pub(super) fn remove_section(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.sections, op.get("id"), "section")?;
    let id = b.doc.sections.remove(at).id;
    b.doc.in_section.retain(|_, section| *section != id);
    b.retire(id);
    Ok(())
}

/// `items`: occurrence, body or patch connector → its section, or null for none.
pub(super) fn put_in_section(b: &mut Batch<'_>, op: &Op) -> Step {
    for (id, section) in items(op, "sections")? {
        if !placeable(b, id) {
            return Err(reject(
                "not-found",
                format!("nothing in the system is {id}"),
            ));
        }
        if section.is_null() {
            b.doc.in_section.remove(id);
            continue;
        }
        let at = position(&b.doc.sections, Some(section), "section")?;
        let section = b.doc.sections[at].id.clone();
        b.doc.in_section.insert(id.clone(), section);
    }
    Ok(())
}

/// Which file it is and what its part names are used as; null when there is no assembly.
/// What was taken from it stays.
pub(super) fn set_assembly(b: &mut Batch<'_>, op: &Op) -> Step {
    let given = op.get("assembly").unwrap_or(&Value::Null);
    let assembly: Option<Assembly> = serde_json::from_value(given.clone())
        .map_err(|e| reject("invalid", format!("the assembly: {e}")))?;
    if let Some(a) = &assembly {
        text(Some(&json!(a.file)), "assembly.file", 200)?;
        text(Some(&json!(a.name)), "assembly.name", 400)?;
    } else {
        b.doc.assembly_parts.clear();
    }
    b.doc.assembly = assembly;
    Ok(())
}

/// `items`: occurrence, body, patch connector or section → the part it is, or null for none.
pub(super) fn set_assembly_parts(b: &mut Batch<'_>, op: &Op) -> Step {
    for (id, value) in items(op, "parts")? {
        if !placeable(b, id) && !b.doc.sections.iter().any(|s| s.id == *id) {
            return Err(reject(
                "not-found",
                format!("nothing in the system is {id}"),
            ));
        }
        if value.is_null() {
            b.doc.assembly_parts.remove(id);
            continue;
        }
        let part: Part = serde_json::from_value(value.clone())
            .map_err(|e| reject("invalid", format!("the part of {id}: {e}")))?;
        let at = part
            .at
            .pose()
            .canonical(f64::MAX)
            .ok_or_else(|| reject("invalid", format!("the part of {id} needs a rotation")))?;
        if b.doc.assembly.is_none() {
            return Err(reject("no-assembly", "the system has no CAD assembly"));
        }
        b.doc.assembly_parts.insert(
            id.clone(),
            Part {
                at: at.into(),
                ..part
            },
        );
    }
    Ok(())
}

pub(super) fn on_shape(name: &str, at: Option<&Spot>) -> Step {
    let sane = |at: &Spot| {
        let long = at.normal.iter().map(|v| v * v).sum::<f64>().sqrt();
        (long - 1.0).abs() <= 1e-3 && at.point_mm.iter().all(|v| v.abs() <= 1e6)
    };
    if at.is_some_and(|at| !sane(at)) {
        return Err(reject(
            "invalid",
            format!("{name} is at no point of a shape"),
        ));
    }
    Ok(())
}

/// A typed device's connectors, checked.
pub(super) fn connectors(value: Option<&Value>) -> Step<Vec<TypedConnector>> {
    let list: Vec<TypedConnector> = serde_json::from_value(value.cloned().unwrap_or(json!([])))
        .map_err(|e| reject("invalid", format!("connectors: {e}")))?;
    let mut names = HashSet::new();
    for c in &list {
        text(Some(&json!(c.name)), "a connector's name", MAX_NAME)?;
        if !(1..=MAX_PINS).contains(&c.pin_count) {
            return Err(reject(
                "invalid",
                format!("{} needs 1 to {MAX_PINS} pins", c.name),
            ));
        }
        if let Some(pins) = &c.pins {
            check_pins(c, pins)?;
        }
        on_shape(&c.name, c.at.as_ref())?;
        if c.name.contains('/') || c.name.trim() != c.name || !names.insert(&c.name) {
            return Err(reject(
                "invalid",
                format!("{} cannot name a connector here", c.name),
            ));
        }
    }
    joins(&list)?;
    if list.len() > MAX_CONNECTORS {
        return Err(reject(
            "invalid",
            format!("more than {MAX_CONNECTORS} connectors"),
        ));
    }
    Ok(list)
}

/// A label joins two pins or more.
fn joins(list: &[TypedConnector]) -> Step {
    let mut pins: BTreeMap<&str, Vec<String>> = BTreeMap::new();
    for c in list {
        for p in c.pins.iter().flatten() {
            if let Some(label) = p.joined.as_deref() {
                let on = pins.entry(label).or_default();
                on.push(format!("{}.{}", c.name, p.number));
            }
        }
    }
    match pins.values().find(|on| on.len() < 2) {
        Some(on) => Err(reject(
            "invalid",
            format!("{} is joined to no other pin", on[0]),
        )),
        None => Ok(()),
    }
}

fn check_pins(c: &TypedConnector, pins: &[TypedPin]) -> Step {
    if pins.len() != c.pin_count as usize {
        return Err(reject(
            "invalid",
            format!(
                "{} has {} pins and lists {}",
                c.name,
                c.pin_count,
                pins.len()
            ),
        ));
    }
    let mut numbers = HashSet::new();
    for p in pins {
        text(Some(&json!(p.number)), "a pin's number", MAX_PIN)?;
        if p.number.contains('/') || p.number.trim() != p.number || !numbers.insert(&p.number) {
            return Err(reject(
                "invalid",
                format!("{} cannot name a pin of {}", p.number, c.name),
            ));
        }
        if let Some(name) = &p.name {
            text(Some(&json!(name)), "a pin's name", MAX_NAME)?;
        }
        if let Some(label) = &p.joined {
            text(Some(&json!(label)), "what a pin is joined as", MAX_NAME)?;
            if p.no_connect {
                return Err(reject(
                    "invalid",
                    format!("{}.{} is joined and do not connect", c.name, p.number),
                ));
            }
        }
    }
    Ok(())
}

/// Replace the connectors of a device that has no catalog part.
pub(super) fn set_connectors(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.occurrences, op.get("id"), "occurrence")?;
    let occ = &b.doc.occurrences[at];
    if occ.kind != Kind::Device || occ.connectors.is_none() {
        return Err(reject("not-typed", "its connectors come from its source"));
    }
    let list = connectors(op.get("connectors"))?;
    let mut named = b.doc.named_ends(&occ.id);
    let savers = b.doc.savers.keys().filter_map(|key| key.split_once('/'));
    named.extend(
        savers
            .filter(|(on, _)| *on == occ.id)
            .map(|(_, conn)| conn.to_owned()),
    );
    if let Some(lost) = named.iter().find(|n| !list.iter().any(|c| c.name == **n)) {
        return Err(reject("in-use", format!("{lost} is in use")));
    }
    let own = format!("{}/", b.doc.occurrences[at].id);
    b.doc.stack_through.retain(|key| {
        let conn = key.strip_prefix(&own);
        conn.is_none_or(|conn| list.iter().any(|c| c.name == conn))
    });
    b.doc.occurrences[at].connectors = Some(list);
    Ok(())
}
