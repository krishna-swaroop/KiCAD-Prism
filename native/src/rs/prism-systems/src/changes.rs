//! Change review: what moving an occurrence to its newer source would change.
//!
//! For each occurrence with a newer source ([`crate::sources::candidates`]) the
//! review lists the interface differences, and what they touch in the system:
//! the connections and exports on changed or removed connectors and the view's
//! delta from deriving the system against the candidate. Accepting is the
//! `accept-change` op; keeping the pin is doing nothing.

use crate::connector::{Connector, Datum};
use crate::derive::{change_fields, derive};
use crate::document::{Document, Source};
use crate::out::{Seat, View};
use crate::sources::{self, Interfaces, Sources, Status};
use crate::view::{Delta, delta};
use serde::Serialize;
use serde_json::Value;
use std::collections::{BTreeMap, BTreeSet, HashMap, HashSet};
use std::sync::Arc;

/// Pads or datum origins closer than this are not a move, mm.
pub const MOVE_TOLERANCE_MM: f64 = 0.01;
/// How many changes are derived at once; the other requests need cores too.
const MOST_THREADS: usize = 4;

/// A pin whose name or net changed.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct PinChange {
    pub pin: String,
    pub from: Option<String>,
    pub to: Option<String>,
}

/// A connector's part changed.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct MpnChange {
    pub from: Option<String>,
    pub to: Option<String>,
}

/// A boolean connector attribute changed (e.g. DNP status).
#[derive(Clone, Debug, Serialize, PartialEq, Eq)]
pub struct BoolChange {
    pub from: bool,
    pub to: bool,
}

/// What changed on a kept connector.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ConnectorChange {
    pub name: String,
    pub pins_added: Vec<String>,
    pub pins_removed: Vec<String>,
    pub pins_renamed: Vec<PinChange>,
    pub nets_changed: Vec<PinChange>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub pin_types_changed: Vec<PinChange>,
    /// The pins a device joins a pin to, as `J1.2, J1.3`.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub pin_joins_changed: Vec<PinChange>,
    pub mpn_changed: Option<MpnChange>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dnp_changed: Option<BoolChange>,
    pub datum_moved: bool,
}

/// Connectors added and removed, and the changes on each kept connector.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct InterfaceDiff {
    pub connectors_added: Vec<String>,
    pub connectors_removed: Vec<String>,
    pub connectors_changed: Vec<ConnectorChange>,
}

/// The op that accepts a change.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Accept {
    pub op: &'static str,
    pub id: String,
    pub to: Value,
}

/// One available change.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Change {
    pub occurrence: String,
    pub name: String,
    pub kind: &'static str,
    pub from: BTreeMap<&'static str, Value>,
    pub to: Source,
    pub status: &'static str,
    pub detail: Option<String>,
    pub interface: InterfaceDiff,
    pub connections: Vec<String>,
    pub exports: Vec<String>,
    /// The wires on the pins that changed or went, as `h1/w1`.
    pub wires: Vec<String>,
    pub delta: Delta,
    pub accept: Accept,
}

fn pins(connector: &Connector) -> BTreeMap<&str, &crate::connector::Pin> {
    let mut found = BTreeMap::new();
    for pin in &connector.pins {
        found.insert(pin.number.as_str(), pin);
    }
    found
}

fn dist(a: [f64; 3], b: [f64; 3]) -> f64 {
    let square = |i: usize| (a[i] - b[i]).powi(2);
    (square(0) + square(1) + square(2)).sqrt()
}

fn datum_moved(a: Option<&Datum>, b: Option<&Datum>) -> bool {
    match (a, b) {
        (Some(a), Some(b)) => {
            dist(a.origin, b.origin) > MOVE_TOLERANCE_MM
                || dist(a.normal, b.normal) > 1e-6
                || dist(a.key, b.key) > 1e-6
        }
        (a, b) => a.is_some() != b.is_some(),
    }
}

fn pads_moved(a: &Connector, b: &Connector) -> bool {
    let sorted = |c: &Connector| {
        let mut pads: Vec<(String, f64, f64)> =
            c.pads.iter().map(|p| (p.pin.clone(), p.x, p.y)).collect();
        pads.sort_by(|p, q| {
            p.0.cmp(&q.0)
                .then(p.1.total_cmp(&q.1))
                .then(p.2.total_cmp(&q.2))
        });
        pads
    };
    let (pa, pb) = (sorted(a), sorted(b));
    if pa.iter().map(|p| &p.0).ne(pb.iter().map(|p| &p.0)) {
        return true;
    }
    pa.iter()
        .zip(&pb)
        .any(|(p, q)| (p.1 - q.1).hypot(p.2 - q.2) > MOVE_TOLERANCE_MM)
}

/// Whether a package's connector sits elsewhere or faces another way: all it says of where it is.
fn seat_moved(a: Option<&Seat>, b: Option<&Seat>) -> bool {
    match (a, b) {
        (Some(a), Some(b)) => {
            dist(a.point_mm, b.point_mm) > MOVE_TOLERANCE_MM || dist(a.normal, b.normal) > 1e-6
        }
        (a, b) => a.is_some() != b.is_some(),
    }
}

fn connector_datum_moved(a: &Connector, b: &Connector) -> bool {
    datum_moved(a.datum.as_ref(), b.datum.as_ref())
        || pads_moved(a, b)
        || seat_moved(a.seat.as_ref(), b.seat.as_ref())
}

fn has_connector_change(entry: &ConnectorChange) -> bool {
    !(entry.pins_added.is_empty()
        && entry.pins_removed.is_empty()
        && entry.pins_renamed.is_empty()
        && entry.nets_changed.is_empty()
        && entry.pin_types_changed.is_empty()
        && entry.pin_joins_changed.is_empty())
        || entry.mpn_changed.is_some()
        || entry.dnp_changed.is_some()
        || entry.datum_moved
}

/// What each joined pin of a device is joined to, by connector and number.
type Joins = BTreeMap<(String, String), String>;

fn joins(connectors: &[Connector]) -> Joins {
    let mut on: BTreeMap<u32, Vec<(&str, &str)>> = BTreeMap::new();
    for c in connectors {
        for p in c.pins.iter().filter(|p| p.device) {
            if let Some(group) = p.group {
                on.entry(group).or_default().push((&c.name, &p.number));
            }
        }
    }
    let others = |own: &(&str, &str), all: &[(&str, &str)]| {
        let names = all.iter().filter(|p| *p != own);
        names
            .map(|(c, n)| format!("{c}.{n}"))
            .collect::<Vec<_>>()
            .join(", ")
    };
    on.values()
        .flat_map(|all| {
            all.iter()
                .map(|p| ((p.0.to_owned(), p.1.to_owned()), others(p, all)))
        })
        .collect()
}

fn connector_change(a: &Connector, b: &Connector, joined: &[Joins; 2]) -> Option<ConnectorChange> {
    let (pins_a, pins_b) = (pins(a), pins(b));
    let common: Vec<&str> = pins_a
        .keys()
        .filter(|n| pins_b.contains_key(*n))
        .copied()
        .collect();
    let changed = |get: fn(&crate::connector::Pin) -> &Option<String>| -> Vec<PinChange> {
        common
            .iter()
            .filter(|n| get(pins_a[*n]) != get(pins_b[*n]))
            .map(|n| PinChange {
                pin: (*n).to_owned(),
                from: get(pins_a[*n]).clone(),
                to: get(pins_b[*n]).clone(),
            })
            .collect()
    };
    let mpn = |c: &Connector| c.mpn.clone().filter(|m| !m.is_empty());
    let entry = ConnectorChange {
        name: a.name.clone(),
        pins_added: pins_b
            .keys()
            .filter(|n| !pins_a.contains_key(*n))
            .map(|n| (*n).to_owned())
            .collect(),
        pins_removed: pins_a
            .keys()
            .filter(|n| !pins_b.contains_key(*n))
            .map(|n| (*n).to_owned())
            .collect(),
        pins_renamed: changed(|p| &p.name),
        nets_changed: changed(|p| &p.net),
        pin_types_changed: changed(|p| &p.kind),
        pin_joins_changed: common
            .iter()
            .filter_map(|n| {
                let at = (a.name.clone(), (*n).to_owned());
                let [from, to] = joined.each_ref().map(|j| j.get(&at).cloned());
                let pin = (*n).to_owned();
                (from != to).then_some(PinChange { pin, from, to })
            })
            .collect(),
        mpn_changed: (mpn(a) != mpn(b)).then(|| MpnChange {
            from: a.mpn.clone(),
            to: b.mpn.clone(),
        }),
        dnp_changed: (a.dnp != b.dnp).then_some(BoolChange {
            from: a.dnp,
            to: b.dnp,
        }),
        datum_moved: connector_datum_moved(a, b),
    };
    has_connector_change(&entry).then_some(entry)
}

fn connectors_by_name(list: &[Connector]) -> HashMap<&str, &Connector> {
    let mut map = HashMap::with_capacity(list.len());
    for c in list {
        map.insert(c.name.as_str(), c);
    }
    map
}

/// The connector differences between two interfaces of one occurrence.
pub fn interface_diff(before: &[Connector], after: &[Connector]) -> InterfaceDiff {
    let (old_map, new_map) = (connectors_by_name(before), connectors_by_name(after));
    let old: BTreeSet<&str> = old_map.keys().copied().collect();
    let new: BTreeSet<&str> = new_map.keys().copied().collect();
    let joined = [joins(before), joins(after)];
    InterfaceDiff {
        connectors_added: new.difference(&old).map(|n| (*n).to_owned()).collect(),
        connectors_removed: old.difference(&new).map(|n| (*n).to_owned()).collect(),
        connectors_changed: old
            .intersection(&new)
            .filter_map(|n| connector_change(old_map[n], new_map[n], &joined))
            .collect(),
    }
}

/// `document` with the occurrence's source moved to `candidate`.
pub fn moved(document: &Document, occ_id: &str, candidate: &Source) -> Document {
    let mut result = document.clone();
    for occ in result.occurrences.iter_mut().filter(|o| o.id == occ_id) {
        let s = &mut occ.source;
        s.commit = candidate.commit.clone().or(s.commit.take());
        s.revision_id = candidate.revision_id.clone().or(s.revision_id.take());
        s.revision = candidate.revision.or(s.revision);
    }
    result
}

/// The wires on a removed connector, or on a changed one's pins that went or changed.
fn touched_wires(document: &Document, occ: &str, diff: &InterfaceDiff) -> Vec<String> {
    let removed: HashSet<&str> = diff.connectors_removed.iter().map(String::as_str).collect();
    let mut changed_pins: HashMap<&str, HashSet<&str>> = HashMap::new();
    for c in &diff.connectors_changed {
        let mut pins = HashSet::new();
        for p in &c.pins_removed {
            pins.insert(p.as_str());
        }
        for p in c
            .pins_renamed
            .iter()
            .chain(&c.nets_changed)
            .chain(&c.pin_types_changed)
            .chain(&c.pin_joins_changed)
        {
            pins.insert(p.pin.as_str());
        }
        if !pins.is_empty() {
            changed_pins.insert(c.name.as_str(), pins);
        }
    }
    let hit = |conn: &str, cavity: &str| {
        removed.contains(conn)
            || changed_pins
                .get(conn)
                .is_some_and(|pins| pins.contains(cavity))
    };
    let mut found = Vec::new();
    for harness in &document.harnesses {
        let ends: HashMap<&str, Option<&str>> = harness
            .ends
            .iter()
            .map(|e| {
                let conn = (e.occ.as_deref() == Some(occ))
                    .then_some(e.conn.as_deref())
                    .flatten();
                (e.id.as_str(), conn)
            })
            .collect();
        for wire in &harness.wires {
            let touched = wire.ends().into_iter().any(|end| {
                ends.get(end.at.as_str())
                    .copied()
                    .flatten()
                    .zip(end.cavity.as_deref())
                    .is_some_and(|(conn, cavity)| hit(conn, cavity))
            });
            if touched {
                found.push(format!("{}/{}", harness.id, wire.id));
            }
        }
    }
    found
}

/// Every available change of `document`, or only `occurrence`'s, in the order of their ids.
pub fn review(document: &Document, sources: &Sources, occurrence: Option<&str>) -> Vec<Change> {
    let interfaces = sources::interfaces(document, sources);
    let candidates = sources::candidates(document, sources);
    let system = Reviewed {
        document,
        sources,
        before: derive(document, &interfaces, sources, &candidates),
        mpns: sources::connector_mpns(sources),
        interfaces,
        candidates: &candidates,
    };
    let wanted: Vec<(&String, &Source)> = candidates
        .iter()
        .filter(|(id, _)| occurrence.is_none_or(|o| o == *id))
        .collect();
    // Each derives the whole system again, so a few at a time.
    let threads = std::thread::available_parallelism().map_or(1, |n| n.get().min(MOST_THREADS));
    let share = wanted.len().div_ceil(threads).max(1);
    std::thread::scope(|scope| {
        let shares = wanted.chunks(share).map(|own| {
            let system = &system;
            scope.spawn(move || -> Vec<Change> {
                own.iter()
                    .filter_map(|(id, to)| system.change(id, to))
                    .collect()
            })
        });
        let shares: Vec<_> = shares.collect();
        let done = shares.into_iter().map(|t| t.join());
        done.flat_map(|found| found.unwrap_or_else(|panic| std::panic::resume_unwind(panic)))
            .collect()
    })
}

/// A system whose changes are reviewed.
struct Reviewed<'a> {
    document: &'a Document,
    sources: &'a Sources,
    interfaces: Interfaces,
    mpns: Vec<String>,
    candidates: &'a BTreeMap<String, Source>,
    before: View,
}

impl Reviewed<'_> {
    /// What moving `occ_id` to `candidate` would change.
    fn change(&self, occ_id: &str, candidate: &Source) -> Option<Change> {
        let document = self.document;
        let occ = document.occurrence(occ_id)?;
        let candidate_doc = moved(document, occ_id, candidate);
        let mut after_interfaces = self.interfaces.clone();
        if let Some(occ) = candidate_doc.occurrence(occ_id) {
            let updated = sources::interface_for(&candidate_doc, occ, self.sources, &self.mpns);
            after_interfaces.insert(occ_id.to_owned(), Arc::new(updated));
        }
        let mut others = self.candidates.clone();
        others.remove(occ_id);
        let after = derive(&candidate_doc, &after_interfaces, self.sources, &others);
        let source = after_interfaces.get(occ_id);
        let empty = Vec::new();
        let old = self
            .interfaces
            .get(occ_id)
            .map_or(&empty, |i| &i.connectors);
        let diff = interface_diff(old, source.map_or(&empty, |i| &i.connectors));
        let touched: BTreeSet<&str> = diff
            .connectors_removed
            .iter()
            .map(String::as_str)
            .chain(diff.connectors_changed.iter().map(|c| c.name.as_str()))
            .collect();
        let on =
            |end: &crate::document::End| end.occ == occ_id && touched.contains(end.conn.as_str());
        let connections: BTreeSet<String> = document
            .connections
            .iter()
            .filter(|c| on(&c.a) || on(&c.b))
            .map(|c| c.id.clone())
            .collect();
        let exports: BTreeSet<String> = document
            .exports
            .iter()
            .filter(|e| on(&e.end))
            .map(|e| e.id.clone())
            .collect();
        let wires = touched_wires(document, occ_id, &diff);
        let status = source.map_or(Status::Failed, |s| s.status);
        let (field, from, _) = change_fields(&occ.source, candidate);
        let (pinned, to) = match field {
            "commit" => (Value::from(from), Value::from(candidate.commit.clone())),
            "revisionId" => (
                Value::from(from),
                Value::from(candidate.revision_id.clone()),
            ),
            _ => (
                Value::from(occ.source.revision),
                Value::from(candidate.revision),
            ),
        };
        Some(Change {
            occurrence: occ_id.to_owned(),
            name: occ.name.clone(),
            kind: occ.kind.as_str(),
            from: BTreeMap::from([(field, pinned)]),
            to: candidate.clone(),
            status: status.as_str(),
            detail: source.and_then(|s| s.detail.clone()),
            interface: diff,
            connections: connections.into_iter().collect(),
            exports: exports.into_iter().collect(),
            wires,
            delta: delta(&self.before, &after, status.as_str()),
            accept: Accept {
                op: "accept-change",
                id: occ_id.to_owned(),
                to,
            },
        })
    }
}
