//! Harness routes in 3D (PHASE3-DESIGN §4, D54–D56): routed lengths and the bend check.
//!
//! **Polyline.** A bundle's route runs from the anchor of its `a` point, through its
//! waypoints, to the anchor of its `b` point, all in the root body frame (mm). A harness end
//! is anchored at its connector's datum origin, placed by its occurrence's pose (an unplaced
//! occurrence anchors nothing); a node at its `pose`. The routed length is the polyline's
//! length, computed only when the bundle has a route and both anchors are known.
//!
//! **Turn radius.** A polyline has sharp corners; each interior vertex `P` with incoming
//! segment length `a`, outgoing `b` and deflection `θ` (the angle between the two segment
//! directions, 0 when straight on) is read as the largest circular arc tangent to both
//! segments whose tangent points lie within half of each adjacent segment, so the arcs of
//! neighbouring vertices never overlap: tangent length `L = min(a, b) / 2`, radius
//! `r = L / tan(θ / 2)`. A straight-on vertex has no bend; a full reversal has radius 0.
//! Repeated points are dropped first. The bundle's minimum bend is the least `r` over its
//! vertices, unknown when the polyline has no bend. Bends at the anchors themselves (the
//! cable leaving a connector) are not checked.
//!
//! **Bundle OD.** From the catalog `harness_od_mm` of each wire's `type` part. Wires whose
//! part is a `cable` share it: `k` wires of a cable part with `n` conductors (1 when unset)
//! count `ceil(k / n)` cables. The bundle OD is the diameter of a circle with the same
//! cross-section as all of them, `sqrt(Σ dᵢ²)`, exact for one wire or cable and a lower
//! bound otherwise (no packing factor is assumed). Unknown when any wire through the bundle
//! has no OD, or no wire runs through it.
//!
//! **Checks.** `bendRatio` unset: no bend check. Set: the minimum bend must be at least
//! `bendRatio × OD` (`harness.tight-bend`, warning, once per bundle), and a bundle with a
//! bend but no OD is listed in `harness.od-missing` (info, once per harness). A typed length
//! more than 5 % away from the routed one raises `harness.length-mismatch` (info, per bundle);
//! the typed length still wins (D55).

use super::Context;
use super::findings::Findings;
use crate::harness::Harness;
use crate::out::{PlacementView, Severity, WireOut};
use crate::pose::{Pose, Vec3};
use std::collections::{BTreeMap, HashMap};

/// How far a typed length may be from the routed one before it is a mismatch.
const MISMATCH: f64 = 0.05;

/// Where each placed occurrence's body sits in the root frame; an unplaced one is absent.
#[derive(Default)]
pub(crate) struct Bodies(HashMap<String, Pose>);

impl Bodies {
    /// The bodies the placement view places (`root`, `mate` or `free`), from its matrices.
    pub(crate) fn new(placement: Option<&PlacementView>) -> Self {
        let placed = placement.into_iter().flat_map(|p| &p.occurrences);
        Self(
            placed
                .filter(|o| o.source != "unplaced")
                .filter_map(|o| Some((o.occ.clone(), from_matrix(&o.pose.matrix)?)))
                .collect(),
        )
    }

    /// A connector's datum frame in the root frame, when its occurrence is placed.
    pub(crate) fn connector_pose(&self, cx: &Context<'_>, occ: &str, conn: &str) -> Option<Pose> {
        let frame = super::place::connector_frame(cx, occ, conn)?;
        Some(self.0.get(occ)?.then(&frame))
    }

    /// A connector's datum origin in the root frame, when its occurrence is placed.
    fn connector_origin(&self, cx: &Context<'_>, occ: &str, conn: &str) -> Option<Vec3> {
        Some(self.connector_pose(cx, occ, conn)?.t)
    }
}

/// A pose from its column-major 4×4 matrix.
fn from_matrix(m: &[f64]) -> Option<Pose> {
    (m.len() == 16).then(|| Pose {
        r: [[m[0], m[4], m[8]], [m[1], m[5], m[9]], [m[2], m[6], m[10]]],
        t: [m[12], m[13], m[14]],
    })
}

/// What the route of one bundle gives.
#[derive(Clone, Debug, Default)]
pub(crate) struct Routed {
    pub routed_mm: Option<f64>,
    pub min_bend_mm: Option<f64>,
    /// The polyline from `a` through the waypoints to `b`, root frame, mm; set whenever both
    /// anchors are placed, so an unrouted bundle draws as a straight run.
    pub points: Option<Vec<Vec3>>,
}

fn sub(a: Vec3, b: Vec3) -> Vec3 {
    [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

fn norm(v: Vec3) -> f64 {
    v.iter().map(|c| c * c).sum::<f64>().sqrt()
}

/// The points without repeats (within 1e-9 mm of the previous one).
fn distinct(points: &[Vec3]) -> Vec<Vec3> {
    let mut out: Vec<Vec3> = Vec::with_capacity(points.len());
    for &p in points {
        if out.last().is_none_or(|&q| norm(sub(p, q)) > 1e-9) {
            out.push(p);
        }
    }
    out
}

/// The polyline's length, mm.
pub(crate) fn length(points: &[Vec3]) -> f64 {
    points.windows(2).map(|w| norm(sub(w[1], w[0]))).sum()
}

/// The turn radius at `at` between `prev` and `next` (module comment); None when straight on.
fn turn_radius(prev: Vec3, at: Vec3, next: Vec3) -> Option<f64> {
    let (u, v) = (sub(at, prev), sub(next, at));
    let (a, b) = (norm(u), norm(v));
    let cos = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (a * b);
    let theta = cos.clamp(-1.0, 1.0).acos();
    if theta < 1e-9 {
        return None;
    }
    Some((a.min(b) / 2.0) / (theta / 2.0).tan())
}

/// The least turn radius over the polyline's interior vertices; None when it never turns.
pub(crate) fn min_bend(points: &[Vec3]) -> Option<f64> {
    distinct(points)
        .windows(3)
        .filter_map(|w| turn_radius(w[0], w[1], w[2]))
        .reduce(f64::min)
}

fn round(v: f64) -> f64 {
    (v * 1e6).round() / 1e6
}

/// Where a harness point sits in the root frame: an end at its connector's datum origin, a
/// node at its pose.
fn anchor(cx: &Context<'_>, bodies: &Bodies, h: &Harness, point: &str) -> Option<Vec3> {
    if let Some(end) = h.end(point) {
        let (occ, conn) = end.bound()?;
        return bodies.connector_origin(cx, occ, conn);
    }
    h.node(point)?.pose.map(|p| [p.x, p.y, p.z])
}

/// The points bundles join that have no 3D position, by name: an end whose occurrence is
/// unplaced or whose connector has no datum, or a node with no pose.
fn unplaced(cx: &Context<'_>, bodies: &Bodies, h: &Harness) -> Vec<String> {
    let mut ids: Vec<&str> = Vec::new();
    for point in h.bundles.iter().flat_map(|b| [b.a.as_str(), b.b.as_str()]) {
        if !ids.contains(&point) && anchor(cx, bodies, h, point).is_none() {
            ids.push(point);
        }
    }
    ids.into_iter()
        .map(|id| match (h.end(id), h.node(id)) {
            (Some(end), _) => match end.bound() {
                Some((occ, conn)) => format!("{} {conn}", cx.name(occ)),
                None => end.id.clone(),
            },
            (None, Some(node)) if !node.name.is_empty() => node.name.clone(),
            _ => id.to_owned(),
        })
        .collect()
}

/// Each bundle's polyline when both anchors are placed; a routed one's length and minimum bend.
pub(crate) fn routed(cx: &Context<'_>, bodies: &Bodies, h: &Harness) -> HashMap<String, Routed> {
    let mut out = HashMap::new();
    for bundle in &h.bundles {
        let (Some(a), Some(b)) = (
            anchor(cx, bodies, h, &bundle.a),
            anchor(cx, bodies, h, &bundle.b),
        ) else {
            continue;
        };
        let mut points = vec![a];
        points.extend(bundle.route.iter().flatten().map(|p| p.xyz()));
        points.push(b);
        let routed = bundle.route.is_some();
        out.insert(
            bundle.id.clone(),
            Routed {
                routed_mm: routed.then(|| round(length(&points))),
                min_bend_mm: if routed {
                    min_bend(&points).map(round)
                } else {
                    None
                },
                points: Some(points.iter().map(|p| p.map(round)).collect()),
            },
        );
    }
    out
}

/// Each bundle's length as used (D55): typed, else routed; with its source.
pub(crate) type Lengths = HashMap<String, (f64, &'static str)>;

pub(crate) fn lengths(h: &Harness, routed: &HashMap<String, Routed>) -> Lengths {
    h.bundles
        .iter()
        .filter_map(|b| {
            let used = match (b.length_mm, routed.get(&b.id).and_then(|r| r.routed_mm)) {
                (Some(typed), _) => (typed, "typed"),
                (None, Some(r)) => (r, "routed"),
                (None, None) => return None,
            };
            Some((b.id.clone(), used))
        })
        .collect()
}

/// `none` when a bundle on the route has no length, `routed` when any length is routed,
/// else `typed`.
pub(crate) fn source(lengths: &Lengths, route: Option<&[String]>) -> &'static str {
    let Some(route) = route else {
        return "none";
    };
    let mut found = "typed";
    for id in route {
        match lengths.get(id) {
            None => return "none",
            Some((_, "routed")) => found = "routed",
            Some(_) => {}
        }
    }
    found
}

/// The summed length of `bundles`; None when any has none.
pub(crate) fn sum(lengths: &Lengths, bundles: &[String]) -> Option<f64> {
    bundles.iter().map(|id| lengths.get(id).map(|l| l.0)).sum()
}

/// The bundle's outer diameter from its wires' parts (module comment), mm.
fn od(cx: &Context<'_>, bundle: &str, wires: &[WireOut]) -> Option<f64> {
    let through: Vec<&WireOut> = wires
        .iter()
        .filter(|w| {
            w.route
                .as_ref()
                .is_some_and(|r| r.iter().any(|b| b == bundle))
        })
        .collect();
    if through.is_empty() {
        return None;
    }
    // part MPN → (OD, conductors when a cable, wires)
    let mut parts: BTreeMap<String, (f64, Option<u32>, u32)> = BTreeMap::new();
    for w in through {
        let part = cx.catalog.by_mpn(w.wire_type.as_deref()?)?;
        let facts = part.harness.as_ref()?;
        let d = facts.od_mm.filter(|d| d.is_finite() && *d > 0.0)?;
        let cable =
            (facts.role.as_deref() == Some("cable")).then(|| facts.conductors.unwrap_or(1).max(1));
        parts
            .entry(part.mpn.to_lowercase())
            .or_insert((d, cable, 0))
            .2 += 1;
    }
    let area: f64 = parts
        .values()
        .map(|&(d, cable, k)| {
            let count = cable.map_or(k, |n| k.div_ceil(n));
            f64::from(count) * d * d
        })
        .sum();
    Some(area.sqrt())
}

/// `harness.unplaced`, `harness.length-mismatch`, `harness.tight-bend` and `harness.od-missing`
/// for one harness.
pub(crate) fn checks(
    cx: &Context<'_>,
    bodies: &Bodies,
    h: &Harness,
    routed: &HashMap<String, Routed>,
    wires: &[WireOut],
    findings: &mut Findings<'_>,
) {
    let unplaced = unplaced(cx, bodies, h);
    if !unplaced.is_empty() {
        findings.add(
            "harness.unplaced",
            Severity::Info,
            &h.id,
            format!(
                "{}: no 3D position for {}",
                h.name,
                super::harness::listed(&unplaced)
            ),
            [h.id.as_str()],
        );
    }
    let mut no_od = Vec::new();
    for bundle in &h.bundles {
        let Some(r) = routed.get(&bundle.id) else {
            continue;
        };
        let subject = format!("{}/{}", h.id, bundle.id);
        if let (Some(typed), Some(routed_mm)) = (bundle.length_mm, r.routed_mm)
            && (typed - routed_mm).abs() > MISMATCH * routed_mm
        {
            findings.add(
                "harness.length-mismatch",
                Severity::Info,
                &subject,
                format!(
                    "{}: {} is typed {typed:.1} mm and routed {routed_mm:.1} mm",
                    h.name, bundle.id
                ),
                [h.id.as_str()],
            );
        }
        let (Some(ratio), Some(bend)) = (h.defaults.bend_ratio, r.min_bend_mm) else {
            continue;
        };
        let Some(d) = od(cx, &bundle.id, wires) else {
            no_od.push(bundle.id.clone());
            continue;
        };
        if bend < ratio * d {
            findings.add(
                "harness.tight-bend",
                Severity::Warning,
                &subject,
                format!(
                    "{}: {} bends at {bend:.1} mm, under {:.1} mm ({ratio} × {d:.2} mm OD)",
                    h.name,
                    bundle.id,
                    ratio * d
                ),
                [h.id.as_str()],
            );
        }
    }
    if !no_od.is_empty() {
        findings.add(
            "harness.od-missing",
            Severity::Info,
            &h.id,
            format!(
                "{}: no wire OD for the bend check on {}",
                h.name,
                super::harness::listed(&no_od)
            ),
            [h.id.as_str()],
        );
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_straight_line_has_no_bend() {
        let line = [[0.0; 3], [10.0, 0.0, 0.0], [20.0, 0.0, 0.0]];
        assert_eq!(length(&line), 20.0);
        assert_eq!(min_bend(&line), None);
    }

    #[test]
    fn a_right_angle_bends_at_half_the_shorter_segment() {
        // 90°: r = L / tan(45°) = L, L = min(10, 40) / 2 = 5.
        let corner = [[0.0; 3], [10.0, 0.0, 0.0], [10.0, 40.0, 0.0]];
        assert!((min_bend(&corner).unwrap() - 5.0).abs() < 1e-9);
        assert_eq!(length(&corner), 50.0);
    }

    #[test]
    fn a_gentle_turn_has_a_large_radius_and_a_reversal_none() {
        let gentle = [[0.0; 3], [10.0, 0.0, 0.0], [20.0, 1.0, 0.0]];
        assert!(min_bend(&gentle).unwrap() > 50.0);
        let back = [[0.0; 3], [10.0, 0.0, 0.0], [0.0, 0.0, 0.0]];
        assert!(min_bend(&back).unwrap() < 1e-9);
    }

    #[test]
    fn repeated_points_are_dropped() {
        let doubled = [
            [0.0; 3],
            [10.0, 0.0, 0.0],
            [10.0, 0.0, 0.0],
            [10.0, 10.0, 0.0],
        ];
        assert!((min_bend(&doubled).unwrap() - 5.0).abs() < 1e-9);
    }
}
