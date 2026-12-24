//! Mate suggestions: mates the catalog proposes,
//! derived on every view and never stored until accepted.
//!
//! A free connector is a connector of a ready occurrence that no connection
//! uses. Two free connectors on different occurrences are a candidate when
//! neither is a cable and their parts are paired in the catalog
//! (`catalog-pair`), or one names the other's MPN as a mating part
//! (`mating-part`). Candidates form a bipartite graph; each connected group is
//! numbered, and a group of exactly two connectors is unambiguous. Dismissed
//! keys are left out before grouping, so dismissing a rival can make the rest
//! unambiguous.

use super::Context;
use super::mates::pair_mapping;
use crate::connector::Connector;
use crate::document::End;
use crate::out::{MateSuggestion, NetAgreement};
use crate::text::{casefold, connected, short};
use std::collections::{BTreeMap, HashMap, HashSet};

/// The suggestion key of two connectors, sides sorted.
pub fn key(a: (&str, &str), b: (&str, &str)) -> String {
    let (x, y) = if a <= b { (a, b) } else { (b, a) };
    format!("sug:{}/{}~{}/{}", x.0, x.1, y.0, y.1)
}

/// A free connector that can take part: its occurrence and the connector.
struct Free<'a> {
    occ: &'a str,
    conn: &'a Connector,
}

fn candidate_pairs(cx: &Context<'_>, free: &[Free<'_>]) -> Vec<(usize, usize)> {
    let mut by_comp: HashMap<&str, Vec<usize>> = HashMap::new();
    let mut by_mpn: HashMap<String, Vec<usize>> = HashMap::new();
    for (i, f) in free.iter().enumerate() {
        if let Some(p) = cx.part(f.conn) {
            by_comp.entry(p.component_id.as_str()).or_default().push(i);
        }
        if let Some(mpn) = f
            .conn
            .mpn
            .as_deref()
            .map(|m| casefold(m.trim()))
            .filter(|m| !m.is_empty())
        {
            by_mpn.entry(mpn).or_default().push(i);
        }
    }
    let mut seen: HashSet<(usize, usize)> = HashSet::new();
    let mut pairs: Vec<(usize, usize)> = Vec::new();
    let mut add_pair = |i: usize, j: usize| {
        if i == j || free[i].occ == free[j].occ {
            return;
        }
        let pair = if i < j { (i, j) } else { (j, i) };
        if seen.insert(pair) {
            pairs.push(pair);
        }
    };
    for pair_key in cx.catalog.pairs.keys() {
        if let Some((ca, cb)) = pair_key.split_once('|')
            && let (Some(xs), Some(ys)) = (by_comp.get(ca), by_comp.get(cb))
        {
            for &i in xs {
                for &j in ys {
                    add_pair(i, j);
                }
            }
        }
    }
    for (i, f) in free.iter().enumerate() {
        for m in &f.conn.mating {
            if let Some(ys) = by_mpn.get(&casefold(m.trim())) {
                for &j in ys {
                    add_pair(i, j);
                }
            }
        }
    }
    pairs
}

/// Every mate suggestion of the system, in key order.
pub(crate) fn suggestions(cx: &Context<'_>) -> Vec<MateSuggestion> {
    let used: HashSet<(&str, &str)> = cx
        .document
        .connections
        .iter()
        .flat_map(|c| {
            [
                (c.a.occ.as_str(), c.a.conn.as_str()),
                (c.b.occ.as_str(), c.b.conn.as_str()),
            ]
        })
        .collect();
    let free: Vec<Free<'_>> = cx
        .document
        .occurrences
        .iter()
        .filter(|occ| cx.ready(&occ.id))
        .filter_map(|occ| cx.interface(&occ.id).map(|i| (occ.id.as_str(), i)))
        .flat_map(|(occ, interface)| {
            interface
                .connectors
                .iter()
                .map(move |conn| Free { occ, conn })
        })
        .filter(|f| !used.contains(&(f.occ, f.conn.name.as_str())) && !cable(cx, f.conn))
        .collect();
    let dismissed: HashSet<&str> = cx
        .document
        .dismissed_suggestions
        .iter()
        .map(String::as_str)
        .collect();
    let mut found: BTreeMap<String, MateSuggestion> = BTreeMap::new();
    for (i, j) in candidate_pairs(cx, &free) {
        let (x, y) = (&free[i], &free[j]);
        let Some((basis, complete)) = mates(cx, x.conn, y.conn) else {
            continue;
        };
        let key = key((x.occ, &x.conn.name), (y.occ, &y.conn.name));
        if dismissed.contains(key.as_str()) {
            continue;
        }
        let (a, b) = if (x.occ, x.conn.name.as_str()) <= (y.occ, y.conn.name.as_str()) {
            (x, y)
        } else {
            (y, x)
        };
        found.insert(
            key.clone(),
            MateSuggestion {
                key,
                a: end(a),
                b: end(b),
                basis,
                group: 0,
                ambiguous: false,
                complete,
                nets: agreement(cx, x.conn, y.conn),
            },
        );
    }
    let mut found: Vec<MateSuggestion> = found.into_values().collect();
    group(&mut found);
    found
}

fn end(f: &Free<'_>) -> End {
    End {
        occ: f.occ.to_owned(),
        conn: f.conn.name.clone(),
        subport: None,
    }
}

/// The connector's mount, its own else its part's, is `cable`.
fn cable(cx: &Context<'_>, conn: &Connector) -> bool {
    let mount = conn
        .mount
        .clone()
        .filter(|m| !m.is_empty())
        .or_else(|| cx.part(conn).and_then(|p| p.mount.clone()));
    mount.as_deref() == Some("cable")
}

/// Why the two connectors mate, and whether the pair data is complete; None when they do not.
fn mates(cx: &Context<'_>, x: &Connector, y: &Connector) -> Option<(&'static str, bool)> {
    let pair = cx.part(x).zip(cx.part(y)).and_then(|(px, py)| {
        cx.catalog
            .pairs
            .get(&format!("{}|{}", px.component_id, py.component_id))
    });
    if let Some(pair) = pair {
        let complete = pair.mated_gap_mm.is_some()
            && pair.key_relation.as_deref().is_some_and(|k| !k.is_empty());
        return Some(("catalog-pair", complete));
    }
    let names = |c: &Connector, other: &Connector| {
        let Some(mpn) = other
            .mpn
            .as_deref()
            .map(|m| casefold(m.trim()))
            .filter(|m| !m.is_empty())
        else {
            return false;
        };
        c.mating.iter().any(|m| casefold(m.trim()) == mpn)
    };
    (names(x, y) || names(y, x)).then_some(("mating-part", false))
}

/// Net agreement across the two connectors, through the mapping the mate would
/// use (the pair's pin map, else geometry), else pin n to pin n. KiCad's
/// auto-named nets (`Net-(J1-Pad1)`) carry a reference, not a design name, so
/// they are not compared.
fn agreement(cx: &Context<'_>, x: &Connector, y: &Connector) -> NetAgreement {
    let net = |c: &Connector, number: &str| {
        c.pins
            .iter()
            .find(|p| p.number == number)
            .and_then(|p| p.net.as_deref())
            .filter(|n| connected(Some(n)) && !short(n).starts_with("Net-("))
            .map(str::to_owned)
    };
    let mapped = cx
        .part(x)
        .zip(cx.part(y))
        .and_then(|(px, py)| pair_mapping(cx, (x, px), (y, py), "").ok())
        .map(|(m, _)| m);
    let pairs = mapped.unwrap_or_else(|| {
        x.pins
            .iter()
            .map(|p| (p.number.clone(), p.number.clone()))
            .collect()
    });
    let mut out = NetAgreement::default();
    for (a, b) in pairs {
        if let (Some(na), Some(nb)) = (net(x, &a), net(y, &b)) {
            out.compared += 1;
            out.agree += usize::from(short(&na) == short(&nb));
        }
    }
    out
}

/// Number each connected group of candidates from 1 in key order, and mark the
/// groups of more than two connectors ambiguous.
fn group(found: &mut [MateSuggestion]) {
    let mut union = super::nets::Union::default();
    let node = |e: &End| format!("{}/{}", e.occ, e.conn);
    for s in found.iter() {
        union.union(&node(&s.a), &node(&s.b));
    }
    let mut numbers: BTreeMap<usize, usize> = BTreeMap::new();
    let mut sizes: BTreeMap<usize, usize> = BTreeMap::new();
    for s in found.iter() {
        let r = union.find_id(&node(&s.a));
        let next = numbers.len() + 1;
        numbers.entry(r).or_insert(next);
        *sizes.entry(r).or_default() += 1;
    }
    for s in found.iter_mut() {
        let r = union.find_id(&node(&s.a));
        s.group = numbers[&r];
        // One edge in a bipartite component means two connectors: unambiguous.
        s.ambiguous = sizes[&r] > 1;
    }
}
