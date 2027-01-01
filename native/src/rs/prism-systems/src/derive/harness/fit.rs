//! Whether terminals, splices and coverings fit what they are on. Only what the catalog's sizes
//! rule out is said: a part with no sizes, or a wire with none, is not guessed at.

use super::out::BundleOut;
use super::parts::{combined_awg, gauge_range, takes_gauge};
use super::{Findings, Work};
use crate::harness::{EndKind, NodeKind, Wire, designator};
use crate::out::Severity;
use crate::sources::HarnessFacts;
use crate::text::token;

/// Two wires together rarely make a whole gauge.
const SLACK_AWG: f64 = 0.5;

pub(super) fn check(work: &Work<'_>, bundles: &[BundleOut], findings: &mut Findings<'_>) {
    terminals(work, findings);
    splices(work, findings);
    coverings(work, bundles, findings);
}

fn wires_on<'a>(work: &Work<'a>, id: &str) -> Vec<&'a Wire> {
    let here = |w: &&Wire| w.ends().iter().any(|e| e.at == id);
    work.harness.wires.iter().filter(here).collect()
}

fn add(work: &Work<'_>, findings: &mut Findings<'_>, id: &str, wires: &[&Wire], what: &str) {
    let h = &work.harness.id;
    let on = wires.iter().map(|w| format!("{h}/{}", w.id));
    findings.add(
        "harness.terminal-gauge",
        Severity::Error,
        &format!("{h}/{id}"),
        format!("{}: {what}", designator(id)),
        on.chain([h.clone(), format!("{h}/{id}")]),
    );
}

/// A terminal takes all its wires in one barrel.
fn terminals(work: &Work<'_>, findings: &mut Findings<'_>) {
    let ends = work.harness.ends.iter();
    for end in ends.filter(|e| e.kind == EndKind::Terminal) {
        let Some(mpn) = &end.part else { continue };
        let wires = wires_on(work, &end.id);
        let Some(awg) = combined_awg(work, &wires) else {
            continue;
        };
        if takes_gauge(work.cx.catalog.facts(mpn), awg) == Some(false) {
            let together = if wires.len() > 1 { " together" } else { "" };
            let what = format!("{mpn} does not take {awg:.0} AWG{together}");
            add(work, findings, &end.id, &wires, &what);
        }
    }
}

/// A splice may hold its wires in one barrel or one at each end, so it is wrong for sure only when
/// one wire alone is too thick, or all of them together are too thin.
fn splices(work: &Work<'_>, findings: &mut Findings<'_>) {
    let nodes = work.harness.nodes.iter();
    for node in nodes.filter(|n| n.kind == NodeKind::Splice) {
        let Some(mpn) = &node.part else { continue };
        let Some((thick, thin)) = gauge_range(work.cx.catalog.facts(mpn)) else {
            continue;
        };
        let wires = wires_on(work, &node.id);
        let too_thick = wires.iter().find_map(|w| {
            let awg = work.awg(w)?;
            (f64::from(awg) < thick - SLACK_AWG).then_some((w, awg))
        });
        let what = match (too_thick, combined_awg(work, &wires)) {
            (Some((wire, awg)), _) => {
                format!("{mpn} does not take {}, {awg} AWG", designator(&wire.id))
            }
            (None, Some(awg)) if awg > thin + SLACK_AWG => {
                format!("{mpn} is too large for its wires")
            }
            _ => continue,
        };
        add(work, findings, &node.id, &wires, &what);
    }
}

/// The diameters a covering fits. Heat-shrink that gives only its supplied size shrinks by its ratio.
fn span(facts: Option<&HarnessFacts>) -> Option<(f64, f64)> {
    let facts = facts?;
    let most = facts.diameter_max_mm;
    let ratio = facts.shrink_ratio.filter(|r| *r > 1.0);
    let least = facts
        .diameter_min_mm
        .or_else(|| most.zip(ratio).map(|(mm, r)| mm / r));
    (least.is_some() || most.is_some())
        .then(|| (least.unwrap_or(0.0), most.unwrap_or(f64::INFINITY)))
}

/// Each covering goes over the ones before it. What those add is not known, so after the first
/// only a covering that is too small even for the bare bundle is wrong.
fn coverings(work: &Work<'_>, bundles: &[BundleOut], findings: &mut Findings<'_>) {
    let h = &work.harness.id;
    for bundle in bundles {
        let Some(mm) = bundle.diameter_mm else {
            continue;
        };
        for (i, covering) in bundle.item.coverings.iter().enumerate() {
            let Some(mpn) = &covering.part else { continue };
            let Some((least, most)) = span(work.cx.catalog.facts(mpn)) else {
                continue;
            };
            let what = if mm > most {
                format!("fits up to {most:.1} mm")
            } else if i == 0 && mm < least {
                format!("fits {least:.1} mm and up")
            } else {
                continue;
            };
            findings.add(
                "harness.covering-size",
                Severity::Warning,
                &format!("{h}/{}:{}", bundle.item.id, token(&mpn.to_lowercase())),
                format!(
                    "{}: {mpn} {what}, the bundle is {mm:.1} mm",
                    bundle.designator
                ),
                [h.clone(), format!("{h}/{}", bundle.item.id)],
            );
        }
    }
}
