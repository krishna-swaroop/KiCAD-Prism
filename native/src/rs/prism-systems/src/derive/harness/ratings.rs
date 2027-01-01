//! What a harness asks of its wires: no more voltage than their insulation takes, and no tighter a
//! bend. Only what a net's name or a path shaped in CAD says is checked.

use super::out::{BundleOut, HarnessOut, Run, RunSource, WireOut};
use super::runs::{Vec3, minus, size};
use super::{Findings, Work};
use crate::derive::listed;
use crate::names::{Rail, rail};
use crate::out::{Net, Severity};
use crate::pose::cross;
use crate::text::{short, token};
use std::collections::{BTreeMap, HashMap};

/// A path drawn to its limit comes out a little tighter between its points.
const SLACK: f64 = 0.95;

/// The highest voltage a net's names state, either side of ground.
fn volts(net: &Net) -> Option<f64> {
    let stated = net.nets.iter().filter_map(|l| match rail(short(&l.net))? {
        Rail::Volts(v) => Some(v.abs()),
        Rail::Ground => None,
    });
    stated.reduce(f64::max)
}

/// Wires on a net above what their part is rated for, once per part.
pub(super) fn voltages(
    work: &Work<'_>,
    wires: &[WireOut],
    nets: &HashMap<String, &Net>,
    findings: &mut Findings<'_>,
) {
    let stated: HashMap<&str, f64> = nets
        .values()
        .filter_map(|n| Some((n.id.as_str(), volts(n)?)))
        .collect();
    let mut over: BTreeMap<&str, (f64, f64, Vec<&WireOut>)> = BTreeMap::new();
    for wire in wires {
        let Some((mpn, facts)) = work.rated(&wire.item) else {
            continue;
        };
        let carried = wire.net.as_deref().and_then(|n| stated.get(n).copied());
        if let Some((carried, most)) = carried.zip(facts.voltage_v)
            && carried > most
        {
            let entry = over.entry(mpn).or_insert((most, carried, Vec::new()));
            entry.1 = entry.1.max(carried);
            entry.2.push(wire);
        }
    }
    let h = &work.harness.id;
    for (mpn, (most, carried, wires)) in over {
        let named: Vec<String> = wires.iter().map(|w| w.designator.clone()).collect();
        let on = wires.iter().map(|w| format!("{h}/{}", w.item.id));
        findings.add(
            "harness.wire-voltage",
            Severity::Warning,
            &format!("{h}:{}", token(&mpn.to_lowercase())),
            format!(
                "{}: {mpn} is rated for {most} V, the net is at {carried} V",
                listed(&named)
            ),
            on.chain([h.clone()]),
        );
    }
}

/// The radius of the circle through three points; infinite on a line.
fn radius(a: Vec3, b: Vec3, c: Vec3) -> f64 {
    let (ab, bc, ca) = (minus(b, a), minus(c, b), minus(a, c));
    let twice_area = size(cross(ab, bc));
    if twice_area < 1e-9 {
        // Straight on, or straight back on itself.
        let back = size(ca) < size(ab).max(size(bc));
        return if back { 0.0 } else { f64::INFINITY };
    }
    size(ab) * size(bc) * size(ca) / (2.0 * twice_area)
}

/// The tightest bend of a path, mm, measured over pieces at least `reach` long either side, so that
/// the rounding of points close together is no bend.
fn tightest(path: &[Vec3], reach: f64) -> f64 {
    let apart = |p: &Vec3, q: &Vec3| size(minus(*p, *q)) >= reach;
    let inner = 1..path.len().saturating_sub(1);
    let bends = inner.filter_map(|i| {
        let before = path[..i].iter().rev().find(|p| apart(p, &path[i]))?;
        let after = path[i + 1..].iter().find(|p| apart(p, &path[i]))?;
        Some(radius(*before, path[i], *after))
    });
    bends.fold(f64::INFINITY, f64::min)
}

/// A bundle shaped in CAD that turns tighter than it may.
pub(super) fn bend(h: &HarnessOut, bundle: &BundleOut, run: &Run, findings: &mut Findings<'_>) {
    let Some(least) = bundle.min_bend_mm.filter(|_| run.source == RunSource::Cad) else {
        return;
    };
    let found = tightest(&run.points, least / 2.0);
    if found >= least * SLACK {
        return;
    }
    let on = format!("{}/{}", h.id, bundle.item.id);
    findings.add(
        "harness.bend-radius",
        Severity::Warning,
        &on,
        format!(
            "{} bends to a {found:.0} mm radius, the least it allows is {least:.0} mm",
            bundle.designator
        ),
        [h.id.clone(), on.clone()],
    );
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Straight, a quarter turn of radius `r`, and straight on, a point each `step` mm.
    fn turn(r: f64, step: f64) -> Vec<Vec3> {
        let rounded = |v: f64| (v * 100.0).round() / 100.0;
        let straight = (0..20).map(|i| [f64::from(i) * step - 20.0 * step, 0.0, 0.0]);
        let count = (r * std::f64::consts::FRAC_PI_2 / step).ceil();
        #[expect(clippy::cast_possible_truncation, reason = "a small count")]
        let arc = (0..=count as i32).map(|i| {
            let t = std::f64::consts::FRAC_PI_2 * f64::from(i) / count;
            [r * t.sin(), r * (1.0 - t.cos()), 0.0]
        });
        let on = (1..20).map(|i| [r, r + f64::from(i) * step, 0.0]);
        let path = straight.chain(arc).chain(on);
        path.map(|p| p.map(rounded)).collect()
    }

    #[test]
    fn a_turn_measures_its_radius_however_close_its_points() {
        for step in [0.5, 2.0, 8.0] {
            let found = tightest(&turn(30.0, step), 10.0);
            assert!((found - 30.0).abs() < 1.5, "{step}: {found}");
        }
        assert!(tightest(&turn(10.0, 1.0), 15.0) < 15.0);
    }

    #[test]
    fn a_straight_path_has_no_bend_and_a_folded_one_no_radius() {
        let line: Vec<Vec3> = (0..9).map(|i| [f64::from(i), 0.0, 0.0]).collect();
        assert!(tightest(&line, 2.0).is_infinite());
        assert_eq!(radius([0.0; 3], [5.0, 0.0, 0.0], [0.0; 3]), 0.0);
    }
}
