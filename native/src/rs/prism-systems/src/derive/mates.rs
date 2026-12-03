//! B2B connections: which pins meet (D16), and the findings on each mate (§6).

use super::findings::Findings;
use super::geometry::geometry_map;
use super::nets::Union;
use super::{Context, datum, node};
use crate::connector::{Connector, Pin};
use crate::document::{Connection, End};
use crate::out::{ConnectionOut, PairOut, PinRow, Severity};
use crate::sources::Part;
use crate::text::{connected, natural, py_str, short, token};
use std::collections::{HashMap, HashSet};

/// Pin types that drive a net; two of the same kind on one mapped pair conflict (§6).
const DRIVERS: [&str; 2] = ["output", "power_out"];

/// `a pin → b pin`, in the order the mapping gives them.
type Mapping = Vec<(String, String)>;

/// Every connection of the document, and the union of the nodes their mapped pins join.
/// Each row's `net` holds its node until [`super::nets::nets`] names the system net.
pub(crate) fn connections(
    cx: &Context<'_>,
    findings: &mut Findings<'_>,
) -> (Vec<ConnectionOut>, Union) {
    reused(cx, findings);
    let mut union = Union::default();
    let entries = cx
        .document
        .connections
        .iter()
        .map(|c| connection(cx, c, findings, &mut union))
        .collect();
    (entries, union)
}

fn reused(cx: &Context<'_>, findings: &mut Findings<'_>) {
    let mut usage: Vec<((&str, &str), Vec<&str>)> = Vec::new();
    for connection in &cx.document.connections {
        for end in [&connection.a, &connection.b] {
            let key = (end.occ.as_str(), end.conn.as_str());
            match usage.iter_mut().find(|(k, _)| *k == key) {
                Some((_, ids)) => ids.push(&connection.id),
                None => usage.push((key, vec![&connection.id])),
            }
        }
    }
    for ((occ, conn), ids) in usage.into_iter().filter(|(_, ids)| ids.len() > 1) {
        let message = format!("{} {conn} is used by {}", cx.name(occ), ids.join(", "));
        findings.add(
            "mate.conn-reused",
            Severity::Error,
            &format!("{occ}/{}", token(conn)),
            message,
            std::iter::once(occ).chain(ids),
        );
    }
}

fn connection(
    cx: &Context<'_>,
    connection: &Connection,
    findings: &mut Findings<'_>,
    union: &mut Union,
) -> ConnectionOut {
    let (cid, a, b) = (connection.id.as_str(), &connection.a, &connection.b);
    let mut entry = ConnectionOut {
        id: cid.to_owned(),
        kind: connection.kind.clone(),
        a: a.clone(),
        b: b.clone(),
        status: "unmapped",
        basis: None,
        pair: None,
        pins: Vec::new(),
    };
    if !(cx.ready(&a.occ) && cx.ready(&b.occ)) {
        entry.status = "unknown";
        return entry;
    }
    let (Some(ca), Some(cb)) = ends(cx, connection, findings) else {
        return entry;
    };
    if ca.pins.len() != cb.pins.len() {
        let message = format!(
            "{cid}: {} has {} pins, {} has {}",
            a.conn,
            ca.pins.len(),
            b.conn,
            cb.pins.len()
        );
        findings.add("mate.pin-count", Severity::Error, cid, message, [cid]);
    }
    let part_a = part_findings(cx, &a.occ, ca, cid, findings);
    let part_b = part_findings(cx, &b.occ, cb, cid, findings);
    let Some(mapping) = catalog_mapping(cx, (ca, part_a), (cb, part_b), &mut entry, findings)
    else {
        return entry;
    };
    rows((a, ca), (b, cb), &mapping, &mut entry, findings, union);
    entry
}

/// Both ends' connectors, or a `mate.end-missing` finding naming the missing ones.
fn ends<'a>(
    cx: &Context<'a>,
    connection: &Connection,
    findings: &mut Findings<'_>,
) -> (Option<&'a Connector>, Option<&'a Connector>) {
    let (a, b) = (&connection.a, &connection.b);
    let (ca, cb) = (cx.connector(&a.occ, &a.conn), cx.connector(&b.occ, &b.conn));
    let missing: Vec<String> = [(a, ca), (b, cb)]
        .iter()
        .filter(|(_, c)| c.is_none())
        .map(|(e, _)| format!("{} {}", cx.name(&e.occ), e.conn))
        .collect();
    if missing.is_empty() {
        return (ca, cb);
    }
    let cid = connection.id.as_str();
    findings.add(
        "mate.end-missing",
        Severity::Error,
        cid,
        format!("{cid}: {} no longer exists", missing.join(", ")),
        [cid, a.occ.as_str(), b.occ.as_str()],
    );
    (None, None)
}

fn part_findings<'a>(
    cx: &Context<'a>,
    occ: &str,
    conn: &Connector,
    item: &str,
    findings: &mut Findings<'_>,
) -> Option<&'a Part> {
    let part = cx.part(conn);
    let subject = format!("{occ}/{}", token(&conn.name));
    let place = format!("{} {}", cx.name(occ), conn.name);
    match part {
        None => {
            let reason = match conn.mpn.as_deref().filter(|m| !m.is_empty()) {
                None => "has no MPN".to_owned(),
                Some(mpn) => format!("{mpn} is not in the catalog"),
            };
            findings.add(
                "conn.part-unresolved",
                Severity::Warning,
                &subject,
                format!("{place} {reason}"),
                [occ, item],
            );
        }
        Some(p) if conn.owner == crate::connector::Owner::Board && datum(conn, part).is_none() => {
            let detail = p
                .datum_error
                .clone()
                .filter(|d| !d.is_empty())
                .unwrap_or_else(|| "no datum".to_owned());
            findings.add(
                "conn.datum-missing",
                Severity::Warning,
                &subject,
                format!("{place}: {} has {detail}", p.mpn),
                [occ, item],
            );
        }
        Some(_) => {}
    }
    part
}

/// The mapping the catalog gives: the pair's pin map, else geometry from the two datums.
fn catalog_mapping(
    cx: &Context<'_>,
    (ca, part_a): (&Connector, Option<&Part>),
    (cb, part_b): (&Connector, Option<&Part>),
    entry: &mut ConnectionOut,
    findings: &mut Findings<'_>,
) -> Option<Mapping> {
    let (part_a, part_b) = (part_a?, part_b?);
    let cid = entry.id.clone();
    let pair = cx
        .catalog
        .pairs
        .get(&format!("{}|{}", part_a.component_id, part_b.component_id));
    entry.pair = pair.map(|p| PairOut {
        mated_gap_mm: p.mated_gap_mm,
        mated_gap_tol_mm: p.mated_gap_tol_mm,
        key_relation: p.key_relation.clone(),
        pin_map: p.pin_map.clone(),
    });
    let complete = pair.filter(|p| {
        p.mated_gap_mm.is_some() && p.key_relation.as_deref().is_some_and(|k| !k.is_empty())
    });
    let Some(pair) = complete else {
        let why = if pair.is_none() {
            "are not paired"
        } else {
            "have no mated gap or key relation"
        };
        let message = format!("{cid}: {} and {} {why}", part_a.mpn, part_b.mpn);
        findings.add(
            "mate.pair-missing",
            Severity::Warning,
            &cid,
            message,
            [cid.as_str()],
        );
        return None;
    };
    if let Some(pins) = pair.pin_map.as_ref().filter(|m| !m.is_empty()) {
        entry.basis = Some("pin-map");
        return Some(pins.iter().map(|(a, b)| (a.clone(), py_str(b))).collect());
    }
    let turns: &[f64] = match pair.key_relation.as_deref() {
        Some("aligned") => &[1.0],
        Some("opposite") => &[-1.0],
        _ => &[1.0, -1.0],
    };
    let (da, db) = (datum(ca, Some(part_a))?, datum(cb, Some(part_b))?);
    let found: Vec<Option<Mapping>> = turns
        .iter()
        .map(|t| geometry_map((da, &ca.pads), (db, &cb.pads), *t))
        .collect();
    let open = if found.iter().any(Option::is_none) {
        Some("a right-angle connector's pins cannot be placed; add a pin map")
    } else if found.len() > 1 && sorted(found[0].as_ref()) != sorted(found[1].as_ref()) {
        Some("the key relation is 'either', so the pin order is open; add a pin map")
    } else {
        None
    };
    if let Some(why) = open {
        findings.add(
            "mate.unmapped-pins",
            Severity::Warning,
            &cid,
            format!("{cid}: {why}"),
            [cid.as_str()],
        );
        return None;
    }
    entry.basis = Some("geometry");
    found.into_iter().next().flatten()
}

fn sorted(mapping: Option<&Mapping>) -> Vec<(String, String)> {
    let mut items = mapping.cloned().unwrap_or_default();
    items.sort();
    items
}

/// Pins by number, a later pin with the same number replacing an earlier one.
fn by_number(connector: &Connector) -> HashMap<&str, &Pin> {
    connector
        .pins
        .iter()
        .map(|p| (p.number.as_str(), p))
        .collect()
}

fn rows(
    (a, ca): (&End, &Connector),
    (b, cb): (&End, &Connector),
    mapping: &Mapping,
    entry: &mut ConnectionOut,
    findings: &mut Findings<'_>,
    union: &mut Union,
) {
    let (pins_a, pins_b) = (by_number(ca), by_number(cb));
    let mut rows: Vec<(&Pin, &Pin)> = mapping
        .iter()
        .filter_map(|(x, y)| Some((*pins_a.get(x.as_str())?, *pins_b.get(y.as_str())?)))
        .collect();
    let mapped_b: HashSet<&str> = rows.iter().map(|(_, pb)| pb.number.as_str()).collect();
    let unmapped = pins_a.len() + pins_b.len() - rows.len() - mapped_b.len();
    let cid = entry.id.clone();
    entry.status = if unmapped == 0 { "mapped" } else { "partial" };
    if unmapped > 0 {
        findings.add(
            "mate.unmapped-pins",
            Severity::Warning,
            &cid,
            format!("{cid}: {unmapped} pins have no partner"),
            [cid.as_str()],
        );
    }
    rows.sort_by(|x, y| natural(&x.0.number, &y.0.number));
    for (pa, pb) in rows {
        let node_a = node(&a.occ, &a.conn, pa);
        union.union(&node_a, &node(&b.occ, &b.conn, pb));
        entry.pins.push(PinRow {
            a: pa.into(),
            b: pb.into(),
            net: node_a,
        });
        pin_findings(&cid, (a, pa), (b, pb), findings);
    }
}

fn pin_findings(
    cid: &str,
    (a, pa): (&End, &Pin),
    (b, pb): (&End, &Pin),
    findings: &mut Findings<'_>,
) {
    let subject = format!("{cid}:{}", token(&pa.number));
    let pair_text = format!("{cid} {}-{} ↔ {}-{}", a.conn, pa.number, b.conn, pb.number);
    let (type_a, type_b) = (
        pa.kind.as_deref().unwrap_or(""),
        pb.kind.as_deref().unwrap_or(""),
    );
    if type_a == type_b && DRIVERS.contains(&type_a) {
        findings.add(
            "mate.pin-type-conflict",
            Severity::Error,
            &subject,
            format!("{pair_text}: {type_a} meets {type_b}"),
            [cid],
        );
    }
    let (net_a, net_b) = (pa.net.as_deref(), pb.net.as_deref());
    let (on_a, on_b) = (connected(net_a), connected(net_b));
    if on_a && on_b && short(net_a.unwrap_or("")) != short(net_b.unwrap_or("")) {
        let message = format!(
            "{pair_text}: {} meets {}",
            net_a.unwrap_or(""),
            net_b.unwrap_or("")
        );
        findings.add(
            "mate.net-name-differs",
            Severity::Warning,
            &subject,
            message,
            [cid],
        );
    } else if on_a != on_b && !(pa.device || pb.device) {
        findings.add(
            "mate.one-side-unconnected",
            Severity::Info,
            &subject,
            format!("{pair_text}: one side has no net"),
            [cid],
        );
    }
}
