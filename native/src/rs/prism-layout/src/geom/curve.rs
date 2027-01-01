//! Centreline pieces: straight segments and true circular arcs.

use super::{BBox, EPS, Pt, closest_on_segment, segment_crossing, segment_distance};
use std::f64::consts::TAU;

/// A circular arc from `start` through `mid` to `end`.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Arc {
    pub start: Pt,
    pub mid: Pt,
    pub end: Pt,
    pub center: Pt,
    pub radius: f64,
    /// Angle of `start` seen from the centre.
    pub start_angle: f64,
    /// Signed sweep in radians, `(-TAU, TAU]`.
    pub sweep: f64,
}

/// One centreline piece.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Seg {
    Line(Pt, Pt),
    Arc(Arc),
}

fn angle_of(center: Pt, point: Pt) -> f64 {
    libm::atan2(point.y - center.y, point.x - center.x)
}

fn circle_center(a: Pt, b: Pt, c: Pt) -> Option<Pt> {
    let d = 2.0 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
    if d.abs() < 1.0e-12 {
        return None;
    }
    let (a2, b2, c2) = (a.dot(a), b.dot(b), c.dot(c));
    Some(Pt::new(
        (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d,
        (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d,
    ))
}

/// Append the arc `start`–`mid`–`end` to `out`; three collinear points become
/// the polyline through them, as KiCad's route length counts them.
pub fn push_arc(out: &mut Vec<Seg>, start: Pt, mid: Pt, end: Pt) {
    let full_circle = start.dist(end) < EPS && start.dist(mid) > EPS;
    let center = if full_circle {
        Some((start + mid) * 0.5)
    } else {
        circle_center(start, mid, end)
    };
    let Some(center) = center else {
        out.push(Seg::Line(start, mid));
        out.push(Seg::Line(mid, end));
        return;
    };
    let start_angle = angle_of(center, start);
    let sweep = if full_circle {
        TAU
    } else {
        let to_end = (angle_of(center, end) - start_angle).rem_euclid(TAU);
        let to_mid = (angle_of(center, mid) - start_angle).rem_euclid(TAU);
        if to_mid <= to_end {
            to_end
        } else {
            to_end - TAU
        }
    };
    out.push(Seg::Arc(Arc {
        start,
        mid,
        end,
        center,
        radius: center.dist(start),
        start_angle,
        sweep,
    }));
}

impl Arc {
    /// The point at `fraction` of the sweep.
    #[must_use]
    pub fn at(&self, fraction: f64) -> Pt {
        let angle = self.start_angle + self.sweep * fraction;
        self.center + Pt::new(angle.cos(), angle.sin()) * self.radius
    }

    /// The fraction of the sweep at which `angle` lies, if the arc covers it.
    fn fraction_of(&self, angle: f64) -> Option<f64> {
        let delta = if self.sweep >= 0.0 {
            (angle - self.start_angle).rem_euclid(TAU)
        } else {
            (self.start_angle - angle).rem_euclid(TAU)
        };
        let total = self.sweep.abs();
        if total < 1.0e-12 {
            return None;
        }
        if delta <= total + 1.0e-12 {
            Some((delta / total).min(1.0))
        } else if (TAU - delta).abs() < 1.0e-9 {
            Some(0.0)
        } else {
            None
        }
    }

    fn closest(&self, point: Pt) -> (Pt, f64) {
        let out = point - self.center;
        if out.len() > EPS
            && let Some(fraction) = self.fraction_of(libm::atan2(out.y, out.x))
        {
            return (self.center + out.unit() * self.radius, fraction);
        }
        if point.dist(self.start) <= point.dist(self.end) {
            (self.start, 0.0)
        } else {
            (self.end, 1.0)
        }
    }

    fn bbox(&self) -> BBox {
        let mut bounds = BBox::of_segment(self.start, self.end);
        for quadrant in 0..4 {
            let angle = f64::from(quadrant) * TAU / 4.0;
            if self.fraction_of(angle).is_some() {
                bounds.include(self.center + Pt::new(angle.cos(), angle.sin()) * self.radius);
            }
        }
        bounds
    }

    fn contains_point_angle(&self, point: Pt) -> bool {
        let out = point - self.center;
        out.len() > EPS && self.fraction_of(libm::atan2(out.y, out.x)).is_some()
    }
}

impl Seg {
    /// First point.
    #[must_use]
    pub fn start(&self) -> Pt {
        match self {
            Self::Line(a, _) => *a,
            Self::Arc(arc) => arc.start,
        }
    }

    /// Last point.
    #[must_use]
    pub fn end(&self) -> Pt {
        match self {
            Self::Line(_, b) => *b,
            Self::Arc(arc) => arc.end,
        }
    }

    /// Centreline length (libm, so totals match `route-metrics`).
    #[must_use]
    pub fn length(&self) -> f64 {
        match self {
            Self::Line(a, b) => libm::hypot(b.x - a.x, b.y - a.y),
            Self::Arc(arc) => arc.radius * arc.sweep.abs(),
        }
    }

    /// The point at `fraction` of the length.
    #[must_use]
    pub fn point_at(&self, fraction: f64) -> Pt {
        match self {
            Self::Line(a, b) => *a + (*b - *a) * fraction,
            Self::Arc(arc) => arc.at(fraction),
        }
    }

    /// The unit direction of travel at `fraction`.
    #[must_use]
    pub fn tangent_at(&self, fraction: f64) -> Pt {
        match self {
            Self::Line(a, b) => (*b - *a).unit(),
            Self::Arc(arc) => {
                let angle = arc.start_angle + arc.sweep * fraction;
                Pt::new(-angle.sin(), angle.cos()) * arc.sweep.signum()
            }
        }
    }

    /// The nearest point of the piece and its length fraction.
    #[must_use]
    pub fn closest(&self, point: Pt) -> (Pt, f64) {
        match self {
            Self::Line(a, b) => closest_on_segment(point, *a, *b),
            Self::Arc(arc) => arc.closest(point),
        }
    }

    /// The exact extent of the centreline.
    #[must_use]
    pub fn bbox(&self) -> BBox {
        match self {
            Self::Line(a, b) => BBox::of_segment(*a, *b),
            Self::Arc(arc) => arc.bbox(),
        }
    }

    /// Append straight chords within `tolerance` of the piece: every point
    /// after the first.
    pub fn flatten_into(&self, out: &mut Vec<Pt>, tolerance: f64) {
        match self {
            Self::Line(_, b) => out.push(*b),
            Self::Arc(arc) => {
                let ratio = (1.0 - tolerance / arc.radius.max(tolerance)).clamp(-1.0, 1.0);
                let step = (2.0 * ratio.acos()).max(0.02);
                let count = (arc.sweep.abs() / step).ceil().clamp(1.0, 512.0) as usize;
                for index in 1..count {
                    out.push(arc.at(index as f64 / count as f64));
                }
                out.push(arc.end);
            }
        }
    }

    /// The least distance to `other` and a witness point on each.
    #[must_use]
    pub fn distance(&self, other: &Self) -> (f64, Pt, Pt) {
        match (self, other) {
            (Self::Line(a0, a1), Self::Line(b0, b1)) => segment_distance(*a0, *a1, *b0, *b1),
            (Self::Line(a, b), Self::Arc(arc)) => line_arc(*a, *b, arc),
            (Self::Arc(arc), Self::Line(a, b)) => {
                let (d, on_line, on_arc) = line_arc(*a, *b, arc);
                (d, on_arc, on_line)
            }
            (Self::Arc(first), Self::Arc(second)) => arc_arc(first, second),
        }
    }

    /// Length fractions of `self` where it crosses `other`.
    pub fn crossings(&self, other: &Self, out: &mut Vec<f64>) {
        match (self, other) {
            (Self::Line(a0, a1), Self::Line(b0, b1)) => {
                if let Some((_, t, _)) = segment_crossing(*a0, *a1, *b0, *b1) {
                    out.push(t);
                }
            }
            (Self::Line(a, b), Self::Arc(arc)) => {
                for (point, t) in line_circle(*a, *b, arc.center, arc.radius) {
                    if arc.contains_point_angle(point) {
                        out.push(t);
                    }
                }
            }
            (Self::Arc(arc), Self::Line(a, b)) => {
                for (point, _) in line_circle(*a, *b, arc.center, arc.radius) {
                    if arc.contains_point_angle(point) {
                        out.push(arc.closest(point).1);
                    }
                }
            }
            (Self::Arc(first), Self::Arc(second)) => {
                for point in circle_circle(first, second) {
                    out.push(first.closest(point).1);
                }
            }
        }
    }
}

/// Points of segment `a`–`b` on the circle, with their segment parameters.
fn line_circle(a: Pt, b: Pt, center: Pt, radius: f64) -> Vec<(Pt, f64)> {
    let d = b - a;
    let f = a - center;
    let qa = d.dot(d);
    if qa < EPS * EPS {
        return Vec::new();
    }
    let qb = 2.0 * f.dot(d);
    let qc = f.dot(f) - radius * radius;
    let disc = qb * qb - 4.0 * qa * qc;
    if disc < 0.0 {
        return Vec::new();
    }
    let root = disc.sqrt();
    [(-qb - root) / (2.0 * qa), (-qb + root) / (2.0 * qa)]
        .into_iter()
        .filter(|t| (0.0..=1.0).contains(t))
        .map(|t| (a + d * t, t))
        .collect()
}

/// Where the two arcs' circles meet, limited to both arcs.
fn circle_circle(a: &Arc, b: &Arc) -> Vec<Pt> {
    let delta = b.center - a.center;
    let distance = delta.len();
    if distance < EPS || distance > a.radius + b.radius || distance < (a.radius - b.radius).abs() {
        return Vec::new();
    }
    let along = (a.radius.powi(2) - b.radius.powi(2) + distance.powi(2)) / (2.0 * distance);
    let height = (a.radius.powi(2) - along.powi(2)).max(0.0).sqrt();
    let unit = delta.unit();
    let base = a.center + unit * along;
    let normal = Pt::new(-unit.y, unit.x) * height;
    [base + normal, base - normal]
        .into_iter()
        .filter(|p| a.contains_point_angle(*p) && b.contains_point_angle(*p))
        .collect()
}

/// Keep the closer of `best` and the pair.
fn closer(best: &mut (f64, Pt, Pt), a: Pt, b: Pt) {
    let distance = a.dist(b);
    if distance < best.0 {
        *best = (distance, a, b);
    }
}

fn line_arc(a: Pt, b: Pt, arc: &Arc) -> (f64, Pt, Pt) {
    for (point, _) in line_circle(a, b, arc.center, arc.radius) {
        if arc.contains_point_angle(point) {
            return (0.0, point, point);
        }
    }
    let mut best = (f64::INFINITY, a, arc.start);
    for end in [a, b] {
        closer(&mut best, end, arc.closest(end).0);
    }
    for end in [arc.start, arc.end] {
        closer(&mut best, closest_on_segment(end, a, b).0, end);
    }
    let (near, _) = closest_on_segment(arc.center, a, b);
    closer(&mut best, near, arc.closest(near).0);
    best
}

fn arc_arc(first: &Arc, second: &Arc) -> (f64, Pt, Pt) {
    if let Some(point) = circle_circle(first, second).first() {
        return (0.0, *point, *point);
    }
    let mut best = (f64::INFINITY, first.start, second.start);
    for end in [first.start, first.end] {
        closer(&mut best, end, second.closest(end).0);
    }
    for end in [second.start, second.end] {
        closer(&mut best, first.closest(end).0, end);
    }
    let delta = second.center - first.center;
    if delta.len() < EPS {
        return best;
    }
    let unit = delta.unit();
    for sa in [-1.0, 1.0] {
        let on_first = first.center + unit * (sa * first.radius);
        for sb in [-1.0, 1.0] {
            let on_second = second.center + unit * (sb * second.radius);
            if first.contains_point_angle(on_first) && second.contains_point_angle(on_second) {
                closer(&mut best, on_first, on_second);
            }
        }
    }
    best
}

#[cfg(test)]
mod tests {
    use super::*;

    fn quarter() -> Seg {
        let mut out = Vec::new();
        let s = std::f64::consts::FRAC_1_SQRT_2;
        push_arc(
            &mut out,
            Pt::new(1.0, 0.0),
            Pt::new(s, s),
            Pt::new(0.0, 1.0),
        );
        out[0]
    }

    #[test]
    fn an_arc_measures_its_length_and_bounds() {
        let arc = quarter();
        assert!((arc.length() - std::f64::consts::FRAC_PI_2).abs() < 1e-9);
        let b = arc.bbox();
        assert!(b.max_x <= 1.0 + 1e-9 && b.max_y <= 1.0 + 1e-9 && b.min_x.abs() < 1e-9);
    }

    #[test]
    fn distances_to_an_arc_are_exact() {
        let arc = quarter();
        let line = Seg::Line(Pt::new(2.0, 2.0), Pt::new(3.0, 3.0));
        let (d, _, _) = line.distance(&arc);
        assert!((d - (8f64.sqrt() - 1.0)).abs() < 1e-9);
        let crossing = Seg::Line(Pt::new(0.0, 0.0), Pt::new(2.0, 2.0));
        assert!(crossing.distance(&arc).0 < 1e-12);
    }

    #[test]
    fn collinear_arcs_become_polylines() {
        let mut out = Vec::new();
        push_arc(
            &mut out,
            Pt::new(0.0, 0.0),
            Pt::new(1.0, 0.0),
            Pt::new(2.0, 0.0),
        );
        assert_eq!(out.len(), 2);
    }

    fn arc_of(center: Pt, radius: f64, start_deg: f64, mid_deg: f64, end_deg: f64) -> Seg {
        let pt = |deg: f64| {
            let rad = deg.to_radians();
            center + Pt::new(rad.cos(), rad.sin()) * radius
        };
        let mut out = Vec::new();
        push_arc(&mut out, pt(start_deg), pt(mid_deg), pt(end_deg));
        assert_eq!(out.len(), 1);
        out[0]
    }

    #[test]
    fn concentric_arcs_spanning_zero_measure_radial_gap() {
        let center = Pt::new(10.0, -5.0);
        // Identical angle spans covering 0° (same and opposite sweep directions).
        let inner = arc_of(center, 2.0, -45.0, 0.0, 45.0);
        let outer = arc_of(center, 5.0, -45.0, 0.0, 45.0);
        let outer_cw = arc_of(center, 5.0, 45.0, 0.0, -45.0);
        let (d, a, b) = inner.distance(&outer);
        assert!((d - 3.0).abs() < 1e-9, "got {d}");
        assert!((a.dist(center) - 2.0).abs() < 1e-9);
        assert!((b.dist(center) - 5.0).abs() < 1e-9);
        assert!((inner.distance(&outer_cw).0 - 3.0).abs() < 1e-9);

        // Partial angular overlap covering 0°.
        let left = arc_of(center, 2.0, -60.0, 0.0, 15.0);
        let right = arc_of(center, 5.0, -15.0, 0.0, 60.0);
        assert!((left.distance(&right).0 - 3.0).abs() < 1e-9);
    }

    #[test]
    fn concentric_nested_and_full_circle_arcs_measure_radial_gap() {
        let center = Pt::new(0.0, 0.0);
        let wide_inner = arc_of(center, 2.0, -60.0, 0.0, 60.0);
        let narrow_outer = arc_of(center, 5.0, -20.0, 0.0, 20.0);
        assert!((wide_inner.distance(&narrow_outer).0 - 3.0).abs() < 1e-9);
        assert!((narrow_outer.distance(&wide_inner).0 - 3.0).abs() < 1e-9);

        let full_inner = arc_of(center, 2.0, 0.0, 180.0, 0.0);
        let full_outer = arc_of(center, 5.0, 0.0, 180.0, 0.0);
        let off_zero = arc_of(center, 5.0, 60.0, 90.0, 120.0);
        assert!((full_inner.distance(&full_outer).0 - 3.0).abs() < 1e-9);
        assert!((full_inner.distance(&off_zero).0 - 3.0).abs() < 1e-9);
    }

    #[test]
    fn concentric_disjoint_and_equal_radius_arcs() {
        let center = Pt::new(0.0, 0.0);
        // Disjoint arcs with different radii: nearest endpoints are at 30° (r=2) and 60° (r=5).
        let a = arc_of(center, 2.0, -30.0, 0.0, 30.0);
        let b = arc_of(center, 5.0, 60.0, 90.0, 120.0);
        let expected = (2.0_f64.powi(2) + 5.0_f64.powi(2)
            - 2.0 * 2.0 * 5.0 * 30.0_f64.to_radians().cos())
        .sqrt();
        assert!((a.distance(&b).0 - expected).abs() < 1e-9);

        // Equal-radius overlapping arcs spanning 0° touch (distance 0).
        let overlap_a = arc_of(center, 3.0, -45.0, 0.0, 45.0);
        let overlap_b = arc_of(center, 3.0, -15.0, 0.0, 60.0);
        assert!(overlap_a.distance(&overlap_b).0 < 1e-9);

        // Equal-radius disjoint arcs: nearest endpoints at 30° and 150° (chord = 2 * 3 * cos(30°)).
        let disjoint_a = arc_of(center, 3.0, -30.0, 0.0, 30.0);
        let disjoint_b = arc_of(center, 3.0, 150.0, 180.0, 210.0);
        let expected_chord = 2.0 * 3.0 * 30.0_f64.to_radians().cos();
        assert!((disjoint_a.distance(&disjoint_b).0 - expected_chord).abs() < 1e-9);
    }
}
