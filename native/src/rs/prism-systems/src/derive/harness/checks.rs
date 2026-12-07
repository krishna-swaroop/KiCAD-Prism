//! Checks across a harness or across harnesses: sub-ports that overlap on a shared
//! connector (D-H11), pair legs not twisted together (D43), and gauges a contact cannot take.

use super::super::Context;
use super::super::findings::Findings;
use super::{leg, listed};
use crate::harness::{Harness, HarnessEnd, SHIELD_CORE};
use crate::out::{Action, BundleOut, CableOut, OpAction, Severity, WireOut};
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
    for ((stem, x, y), pair) in legs {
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
            &format!("{hid}/{}/{x}/{y}", token(&stem)),
            format!("{}: {stem} ({}, {}) is not twisted", h.name, p.id, n.id),
            [hid],
            Some(Action::Op(OpAction {
                kind: "make-cable",
                op,
            })),
        );
    }
}

fn out_of_range_by_contact<'a>(
    cx: &Context<'_>,
    end: &'a crate::harness::HarnessEnd,
    wires: &[WireOut],
) -> std::collections::BTreeMap<&'a str, ((u32, u32), Vec<String>)> {
    let mut by_contact: std::collections::BTreeMap<&'a str, ((u32, u32), Vec<String>)> =
        std::collections::BTreeMap::new();
    for w in wires {
        let Some(awg) = w.awg else { continue };
        for side in [&w.a, &w.b] {
            if side.end != end.id || side.termination.is_some() || side.cavity.is_empty() {
                continue;
            }
            let Some(contact) = end.contact_of(&side.cavity).map(String::as_str) else {
                continue;
            };
            let Some((thick, thin)) = cx
                .catalog
                .by_mpn(contact)
                .and_then(|p| p.harness.as_ref()?.gauges())
            else {
                continue;
            };
            if !(thick..=thin).contains(&awg) {
                let entry = by_contact
                    .entry(contact)
                    .or_insert_with(|| ((thick, thin), Vec::new()));
                let label = format!("{} {awg} AWG", w.id);
                if !entry.1.contains(&label) {
                    entry.1.push(label);
                }
            }
        }
    }
    by_contact
}

/// Per end, the wires whose gauge is outside their cavity's effective contact range
/// (the cavity's own override if set, otherwise the end's default contact).
pub(super) fn gauges(
    cx: &Context<'_>,
    h: &Harness,
    wires: &[WireOut],
    findings: &mut Findings<'_>,
) {
    for end in &h.ends {
        for (contact, ((thick, thin), outside)) in out_of_range_by_contact(cx, end, wires) {
            let subject = if end.contact.as_deref() == Some(contact) {
                format!("{}/{}", h.id, end.id)
            } else {
                format!("{}/{}/{contact}", h.id, end.id)
            };
            findings.add_grouped(
                ("harness.gauge-out-of-range", Severity::Error),
                &subject,
                format!(
                    "{}: {contact} takes {thick}–{thin} AWG: {}",
                    h.name,
                    listed(&outside)
                ),
                [h.id.as_str()],
                &outside,
            );
        }
    }
}

/// Check each covered bundle's packed OD against the covering part's min/max diameter.
pub(super) fn coverings(
    cx: &Context<'_>,
    h: &Harness,
    bundles: &[BundleOut],
    findings: &mut Findings<'_>,
) {
    for bundle in bundles {
        let (Some(covering), Some(section)) = (&bundle.covering, &bundle.section) else {
            continue;
        };
        let Some(mpn) = covering.mpn.as_deref() else {
            continue;
        };
        let Some(facts) = cx.catalog.by_mpn(mpn).and_then(|p| p.harness.as_ref()) else {
            continue;
        };
        let od = section.packed_mm;
        let subject = format!("{}/{}", h.id, bundle.id);
        if let Some(max_mm) = facts.diameter_max_mm.filter(|v| v.is_finite() && *v > 0.0)
            && od > max_mm
        {
            findings.add(
                "harness.covering-fit",
                Severity::Warning,
                &subject,
                format!(
                    "{}: {} OD {od:.2} mm exceeds {mpn} max {max_mm:.2} mm",
                    h.name, bundle.id
                ),
                [h.id.as_str()],
            );
            continue;
        }
        if let Some(min_mm) = facts.diameter_min_mm.filter(|v| v.is_finite() && *v > 0.0)
            && od < min_mm
        {
            findings.add(
                "harness.covering-fit",
                Severity::Warning,
                &subject,
                format!(
                    "{}: {} OD {od:.2} mm is under {mpn} min {min_mm:.2} mm",
                    h.name, bundle.id
                ),
                [h.id.as_str()],
            );
        }
    }
}

/// Validate cable parts against assigned core counts and shield requirements.
pub(super) fn cable_parts(
    cx: &Context<'_>,
    h: &Harness,
    cables: &[CableOut],
    findings: &mut Findings<'_>,
) {
    for cable in cables {
        let Some(mpn) = cable.mpn.as_deref() else {
            continue;
        };
        let Some(facts) = cx.catalog.by_mpn(mpn).and_then(|p| p.harness.as_ref()) else {
            continue;
        };
        let subject = format!("{}/{}", h.id, cable.id);
        let conductors = cable.cores.iter().filter(|c| c.core != SHIELD_CORE).count();
        if let Some(max_c) = facts.conductors
            && conductors > max_c as usize
        {
            findings.add(
                "harness.cable-conductors-exceeded",
                Severity::Error,
                &subject,
                format!(
                    "{}: {} uses {conductors} conductors but {mpn} only has {max_c}",
                    h.name, cable.name
                ),
                [h.id.as_str()],
            );
        }
        if cable.shield && facts.shielded == Some(false) {
            findings.add(
                "harness.cable-unshielded",
                Severity::Error,
                &subject,
                format!(
                    "{}: {} requires a shield but {mpn} is unshielded",
                    h.name, cable.name
                ),
                [h.id.as_str()],
            );
        }
    }
}
