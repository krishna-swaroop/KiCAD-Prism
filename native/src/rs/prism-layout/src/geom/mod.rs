//! Plane geometry in board millimetres (KiCad's frame: +x right, +y down).
//!
//! Every copper primitive is a *core* (a point, an open chain of segments or
//! a closed region with holes) grown by a radius: the Minkowski sum of the
//! core with a disk. That one form covers vias and round pads (point),
//! tracks and capsules (chain), rectangles, rounded rectangles, trapezoids
//! and zone fills (region), so distance and overlap reduce to segment
//! arithmetic between cores minus the two radii, exactly.

pub mod curve;
pub mod grid;
pub mod poly;
pub mod shape;

use std::ops::{Add, Mul, Sub};

/// Lengths below this (one nanometre) are zero.
pub const EPS: f64 = 1.0e-6;

/// A point (or vector) in millimetres.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Pt {
    pub x: f64,
    pub y: f64,
}

impl Pt {
    /// `(x, y)`.
    #[must_use]
    pub const fn new(x: f64, y: f64) -> Self {
        Self { x, y }
    }

    /// Dot product.
    #[must_use]
    pub fn dot(self, other: Self) -> f64 {
        self.x * other.x + self.y * other.y
    }

    /// The z of the cross product.
    #[must_use]
    pub fn cross(self, other: Self) -> f64 {
        self.x * other.y - self.y * other.x
    }

    /// Euclidean length.
    #[must_use]
    pub fn len(self) -> f64 {
        self.x.hypot(self.y)
    }

    /// Distance to `other`.
    #[must_use]
    pub fn dist(self, other: Self) -> f64 {
        (self - other).len()
    }

    /// The unit vector, or zero for a zero vector.
    #[must_use]
    pub fn unit(self) -> Self {
        let length = self.len();
        if length < EPS {
            Self::default()
        } else {
            self * (1.0 / length)
        }
    }

    /// `[x, y]` rounded to the nanometre, for output.
    #[must_use]
    pub fn json(self) -> [f64; 2] {
        [round_mm(self.x), round_mm(self.y)]
    }
}

impl Add for Pt {
    type Output = Self;
    fn add(self, other: Self) -> Self {
        Self::new(self.x + other.x, self.y + other.y)
    }
}

impl Sub for Pt {
    type Output = Self;
    fn sub(self, other: Self) -> Self {
        Self::new(self.x - other.x, self.y - other.y)
    }
}

impl Mul<f64> for Pt {
    type Output = Self;
    fn mul(self, factor: f64) -> Self {
        Self::new(self.x * factor, self.y * factor)
    }
}

/// Round millimetres to the nanometre (six decimals) for output.
#[must_use]
pub fn round_mm(value: f64) -> f64 {
    let rounded = (value * 1.0e6).round() / 1.0e6;
    if rounded == 0.0 { 0.0 } else { rounded }
}

/// Round to `digits` decimals for output.
#[must_use]
pub fn round_to(value: f64, digits: i32) -> f64 {
    let scale = 10f64.powi(digits);
    let rounded = (value * scale).round() / scale;
    if rounded == 0.0 { 0.0 } else { rounded }
}

/// An axis-aligned box; empty when `min > max`.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct BBox {
    pub min_x: f64,
    pub min_y: f64,
    pub max_x: f64,
    pub max_y: f64,
}

impl BBox {
    /// The empty box.
    #[must_use]
    pub const fn empty() -> Self {
        Self {
            min_x: f64::INFINITY,
            min_y: f64::INFINITY,
            max_x: f64::NEG_INFINITY,
            max_y: f64::NEG_INFINITY,
        }
    }

    /// The box of `x, y, width, height`.
    #[must_use]
    pub fn from_xywh(x: f64, y: f64, width: f64, height: f64) -> Self {
        Self {
            min_x: x,
            min_y: y,
            max_x: x + width,
            max_y: y + height,
        }
    }

    /// The square of half side `radius` around `center`.
    #[must_use]
    pub fn around(center: Pt, radius: f64) -> Self {
        Self {
            min_x: center.x - radius,
            min_y: center.y - radius,
            max_x: center.x + radius,
            max_y: center.y + radius,
        }
    }

    /// True when nothing was included.
    #[must_use]
    pub fn is_empty(&self) -> bool {
        self.min_x > self.max_x || self.min_y > self.max_y
    }

    /// Grow to include `point`.
    pub fn include(&mut self, point: Pt) {
        self.min_x = self.min_x.min(point.x);
        self.min_y = self.min_y.min(point.y);
        self.max_x = self.max_x.max(point.x);
        self.max_y = self.max_y.max(point.y);
    }

    /// Grow to include `other`.
    pub fn include_box(&mut self, other: &Self) {
        if other.is_empty() {
            return;
        }
        self.min_x = self.min_x.min(other.min_x);
        self.min_y = self.min_y.min(other.min_y);
        self.max_x = self.max_x.max(other.max_x);
        self.max_y = self.max_y.max(other.max_y);
    }

    /// This box grown by `amount` on every side.
    #[must_use]
    pub fn grown(&self, amount: f64) -> Self {
        Self {
            min_x: self.min_x - amount,
            min_y: self.min_y - amount,
            max_x: self.max_x + amount,
            max_y: self.max_y + amount,
        }
    }

    /// Width.
    #[must_use]
    pub fn width(&self) -> f64 {
        (self.max_x - self.min_x).max(0.0)
    }

    /// Height.
    #[must_use]
    pub fn height(&self) -> f64 {
        (self.max_y - self.min_y).max(0.0)
    }

    /// Centre.
    #[must_use]
    pub fn center(&self) -> Pt {
        Pt::new(
            (self.min_x + self.max_x) / 2.0,
            (self.min_y + self.max_y) / 2.0,
        )
    }

    /// True when the boxes share any point.
    #[must_use]
    pub fn intersects(&self, other: &Self) -> bool {
        self.min_x <= other.max_x
            && other.min_x <= self.max_x
            && self.min_y <= other.max_y
            && other.min_y <= self.max_y
    }

    /// True when `point` is inside or on the box.
    #[must_use]
    pub fn contains(&self, point: Pt) -> bool {
        point.x >= self.min_x
            && point.x <= self.max_x
            && point.y >= self.min_y
            && point.y <= self.max_y
    }

    /// The least distance between the boxes (0 when they meet).
    #[must_use]
    pub fn distance(&self, other: &Self) -> f64 {
        let dx = (other.min_x - self.max_x)
            .max(self.min_x - other.max_x)
            .max(0.0);
        let dy = (other.min_y - self.max_y)
            .max(self.min_y - other.max_y)
            .max(0.0);
        dx.hypot(dy)
    }

    /// The least distance from `point` to the box.
    #[must_use]
    pub fn distance_to(&self, point: Pt) -> f64 {
        let dx = (self.min_x - point.x).max(point.x - self.max_x).max(0.0);
        let dy = (self.min_y - point.y).max(point.y - self.max_y).max(0.0);
        dx.hypot(dy)
    }

    /// The box of a segment.
    #[must_use]
    pub fn of_segment(a: Pt, b: Pt) -> Self {
        Self {
            min_x: a.x.min(b.x),
            min_y: a.y.min(b.y),
            max_x: a.x.max(b.x),
            max_y: a.y.max(b.y),
        }
    }

    /// `{x, y, width, height}` for output.
    #[must_use]
    pub fn json(&self) -> serde_json::Value {
        serde_json::json!({
            "x": round_mm(self.min_x),
            "y": round_mm(self.min_y),
            "width": round_mm(self.width()),
            "height": round_mm(self.height()),
        })
    }
}

/// The point of segment `a`–`b` nearest `point`, and its parameter in `0..=1`.
#[must_use]
pub fn closest_on_segment(point: Pt, a: Pt, b: Pt) -> (Pt, f64) {
    let direction = b - a;
    let length2 = direction.dot(direction);
    if length2 < EPS * EPS {
        return (a, 0.0);
    }
    let t = ((point - a).dot(direction) / length2).clamp(0.0, 1.0);
    (a + direction * t, t)
}

/// Where segments `a0`–`a1` and `b0`–`b1` cross, with each parameter, when
/// they cross at one point (parallel overlaps return `None`).
#[must_use]
pub fn segment_crossing(a0: Pt, a1: Pt, b0: Pt, b1: Pt) -> Option<(Pt, f64, f64)> {
    let r = a1 - a0;
    let s = b1 - b0;
    let denominator = r.cross(s);
    if denominator.abs() < 1.0e-18 {
        return None;
    }
    let q = b0 - a0;
    let t = q.cross(s) / denominator;
    let u = q.cross(r) / denominator;
    let slack = 1.0e-12;
    if (-slack..=1.0 + slack).contains(&t) && (-slack..=1.0 + slack).contains(&u) {
        Some((a0 + r * t, t.clamp(0.0, 1.0), u.clamp(0.0, 1.0)))
    } else {
        None
    }
}

/// The least distance between two segments and the witness point on each.
#[must_use]
pub fn segment_distance(a0: Pt, a1: Pt, b0: Pt, b1: Pt) -> (f64, Pt, Pt) {
    if let Some((point, _, _)) = segment_crossing(a0, a1, b0, b1) {
        return (0.0, point, point);
    }
    let candidates = [
        (closest_on_segment(a0, b0, b1).0, a0, true),
        (closest_on_segment(a1, b0, b1).0, a1, true),
        (closest_on_segment(b0, a0, a1).0, b0, false),
        (closest_on_segment(b1, a0, a1).0, b1, false),
    ];
    let mut best = (f64::INFINITY, a0, b0);
    for (on_other, endpoint, from_a) in candidates {
        let distance = on_other.dist(endpoint);
        if distance < best.0 {
            best = if from_a {
                (distance, endpoint, on_other)
            } else {
                (distance, on_other, endpoint)
            };
        }
    }
    best
}

/// Twice the signed area of a ring (positive counter-clockwise in a y-up
/// frame).
#[must_use]
pub fn ring_area2(ring: &[Pt]) -> f64 {
    let mut sum = 0.0;
    for (index, point) in ring.iter().enumerate() {
        let next = ring[(index + 1) % ring.len()];
        sum += point.cross(next);
    }
    sum
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn segments_report_crossings_and_gaps() {
        let (d, a, b) = segment_distance(
            Pt::new(0.0, 0.0),
            Pt::new(2.0, 0.0),
            Pt::new(1.0, -1.0),
            Pt::new(1.0, 1.0),
        );
        assert!(d.abs() < 1e-12 && a == b && (a.x - 1.0).abs() < 1e-12);
        let (d, a, b) = segment_distance(
            Pt::new(0.0, 0.0),
            Pt::new(2.0, 0.0),
            Pt::new(3.0, 1.0),
            Pt::new(3.0, 2.0),
        );
        assert!((d - 2f64.sqrt()).abs() < 1e-12);
        assert_eq!(a, Pt::new(2.0, 0.0));
        assert_eq!(b, Pt::new(3.0, 1.0));
    }

    #[test]
    fn boxes_measure_gaps() {
        let a = BBox::from_xywh(0.0, 0.0, 1.0, 1.0);
        let b = BBox::from_xywh(4.0, 5.0, 1.0, 1.0);
        assert!((a.distance(&b) - 5.0).abs() < 1e-12);
        assert!(a.intersects(&a.grown(0.1)));
    }

    #[test]
    fn rounding_drops_negative_zero() {
        assert_eq!(round_mm(-0.000_000_1).to_bits(), 0f64.to_bits());
        assert!((round_to(1.23456, 2) - 1.23).abs() < 1e-12);
    }
}
