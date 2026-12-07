//! Harness routes against the placed bodies (PHASE3-DESIGN D54 and D57 as amended
//! 2026-12-06): a suggested route for an unrouted bundle (R3) and the collision check for a
//! routed one (R5).
//!
//! **Bodies.** Each placed occurrence's body boxes (a board's outline from its bottom face
//! to its top, a device's model, a package's frozen box per placed body;
//! `sources::Interface::body_boxes`) are each box's eight corners placed by the occurrence's
//! pose, boxed again in the root frame. Parts on a board are not in its box.
//!
//! **Suggestion.** The route leaves each harness end along its datum normal for `EXIT_MM`
//! (a node has no normal and no leg), then runs between the two leg ends clear of every body
//! grown by `CLEARANCE_MM`. A body that holds a leg end is left out, since no route could
//! leave it. A straight run is used when it is clear. Otherwise an A* search runs over a
//! lattice that covers the grown bodies and both leg ends: six neighbours, unit steps,
//! Manhattan heuristic, ties broken by lattice index so the result is deterministic. The pitch
//! is `MIN_PITCH_MM` or more, so that the lattice holds at most `CELLS` points, and each
//! harness may expand at most `EXPANSIONS` points in all, so the cost stays bounded. The
//! lattice path is then pulled tight: from each kept point, the furthest later point in
//! clear sight is kept next. The waypoints are the two leg ends and the kept points between
//! them. A suggestion is never a route and has no length (D55) until an author uses it.
//!
//! **Collision.** A routed bundle's polyline (anchors and waypoints) passes through a body
//! when one of its segments enters the body's box shrunk by `TOUCH_MM`. A connector may sit
//! inside its own body's box (a recessed one in a device): when the `a` anchor is inside the
//! `a` end's body, the first segment ignores that body, and likewise the last segment at `b`.
//! An anchor outside its body (a board connector above the board) ignores nothing, so a route
//! that dives back through its own board is caught.

use crate::pose::{Pose, Vec3};
use std::cmp::Reverse;
use std::collections::{BinaryHeap, HashMap};

/// How far a suggested route runs straight out of a connector, mm (L3: a display-only 10 mm).
pub(crate) const EXIT_MM: f64 = 10.0;
/// How far a suggested route keeps from a body, mm.
const CLEARANCE_MM: f64 = 5.0;
/// The finest lattice pitch, mm.
const MIN_PITCH_MM: f64 = 2.0;
/// The most lattice points one search covers.
const CELLS: f64 = 250_000.0;
/// The most lattice points one harness's searches may expand.
pub(crate) const EXPANSIONS: usize = 250_000;
/// How far a routed bundle may run into a body's box before it passes through it, mm.
const TOUCH_MM: f64 = 0.5;

/// An axis-aligned box in the root frame, mm.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) struct Aabb {
    pub lo: Vec3,
    pub hi: Vec3,
}

impl Aabb {
    fn grown(&self, d: f64) -> Aabb {
        Aabb {
            lo: self.lo.map(|v| v - d),
            hi: self.hi.map(|v| v + d),
        }
    }

    /// Shrink each axis by at most `d`, clamped to a quarter of its span so thin
    /// bodies (e.g. `<= 1.0 mm` PCBs or flex circuits) never flatten or invert.
    fn shrunk(&self, d: f64) -> Aabb {
        let mut lo = [0.0; 3];
        let mut hi = [0.0; 3];
        for i in 0..3 {
            let span = (self.hi[i] - self.lo[i]).max(0.0);
            let inset = d.min(span * 0.25);
            lo[i] = self.lo[i] + inset;
            hi[i] = self.hi[i] - inset;
        }
        Aabb { lo, hi }
    }

    fn contains(&self, p: Vec3) -> bool {
        (0..3).all(|i| p[i] > self.lo[i] && p[i] < self.hi[i])
    }

    /// Whether the segment `a`–`b` enters the box's interior (slab test).
    fn crosses(&self, a: Vec3, b: Vec3) -> bool {
        let (mut t0, mut t1) = (0.0_f64, 1.0_f64);
        for i in 0..3 {
            let d = b[i] - a[i];
            if d.abs() < 1e-12 {
                if a[i] <= self.lo[i] || a[i] >= self.hi[i] {
                    return false;
                }
                continue;
            }
            let (mut s0, mut s1) = ((self.lo[i] - a[i]) / d, (self.hi[i] - a[i]) / d);
            if s0 > s1 {
                std::mem::swap(&mut s0, &mut s1);
            }
            t0 = t0.max(s0);
            t1 = t1.min(s1);
            if t0 >= t1 {
                return false;
            }
        }
        true
    }
}

/// A placed body: its occurrence and its box in the root frame.
#[derive(Clone, Debug)]
pub(crate) struct Body {
    pub occ: String,
    pub aabb: Aabb,
}

/// A body box (body frame) placed by `pose`, boxed again in the root frame.
pub(crate) fn placed_box(pose: &Pose, (lo, hi): (Vec3, Vec3)) -> Aabb {
    let corners = (0..8).map(|k| {
        pose.point([
            if k & 1 == 0 { lo[0] } else { hi[0] },
            if k & 2 == 0 { lo[1] } else { hi[1] },
            if k & 4 == 0 { lo[2] } else { hi[2] },
        ])
    });
    let mut out = Aabb {
        lo: [f64::INFINITY; 3],
        hi: [f64::NEG_INFINITY; 3],
    };
    for c in corners {
        out.lo = [0, 1, 2].map(|i| out.lo[i].min(c[i]));
        out.hi = [0, 1, 2].map(|i| out.hi[i].max(c[i]));
    }
    out
}

/// One end of a bundle as the search sees it.
pub(crate) struct Anchor<'a> {
    pub at: Vec3,
    /// The connector's datum normal; None for a node.
    pub normal: Option<Vec3>,
    /// The end's occurrence; None for a node.
    pub occ: Option<&'a str>,
}

fn leg(a: &Anchor<'_>) -> Vec3 {
    match a.normal {
        Some(n) => [0, 1, 2].map(|i| a.at[i] + EXIT_MM * n[i]),
        None => a.at,
    }
}

pub(super) fn clear(obstacles: &[Aabb], a: Vec3, b: Vec3) -> bool {
    !obstacles.iter().any(|o| o.crosses(a, b))
}

/// The suggested waypoints from `a` to `b` (module comment); None when the search finds no
/// path within the budget, which it spends from.
pub(crate) fn suggest(
    a: &Anchor<'_>,
    b: &Anchor<'_>,
    bodies: &[Body],
    network: &super::pathways::Network,
    budget: &mut usize,
) -> Option<Vec<Vec3>> {
    let (la, lb) = (leg(a), leg(b));
    let obstacles: Vec<Aabb> = bodies
        .iter()
        .map(|body| body.aabb.grown(CLEARANCE_MM))
        .filter(|o| !o.contains(la) && !o.contains(lb))
        .collect();
    let mut ends: Vec<Vec3> = Vec::new();
    if a.normal.is_some() {
        ends.push(la);
    }
    // Along the pathways when they connect the legs (R4); else free space, pulled tight.
    let path = if let Some(along) = network.through(&obstacles, la, lb) {
        along
    } else if clear(&obstacles, la, lb) {
        vec![la, lb]
    } else {
        let found = Lattice::new(&obstacles, la, lb).search(&obstacles, la, lb, budget)?;
        pulled(&obstacles, &found)
    };
    ends.extend(path.into_iter().skip(1));
    if b.normal.is_none() {
        ends.pop();
    }
    Some(ends)
}

/// The path pulled tight: from each kept point, the furthest later point in clear sight.
fn pulled(obstacles: &[Aabb], path: &[Vec3]) -> Vec<Vec3> {
    let mut out = vec![path[0]];
    let mut i = 0;
    while i + 1 < path.len() {
        let j = (i + 1..path.len())
            .rev()
            .find(|&j| clear(obstacles, path[i], path[j]))
            .unwrap_or(i + 1);
        out.push(path[j]);
        i = j;
    }
    out
}

/// The search lattice: `n` points a side `pitch` apart from `lo`.
struct Lattice {
    lo: Vec3,
    pitch: f64,
    n: [usize; 3],
}

impl Lattice {
    fn new(obstacles: &[Aabb], la: Vec3, lb: Vec3) -> Lattice {
        let mut lo = [0, 1, 2].map(|i| la[i].min(lb[i]));
        let mut hi = [0, 1, 2].map(|i| la[i].max(lb[i]));
        for o in obstacles {
            for i in 0..3 {
                lo[i] = lo[i].min(o.lo[i]);
                hi[i] = hi[i].max(o.hi[i]);
            }
        }
        let pad = CLEARANCE_MM;
        let ext = [0, 1, 2].map(|i| hi[i] - lo[i] + 2.0 * pad);
        let volume = ext.iter().map(|e| e.max(MIN_PITCH_MM)).product::<f64>();
        let pitch = MIN_PITCH_MM.max((volume / CELLS).cbrt());
        Lattice {
            lo: lo.map(|v| v - pad),
            pitch,
            n: ext.map(|e| (e / pitch).ceil() as usize + 1),
        }
    }

    fn index(&self, c: [usize; 3]) -> usize {
        (c[2] * self.n[1] + c[1]) * self.n[0] + c[0]
    }

    fn cell(&self, index: usize) -> [usize; 3] {
        [
            index % self.n[0],
            (index / self.n[0]) % self.n[1],
            index / (self.n[0] * self.n[1]),
        ]
    }

    fn point(&self, c: [usize; 3]) -> Vec3 {
        [0, 1, 2].map(|i| self.lo[i] + c[i] as f64 * self.pitch)
    }

    fn nearest(&self, p: Vec3) -> [usize; 3] {
        [0, 1, 2].map(|i| {
            (((p[i] - self.lo[i]) / self.pitch).round().max(0.0) as usize).min(self.n[i] - 1)
        })
    }

    fn neighbours(&self, c: [usize; 3]) -> impl Iterator<Item = [usize; 3]> + '_ {
        (0..6).filter_map(move |k| {
            let (axis, up) = (k / 2, k % 2 == 1);
            let mut d = c;
            if up {
                (c[axis] + 1 < self.n[axis]).then(|| {
                    d[axis] += 1;
                    d
                })
            } else {
                (c[axis] > 0).then(|| {
                    d[axis] -= 1;
                    d
                })
            }
        })
    }

    fn node_point(
        &self,
        c: [usize; 3],
        start: [usize; 3],
        goal: [usize; 3],
        la: Vec3,
        lb: Vec3,
    ) -> Vec3 {
        if c == start {
            la
        } else if c == goal {
            lb
        } else {
            self.point(c)
        }
    }

    fn step_blocked(
        &self,
        obstacles: &[Aabb],
        from_pt: Vec3,
        d: [usize; 3],
        goal: [usize; 3],
        to_pt: Vec3,
    ) -> bool {
        let cell_blocked = d != goal && obstacles.iter().any(|o| o.contains(self.point(d)));
        cell_blocked || !clear(obstacles, from_pt, to_pt)
    }

    /// A* from the point nearest `la` to the one nearest `lb`; the path with `la` and `lb` as
    /// its ends.
    fn search(
        &self,
        obstacles: &[Aabb],
        la: Vec3,
        lb: Vec3,
        budget: &mut usize,
    ) -> Option<Vec<Vec3>> {
        let (start, goal) = (self.nearest(la), self.nearest(lb));
        let h = |c: [usize; 3]| (0..3).map(|i| c[i].abs_diff(goal[i])).sum::<usize>();
        let mut came: HashMap<usize, usize> = HashMap::new();
        let mut cost: HashMap<usize, usize> = HashMap::from([(self.index(start), 0)]);
        let mut open = BinaryHeap::from([Reverse((h(start), 0usize, self.index(start)))]);
        while let Some(Reverse((_, g, at))) = open.pop() {
            let c = self.cell(at);
            if c == goal {
                return Some(self.walk(&came, at, la, lb));
            }
            if cost.get(&at).is_some_and(|&best| best < g) {
                continue;
            }
            *budget = budget.checked_sub(1)?;
            let from_pt = self.node_point(c, start, goal, la, lb);
            for d in self.neighbours(c) {
                let (next, step) = (self.index(d), g + 1);
                if cost.get(&next).is_some_and(|&best| best <= step) {
                    continue;
                }
                let to_pt = self.node_point(d, start, goal, la, lb);
                if self.step_blocked(obstacles, from_pt, d, goal, to_pt) {
                    continue;
                }
                cost.insert(next, step);
                came.insert(next, at);
                open.push(Reverse((step + h(d), step, next)));
            }
        }
        None
    }

    fn walk(&self, came: &HashMap<usize, usize>, goal: usize, la: Vec3, lb: Vec3) -> Vec<Vec3> {
        let mut cells = vec![goal];
        while let Some(&prev) = came.get(cells.last().unwrap_or(&goal)) {
            cells.push(prev);
        }
        cells.reverse();
        let mut points: Vec<Vec3> = cells.iter().map(|&i| self.point(self.cell(i))).collect();
        points[0] = la;
        if let Some(last) = points.last_mut() {
            *last = lb;
        }
        if points.len() == 1 {
            points.push(lb);
        }
        points
    }
}

/// The bodies a routed polyline passes through (module comment), sorted by occurrence id.
pub(crate) fn collisions<'a>(
    points: &[Vec3],
    bodies: &'a [Body],
    a_occ: Option<&str>,
    b_occ: Option<&str>,
) -> Vec<&'a str> {
    let last = points.len().saturating_sub(2);
    let mut hit: Vec<&str> = bodies
        .iter()
        .filter(|body| {
            let inner = body.aabb.shrunk(TOUCH_MM);
            points.windows(2).enumerate().any(|(i, w)| {
                let inside = |occ: Option<&str>, at: Vec3| {
                    occ == Some(body.occ.as_str()) && inner.contains(at)
                };
                let own = (i == 0 && inside(a_occ, w[0])) || (i == last && inside(b_occ, w[1]));
                !own && inner.crosses(w[0], w[1])
            })
        })
        .map(|body| body.occ.as_str())
        .collect();
    hit.sort_unstable();
    hit.dedup();
    hit
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::derive::pathways::Network;

    fn slab() -> Body {
        // A 100 × 100 × 1.6 board, top face at z = 0.
        Body {
            occ: "board".into(),
            aabb: Aabb {
                lo: [-50.0, -50.0, -1.6],
                hi: [50.0, 50.0, 0.0],
            },
        }
    }

    fn end(at: Vec3, normal: Vec3) -> Anchor<'static> {
        Anchor {
            at,
            normal: Some(normal),
            occ: None,
        }
    }

    #[test]
    fn a_clear_run_is_the_two_exit_legs() {
        let mut budget = EXPANSIONS;
        let s = suggest(
            &end([0.0, 0.0, 5.0], [0.0, 0.0, 1.0]),
            &end([200.0, 0.0, 5.0], [0.0, 0.0, 1.0]),
            &[],
            &Network::default(),
            &mut budget,
        );
        assert_eq!(s, Some(vec![[0.0, 0.0, 15.0], [200.0, 0.0, 15.0]]));
        assert_eq!(budget, EXPANSIONS);
    }

    #[test]
    fn a_route_from_the_top_to_the_bottom_goes_round_the_board_not_through_it() {
        let bodies = [slab()];
        let (a, b) = (
            end([0.0, 0.0, 5.0], [0.0, 0.0, 1.0]),
            end([0.0, 0.0, -6.6], [0.0, 0.0, -1.0]),
        );
        let mut budget = EXPANSIONS;
        let route = suggest(&a, &b, &bodies, &Network::default(), &mut budget)
            .expect("a path round the edge");
        let mut points = vec![a.at];
        points.extend(&route);
        points.push(b.at);
        assert!(collisions(&points, &bodies, None, None).is_empty());
        assert_eq!(route.first(), Some(&[0.0, 0.0, 15.0]));
        assert_eq!(route.last(), Some(&[0.0, 0.0, -16.6]));
        assert!(route.len() <= 6, "pulled tight: {route:?}");
        assert!(budget < EXPANSIONS);
    }

    #[test]
    fn the_search_stops_when_the_budget_is_spent() {
        let (a, b) = (
            end([0.0, 0.0, 5.0], [0.0, 0.0, 1.0]),
            end([0.0, 0.0, -6.6], [0.0, 0.0, -1.0]),
        );
        let mut budget = 3;
        assert_eq!(
            suggest(&a, &b, &[slab()], &Network::default(), &mut budget),
            None
        );
        assert_eq!(budget, 0);
    }

    #[test]
    fn a_straight_run_through_a_board_collides_and_its_own_body_does_not() {
        let bodies = [slab()];
        let through = [[0.0, 0.0, 5.0], [0.0, 0.0, -10.0]];
        assert_eq!(collisions(&through, &bodies, None, None), vec!["board"]);
        // A connector above its own board still collides when the route dives through it.
        assert_eq!(
            collisions(&through, &bodies, Some("board"), None),
            vec!["board"]
        );
        // One recessed inside its own body leaves it without a finding.
        let recessed = [[0.0, 0.0, -0.8], [0.0, 0.0, 10.0]];
        assert!(collisions(&recessed, &bodies, Some("board"), None).is_empty());
        assert_eq!(collisions(&recessed, &bodies, None, None), vec!["board"]);
        let over = [[0.0, 0.0, 5.0], [80.0, 0.0, 5.0], [80.0, 0.0, -10.0]];
        assert!(collisions(&over, &bodies, None, None).is_empty());
        let grazing = [[-60.0, 0.0, -0.2], [60.0, 0.0, -0.2]];
        assert!(
            collisions(&grazing, &bodies, None, None).is_empty(),
            "within the touch tolerance"
        );
    }

    #[test]
    fn a_turned_body_is_boxed_in_the_root_frame() {
        let pose = Pose::from_euler([10.0, 0.0, 0.0], [0.0, 0.0, 90.0]);
        let b = placed_box(&pose, ([0.0, 0.0, 0.0], [20.0, 10.0, 2.0]));
        for (got, want) in
            b.lo.iter()
                .chain(&b.hi)
                .zip([0.0, 0.0, 0.0, 10.0, 20.0, 2.0])
        {
            assert!((got - want).abs() < 1e-9, "{b:?}");
        }
    }

    #[test]
    fn thin_and_flex_boards_detect_collisions_without_inversion() {
        let flex = Body {
            occ: "flex".into(),
            aabb: Aabb {
                lo: [-20.0, -20.0, -0.2],
                hi: [20.0, 20.0, 0.0],
            },
        };
        let thin = Body {
            occ: "thin".into(),
            aabb: Aabb {
                lo: [-20.0, -20.0, -1.0],
                hi: [20.0, 20.0, 0.0],
            },
        };
        let through = [[0.0, 0.0, 5.0], [0.0, 0.0, -5.0]];
        assert_eq!(
            collisions(&through, std::slice::from_ref(&flex), None, None),
            vec!["flex"]
        );
        assert_eq!(
            collisions(&through, std::slice::from_ref(&thin), None, None),
            vec!["thin"]
        );
        // A route passing cleanly above a flex PCB must never produce a false collision.
        let above = [[0.0, 0.0, 0.5], [10.0, 0.0, 0.5]];
        assert!(collisions(&above, &[flex, thin], None, None).is_empty());
    }

    #[test]
    fn coarse_lattice_does_not_tunnel_through_thin_board() {
        // Meter-scale assembly forces a coarse lattice pitch (> 12 mm > 1.6 mm + 2*5 mm).
        let big = Body {
            occ: "big".into(),
            aabb: Aabb {
                lo: [-500.0, -500.0, -1.6],
                hi: [500.0, 500.0, 0.0],
            },
        };
        let a = end([0.0, 0.0, 10.0], [0.0, 0.0, 1.0]);
        let b = end([0.0, 0.0, -11.6], [0.0, 0.0, -1.0]);
        let mut budget = EXPANSIONS;
        let route = suggest(
            &a,
            &b,
            std::slice::from_ref(&big),
            &Network::default(),
            &mut budget,
        )
        .expect("path around meter board");
        let mut points = vec![a.at];
        points.extend(&route);
        points.push(b.at);
        assert!(
            collisions(&points, &[big], None, None).is_empty(),
            "route must not tunnel through board: {points:?}"
        );
    }
}
