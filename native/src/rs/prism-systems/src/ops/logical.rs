//! Ops for decoupled logical connections (`set-connection-requirements`).

use serde_json::{Map, Value};

use crate::document::{AuthoredMapping, LogicalRequirements};

use super::{Batch, MAX_NAME, MAX_NOTE, Op, Step, position, reject, text};

/// An authored pin mapping for a mate or logical link (D35): `"by-number"`,
/// a pin map `{a pin: b pin}`, or null to let the engine decide again.
pub(super) fn set_mapping(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.connections, op.get("id"), "connection")?;
    b.doc.connections[at].mapping = authored(op.get("mapping"))?;
    Ok(())
}

pub(super) fn authored(value: Option<&Value>) -> Step<Option<AuthoredMapping>> {
    let pairs = match value {
        None | Some(Value::Null) => return Ok(None),
        Some(Value::String(kind)) if kind == "by-number" => {
            return Ok(Some(AuthoredMapping::ByNumber));
        }
        Some(Value::Object(pairs)) if !pairs.is_empty() => pairs,
        Some(_) => {
            return Err(reject(
                "invalid",
                "mapping must be 'by-number', a pin map {a pin: b pin} or null",
            ));
        }
    };
    let mut pin_map = Map::new();
    for (a, z) in pairs {
        let z = z.as_str().map(str::trim).unwrap_or("");
        if a.trim().is_empty() || z.is_empty() {
            return Err(reject(
                "invalid",
                "a pin map joins pin numbers to pin numbers",
            ));
        }
        pin_map.insert(a.trim().to_owned(), Value::from(z));
    }
    let mut targets: Vec<&str> = pin_map.values().filter_map(Value::as_str).collect();
    targets.sort_unstable();
    targets.dedup();
    if targets.len() != pin_map.len() {
        return Err(reject("invalid", "a b pin is mapped twice"));
    }
    Ok(Some(AuthoredMapping::PinMap { pin_map }))
}

/// Update or clear electrical/routing requirements on a logical connection.
pub(super) fn set_connection_requirements(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.connections, op.get("id"), "connection")?;
    if b.doc.connections[at].kind != "logical" {
        return Err(reject(
            "invalid",
            "only a logical connection carries requirements",
        ));
    }
    b.doc.connections[at].requirements = parse_requirements(op.get("requirements"))?;
    Ok(())
}

fn opt_str(obj: &Map<String, Value>, key: &str, max: usize) -> Step<Option<String>> {
    match obj.get(key) {
        None | Some(Value::Null) => Ok(None),
        Some(Value::String(s)) if s.trim().is_empty() => Ok(None),
        Some(v) => Ok(Some(text(Some(v), key, max)?)),
    }
}

fn opt_pos(obj: &Map<String, Value>, key: &str) -> Step<Option<f64>> {
    match obj.get(key) {
        None | Some(Value::Null) => Ok(None),
        Some(v) => v
            .as_f64()
            .filter(|n| n.is_finite() && *n > 0.0)
            .map(Some)
            .ok_or_else(|| reject("invalid", format!("{key} must be a positive number"))),
    }
}

fn opt_bool(obj: &Map<String, Value>, key: &str) -> Step<Option<bool>> {
    match obj.get(key) {
        None | Some(Value::Null) => Ok(None),
        Some(Value::Bool(v)) => Ok(Some(*v)),
        Some(_) => Err(reject("invalid", format!("{key} must be a boolean"))),
    }
}

pub(super) fn parse_requirements(value: Option<&Value>) -> Step<Option<LogicalRequirements>> {
    let Some(value) = value.filter(|v| !v.is_null()) else {
        return Ok(None);
    };
    let Some(obj) = value.as_object() else {
        return Err(reject(
            "invalid",
            "requirements must be an object or null",
        ));
    };
    let req = LogicalRequirements {
        signal_class: opt_str(obj, "signalClass", MAX_NAME)?,
        max_current_a: opt_pos(obj, "maxCurrentA")?,
        max_drop_mv: opt_pos(obj, "maxDropMv")?,
        shielded: opt_bool(obj, "shielded")?,
        twisted_pair: opt_bool(obj, "twistedPair")?,
        emc_class: opt_str(obj, "emcClass", MAX_NAME)?,
        note: opt_str(obj, "note", MAX_NOTE)?,
    };
    Ok((req != LogicalRequirements::default()).then_some(req))
}
