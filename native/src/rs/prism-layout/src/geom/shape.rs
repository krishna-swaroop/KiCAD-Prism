//! Copper shapes: a core grown by a disk (see the module docs of [`super`]).

use super::curve::Seg;
use super::grid::Grid;
use super::{BBox, EPS, Pt, closest_on_segment, ring_area2};
use std::sync::{Arc, OnceLock};

/// Regions with more edges than this get an edge index.
const INDEXED_EDGES: usize = 48;

/// A closed region: rings filled by the even-odd rule, arcs already chorded.
#[derive(Debug)]
pub struct Region {
    rings: Vec<Vec<Pt>>,
    edges: Vec<(Pt, Pt)>,
    bbox: BBox,
    /// The edge indexes of a region with many edges, built when first asked
    /// for: a query measures against few of a board's pours.
    index: OnceLock<EdgeIndex>,
}

#[derive(Debug)]
struct EdgeIndex {
    grid: Grid,
    /// Edges by the horizontal band they cross.
    rows: Vec<Vec<u32>>,
    row_height: f64,
}

impl Region {
    /// The region of `rings`: outer boundary first, holes after.
    #[must_use]
    pub fn new(rings: Vec<Vec<Pt>>) -> Self {
        let mut edges = Vec::new();
        let mut bbox = BBox::empty();
        for ring in &rings {
            for (position, point) in ring.iter().enumerate() {
                bbox.include(*point);
                edges.push((*point, ring[(position + 1) % ring.len()]));
            }
        }
        Self {
            rings,
            edges,
            bbox,
            index: OnceLock::new(),
        }
    }

    fn index(&self) -> Option<&EdgeIndex> {
        (self.edges.len() > INDEXED_EDGES).then(|| self.index.get_or_init(|| self.edge_index()))
    }

    fn edge_index(&self) -> EdgeIndex {
        let count = (self.edges.len() as f64).sqrt().ceil().clamp(4.0, 512.0) as usize;
        let row_height = (self.bbox.height() / count as f64).max(1.0e-6);
        let mut rows = vec![Vec::new(); count];
        for (position, (a, b)) in self.edges.iter().enumerate() {
            let row = |y: f64| {
                (((y - self.bbox.min_y) / row_height).floor().max(0.0) as usize).min(count - 1)
            };
            for entry in &mut rows[row(a.y.min(b.y))..=row(a.y.max(b.y))] {
                entry.push(position as u32);
            }
        }
        let extents = self.edges.iter().enumerate();
        let grid = Grid::build(
            extents
                .map(|(position, (a, b))| (position as u32, BBox::of_segment(*a, *b)))
                .collect(),
        );
        EdgeIndex {
            grid,
            rows,
            row_height,
        }
    }

    /// The rings, outer first.
    #[must_use]
    pub fn rings(&self) -> &[Vec<Pt>] {
        &self.rings
    }

    /// The extent.
    #[must_use]
    pub fn bbox(&self) -> BBox {
        self.bbox
    }

    /// Area: the outer ring less the holes.
    #[must_use]
    pub fn area(&self) -> f64 {
        let mut rings = self.rings.iter().map(|r| ring_area2(r).abs() / 2.0);
        let outer = rings.next().unwrap_or(0.0);
        outer - rings.sum::<f64>()
    }

    fn crossing(point: Pt, edge: (Pt, Pt)) -> bool {
        let (a, b) = edge;
        if (a.y > point.y) == (b.y > point.y) {
            return false;
        }
        a.x + (point.y - a.y) / (b.y - a.y) * (b.x - a.x) > point.x
    }

    /// True when `point` is inside by the even-odd rule.
    #[must_use]
    pub fn contains(&self, point: Pt) -> bool {
        if !self.bbox.contains(point) {
            return false;
        }
        let crossings = if let Some(index) = self.index() {
            let row = (((point.y - self.bbox.min_y) / index.row_height)
                .floor()
                .max(0.0) as usize)
                .min(index.rows.len() - 1);
            index.rows[row]
                .iter()
                .filter(|e| Self::crossing(point, self.edges[**e as usize]))
                .count()
        } else {
            self.edges
                .iter()
                .filter(|edge| Self::crossing(point, **edge))
                .count()
        };
        crossings % 2 == 1
    }

    /// The edges whose extent meets `window`.
    pub fn edges_in<'a>(&'a self, window: &BBox) -> Box<dyn Iterator<Item = (Pt, Pt)> + 'a> {
        match self.index() {
            Some(index) => Box::new(
                index
                    .grid
                    .query(window)
                    .into_iter()
                    .map(|position| self.edges[position as usize]),
            ),
            None => {
                let window = *window;
                Box::new(
                    self.edges
                        .iter()
                        .copied()
                        .filter(move |(a, b)| BBox::of_segment(*a, *b).intersects(&window)),
                )
            }
        }
    }
}

/// What a shape is grown from.
#[derive(Clone, Debug)]
pub enum Core {
    Point(Pt),
    /// An open path of centreline pieces (at least one).
    Chain(Vec<Seg>),
    Region(Arc<Region>),
}

/// `core` grown by a disk of `radius`.
#[derive(Clone, Debug)]
pub struct Shape {
    pub core: Core,
    pub radius: f64,
}

/// The edge-to-edge distance of two shapes and a witness point on each.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Gap {
    pub distance: f64,
    pub a: Pt,
    pub b: Pt,
}

impl Shape {
    /// A disk.
    #[must_use]
    pub fn disk(center: Pt, radius: f64) -> Self {
        Self {
            core: Core::Point(center),
            radius,
        }
    }

    /// A single point.
    #[must_use]
    pub fn point(point: Pt) -> Self {
        Self::disk(point, 0.0)
    }

    /// The extent of the copper.
    #[must_use]
    pub fn bbox(&self) -> BBox {
        self.core_bbox().grown(self.radius)
    }

    fn core_bbox(&self) -> BBox {
        match &self.core {
            Core::Point(p) => BBox::around(*p, 0.0),
            Core::Chain(segments) => {
                let mut bounds = BBox::empty();
                for segment in segments {
                    bounds.include_box(&segment.bbox());
                }
                bounds
            }
            Core::Region(region) => region.bbox(),
        }
    }

    /// A point of the core.
    #[must_use]
    pub fn probe(&self) -> Pt {
        match &self.core {
            Core::Point(p) => *p,
            Core::Chain(segments) => segments.first().map_or_else(Pt::default, Seg::start),
            Core::Region(region) => region
                .rings()
                .first()
                .and_then(|ring| ring.first())
                .copied()
                .unwrap_or_default(),
        }
    }

    /// A representative centre: the point, the chain's middle, or the
    /// region's extent centre.
    #[must_use]
    pub fn anchor(&self) -> Pt {
        match &self.core {
            Core::Point(p) => *p,
            Core::Chain(segments) => segments[segments.len() / 2].point_at(0.5),
            Core::Region(region) => region.bbox().center(),
        }
    }

    fn segments_in(&self, window: &BBox) -> Vec<Seg> {
        match &self.core {
            Core::Point(p) => vec![Seg::Line(*p, *p)],
            Core::Chain(segments) => segments
                .iter()
                .filter(|s| s.bbox().intersects(window))
                .copied()
                .collect(),
            Core::Region(region) => region
                .edges_in(window)
                .map(|(a, b)| Seg::Line(a, b))
                .collect(),
        }
    }

    /// The least distance between the cores when it is at most `limit`.
    fn core_distance(&self, other: &Self, limit: f64) -> Option<(f64, Pt, Pt)> {
        if let Core::Region(region) = &self.core {
            let probe = other.probe();
            if region.contains(probe) {
                return Some((0.0, probe, probe));
            }
        }
        if let Core::Region(region) = &other.core {
            let probe = self.probe();
            if region.contains(probe) {
                return Some((0.0, probe, probe));
            }
        }
        let limit = limit + EPS;
        let mine = self.segments_in(&other.core_bbox().grown(limit));
        if mine.is_empty() {
            return None;
        }
        let theirs = other.segments_in(&self.core_bbox().grown(limit));
        let theirs: Vec<(Seg, BBox)> = theirs.into_iter().map(|s| (s, s.bbox())).collect();
        let mut best: Option<(f64, Pt, Pt)> = None;
        let mut bound = limit;
        for segment in &mine {
            let extent = segment.bbox();
            for (candidate, candidate_extent) in &theirs {
                if extent.distance(candidate_extent) > bound {
                    continue;
                }
                let found = segment.distance(candidate);
                if found.0 <= bound {
                    bound = found.0;
                    best = Some(found);
                    if bound <= 0.0 {
                        return best;
                    }
                }
            }
        }
        best
    }

    /// The edge-to-edge gap to `other` when it is at most `limit`.
    #[must_use]
    pub fn gap(&self, other: &Self, limit: f64) -> Option<Gap> {
        let reach = self.radius + other.radius;
        let (core, a, b) = self.core_distance(other, limit + reach)?;
        let distance = core - reach;
        if distance > limit + EPS {
            return None;
        }
        if distance <= 0.0 {
            let toward = (b - a).unit();
            let meet = a + toward * self.radius.min(core);
            return Some(Gap {
                distance: 0.0,
                a: meet,
                b: meet,
            });
        }
        let toward = (b - a).unit();
        Some(Gap {
            distance,
            a: a + toward * self.radius,
            b: b - toward * other.radius,
        })
    }

    /// True when the two shapes share positive area (copper that merely
    /// touches along a line does not connect, unless both have no radius).
    #[must_use]
    pub fn overlaps(&self, other: &Self) -> bool {
        let reach = self.radius + other.radius;
        self.core_distance(other, reach)
            .is_some_and(|(core, _, _)| {
                if reach > EPS {
                    core < reach - EPS
                } else {
                    core <= EPS
                }
            })
    }

    /// True when the copper covers `point`.
    #[must_use]
    pub fn covers(&self, point: Pt) -> bool {
        match &self.core {
            Core::Point(center) => center.dist(point) <= self.radius + EPS,
            Core::Chain(segments) => segments
                .iter()
                .any(|s| s.closest(point).0.dist(point) <= self.radius + EPS),
            Core::Region(region) => {
                region.contains(point)
                    || (self.radius > 0.0
                        && region
                            .edges_in(&BBox::around(point, self.radius + EPS))
                            .any(|(a, b)| {
                                closest_on_segment(point, a, b).0.dist(point) <= self.radius + EPS
                            }))
            }
        }
    }

    /// Area of the copper, exact except where a multi-piece chain overlaps
    /// itself.
    #[must_use]
    pub fn area(&self) -> f64 {
        let cap = std::f64::consts::PI * self.radius * self.radius;
        match &self.core {
            Core::Point(_) => cap,
            Core::Chain(segments) => {
                let length: f64 = segments.iter().map(Seg::length).sum();
                length * 2.0 * self.radius + cap
            }
            Core::Region(region) => {
                let perimeter: f64 = region.rings().first().map_or(0.0, |ring| {
                    (0..ring.len())
                        .map(|i| ring[i].dist(ring[(i + 1) % ring.len()]))
                        .sum()
                });
                region.area() + perimeter * self.radius + cap
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn square(x: f64, y: f64, side: f64) -> Vec<Pt> {
        vec![
            Pt::new(x, y),
            Pt::new(x + side, y),
            Pt::new(x + side, y + side),
            Pt::new(x, y + side),
        ]
    }

    fn region(rings: Vec<Vec<Pt>>) -> Shape {
        Shape {
            core: Core::Region(Arc::new(Region::new(rings))),
            radius: 0.0,
        }
    }

    fn track(a: Pt, b: Pt, width: f64) -> Shape {
        Shape {
            core: Core::Chain(vec![Seg::Line(a, b)]),
            radius: width / 2.0,
        }
    }

    #[test]
    fn gaps_are_edge_to_edge() {
        let a = track(Pt::new(0.0, 0.0), Pt::new(10.0, 0.0), 0.2);
        let b = track(Pt::new(0.0, 1.0), Pt::new(10.0, 1.0), 0.4);
        let gap = a.gap(&b, 5.0).unwrap();
        assert!((gap.distance - 0.7).abs() < 1e-9);
        assert!((gap.a.y - 0.1).abs() < 1e-9 && (gap.b.y - 0.8).abs() < 1e-9);
        assert!(a.gap(&b, 0.5).is_none());
        assert!(!a.overlaps(&b));
    }

    #[test]
    fn touching_copper_does_not_connect_but_crossing_copper_does() {
        let a = Shape::disk(Pt::new(0.0, 0.0), 0.5);
        assert!(!a.overlaps(&Shape::disk(Pt::new(1.0, 0.0), 0.5)));
        assert!(a.overlaps(&Shape::disk(Pt::new(0.99, 0.0), 0.5)));
        let pad = region(vec![square(2.0, -1.0, 2.0)]);
        assert!(track(Pt::new(0.0, 0.0), Pt::new(5.0, 0.0), 0.1).overlaps(&pad));
        assert!(pad.overlaps(&Shape::disk(Pt::new(3.0, 0.0), 0.1)));
    }

    #[test]
    fn holes_are_not_copper() {
        let pour = region(vec![square(0.0, 0.0, 10.0), square(4.0, 4.0, 2.0)]);
        assert!(pour.covers(Pt::new(1.0, 1.0)));
        assert!(!pour.covers(Pt::new(5.0, 5.0)));
        assert!(!pour.overlaps(&Shape::disk(Pt::new(5.0, 5.0), 0.5)));
        let gap = pour.gap(&Shape::disk(Pt::new(5.0, 5.0), 0.5), 3.0).unwrap();
        assert!((gap.distance - 0.5).abs() < 1e-9);
    }

    #[test]
    fn a_large_region_uses_its_index() {
        let ring: Vec<Pt> = (0..400)
            .map(|i| {
                let t = f64::from(i) / 400.0 * std::f64::consts::TAU;
                Pt::new(10.0 * t.cos(), 10.0 * t.sin())
            })
            .collect();
        let disc = region(vec![ring]);
        assert!(disc.covers(Pt::new(0.0, 9.9)));
        assert!(!disc.covers(Pt::new(0.0, 10.1)));
        let gap = disc.gap(&Shape::point(Pt::new(12.0, 0.0)), 5.0).unwrap();
        assert!((gap.distance - 2.0).abs() < 1e-3);
    }
}
