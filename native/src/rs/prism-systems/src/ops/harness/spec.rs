//! Wire construction ops (F21): the harness default spec, a wire's own spec, a twist's lay.

use super::super::{Batch, MAX_NAME, Op, Step, reject, text};
use super::{awg, harness_at, length, optional, route, wire_list};
use crate::harness::Defaults;
use crate::wire_spec::{Conductor, WireSpec};
use serde_json::Value;

/// The most strands a conductor may have.
const MAX_STRANDS: u64 = 10_000;
/// The thickest strand or wall, mm.
const MAX_SPEC_MM: f64 = 20.0;
/// The longest lay, mm.
const MAX_LAY_MM: f64 = 10_000.0;
const FIELDS: [&str; 5] = ["conductor", "strands", "strandMm", "wallMm", "insulation"];

fn mm(value: &Value, field: &str, min_open: bool, max: f64) -> Step<f64> {
    value
        .as_f64()
        .filter(|v| v.is_finite() && *v <= max && (*v > 0.0 || (!min_open && *v == 0.0)))
        .ok_or_else(|| {
            let low = if min_open { "above 0" } else { "0 or more" };
            reject(
                "invalid",
                format!("{field} must be millimetres, {low}, at most {max}"),
            )
        })
}

/// A twist's lay length.
pub(super) fn lay(value: &Value) -> Step<f64> {
    mm(value, "layMm", true, MAX_LAY_MM)
}

fn conductor(value: &Value) -> Step<Conductor> {
    match value.as_str() {
        Some("solid") => Ok(Conductor::Solid),
        Some("stranded") => Ok(Conductor::Stranded),
        _ => Err(reject("invalid", "conductor must be solid or stranded")),
    }
}

fn strands(value: &Value) -> Step<u32> {
    value
        .as_u64()
        .filter(|n| (1..=MAX_STRANDS).contains(n))
        .and_then(|n| u32::try_from(n).ok())
        .ok_or_else(|| {
            reject(
                "invalid",
                format!("strands must be a whole number from 1 to {MAX_STRANDS}"),
            )
        })
}

/// A wire spec object; unset and null fields stay unset.
pub(super) fn wire_spec(value: &Value) -> Step<WireSpec> {
    let object = value.as_object().ok_or_else(|| {
        reject(
            "invalid",
            "spec must be {conductor?, strands?, strandMm?, wallMm?, insulation?}",
        )
    })?;
    if let Some(k) = object.keys().find(|k| !FIELDS.contains(&k.as_str())) {
        return Err(reject("invalid", format!("spec has no field {k}")));
    }
    let get = |k: &str| object.get(k).filter(|v| !v.is_null());
    Ok(WireSpec {
        conductor: get("conductor").map(conductor).transpose()?,
        strands: get("strands").map(strands).transpose()?,
        strand_mm: get("strandMm")
            .map(|v| mm(v, "strandMm", true, MAX_SPEC_MM))
            .transpose()?,
        wall_mm: get("wallMm")
            .map(|v| mm(v, "wallMm", false, MAX_SPEC_MM))
            .transpose()?,
        insulation: get("insulation")
            .map(|v| text(Some(v), "insulation", MAX_NAME))
            .transpose()?,
    })
}

/// `set-wire-spec`: the listed wires take `spec`; null or `{}` clears theirs.
pub(in crate::ops) fn set_wire_spec(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let wires = wire_list(&b.doc.harnesses[at], op)?;
    let spec = optional(op, "spec", wire_spec)?
        .flatten()
        .filter(|s| !s.is_empty());
    for w in wires {
        b.doc.harnesses[at].wires[w].spec.clone_from(&spec);
    }
    Ok(())
}

pub(super) fn defaults(value: &Value) -> Step<Defaults> {
    let object = value.as_object().ok_or_else(|| {
        reject(
            "invalid",
            "defaults must be {awg?, type?, endAllowanceMm?, bendRatio?, spec?}",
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
    if let Some(v) = object.get("spec").filter(|v| !v.is_null()) {
        found.spec = Some(wire_spec(v)?).filter(|s| !s.is_empty());
    }
    Ok(found)
}
