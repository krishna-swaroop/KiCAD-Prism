//! Mates and links: which pins meet, and the findings on each mate.

use super::findings::Findings;
use super::geometry::geometry_map;
use super::harness::point_at;
use super::nets::Union;
use super::{Context, datum, is_reserved, listed, node, stack};
use crate::connector::{Connector, Pin, takes_cavity};
use crate::document::{AuthoredMapping, Connection, End, Face, Faces};
use crate::harness::{HarnessEnd, designator};
use crate::names::{Called, negative, same_name};
use crate::out::{ConnectionOut, PairOut, PinRow, ProposedPair, Severity, Unpaired};
use crate::sources::Part;
use crate::text::{connected, natural, py_str, short, token};
use std::borrow::Cow;
use std::collections::{HashMap, HashSet};

/// Pin types that drive a net; two of the same kind on one mapped pair conflict.
const DRIVERS: [&str; 2] = ["output", "power_out"];

/// `a pin → b pin`, in the order the mapping gives them.
pub(super) type Mapping = Vec<(String, String)>;

/// Every connection of the document, and the union of the nodes their mapped pins join.
/// Each row's `net` holds its node until [`super::nets::nets`] names the system net.
pub(crate) fn connections(
    cx: &Context<'_>,
    findings: &mut Findings<'_>,
) -> (Vec<ConnectionOut>, Union) {
    let mut union = Union::default();
    let mut entries: Vec<ConnectionOut> = cx
        .document
        .connections
        .iter()
        .map(|c| connection(cx, c, findings, &mut union))
        .collect();
    let faces = stack::faces(cx, &entries);
    reused(cx, &faces, findings);
    for entry in &mut entries {
        entry.faces = faces.get(&entry.id).copied();
    }
    (entries, union)
}

/// A connector more mates take than it has room for: one, or one on each side when it is
/// stack-through. A link needs a side too.
fn reused(cx: &Context<'_>, faces: &HashMap<String, Faces>, findings: &mut Findings<'_>) {
    let mut usage: HashMap<(&str, &str), Vec<&str>> = HashMap::new();
    let mut sides: HashMap<(&str, &str), Vec<Option<Face>>> = HashMap::new();
    let mut order: Vec<(&str, &str)> = Vec::new();
    for connection in cx.document.connections.iter().filter(|c| c.kind == "mate") {
        let own = faces.get(&connection.id);
        for (end, face) in [
            (&connection.a, own.and_then(|f| f.a)),
            (&connection.b, own.and_then(|f| f.b)),
        ] {
            let key = (end.occ.as_str(), end.conn.as_str());
            let entry = usage.entry(key).or_insert_with(|| {
                order.push(key);
                Vec::new()
            });
            entry.push(&connection.id);
            sides.entry(key).or_default().push(face);
        }
    }
    for link in &cx.document.connections {
        if link.kind != "link" || link.test_only {
            continue;
        }
        for end in [&link.a, &link.b] {
            let at = (end.occ.as_str(), end.conn.as_str());
            let Some(mates) = usage.get(&at) else {
                continue;
            };
            // Of a board that cannot be read, nobody knows here how many it takes.
            if mates.len() == 1 && (cx.stacks(end) || !cx.ready(at.0)) {
                continue;
            }
            let name = format!("{} {}", cx.name(at.0), at.1);
            findings.add(
                "link.conn-mated",
                Severity::Warning,
                &format!("{}:{}/{}", link.id, at.0, token(at.1)),
                format!(
                    "{name} is mated by {} and linked by {}",
                    designator(mates[0]),
                    designator(&link.id)
                ),
                [at.0, mates[0], &link.id],
            );
        }
    }
    for (occ, conn) in order {
        let ids = &usage[&(occ, conn)];
        let sides = &sides[&(occ, conn)];
        let stacked = matches!(sides[..], [Some(x), Some(y)] if x != y);
        let same = matches!(sides[..], [Some(x), Some(y)] if x == y);
        let unread = !cx.ready(occ) && ids.len() == 2 && !same;
        if ids.len() > 1 && !stacked && !unread {
            let used: Vec<String> = ids.iter().map(|id| designator(id)).collect();
            // Two boards on one side of it; the other side is free.
            let side = match sides[..] {
                [Some(x), Some(y)] if x == y => format!(" {}", x.as_str()),
                _ => String::new(),
            };
            let message = format!(
                "{} {conn}{side} is used by {}",
                cx.name(occ),
                used.join(", ")
            );
            findings.add(
                "mate.conn-reused",
                Severity::Error,
                &format!("{occ}/{}", token(conn)),
                message,
                std::iter::once(occ).chain(ids.iter().copied()),
            );
        }
    }
}

pub(super) fn connection(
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
        mapping: connection.mapping.clone(),
        pair: None,
        pins: Vec::new(),
        unpaired: Vec::new(),
        proposed: Vec::new(),
        harnesses: cx
            .document
            .harnesses_of(cid)
            .map(|h| h.id.clone())
            .collect(),
        through: connection.through.clone(),
        stretches: Vec::new(),
        wired: 0,
        faces: None,
        gap_mm: connection.gap_mm,
        test_only: connection.test_only,
    };
    if !(cx.ready(&a.occ) && cx.ready(&b.occ)) {
        entry.status = "unknown";
        return entry;
    }
    let (Some(raw_a), Some(raw_b)) = ends(cx, connection, findings) else {
        return entry;
    };
    if connection.kind == "link" {
        let ca = slice_connector(cx, a, raw_a);
        let cb = slice_connector(cx, b, raw_b);
        match connection.mapping.as_ref() {
            Some(authored) => {
                entry.basis = Some("system");
                let mapping = authored_rows(authored, &ca, &cb, &connection.kind);
                missing_pins(cid, (a, raw_a, &ca), (b, raw_b, &cb), &mapping, findings);
                rows((a, &ca), (b, &cb), &mapping, &mut entry, findings, union);
            }
            None => {
                offer(&ca, &cb, (&HashSet::new(), &HashSet::new()), &mut entry);
                if !entry.harnesses.is_empty() {
                    // Its wires say what it joins.
                    return entry;
                }
                findings.add(
                    "mate.unmapped-pins",
                    Severity::Warning,
                    cid,
                    format!("{cid}: no pins are joined"),
                    [cid],
                );
            }
        }
        return entry;
    }
    let (ca, cb) = (raw_a, raw_b);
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
    let authored = connection.mapping.as_ref();
    // Their pins go straight through, so nobody has to say how two of them meet.
    let through = cx.stacks(a) && cx.stacks(b);
    let check = authored.is_none() && !through;
    let part_a = datum_findings(cx, &a.occ, ca, cid, check, findings);
    let part_b = datum_findings(cx, &b.occ, cb, cid, check, findings);
    let mut catalog = catalog_mapping(cx, (ca, part_a), (cb, part_b), &mut entry);
    // Where the contacts are would say they meet face to face, mirrored; only a pin map knows better.
    if through && !matches!(catalog, Ok((_, "pin-map"))) {
        catalog = if authored.is_some() {
            Err(None)
        } else {
            let rows = authored_rows(&AuthoredMapping::ByNumber, ca, cb, &connection.kind);
            Ok((rows, "by-number"))
        };
    }
    let Some(mapping) = decide(authored, catalog, (ca, cb), &mut entry, findings) else {
        offer(ca, cb, (&HashSet::new(), &HashSet::new()), &mut entry);
        return entry;
    };
    if authored.is_some() {
        missing_pins(cid, (a, ca, ca), (b, cb, cb), &mapping, findings);
    }
    rows((a, ca), (b, cb), &mapping, &mut entry, findings, union);
    entry
}

/// What a link is meant to join: its two sides, cut to their sub-ports, and its mapping.
pub(crate) struct Intent<'a> {
    pub a: Cow<'a, Connector>,
    pub b: Cow<'a, Connector>,
    pub mapping: Mapping,
    /// A pin of `a` → its row in the mapping.
    rows: HashMap<String, usize>,
}

impl<'a> Intent<'a> {
    pub(super) fn of(cx: &Context<'a>, link: &Connection) -> Option<Self> {
        let side = |end: &End| {
            let connector = cx.connector(&end.occ, &end.conn)?;
            Some(slice_connector(cx, end, connector))
        };
        let (a, b) = (side(&link.a)?, side(&link.b)?);
        let authored = link.mapping.as_ref();
        let mapping = authored.map(|m| authored_rows(m, &a, &b, &link.kind));
        let mapping = mapping.unwrap_or_default();
        let mut rows = HashMap::with_capacity(mapping.len());
        for (row, (pin, _)) in mapping.iter().enumerate() {
            rows.entry(pin.clone()).or_insert(row);
        }
        Some(Self {
            a,
            b,
            mapping,
            rows,
        })
    }

    /// The pin of `b` that a pin of `a` goes to.
    pub(super) fn far(&self, pin: &str) -> Option<&str> {
        self.rows.get(pin).map(|row| self.mapping[*row].1.as_str())
    }
}

/// A link nobody gave a mapping joins what the wires of its harness do: they were laid without
/// one, so they are all there is to say which pin goes to which. `wiring` holds what the wires
/// join. A link that goes through a patch connector needs a mapping to have pins there.
pub(super) fn from_wires(cx: &Context<'_>, wiring: &mut Union, connections: &mut [ConnectionOut]) {
    let by_id: HashMap<&str, &Connection> = cx
        .document
        .connections
        .iter()
        .map(|c| (c.id.as_str(), c))
        .collect();
    for entry in connections {
        let link = by_id.get(entry.id.as_str()).copied();
        let Some(link) = link.filter(|c| c.kind == "link" && c.mapping.is_none()) else {
            continue;
        };
        let carrier = cx.document.harnesses_of(&link.id).next();
        let (Some(harness), true) = (carrier, link.through.is_empty()) else {
            continue;
        };
        let Some(Intent { a: ca, b: cb, .. }) = cx.intent(&link.id) else {
            continue;
        };
        let end = |on: &End| {
            let here = |e: &&HarnessEnd| {
                e.occ.as_deref() == Some(on.occ.as_str())
                    && e.conn.as_deref() == Some(on.conn.as_str())
            };
            harness.ends.iter().find(here)
        };
        let (Some(a), Some(b)) = (end(&link.a), end(&link.b)) else {
            continue;
        };
        let mut met: HashMap<usize, &Pin> = HashMap::new();
        for pin in &cb.pins {
            let root = wiring.find_id(&point_at(harness, &b.id, &pin.number));
            met.entry(root).or_insert(pin);
        }
        for pin in &ca.pins {
            let root = wiring.find_id(&point_at(harness, &a.id, &pin.number));
            if let Some(far) = met.get(&root) {
                entry.pins.push(PinRow {
                    a: pin.into(),
                    b: (*far).into(),
                    net: node(&link.a.occ, &link.a.conn, pin),
                });
            }
        }
        if entry.pins.is_empty() {
            continue;
        }
        let taken = |side: &str, number: &str| {
            let on = |row: &PinRow| {
                if side == "a" {
                    row.a.number == number
                } else {
                    row.b.number == number
                }
            };
            entry.pins.iter().any(on)
        };
        entry.unpaired.retain(|u| !taken(u.side, &u.pin.number));
        entry
            .proposed
            .retain(|p| !taken("a", &p.a.number) && !taken("b", &p.b.number));
        entry.status = if entry.unpaired.is_empty() {
            "mapped"
        } else {
            "partial"
        };
        entry.basis = Some("wires");
    }
}

/// The pin pairs whose names agree, as pin numbers.
pub(super) fn name_pairs(a: &Connector, b: &Connector) -> Vec<(String, String)> {
    proposed((a, &HashSet::new()), (b, &HashSet::new()))
        .into_iter()
        .map(|p| (p.a.number, p.b.number))
        .collect()
}

/// `T` for a name that says its pin sends, `R` for one that receives.
pub(super) fn direction(name: &str) -> Option<char> {
    name.to_uppercase()
        .split(|c: char| !c.is_ascii_alphanumeric())
        .find_map(|word| {
            let rest = word.strip_prefix("TX").map(|r| ('T', r));
            let (way, rest) = rest.or_else(|| word.strip_prefix("RX").map(|r| ('R', r)))?;
            let rest = rest.trim_start_matches(|c: char| c.is_ascii_digit());
            ["", "D", "P", "N", "DP", "DN"]
                .contains(&rest)
                .then_some(way)
        })
}

/// The free pins of both sides, and the pairs their names suggest.
fn offer(
    ca: &Connector,
    cb: &Connector,
    (mapped_a, mapped_b): (&HashSet<&str>, &HashSet<&str>),
    entry: &mut ConnectionOut,
) {
    entry.unpaired = unpaired("a", ca, mapped_a)
        .chain(unpaired("b", cb, mapped_b))
        .collect();
    // The catalog's own mapping is complete as it is; only the author's is still being made.
    if entry.basis.is_none_or(|basis| basis == "system") {
        entry.proposed = proposed((ca, mapped_a), (cb, mapped_b));
    }
}

/// `mate.mapped-pin-missing`: the authored mapping names pins a connector no longer has, so
/// what the author joined there is open.
fn missing_pins(
    cid: &str,
    (a, whole_a, ca): (&End, &Connector, &Connector),
    (b, whole_b, cb): (&End, &Connector, &Connector),
    mapping: &Mapping,
    findings: &mut Findings<'_>,
) {
    let (on_a, on_b) = (by_number(ca), by_number(cb));
    let (all_a, all_b) = (by_number(whole_a), by_number(whole_b));
    let (mut gone, mut outside) = (Vec::new(), Vec::new());
    for (x, y) in mapping {
        for (end, pin, on, all) in [(a, x, &on_a, &all_a), (b, y, &on_b, &all_b)] {
            if on.contains_key(pin.as_str()) {
                continue;
            }
            let there = all.contains_key(pin.as_str());
            let list = if there { &mut outside } else { &mut gone };
            list.push(format!("{}-{pin}", end.conn));
        }
    }
    let mut said = Vec::new();
    if !gone.is_empty() {
        said.push(format!(
            "mapped pins no longer exist: {}",
            super::listed(&gone)
        ));
    }
    if !outside.is_empty() {
        said.push(format!(
            "joined pins are outside the sub-port: {}",
            super::listed(&outside)
        ));
    }
    if said.is_empty() {
        return;
    }
    gone.append(&mut outside);
    findings.add_grouped(
        ("mate.mapped-pin-missing", Severity::Error),
        cid,
        format!("{cid}: {}", said.join("; ")),
        [cid],
        &gone,
    );
}

/// Slice a connector down to its sub-port's ordered pins when `end.subport` is set.
fn slice_connector<'a>(cx: &Context<'_>, end: &End, conn: &'a Connector) -> Cow<'a, Connector> {
    let Some(sub_id) = end.subport.as_deref() else {
        return Cow::Borrowed(conn);
    };
    let Some(sub) = cx.document.subports.iter().find(|s| s.id == sub_id) else {
        return Cow::Borrowed(conn);
    };
    let lookup = by_number(conn);
    let pins = sub
        .pins
        .iter()
        .filter_map(|num| lookup.get(num.as_str()).map(|p| (*p).clone()))
        .collect();
    Cow::Owned(Connector {
        pins,
        ..conn.clone()
    })
}

/// A pin's net or pin name for comparing two sides: `CAN-H`, `can_h` and `/Bus/CAN_H` agree,
/// and a trailing sign is a polarity, so `TX+` is `TX_P`. `-12V` is not `+12V`, nor `1.2V` `12V`.
fn name_key(pin: &Pin) -> Option<String> {
    let raw = pin
        .net
        .as_deref()
        .filter(|n| connected(Some(n)))
        .map(short)
        .or(pin.name.as_deref())?
        .trim();
    // Many symbols name each pin after its number, which says nothing about the signal.
    if raw.is_empty() || raw == pin.number {
        return None;
    }
    let (stem, sign) = match raw.strip_suffix('+') {
        Some(stem) => (stem, "P"),
        None => raw.strip_suffix('-').map_or((raw, ""), |stem| (stem, "N")),
    };
    let digit = |at: usize| stem.as_bytes().get(at).is_some_and(u8::is_ascii_digit);
    let point = |at: usize| at > 0 && digit(at - 1) && digit(at + 1);
    let mut key: String = stem
        .char_indices()
        .filter(|&(at, c)| c.is_ascii_alphanumeric() || (c == '.' && point(at)))
        .map(|(_, c)| c.to_ascii_uppercase())
        .collect();
    if key.is_empty() {
        return None;
    }
    if negative(raw) {
        key.insert(0, '-');
    }
    key.push_str(sign);
    Some(key)
}

/// A pin's own name says which way it goes from its side, so `TX` on a device's pin does not
/// go to another `TX`. Two boards that give one net one name may mean one wire.
fn both_send(x: &Pin, y: &Pin) -> bool {
    let named_by_pin = |p: &Pin| !connected(p.net.as_deref());
    let name = |p: &Pin| {
        let net = p.net.as_deref().filter(|n| connected(Some(n))).map(short);
        direction(net.or(p.name.as_deref()).unwrap_or(""))
    };
    (named_by_pin(x) || named_by_pin(y)) && name(x).is_some() && name(x) == name(y)
}

/// The free pairs whose names agree exactly. A name on several pins is proposed only when both
/// sides have it equally often. Nothing is proposed from partial names or pin order: a wrong
/// guess here would be a wrong wire.
fn proposed(
    (ca, mapped_a): (&Connector, &HashSet<&str>),
    (cb, mapped_b): (&Connector, &HashSet<&str>),
) -> Vec<ProposedPair> {
    let named = |c: &Connector, mapped: &HashSet<&str>| {
        let mut found: HashMap<String, Vec<Pin>> = HashMap::new();
        let mut seen = HashSet::new();
        let free = |p: &&Pin| seen.insert(p.number.clone()) && !mapped.contains(p.number.as_str());
        let signal = |p: &&Pin| !is_reserved(p) && takes_cavity(&p.number);
        for pin in c.pins.iter().filter(free).filter(signal) {
            if let Some(key) = name_key(pin) {
                found.entry(key).or_default().push(pin.clone());
            }
        }
        found
    };
    let (on_a, on_b) = (named(ca, mapped_a), named(cb, mapped_b));
    let mut pairs: Vec<(&Pin, &Pin)> = on_a
        .iter()
        .filter_map(|(key, pins)| Some((pins, on_b.get(key)?)))
        .filter(|(x, y)| x.len() == y.len())
        .flat_map(|(x, y)| x.iter().zip(y))
        .filter(|(x, y)| !both_send(x, y))
        .collect();
    pairs.sort_by(|x, y| natural(&x.0.number, &y.0.number));
    pairs
        .into_iter()
        .map(|(a, b)| ProposedPair {
            a: a.into(),
            b: b.into(),
        })
        .collect()
}

/// What the catalog says: a mapping and its basis, or the finding that says why there is
/// none (`None` when the parts or datums are missing, which other findings report).
pub(super) type CatalogAnswer = Result<(Mapping, &'static str), Option<(&'static str, String)>>;

/// The mapping the connection uses: the authored one when there is one (basis `system`,
/// with `mate.mapping-differs` if the catalog maps otherwise), else the catalog's.
fn decide(
    authored: Option<&AuthoredMapping>,
    catalog: CatalogAnswer,
    (ca, cb): (&Connector, &Connector),
    entry: &mut ConnectionOut,
    findings: &mut Findings<'_>,
) -> Option<Mapping> {
    let cid = entry.id.clone();
    let Some(authored) = authored else {
        return match catalog {
            Ok((mapping, basis)) => {
                entry.basis = Some(basis);
                Some(mapping)
            }
            Err(problem) => {
                let (code, message) = problem.unwrap_or_else(|| {
                    ("mate.unmapped-pins", format!("{cid}: no pins are joined"))
                });
                findings.add(code, Severity::Warning, &cid, message, [cid.as_str()]);
                None
            }
        };
    };
    let own = authored_rows(authored, ca, cb, &entry.kind);
    entry.basis = Some("system");
    if own.is_empty() {
        findings.add(
            "mate.unmapped-pins",
            Severity::Warning,
            &cid,
            format!("{cid}: no pins are joined"),
            [cid.as_str()],
        );
    } else if let Ok((theirs, basis)) = catalog
        && sorted(Some(&theirs)) != sorted(Some(&own))
    {
        let message =
            format!("{cid}: the authored mapping differs from the catalog's {basis} mapping");
        findings.add(
            "mate.mapping-differs",
            Severity::Warning,
            &cid,
            message,
            [cid.as_str()],
        );
    }
    Some(own)
}

/// An authored mapping as rows: by number (every `a` pin whose number `b` also has), or the pin map.
/// By number, a link leaves out the pins to leave open and the mounting pads: a mate cannot, and a
/// wire need not go there.
fn authored_rows(
    authored: &AuthoredMapping,
    ca: &Connector,
    cb: &Connector,
    kind: &str,
) -> Mapping {
    match authored {
        AuthoredMapping::ByNumber => {
            let on_b = by_number(cb);
            let mut seen = HashSet::new();
            ca.pins
                .iter()
                .map(|p| p.number.as_str())
                .filter(|n| seen.insert(*n) && on_b.contains_key(n))
                .filter(|n| {
                    let reserved = |c: &&Connector| c.pin(n).is_some_and(is_reserved);
                    kind != "link" || (takes_cavity(n) && ![ca, cb].iter().any(reserved))
                })
                .map(|n| (n.to_owned(), n.to_owned()))
                .collect()
        }
        AuthoredMapping::PinMap { pin_map } => pin_map
            .iter()
            .map(|(a, b)| (a.clone(), py_str(b)))
            .collect(),
    }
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

/// The connector's catalog part; a board connector's part without a datum is
/// `conn.datum-missing` unless the mate is authored (`check` false). A connector with no
/// catalog part is reported once per MPN by [`super::parts`].
fn datum_findings<'a>(
    cx: &Context<'a>,
    occ: &str,
    conn: &Connector,
    item: &str,
    check: bool,
    findings: &mut Findings<'_>,
) -> Option<&'a Part> {
    let part = cx.part(conn)?;
    if check && conn.owner == crate::connector::Owner::Board && datum(conn, Some(part)).is_none() {
        let detail = super::datum_error(conn, part).unwrap_or_else(|| "no datum".to_owned());
        findings.add(
            "conn.datum-missing",
            Severity::Warning,
            &format!("{occ}/{}", token(&conn.name)),
            format!("{} {}: {} has {detail}", cx.name(occ), conn.name, part.mpn),
            [occ, item, &super::place_id(occ, conn)],
        );
    }
    Some(part)
}

/// The mapping the catalog gives: the pair's pin map, else geometry from the two datums.
fn catalog_mapping(
    cx: &Context<'_>,
    (ca, part_a): (&Connector, Option<&Part>),
    (cb, part_b): (&Connector, Option<&Part>),
    entry: &mut ConnectionOut,
) -> CatalogAnswer {
    let (Some(part_a), Some(part_b)) = (part_a, part_b) else {
        return Err(None);
    };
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
    pair_mapping(cx, (ca, part_a), (cb, part_b), &entry.id)
}

/// The mapping the catalog gives two connectors with parts: the pair's pin map,
/// else geometry from the two datums. `cid` names the connection in findings.
pub(super) fn pair_mapping(
    cx: &Context<'_>,
    (ca, part_a): (&Connector, &Part),
    (cb, part_b): (&Connector, &Part),
    cid: &str,
) -> CatalogAnswer {
    let pair = cx
        .catalog
        .pairs
        .get(&format!("{}|{}", part_a.component_id, part_b.component_id));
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
        return Err(Some(("mate.pair-missing", message)));
    };
    if let Some(pins) = pair.pin_map.as_ref().filter(|m| !m.is_empty()) {
        return Ok((
            pins.iter().map(|(a, b)| (a.clone(), py_str(b))).collect(),
            "pin-map",
        ));
    }
    let turns: &[f64] = match pair.key_relation.as_deref() {
        Some("aligned") => &[1.0],
        Some("opposite") => &[-1.0],
        _ => &[1.0, -1.0],
    };
    let (Some(da), Some(db)) = (datum(ca, Some(part_a)), datum(cb, Some(part_b))) else {
        return Err(None);
    };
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
        return Err(Some(("mate.unmapped-pins", format!("{cid}: {why}"))));
    }
    found
        .into_iter()
        .next()
        .flatten()
        .map(|m| (m, "geometry"))
        .ok_or(None)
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
    if unmapped > 0 && entry.kind == "mate" {
        findings.add(
            "mate.unmapped-pins",
            Severity::Warning,
            &cid,
            format!("{cid}: {unmapped} pins have no partner"),
            [cid.as_str()],
        );
    }
    let mapped_a: HashSet<&str> = rows.iter().map(|(pa, _)| pa.number.as_str()).collect();
    offer(ca, cb, (&mapped_a, &mapped_b), entry);
    rows.sort_by(|x, y| natural(&x.0.number, &y.0.number));
    if entry.kind == "link" {
        left_open(&cid, (a, b), &rows, findings);
    }
    let (mut renamed, mut one_sided) = (Vec::new(), Vec::new());
    for (pa, pb) in rows {
        let node_a = node(&a.occ, &a.conn, pa);
        if entry.harnesses.is_empty() {
            union.union(&node_a, &node(&b.occ, &b.conn, pb));
        } else {
            union.find(&node_a);
        }
        entry.pins.push(PinRow {
            a: pa.into(),
            b: pb.into(),
            net: node_a,
        });
        match pin_findings(&cid, (a, pa), (b, pb), findings) {
            Some(Grouped::Renamed) => renamed.push((pa, pb)),
            Some(Grouped::OneSided) => one_sided.push((pa, pb)),
            Some(Grouped::Crossed) | None => {}
        }
    }
    let (crossed, renamed) = crossed(renamed, ca, cb);
    grouped_finding(&cid, (a, b), &crossed, Grouped::Crossed, findings);
    grouped_finding(&cid, (a, b), &renamed, Grouped::Renamed, findings);
    grouped_finding(&cid, (a, b), &one_sided, Grouped::OneSided, findings);
}

/// The pins a link takes that their maker says to leave open.
fn left_open(cid: &str, (a, b): (&End, &End), rows: &[(&Pin, &Pin)], findings: &mut Findings<'_>) {
    let mut pins = Vec::new();
    for (pa, pb) in rows {
        for (end, pin) in [(a, pa), (b, pb)] {
            if is_reserved(pin) {
                pins.push(format!("{}-{}", end.conn, pin.number));
            }
        }
    }
    if !pins.is_empty() {
        findings.add_grouped(
            ("link.reserved-pin", Severity::Warning),
            cid,
            format!("{cid}: {} marked do not connect", listed(&pins)),
            [cid],
            &pins,
        );
    }
}

/// Pin findings raised once per connection, so one acceptance covers every pin.
#[derive(Clone, Copy)]
enum Grouped {
    /// Both pins have nets, with different names.
    Renamed,
    /// Each pin's name is on another pin of the other side.
    Crossed,
    /// One pin has a net and the other has none.
    OneSided,
}

type Joined<'a> = (&'a Pin, &'a Pin);

/// Of pins joined under different names, those where each side's name belongs to another pin of
/// the other side. A different name alone says little: a module's pins keep their own names.
fn crossed<'a>(
    renamed: Vec<Joined<'a>>,
    ca: &Connector,
    cb: &Connector,
) -> (Vec<Joined<'a>>, Vec<Joined<'a>>) {
    let called = |pin: &Pin| {
        let net = pin.net.as_deref().filter(|n| connected(Some(n)))?;
        Some((net.to_owned(), Called::new(short(net))?))
    };
    let named = |c: &Connector| c.pins.iter().filter_map(called).collect::<Vec<_>>();
    if renamed.is_empty() {
        return (Vec::new(), renamed);
    }
    let (on_a, on_b) = (named(ca), named(cb));
    // Names that agree end in the same word.
    let by_end = |named: &'_ [(String, Called)]| {
        let mut ends: HashMap<String, Vec<usize>> = HashMap::new();
        for (i, (_, name)) in named.iter().enumerate() {
            ends.entry(name.end().to_owned()).or_default().push(i);
        }
        ends
    };
    let (ends_a, ends_b) = (by_end(&on_a), by_end(&on_b));
    let elsewhere = |named: &[(String, Called)],
                     ends: &HashMap<String, Vec<usize>>,
                     own: &str,
                     name: &Called| {
        let like = ends.get(name.end()).into_iter().flatten();
        like.map(|i| &named[*i])
            .any(|(net, x)| net != own && x.agrees(name))
    };
    renamed.into_iter().partition(|(pa, pb)| {
        let (Some((net_a, a)), Some((net_b, b))) = (called(pa), called(pb)) else {
            return false;
        };
        !a.mirrors(&b)
            && elsewhere(&on_b, &ends_b, &net_b, &a)
            && elsewhere(&on_a, &ends_a, &net_a, &b)
    })
}

/// Pins shown in a grouped finding's message before the rest are counted.
const EXAMPLES: usize = 3;

/// One finding per connection for the grouped pins, giving the count and a few examples.
fn grouped_finding(
    cid: &str,
    (a, b): (&End, &End),
    pins: &[(&Pin, &Pin)],
    group: Grouped,
    findings: &mut Findings<'_>,
) {
    let Some(count) = std::num::NonZeroUsize::new(pins.len()) else {
        return;
    };
    let net = |p: &Pin| p.net.clone().unwrap_or_else(|| "no net".to_owned());
    let all_pairs: Vec<String> = pins
        .iter()
        .map(|(pa, pb)| {
            format!(
                "{}-{} {} ↔ {}-{} {}",
                a.conn,
                pa.number,
                net(pa),
                b.conn,
                pb.number,
                net(pb)
            )
        })
        .collect();
    let mut examples: Vec<String> = all_pairs.iter().take(EXAMPLES).cloned().collect();
    if count.get() > EXAMPLES {
        examples.push(format!("{} more", count.get() - EXAMPLES));
    }
    let one = count.get() == 1;
    let (code, severity, what) = match group {
        Grouped::Renamed => (
            "mate.net-name-differs",
            Severity::Info,
            if one {
                "pin joins nets with different names"
            } else {
                "pins join nets with different names"
            },
        ),
        Grouped::Crossed => (
            "mate.names-crossed",
            Severity::Warning,
            if one {
                "pin joins a net named like another pin's"
            } else {
                "pins join nets named like other pins'"
            },
        ),
        Grouped::OneSided => (
            "mate.one-side-unconnected",
            Severity::Info,
            if one {
                "pin has a net on one side only"
            } else {
                "pins have a net on one side only"
            },
        ),
    };
    findings.add_grouped(
        (code, severity),
        cid,
        format!("{cid}: {count} {what}: {}", examples.join("; ")),
        [cid],
        &all_pairs,
    );
}

/// The connector's pins not in `mapped`, once per number, in connector order.
fn unpaired<'a>(
    side: &'static str,
    connector: &'a Connector,
    mapped: &'a HashSet<&str>,
) -> impl Iterator<Item = Unpaired> + 'a {
    let mut seen = HashSet::new();
    connector
        .pins
        .iter()
        .filter(move |p| seen.insert(p.number.as_str()) && !mapped.contains(p.number.as_str()))
        .map(move |p| Unpaired {
            side,
            pin: p.into(),
        })
}

/// The per-pin findings; returns the group of a pin pair whose finding is raised per connection.
fn pin_findings(
    cid: &str,
    (a, pa): (&End, &Pin),
    (b, pb): (&End, &Pin),
    findings: &mut Findings<'_>,
) -> Option<Grouped> {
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
    if on_a && on_b && !same_name(net_a.unwrap_or(""), net_b.unwrap_or("")) {
        return Some(Grouped::Renamed);
    }
    (on_a != on_b && !(pa.device || pb.device)).then_some(Grouped::OneSided)
}

#[cfg(test)]
mod tests {
    use super::{Pin, name_key};

    fn pin(net: Option<&str>, name: &str) -> Pin {
        Pin {
            number: "23".into(),
            name: Some(name.into()),
            net: net.map(Into::into),
            kind: None,
            device: false,
            pcb_nets: None,
            net_ambiguous: false,
            power_net: false,
            group: None,
            net_in_package: None,
        }
    }

    #[test]
    fn a_pin_named_after_its_number_has_no_name_to_match() {
        assert_eq!(name_key(&pin(None, "23")), None);
        assert_eq!(name_key(&pin(None, "")), None);
        assert_eq!(name_key(&pin(None, "CAN_H")).as_deref(), Some("CANH"));
        assert_eq!(
            name_key(&pin(Some("/Bus/TX+"), "23")).as_deref(),
            Some("TXP")
        );
    }

    #[test]
    fn supplies_of_opposite_sign_or_other_voltage_do_not_match() {
        let key = |net: &str| name_key(&pin(Some(net), "1"));
        for (x, y) in [
            ("+BATT", "-BATT"),
            ("/PSU/+12V", "/PSU/-12V"),
            ("+1.2V", "+12V"),
        ] {
            assert_ne!(key(x), key(y), "{x} {y}");
        }
        assert_eq!(key("+5V"), key("5V"));
        assert_eq!(key("-12V"), key("/PSU/-12V"));
    }
}
