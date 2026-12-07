//! B2B connections: which pins meet (D16), and the findings on each mate (§6).

use super::findings::Findings;
use super::geometry::geometry_map;
use super::nets::Union;
use super::{Context, datum, node};
use crate::connector::{Connector, Pin};
use crate::document::{AuthoredMapping, Connection, End};
use crate::out::{
    ConnectionOut, HarnessOut, LogicalAllocation, PairOut, PinRow, Severity, Unpaired,
};
use crate::sources::Part;
use crate::text::{connected, natural, py_str, short, token};
use std::borrow::Cow;
use std::collections::{BTreeSet, HashMap, HashSet};

/// Pin types that drive a net; two of the same kind on one mapped pair conflict (§6).
const DRIVERS: [&str; 2] = ["output", "power_out"];

/// `a pin → b pin`, in the order the mapping gives them.
pub(super) type Mapping = Vec<(String, String)>;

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
    for connection in cx.document.connections.iter().filter(|c| c.kind == "b2b") {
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
        mapping: connection.mapping.clone(),
        pair: None,
        pins: Vec::new(),
        unpaired: Vec::new(),
        requirements: connection.requirements.clone(),
        allocation: None,
    };
    if !(cx.ready(&a.occ) && cx.ready(&b.occ)) {
        entry.status = "unknown";
        return entry;
    }
    let (Some(raw_a), Some(raw_b)) = ends(cx, connection, findings) else {
        return entry;
    };
    if connection.kind == "logical" {
        let ca = slice_connector(cx, a, raw_a);
        let cb = slice_connector(cx, b, raw_b);
        let mapping = if let Some(authored) = connection.mapping.as_ref() {
            entry.basis = Some("system");
            Some(authored_rows(authored, &ca, &cb))
        } else {
            logical_auto_mapping(&ca, &cb, &mut entry)
        };
        if let Some(mapping) = mapping
            && !mapping.is_empty()
        {
            rows((a, &ca), (b, &cb), &mapping, &mut entry, findings, union);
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
    let part_a = datum_findings(cx, &a.occ, ca, cid, authored.is_none(), findings);
    let part_b = datum_findings(cx, &b.occ, cb, cid, authored.is_none(), findings);
    let catalog = catalog_mapping(cx, (ca, part_a), (cb, part_b), &mut entry);
    let Some(mapping) = decide(authored, catalog, (ca, cb), &mut entry, findings) else {
        return entry;
    };
    rows((a, ca), (b, cb), &mapping, &mut entry, findings, union);
    entry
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
    let pins: Vec<Pin> = sub
        .pins
        .iter()
        .filter_map(|num| lookup.get(num.as_str()).map(|p| (*p).clone()))
        .collect();
    let mut sliced = conn.clone();
    sliced.pins = pins;
    Cow::Owned(sliced)
}

/// Normalized comparable net key: `CAN-H`, `can_h`, and `/Bus/CAN_H` agree.
fn norm_net(pin: &Pin) -> Option<String> {
    let raw = pin
        .net
        .as_deref()
        .filter(|n| connected(Some(n)))
        .map(short)
        .or_else(|| pin.name.as_deref().filter(|n| !n.trim().is_empty()))?;
    let key: String = raw
        .to_uppercase()
        .chars()
        .flat_map(|ch| match ch {
            '+' => Some('P'),
            '-' => Some('N'),
            c if c.is_ascii_alphanumeric() => Some(c),
            _ => None,
        })
        .collect();
    (!key.is_empty()).then_some(key)
}

fn prefix_compatible(ka: &str, kb: &str) -> bool {
    (ka.starts_with(kb) || kb.starts_with(ka)) && ka.len().min(kb.len()) >= 3
}

fn match_pass<'b>(
    ca: &Connector,
    cb: &'b Connector,
    used_a: &HashSet<String>,
    used_b: &mut HashSet<&'b str>,
    matched: &mut Mapping,
    cmp: impl Fn(&str, &str) -> bool,
) {
    for pa in &ca.pins {
        if used_a.contains(&pa.number) {
            continue;
        }
        let Some(ka) = norm_net(pa) else { continue };
        let partner = cb.pins.iter().find(|pb| {
            !used_b.contains(pb.number.as_str()) && norm_net(pb).is_some_and(|kb| cmp(&ka, &kb))
        });
        if let Some(pb) = partner {
            used_b.insert(pb.number.as_str());
            matched.push((pa.number.clone(), pb.number.clone()));
        }
    }
}

/// Auto-map a logical connection: exact/normalized net-name match first, else 1:1 order when equal pin counts.
fn logical_auto_mapping(
    ca: &Connector,
    cb: &Connector,
    entry: &mut ConnectionOut,
) -> Option<Mapping> {
    let mut matched = Vec::new();
    let mut used_b: HashSet<&str> = HashSet::new();
    let empty: HashSet<String> = HashSet::new();
    match_pass(ca, cb, &empty, &mut used_b, &mut matched, |a, b| a == b);
    let used_a: HashSet<String> = matched.iter().map(|(a, _)| a.clone()).collect();
    match_pass(
        ca,
        cb,
        &used_a,
        &mut used_b,
        &mut matched,
        prefix_compatible,
    );
    if !matched.is_empty() {
        entry.basis = Some("net-match");
        return Some(matched);
    }
    if !ca.pins.is_empty() && ca.pins.len() == cb.pins.len() {
        entry.basis = Some("by-order");
        let zipped = ca
            .pins
            .iter()
            .zip(cb.pins.iter())
            .map(|(pa, pb)| (pa.number.clone(), pb.number.clone()))
            .collect();
        return Some(zipped);
    }
    None
}

struct HarnessGraph<'a> {
    id: &'a str,
    uf: Union,
    ends_by_conn: HashMap<(&'a str, &'a str), Vec<&'a str>>,
}

fn wire_key(end: &str, cavity: &str) -> String {
    if cavity.is_empty() {
        end.to_owned()
    } else {
        format!("{end}:{cavity}")
    }
}

fn build_harness_graph(h: &HarnessOut) -> HarnessGraph<'_> {
    let mut uf = Union::default();
    for w in &h.wires {
        uf.union(
            &wire_key(&w.a.end, &w.a.cavity),
            &wire_key(&w.b.end, &w.b.cavity),
        );
    }
    let mut ends_by_conn: HashMap<(&str, &str), Vec<&str>> = HashMap::new();
    for e in &h.ends {
        if !e.occ.is_empty() && !e.conn.is_empty() {
            ends_by_conn
                .entry((e.occ.as_str(), e.conn.as_str()))
                .or_default()
                .push(e.id.as_str());
        }
    }
    HarnessGraph {
        id: h.id.as_str(),
        uf,
        ends_by_conn,
    }
}

fn pin_wired_in(
    graph: &mut HarnessGraph<'_>,
    conn: &ConnectionOut,
    pin_a: &str,
    pin_b: &str,
) -> bool {
    let Some(a_ends) = graph
        .ends_by_conn
        .get(&(conn.a.occ.as_str(), conn.a.conn.as_str()))
    else {
        return false;
    };
    let Some(b_ends) = graph
        .ends_by_conn
        .get(&(conn.b.occ.as_str(), conn.b.conn.as_str()))
    else {
        return false;
    };
    a_ends.iter().any(|ae| {
        let ra = graph.uf.find(&format!("{ae}:{pin_a}"));
        b_ends
            .iter()
            .any(|be| graph.uf.find(&format!("{be}:{pin_b}")) == ra)
    })
}

fn end_point_mm(
    cx: &Context<'_>,
    bodies: &super::route::Bodies,
    occ: &str,
    conn: &str,
) -> Option<[f64; 3]> {
    bodies
        .connector_pose(cx, occ, conn)
        .map(|p| p.t)
        .or_else(|| bodies.occurrence_origin(occ))
}

fn compute_allocation(
    cx: &Context<'_>,
    bodies: &super::route::Bodies,
    conn: &ConnectionOut,
    graphs: &mut [HarnessGraph<'_>],
) -> LogicalAllocation {
    let total_pins = conn.pins.len();
    let mut wired_pins = 0usize;
    let mut harness_ids: BTreeSet<String> = BTreeSet::new();
    for pin in &conn.pins {
        let mut wired = false;
        for graph in graphs.iter_mut() {
            if pin_wired_in(graph, conn, &pin.a.number, &pin.b.number) {
                wired = true;
                harness_ids.insert(graph.id.to_owned());
            }
        }
        wired_pins += usize::from(wired);
    }
    let status = if total_pins > 0 && wired_pins == total_pins {
        "routed"
    } else if wired_pins > 0 {
        "partial"
    } else {
        "unallocated"
    };
    let estimated_od_mm = (total_pins > 0)
        .then(|| ((1.4 * (1.0 + (total_pins as f64).sqrt() * 0.85)) * 10.0).round() / 10.0);
    LogicalAllocation {
        status,
        wired_pins,
        total_pins,
        harness_ids: harness_ids.into_iter().collect(),
        estimated_od_mm,
        point_a_mm: end_point_mm(cx, bodies, &conn.a.occ, &conn.a.conn),
        point_b_mm: end_point_mm(cx, bodies, &conn.b.occ, &conn.b.conn),
    }
}

/// Populate `allocation` on every `logical` connection from the system's derived harnesses and placed 3D datums.
pub(crate) fn annotate_allocations(
    cx: &Context<'_>,
    bodies: &super::route::Bodies,
    connections: &mut [ConnectionOut],
    harnesses: &[HarnessOut],
) {
    let mut graphs: Vec<HarnessGraph<'_>> = harnesses.iter().map(build_harness_graph).collect();
    for conn in connections.iter_mut().filter(|c| c.kind == "logical") {
        conn.allocation = Some(compute_allocation(cx, bodies, conn, &mut graphs));
    }
}

/// What the catalog says: a mapping and its basis, or the finding that says why there is
/// none (`None` when the parts or datums are missing, which other findings report).
pub(super) type CatalogAnswer = Result<(Mapping, &'static str), Option<(&'static str, String)>>;

/// The mapping the connection uses: the authored one when there is one (basis `system`,
/// with `mate.mapping-differs` if the catalog maps otherwise), else the catalog's (D35).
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
                if let Some((code, message)) = problem {
                    findings.add(code, Severity::Warning, &cid, message, [cid.as_str()]);
                }
                None
            }
        };
    };
    let own = authored_rows(authored, ca, cb);
    entry.basis = Some("system");
    if let Ok((theirs, basis)) = catalog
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
fn authored_rows(authored: &AuthoredMapping, ca: &Connector, cb: &Connector) -> Mapping {
    match authored {
        AuthoredMapping::ByNumber => {
            let on_b = by_number(cb);
            let mut seen = HashSet::new();
            ca.pins
                .iter()
                .map(|p| p.number.as_str())
                .filter(|n| seen.insert(*n) && on_b.contains_key(n))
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
            [occ, item],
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
    if unmapped > 0 && entry.kind == "b2b" {
        findings.add(
            "mate.unmapped-pins",
            Severity::Warning,
            &cid,
            format!("{cid}: {unmapped} pins have no partner"),
            [cid.as_str()],
        );
    }
    let mapped_a: HashSet<&str> = rows.iter().map(|(pa, _)| pa.number.as_str()).collect();
    entry.unpaired = unpaired("a", ca, &mapped_a)
        .chain(unpaired("b", cb, &mapped_b))
        .collect();
    rows.sort_by(|x, y| natural(&x.0.number, &y.0.number));
    let (mut renamed, mut one_sided) = (Vec::new(), Vec::new());
    for (pa, pb) in rows {
        let node_a = node(&a.occ, &a.conn, pa);
        union.union(&node_a, &node(&b.occ, &b.conn, pb));
        entry.pins.push(PinRow {
            a: pa.into(),
            b: pb.into(),
            net: node_a,
        });
        match pin_findings(&cid, (a, pa), (b, pb), findings) {
            // A renamed pin someone accepted on its own leaves the grouped finding.
            Some(Grouped::Renamed)
                if findings.is_accepted_payload(
                    &pin_renamed_key(&cid, &a.conn, &pa.number),
                    &[format!(
                        "{}:{}",
                        pa.net.as_deref().unwrap_or(""),
                        pb.net.as_deref().unwrap_or("")
                    )],
                ) => {}
            Some(Grouped::Renamed) => renamed.push((pa, pb)),
            Some(Grouped::OneSided) => one_sided.push((pa, pb)),
            None => {}
        }
    }
    grouped_finding(&cid, (a, b), &renamed, Grouped::Renamed, findings);
    grouped_finding(&cid, (a, b), &one_sided, Grouped::OneSided, findings);
}

/// Pin findings raised once per connection, so one acceptance covers every pin (P1-18).
#[derive(Clone, Copy)]
enum Grouped {
    /// Both pins have nets, with different names.
    Renamed,
    /// One pin has a net and the other has none.
    OneSided,
}

/// The key that accepts one renamed pin of a connection, by its A side's pin.
pub fn pin_renamed_key(cid: &str, conn: &str, number: &str) -> String {
    format!("mate.pin-renamed:{cid}/{conn}/{number}")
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
            Severity::Warning,
            if one {
                "pin joins nets with different names"
            } else {
                "pins join nets with different names"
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
    if on_a && on_b && short(net_a.unwrap_or("")) != short(net_b.unwrap_or("")) {
        return Some(Grouped::Renamed);
    }
    (on_a != on_b && !(pa.device || pb.device)).then_some(Grouped::OneSided)
}
