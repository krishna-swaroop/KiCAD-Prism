//! Change review: what moving an occurrence to its newer source would change (PHASE1-DESIGN §7, D19).
//!
//! For each occurrence with a newer source ([`crate::sources::candidates`]) the
//! review lists the interface differences, and what they touch in the system:
//! the connections and exports on changed or removed connectors and the view's
//! delta from deriving the system against the candidate. Accepting is the
//! `accept-change` op; keeping the pin is doing nothing.

use crate::connector::{Connector, Datum};
use crate::derive::{change_fields, derive};
use crate::document::{Document, Source};
use crate::sources::{self, Sources, Status};
use crate::view::{Delta, delta};
use serde::Serialize;
use serde_json::Value;
use std::collections::{BTreeMap, BTreeSet};

/// Pads or datum origins closer than this are not a move, mm.
pub const MOVE_TOLERANCE_MM: f64 = 0.01;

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
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub harnesses: Vec<String>,
    pub exports: Vec<String>,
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

fn datum_moved(a: Option<&Datum>, b: Option<&Datum>) -> bool {
    match (a, b) {
        (Some(a), Some(b)) => {
            crate::pose::dist(a.origin, b.origin) > MOVE_TOLERANCE_MM
                || crate::pose::dist(a.normal, b.normal) > 1e-6
                || crate::pose::dist(a.key, b.key) > 1e-6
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

fn placement_moved(
    a: Option<crate::connector::Placement>,
    b: Option<crate::connector::Placement>,
) -> bool {
    match (a, b) {
        (Some(a), Some(b)) => {
            (a.position[0] - b.position[0]).hypot(a.position[1] - b.position[1]) > MOVE_TOLERANCE_MM
                || (a.rotation_deg - b.rotation_deg).abs() > 1e-4
                || a.bottom != b.bottom
        }
        (a, b) => a.is_some() != b.is_some(),
    }
}

fn connector_datum_moved(a: &Connector, b: &Connector) -> bool {
    datum_moved(a.datum.as_ref(), b.datum.as_ref())
        || datum_moved(a.body_datum.as_ref(), b.body_datum.as_ref())
        || pads_moved(a, b)
        || placement_moved(a.placement, b.placement)
}

fn has_connector_change(entry: &ConnectorChange) -> bool {
    !(entry.pins_added.is_empty()
        && entry.pins_removed.is_empty()
        && entry.pins_renamed.is_empty()
        && entry.nets_changed.is_empty()
        && entry.pin_types_changed.is_empty())
        || entry.mpn_changed.is_some()
        || entry.dnp_changed.is_some()
        || entry.datum_moved
}

fn connector_change(a: &Connector, b: &Connector) -> Option<ConnectorChange> {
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

/// The connector differences between two interfaces of one occurrence.
pub fn interface_diff(before: &[Connector], after: &[Connector]) -> InterfaceDiff {
    let names = |list: &[Connector]| {
        list.iter()
            .map(|c| c.name.clone())
            .collect::<BTreeSet<String>>()
    };
    let (old, new) = (names(before), names(after));
    let last = |list: &[Connector], name: &str| list.iter().rev().find(|c| c.name == name).cloned();
    InterfaceDiff {
        connectors_added: new.difference(&old).cloned().collect(),
        connectors_removed: old.difference(&new).cloned().collect(),
        connectors_changed: old
            .intersection(&new)
            .filter_map(|n| connector_change(&last(before, n)?, &last(after, n)?))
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
        s.release = candidate.release.or(s.release);
    }
    result
}

/// Every available change of `document`, or only `occurrence`'s.
pub fn review(document: &Document, sources: &Sources, occurrence: Option<&str>) -> Vec<Change> {
    let interfaces = sources::interfaces(document, sources);
    let candidates = sources::candidates(document, sources);
    let before = derive(document, &interfaces, &sources.catalog, &candidates);
    let mut items = Vec::new();
    for (occ_id, candidate) in &candidates {
        if occurrence.is_some_and(|o| o != occ_id) {
            continue;
        }
        let Some(occ) = document.occurrence(occ_id) else {
            continue;
        };
        let candidate_doc = moved(document, occ_id, candidate);
        let after_interfaces = sources::interfaces(&candidate_doc, sources);
        let after = derive(
            &candidate_doc,
            &after_interfaces,
            &sources.catalog,
            &sources::candidates(&candidate_doc, sources),
        );
        let source = after_interfaces.get(occ_id.as_str());
        let empty = Vec::new();
        let old = interfaces
            .get(occ_id.as_str())
            .map_or(&empty, |i| &i.connectors);
        let diff = interface_diff(old, source.map_or(&empty, |i| &i.connectors));
        let touched: BTreeSet<&str> = diff
            .connectors_removed
            .iter()
            .map(String::as_str)
            .chain(diff.connectors_changed.iter().map(|c| c.name.as_str()))
            .collect();
        let on =
            |end: &crate::document::End| end.occ == *occ_id && touched.contains(end.conn.as_str());
        let connections: BTreeSet<String> = document
            .connections
            .iter()
            .filter(|c| on(&c.a) || on(&c.b))
            .map(|c| c.id.clone())
            .collect();
        let harnesses: BTreeSet<String> = document
            .harnesses
            .iter()
            .filter(|h| {
                h.ends.iter().any(|e| {
                    e.bound()
                        .is_some_and(|(o, c)| o == occ_id.as_str() && touched.contains(c))
                })
            })
            .map(|h| h.id.clone())
            .collect();
        let exports: BTreeSet<String> = document
            .exports
            .iter()
            .filter(|e| on(&e.end))
            .map(|e| e.id.clone())
            .collect();
        let status = source.map_or(Status::Failed, |s| s.status);
        let (field, from, _) = change_fields(&occ.source, candidate);
        let (pinned, to) = match field {
            "commit" => (Value::from(from), Value::from(candidate.commit.clone())),
            "revisionId" => (
                Value::from(from),
                Value::from(candidate.revision_id.clone()),
            ),
            _ => (
                Value::from(occ.source.release),
                Value::from(candidate.release),
            ),
        };
        items.push(Change {
            occurrence: occ_id.clone(),
            name: occ.name.clone(),
            kind: occ.kind.as_str(),
            from: BTreeMap::from([(field, pinned)]),
            to: candidate.clone(),
            status: status.as_str(),
            detail: source.and_then(|s| s.detail.clone()),
            interface: diff,
            connections: connections.into_iter().collect(),
            harnesses: harnesses.into_iter().collect(),
            exports: exports.into_iter().collect(),
            delta: delta(&before, &after, status.as_str()),
            accept: Accept {
                op: "accept-change",
                id: occ_id.clone(),
                to,
            },
        });
    }
    items
}
