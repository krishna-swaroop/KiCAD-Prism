//! Sub-ports (D33) and exports (D31): the pins each exposes and their findings.

use super::findings::Findings;
use super::place::Poses;
use super::{Context, datum};
use crate::connector::Connector;
use crate::out::{ExportOut, Exported, PinOut, Severity};
use crate::pose::body_datum;
use crate::sources::Part;
use crate::text::{casefold, token};
use std::collections::HashSet;

pub(crate) fn exports(cx: &Context<'_>, findings: &mut Findings<'_>) -> Vec<ExportOut> {
    subports(cx, findings);
    let mut names: Vec<(String, Vec<&str>)> = Vec::new();
    let mut found = Vec::new();
    for export in &cx.document.exports {
        let folded = casefold(&export.name);
        match names.iter_mut().find(|(n, _)| *n == folded) {
            Some((_, ids)) => ids.push(&export.id),
            None => names.push((folded, vec![&export.id])),
        }
        found.push(one(cx, export, findings));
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

fn one(
    cx: &Context<'_>,
    export: &crate::document::Export,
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
        Some(c) => pins = exposed(cx, c, end.subport.as_deref()),
    }
    ExportOut {
        id: export.id.clone(),
        name: export.name.clone(),
        end: end.clone(),
        connector: conn.map(|c| frozen(c, cx.part(c), &pins)),
        path: std::iter::once(cx.name(&end.occ))
            .chain(conn.map(|c| c.path.clone()).unwrap_or_default())
            .collect(),
        pins,
    }
}

/// The sub-port's pins in its order, or every pin of the connector.
fn exposed(cx: &Context<'_>, conn: &Connector, subport: Option<&str>) -> Vec<PinOut> {
    let mut numbers: Vec<&str> = Vec::new();
    for pin in &conn.pins {
        if !numbers.contains(&pin.number.as_str()) {
            numbers.push(&pin.number);
        }
    }
    let wanted: Vec<&str> =
        match subport.and_then(|id| cx.document.subports.iter().rev().find(|s| s.id == id)) {
            Some(s) => s.pins.iter().map(String::as_str).collect(),
            None => numbers.clone(),
        };
    let last = |n: &str| conn.pins.iter().rev().find(|p| p.number == n);
    wanted
        .into_iter()
        .filter_map(last)
        .map(Into::into)
        .collect()
}

/// What a release freezes for a package port: the connector's part, mount, datum and pads (P1-07).
fn frozen(conn: &Connector, part: Option<&Part>, pins: &[PinOut]) -> Exported {
    let numbers: HashSet<&str> = pins.iter().map(|p| p.number.as_str()).collect();
    Exported {
        mpn: conn.mpn.clone().filter(|m| !m.is_empty()),
        mount: conn
            .mount
            .clone()
            .filter(|m| !m.is_empty())
            .or_else(|| part.and_then(|p| p.mount.clone())),
        datum: datum(conn, part).cloned(),
        pads: conn
            .pads
            .iter()
            .filter(|p| numbers.contains(p.pin.as_str()))
            .cloned()
            .collect(),
        body_datum: None,
    }
}

/// Each export's connector frame in the root body frame (P3-02b, D53):
/// `pose(occ) ∘ C`, with C as placement builds it (a package port's frozen body frame
/// as it is, a board's or device's datum through the library mirror). An export on an
/// `unplaced` occurrence, or whose connector has no datum, freezes none.
pub(crate) fn freeze_frames(cx: &Context<'_>, exports: &mut [ExportOut], placed: &Poses<'_>) {
    for (export, out) in cx.document.exports.iter().zip(exports.iter_mut()) {
        let Some(frozen) = out.connector.as_mut() else {
            continue;
        };
        let end = &export.end;
        let Some((pose, source)) = placed.get(end.occ.as_str()) else {
            continue;
        };
        let Some(conn) = cx.connector(&end.occ, &end.conn) else {
            continue;
        };
        if *source == "unplaced" {
            continue;
        }
        if let Ok(c) = super::place::frame(cx, end, conn) {
            frozen.body_datum = Some(body_datum(&pose.then(&c)));
        }
    }
}
