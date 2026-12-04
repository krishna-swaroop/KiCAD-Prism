//! Mate suggestions (D28, PHASE1-DESIGN §5.5): B2B mates the catalog proposes,
//! derived on every view and never stored until accepted.
//!
//! A free connector is a connector of a ready occurrence that no connection
//! uses. Two free connectors on different occurrences are a candidate when
//! neither is a cable (D30, D32) and their parts are paired in the catalog
//! (`catalog-pair`), or one names the other's MPN as a mating part
//! (`mating-part`). Candidates form a bipartite graph; each connected group is
//! numbered, and a group of exactly two connectors is unambiguous. Dismissed
//! keys are left out before grouping, so dismissing a rival can make the rest
//! unambiguous.

use super::Context;
use crate::connector::Connector;
use crate::document::End;
use crate::out::{MateSuggestion, NetAgreement};
use crate::text::{casefold, connected, py_str, short};
use std::collections::{BTreeMap, BTreeSet};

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

/// Every mate suggestion of the system, in key order.
pub(crate) fn suggestions(cx: &Context<'_>) -> Vec<MateSuggestion> {
    let used: BTreeSet<(&str, &str)> = cx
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
    let dismissed: BTreeSet<&str> = cx
        .document
        .dismissed_suggestions
        .iter()
        .map(String::as_str)
        .collect();
    let mut found: BTreeMap<String, MateSuggestion> = BTreeMap::new();
    for (i, x) in free.iter().enumerate() {
        for y in &free[i + 1..] {
            if x.occ == y.occ {
                continue;
            }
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

/// Net agreement across the two connectors: through the catalog pair's pin map
/// (`x`'s pin → `y`'s pin), else pin n to pin n.
fn agreement(cx: &Context<'_>, x: &Connector, y: &Connector) -> NetAgreement {
    let net = |c: &Connector, number: &str| {
        c.pins
            .iter()
            .find(|p| p.number == number)
            .and_then(|p| p.net.as_deref())
            .filter(|n| connected(Some(n)))
            .map(str::to_owned)
    };
    let map = cx
        .part(x)
        .zip(cx.part(y))
        .and_then(|(px, py)| {
            cx.catalog
                .pairs
                .get(&format!("{}|{}", px.component_id, py.component_id))
        })
        .and_then(|pair| pair.pin_map.as_ref())
        .filter(|m| !m.is_empty());
    let pairs: Vec<(String, String)> = match map {
        Some(map) => map.iter().map(|(a, b)| (a.clone(), py_str(b))).collect(),
        None => x
            .pins
            .iter()
            .map(|p| (p.number.clone(), p.number.clone()))
            .collect(),
    };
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
    let node = |e: &End| format!("{}/{}", e.occ, e.conn);
    let mut parent: BTreeMap<String, String> = BTreeMap::new();
    fn root(parent: &mut BTreeMap<String, String>, n: &str) -> String {
        let up = parent.get(n).cloned().unwrap_or_else(|| n.to_owned());
        if up == n {
            return up;
        }
        let top = root(parent, &up);
        parent.insert(n.to_owned(), top.clone());
        top
    }
    for s in found.iter() {
        let (ra, rb) = (
            root(&mut parent, &node(&s.a)),
            root(&mut parent, &node(&s.b)),
        );
        if ra != rb {
            parent.insert(ra, rb);
        }
    }
    let mut numbers: BTreeMap<String, usize> = BTreeMap::new();
    let mut sizes: BTreeMap<String, usize> = BTreeMap::new();
    for s in found.iter() {
        let r = root(&mut parent, &node(&s.a));
        let next = numbers.len() + 1;
        numbers.entry(r.clone()).or_insert(next);
        *sizes.entry(r).or_default() += 1;
    }
    for s in found.iter_mut() {
        let r = root(&mut parent, &node(&s.a));
        s.group = numbers[&r];
        // One edge in a bipartite component means two connectors: unambiguous.
        s.ambiguous = sizes[&r] > 1;
    }
}
