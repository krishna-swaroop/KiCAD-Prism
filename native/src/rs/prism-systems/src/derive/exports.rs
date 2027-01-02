//! Sub-ports and exports: the pins each exposes and their findings.

use super::findings::Findings;
use super::nets::{Union, join_inside};
use super::seat::Seats;
use super::stack::STACK_THROUGH;
use super::{Context, datum, node};
use crate::connector::{Connector, Pin};
use crate::document::{Connection, End};
use crate::out::{ExportOut, Exported, PinOut, Seat, Severity};
use crate::sources::Part;
use crate::text::{casefold, token};
use std::collections::{HashMap, HashSet};

pub(crate) fn exports(
    cx: &Context<'_>,
    mut union: Union,
    seats: &Seats<'_>,
    findings: &mut Findings<'_>,
) -> Vec<ExportOut> {
    subports(cx, findings);
    join_inside(cx, &mut union, true);
    let mut groups = Groups {
        union,
        numbers: HashMap::new(),
    };
    let mut names: Vec<(String, Vec<&str>)> = Vec::new();
    let mut found = Vec::new();
    for export in &cx.document.exports {
        let folded = casefold(&export.name);
        match names.iter_mut().find(|(n, _)| *n == folded) {
            Some((_, ids)) => ids.push(&export.id),
            None => names.push((folded, vec![&export.id])),
        }
        found.push(one(cx, export, &mut groups, seats, findings));
    }
    for (folded, ids) in names.into_iter().filter(|(_, ids)| ids.len() > 1) {
        let name = cx
            .document
            .exports
            .iter()
            .find(|e| e.id == ids[0])
            .map_or("", |e| e.name.as_str());
        findings.add(
            "export.name-duplicate",
            Severity::Error,
            &token(&folded),
            format!("{} exports are named {name}", ids.len()),
            ids,
        );
    }
    found
}

fn subports(cx: &Context<'_>, findings: &mut Findings<'_>) {
    for subport in &cx.document.subports {
        if !cx.ready(&subport.occ) {
            continue;
        }
        let conn = cx.connector(&subport.occ, &subport.conn);
        let numbers: HashSet<&str> = conn
            .map(|c| c.pins.iter().map(|p| p.number.as_str()).collect())
            .unwrap_or_default();
        for pin in subport
            .pins
            .iter()
            .filter(|p| !numbers.contains(p.as_str()))
        {
            findings.add(
                "subport.pin-missing",
                Severity::Error,
                &format!("{}:{}", subport.id, token(pin)),
                format!("{}: {} has no pin {pin}", subport.name, subport.conn),
                [subport.id.as_str(), subport.occ.as_str()],
            );
        }
    }
}

/// Numbers the nets the exported pins are on. A number says which pins share a net without
/// naming a net of a board the reader may not see.
struct Groups {
    union: Union,
    numbers: HashMap<usize, u32>,
}

impl Groups {
    fn of(&mut self, node: &str) -> Option<u32> {
        let next = u32::try_from(self.numbers.len()).ok()?;
        Some(*self.numbers.entry(self.union.find_id(node)).or_insert(next))
    }
}

fn one(
    cx: &Context<'_>,
    export: &crate::document::Export,
    groups: &mut Groups,
    seats: &Seats<'_>,
    findings: &mut Findings<'_>,
) -> ExportOut {
    let end = &export.end;
    let ready = cx.ready(&end.occ);
    let conn = if ready {
        cx.connector(&end.occ, &end.conn)
    } else {
        None
    };
    let mut pins = Vec::new();
    match conn {
        None if ready => findings.add(
            "export.end-missing",
            Severity::Error,
            &export.id,
            format!("{}: {} {} no longer exists", export.name, end.occ, end.conn),
            [export.id.as_str(), end.occ.as_str()],
        ),
        None => {}
        Some(c) => pins = exposed(cx, &end.occ, c, end.subport.as_deref(), groups),
    }
    ExportOut {
        id: export.id.clone(),
        name: export.name.clone(),
        end: end.clone(),
        connector: conn.map(|c| {
            frozen(
                (c, cx.part(c)),
                port_mount(cx, end, c),
                &pins,
                seats.connector(&end.occ, &end.conn),
            )
        }),
        path: std::iter::once(cx.name(&end.occ))
            .chain(conn.map(|c| c.path.clone()).unwrap_or_default())
            .collect(),
        pins,
    }
}

/// The sub-port's pins in its order, or every pin of the connector.
fn exposed(
    cx: &Context<'_>,
    occ: &str,
    conn: &Connector,
    subport: Option<&str>,
    groups: &mut Groups,
) -> Vec<PinOut> {
    let last: HashMap<&str, &Pin> = conn.pins.iter().map(|p| (p.number.as_str(), p)).collect();
    let wanted: Vec<&str> =
        match subport.and_then(|id| cx.document.subports.iter().rev().find(|s| s.id == id)) {
            Some(s) => s.pins.iter().map(String::as_str).collect(),
            None => {
                let mut seen = HashSet::new();
                let numbers = conn.pins.iter().map(|p| p.number.as_str());
                numbers.filter(|n| seen.insert(*n)).collect()
            }
        };
    wanted
        .into_iter()
        .filter_map(|n| last.get(n).copied())
        .map(|p| PinOut {
            group: groups.of(&node(occ, &conn.name, p)),
            ..p.into()
        })
        .collect()
}

/// How a package port mounts. A stack-through connector with a board on one side in here has only
/// its other side left to offer.
fn port_mount(cx: &Context<'_>, end: &End, conn: &Connector) -> Option<String> {
    let mated = |c: &Connection| {
        c.kind == "mate"
            && [&c.a, &c.b]
                .iter()
                .any(|e| (&e.occ, &e.conn) == (&end.occ, &end.conn))
    };
    cx.mount(&end.occ, conn).map(|mount| {
        if mount == STACK_THROUGH && cx.document.connections.iter().any(mated) {
            "board".to_owned()
        } else {
            mount
        }
    })
}

/// What a revision freezes for a package port: the connector's part, mount, datum and pads.
fn frozen(
    (conn, part): (&Connector, Option<&Part>),
    mount: Option<String>,
    pins: &[PinOut],
    seat: Option<Seat>,
) -> Exported {
    let numbers: HashSet<&str> = pins.iter().map(|p| p.number.as_str()).collect();
    Exported {
        mpn: conn.mpn.clone().filter(|m| !m.is_empty()),
        mount,
        datum: datum(conn, part).cloned(),
        pads: conn
            .pads
            .iter()
            .filter(|p| numbers.contains(p.pin.as_str()))
            .cloned()
            .collect(),
        at: seat,
    }
}
