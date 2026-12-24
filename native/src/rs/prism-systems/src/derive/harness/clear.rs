//! Boards in the way of a harness: which ones a run passes through, and how an estimate is
//! taken round them. A board is its outline's box at its thickness, so a slot or a notch counts
//! as board; what is mounted on it has no known height, and is only given room.

use super::runs::{Vec3, plus, size, unit};
use crate::out::Bounds;
use crate::pose::Pose;

/// The room an estimate leaves over a board and round its edge, mm.
const CLEAR_MM: f64 = 15.0;
/// How far into a board a run may touch without passing through it, mm: a connector is on it.
const GRAZE_MM: f64 = 0.05;
/// Steps in which a branch is lifted off boards, and how many at most.
const STEP_MM: f64 = 5.0;
const STEPS: usize = 100;

/// A board where it sits.
#[derive(Clone, Debug)]
pub(in crate::derive) struct Solid {
    /// The occurrence it is, or is in.
    pub occ: String,
    pub name: String,
    pub pose: Pose,
    pub bounds: Bounds,
}

impl Solid {
    /// The share of the way from `a` to `b` at which it goes in and comes out, in board frame.
    fn span(&self, a: Vec3, b: Vec3) -> Option<(f64, f64)> {
        let back = self.pose.inverse();
        let (a, b) = (back.point(a), back.point(b));
        let (mut from, mut to) = (0.0_f64, 1.0_f64);
        for k in 0..3 {
            let low = self.bounds.min_mm[k] + GRAZE_MM;
            let high = self.bounds.max_mm[k] - GRAZE_MM;
            let way = b[k] - a[k];
            if way.abs() < 1e-9 {
                if a[k] <= low || a[k] >= high {
                    return None;
                }
                continue;
            }
            let (p, q) = ((low - a[k]) / way, (high - a[k]) / way);
            from = from.max(p.min(q));
            to = to.min(p.max(q));
        }
        (from < to).then_some((from, to))
    }

    /// Whether `at` is in the board or the room over it.
    fn crowds(&self, at: Vec3) -> bool {
        let p = self.pose.inverse().point(at);
        let flat = (0..2).all(|k| p[k] > self.bounds.min_mm[k] && p[k] < self.bounds.max_mm[k]);
        flat && p[2] > self.bounds.min_mm[2] - CLEAR_MM && p[2] < self.bounds.max_mm[2] + CLEAR_MM
    }

    /// The way off the board on the side `at` is on.
    fn off(&self, at: Vec3) -> Vec3 {
        let side = if self.pose.inverse().point(at)[2] < 0.0 {
            -1.0
        } else {
            1.0
        };
        self.pose.vector([0.0, 0.0, side])
    }

    /// Where a run that crosses at `at`, from `before` to `after`, goes instead: over the board
    /// when both are on one side of it, else round its nearest edge.
    fn round(&self, at: Vec3, before: Vec3, after: Vec3) -> Vec3 {
        let back = self.pose.inverse();
        let (mut p, above) = (
            back.point(at),
            [before, after].map(|q| back.point(q)[2] >= 0.0),
        );
        if above[0] == above[1] {
            p[2] = if above[0] {
                self.bounds.max_mm[2] + CLEAR_MM
            } else {
                self.bounds.min_mm[2] - CLEAR_MM
            };
        } else {
            let edges = (0..2).flat_map(|k| {
                [
                    (k, self.bounds.min_mm[k] - CLEAR_MM),
                    (k, self.bounds.max_mm[k] + CLEAR_MM),
                ]
            });
            let near = edges.min_by(|x, y| (p[x.0] - x.1).abs().total_cmp(&(p[y.0] - y.1).abs()));
            if let Some((k, edge)) = near {
                p[k] = edge;
            }
            p[2] = 0.0;
        }
        self.pose.point(p)
    }
}

/// The first board `points` pass through, and where.
pub(super) fn crossing<'a>(points: &[Vec3], solids: &'a [Solid]) -> Option<(&'a Solid, Vec3)> {
    points.windows(2).find_map(|pair| {
        let hits = solids.iter().filter_map(|s| {
            let (from, to) = s.span(pair[0], pair[1])?;
            Some((from, to, s))
        });
        let (from, to, solid) = hits.min_by(|x, y| x.0.total_cmp(&y.0))?;
        let way = [0, 1, 2].map(|k| pair[1][k] - pair[0][k]);
        Some((solid, plus(pair[0], way, f64::midpoint(from, to))))
    })
}

/// Every board `points` pass through, in order.
pub(super) fn through<'a>(points: &[Vec3], solids: &'a [Solid]) -> Vec<&'a Solid> {
    let hit = |s: &&Solid| points.windows(2).any(|p| s.span(p[0], p[1]).is_some());
    solids.iter().filter(hit).collect()
}

/// `at` taken off the boards it is in or close over, all the one way.
pub(super) fn lifted(at: Vec3, solids: &[Solid]) -> Vec3 {
    let Some(first) = solids.iter().find(|s| s.crowds(at)) else {
        return at;
    };
    let way = first.off(at);
    let steps = (1..=STEPS).map(|n| plus(at, way, STEP_MM * n as f64));
    steps
        .into_iter()
        .find(|p| !solids.iter().any(|s| s.crowds(*p)))
        .unwrap_or(at)
}

/// The points to go by so that `draw` clears every board, few and simple; none when it does
/// already, or when a few do not help.
pub(super) fn detour(
    (from, to): (Vec3, Vec3),
    solids: &[Solid],
    draw: impl Fn(&[Vec3]) -> Vec<Vec3>,
) -> Vec<Vec3> {
    const MOST: usize = 4;
    let mut by: Vec<Vec3> = Vec::new();
    for _ in 0..=MOST {
        let Some((solid, at)) = crossing(&draw(&by), solids) else {
            return by;
        };
        let spot = solid.round(at, from, to);
        // In the order met on the way from `from`.
        let on = |p: Vec3| {
            let way = [0, 1, 2].map(|k| to[k] - from[k]);
            let whole = unit(way).unwrap_or([0.0; 3]);
            (0..3).map(|k| (p[k] - from[k]) * whole[k]).sum::<f64>()
        };
        if by
            .iter()
            .any(|p| size([0, 1, 2].map(|k| p[k] - spot[k])) < 1.0)
        {
            break;
        }
        let place = by.partition_point(|p| on(*p) <= on(spot));
        by.insert(place, spot);
    }
    Vec::new()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn plate(z: f64) -> Solid {
        Solid {
            occ: "b".to_owned(),
            name: "B".to_owned(),
            pose: Pose {
                translation_mm: [0.0, 0.0, z],
                ..Pose::IDENTITY
            },
            bounds: Bounds {
                min_mm: [0.0, 0.0, -0.8],
                max_mm: [100.0, 60.0, 0.8],
            },
        }
    }

    #[test]
    fn a_run_through_a_board_is_told_from_one_beside_over_or_on_it() {
        let boards = [plate(0.0)];
        let hits = |a: Vec3, b: Vec3| through(&[a, b], &boards).len();
        assert_eq!(hits([50.0, 30.0, 20.0], [50.0, 30.0, -20.0]), 1);
        assert_eq!(hits([-10.0, 30.0, 0.0], [110.0, 30.0, 0.0]), 1, "edgewise");
        assert_eq!(
            hits([50.0, 30.0, 0.8], [50.0, 30.0, 20.0]),
            0,
            "off its face"
        );
        assert_eq!(
            hits([-5.0, 30.0, 20.0], [-5.0, 30.0, -20.0]),
            0,
            "past its edge"
        );
    }

    #[test]
    fn a_branch_between_two_boards_is_lifted_over_both() {
        let boards = [plate(0.0), plate(11.0)];
        let at = lifted([50.0, 30.0, 5.0], &boards);
        assert!(at[2] >= 11.8 + CLEAR_MM, "{at:?}");
        assert_eq!(lifted([150.0, 30.0, 5.0], &boards), [150.0, 30.0, 5.0]);
    }

    #[test]
    fn a_way_to_the_other_side_goes_round_the_nearest_edge() {
        let boards = [plate(0.0)];
        let ends = ([20.0, 50.0, 20.0], [20.0, 50.0, -20.0]);
        let draw = |by: &[Vec3]| {
            let mut all = vec![ends.0];
            all.extend_from_slice(by);
            all.push(ends.1);
            all
        };
        assert_eq!(detour(ends, &boards, draw), [[20.0, 60.0 + CLEAR_MM, 0.0]]);
    }
}
