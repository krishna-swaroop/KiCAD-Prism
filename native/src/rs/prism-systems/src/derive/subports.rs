//! Sub-port suggestions: groups of one connector's pins
//! that already name an interface on the board, offered until accepted or dismissed.
//!
//! Two sources are read from the pins' nets:
//!
//! - `sheet`: the pins whose nets belong to one hierarchical sheet (`/Power/VBUS`
//!   and `/Power/EN` → `Power`);
//! - `net-family`: the pins whose net names share a stem (`CAN_H`, `CAN_L` → `CAN`;
//!   `USB_D+`, `USB_D-` → `USB`).
//!
//! A group needs two pins or more and fewer than the whole connector. A group
//! whose pins equal an earlier suggestion's, or an existing sub-port's on that
//! connector, is not offered again. Units of a multi-unit symbol are not read:
//! the board projection does not carry a pin's unit.

use super::Context;
use crate::connector::Connector;
use crate::document::Kind;
use crate::out::SubportSuggestion;
use crate::text::{connected, short, token};
use serde_json::json;
use std::collections::{BTreeSet, HashMap, HashSet};

/// Every suggestion of the system, in occurrence and connector order.
pub(crate) fn suggestions(cx: &Context<'_>) -> Vec<SubportSuggestion> {
    let mut found = Vec::new();
    for occ in &cx.document.occurrences {
        if occ.kind != Kind::Board || !cx.ready(&occ.id) {
            continue;
        }
        let Some(interface) = cx.interface(&occ.id) else {
            continue;
        };
        for conn in &interface.connectors {
            connector(cx, &occ.id, conn, &mut found);
        }
    }
    found
}

/// One candidate group before it is checked: where it comes from, its name and its pins.
struct Group {
    basis: &'static str,
    source: String,
    name: String,
    pins: Vec<String>,
}

fn connector(cx: &Context<'_>, occ: &str, conn: &Connector, found: &mut Vec<SubportSuggestion>) {
    let numbers = numbers(conn);
    let mut seen: Vec<BTreeSet<String>> = cx
        .document
        .subports
        .iter()
        .filter(|s| s.occ == occ && s.conn == conn.name)
        .map(|s| s.pins.iter().cloned().collect())
        .collect();
    let mut groups = sheets(conn, &numbers);
    groups.extend(families(conn, &numbers));
    for group in groups {
        if group.pins.len() < 2 || group.pins.len() >= numbers.len() {
            continue;
        }
        let key = format!("sps:{occ}/{}/{}", token(&conn.name), group.source);
        if cx.document.dismissed_subport_suggestions.contains(&key) {
            continue;
        }
        let set: BTreeSet<String> = group.pins.iter().cloned().collect();
        if seen.contains(&set) {
            continue;
        }
        let nets = group
            .pins
            .iter()
            .filter_map(|n| conn.pin(n).and_then(|p| p.net.clone()))
            .collect();
        let accept = json!({
            "op": "accept-subport-suggestion", "key": key, "occ": occ, "conn": conn.name,
            "name": group.name, "pins": group.pins,
        });
        found.push(SubportSuggestion {
            key,
            occ: occ.to_owned(),
            conn: conn.name.clone(),
            name: group.name,
            basis: group.basis,
            pins: group.pins,
            nets,
            accept,
        });
        seen.push(set);
    }
}

/// The connector's pin numbers, each once, in its order.
fn numbers(conn: &Connector) -> Vec<String> {
    let mut seen: HashSet<&str> = HashSet::with_capacity(conn.pins.len());
    let mut out: Vec<String> = Vec::with_capacity(conn.pins.len());
    for pin in &conn.pins {
        if seen.insert(pin.number.as_str()) {
            out.push(pin.number.clone());
        }
    }
    out
}

/// The connected net of each pin number, in the connector's order.
fn nets<'c>(
    conn: &'c Connector,
    numbers: &'c [String],
) -> impl Iterator<Item = (&'c str, &'c str)> {
    numbers.iter().filter_map(move |n| {
        let net = conn.pin(n)?.net.as_deref()?;
        connected(Some(net)).then_some((n.as_str(), net))
    })
}

/// Collect `(label, pin)` pairs into groups in first-seen order.
fn collect(pairs: impl Iterator<Item = (String, String)>) -> Vec<(String, Vec<String>)> {
    let mut index: HashMap<String, usize> = HashMap::new();
    let mut groups: Vec<(String, Vec<String>)> = Vec::new();
    for (label, pin) in pairs {
        match index.get(&label).copied() {
            Some(i) => groups[i].1.push(pin),
            None => {
                index.insert(label.clone(), groups.len());
                groups.push((label, vec![pin]));
            }
        }
    }
    groups
}

/// The sheet a net belongs to: its path without the name (`/Power/VBUS` → `/Power`); none at the root.
fn sheet(net: &str) -> Option<&str> {
    let path = net.strip_prefix('/')?.rsplit_once('/')?.0;
    (!path.is_empty()).then_some(path)
}

fn sheets(conn: &Connector, numbers: &[String]) -> Vec<Group> {
    let pairs =
        nets(conn, numbers).filter_map(|(pin, net)| Some((sheet(net)?.to_owned(), pin.to_owned())));
    collect(pairs)
        .into_iter()
        .map(|(path, pins)| Group {
            basis: "sheet",
            source: format!("sheet-{}", token(&path)),
            name: path.rsplit('/').next().unwrap_or(&path).to_owned(),
            pins,
        })
        .collect()
}

/// A net name's family stem: preserves bus instance indices (`SPI_1_MOSI` → `SPI_1`,
/// `I2C_0_SDA` → `I2C_0`), otherwise takes the segment before `_` or strips trailing `+`/`-`.
/// Returns `None` when the stem is empty or purely numeric (`3_3V`).
fn stem(name: &str) -> Option<&str> {
    let stem = match name.split_once('_') {
        Some((head, rest)) => {
            if let Some((idx, tail)) = rest.split_once('_')
                && !idx.is_empty()
                && idx.bytes().all(|b| b.is_ascii_digit())
                && !tail.is_empty()
            {
                &name[..head.len() + 1 + idx.len()]
            } else {
                head
            }
        }
        None => name.strip_suffix(['+', '-'])?,
    };
    (!stem.is_empty() && !stem.bytes().all(|b| b.is_ascii_digit())).then_some(stem)
}

fn families(conn: &Connector, numbers: &[String]) -> Vec<Group> {
    let named: Vec<(&str, &str)> = nets(conn, numbers)
        .map(|(pin, net)| (pin, short(net)))
        .collect();
    let net_of: HashMap<&str, &str> = named.iter().copied().collect();
    let pairs = named
        .iter()
        .filter_map(|(pin, name)| Some((stem(name)?.to_owned(), (*pin).to_owned())));
    collect(pairs)
        .into_iter()
        .filter(|(_, pins)| {
            let distinct: HashSet<&str> = pins
                .iter()
                .filter_map(|p| net_of.get(p.as_str()).copied())
                .collect();
            distinct.len() > 1
        })
        .map(|(stem, pins)| Group {
            basis: "net-family",
            source: format!("net-{}", token(&stem)),
            name: stem,
            pins,
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::{sheet, stem};

    #[test]
    fn sheets_and_stems() {
        assert_eq!(sheet("/Power/VBUS"), Some("Power"));
        assert_eq!(sheet("/A/B/X"), Some("A/B"));
        assert_eq!(sheet("/VBUS"), None);
        assert_eq!(sheet("GND"), None);
        assert_eq!(stem("CAN_H"), Some("CAN"));
        assert_eq!(stem("USB_D+"), Some("USB"));
        assert_eq!(stem("D+"), Some("D"));
        assert_eq!(stem("GND"), None);
        assert_eq!(stem("3_3V"), None);
    }
}
