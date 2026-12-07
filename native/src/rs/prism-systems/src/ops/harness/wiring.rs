//! Harness ops that read the boards (PHASE2-DESIGN §5): `autowire` and `colour-wires`.

use super::super::{Batch, MAX_NAME, Op, Step, reject, text};
use super::harness_at;
use crate::harness::{Colour, Wire, WireEnd};
use crate::sources::Interfaces;
use serde_json::Value;
use std::collections::BTreeMap;

/// The connector behind each named end, from pre-resolved `interfaces`; for an end
/// bound to a sub-port, only the sub-port's pins (D-H11).
fn end_connector(
    b: &Batch<'_>,
    interfaces: &Interfaces,
    at: usize,
    end: &str,
) -> Step<crate::connector::Connector> {
    let harness = &b.doc.harnesses[at];
    let e = harness
        .end(end)
        .ok_or_else(|| reject("unknown-end", format!("{} has no end {end:?}", harness.id)))?;
    let (occ, conn) = e
        .bound()
        .ok_or_else(|| reject("not-bound", format!("{end} is not bound to a connector")))?;
    let mut found = interfaces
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

fn require_interfaces(b: &Batch<'_>) -> Step<Interfaces> {
    let Some(sources) = b.sources else {
        return Err(reject(
            "needs-sources",
            "this op reads the boards; send it through the API",
        ));
    };
    Ok(crate::sources::interfaces(&b.doc, sources))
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

/// D47: one wire per pin pair whose nets (or device pin names) match, skipping do-not-connect
/// and unconnected pins and cavities already wired. Pins sharing a name pair up in order.
/// Then, unless `fallback` is `none`, the pins still free on both sides pair by pin number.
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
    let by_number = match op.get("fallback") {
        None | Some(Value::Null) => true,
        Some(Value::String(s)) if s == "number" => true,
        Some(Value::String(s)) if s == "none" => false,
        Some(_) => return Err(reject("invalid", "fallback is number or none")),
    };
    let interfaces = require_interfaces(b)?;
    let (ca, cb) = (
        end_connector(b, &interfaces, at, &from)?,
        end_connector(b, &interfaces, at, &to)?,
    );
    let harness = &b.doc.harnesses[at];
    let free = |end: &str, pins: &[crate::connector::Pin]| -> Vec<(String, String)> {
        let used = |cavity: &str| {
            harness.wires.iter().any(|w| {
                [&w.a, &w.b]
                    .iter()
                    .any(|x| x.end == end && x.cavity == cavity)
            })
        };
        pins.iter()
            .filter(|p| !used(&p.number))
            .filter_map(|p| match_key(p).map(|k| (p.number.clone(), k)))
            .collect()
    };
    let pairs = pin_pairs(free(&from, &ca.pins), free(&to, &cb.pins), by_number);
    if pairs.is_empty() {
        return Err(reject(
            "nothing-to-wire",
            format!("no free pins of {from} and {to} share a net or name"),
        ));
    }
    let mut ids: Vec<String> = Vec::new();
    let new: Vec<Wire> = pairs
        .into_iter()
        .map(|(pa, pb)| {
            let id = harness.free_id(&prefix, &ids);
            ids.push(id.clone());
            let end = |end: &str, cavity: String| WireEnd {
                end: end.to_owned(),
                cavity,
                termination: None,
            };
            Wire {
                id,
                a: end(&from, pa),
                b: end(&to, pb),
                awg: harness.defaults.awg,
                colour: None,
                wire_type: harness.defaults.wire_type.clone(),
                cable: None,
                signal: None,
                twist: None,
                via: Vec::new(),
                spec: None,
                current_a: None,
            }
        })
        .collect();
    b.doc.harnesses[at].wires.extend(new);
    Ok(())
}

/// Swap UART/serial directional suffixes (`TX`↔`RX`, `TXD`↔`RXD`, `SOUT`↔`SIN`) so autowire
/// crosses transmit to receive when no identical name matches.
fn complementary_key(key: &str) -> Option<String> {
    for (from, to) in [
        ("TXD", "RXD"),
        ("RXD", "TXD"),
        ("SOUT", "SIN"),
        ("SIN", "SOUT"),
        ("TX", "RX"),
        ("RX", "TX"),
    ] {
        if let Some(stem) = key.strip_suffix(from) {
            return Some(format!("{stem}{to}"));
        }
    }
    None
}

/// Free `(pin, key)` pins of two ends paired: same key first, then complementary TX↔RX keys,
/// then (`by_number`) the pins left on both sides with the same pin number.
fn pin_pairs(
    a: Vec<(String, String)>,
    b: Vec<(String, String)>,
    by_number: bool,
) -> Vec<(String, String)> {
    let mut pool: BTreeMap<&str, Vec<&str>> = BTreeMap::new();
    for (number, key) in &b {
        pool.entry(key.as_str()).or_default().push(number);
    }
    let mut taken: Vec<&str> = Vec::new();
    let mut partner: Vec<Option<String>> = a
        .iter()
        .map(|(_, key)| {
            let left = pool.get_mut(key.as_str()).filter(|v| !v.is_empty())?;
            let number = left.remove(0);
            taken.push(number);
            Some(number.to_owned())
        })
        .collect();
    for (slot, (_, key)) in partner.iter_mut().zip(&a) {
        if slot.is_some() {
            continue;
        }
        if let Some(comp) = complementary_key(key)
            && let Some(left) = pool.get_mut(comp.as_str()).filter(|v| !v.is_empty())
        {
            let number = left.remove(0);
            taken.push(number);
            *slot = Some(number.to_owned());
        }
    }
    if by_number {
        let left: Vec<&str> = b
            .iter()
            .map(|(n, _)| n.as_str())
            .filter(|n| !taken.contains(n))
            .collect();
        for (slot, (number, _)) in partner.iter_mut().zip(&a) {
            if slot.is_none()
                && left.contains(&number.as_str())
                && !taken.contains(&number.as_str())
            {
                taken.push(number);
                *slot = Some(number.clone());
            }
        }
    }
    a.into_iter()
        .zip(partner)
        .filter_map(|((number, _), p)| Some((number, p?)))
        .collect()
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
    let interfaces = require_interfaces(b)?;
    let connectors: BTreeMap<String, crate::connector::Connector> = harness
        .ends
        .iter()
        .filter_map(|e| {
            end_connector(b, &interfaces, at, &e.id)
                .ok()
                .map(|c| (e.id.clone(), c))
        })
        .collect();
    let pin = |e: &WireEnd| connectors.get(&e.end).and_then(|c| c.pin(&e.cavity));
    let mut families: Vec<String> = Vec::new();
    for (index, wire) in harness.wires.iter().enumerate() {
        let signal = wire
            .signal
            .as_deref()
            .filter(|s| !s.is_empty())
            .map(str::to_owned)
            .unwrap_or_else(|| crate::derive::harness::signal(pin(&wire.a), pin(&wire.b)));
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

#[cfg(test)]
mod pair_tests {
    use super::pin_pairs;

    fn pins(list: &[(&str, &str)]) -> Vec<(String, String)> {
        list.iter()
            .map(|(n, k)| (n.to_string(), k.to_string()))
            .collect()
    }

    #[test]
    fn names_pair_first_then_leftovers_by_pin_number() {
        // The OpenSwitch fan lead: carrier J2201 to fan P1.
        let a = pins(&[
            ("1", "GND"),
            ("2", "5V0"),
            ("3", "FANTACH3V3"),
            ("4", "FANPWM3V3"),
        ]);
        let b = pins(&[("1", "GND"), ("2", "5V"), ("3", "RPM"), ("4", "PWM")]);
        let all = [("1", "1"), ("2", "2"), ("3", "3"), ("4", "4")]
            .map(|(x, y)| (x.to_owned(), y.to_owned()));
        assert_eq!(pin_pairs(a.clone(), b.clone(), true), all);
        assert_eq!(
            pin_pairs(a, b, false),
            vec![("1".to_owned(), "1".to_owned())]
        );
    }

    #[test]
    fn a_pin_taken_by_name_is_not_reused_by_number() {
        // a2 meets b1 by name; a1 cannot take b1 by number, and b2 has no a-side pin 2 left.
        let a = pins(&[("1", "X"), ("2", "CLK")]);
        let b = pins(&[("1", "CLK"), ("2", "Y")]);
        assert_eq!(
            pin_pairs(a, b, true),
            vec![("2".to_owned(), "1".to_owned())]
        );
    }
}
