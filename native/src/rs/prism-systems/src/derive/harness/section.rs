//! What runs through a bundle, as circles packed in its cross section, for drawing it in 3D.
//!
//! A wire is itself, a twist is as wide as its wires turning about one axis, and a jacketed
//! cable is its jacket where all its cores run. A size nobody gave is guessed, so this is not
//! the diameter the bundle is reported with.
//!
//! Largest first, each circle goes where it touches two placed ones (or the first) and overlaps
//! none, as near the middle as it can. The outline is the smallest circle round them all
//! (Bădoiu and Clarkson, then a compass search), and the members are given about its centre.

use super::out::{HarnessOut, Member, WireOut};
use crate::harness::CableKind;
use std::collections::{BTreeMap, HashMap};

const STEPS: u32 = 200;
const EPS: f64 = 1e-9;
const H: f64 = std::f64::consts::FRAC_1_SQRT_2;
/// Insulation on a wire of known size, both sides.
const WALLS_MM: f64 = 0.5;
/// A wire nobody has said anything about.
const WIRE_MM: f64 = 1.2;
/// A cable's jacket and shield, both sides.
const JACKET_MM: f64 = 0.8;

fn wire_mm(wire: &WireOut) -> f64 {
    let known = wire.diameter_mm.filter(|d| *d > 0.0);
    known
        .or_else(|| wire.size().map(|size| size.bare_mm() + WALLS_MM))
        .unwrap_or(WIRE_MM)
}

/// The diameter `n` equal circles of diameter `d` turning about one axis take up.
fn twist_mm(n: usize, d: f64) -> f64 {
    if n < 2 {
        return d;
    }
    d * (1.0 + 1.0 / (std::f64::consts::PI / n as f64).sin())
}

/// The bundle's members and the diameter round them.
pub(super) fn section(h: &HarnessOut, bundle: &str, packings: &mut Packings) -> (Vec<Member>, f64) {
    let inside = |w: &&WireOut| !w.item.is_shield() && w.route.iter().any(|b| b == bundle);
    let mut groups: BTreeMap<&str, Vec<&WireOut>> = BTreeMap::new();
    let mut found: Vec<(&str, f64)> = Vec::new();
    for wire in h.wires.iter().filter(inside) {
        match wire.item.cable.as_deref().or(wire.item.twist.as_deref()) {
            Some(group) => groups.entry(group).or_default().push(wire),
            None => found.push((&wire.item.id, wire_mm(wire))),
        }
    }
    for (id, wires) in groups {
        let cable = h.cables.iter().find(|c| c.item.id == id);
        let mine = |w: &&WireOut| {
            !w.item.is_shield() && w.item.cable.as_deref().or(w.item.twist.as_deref()) == Some(id)
        };
        let all = h.wires.iter().filter(mine).count();
        let widest = wires.iter().map(|w| wire_mm(w)).fold(0.0, f64::max);
        let round = twist_mm(wires.len(), widest);
        match cable {
            // Where some of its wires have left, the rest are on their own.
            Some(c) if all == wires.len() && (c.item.kind == CableKind::Cable || all > 1) => {
                let jacket = if c.item.kind == CableKind::Cable || c.item.shielded {
                    JACKET_MM
                } else {
                    0.0
                };
                found.push((id, c.jacket_mm.unwrap_or(round + jacket).max(round)));
            }
            _ => found.extend(wires.iter().map(|w| (w.item.id.as_str(), wire_mm(w)))),
        }
    }
    packings.pack(found)
}

/// The cross sections worked out so far: how circles pack goes by their sizes alone, and many
/// bundles have the same.
#[derive(Default)]
pub(in crate::derive) struct Packings(HashMap<Vec<u64>, Packing>);

/// Where circles go from their outline's middle, in the order given, and the outline's diameter.
struct Packing {
    at: Vec<(f64, f64)>,
    round: f64,
}

impl Packing {
    /// Of circles with these diameters, largest first.
    fn of(sizes: &[f64]) -> Self {
        let mut grid = SpatialGrid::new(sizes[0] / 2.0);
        let mut placed: Vec<(f64, f64, f64)> = Vec::with_capacity(sizes.len());
        for (i, d) in sizes.iter().enumerate() {
            let (x, y) = place(&placed, &grid, d / 2.0);
            placed.push((x, y, d / 2.0));
            grid.insert(i, x, y);
        }
        let (cx, cy, r) = outline(&placed);
        Self {
            at: placed.iter().map(|(x, y, _)| (x - cx, y - cy)).collect(),
            round: 2.0 * r,
        }
    }
}

impl Packings {
    fn pack(&mut self, mut members: Vec<(&str, f64)>) -> (Vec<Member>, f64) {
        if members.is_empty() {
            return (Vec::new(), 0.0);
        }
        members.sort_by(|a, b| b.1.total_cmp(&a.1).then_with(|| a.0.cmp(b.0)));
        let sizes: Vec<f64> = members.iter().map(|m| m.1).collect();
        let key = sizes.iter().map(|d| d.to_bits()).collect();
        let packing = self.0.entry(key).or_insert_with(|| Packing::of(&sizes));
        let round = |v: f64| (v * 100.0).round() / 100.0 + 0.0;
        let drawn = members
            .into_iter()
            .zip(&packing.at)
            .map(|((id, d), (x, y))| Member {
                id: id.to_owned(),
                x: round(*x),
                y: round(*y),
                d: round(d),
            });
        (drawn.collect(), round(packing.round))
    }
}

/// The two places a circle of radius `r` touches both `a` and `b` from outside.
fn tangents(a: (f64, f64, f64), b: (f64, f64, f64), r: f64) -> [Option<(f64, f64)>; 2] {
    let (ra, rb) = (a.2 + r, b.2 + r);
    let (dx, dy) = (b.0 - a.0, b.1 - a.1);
    let d2 = dx * dx + dy * dy;
    let sum = ra + rb;
    let diff = (ra - rb).abs();
    if d2 < EPS * EPS || d2 > sum * sum || d2 < diff * diff {
        return [None, None];
    }
    let d = d2.sqrt();
    let along = (ra * ra - rb * rb + d2) / (2.0 * d);
    let h = (ra * ra - along * along).max(0.0).sqrt();
    let (mx, my) = (a.0 + along * dx / d, a.1 + along * dy / d);
    [
        Some((mx - h * dy / d, my + h * dx / d)),
        Some((mx + h * dy / d, my - h * dx / d)),
    ]
}

/// 2D spatial grid over placed circles (cell width = `2 * max_radius`) so overlap checks
/// and tangent partner lookups only visit nearby circles instead of scanning all pairs.
struct SpatialGrid {
    inv_cell: f64,
    cells: HashMap<(i32, i32), Vec<usize>>,
}

impl SpatialGrid {
    fn new(max_r: f64) -> Self {
        let cell = (2.0 * max_r).max(1e-6);
        Self {
            inv_cell: 1.0 / cell,
            cells: HashMap::new(),
        }
    }

    fn key(&self, x: f64, y: f64) -> (i32, i32) {
        (
            (x * self.inv_cell).floor() as i32,
            (y * self.inv_cell).floor() as i32,
        )
    }

    fn insert(&mut self, index: usize, x: f64, y: f64) {
        self.cells.entry(self.key(x, y)).or_default().push(index);
    }

    fn near(&self, x: f64, y: f64, span: i32) -> impl Iterator<Item = usize> + '_ {
        let (cx, cy) = self.key(x, y);
        (-span..=span).flat_map(move |dx| {
            (-span..=span)
                .filter_map(move |dy| self.cells.get(&(cx + dx, cy + dy)))
                .flat_map(|bucket| bucket.iter().copied())
        })
    }

    /// True when `(p, r)` overlaps no already-placed circle. Since `c.2 + r <= 2 * max_r = cell`,
    /// any overlapping circle must live in the 3×3 neighborhood of `p`'s cell.
    fn free(&self, placed: &[(f64, f64, f64)], p: (f64, f64), r: f64) -> bool {
        for idx in self.near(p.0, p.1, 1) {
            let c = placed[idx];
            let ox = c.0 - p.0;
            let oy = c.1 - p.1;
            let min_d = (c.2 + r - 1e-7).max(0.0);
            if ox * ox + oy * oy < min_d * min_d {
                return false;
            }
        }
        true
    }
}

/// Where the next circle of radius `r` goes.
/// Any pair `(a, b)` that can both touch a circle of radius `r` has center distance
/// `<= a.2 + b.2 + 2*r <= 4 * max_r = 2 * cell`, so `b` lies within ±2 cells of `a`.
fn place(placed: &[(f64, f64, f64)], grid: &SpatialGrid, r: f64) -> (f64, f64) {
    let Some(first) = placed.first() else {
        return (0.0, 0.0);
    };
    let mut best = (first.0 + first.2 + r, first.1);
    let mut far_sq = if grid.free(placed, best, r) {
        best.0 * best.0 + best.1 * best.1
    } else {
        f64::INFINITY
    };
    for (i, a) in placed.iter().enumerate() {
        // Touching this one, it is at least this far out.
        let least = a.0.hypot(a.1) - a.2 - r - EPS;
        if least > 0.0 && least * least > far_sq {
            continue;
        }
        for j in grid.near(a.0, a.1, 2).filter(|&j| j > i) {
            for p in tangents(*a, placed[j], r).into_iter().flatten() {
                let at_sq = p.0 * p.0 + p.1 * p.1;
                if at_sq < far_sq && grid.free(placed, p, r) {
                    (best, far_sq) = (p, at_sq);
                }
            }
        }
    }
    best
}

/// The smallest circle around the placed circles, approximately: centre and radius.
fn outline(placed: &[(f64, f64, f64)]) -> (f64, f64, f64) {
    let reach = |c: (f64, f64)| {
        placed
            .iter()
            .map(|p| ((p.0 - c.0).hypot(p.1 - c.1) + p.2, p))
            .fold(
                (0.0, placed[0]),
                |m, x| if x.0 > m.0 { (x.0, *x.1) } else { m },
            )
    };
    let mut c = (0.0, 0.0);
    for k in 1..=STEPS {
        let (_, p) = reach(c);
        let (dx, dy) = (p.0 - c.0, p.1 - c.1);
        let d = dx.hypot(dy);
        let far = if d < EPS {
            (p.0 + p.2, p.1)
        } else {
            (p.0 + p.2 * dx / d, p.1 + p.2 * dy / d)
        };
        let step = 1.0 / f64::from(k + 1);
        c = (c.0 + (far.0 - c.0) * step, c.1 + (far.1 - c.1) * step);
    }
    refine(c, |c| reach(c).0)
}

/// Compass search from `c` on the convex reach `f`: eight directions, halving the step.
fn refine(mut c: (f64, f64), f: impl Fn((f64, f64)) -> f64) -> (f64, f64, f64) {
    let mut best = f(c);
    let mut step = best / 8.0;
    let dirs = [
        (1.0, 0.0),
        (-1.0, 0.0),
        (0.0, 1.0),
        (0.0, -1.0),
        (H, H),
        (-H, H),
        (H, -H),
        (-H, -H),
    ];
    while step > 1e-6 {
        let next = dirs
            .iter()
            .map(|d| (c.0 + d.0 * step, c.1 + d.1 * step))
            .map(|p| (f(p), p))
            .fold((best, c), |m, x| if x.0 < m.0 - EPS { x } else { m });
        if next.1 == c {
            step /= 2.0;
        } else {
            (best, c) = next;
        }
    }
    (c.0, c.1, best)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn members_touch_without_overlapping_inside_the_outline() {
        let ids: Vec<String> = (0..60).map(|i| format!("w{i}")).collect();
        let sized = |i: usize| if i.is_multiple_of(7) { 2.4 } else { 1.1 };
        let (found, d) = Packings::default().pack(
            ids.iter()
                .enumerate()
                .map(|(i, w)| (w.as_str(), sized(i)))
                .collect(),
        );
        for (i, a) in found.iter().enumerate() {
            assert!(a.x.hypot(a.y) + a.d / 2.0 <= d / 2.0 + 0.03);
            for b in &found[i + 1..] {
                assert!((a.x - b.x).hypot(a.y - b.y) >= f64::midpoint(a.d, b.d) - 0.03);
            }
        }
        let area: f64 = found.iter().map(|m| m.d * m.d).sum();
        assert!(area / (d * d) > 0.65, "{}", area / (d * d));
    }

    #[test]
    fn one_wire_is_its_own_section_and_none_is_empty() {
        let mut packings = Packings::default();
        let (found, d) = packings.pack(vec![("w1", 1.5)]);
        assert_eq!((found[0].x, found[0].y, d), (0.0, 0.0, 1.5));
        assert_eq!(packings.pack(Vec::new()), (Vec::new(), 0.0));
    }

    #[test]
    fn a_twist_is_as_wide_as_its_wires_turning() {
        assert!((twist_mm(2, 1.0) - 2.0).abs() < 1e-9);
        assert!((twist_mm(3, 1.0) - 2.1547).abs() < 1e-3);
    }
}
