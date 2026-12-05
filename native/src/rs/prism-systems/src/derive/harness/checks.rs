//! Checks across a harness or across harnesses: sub-ports that overlap on a shared
//! connector (D-H11), pair legs not twisted together (D43), and gauges a contact cannot take.

use super::super::Context;
use super::super::findings::Findings;
use super::{leg, listed};
use crate::harness::{Harness, HarnessEnd};
use crate::out::{Action, OpAction, Severity, WireOut};
use crate::text::token;
use serde_json::json;
use std::collections::BTreeMap;

/// The pins of a sub-port, by id.
pub(super) fn subport_pins<'a>(cx: &Context<'a>, id: &str) -> Option<&'a [String]> {
    cx.document
        .subports
        .iter()
        .find(|s| s.id == id)
        .map(|s| s.pins.as_slice())
}

/// Ends on one connector whose sub-ports share pins (D-H11): one cavity, two harnesses.
/// An end on the whole connector shares all of them.
pub(super) fn overlaps(cx: &Context<'_>, findings: &mut Findings<'_>) {
    let ends: Vec<(&Harness, &HarnessEnd)> = cx
        .document
        .harnesses
        .iter()
        .flat_map(|h| h.ends.iter().map(move |e| (h, e)))
        .filter(|(_, e)| e.bound().is_some())
        .collect();
    for (i, (h1, e1)) in ends.iter().enumerate() {
        for (h2, e2) in &ends[i + 1..] {
            if e1.bound() != e2.bound() {
                continue;
            }
            let pins = |e: &HarnessEnd| e.subport.as_deref().and_then(|s| subport_pins(cx, s));
            let shared: Vec<String> = match (pins(e1), pins(e2)) {
                (Some(a), Some(b)) => a.iter().filter(|p| b.contains(p)).cloned().collect(),
                _ => vec!["all".to_owned()],
            };
            if shared.is_empty() {
                continue;
            }
            let (occ, conn) = e1.bound().unwrap_or_default();
            findings.add(
                "harness.subport-overlap",
                Severity::Error,
                &format!("{}/{}", h2.id, e2.id),
                format!(
                    "{} {conn}: {} and {} share pin {}",
                    cx.name(occ),
                    h1.name,
                    h2.name,
                    listed(&shared)
                ),
                [h1.id.as_str(), h2.id.as_str()],
            );
        }
    }
}

pub(super) fn untwisted(h: &Harness, wires: &[WireOut], findings: &mut Findings<'_>) {
    let mut legs: BTreeMap<(String, String, String), [Option<&WireOut>; 2]> = BTreeMap::new();
    for w in wires {
        let Some((stem, side)) = leg(&w.signal) else {
            continue;
        };
        let (x, y) = if w.a.end <= w.b.end {
            (w.a.end.clone(), w.b.end.clone())
        } else {
            (w.b.end.clone(), w.a.end.clone())
        };
        legs.entry((stem, x, y)).or_default()[side] = Some(w);
    }
    let hid = h.id.as_str();
    for ((stem, _, _), pair) in legs {
        let [Some(p), Some(n)] = pair else {
            continue;
        };
        let cable = |w: &WireOut| w.cable.as_ref().map(|c| c.id.clone());
        if cable(p).is_some() && cable(p) == cable(n) {
            continue;
        }
        let op = json!({ "op": "make-cable", "harness": hid, "wires": [p.id, n.id], "name": stem });
        findings.add_with(
            ("harness.pair-untwisted", Severity::Info),
            &format!("{hid}/{}", token(&stem)),
            format!("{}: {stem} ({}, {}) is not twisted", h.name, p.id, n.id),
            [hid],
            Some(Action::Op(OpAction {
                kind: "make-cable",
                op,
            })),
        );
    }
}

/// Per end, the wires whose gauge is outside the end's contact's range.
pub(super) fn gauges(
    cx: &Context<'_>,
    h: &Harness,
    wires: &[WireOut],
    findings: &mut Findings<'_>,
) {
    for end in &h.ends {
        let Some((thick, thin)) = end
            .contact
            .as_deref()
            .and_then(|c| cx.catalog.by_mpn(c))
            .and_then(|p| p.harness.as_ref()?.gauges())
        else {
            continue;
        };
        let outside: Vec<String> = wires
            .iter()
            .filter(|w| w.a.end == end.id || w.b.end == end.id)
            .filter_map(|w| {
                w.awg
                    .filter(|g| !(thick..=thin).contains(g))
                    .map(|g| format!("{} {g} AWG", w.id))
            })
            .collect();
        if !outside.is_empty() {
            let contact = end.contact.as_deref().unwrap_or_default();
            findings.add(
                "harness.gauge-out-of-range",
                Severity::Error,
                &format!("{}/{}", h.id, end.id),
                format!(
                    "{}: {contact} takes {thick}–{thin} AWG: {}",
                    h.name,
                    listed(&outside)
                ),
                [h.id.as_str()],
            );
        }
    }
}
