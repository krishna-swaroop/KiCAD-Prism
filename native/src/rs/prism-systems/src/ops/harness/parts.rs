//! Connector configuration ops (F6): an end's accessories, a cavity's own contact, and a
//! bundle's covering.

use super::super::{Batch, MAX_NAME, Op, Step, reject, text};
use super::{bundle_at, end_at, harness_at, mpn, optional};
use crate::harness::{Accessory, AccessoryKind, Covering, CoveringKind};
use serde_json::Value;

/// The most of one accessory an end takes.
const MAX_QTY: u64 = 1000;

fn kind_names<const N: usize, K: Copy>(all: [K; N], name: fn(K) -> &'static str) -> String {
    all.into_iter().map(name).collect::<Vec<_>>().join(", ")
}

fn accessory_kind(op: &Op) -> Step<AccessoryKind> {
    op.get("kind")
        .and_then(Value::as_str)
        .and_then(AccessoryKind::parse)
        .ok_or_else(|| {
            reject(
                "invalid",
                format!(
                    "kind must be one of {}",
                    kind_names(AccessoryKind::ALL, AccessoryKind::name)
                ),
            )
        })
}

fn qty(value: &Value) -> Step<u32> {
    value
        .as_u64()
        .filter(|n| (1..=MAX_QTY).contains(n))
        .and_then(|n| u32::try_from(n).ok())
        .ok_or_else(|| {
            reject(
                "invalid",
                format!("qty must be a whole number from 1 to {MAX_QTY}"),
            )
        })
}

/// Put an end's accessory of `kind` (`mpn` null takes it off). A cavity plug's count follows the
/// unwired cavities, so it takes no `qty`; others default to one.
pub(in crate::ops) fn set_end_accessory(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let end = end_at(&b.doc.harnesses[at], op)?;
    let kind = accessory_kind(op)?;
    let Some(part) = optional(op, "mpn", mpn("mpn"))? else {
        return Err(reject(
            "invalid",
            "set-end-accessory takes mpn (null takes it off)",
        ));
    };
    let qty = optional(op, "qty", qty)?.flatten();
    if kind == AccessoryKind::CavityPlug && qty.is_some() {
        return Err(reject(
            "invalid",
            "a cavity plug's qty is the end's unwired cavities",
        ));
    }
    let target = &mut b.doc.harnesses[at].ends[end];
    match part {
        Some(mpn) => target.put_accessory(Accessory { kind, mpn, qty }),
        None => target.accessories.retain(|a| a.kind != kind),
    }
    Ok(())
}

/// Give one cavity its own contact part, over the end's (`contact` null goes back to it).
pub(in crate::ops) fn set_cavity_contact(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let end = end_at(&b.doc.harnesses[at], op)?;
    let cavity = text(op.get("cavity"), "cavity", MAX_NAME)?;
    let Some(contact) = optional(op, "contact", mpn("contact"))? else {
        return Err(reject(
            "invalid",
            "set-cavity-contact takes contact (null clears it)",
        ));
    };
    let contacts = &mut b.doc.harnesses[at].ends[end].contacts;
    match contact {
        Some(part) => contacts.insert(cavity, part),
        None => contacts.remove(&cavity),
    };
    Ok(())
}

fn covering(value: &Value) -> Step<Covering> {
    let bad = || {
        reject(
            "invalid",
            format!(
                "covering must be {{kind, mpn?}}, kind one of {}",
                kind_names(CoveringKind::ALL, CoveringKind::name)
            ),
        )
    };
    let fields = value.as_object().ok_or_else(bad)?;
    let kind = fields
        .get("kind")
        .and_then(Value::as_str)
        .and_then(CoveringKind::parse)
        .ok_or_else(bad)?;
    let mpn = match fields.get("mpn") {
        None | Some(Value::Null) => None,
        Some(v) => Some(text(Some(v), "mpn", MAX_NAME)?),
    };
    Ok(Covering { kind, mpn })
}

/// Cover a bundle along its length (`covering` null bares it).
pub(in crate::ops) fn set_bundle_covering(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let bundle = bundle_at(&b.doc.harnesses[at], op)?;
    let Some(covering) = optional(op, "covering", covering)? else {
        return Err(reject(
            "invalid",
            "set-bundle-covering takes covering (null bares it)",
        ));
    };
    b.doc.harnesses[at].bundles[bundle].covering = covering;
    Ok(())
}
