//! Bundle cross sections (F12): what runs through a bundle, each as one circle, packed.
//!
//! **Members.** A wire in a jacketed cable (F7) whose part lists an OD is that cable, once. A
//! wire whose `type` part is a catalog `cable` with `n` conductors (1 when unset) shares it:
//! `k` such wires make `ceil(k / n)` cables. Any other wire is itself, at its part's OD or
//! the OD its spec gives (F21). Two or more wires of a twist (a cable without a jacket) are
//! one `twist` member, as wide as they take up turning about one axis. The section is
//! unknown when any member has no OD, or no wire runs through the bundle.
//!
//! **Packing.** Largest first, each circle goes where it touches two placed circles (or the
//! first one) and overlaps none, as near the middle as it can. The outline is the smallest
//! circle around them (Bădoiu–Clarkson, 200 steps, then a compass search), and the members are given about its
//! centre. The outline is the bundle OD the bend check uses; it is an estimate, not a
//! manufacturing figure.

use super::super::Context;
use crate::harness::Harness;
use crate::out::{SectionMember, SectionOut, WireOut};
use crate::wire_spec::twist_mm;
use std::collections::{BTreeMap, HashMap};

const STEPS: u32 = 200;
const EPS: f64 = 1e-9;
const H: f64 = std::f64::consts::FRAC_1_SQRT_2;

/// A member before packing: kind, id, wires, diameter.
pub(crate) type Member = (&'static str, String, Vec<String>, f64);

fn positive(d: Option<f64>) -> Option<f64> {
    d.filter(|d| d.is_finite() && *d > 0.0)
}

/// The jacketed cable a wire is a core of, with the cable part's OD.
fn jacket(cx: &Context<'_>, h: &Harness, w: &WireOut) -> Option<(String, f64)> {
    let core = w.cable.as_ref().filter(|c| c.jacket)?;
    let mpn = h.cable(&core.id)?.mpn.as_deref()?;
    let d = positive(cx.catalog.by_mpn(mpn)?.harness.as_ref()?.od_mm)?;
    Some((core.id.clone(), d))
}

/// A catalog part's OD for a wire whose `type` it is, unless the part is a multi-core cable.
pub(crate) fn part_od(cx: &Context<'_>, mpn: Option<&str>) -> Option<f64> {
    let facts = cx.catalog.by_mpn(mpn?)?.harness.as_ref()?;
    (facts.role.as_deref() != Some("cable"))
        .then_some(facts.od_mm)
        .flatten()
        .and_then(|d| positive(Some(d)))
}

/// The catalog cable part a wire shares, with its OD and conductor count.
fn shared_part(cx: &Context<'_>, w: &WireOut) -> Option<(String, f64, u32)> {
    let part = cx.catalog.by_mpn(w.wire_type.as_deref()?)?;
    let facts = part.harness.as_ref()?;
    (facts.role.as_deref() == Some("cable")).then_some(())?;
    let n = facts.conductors.unwrap_or(1).max(1);
    Some((part.mpn.clone(), positive(facts.od_mm)?, n))
}

/// Twisted groups as members: one wire alone is itself; more are a twist around their axis.
fn twists(groups: BTreeMap<String, Vec<(String, f64)>>) -> impl Iterator<Item = Member> {
    groups.into_iter().map(|(id, ws)| {
        let d = ws.iter().map(|w| w.1).fold(0.0, f64::max);
        let ids: Vec<String> = ws.into_iter().map(|w| w.0).collect();
        match ids.as_slice() {
            [one] => ("wire", one.clone(), ids.clone(), d),
            _ => ("twist", id, ids.clone(), twist_mm(ids.len(), d)),
        }
    })
}

/// Each twist member takes its cable's lay.
pub(crate) fn with_lays(h: &Harness, mut s: SectionOut) -> SectionOut {
    for m in s.members.iter_mut().filter(|m| m.kind == "twist") {
        m.lay_mm = h.cable(&m.id).and_then(|c| c.lay_mm);
    }
    s
}

/// The members of `bundle`'s section; None when any has no OD or nothing runs through it.
pub(crate) fn members(
    cx: &Context<'_>,
    h: &Harness,
    bundle: &str,
    wires: &[WireOut],
) -> Option<Vec<Member>> {
    let through = wires.iter().filter(|w| {
        w.route
            .as_ref()
            .is_some_and(|r| r.iter().any(|b| b == bundle))
    });
    let mut cables: BTreeMap<String, (f64, Vec<String>)> = BTreeMap::new();
    let mut shared: BTreeMap<String, (f64, u32, Vec<String>)> = BTreeMap::new();
    let mut twisted: BTreeMap<String, Vec<(String, f64)>> = BTreeMap::new();
    let mut out = Vec::new();
    for w in through {
        if let Some((id, d)) = jacket(cx, h, w) {
            cables
                .entry(id)
                .or_insert((d, Vec::new()))
                .1
                .push(w.id.clone());
            continue;
        }
        if let Some((mpn, d, n)) = shared_part(cx, w) {
            shared
                .entry(mpn)
                .or_insert((d, n, Vec::new()))
                .2
                .push(w.id.clone());
            continue;
        }
        let d = positive(w.od_mm)?;
        match w.cable.as_ref().filter(|c| !c.jacket) {
            Some(c) => twisted
                .entry(c.id.clone())
                .or_default()
                .push((w.id.clone(), d)),
            None => out.push(("wire", w.id.clone(), vec![w.id.clone()], d)),
        }
    }
    out.extend(twists(twisted));
    out.extend(cables.into_iter().map(|(id, (d, ws))| ("cable", id, ws, d)));
    for (mpn, (d, n, ws)) in shared {
        for (i, chunk) in ws.chunks(n as usize).enumerate() {
            out.push(("cable", format!("{mpn}#{}", i + 1), chunk.to_vec(), d));
        }
    }
    (!out.is_empty()).then_some(out)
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

fn best_tangent(
    placed: &[(f64, f64, f64)],
    grid: &SpatialGrid,
    a: (f64, f64, f64),
    b: (f64, f64, f64),
    r: f64,
) -> Option<((f64, f64), f64)> {
    let mut best: Option<((f64, f64), f64)> = None;
    for p in tangents(a, b, r).into_iter().flatten() {
        let at_sq = p.0 * p.0 + p.1 * p.1;
        let closer = best.is_none_or(|(_, d)| at_sq < d);
        if closer && grid.free(placed, p, r) {
            best = Some((p, at_sq));
        }
    }
    best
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
        for j in grid.near(a.0, a.1, 2).filter(|&j| j > i) {
            if let Some((p, at_sq)) = best_tangent(placed, grid, *a, placed[j], r)
                && at_sq < far_sq
            {
                (best, far_sq) = (p, at_sq);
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

fn round(v: f64) -> f64 {
    (v * 100.0).round() / 100.0
}

/// The packed section: members about the outline's centre, mm.
pub(crate) fn pack(mut members: Vec<Member>) -> SectionOut {
    members.sort_by(|a, b| b.3.total_cmp(&a.3).then_with(|| a.1.cmp(&b.1)));
    let max_r = members.first().map_or(1.0, |m| m.3 / 2.0);
    let mut grid = SpatialGrid::new(max_r);
    let mut placed: Vec<(f64, f64, f64)> = Vec::with_capacity(members.len());
    for (idx, m) in members.iter().enumerate() {
        let r = m.3 / 2.0;
        let (x, y) = place(&placed, &grid, r);
        placed.push((x, y, r));
        grid.insert(idx, x, y);
    }
    let (cx, cy, r) = outline(&placed);
    SectionOut {
        packed_mm: round(2.0 * r),
        members: members
            .into_iter()
            .zip(placed)
            .map(|((kind, id, wires, d), p)| SectionMember {
                kind,
                id,
                wires,
                d_mm: d,
                x_mm: round(p.0 - cx),
                y_mm: round(p.1 - cy),
                lay_mm: None,
            })
            .collect(),
    }
}

#[cfg(test)]
mod tests {
    use super::{Member, pack};

    fn wires(ds: &[f64]) -> Vec<Member> {
        ds.iter()
            .enumerate()
            .map(|(i, d)| ("wire", format!("w{i}"), vec![format!("w{i}")], *d))
            .collect()
    }

    fn overlaps(s: &crate::out::SectionOut) -> bool {
        s.members.iter().enumerate().any(|(i, a)| {
            s.members[i + 1..]
                .iter()
                .any(|b| (a.x_mm - b.x_mm).hypot(a.y_mm - b.y_mm) < (a.d_mm + b.d_mm) / 2.0 - 0.02)
        })
    }

    #[test]
    fn one_circle_is_its_own_outline() {
        let s = pack(wires(&[2.0]));
        assert_eq!(s.packed_mm, 2.0);
        assert_eq!((s.members[0].x_mm, s.members[0].y_mm), (0.0, 0.0));
    }

    #[test]
    fn two_and_seven_equal_wires_pack_as_known() {
        assert!((pack(wires(&[1.5, 1.5])).packed_mm - 3.0).abs() < 0.02);
        let seven = pack(wires(&[1.0; 7]));
        assert!((seven.packed_mm - 3.0).abs() < 0.05, "{}", seven.packed_mm);
        assert!(!overlaps(&seven));
    }

    #[test]
    fn mixed_sizes_never_overlap_and_fit_the_outline() {
        let s = pack(wires(&[
            3.2, 1.1, 1.1, 0.8, 2.4, 0.6, 0.6, 1.8, 1.1, 0.9, 0.7, 2.0,
        ]));
        assert!(!overlaps(&s));
        let r = s.packed_mm / 2.0;
        assert!(
            s.members
                .iter()
                .all(|m| m.x_mm.hypot(m.y_mm) + m.d_mm / 2.0 <= r + 0.02)
        );
    }

    #[test]
    fn large_bundle_packs_without_overlaps() {
        let s = pack(wires(&[1.2; 150]));
        assert_eq!(s.members.len(), 150);
        assert!(!overlaps(&s));
        let r = s.packed_mm / 2.0;
        assert!(
            s.members
                .iter()
                .all(|m| m.x_mm.hypot(m.y_mm) + m.d_mm / 2.0 <= r + 0.02)
        );
    }
}
