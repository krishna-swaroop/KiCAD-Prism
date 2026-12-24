//! The authored pin mapping of a mate or link (`set-mapping`).

use serde_json::{Map, Value};

use crate::document::AuthoredMapping;

use super::{Batch, Op, Step, position, reject};

/// An authored pin mapping for a mate or link: `"by-number"`,
/// a pin map `{a pin: b pin}`, or null to clear it. The shape the document stores
/// (`{"kind": "by-number"}`, `{"kind": "pin-map", "pinMap": {…}}`) is taken too, so what
/// was read can be sent back.
pub(super) fn set_mapping(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.connections, op.get("id"), "connection")?;
    b.doc.connections[at].mapping = authored(op.get("mapping"))?;
    Ok(())
}

pub(super) fn authored(value: Option<&Value>) -> Step<Option<AuthoredMapping>> {
    // Joining nothing is said in the stored shape only: a bare `{}` is a slip.
    if value.is_some_and(|v| {
        v.get("kind").and_then(Value::as_str) == Some("pin-map")
            && v.get("pinMap")
                .and_then(Value::as_object)
                .is_some_and(Map::is_empty)
    }) {
        return Ok(Some(AuthoredMapping::PinMap {
            pin_map: Map::new(),
        }));
    }
    let value = match value {
        Some(Value::Object(stored)) => match (stored.get("kind"), stored.get("pinMap")) {
            (Some(kind), None) if stored.len() == 1 && kind == "by-number" => Some(kind),
            (Some(kind), Some(pins)) if kind == "pin-map" && pins.is_object() => Some(pins),
            _ => value,
        },
        _ => value,
    };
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
