//! The derived system view. Pure: every input is already read.
//!
//! [`derive`] takes the stored document, each occurrence's interface and the
//! catalog facts, and returns the view: occurrences with their source status and
//! connectors; connections with each mate's pin mapping, from the
//! pair's `pinMap` when it has one, else from geometry; system nets, the union
//! of each occurrence's local nets through the mapped pins; exports with the
//! pins each exposes; and findings, each with a stable key.

mod electrical;
mod exports;
mod findings;
pub mod geometry;
mod harness;
mod mates;
pub mod nets;
mod parts;
mod patches;
mod place;
mod seat;
pub(crate) mod stack;
mod subports;
pub mod suggestions;

use crate::connector::{Connector, Datum, Owner, Pin};
use crate::document::{Connection, Document, Source};
use crate::out::{ConnectorOut, OccurrenceOut, PartRef, PinNets, Severity, View};
use crate::patch::Stretch;
use crate::sources::{Catalog, Interface, Interfaces, Part, Sources, Status};
use crate::text::{connected, prefix, py_str, spelt, token};
use findings::Findings;
pub(crate) use harness::point;
pub use harness::{
    BomItem, BomLine, BomUse, BundleOut, CableOut, Continuity, EndOut, EndPin, HarnessOut,
    NetCheck, NodeOut, PartCheck, ProposedWire, SystemBomLine, TestPoint, WireOut,
};
use mates::Intent;
pub(crate) use place::turned;
use std::collections::{BTreeMap, HashMap};
use std::sync::Arc;

/// What every section of the derivation reads.
pub(crate) struct Context<'a> {
    pub document: &'a Document,
    pub interfaces: &'a Interfaces,
    pub catalog: &'a Catalog,
    /// Link id → what it is meant to join, where both its connectors are there.
    intents: HashMap<&'a str, Intent<'a>>,
    /// Patch connector, link and its pin → the patch connector's pin that carries it.
    carried: HashMap<[&'a str; 3], &'a str>,
}

impl<'a> Context<'a> {
    pub(crate) fn new(
        document: &'a Document,
        interfaces: &'a Interfaces,
        catalog: &'a Catalog,
    ) -> Self {
        let mut cx = Self::of_mates(document, interfaces, catalog);
        for patch in &document.patches {
            for (number, on) in &patch.pins {
                for p in on {
                    let pin = [patch.id.as_str(), p.link.as_str(), p.pin.as_str()];
                    cx.carried.entry(pin).or_insert(number.as_str());
                }
            }
        }
        let links = document.connections.iter().filter(|c| c.kind == "link");
        cx.intents = links
            .filter_map(|link| Some((link.id.as_str(), Intent::of(&cx, link)?)))
            .collect();
        cx
    }

    /// For work on mates alone: it knows nothing of what links are meant to join.
    pub(crate) fn of_mates(
        document: &'a Document,
        interfaces: &'a Interfaces,
        catalog: &'a Catalog,
    ) -> Self {
        Self {
            document,
            interfaces,
            catalog,
            intents: HashMap::new(),
            carried: HashMap::new(),
        }
    }

    /// What a link is meant to join; None when a connector of it is not there.
    pub(crate) fn intent(&self, link: &str) -> Option<&Intent<'a>> {
        self.intents.get(link)
    }

    /// The pin of `patch` that carries `pin` of `link`.
    pub(crate) fn pin_of(&self, patch: &str, link: &str, pin: &str) -> Option<&'a str> {
        self.carried.get(&[patch, link, pin]).copied()
    }

    /// The stretches a pin of the link takes: through each patch connector it has a pin on.
    pub(crate) fn way(&self, link: &Connection, pin: &str) -> Vec<Stretch> {
        link.way(|t| self.pin_of(&t.patch, &link.id, pin).is_some())
    }

    pub(crate) fn interface(&self, occ: &str) -> Option<&'a Interface> {
        self.interfaces.get(occ).map(Arc::as_ref)
    }

    pub(crate) fn ready(&self, occ: &str) -> bool {
        self.interface(occ)
            .is_some_and(|i| i.status == Status::Ready)
    }

    pub(crate) fn connector(&self, occ: &str, name: &str) -> Option<&'a Connector> {
        self.interface(occ)?.connector(name)
    }

    /// The occurrence's display name (its id when the document has no such occurrence).
    pub(crate) fn name(&self, occ: &str) -> String {
        self.document
            .occurrence(occ)
            .map_or_else(|| occ.to_owned(), |o| o.name.clone())
    }

    pub(crate) fn part(&self, connector: &Connector) -> Option<&'a Part> {
        part(connector, self.catalog)
    }
}

/// The connector's catalog part, by its MPN.
pub(crate) fn part<'a>(connector: &Connector, catalog: &'a Catalog) -> Option<&'a Part> {
    let mpn = connector.mpn.as_deref().unwrap_or("").trim().to_lowercase();
    if mpn.is_empty() {
        None
    } else {
        catalog.parts.get(&mpn)
    }
}

/// A board connector's catalog datum: the part's datum for its footprint when it has one
///, else the part datum; a device's (or a package port's) own.
pub(crate) fn datum<'a>(connector: &'a Connector, part: Option<&'a Part>) -> Option<&'a Datum> {
    if connector.owner == Owner::Board {
        let part = part?;
        match part.footprint_datum(connector.footprint.as_deref()) {
            Some(found) => found.datum.as_ref(),
            None => part.datum.as_ref(),
        }
    } else {
        connector.datum.as_ref()
    }
}

/// Why a board connector's catalog datum cannot be read, from the same source [`datum`] reads.
pub(crate) fn datum_error(connector: &Connector, part: &Part) -> Option<String> {
    let footprint = connector.footprint.as_deref();
    match part.footprint_datum(footprint) {
        Some(found) => found
            .datum_error
            .as_deref()
            .filter(|e| !e.is_empty())
            .map(|e| format!("footprint {}: {e}", footprint.unwrap_or(""))),
        None => part.datum_error.clone().filter(|e| !e.is_empty()),
    }
}

/// Whether the board keeps this pin unconnected: its type says so, or its name does and it
/// has no net.
pub(crate) fn is_reserved(pin: &Pin) -> bool {
    let named = pin
        .name
        .as_deref()
        .is_some_and(|n| ["DNC", "NC", "N/C", "DNU"].contains(&n.trim().to_uppercase().as_str()));
    pin.kind.as_deref() == Some("no_connect") || (named && !connected(pin.net.as_deref()))
}

/// `occ/conn/pin`.
pub fn pin_key(occ: &str, conn: &str, pin: &str) -> String {
    format!("{occ}/{conn}/{pin}")
}

/// A connected pin's local net (shared by every pin on it), else the pin itself.
pub fn node(occ: &str, conn: &str, pin: &Pin) -> String {
    match pin.net.as_deref() {
        Some(net) if connected(Some(net)) => {
            format!("{occ}#{}", pin.net_in_package.as_deref().unwrap_or(net))
        }
        _ => pin_key(occ, conn, &pin.number),
    }
}

/// The view of `document`. `changes`: occurrence id → newer source, raised as `change.available`.
pub fn derive(
    document: &Document,
    interfaces: &Interfaces,
    sources: &Sources,
    changes: &BTreeMap<String, Source>,
) -> View {
    let cx = Context::new(document, interfaces, &sources.catalog);
    let mut findings = Findings::new(&document.accepted_findings);
    let occurrences = document
        .occurrences
        .iter()
        .map(|occ| occurrence(&cx, occ, changes, &mut findings))
        .collect();
    let (mut connections, mut union) = mates::connections(&cx, &mut findings);
    harness::join(&cx, &mut union);
    nets::join_inside(&cx, &mut union, false);
    let mut wiring = harness::wiring(&cx);
    mates::from_wires(&cx, &mut wiring, &mut connections);
    let nets = nets::nets(&union, &mut connections);
    let mut fused = harness::through_fuses(&cx, &union);
    let mut harnesses = harness::harnesses(
        &cx,
        (&mut union, &mut fused),
        &mut wiring,
        &nets,
        &mut findings,
    );
    patches::progress(&cx, &mut wiring, &mut connections);
    let patches = patches::patches(&cx, &mut findings);
    let bom = harness::system_bom(&harnesses, patches::parts(&cx, &mut findings));
    let places = place::places(&cx, &connections);
    let seats = seat::Seats::new(&cx, &places);
    let solids = place::solids(&cx, &places);
    let unplaced = places.iter().filter(|p| p.source == "unplaced");
    let unplaced = unplaced.map(|p| p.id.as_str()).collect();
    let mut packings = harness::Packings::default();
    for harness in &mut harnesses {
        for end in &mut harness.ends {
            end.at = seats.end(&end.item).map(|seat| seat.of(&end.pins));
            if let Some(at) = end
                .at
                .as_mut()
                .filter(|_| end.item.finish.is_some() && !end.item.prewired())
            {
                at.housing = None;
            }
        }
        harness::run(harness, &solids, &mut packings);
        harness::check_runs(harness, &solids, &unplaced, &mut findings);
    }
    let exports = exports::exports(&cx, union, &seats, &mut findings);
    board_safety_findings(&cx, &mut findings);
    let live = electrical::across_fuses(&nets, &mut fused);
    electrical::check(&cx, sources, &live, &harnesses, &mut findings);
    parts::unresolved(&cx, &mut findings);
    let subport_suggestions = subports::suggestions(&cx);
    let suggestions = suggestions::suggestions(&cx);
    let (findings, counts) = findings.finish();
    let pending = interfaces.values().any(|i| i.status == Status::Pending);
    View {
        status: if pending { "pending" } else { "ready" },
        occurrences,
        connections,
        nets,
        exports,
        harnesses,
        patches,
        bom,
        places,
        subport_suggestions,
        suggestions,
        findings,
        counts,
    }
}

/// Reduced derivation for trace and net search: produces the exact occurrences, connections,
/// exports, harnesses, and patches that [`crate::trace::Level`] reads without computing BOMs,
/// 3D placements, seats, cable runs, electrical checks, or suggestions.
pub(crate) fn derive_for_trace(
    document: &Document,
    interfaces: &Interfaces,
    sources: &Sources,
) -> View {
    let cx = Context::new(document, interfaces, &sources.catalog);
    let empty_changes = BTreeMap::new();
    let mut findings = Findings::new(&document.accepted_findings);
    let occurrences = document
        .occurrences
        .iter()
        .map(|occ| occurrence(&cx, occ, &empty_changes, &mut findings))
        .collect();
    let (mut connections, mut union) = mates::connections(&cx, &mut findings);
    harness::join(&cx, &mut union);
    nets::join_inside(&cx, &mut union, false);
    let mut wiring = harness::wiring(&cx);
    mates::from_wires(&cx, &mut wiring, &mut connections);
    let nets = nets::nets(&union, &mut connections);
    let mut fused = harness::through_fuses(&cx, &union);
    let unions = (&mut union, &mut fused);
    let harnesses = harness::harnesses(&cx, unions, &mut wiring, &nets, &mut findings);
    patches::progress(&cx, &mut wiring, &mut connections);
    let patches = patches::patches(&cx, &mut findings);
    let seats = seat::Seats::new(&cx, &[]);
    let exports = exports::exports(&cx, union, &seats, &mut findings);
    let (findings, counts) = findings.finish();
    let pending = interfaces.values().any(|i| i.status == Status::Pending);
    View {
        status: if pending { "pending" } else { "ready" },
        occurrences,
        connections,
        nets,
        exports,
        harnesses,
        patches,
        bom: Vec::new(),
        places: Vec::new(),
        subport_suggestions: Vec::new(),
        suggestions: Vec::new(),
        findings,
        counts,
    }
}

fn not_read() -> Interface {
    Interface {
        status: Status::Failed,
        detail: Some("not read".to_owned()),
        connectors: Vec::new(),
        device_errors: Vec::new(),
        board_diagnostics: Vec::new(),
        bounds: None,
        tall: Vec::new(),
        boards: Vec::new(),
    }
}

fn used_connectors(doc: &Document) -> std::collections::BTreeSet<(&str, &str)> {
    doc.connections
        .iter()
        .flat_map(|c| {
            [
                (c.a.occ.as_str(), c.a.conn.as_str()),
                (c.b.occ.as_str(), c.b.conn.as_str()),
            ]
        })
        .chain(
            doc.exports
                .iter()
                .map(|e| (e.end.occ.as_str(), e.end.conn.as_str())),
        )
        .collect()
}

/// The first few of `items`, then how many more.
fn listed(items: &[String]) -> String {
    const SHOWN: usize = 5;
    let mut text = items[..items.len().min(SHOWN)].join(", ");
    if items.len() > SHOWN {
        text.push_str(&format!(" and {} more", items.len() - SHOWN));
    }
    text
}

/// The nets of a pin the schematic and the board do not agree on, and how the finding's
/// fingerprint has them: changed text there would reopen what people have accepted.
fn pin_pcb_mismatch(p: &crate::connector::Pin) -> Option<(PinNets, String)> {
    let pcb_nets = p.pcb_nets.as_ref()?;
    let sch = p.net.as_deref().filter(|n| connected(Some(n)));
    let pcb: Vec<&str> = pcb_nets
        .iter()
        .map(String::as_str)
        .filter(|n| connected(Some(n)))
        .collect();
    let agrees = match sch {
        Some(s) => !pcb.is_empty() && pcb.iter().all(|q| *q == s),
        None => pcb.is_empty(),
    };
    if agrees {
        return None;
    }
    let pcb_name = if pcb.is_empty() {
        "unconnected".to_owned()
    } else {
        pcb.join(",")
    };
    let mark = format!(
        "pin {} ({} vs PCB {pcb_name})",
        p.number,
        sch.unwrap_or("unconnected")
    );
    let shown = |net: &str| spelt(net).into_owned();
    let nets = PinNets {
        number: p.number.clone(),
        schematic: sch.map(shown),
        pcb: pcb.into_iter().map(shown).collect(),
    };
    Some((nets, mark))
}

/// A connector as the page selects it.
pub(crate) fn place_id(occ: &str, conn: &Connector) -> String {
    format!("{occ}/{}", conn.name)
}

fn check_board_connector(
    cx: &Context<'_>,
    occ: &str,
    conn_name: &str,
    findings: &mut Findings<'_>,
) {
    let Some(conn) = cx.connector(occ, conn_name) else {
        return;
    };
    if conn.owner != Owner::Board {
        return;
    }
    let subject = format!("{occ}/{}", token(conn_name));
    let label = format!("{} {conn_name}", cx.name(occ));
    let place = place_id(occ, conn);
    if conn.dnp {
        findings.add(
            "conn.dnp-used",
            Severity::Error,
            &subject,
            format!("{label} is marked Do-Not-Populate (DNP) on the board"),
            [occ, &place],
        );
    }
    let ambiguous: Vec<String> = conn
        .pins
        .iter()
        .filter(|p| p.net_ambiguous)
        .map(|p| p.number.clone())
        .collect();
    if !ambiguous.is_empty() {
        findings.add_grouped(
            ("board.pin-net-ambiguous", Severity::Error),
            &subject,
            format!(
                "{label}: ambiguous schematic nets on pin {}",
                listed(&ambiguous)
            ),
            [occ, &place],
            &ambiguous,
        );
    }
    let (mismatched, marks): (Vec<PinNets>, Vec<String>) =
        conn.pins.iter().filter_map(pin_pcb_mismatch).unzip();
    if !mismatched.is_empty() {
        let count = match mismatched.len() {
            1 => "1 pin has".to_owned(),
            n => format!("{n} pins have"),
        };
        let code = "board.pcb-net-mismatch";
        findings.add_grouped(
            (code, Severity::Error),
            &subject,
            format!("{label}: {count} different nets in schematic and PCB"),
            [occ, &place],
            &marks,
        );
        findings.detail(&format!("{code}:{subject}"), mismatched);
    }
}

/// Emit safety errors for used board connectors that are DNP, have ambiguous schematic nets,
/// or whose PCB pad net disagrees with their schematic net.
fn board_safety_findings(cx: &Context<'_>, findings: &mut Findings<'_>) {
    for (occ, conn_name) in used_connectors(cx.document) {
        check_board_connector(cx, occ, conn_name, findings);
    }
}

fn occurrence(
    cx: &Context<'_>,
    occ: &crate::document::Occurrence,
    changes: &BTreeMap<String, Source>,
    findings: &mut Findings<'_>,
) -> OccurrenceOut {
    let fallback = not_read();
    let source = cx.interface(&occ.id).unwrap_or(&fallback);
    let id = occ.id.as_str();
    match source.status {
        Status::Pending => findings.add(
            "source.pending",
            Severity::Info,
            id,
            format!("{} is still being prepared", occ.name),
            [id],
        ),
        Status::Failed => {
            let detail = source
                .detail
                .as_deref()
                .filter(|d| !d.is_empty())
                .unwrap_or("cannot be read");
            findings.add(
                "source.failed",
                Severity::Error,
                id,
                format!("{}: {detail}", occ.name),
                [id],
            );
        }
        Status::Restricted => {
            let detail = source
                .detail
                .as_deref()
                .filter(|d| !d.is_empty())
                .unwrap_or("access to this source is restricted");
            findings.add(
                "source.restricted",
                Severity::Error,
                id,
                format!("{}: {detail}", occ.name),
                [id],
            );
        }
        Status::Ready => {}
    }
    for (n, error) in source.device_errors.iter().enumerate() {
        findings.add(
            "device.not-ready",
            Severity::Error,
            &if n == 0 {
                id.to_owned()
            } else {
                format!("{id}:{}", n + 1)
            },
            format!("{}: {}", occ.name, error.message),
            [id],
        );
    }
    let change = changes.get(id).cloned();
    if let Some(candidate) = &change {
        let (field, from, to) = change_fields(&occ.source, candidate);
        findings.add(
            "change.available",
            Severity::Info,
            &format!("{id}:{}", token(&to)),
            if field == "revisionId" {
                // A catalog version is known by an id nobody reads.
                format!("{}: a newer catalog version is ready for review", occ.name)
            } else {
                format!(
                    "{}: {field} {} → {} is ready for review",
                    occ.name,
                    prefix(&from, 12),
                    prefix(&to, 12)
                )
            },
            [id],
        );
    }
    OccurrenceOut {
        id: occ.id.clone(),
        name: occ.name.clone(),
        kind: occ.kind.as_str(),
        source: occ.source.clone(),
        status: source.status.as_str(),
        change,
        connectors: source
            .connectors
            .iter()
            .map(|c| public(c, cx.part(c), cx.mount(id, c)))
            .collect(),
    }
}

/// The field a candidate moves, and its pinned and offered values as text.
pub(crate) fn change_fields(pinned: &Source, candidate: &Source) -> (&'static str, String, String) {
    let text = |value: &Option<String>| value.clone().unwrap_or_else(|| "None".to_owned());
    if candidate.commit.is_some() {
        ("commit", text(&pinned.commit), text(&candidate.commit))
    } else if candidate.revision_id.is_some() {
        (
            "revisionId",
            text(&pinned.revision_id),
            text(&candidate.revision_id),
        )
    } else {
        let number = |n: Option<i64>| n.map_or_else(|| "None".to_owned(), |n| py_str(&n.into()));
        (
            "revision",
            number(pinned.revision),
            number(candidate.revision),
        )
    }
}

fn public(connector: &Connector, part: Option<&Part>, mount: Option<String>) -> ConnectorOut {
    ConnectorOut {
        name: connector.name.clone(),
        mpn: connector.mpn.clone().filter(|m| !m.is_empty()),
        part: part.map(|p| PartRef {
            component_id: Some(p.component_id.clone()),
            mpn: p.mpn.clone(),
            name: p.name.clone(),
            manufacturer: p.manufacturer.clone(),
        }),
        mount,
        has_datum: datum(connector, part).is_some(),
        pin_count: connector.pins.len(),
        pins: connector.pins.iter().map(Into::into).collect(),
    }
}
