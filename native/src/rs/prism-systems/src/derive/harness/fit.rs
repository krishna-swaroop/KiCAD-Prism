//! Whether terminals, splices and coverings fit what they are on. Only what the catalog's sizes
//! rule out is said: a part with no sizes, or a wire with none, is not guessed at.

use super::out::BundleOut;
use super::parts::combined;
use super::size::Range;
use super::{Findings, Work};
use crate::harness::{EndKind, Fitting, NodeKind, Wire, designator};
use crate::out::Severity;
use crate::sources::HarnessFacts;
use crate::text::token;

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
        let Some(load) = combined(work, &wires) else {
            continue;
        };
        if load.taken_by(work.cx.catalog.facts(mpn)) == Some(false) {
            let sized = wires.iter().filter(|w| work.size(w).is_some()).count();
            let together = if sized > 1 { " together" } else { "" };
            let what = format!("{mpn} does not take {}{together}", load.size);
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
        let Some(range) = Range::of(work.cx.catalog.facts(mpn)) else {
            continue;
        };
        let wires = wires_on(work, &node.id);
        let too_thick = wires.iter().find_map(|w| {
            let size = work.size(w)?;
            range.too_thick(size).then_some((w, size))
        });
        let what = match (too_thick, combined(work, &wires)) {
            (Some((wire, size)), _) => {
                format!("{mpn} does not take {}, {size}", designator(&wire.id))
            }
            (None, Some(load)) if !load.more && range.too_thin(load.size) => {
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

/// What a covering's wall adds to a radius, when the catalog gives it.
pub(super) fn wall(work: &Work<'_>, covering: &Fitting) -> Option<f64> {
    work.cx.catalog.facts(covering.part.as_deref()?)?.wall_mm
}

/// Each covering goes over the ones before it. After one whose wall is not known, or that is only
/// on a piece of the bundle, only a covering that is too small even without it is wrong.
fn coverings(work: &Work<'_>, bundles: &[BundleOut], findings: &mut Findings<'_>) {
    let h = &work.harness.id;
    for bundle in bundles {
        let Some(mut mm) = bundle.bare_mm else {
            continue;
        };
        let mut sure = true;
        for covering in &bundle.item.coverings {
            let (on, known) = (mm, sure);
            match wall(work, covering).filter(|_| covering.length_mm.is_none()) {
                Some(wall) => mm += 2.0 * wall,
                None => sure = false,
            }
            let Some(mpn) = &covering.part else { continue };
            let Some((least, most)) = span(work.cx.catalog.facts(mpn)) else {
                continue;
            };
            let what = if on > most {
                format!("fits up to {most:.1} mm")
            } else if known && on < least {
                format!("fits {least:.1} mm and up")
            } else {
                continue;
            };
            findings.add(
                "harness.covering-size",
                Severity::Warning,
                &format!("{h}/{}:{}", bundle.item.id, token(&mpn.to_lowercase())),
                format!(
                    "{}: {mpn} {what}, the bundle is {on:.1} mm",
                    bundle.designator
                ),
                [h.clone(), format!("{h}/{}", bundle.item.id)],
            );
        }
    }
}
