//! What is in the way of a harness: the boards and the tall parts on them that a run passes
//! through, and how an estimate is taken round them. A board is its outline's box at its
//! thickness, so a slot or a notch counts as board. A part is the box round it, above or below
//! its board.

use super::runs::{Vec3, plus, size, unit};
use crate::derive::turned;
use crate::out::Bounds;
use crate::pose::Pose;
use crate::tall::{TALL_MM, TallPart};

/// The room an estimate leaves over and beside a board or part, mm.
const CLEAR_MM: f64 = 15.0;
/// How far into a board a run may touch without passing through it, mm: a connector is on it.
const GRAZE_MM: f64 = 0.05;
/// A bundle's end this near a part plugs into it, mm.
const IN_MM: f64 = 0.5;
/// Steps in which a branch is lifted off boards, and how many at most.
const STEP_MM: f64 = 5.0;
const STEPS: usize = 100;

/// A board where it sits, or a tall part on one.
#[derive(Clone, Debug)]
pub(in crate::derive) struct Solid {
    /// The occurrence it is, or is in.
    pub occ: String,
    /// The board's name.
    pub board: String,
    /// The part's name; none for the board itself.
    pub part: Option<String>,
    /// The board's pose, and its inverse.
    pose: Pose,
    back: Pose,
    /// Its box in the board's frame, and the box round that in the system's.
    bounds: Bounds,
    around: Bounds,
}

impl Solid {
    /// A board, then each part that stands well off it.
    pub fn board(
        occ: &str,
        name: &str,
        pose: Pose,
        bounds: Bounds,
        tall: &[TallPart],
    ) -> Vec<Solid> {
        let solid = |part: Option<&str>, bounds: Bounds| Solid {
            occ: occ.to_owned(),
            board: name.to_owned(),
            part: part.map(str::to_owned),
            pose,
            back: pose.inverse(),
            bounds,
            around: turned(&bounds, &pose),
        };
        let (under, top) = (bounds.min_mm[2], bounds.max_mm[2]);
        let solid = &solid;
        let parts = tall.iter().flat_map(|part| {
            // What a part has through the board and just out of the other side is no height.
            let ([x0, y0, low], [x1, y1, high]) = (part.bounds.min_mm, part.bounds.max_mm);
            let spans = [(top, under + high), (under + low, under)];
            spans
                .into_iter()
                .filter(|(from, to)| to - from > TALL_MM)
                .map(move |(from, to)| {
                    solid(
                        Some(&part.name),
                        Bounds {
                            min_mm: [x0, y0, from],
                            max_mm: [x1, y1, to],
                        },
                    )
                })
        });
        std::iter::once(solid(None, bounds)).chain(parts).collect()
    }

    /// Whether a bundle's end at `at` plugs into it.
    pub fn takes(&self, at: Vec3) -> bool {
        self.part.is_some() && self.has(self.back.point(at), IN_MM)
    }

    /// Whether `p`, in the board's frame, is in it or within `room` of it.
    fn has(&self, p: Vec3, room: f64) -> bool {
        (0..3).all(|k| p[k] > self.bounds.min_mm[k] - room && p[k] < self.bounds.max_mm[k] + room)
    }

    /// The share of the way from `a` to `b` at which it goes in and comes out.
    fn span(&self, a: Vec3, b: Vec3) -> Option<(f64, f64)> {
        let apart = |k: usize| {
            a[k].max(b[k]) < self.around.min_mm[k] || a[k].min(b[k]) > self.around.max_mm[k]
        };
        if (0..3).any(apart) {
            return None;
        }
        let (a, b) = (self.back.point(a), self.back.point(b));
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

    /// Whether `at` is in it or the room over it.
    fn crowds(&self, at: Vec3) -> bool {
        let p = self.back.point(at);
        let flat = (0..2).all(|k| p[k] > self.bounds.min_mm[k] && p[k] < self.bounds.max_mm[k]);
        flat && p[2] > self.bounds.min_mm[2] - CLEAR_MM && p[2] < self.bounds.max_mm[2] + CLEAR_MM
    }

    /// The way off the board on the side `at` is on.
    fn off(&self, at: Vec3) -> Vec3 {
        let side = if self.back.point(at)[2] < 0.0 {
            -1.0
        } else {
            1.0
        };
        self.pose.vector([0.0, 0.0, side])
    }

    /// Where a run that crosses at `at` going `way`, from `before` to `after`, goes instead: over a board
    /// when both are on one side of it, else round its nearest edge; over or beside a part,
    /// whichever is nearest and free of the other `solids`.
    fn round(
        &self,
        (at, way): (Vec3, Vec3),
        [before, after]: [Vec3; 2],
        solids: &[&Solid],
    ) -> Vec3 {
        if self.part.is_some() {
            return self.beside(at, way, solids);
        }
        let (mut p, above) = (
            self.back.point(at),
            [before, after].map(|q| self.back.point(q)[2] >= 0.0),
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

    /// The nearest free spot over or beside a part, from `at` in it and square to `way`: before
    /// or behind it is not past it.
    fn beside(&self, at: Vec3, way: Vec3, solids: &[&Solid]) -> Vec3 {
        let (p, way) = (self.back.point(at), self.back.vector(way));
        let along = (0..3).max_by(|j, k| way[*j].abs().total_cmp(&way[*k].abs()));
        let over = if self.bounds.min_mm[2] < 0.0 {
            self.bounds.min_mm[2] - CLEAR_MM
        } else {
            self.bounds.max_mm[2] + CLEAR_MM
        };
        let mut ways = vec![(2, over)];
        for k in 0..2 {
            ways.push((k, self.bounds.min_mm[k] - CLEAR_MM));
            ways.push((k, self.bounds.max_mm[k] + CLEAR_MM));
        }
        ways.retain(|(k, _)| Some(*k) != along);
        ways.sort_by(|x, y| (p[x.0] - x.1).abs().total_cmp(&(p[y.0] - y.1).abs()));
        let mut spots = ways.into_iter().map(|(k, to)| {
            let mut spot = p;
            spot[k] = to;
            self.pose.point(spot)
        });
        let free = |q: &Vec3| !solids.iter().any(|s| s.has(s.back.point(*q), 0.0));
        spots.find(free).unwrap_or_else(|| {
            let mut spot = p;
            spot[2] = over;
            self.pose.point(spot)
        })
    }
}

/// The first of `solids` that `points` pass through, where, and which way.
fn crossing<'a>(points: &[Vec3], solids: &[&'a Solid]) -> Option<(&'a Solid, (Vec3, Vec3))> {
    points.windows(2).find_map(|pair| {
        let hits = solids.iter().filter_map(|s| {
            let (from, to) = s.span(pair[0], pair[1])?;
            Some((from, to, *s))
        });
        let (from, to, solid) = hits.min_by(|x, y| x.0.total_cmp(&y.0))?;
        let way = [0, 1, 2].map(|k| pair[1][k] - pair[0][k]);
        let at = plus(pair[0], way, f64::midpoint(from, to));
        Some((solid, (at, way)))
    })
}

/// How far from `at` to `to` it is to the first of `solids`, mm; none when nothing is between.
pub(super) fn faces(at: Vec3, to: Vec3, solids: &[&Solid]) -> Option<f64> {
    let far = size([0, 1, 2].map(|k| to[k] - at[k]));
    let hits = solids.iter().filter_map(|s| Some(s.span(at, to)?.0 * far));
    hits.min_by(f64::total_cmp)
}

/// What a bundle between `ends` has to keep clear of: all but the parts it plugs into.
pub(super) fn hindrances(ends: [Vec3; 2], solids: &[Solid]) -> Vec<&Solid> {
    let own = |s: &&Solid| ends.iter().any(|at| s.takes(*at));
    solids.iter().filter(|s| !own(s)).collect()
}

/// Every board and part `points` pass through, in order, but for the parts they end in.
pub(super) fn through<'a>(points: &[Vec3], solids: &'a [Solid]) -> Vec<&'a Solid> {
    let (Some(first), Some(last)) = (points.first(), points.last()) else {
        return Vec::new();
    };
    let mut found = hindrances([*first, *last], solids);
    found.retain(|s| points.windows(2).any(|p| s.span(p[0], p[1]).is_some()));
    found
}

/// `at` taken off the boards and parts it is in or close over, all the one way.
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

/// The points to go by so that `draw` clears all of `solids`, few and simple, and empty when it
/// does already; none when a few do not help.
pub(super) fn detour(
    (from, to): (Vec3, Vec3),
    solids: &[&Solid],
    draw: impl Fn(&[Vec3]) -> Vec<Vec3>,
) -> Option<Vec<Vec3>> {
    const MOST: usize = 6;
    let mut by: Vec<Vec3> = Vec::new();
    for _ in 0..=MOST {
        let Some((solid, at)) = crossing(&draw(&by), solids) else {
            return Some(by);
        };
        let spot = solid.round(at, [from, to], solids);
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
    None
}

#[cfg(test)]
mod tests {
    use super::*;

    fn plate(z: f64) -> Solid {
        with_parts(z, &[]).remove(0)
    }

    fn with_parts(z: f64, tall: &[TallPart]) -> Vec<Solid> {
        let pose = Pose {
            translation_mm: [0.0, 0.0, z],
            ..Pose::IDENTITY
        };
        let bounds = Bounds {
            min_mm: [0.0, 0.0, -0.8],
            max_mm: [100.0, 60.0, 0.8],
        };
        Solid::board("b", "B", pose, bounds, tall)
    }

    fn part(name: &str, min_mm: Vec3, max_mm: Vec3) -> TallPart {
        TallPart {
            name: name.to_owned(),
            bounds: Bounds { min_mm, max_mm },
        }
    }

    fn by_way_of(ends: (Vec3, Vec3)) -> impl Fn(&[Vec3]) -> Vec<Vec3> {
        move |by| [&[ends.0], by, &[ends.1]].concat()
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
        let round = detour(ends, &boards.iter().collect::<Vec<_>>(), by_way_of(ends));
        assert_eq!(round, Some(vec![[20.0, 60.0 + CLEAR_MM, 0.0]]));
    }

    #[test]
    fn a_part_is_what_stands_well_off_its_board() {
        let tall = [
            part("cage", [40.0, 20.0, -3.0], [60.0, 40.0, 13.6]),
            part("chip", [10.0, 10.0, 1.6], [20.0, 20.0, 3.0]),
            part("below", [80.0, 10.0, -9.0], [90.0, 20.0, 1.6]),
        ];
        let solids = with_parts(0.0, &tall);
        let found: Vec<_> = solids[1..]
            .iter()
            .map(|s| (s.part.as_deref(), s.bounds.min_mm[2], s.bounds.max_mm[2]))
            .collect();
        assert_eq!(found.len(), 2);
        assert_eq!((found[0].0, found[0].1), (Some("cage"), 0.8));
        assert!((found[0].2 - 12.8).abs() < 1e-9);
        assert_eq!((found[1].0, found[1].2), (Some("below"), -0.8));
    }

    #[test]
    fn a_way_past_a_part_goes_beside_or_over_it_whichever_is_nearer() {
        let solids = with_parts(0.0, &[part("cage", [40.0, 20.0, 1.6], [60.0, 40.0, 31.6])]);
        let all: Vec<&Solid> = solids.iter().collect();
        let low = ([10.0, 38.0, 6.0], [90.0, 38.0, 6.0]);
        assert_eq!(
            detour(low, &all, by_way_of(low)),
            Some(vec![[50.0, 40.0 + CLEAR_MM, 6.0]])
        );
        let high = ([10.0, 30.0, 28.0], [90.0, 30.0, 28.0]);
        let over = detour(high, &all, by_way_of(high)).expect("there is a way");
        assert_eq!(over[0][..2], [50.0, 30.0]);
        assert!((over[0][2] - 30.8 - CLEAR_MM).abs() < 1e-9, "{over:?}");
    }

    #[test]
    fn a_bundle_may_leave_the_connector_it_plugs_into() {
        let solids = with_parts(0.0, &[part("J1", [40.0, 20.0, 1.6], [60.0, 40.0, 13.6])]);
        let hits = |a: Vec3, b: Vec3| through(&[a, b], &solids).len();
        assert_eq!(hits([50.0, 30.0, 6.0], [120.0, 30.0, 6.0]), 0, "from in it");
        assert_eq!(
            hits([60.2, 30.0, 6.0], [-20.0, 30.0, 6.0]),
            0,
            "from its face"
        );
        assert_eq!(hits([120.0, 30.0, 6.0], [-20.0, 30.0, 6.0]), 1, "past it");
    }
}
