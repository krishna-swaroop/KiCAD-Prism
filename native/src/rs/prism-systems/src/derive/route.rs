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
//! **Bundle OD.** From the members of the bundle's cross section (`harness/section.rs`): a
//! jacketed cable with a part OD once, catalog cable parts shared `ceil(k / n)` ways, other
//! wires at their `type` part's OD. The bundle OD is the outline of those members packed
//! (`packedMm`, F12). Unknown when any member has no OD, or no wire runs through the bundle.
//!
//! **Checks.** `bendRatio` unset: no bend check. Set: the minimum bend must be at least
//! `bendRatio × OD` (`harness.tight-bend`, warning, once per bundle), and a bundle with a
//! bend but no OD is listed in `harness.od-missing` (info, once per harness). A typed length
//! more than 5 % away from the routed one raises `harness.length-mismatch` (info, per bundle);
//! the typed length still wins (D55).

use super::Context;
use super::clearance::{self, Anchor, Body};
use super::findings::Findings;
use crate::harness::Harness;
use crate::out::{Action, BundleOut, OpAction, PlacementView, Severity};
use crate::pose::{Pose, Vec3, norm, sub};
use crate::sources::Interfaces;
use std::collections::HashMap;

/// How far a typed length may be from the routed one before it is a mismatch.
const MISMATCH: f64 = 0.05;

/// Where each placed occurrence's body sits in the root frame; an unplaced one is absent.
#[derive(Default)]
pub(crate) struct Bodies(HashMap<String, Pose>);

impl Bodies {
    /// The bodies directly from exact derived `Poses` (avoids matrix round-tripping).
    pub(crate) fn from_poses(poses: Option<&super::place::Poses<'_>>) -> Self {
        Self(
            poses
                .into_iter()
                .flatten()
                .filter(|(_, (_, source))| *source != "unplaced")
                .map(|(&occ, (pose, _))| (occ.to_owned(), *pose))
                .collect(),
        )
    }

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
    /// Falls back to the PCB footprint frame `(x, y, side)` when no explicit catalog datum is authored,
    /// so real KiCad board connectors anchor 3D harnesses and airwires out of the box.
    pub(crate) fn connector_pose(&self, cx: &Context<'_>, occ: &str, conn: &str) -> Option<Pose> {
        let body = self.0.get(occ)?;
        if let Some(frame) = super::place::connector_frame(cx, occ, conn) {
            return Some(body.then(&frame));
        }
        let c = cx.connector(occ, conn)?;
        let thickness = cx.interface(occ).and_then(|i| i.thickness_mm);
        let fp = crate::pose::footprint(c.placement.as_ref()?, thickness)?;
        Some(body.then(&fp))
    }

    /// A placed occurrence's body origin in root frame (mm), used as an airwire fallback when a connector has no datum.
    pub(crate) fn occurrence_origin(&self, occ: &str) -> Option<Vec3> {
        self.0.get(occ).map(|p| p.t)
    }

    /// Where a board connector's pads land on its mating face, root frame, mm: `None` unless
    /// the occurrence is placed and the connector has a footprint and a datum. Each pad goes
    /// from the footprint (library frame, y down, as the datum) along the datum normal onto
    /// the datum's plane, where the harness side's contacts meet it.
    pub(crate) fn pad_points(
        &self,
        cx: &Context<'_>,
        occ: &str,
        conn: &str,
    ) -> Option<impl Fn([f64; 2]) -> Vec3> {
        let c = cx.connector(occ, conn)?;
        let thickness = cx.interface(occ).and_then(|i| i.thickness_mm);
        let on_body = self
            .0
            .get(occ)?
            .then(&crate::pose::footprint(&c.placement?, thickness)?);
        let datum = self.connector_pose(cx, occ, conn)?;
        let (origin, normal) = (datum.t, datum.vector([0.0, 0.0, 1.0]));
        Some(move |pad: [f64; 2]| {
            let p = on_body.point(crate::pose::library([pad[0], pad[1], 0.0]));
            let off: f64 = (0..3).map(|i| (p[i] - origin[i]) * normal[i]).sum();
            [0, 1, 2].map(|i| ((p[i] - off * normal[i]) * 1000.0).round() / 1000.0)
        })
    }

    /// Every placed occurrence's body boxes, boxed in the root frame, sorted by occurrence id.
    pub(crate) fn boxes(&self, cx: &Context<'_>) -> Vec<Body> {
        let mut out: Vec<Body> = self
            .0
            .iter()
            .filter_map(|(occ, pose)| Some((occ, pose, cx.interface(occ)?)))
            .flat_map(|(occ, pose, interface)| {
                interface.body_boxes.iter().map(move |b| Body {
                    occ: occ.clone(),
                    aabb: clearance::placed_box(pose, *b),
                })
            })
            .collect();
        out.sort_by(|a, b| a.occ.cmp(&b.occ));
        out
    }

    /// A connector's datum origin in the root frame, when its occurrence is placed.
    fn connector_origin(&self, cx: &Context<'_>, occ: &str, conn: &str) -> Option<Vec3> {
        Some(self.connector_pose(cx, occ, conn)?.t)
    }
}

/// Each placed body's box in the placement's root frame, mm, a package's boxes each placed by
/// its pose: what a release freezes so a package of it has a body (R3).
pub fn placed_boxes(placement: &PlacementView, interfaces: &Interfaces) -> Vec<(Vec3, Vec3)> {
    let mut placed: Vec<(String, Pose)> = Bodies::new(Some(placement)).0.into_iter().collect();
    placed.sort_by(|a, b| a.0.cmp(&b.0));
    placed
        .iter()
        .filter_map(|(occ, pose)| Some((pose, interfaces.get(occ)?)))
        .flat_map(|(pose, i)| i.body_boxes.iter().map(|b| clearance::placed_box(pose, *b)))
        .map(|b| (b.lo, b.hi))
        .collect()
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
    /// For an unrouted bundle with both anchors placed: the suggested waypoints (R3).
    pub suggested: Option<Vec<Vec3>>,
    /// The suggested route's length from `a` through its waypoints to `b`, mm.
    pub suggested_mm: Option<f64>,
    /// For a routed bundle: the occurrences its polyline passes through (R5), sorted.
    pub collides: Vec<String>,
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

/// Where a harness point sits in the root frame by itself: an end at its connector's datum
/// origin, a node at its pose.
fn fixed_anchor(cx: &Context<'_>, bodies: &Bodies, h: &Harness, point: &str) -> Option<Vec3> {
    if let Some(end) = h.end(point) {
        let (occ, conn) = end.bound()?;
        return bodies.connector_origin(cx, occ, conn);
    }
    h.node(point)?.pose.map(|p| [p.x, p.y, p.z])
}

/// The clearance search a derived node position may use: the bodies, the pathway network and
/// the expansion budget shared with the bundles' suggestions.
type Search<'s> = (&'s [Body], &'s super::pathways::Network, &'s mut usize);

/// Every harness point that has a 3D position. A node the author has not placed follows the
/// parts it joins whenever they move: between two placed points it sits halfway along the
/// clear route between them (with `search`), else at the centroid of the placed points its
/// bundles join, worked outward through chains of unplaced nodes. A pose the author sets wins.
fn anchors(
    cx: &Context<'_>,
    bodies: &Bodies,
    h: &Harness,
    mut search: Option<Search<'_>>,
) -> HashMap<String, Vec3> {
    let mut at: HashMap<String, Vec3> = HashMap::new();
    for point in h.bundles.iter().flat_map(|b| [b.a.as_str(), b.b.as_str()]) {
        if !at.contains_key(point)
            && let Some(p) = fixed_anchor(cx, bodies, h, point)
        {
            at.insert(point.to_owned(), p);
        }
    }
    loop {
        let found: Vec<(String, Vec3)> = h
            .nodes
            .iter()
            .filter(|n| n.pose.is_none() && !at.contains_key(&n.id))
            .filter_map(|node| {
                derived(cx, bodies, h, &node.id, &at, search.as_mut()).map(|p| (node.id.clone(), p))
            })
            .collect();
        if found.is_empty() {
            return at;
        }
        at.extend(found);
    }
}

/// Where unplaced node `id` sits, from the placed points its bundles join (see `anchors`).
fn derived(
    cx: &Context<'_>,
    bodies: &Bodies,
    h: &Harness,
    id: &str,
    at: &HashMap<String, Vec3>,
    search: Option<&mut Search<'_>>,
) -> Option<Vec3> {
    let near: Vec<(&str, Vec3)> = h
        .bundles
        .iter()
        .filter_map(|b| {
            let other = if b.a == id {
                &b.b
            } else if b.b == id {
                &b.a
            } else {
                return None;
            };
            at.get(other).map(|p| (other.as_str(), *p))
        })
        .collect();
    if near.is_empty() {
        return None;
    }
    let n = near.len() as f64;
    let mean = [0, 1, 2].map(|i| near.iter().map(|(_, p)| p[i]).sum::<f64>() / n);
    let along = match (near.as_slice(), search) {
        ([(a, pa), (b, pb)], Some((boxes, network, budget))) => {
            let (sa, sb) = (
                search_anchor(cx, bodies, h, a, *pa),
                search_anchor(cx, bodies, h, b, *pb),
            );
            clearance::suggest(&sa, &sb, boxes, network, budget).map(|route| {
                let mut path = vec![*pa];
                path.extend(route);
                path.push(*pb);
                halfway(&path)
            })
        }
        _ => None,
    };
    Some(along.unwrap_or(mean))
}

/// The point halfway along a polyline by length.
fn halfway(points: &[Vec3]) -> Vec3 {
    let mut left = length(points) / 2.0;
    for w in points.windows(2) {
        let run = norm(sub(w[1], w[0]));
        if run >= left && run > 0.0 {
            let t = left / run;
            return [0, 1, 2].map(|i| w[0][i] + (w[1][i] - w[0][i]) * t);
        }
        left -= run;
    }
    points[points.len() - 1]
}

/// The points bundles join that have no 3D position, by name: an end whose occurrence is
/// unplaced or whose connector has no datum, or a node with no pose.
fn unplaced(cx: &Context<'_>, bodies: &Bodies, h: &Harness) -> Vec<String> {
    let at = anchors(cx, bodies, h, None);
    let mut ids: Vec<&str> = Vec::new();
    for point in h.bundles.iter().flat_map(|b| [b.a.as_str(), b.b.as_str()]) {
        if !ids.contains(&point) && !at.contains_key(point) {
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

/// Space left between what is placed and an occurrence the fix places beside it, mm.
const BESIDE_GAP_MM: f64 = 50.0;

/// One warning per unplaced occurrence a harness end is bound to: it keeps the harness
/// from routing. Its fix gives the occurrence a free pose clear of everything placed, on
/// +X, so it can be routed and moved from there.
fn unplaced_occurrences(
    cx: &Context<'_>,
    bodies: &Bodies,
    h: &Harness,
    findings: &mut Findings<'_>,
) {
    let mut seen: Vec<&str> = Vec::new();
    let mut edge_cache: Option<f64> = None;
    for (occ, _) in h.ends.iter().filter_map(|e| e.bound()) {
        if bodies.0.contains_key(occ) || seen.contains(&occ) || cx.interface(occ).is_none() {
            continue;
        }
        seen.push(occ);
        let edge = *edge_cache.get_or_insert_with(|| {
            bodies
                .boxes(cx)
                .iter()
                .map(|b| b.aabb.hi[0])
                .fold(0.0_f64, f64::max)
        });
        let own = cx.interface(occ).map_or(0.0, |i| {
            i.body_boxes.iter().map(|b| b.0[0]).fold(0.0_f64, f64::min)
        });
        let x = ((edge + BESIDE_GAP_MM - own) * 1000.0).round() / 1000.0;
        let op = serde_json::json!({ "op": "set-pose", "id": occ,
            "pose": { "x": x, "y": 0.0, "z": 0.0, "rx": 0.0, "ry": 0.0, "rz": 0.0 } });
        findings.add_with(
            ("harness.occurrence-unplaced", Severity::Warning),
            occ,
            format!(
                "{} has no 3D position, so {} cannot be routed",
                cx.name(occ),
                h.name
            ),
            [occ],
            Some(Action::Op(OpAction {
                kind: "set-pose",
                op,
            })),
        );
    }
}

/// A harness point as the clearance search sees it: an end with its datum normal and occurrence.
fn search_anchor<'h>(
    cx: &Context<'_>,
    bodies: &Bodies,
    h: &'h Harness,
    point: &str,
    at: Vec3,
) -> Anchor<'h> {
    let bound = h.end(point).and_then(|e| e.bound());
    let normal = bound
        .and_then(|(occ, conn)| bodies.connector_pose(cx, occ, conn))
        .map(|p| [p.r[0][2], p.r[1][2], p.r[2][2]]);
    Anchor {
        at,
        normal,
        occ: bound.map(|(occ, _)| occ),
    }
}

/// Each bundle's polyline when both anchors are placed; a routed one's length, minimum bend
/// and the bodies it passes through; an unrouted one's suggested route.
pub(crate) fn routed(cx: &Context<'_>, bodies: &Bodies, h: &Harness) -> HashMap<String, Routed> {
    let mut out = HashMap::new();
    let boxes = bodies.boxes(cx);
    let mut budget = clearance::EXPANSIONS;
    let network = super::pathways::Network::new(&cx.document.pathways);
    let at = anchors(cx, bodies, h, Some((&boxes, &network, &mut budget)));
    for bundle in &h.bundles {
        let (Some(&a), Some(&b)) = (at.get(&bundle.a), at.get(&bundle.b)) else {
            continue;
        };
        let mut points = vec![a];
        points.extend(bundle.route.iter().flatten().map(|p| p.xyz()));
        points.push(b);
        let routed = bundle.route.is_some();
        let (sa, sb) = (
            search_anchor(cx, bodies, h, &bundle.a, a),
            search_anchor(cx, bodies, h, &bundle.b, b),
        );
        let suggested = if routed {
            None
        } else {
            clearance::suggest(&sa, &sb, &boxes, &network, &mut budget)
                .map(|s| s.into_iter().map(|p| p.map(round)).collect())
        };
        let collides = if routed {
            clearance::collisions(&points, &boxes, sa.occ, sb.occ)
                .into_iter()
                .map(str::to_owned)
                .collect()
        } else {
            Vec::new()
        };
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
                suggested_mm: suggested
                    .as_ref()
                    .map(|s: &Vec<Vec3>| round(length(&[vec![a], s.clone(), vec![b]].concat()))),
                suggested,
                collides,
            },
        );
    }
    out
}

/// Each bundle's length as used (D55): typed, else routed, else along its suggested route; with its source.
pub(crate) type Lengths = HashMap<String, (f64, &'static str)>;

pub(crate) fn lengths(h: &Harness, routed: &HashMap<String, Routed>) -> Lengths {
    h.bundles
        .iter()
        .filter_map(|b| {
            let route = routed.get(&b.id);
            let used = match (
                b.length_mm,
                route.and_then(|r| r.routed_mm),
                route.and_then(|r| r.suggested_mm),
            ) {
                (Some(typed), _, _) => (typed, "typed"),
                (None, Some(r), _) => (r, "routed"),
                (None, None, Some(s)) => (s, "suggested"),
                (None, None, None) => return None,
            };
            Some((b.id.clone(), used))
        })
        .collect()
}

/// `none` when a bundle on the route has no length, `suggested` when any length follows a
/// suggestion, `routed` when any is routed, else `typed`.
pub(crate) fn source(lengths: &Lengths, route: Option<&[String]>) -> &'static str {
    let Some(route) = route else {
        return "none";
    };
    let mut found = "typed";
    for id in route {
        match lengths.get(id) {
            None => return "none",
            Some((_, "suggested")) => found = "suggested",
            Some((_, "routed")) if found != "suggested" => found = "routed",
            Some(_) => {}
        }
    }
    found
}

/// The summed length of `bundles`; None when any has none.
pub(crate) fn sum(lengths: &Lengths, bundles: &[String]) -> Option<f64> {
    bundles.iter().map(|id| lengths.get(id).map(|l| l.0)).sum()
}

/// `harness.unplaced`, `harness.length-mismatch`, `harness.tight-bend` and `harness.od-missing`
/// for one harness. Uses each bundle's already-packed cross-section OD (avoiding duplicate packing).
pub(crate) fn checks(
    cx: &Context<'_>,
    bodies: &Bodies,
    h: &Harness,
    routed: &HashMap<String, Routed>,
    bundles: &[BundleOut],
    findings: &mut Findings<'_>,
) {
    unplaced_occurrences(cx, bodies, h, findings);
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
        if !r.collides.is_empty() {
            let names: Vec<String> = r.collides.iter().map(|o| cx.name(o).to_owned()).collect();
            findings.add(
                "harness.route-collides",
                Severity::Warning,
                &subject,
                format!(
                    "{}: {} passes through {}",
                    h.name,
                    bundle.id,
                    super::harness::listed(&names)
                ),
                [h.id.as_str()],
            );
        }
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
        let Some(d) = bundles
            .iter()
            .find(|b| b.id == bundle.id)
            .and_then(|b| b.section.as_ref().map(|s| s.packed_mm))
        else {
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
