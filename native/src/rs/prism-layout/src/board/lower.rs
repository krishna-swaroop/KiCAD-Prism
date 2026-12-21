//! Materialization shapes in board millimetres.
//!
//! Affines are rigid motions and mirrors, so arcs stay arcs and radii only
//! scale by the determinant's square root.

use crate::geom::curve::{Seg, push_arc};
use crate::geom::shape::{Core, Region, Shape};
use crate::geom::{EPS, Pt, poly};
use prism_kicad_contracts::generated::materialization_document::{
    Affine2D, ChamferedRect2d, Contour, NmPoint, PathCap, PathSegment, RectCorner, RoundedRect2d,
    Shape2d, SweptPath2d, Trapezoid2d,
};
use std::sync::Arc;

const NM_PER_MM: f64 = 1_000_000.0;
/// Chord tolerance of curved region boundaries, millimetres.
const REGION_TOLERANCE: f64 = 0.002;

/// Millimetres of a nanometre length.
#[must_use]
pub fn mm(nm: i64) -> f64 {
    nm as f64 / NM_PER_MM
}

/// The local point `(x, y)` (nanometres) in board millimetres.
struct Frame<'a>(&'a Affine2D);

impl Frame<'_> {
    fn at(&self, x: f64, y: f64) -> Pt {
        let a = self.0;
        Pt::new(
            (a.m11 * x + a.m12 * y + f64::from(a.tx_nm.0)) / NM_PER_MM,
            (a.m21 * x + a.m22 * y + f64::from(a.ty_nm.0)) / NM_PER_MM,
        )
    }

    fn point(&self, point: &NmPoint) -> Pt {
        self.at(f64::from(point.0[0].0), f64::from(point.0[1].0))
    }

    fn scale(&self) -> f64 {
        (self.0.m11 * self.0.m22 - self.0.m12 * self.0.m21)
            .abs()
            .sqrt()
    }

    fn length(&self, nm: i64) -> f64 {
        mm(nm) * self.scale()
    }

    fn region(&self, points: &[(f64, f64)], radius: f64) -> Shape {
        region_shape(
            vec![points.iter().map(|(x, y)| self.at(*x, *y)).collect()],
            radius,
        )
    }
}

/// A region shape over `rings`, grown by `radius`.
#[must_use]
pub fn region_shape(rings: Vec<Vec<Pt>>, radius: f64) -> Shape {
    Shape {
        core: Core::Region(Arc::new(Region::new(rings))),
        radius,
    }
}

fn corners(cx: f64, cy: f64, width: f64, height: f64) -> [(f64, f64); 4] {
    let (w, h) = (width / 2.0, height / 2.0);
    [
        (cx - w, cy - h),
        (cx + w, cy - h),
        (cx + w, cy + h),
        (cx - w, cy + h),
    ]
}

fn rounded_rect(frame: &Frame<'_>, rect: &RoundedRect2d) -> Shape {
    let (cx, cy) = (
        f64::from(rect.center_nm.0[0].0),
        f64::from(rect.center_nm.0[1].0),
    );
    let (width, height) = (*rect.width_nm as f64, *rect.height_nm as f64);
    let radius = (*rect.radius_nm as f64).min(width / 2.0).min(height / 2.0);
    let (inner_w, inner_h) = (width - 2.0 * radius, height - 2.0 * radius);
    let grown = frame.length(radius as i64);
    let flat_w = inner_w <= 1.0;
    let flat_h = inner_h <= 1.0;
    if flat_w && flat_h {
        return Shape::disk(frame.at(cx, cy), grown);
    }
    if flat_w || flat_h {
        let (dx, dy) = if flat_w {
            (0.0, inner_h / 2.0)
        } else {
            (inner_w / 2.0, 0.0)
        };
        return Shape {
            core: Core::Chain(vec![Seg::Line(
                frame.at(cx - dx, cy - dy),
                frame.at(cx + dx, cy + dy),
            )]),
            radius: grown,
        };
    }
    frame.region(&corners(cx, cy, inner_w, inner_h), grown)
}

/// The corners of a rectangle with chamfered and rounded corners, walking
/// clockwise on screen from the top left.
fn chamfered_rect(frame: &Frame<'_>, rect: &ChamferedRect2d) -> Shape {
    let (cx, cy) = (
        f64::from(rect.center_nm.0[0].0),
        f64::from(rect.center_nm.0[1].0),
    );
    let (w, h) = (*rect.width_nm as f64 / 2.0, *rect.height_nm as f64 / 2.0);
    let chamfer = (*rect.chamfer_nm as f64).min(w).min(h);
    let round = (*rect.radius_nm as f64).min(w).min(h);
    // (corner, sign x, sign y, start angle of its rounding in degrees)
    let order = [
        (RectCorner::TopLeft, -1.0, -1.0, 180.0),
        (RectCorner::TopRight, 1.0, -1.0, 270.0),
        (RectCorner::BottomRight, 1.0, 1.0, 0.0),
        (RectCorner::BottomLeft, -1.0, 1.0, 90.0),
    ];
    let mut points = Vec::new();
    for (corner, sx, sy, start) in order {
        let (x, y) = (cx + sx * w, cy + sy * h);
        if rect.chamfered_corners.contains(&corner) && chamfer > 0.0 {
            let pair = [(x - sx * chamfer, y), (x, y - sy * chamfer)];
            // Keep the walk clockwise: left/right corners enter differently.
            if sx * sy > 0.0 {
                points.extend([pair[1], pair[0]]);
            } else {
                points.extend([pair[0], pair[1]]);
            }
        } else if round > 0.0 {
            let (ox, oy) = (x - sx * round, y - sy * round);
            for step in 0..=4 {
                let angle = f64::to_radians(start + 22.5 * f64::from(step));
                points.push((ox + round * angle.cos(), oy + round * angle.sin()));
            }
        } else {
            points.push((x, y));
        }
    }
    frame.region(&points, 0.0)
}

fn trapezoid(frame: &Frame<'_>, shape: &Trapezoid2d) -> Shape {
    let (cx, cy) = (
        f64::from(shape.center_nm.0[0].0),
        f64::from(shape.center_nm.0[1].0),
    );
    let (w, h) = (*shape.width_nm as f64, *shape.height_nm as f64);
    let (dx, dy) = (f64::from(shape.delta_x_nm.0), f64::from(shape.delta_y_nm.0));
    frame.region(
        &[
            (cx - (w - dy) / 2.0, cy - (h + dx) / 2.0),
            (cx + (w - dy) / 2.0, cy - (h - dx) / 2.0),
            (cx + (w + dy) / 2.0, cy + (h - dx) / 2.0),
            (cx - (w + dy) / 2.0, cy + (h + dx) / 2.0),
        ],
        0.0,
    )
}

/// The centreline pieces of a path starting at `start`.
fn path_segments(frame: &Frame<'_>, start: &NmPoint, segments: &[PathSegment]) -> Vec<Seg> {
    let mut out = Vec::with_capacity(segments.len());
    let mut last = frame.point(start);
    for segment in segments {
        match segment {
            PathSegment::LineSegment(line) => {
                let end = frame.point(&line.end_nm);
                out.push(Seg::Line(last, end));
                last = end;
            }
            PathSegment::ArcSegment(arc) => {
                let end = frame.point(&arc.end_nm);
                push_arc(&mut out, last, frame.point(&arc.mid_nm), end);
                last = end;
            }
            PathSegment::CubicSegment(cubic) => {
                let p = [
                    last,
                    frame.point(&cubic.control1_nm),
                    frame.point(&cubic.control2_nm),
                    frame.point(&cubic.end_nm),
                ];
                for step in 1..=16 {
                    let t = f64::from(step) / 16.0;
                    let u = 1.0 - t;
                    let next = p[0] * (u * u * u)
                        + p[1] * (3.0 * u * u * t)
                        + p[2] * (3.0 * u * t * t)
                        + p[3] * (t * t * t);
                    out.push(Seg::Line(last, next));
                    last = next;
                }
            }
        }
    }
    out
}

fn swept_path(frame: &Frame<'_>, path: &SweptPath2d) -> Option<Shape> {
    let segments = path_segments(frame, &path.start_nm, &path.segments);
    let half = frame.length(*path.width_nm) / 2.0;
    let first = segments.first()?;
    if path.cap == PathCap::Flat && segments.len() == 1 {
        let (a, b) = (first.start(), first.end());
        let direction = (b - a).unit();
        let side = Pt::new(-direction.y, direction.x) * half;
        return Some(region_shape(
            vec![vec![a + side, b + side, b - side, a - side]],
            0.0,
        ));
    }
    Some(Shape {
        core: Core::Chain(segments),
        radius: half,
    })
}

fn contour(frame: &Frame<'_>, contour: &Contour) -> Vec<Pt> {
    let segments = path_segments(frame, &contour.start_nm, &contour.segments);
    let mut points = Vec::with_capacity(segments.len() + 1);
    points.push(frame.point(&contour.start_nm));
    for segment in &segments {
        segment.flatten_into(&mut points, REGION_TOLERANCE);
    }
    if points.len() > 1 && points[0].dist(points[points.len() - 1]) < EPS {
        points.pop();
    }
    points
}

fn annulus(frame: &Frame<'_>, center: &NmPoint, inner: i64, outer: i64) -> Shape {
    let at = frame.point(center);
    if inner <= 0 {
        return Shape::disk(at, frame.length(outer));
    }
    let middle = frame.length((inner + outer) / 2);
    let (right, left) = (at + Pt::new(middle, 0.0), at - Pt::new(middle, 0.0));
    let mut segments = Vec::new();
    push_arc(&mut segments, right, at + Pt::new(0.0, middle), left);
    push_arc(&mut segments, left, at - Pt::new(0.0, middle), right);
    Shape {
        core: Core::Chain(segments),
        radius: frame.length(outer - inner) / 2.0,
    }
}

/// The board-frame copper of `shape` under `affine`, offset by `offset_nm`.
#[must_use]
pub fn lower(shape: &Shape2d, affine: &Affine2D, offset_nm: i64) -> Option<Shape> {
    let frame = Frame(affine);
    let mut lowered = match shape {
        Shape2d::Disk2d(disk) => {
            Shape::disk(frame.point(&disk.center_nm), frame.length(*disk.radius_nm))
        }
        Shape2d::Rect2d(rect) => frame.region(
            &corners(
                f64::from(rect.center_nm.0[0].0),
                f64::from(rect.center_nm.0[1].0),
                *rect.width_nm as f64,
                *rect.height_nm as f64,
            ),
            0.0,
        ),
        Shape2d::RoundedRect2d(rect) => rounded_rect(&frame, rect),
        Shape2d::ChamferedRect2d(rect) => chamfered_rect(&frame, rect),
        Shape2d::Trapezoid2d(shape) => trapezoid(&frame, shape),
        Shape2d::Capsule2d(capsule) => Shape {
            core: Core::Chain(vec![Seg::Line(
                frame.point(&capsule.start_nm),
                frame.point(&capsule.end_nm),
            )]),
            radius: frame.length(*capsule.radius_nm),
        },
        Shape2d::Annulus2d(ring) => annulus(
            &frame,
            &ring.center_nm,
            *ring.inner_radius_nm,
            *ring.outer_radius_nm,
        ),
        Shape2d::SweptPath2d(path) => swept_path(&frame, path)?,
        Shape2d::PlanarRegion2d(region) => {
            let mut rings = vec![contour(&frame, &region.outer)];
            rings.extend(region.holes.iter().map(|hole| contour(&frame, hole)));
            if rings[0].len() < 3 {
                return None;
            }
            if rings.len() == 1 {
                rings = poly::unfracture(rings.remove(0));
            }
            region_shape(rings, 0.0)
        }
    };
    lowered.radius = (lowered.radius + frame.length(offset_nm)).max(0.0);
    Some(lowered)
}
