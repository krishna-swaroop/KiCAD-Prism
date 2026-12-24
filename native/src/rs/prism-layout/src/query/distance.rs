//! Nearest-copper searches between two sets of pieces, over the grid.

use crate::board::Board;
use crate::geom::BBox;
use crate::geom::shape::{Gap, Shape};

/// Which pairs of layers a distance may join.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum LayerRelation {
    Same,
    Adjacent,
    Any,
}

impl LayerRelation {
    fn admits(self, a: usize, b: usize) -> bool {
        match self {
            Self::Same => a == b,
            Self::Adjacent => a.abs_diff(b) == 1,
            Self::Any => true,
        }
    }
}

/// The closest pair found: the gap and the two piece indexes (`None` for a
/// bare position).
#[derive(Clone, Copy, Debug)]
pub struct Closest {
    pub gap: Gap,
    pub a: Option<u32>,
    pub b: Option<u32>,
}

/// One side of a search: shapes with their conductor (positions have none
/// and meet every layer).
#[derive(Debug)]
pub struct Side {
    pub items: Vec<(Shape, Option<usize>, Option<u32>)>,
}

impl Side {
    /// The pieces `indexes` of `board`, plus bare positions.
    #[must_use]
    pub fn new(board: &Board, indexes: &[u32], points: &[crate::geom::Pt]) -> Self {
        let mut items: Vec<_> = indexes
            .iter()
            .map(|&i| {
                let piece = &board.pieces[i as usize];
                (piece.shape.clone(), Some(piece.slice), Some(i))
            })
            .collect();
        items.extend(points.iter().map(|p| (Shape::point(*p), None, None)));
        Self { items }
    }
}

fn admits(relation: LayerRelation, a: Option<usize>, b: Option<usize>) -> bool {
    match (a, b) {
        (Some(a), Some(b)) => relation.admits(a, b),
        _ => true,
    }
}

/// The closest admitted pair between `a` and `b`, searching outwards.
#[must_use]
pub fn closest(a: &Side, b: &Side, relation: LayerRelation) -> Option<Closest> {
    if a.items.is_empty() || b.items.is_empty() {
        return None;
    }
    let extents: Vec<BBox> = b.items.iter().map(|(s, _, _)| s.bbox()).collect();
    let index = crate::geom::grid::Grid::build(
        extents
            .iter()
            .enumerate()
            .map(|(i, e)| (i as u32, *e))
            .collect(),
    );
    let mut best: Option<Closest> = None;
    let mut span = BBox::empty();
    for extent in &extents {
        span.include_box(extent);
    }
    for (shape, slice, piece) in &a.items {
        let extent = shape.bbox();
        let mut reach = 1.0;
        loop {
            let bound = best.map_or(reach, |c| c.gap.distance);
            let window = extent.grown(bound.min(reach));
            let covered = window.min_x <= span.min_x
                && window.max_x >= span.max_x
                && window.min_y <= span.min_y
                && window.max_y >= span.max_y;
            let fallback = if covered { f64::INFINITY } else { reach };
            for candidate in index.query(&window) {
                let (other, other_slice, other_piece) = &b.items[candidate as usize];
                if !admits(relation, *slice, *other_slice) {
                    continue;
                }
                let limit = best.map_or(fallback, |c| c.gap.distance);
                if extent.distance(&extents[candidate as usize]) > limit {
                    continue;
                }
                if let Some(gap) = shape.gap(other, limit)
                    && best.is_none_or(|c| gap.distance < c.gap.distance)
                {
                    best = Some(Closest {
                        gap,
                        a: *piece,
                        b: *other_piece,
                    });
                }
            }
            if best.is_some_and(|c| c.gap.distance <= reach) || covered {
                break;
            }
            reach *= 4.0;
        }
        if best.is_some_and(|c| c.gap.distance <= 0.0) {
            break;
        }
    }
    best
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::geom::Pt;
    use crate::geom::curve::Seg;
    use crate::geom::shape::Core;

    fn side_points(points: &[(Pt, Option<usize>, Option<u32>)]) -> Side {
        Side {
            items: points
                .iter()
                .map(|&(p, slice, piece)| (Shape::point(p), slice, piece))
                .collect(),
        }
    }

    #[test]
    fn diagonal_pair_inside_covered_window_returns_exact_distance() {
        // (0, 0) to (0.9, 0.9): covered by initial reach = 1.0 square, yet Euclidean distance > 1.0.
        let a = side_points(&[(Pt::new(0.0, 0.0), Some(0), Some(1))]);
        let b = side_points(&[(Pt::new(0.9, 0.9), Some(0), Some(2))]);
        let found = closest(&a, &b, LayerRelation::Same).expect("diagonal pair must be found");
        assert!((found.gap.distance - 0.9_f64.hypot(0.9)).abs() < 1e-9);
        assert_eq!(found.a, Some(1));
        assert_eq!(found.b, Some(2));

        // Larger power-of-4 shells: max(|dx|, |dy|) <= 4^k < hypot(dx, dy).
        for offset in [3.5, 50.0] {
            let b_far = side_points(&[(Pt::new(offset, offset), Some(0), Some(3))]);
            let found = closest(&a, &b_far, LayerRelation::Same)
                .expect("diagonal pair at larger reach must be found");
            assert!((found.gap.distance - offset.hypot(offset)).abs() < 1e-9);
        }
    }

    #[test]
    fn overlapping_bbox_with_shape_gap_beyond_reach_is_found() {
        // Diagonal track (0,0)-(2,2) and point (0,2): bbox distance is 0, actual distance is sqrt(2) > 1.0.
        let track = Shape {
            core: Core::Chain(vec![Seg::Line(Pt::new(0.0, 0.0), Pt::new(2.0, 2.0))]),
            radius: 0.0,
        };
        let a = Side {
            items: vec![(track, Some(0), Some(10))],
        };
        let b = side_points(&[(Pt::new(0.0, 2.0), Some(0), Some(20))]);
        let found = closest(&a, &b, LayerRelation::Same).expect("shape pair must be found");
        assert!((found.gap.distance - std::f64::consts::SQRT_2).abs() < 1e-9);
    }

    #[test]
    fn covered_window_selects_closest_of_multiple_diagonal_candidates() {
        let a = side_points(&[(Pt::new(0.0, 0.0), Some(0), Some(1))]);
        let b = side_points(&[
            (Pt::new(0.95, 0.95), Some(0), Some(2)),
            (Pt::new(0.8, 0.8), Some(0), Some(3)),
        ]);
        let found = closest(&a, &b, LayerRelation::Same).expect("must find closest diagonal");
        assert!((found.gap.distance - 0.8_f64.hypot(0.8)).abs() < 1e-9);
        assert_eq!(found.b, Some(3));
    }

    #[test]
    fn empty_sides_and_incompatible_layers_return_none() {
        let empty = Side { items: Vec::new() };
        let l0 = side_points(&[(Pt::new(0.0, 0.0), Some(0), Some(1))]);
        let l2 = side_points(&[(Pt::new(0.9, 0.9), Some(2), Some(2))]);
        let bare = side_points(&[(Pt::new(0.9, 0.9), None, None)]);

        assert!(closest(&empty, &l0, LayerRelation::Any).is_none());
        assert!(closest(&l0, &empty, LayerRelation::Any).is_none());
        assert!(closest(&l0, &l2, LayerRelation::Same).is_none());
        assert!(closest(&l0, &l2, LayerRelation::Adjacent).is_none());

        let any = closest(&l0, &l2, LayerRelation::Any).expect("Any admits all layers");
        assert!((any.gap.distance - 0.9_f64.hypot(0.9)).abs() < 1e-9);

        let with_bare =
            closest(&l0, &bare, LayerRelation::Same).expect("bare position meets every layer");
        assert!((with_bare.gap.distance - 0.9_f64.hypot(0.9)).abs() < 1e-9);
    }
}
