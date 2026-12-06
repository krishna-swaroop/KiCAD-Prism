//! Cable ops (F7): a cable is a jacketed bundle of cores with an optional shield, or, without
//! a jacket, wires twisted together. A wire joins a cable as one of its cores.

use super::super::{Batch, MAX_NAME, Op, Step, py_str, reject, text};
use super::spec::lay;
use super::{harness_at, inner_id, mpn, optional, retire, wire_at, wire_list};
use crate::harness::{Cable, Core, Harness, SHIELD_CORE};
use serde_json::Value;

fn flag(op: &Op, field: &str) -> Step<Option<bool>> {
    match op.get(field) {
        None => Ok(None),
        Some(Value::Bool(v)) => Ok(Some(*v)),
        Some(_) => Err(reject("invalid", format!("{field} must be true or false"))),
    }
}

fn cable_at(harness: &Harness, value: Option<&Value>) -> Step<usize> {
    let wanted = value.and_then(Value::as_str);
    harness
        .cables
        .iter()
        .position(|c| Some(c.id.as_str()) == wanted)
        .ok_or_else(|| {
            reject(
                "unknown-cable",
                format!(
                    "{} has no cable {}",
                    harness.id,
                    py_str(value.unwrap_or(&Value::Null))
                ),
            )
        })
}

/// A new cable of the listed wires, cores numbered in list order; each wire leaves any
/// cable it was in. Without `id` the engine picks the next free `cb` id, so a finding's
/// action can make one.
pub(in crate::ops) fn make_cable(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let harness = &b.doc.harnesses[at];
    let wires = wire_list(harness, op)?;
    let id = match op.get("id") {
        None => harness.free_id("cb", &[]),
        value => inner_id(harness, value)?,
    };
    let cable = Cable {
        name: match op.get("name") {
            None => id.to_uppercase(),
            value => text(value, "name", MAX_NAME)?,
        },
        jacket: flag(op, "jacket")?.unwrap_or(false),
        shield: flag(op, "shield")?.unwrap_or(false),
        mpn: optional(op, "mpn", mpn("mpn"))?.flatten(),
        lay_mm: optional(op, "layMm", lay)?.flatten(),
        id,
    };
    if !cable.jacket && wires.len() < 2 {
        return Err(reject("invalid", "a twist needs two or more wires"));
    }
    let h = &mut b.doc.harnesses[at];
    for (n, w) in wires.into_iter().enumerate() {
        h.wires[w].cable = Some(Core {
            cable: cable.id.clone(),
            core: (n + 1).to_string(),
        });
    }
    h.cables.push(cable);
    Ok(())
}

pub(in crate::ops) fn set_cable(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let harness = &b.doc.harnesses[at];
    let index = cable_at(harness, op.get("cable"))?;
    let mut cable = harness.cables[index].clone();
    if op.contains_key("name") {
        cable.name = text(op.get("name"), "name", MAX_NAME)?;
    }
    if let Some(v) = flag(op, "jacket")? {
        cable.jacket = v;
    }
    if let Some(v) = flag(op, "shield")? {
        cable.shield = v;
    }
    if let Some(v) = optional(op, "mpn", mpn("mpn"))? {
        cable.mpn = v;
    }
    if let Some(v) = optional(op, "layMm", lay)? {
        cable.lay_mm = v;
    }
    let shielded = harness
        .cores(&cable.id)
        .any(|w| w.cable.as_ref().is_some_and(|c| c.core == SHIELD_CORE));
    if shielded && !cable.shield {
        return Err(reject(
            "shield-wired",
            format!(
                "{}'s shield is wired; remove that wire from the cable first",
                cable.name
            ),
        ));
    }
    b.doc.harnesses[at].cables[index] = cable;
    Ok(())
}

/// Remove a cable; its wires stay, out of any cable.
pub(in crate::ops) fn remove_cable(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let index = cable_at(&b.doc.harnesses[at], op.get("cable"))?;
    let h = &mut b.doc.harnesses[at];
    let id = h.cables.remove(index).id;
    for w in &mut h.wires {
        if w.cable.as_ref().is_some_and(|c| c.cable == id) {
            w.cable = None;
        }
    }
    retire(b, at, &id);
    Ok(())
}

/// Put a wire in a cable as `core` (the next free number when absent, or `S` for the
/// shield), or take it out with `cable: null`.
pub(in crate::ops) fn set_wire_cable(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let harness = &b.doc.harnesses[at];
    let w = wire_at(harness, op.get("wire"))?;
    let core = match op.get("cable") {
        None | Some(Value::Null) => None,
        value => {
            let cable = &harness.cables[cable_at(harness, value)?];
            let core = match op.get("core") {
                None => harness.next_core(&cable.id),
                value => core_name(value)?,
            };
            if core == SHIELD_CORE && !cable.shield {
                return Err(reject("invalid", format!("{} has no shield", cable.name)));
            }
            let taken = harness.cores(&cable.id).any(|x| {
                x.id != harness.wires[w].id && x.cable.as_ref().is_some_and(|c| c.core == core)
            });
            if taken {
                return Err(reject(
                    "core-taken",
                    format!("{} already has core {core}", cable.name),
                ));
            }
            Some(Core {
                cable: cable.id.clone(),
                core,
            })
        }
    };
    b.doc.harnesses[at].wires[w].cable = core;
    Ok(())
}

fn core_name(value: Option<&Value>) -> Step<String> {
    let core = text(value, "core", 8)?;
    let numbered = core
        .parse::<u32>()
        .is_ok_and(|n| n > 0 && n.to_string() == core);
    if numbered || core == SHIELD_CORE {
        Ok(core)
    } else {
        Err(reject(
            "invalid",
            "core must be a number from 1, or S for the shield",
        ))
    }
}
