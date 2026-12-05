//! Designators (F16): short labels per kind, derived from the stable ids, which never change.
//!
//! `C` ports, `W` wires, `CB` cables, `TW` twisted groups, `BP` breakouts, `P` patches, `SP`
//! splices, `B` bundles; each kind counts from 1. `static` numbering (the default) follows the
//! order things were added. `position` numbers ports and splices by their place on the
//! harness schematic, top to bottom then left to right, those without a stored place after
//! the placed ones in added order; wires follow their `a` point's number, then cavity;
//! cables follow their first core's wire. Bundles, breakouts and patches have no schematic
//! place, so they keep added order either way.

use crate::harness::{Harness, NodeKind, Numbering, Wire};
use serde_json::{Map, Value};
use std::cmp::Ordering;
use std::collections::BTreeMap;

/// The stored schematic place of `item`, when it has one.
fn place(layout: &Map<String, Value>, harness: &str, item: &str) -> Option<(f64, f64)> {
    let sch = layout.get(&format!("{harness}/{item}"))?.get("sch")?;
    Some((sch.get("x")?.as_f64()?, sch.get("y")?.as_f64()?))
}

/// A schematic place, the added index and the id.
type Keyed<'a> = (Option<(f64, f64)>, usize, &'a str);

/// `ids` in position order: placed by (y, x), then the unplaced, each keeping added order.
fn by_place<'a>(layout: &Map<String, Value>, harness: &str, ids: Vec<&'a str>) -> Vec<&'a str> {
    let mut keyed: Vec<Keyed<'_>> = ids
        .into_iter()
        .enumerate()
        .map(|(i, id)| (place(layout, harness, id), i, id))
        .collect();
    keyed.sort_by(|a, b| match (a.0, b.0) {
        (Some(p), Some(q)) => {
            p.1.total_cmp(&q.1)
                .then(p.0.total_cmp(&q.0))
                .then(a.1.cmp(&b.1))
        }
        (Some(_), None) => Ordering::Less,
        (None, Some(_)) => Ordering::Greater,
        (None, None) => a.1.cmp(&b.1),
    });
    keyed.into_iter().map(|k| k.2).collect()
}

/// Cavity names compared as numbers where they read as numbers (`2` before `10`).
fn cavity_order(a: &str, b: &str) -> Ordering {
    match (a.parse::<u64>(), b.parse::<u64>()) {
        (Ok(x), Ok(y)) => x.cmp(&y),
        _ => a.cmp(b),
    }
}

fn number(
    out: &mut BTreeMap<String, String>,
    prefix: &str,
    ids: impl IntoIterator<Item = impl Into<String>>,
) {
    for (i, id) in ids.into_iter().enumerate() {
        out.insert(id.into(), format!("{prefix}{}", i + 1));
    }
}

/// Wires in position order: by their `a` point's rank, then cavity, then added order.
fn wires_by_point<'a>(h: &'a Harness, rank: &BTreeMap<&str, usize>) -> Vec<&'a Wire> {
    let mut wires: Vec<(usize, &Wire)> = h.wires.iter().enumerate().collect();
    let at = |w: &Wire| rank.get(w.a.end.as_str()).copied().unwrap_or(usize::MAX);
    wires.sort_by(|(i, x), (j, y)| {
        at(x)
            .cmp(&at(y))
            .then_with(|| cavity_order(&x.a.cavity, &y.a.cavity))
            .then(i.cmp(j))
    });
    wires.into_iter().map(|(_, w)| w).collect()
}

/// Every designator in the harness, by id.
pub(crate) fn designators(h: &Harness, layout: &Map<String, Value>) -> BTreeMap<String, String> {
    let position = h.numbering == Some(Numbering::Position);
    let ends: Vec<&str> = h.ends.iter().map(|e| e.id.as_str()).collect();
    let splices: Vec<&str> = h
        .nodes
        .iter()
        .filter(|n| n.kind == NodeKind::Splice)
        .map(|n| n.id.as_str())
        .collect();
    let (ends, splices) = if position {
        (
            by_place(layout, &h.id, ends),
            by_place(layout, &h.id, splices),
        )
    } else {
        (ends, splices)
    };
    let rank: BTreeMap<&str, usize> = ends
        .iter()
        .chain(&splices)
        .enumerate()
        .map(|(i, id)| (*id, i))
        .collect();
    let wires: Vec<&Wire> = if position {
        wires_by_point(h, &rank)
    } else {
        h.wires.iter().collect()
    };
    let wire_rank: BTreeMap<&str, usize> = wires
        .iter()
        .enumerate()
        .map(|(i, w)| (w.id.as_str(), i))
        .collect();
    let first_core = |cable: &str| {
        h.wires
            .iter()
            .filter(|w| w.cable.as_ref().is_some_and(|c| c.cable == cable))
            .filter_map(|w| wire_rank.get(w.id.as_str()).copied())
            .min()
            .unwrap_or(usize::MAX)
    };
    let mut cables: Vec<(usize, usize, &crate::harness::Cable)> = h
        .cables
        .iter()
        .enumerate()
        .map(|(i, c)| (if position { first_core(&c.id) } else { i }, i, c))
        .collect();
    cables.sort_by_key(|(rank, i, _)| (*rank, *i));
    let mut out = BTreeMap::new();
    number(&mut out, "C", ends);
    number(&mut out, "SP", splices);
    number(&mut out, "W", wires.iter().map(|w| w.id.as_str()));
    number(
        &mut out,
        "CB",
        cables
            .iter()
            .filter(|c| c.2.jacket)
            .map(|c| c.2.id.as_str()),
    );
    number(
        &mut out,
        "TW",
        cables
            .iter()
            .filter(|c| !c.2.jacket)
            .map(|c| c.2.id.as_str()),
    );
    for (kind, prefix) in [(NodeKind::Breakout, "BP"), (NodeKind::Patch, "P")] {
        number(
            &mut out,
            prefix,
            h.nodes
                .iter()
                .filter(|n| n.kind == kind)
                .map(|n| n.id.as_str()),
        );
    }
    number(&mut out, "B", h.bundles.iter().map(|b| b.id.as_str()));
    out
}

#[cfg(test)]
mod tests {
    use super::cavity_order;
    use std::cmp::Ordering;

    #[test]
    fn cavities_compare_as_numbers_when_they_are() {
        assert_eq!(cavity_order("2", "10"), Ordering::Less);
        assert_eq!(cavity_order("A2", "A10"), Ordering::Greater);
    }
}
