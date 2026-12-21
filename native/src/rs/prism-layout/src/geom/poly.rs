//! `geo` polygons of copper shapes, for exact booleans (union, difference,
//! intersection) and areas.

use super::curve::Seg;
use super::shape::{Core, Shape};
use super::{BBox, EPS, Pt, ring_area2};
use geo::{Area, BooleanOps, Coord, LineString, MultiPolygon, Polygon, unary_union};
use std::collections::HashMap;
use std::f64::consts::{PI, TAU};

/// Chord tolerance of polygonized curves, millimetres.
const TOLERANCE: f64 = 0.001;
/// A loop enclosing less than this (twice its area) is a seam run both ways.
const SEAM_MM2: f64 = 1.0e-9;

fn coord(p: Pt) -> Coord<f64> {
    Coord { x: p.x, y: p.y }
}

fn line(points: &[Pt]) -> LineString<f64> {
    let mut ring: Vec<Coord<f64>> = points.iter().copied().map(coord).collect();
    if let Some(first) = ring.first().copied() {
        ring.push(first);
    }
    LineString::new(ring)
}

/// A polygon with no holes.
#[must_use]
pub fn polygon(points: &[Pt]) -> Polygon<f64> {
    Polygon::new(line(points), Vec::new())
}

/// The rectangle of `extent`.
#[must_use]
pub fn rectangle(extent: &BBox) -> Polygon<f64> {
    polygon(&[
        Pt::new(extent.min_x, extent.min_y),
        Pt::new(extent.max_x, extent.min_y),
        Pt::new(extent.max_x, extent.max_y),
        Pt::new(extent.min_x, extent.max_y),
    ])
}

fn half_steps(radius: f64) -> usize {
    let ratio = (1.0 - TOLERANCE / radius.max(TOLERANCE)).clamp(-1.0, 1.0);
    ((PI / (2.0 * ratio.acos()).max(0.05)).ceil() as usize).clamp(4, 24)
}

fn arc_points(center: Pt, radius: f64, from: f64, sweep: f64, steps: usize, out: &mut Vec<Pt>) {
    for index in 0..=steps {
        let angle = from + sweep * index as f64 / steps as f64;
        out.push(center + Pt::new(angle.cos(), angle.sin()) * radius);
    }
}

fn circle(center: Pt, radius: f64) -> Polygon<f64> {
    let steps = half_steps(radius) * 2;
    let mut points = Vec::with_capacity(steps + 1);
    arc_points(center, radius, 0.0, TAU, steps, &mut points);
    points.pop();
    polygon(&points)
}

fn capsule(a: Pt, b: Pt, radius: f64) -> Polygon<f64> {
    if a.dist(b) < EPS {
        return circle(a, radius);
    }
    let direction = (b - a).unit();
    let base = libm::atan2(direction.y, direction.x);
    let steps = half_steps(radius);
    let mut points = Vec::with_capacity(2 * steps + 2);
    arc_points(b, radius, base - PI / 2.0, PI, steps, &mut points);
    arc_points(a, radius, base + PI / 2.0, PI, steps, &mut points);
    polygon(&points)
}

fn chain_polygons(segments: &[Seg], radius: f64, out: &mut Vec<Polygon<f64>>) {
    let mut points = Vec::new();
    for segment in segments {
        points.clear();
        points.push(segment.start());
        segment.flatten_into(&mut points, TOLERANCE);
        for pair in points.windows(2) {
            out.push(capsule(pair[0], pair[1], radius));
        }
    }
}

/// The polygons whose union is `shape`.
pub fn add_polygons(shape: &Shape, out: &mut Vec<Polygon<f64>>) {
    match &shape.core {
        Core::Point(center) => {
            if shape.radius > 0.0 {
                out.push(circle(*center, shape.radius));
            }
        }
        Core::Chain(segments) => chain_polygons(segments, shape.radius, out),
        Core::Region(region) => {
            let mut rings = region.rings().iter();
            let Some(outer) = rings.next() else {
                return;
            };
            out.push(Polygon::new(line(outer), rings.map(|r| line(r)).collect()));
            if shape.radius > 0.0 {
                for ring in region.rings() {
                    for index in 0..ring.len() {
                        out.push(capsule(
                            ring[index],
                            ring[(index + 1) % ring.len()],
                            shape.radius,
                        ));
                    }
                }
            }
        }
    }
}

/// Undo KiCad's fracturing: a filled zone is one ring that runs along a seam
/// into each hole and back. Returned are the outline and its holes, without
/// the seams, which are not edges of the copper. A ring that is no such thing
/// comes back whole.
#[must_use]
pub fn unfracture(ring: Vec<Pt>) -> Vec<Vec<Pt>> {
    let key = |p: Pt| (p.x.to_bits(), p.y.to_bits());
    let mut open: Vec<Pt> = Vec::with_capacity(ring.len());
    let mut position: HashMap<(u64, u64), usize> = HashMap::with_capacity(ring.len());
    let mut loops: Vec<Vec<Pt>> = Vec::new();
    for point in &ring {
        if let Some(&start) = position.get(&key(*point)) {
            for closed in &open[start + 1..] {
                position.remove(&key(*closed));
            }
            let mut closed = open.split_off(start);
            open.push(closed[0]);
            closed.dedup();
            loops.push(closed);
        } else {
            position.insert(key(*point), open.len());
            open.push(*point);
        }
    }
    loops.push(open);
    loops.retain(|l| l.len() > 2 && ring_area2(l).abs() > SEAM_MM2);
    loops.sort_by(|a, b| ring_area2(b).abs().total_cmp(&ring_area2(a).abs()));
    // Holes run against the outline; a second outline has no place in one
    // region, so such a ring stays as it came.
    let holes_only = loops.split_first().is_some_and(|(outer, holes)| {
        let turn = ring_area2(outer).signum();
        holes.iter().all(|h| ring_area2(h).signum() != turn)
    });
    if holes_only { loops } else { vec![ring] }
}

/// Cut a ring to one side of an axis-aligned line (Sutherland–Hodgman).
fn clip_side(ring: &[Pt], inside: impl Fn(Pt) -> f64) -> Vec<Pt> {
    let mut out = Vec::with_capacity(ring.len() + 4);
    for (index, &point) in ring.iter().enumerate() {
        let previous = ring[(index + ring.len() - 1) % ring.len()];
        let (now, before) = (inside(point), inside(previous));
        if (now >= 0.0) != (before >= 0.0) {
            out.push(previous + (point - previous) * (before / (before - now)));
        }
        if now >= 0.0 {
            out.push(point);
        }
    }
    out
}

/// The part of `ring` inside `window`.
#[must_use]
pub fn clip_ring(ring: &[Pt], window: &BBox) -> Vec<Pt> {
    let left = clip_side(ring, |p| p.x - window.min_x);
    let right = clip_side(&left, |p| window.max_x - p.x);
    let top = clip_side(&right, |p| p.y - window.min_y);
    clip_side(&top, |p| window.max_y - p.y)
}

/// The part of `shape` inside `window`, as polygons whose union it is. Only
/// the clipped outline reaches the booleans, so a board-sized pour costs one
/// pass over its points.
pub fn add_clipped(shape: &Shape, window: &BBox, out: &mut Vec<Polygon<f64>>) {
    let Core::Region(region) = &shape.core else {
        let mut whole = Vec::new();
        add_polygons(shape, &mut whole);
        out.extend(whole.iter().filter_map(|p| {
            let ring = clip_ring(&ring_points(p.exterior()), window);
            (ring.len() > 2).then(|| polygon(&ring))
        }));
        return;
    };
    let mut rings = region.rings().iter().map(|r| clip_ring(r, window));
    if let Some(outer) = rings.next().filter(|r| r.len() > 2) {
        let holes = rings.filter(|r| r.len() > 2).map(|r| line(&r)).collect();
        out.push(Polygon::new(line(&outer), holes));
    }
    if shape.radius > 0.0 {
        for (a, b) in region.edges_in(&window.grown(shape.radius)) {
            let ring = clip_ring(&ring_points(capsule(a, b, shape.radius).exterior()), window);
            if ring.len() > 2 {
                out.push(polygon(&ring));
            }
        }
    }
}

/// The union of `polygons`.
#[must_use]
pub fn union(polygons: &[Polygon<f64>]) -> MultiPolygon<f64> {
    if polygons.is_empty() {
        return MultiPolygon::new(Vec::new());
    }
    unary_union(polygons)
}

/// The union of `shapes`.
pub fn union_shapes<'a>(shapes: impl IntoIterator<Item = &'a Shape>) -> MultiPolygon<f64> {
    let mut polygons = Vec::new();
    for shape in shapes {
        add_polygons(shape, &mut polygons);
    }
    union(&polygons)
}

/// `a` less `b`.
#[must_use]
pub fn difference(a: &MultiPolygon<f64>, b: &MultiPolygon<f64>) -> MultiPolygon<f64> {
    if a.0.is_empty() || b.0.is_empty() {
        return a.clone();
    }
    a.difference(b)
}

/// The common area of `a` and `b`.
#[must_use]
pub fn intersection(a: &MultiPolygon<f64>, b: &MultiPolygon<f64>) -> MultiPolygon<f64> {
    if a.0.is_empty() || b.0.is_empty() {
        return MultiPolygon::new(Vec::new());
    }
    a.intersection(b)
}

/// Unsigned area in mm².
#[must_use]
pub fn area(polygons: &MultiPolygon<f64>) -> f64 {
    polygons.unsigned_area()
}

/// The points of a ring without its closing repeat.
#[must_use]
pub fn ring_points(ring: &LineString<f64>) -> Vec<Pt> {
    let mut points: Vec<Pt> = ring.0.iter().map(|c| Pt::new(c.x, c.y)).collect();
    if points.len() > 1 && points.first() == points.last() {
        points.pop();
    }
    points
}

/// The extent of one polygon.
#[must_use]
pub fn bounds(polygon: &Polygon<f64>) -> BBox {
    let mut extent = BBox::empty();
    for c in &polygon.exterior().0 {
        extent.include(Pt::new(c.x, c.y));
    }
    extent
}

/// The area of one polygon less its holes.
#[must_use]
pub fn polygon_area(polygon: &Polygon<f64>) -> f64 {
    let outer = ring_area2(&ring_points(polygon.exterior())).abs() / 2.0;
    let holes: f64 = polygon
        .interiors()
        .iter()
        .map(|r| ring_area2(&ring_points(r)).abs() / 2.0)
        .sum();
    outer - holes
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_fractured_ring_splits_into_outline_and_hole() {
        let p = |x: f64, y: f64| Pt::new(x, y);
        let seam = vec![
            p(0.0, 0.0),
            p(0.0, 5.0),
            p(4.0, 5.0),
            p(4.0, 4.0),
            p(6.0, 4.0),
            p(6.0, 6.0),
            p(4.0, 6.0),
            p(4.0, 5.0),
            p(0.0, 5.0),
            p(0.0, 10.0),
            p(10.0, 10.0),
            p(10.0, 0.0),
        ];
        let rings = unfracture(seam);
        assert_eq!(rings.len(), 2);
        assert!((ring_area2(&rings[0]).abs() / 2.0 - 100.0).abs() < 1e-12);
        assert!((ring_area2(&rings[1]).abs() / 2.0 - 4.0).abs() < 1e-12);
        let plain = vec![p(0.0, 0.0), p(1.0, 0.0), p(1.0, 1.0)];
        assert_eq!(unfracture(plain.clone()), vec![plain]);
    }

    #[test]
    fn clipping_keeps_exactly_the_window() {
        let shape = Shape::disk(Pt::new(0.0, 0.0), 5.0);
        let mut out = Vec::new();
        add_clipped(&shape, &BBox::from_xywh(0.0, 0.0, 1.0, 2.0), &mut out);
        assert!((area(&union(&out)) - 2.0).abs() < 1e-9);
    }

    #[test]
    fn a_union_measures_overlap_once() {
        let a = Shape::disk(Pt::new(0.0, 0.0), 1.0);
        let union = union_shapes([&a, &a]);
        assert!((area(&union) - PI).abs() < 0.02);
    }

    #[test]
    fn a_capsule_has_the_area_of_its_stadium() {
        let shape = Shape {
            core: Core::Chain(vec![Seg::Line(Pt::new(0.0, 0.0), Pt::new(3.0, 0.0))]),
            radius: 0.5,
        };
        let polygons = union_shapes([&shape]);
        assert!((area(&polygons) - (3.0 + PI * 0.25)).abs() < 0.01);
    }
}
