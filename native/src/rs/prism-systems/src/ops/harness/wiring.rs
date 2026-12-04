//! Harness ops that read the boards (PHASE2-DESIGN §5): `autowire` and `colour-wires`.

use super::super::{Batch, MAX_NAME, Op, Step, reject, text};
use super::harness_at;
use crate::harness::{Colour, Harness, Wire, WireEnd};
use serde_json::Value;
use std::collections::BTreeMap;

/// The connector behind each named end, from the sources the batch was given; for an end
/// bound to a sub-port, only the sub-port's pins (D-H11).
fn end_connector(b: &Batch<'_>, at: usize, end: &str) -> Step<crate::connector::Connector> {
    let Some(sources) = b.sources else {
        return Err(reject(
            "needs-sources",
            "this op reads the boards; send it through the API",
        ));
    };
    let harness = &b.doc.harnesses[at];
    let e = harness
        .end(end)
        .ok_or_else(|| reject("unknown-end", format!("{} has no end {end:?}", harness.id)))?;
    let (occ, conn) = e
        .bound()
        .ok_or_else(|| reject("not-bound", format!("{end} is not bound to a connector")))?;
    let mut found = crate::sources::interfaces(&b.doc, sources)
        .get(occ)
        .and_then(|i| i.connector(conn))
        .cloned()
        .ok_or_else(|| {
            reject(
                "unknown-connector",
                format!("{occ}/{conn} is not read or has no such connector"),
            )
        })?;
    if let Some(pins) = e
        .subport
        .as_deref()
        .and_then(|id| b.doc.subports.iter().find(|s| s.id == id))
        .map(|s| s.pins.clone())
    {
        found.pins.retain(|p| pins.contains(&p.number));
    }
    Ok(found)
}

/// What a pin is matched by: its net's short name on a board, its name on a device;
/// upper-case letters and digits only, so `CAN-H` meets `CAN_H`.
fn match_key(pin: &crate::connector::Pin) -> Option<String> {
    use crate::derive::harness::is_dnc;
    if is_dnc(pin) {
        return None;
    }
    let text = match pin.net.as_deref() {
        Some(net) if crate::text::connected(Some(net)) => crate::text::short(net).to_owned(),
        _ if pin.device => pin.name.clone()?,
        _ => return None,
    };
    let key: String = text
        .chars()
        .filter(char::is_ascii_alphanumeric)
        .collect::<String>()
        .to_uppercase();
    (!key.is_empty()).then_some(key)
}

/// The first `<prefix><N>` from 1 that is neither live nor retired in the harness.
fn free_inner_id(harness: &Harness, prefix: &str, taken: &[String]) -> String {
    (1..)
        .map(|n| format!("{prefix}{n}"))
        .find(|id| {
            !harness.ids().any(|x| x == id)
                && !harness.retired_ids.contains(id)
                && !taken.contains(id)
        })
        .expect("an unused id")
}

/// D47: one wire per pin pair whose nets (or device pin names) match, skipping do-not-connect
/// and unconnected pins and cavities already wired. Pins sharing a name pair up in order.
pub(super) fn autowire(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    let from = text(op.get("from"), "from", MAX_NAME)?;
    let to = text(op.get("to"), "to", MAX_NAME)?;
    if from == to {
        return Err(reject("invalid", "autowire joins two different ends"));
    }
    let prefix = match op.get("prefix") {
        None | Some(Value::Null) => "w".to_owned(),
        Some(v) => text(Some(v), "prefix", 16)?,
    };
    let (ca, cb) = (end_connector(b, at, &from)?, end_connector(b, at, &to)?);
    let harness = &b.doc.harnesses[at];
    let used = |end: &str, cavity: &str| {
        harness.wires.iter().any(|w| {
            [&w.a, &w.b]
                .iter()
                .any(|x| x.end == end && x.cavity == cavity)
        })
    };
    let mut pool: BTreeMap<String, Vec<String>> = BTreeMap::new();
    for pin in cb.pins.iter().filter(|p| !used(&to, &p.number)) {
        if let Some(key) = match_key(pin) {
            pool.entry(key).or_default().push(pin.number.clone());
        }
    }
    let mut new = Vec::new();
    let mut ids: Vec<String> = Vec::new();
    for pin in ca.pins.iter().filter(|p| !used(&from, &p.number)) {
        let Some(partner) = match_key(pin)
            .and_then(|k| pool.get_mut(&k))
            .filter(|v| !v.is_empty())
        else {
            continue;
        };
        let id = free_inner_id(harness, &prefix, &ids);
        ids.push(id.clone());
        new.push(Wire {
            id,
            a: WireEnd {
                end: from.clone(),
                cavity: pin.number.clone(),
            },
            b: WireEnd {
                end: to.clone(),
                cavity: partner.remove(0),
            },
            awg: harness.defaults.awg,
            colour: None,
            wire_type: harness.defaults.wire_type.clone(),
            twist: None,
            via: Vec::new(),
        });
    }
    if new.is_empty() {
        return Err(reject(
            "nothing-to-wire",
            format!("no free pins of {from} and {to} share a net or name"),
        ));
    }
    b.doc.harnesses[at].wires.extend(new);
    Ok(())
}

/// The function policy's colours (D42, provisional): ground black, power red, each pair
/// family its own colour with the negative leg white striped in it, CAN yellow, the rest grey.
/// The colour the `function` policy gives a wire with this signal; `families` keeps the order
/// pair families were first seen, so each family keeps its colour.
fn function_colour(signal: &str, families: &mut Vec<String>) -> Colour {
    let plain = |base: &str| Colour {
        base: base.to_owned(),
        stripe: None,
    };
    let key = signal.to_uppercase();
    if is_ground(&key) {
        return plain("black");
    }
    if is_power(&key) {
        return plain("red");
    }
    let Some((stem, side)) = crate::derive::harness::leg(signal) else {
        return plain("grey");
    };
    let family = if stem.contains("CAN") {
        "yellow".to_owned()
    } else {
        if !families.contains(&stem) {
            families.push(stem.clone());
        }
        let n = families.iter().position(|f| *f == stem).unwrap_or(0);
        PAIR_COLOURS[n % PAIR_COLOURS.len()].to_owned()
    };
    if side == 0 {
        plain(&family)
    } else {
        Colour {
            base: "white".to_owned(),
            stripe: Some(family),
        }
    }
}

const PAIR_COLOURS: [&str; 6] = ["orange", "green", "blue", "violet", "brown", "pink"];

fn is_ground(key: &str) -> bool {
    ["GND", "GROUND", "RTN", "RETURN", "VSS", "0V"]
        .iter()
        .any(|g| key.contains(g))
}

fn is_power(key: &str) -> bool {
    let volts = key.char_indices().any(|(i, c)| {
        c == 'V' && i > 0 && key[..i].chars().last().is_some_and(|d| d.is_ascii_digit())
    });
    volts
        || ["VIN", "VCC", "VDD", "VBAT", "VBUS", "PWR", "POWER"]
            .iter()
            .any(|p| key.contains(p))
}

pub(super) fn colour_wires(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = harness_at(b, op)?;
    if op.get("policy").and_then(Value::as_str) != Some("function") {
        return Err(reject("invalid", "policy must be function"));
    }
    let harness = b.doc.harnesses[at].clone();
    if b.sources.is_none() {
        return Err(reject(
            "needs-sources",
            "this op reads the boards; send it through the API",
        ));
    }
    let connectors: BTreeMap<String, crate::connector::Connector> = harness
        .ends
        .iter()
        .filter_map(|e| end_connector(b, at, &e.id).ok().map(|c| (e.id.clone(), c)))
        .collect();
    let pin = |e: &WireEnd| connectors.get(&e.end).and_then(|c| c.pin(&e.cavity));
    let mut families: Vec<String> = Vec::new();
    for (index, wire) in harness.wires.iter().enumerate() {
        let signal = crate::derive::harness::signal(pin(&wire.a), pin(&wire.b));
        let colour = function_colour(&signal, &mut families);
        b.doc.harnesses[at].wires[index].colour = Some(colour);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::function_colour;

    #[test]
    fn the_function_policy_colours_by_signal() {
        let mut families = Vec::new();
        let mut colour = |s: &str| {
            let c = function_colour(s, &mut families);
            format!(
                "{}{}",
                c.base,
                c.stripe.map(|x| format!("/{x}")).unwrap_or_default()
            )
        };
        assert_eq!(colour("GND"), "black");
        assert_eq!(colour("+3V3"), "red");
        assert_eq!(colour("CAN_H"), "yellow");
        assert_eq!(colour("CAN_L"), "white/yellow");
        assert_eq!(colour("USB_P"), "orange");
        assert_eq!(colour("USB_N"), "white/orange");
        assert_eq!(colour("LVDS_P"), "green");
        assert_eq!(colour("RESET"), "grey");
    }
}
