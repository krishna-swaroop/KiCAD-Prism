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
            for candidate in index.query(&window) {
                let (other, other_slice, other_piece) = &b.items[candidate as usize];
                if !admits(relation, *slice, *other_slice) {
                    continue;
                }
                let limit = best.map_or(reach, |c| c.gap.distance);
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
            let covered = window.min_x <= span.min_x
                && window.max_x >= span.max_x
                && window.min_y <= span.min_y
                && window.max_y >= span.max_y;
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
