//! Where a harness's bundles run in 3D.
//!
//! A bundle someone shaped in CAD runs where it does there, its ends taken along when what they
//! are on has moved since. One someone shaped in Prism goes through the points they gave it. Any other is estimated: straight out of its connectors, then the
//! shortest way that a few points keep off the boards and their tall parts, each branch amid what it joins. That shows
//! what joins what, not a route. A bundle with an end nobody has placed has no run.

use super::clear::{Solid, detour, faces, hindrances, lifted};
use super::out::{HarnessOut, Run, RunSource};
use super::section::{Packings, section};
use crate::out::Seat;
use crate::pose::cross;
use sha2::{Digest, Sha256};
use std::collections::{HashMap, HashSet};

pub(super) use crate::pose::Vec3;

/// How far a bundle runs straight out of a connector, at least.
const EXIT_MM: f64 = 20.0;
/// How far out of a connector its wires come together, at least.
const FAN_MM: f64 = 15.0;
/// How far in front of a connector something may be and still have its bundle turn sooner.
const AHEAD_MM: f64 = 200.0;
/// A curve swings out by at most 4/27 of its pull, so this much of the room keeps it in it.
const SWING: f64 = 5.0;
/// Steps along the curve between two ends.
const CURVE: usize = 24;
/// Points closer than this have no room for a bundle between them.
const ROOM_MM: f64 = 5.0;
const STEPS: usize = 200;
/// An end nearer than this to its connector is on it.
const ON_MM: f64 = 0.01;
/// How far from a connector that has turned its bundle turns with it, at most.
const TURN_MM: f64 = 60.0;

fn zip(a: Vec3, b: Vec3, f: impl Fn(f64, f64) -> f64) -> Vec3 {
    [f(a[0], b[0]), f(a[1], b[1]), f(a[2], b[2])]
}

pub(super) fn plus(a: Vec3, b: Vec3, by: f64) -> Vec3 {
    zip(a, b, |p, q| p + q * by)
}

pub(super) fn minus(a: Vec3, b: Vec3) -> Vec3 {
    zip(a, b, |p, q| p - q)
}

fn dot(a: Vec3, b: Vec3) -> f64 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

pub(super) fn size(a: Vec3) -> f64 {
    dot(a, a).sqrt()
}

pub(super) fn unit(a: Vec3) -> Option<Vec3> {
    let n = size(a);
    (n > 1e-9).then(|| a.map(|c| c / n))
}

/// Give every bundle its run, once the ends have their seats, among `solids`.
pub(in crate::derive) fn run(h: &mut HarnessOut, solids: &[Solid], packings: &mut Packings) {
    let seats: HashMap<&str, &Seat> = h
        .ends
        .iter()
        .filter_map(|e| Some((e.item.id.as_str(), e.at.as_ref()?)))
        .collect();
    let places = arrange(h, &seats, solids);
    let runs: Vec<Option<Run>> = h
        .bundles
        .iter()
        .map(|b| {
            let [a, z] = [&b.item.a, &b.item.b].map(|id| {
                let at = *places.get(id.as_str())?;
                Some((at, seats.get(id.as_str()).map(|s| s.normal)))
            });
            let (a, z) = (a?, z?);
            let (points, source) = match (&b.item.path, &b.item.points) {
                (Some(path), _) => (reseated(path, a, z), RunSource::Cad),
                (None, Some(by)) => {
                    let exits = [&b.item.a, &b.item.b].map(|id| {
                        seats
                            .get(id.as_str())
                            .map_or(Exit::FREE, |s| Exit::of(s, &[]))
                    });
                    (shaped(a, z, exits, by), RunSource::Shaped)
                }
                (None, None) => {
                    let near = hindrances([a.0, z.0], solids);
                    let exits = [&b.item.a, &b.item.b].map(|id| {
                        seats
                            .get(id.as_str())
                            .map_or(Exit::FREE, |s| Exit::of(s, &near))
                    });
                    (clear_of(a, z, exits, solids), RunSource::Estimated)
                }
            };
            let (section, diameter_mm) = section(h, &b.item.id, packings);
            Some(Run {
                points,
                source,
                path_id: b.item.path.as_deref().map(path_id),
                diameter_mm,
                section,
            })
        })
        .collect();
    for (bundle, run) in h.bundles.iter_mut().zip(runs) {
        bundle.run = run.map(|r| Run {
            points: r
                .points
                .into_iter()
                .map(|p| p.map(|c| (c * 100.0).round() / 100.0 + 0.0))
                .collect(),
            ..r
        });
        // The run says it, wherever its ends are now.
        bundle.item.path = None;
    }
}

/// What tells one CAD path from another: a digest of every point of it, to a hundredth of a millimetre.
/// It is of the path as it was taken, wherever its ends are now.
fn path_id(path: &[Vec3]) -> String {
    let mut digest = Sha256::new();
    for c in path.iter().flatten() {
        digest.update(format!("{:.0},", c * 100.0 + 0.0).replace("-0,", "0,"));
    }
    digest.finalize()[..8]
        .iter()
        .map(|byte| format!("{byte:02x}"))
        .collect()
}

/// A place for every end and branch that can have one.
fn arrange<'a>(
    h: &'a HarnessOut,
    seats: &HashMap<&'a str, &Seat>,
    solids: &[Solid],
) -> HashMap<&'a str, Vec3> {
    let mut at: HashMap<&str, Vec3> = seats.iter().map(|(id, s)| (*id, s.point_mm)).collect();
    let mut beside: HashMap<&str, Vec<&str>> = HashMap::new();
    for b in &h.bundles {
        let (a, z) = (b.item.a.as_str(), b.item.b.as_str());
        beside.entry(a).or_default().push(z);
        beside.entry(z).or_default().push(a);
        if let Some([first, .., last]) = b.item.path.as_deref() {
            at.entry(a).or_insert(*first);
            at.entry(z).or_insert(*last);
        }
    }
    for n in &h.nodes {
        if let Some(place) = n.item.at {
            at.entry(n.item.id.as_str()).or_insert(place);
        }
    }
    if at.is_empty() {
        return at;
    }
    let ends: HashSet<&str> = h.ends.iter().map(|e| e.item.id.as_str()).collect();
    let near = |id: &str| beside.get(id).into_iter().flatten().copied();
    let mean = |of: &[Vec3]| {
        let sum = of.iter().fold([0.0; 3], |s, p| plus(s, *p, 1.0));
        sum.map(|c| c / of.len() as f64)
    };
    // In the document's order, so that the same harness is always arranged the same way.
    let ids = h.ends.iter().map(|e| e.item.id.as_str());
    let mut reached: Vec<&str> = ids
        .chain(h.nodes.iter().map(|n| n.item.id.as_str()))
        .filter(|id| at.contains_key(id))
        .collect();
    let middle = mean(&reached.iter().map(|id| at[id]).collect::<Vec<_>>());
    let mut branches = Vec::new();
    let mut next = 0;
    while let Some(here) = reached.get(next).copied() {
        next += 1;
        for id in near(here) {
            if !at.contains_key(id) && !ends.contains(id) {
                at.insert(id, middle);
                branches.push(id);
                reached.push(id);
            }
        }
    }
    for _ in 0..STEPS {
        for id in &branches {
            let around: Vec<Vec3> = near(id).filter_map(|q| at.get(q).copied()).collect();
            at.insert(id, mean(&around));
        }
    }
    for id in &branches {
        // Each lift clears at least one neighbour for good.
        for _ in 0..=near(id).count() {
            let here = at[id];
            let crowded = near(id)
                .filter_map(|q| at.get(q))
                .any(|q| size(minus(here, *q)) < ROOM_MM);
            if !crowded {
                break;
            }
            at.insert(id, plus(here, [0.0, 0.0, 1.0], 2.0 * ROOM_MM));
        }
        at.insert(id, lifted(at[id], solids));
    }
    at
}

type Side = (Vec3, Option<Vec3>);

/// How a bundle leaves an end.
#[derive(Clone, Copy)]
struct Exit {
    /// How far it runs straight out, mm.
    straight: f64,
    /// How hard its curve holds to that way, at most.
    pull: f64,
}

impl Exit {
    const FREE: Exit = Exit {
        straight: 0.0,
        pull: f64::INFINITY,
    };

    /// Out of what is at `seat`: straight past the back of its connector and until its wires have
    /// come together, as the viewer has them (harness-strands.js). It turns sooner when one of
    /// `solids` is in front, halfway from the back of the connector to that.
    fn of(seat: &Seat, solids: &[&Solid]) -> Exit {
        let lead = seat.housing.as_ref().map_or(0.0, |h| h.size_mm[2]);
        let spread = seat
            .pins
            .values()
            .map(|p| size(minus(*p, seat.point_mm)))
            .fold(0.0, f64::max);
        let straight = (lead + FAN_MM.max(1.2 * spread)).max(EXIT_MM);
        let ahead = plus(seat.point_mm, seat.normal, AHEAD_MM);
        match faces(seat.point_mm, ahead, solids) {
            Some(gap) if gap > lead => {
                let straight = straight.min(f64::midpoint(lead, gap));
                Exit {
                    straight,
                    pull: SWING * (gap - straight),
                }
            }
            _ => Exit {
                straight,
                pull: f64::INFINITY,
            },
        }
    }
}

/// [`estimated`], by as few points as keep it off the boards and their tall parts, or off the
/// boards alone when there is no such way.
fn clear_of(a: Side, b: Side, exits: [Exit; 2], solids: &[Solid]) -> Vec<Vec3> {
    let draw = |by: &[Vec3]| estimated(a, b, exits, by);
    let plain = draw(&[]);
    // Between where it is out of its ends: that much of it is fixed.
    let from = if a.1.is_some() { plain[1] } else { plain[0] };
    let to = plain[plain.len() - if b.1.is_some() { 2 } else { 1 }];
    let all = hindrances([a.0, b.0], solids);
    let boards = solids.iter().filter(|s| s.part.is_none()).collect();
    let by = [all, boards]
        .iter()
        .find_map(|those| detour((from, to), those, draw))
        .unwrap_or_default();
    if by.is_empty() { plain } else { draw(&by) }
}

/// Through the points someone gave it. It leaves its ends by no more than there is room for before
/// the nearest of those. `shaping.ts` draws the same while one is dragged.
fn shaped(a: Side, b: Side, mut exits: [Exit; 2], by: &[Vec3]) -> Vec<Vec3> {
    for (exit, (at, next)) in exits.iter_mut().zip([(a.0, by.first()), (b.0, by.last())]) {
        if let Some(next) = next {
            exit.straight = exit.straight.min(size(minus(*next, at)) / 3.0);
        }
    }
    estimated(a, b, exits, by)
}

/// The points a bundle nobody has shaped is drawn through: straight for `exits` mm out of its
/// ends, and past each of `by`.
fn estimated((a, out_a): Side, (b, out_b): Side, exits: [Exit; 2], by: &[Vec3]) -> Vec<Vec3> {
    let leave = |at: Vec3, out: Option<Vec3>, exit: f64, to: Vec3| {
        out.map(|n| plus(at, n, exit.min(size(minus(to, at)) / 3.0)))
    };
    let (exit_a, exit_b) = (
        leave(a, out_a, exits[0].straight, b),
        leave(b, out_b, exits[1].straight, a),
    );
    let (p, q) = (exit_a.unwrap_or(a), exit_b.unwrap_or(b));
    let knots: Vec<Vec3> = [&[p], by, &[q]].concat();
    let last_span = knots.len() - 2;
    // Which way it goes through each point: out of an end, or on from the one before to the next.
    let way = |i: usize| match i {
        0 => out_a,
        _ if i > last_span => out_b.map(|n| n.map(|c| -c)),
        _ => unit(minus(knots[i + 1], knots[i - 1])),
    };
    let curve = (0..=last_span).flat_map(|i| {
        let (p, q) = (knots[i], knots[i + 1]);
        let across = minus(q, p);
        let pull = size(across).max(if by.is_empty() { EXIT_MM } else { 0.0 });
        let held = |j: usize| match j {
            0 => pull.min(exits[0].pull),
            _ if j > last_span => pull.min(exits[1].pull),
            _ => pull,
        };
        let [from, to] = [i, i + 1].map(|j| way(j).map_or(across, |n| n.map(|c| c * held(j))));
        (usize::from(i > 0)..=CURVE).map(move |step| {
            let t = step as f64 / CURVE as f64;
            let (t2, t3) = (t * t, t * t * t);
            [0, 1, 2].map(|k| {
                (2.0 * t3 - 3.0 * t2 + 1.0) * p[k]
                    + (t3 - 2.0 * t2 + t) * from[k]
                    + (3.0 * t2 - 2.0 * t3) * q[k]
                    + (t3 - t2) * to[k]
            })
        })
    });
    let first = exit_a.map(|_| a);
    let last = exit_b.map(|_| b);
    first.into_iter().chain(curve).chain(last).collect()
}

fn smooth(t: f64) -> f64 {
    let t = t.clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}

/// `path` with its ends where they are now, giving way evenly between them.
fn reseated(path: &[Vec3], a: Side, b: Side) -> Vec<Vec3> {
    let mut along = vec![0.0];
    for pair in path.windows(2) {
        along.push(along[along.len() - 1] + size(minus(pair[1], pair[0])));
    }
    let whole = along[along.len() - 1];
    let last = path.len() - 1;
    let sides =
        [(a, path[0], path[1]), (b, path[last], path[last - 1])].map(|((at, out), end, inner)| {
            let shift = minus(at, end);
            let moved = size(shift) > ON_MM;
            // A connector that has turned takes the first of its bundle round with it.
            let turn = out
                .filter(|_| moved)
                .and_then(|out| Some((unit(minus(inner, end))?, out)));
            (end, if moved { shift } else { [0.0; 3] }, turn)
        });
    path.iter()
        .zip(&along)
        .map(|(p, s)| {
            let from = [*s, whole - s];
            let mut now = *p;
            for ((end, shift, turn), s) in sides.iter().zip(from) {
                let share = if whole > 0.0 { 1.0 - s / whole } else { 1.0 };
                now = plus(now, *shift, smooth(share));
                if let Some((was, out)) = turn {
                    let arm = minus(*p, *end);
                    let turned = minus(rotated(arm, *was, *out), arm);
                    now = plus(now, turned, smooth(1.0 - s / TURN_MM.min(whole / 2.0)));
                }
            }
            now
        })
        .collect()
}

/// `v` by the least turn that takes the direction `from` to `to`.
fn rotated(v: Vec3, from: Vec3, to: Vec3) -> Vec3 {
    let axis = cross(from, to);
    let cos = dot(from, to);
    if cos < -0.999_999 {
        // Straight back: about anything square to it.
        let square = if from[0].abs() < 0.9 {
            [1.0, 0.0, 0.0]
        } else {
            [0.0, 1.0, 0.0]
        };
        let axis = unit(cross(from, square)).unwrap_or(square);
        return minus(axis.map(|c| c * 2.0 * dot(axis, v)), v);
    }
    let k = dot(axis, v) / (1.0 + cos);
    plus(plus(v.map(|c| c * cos), cross(axis, v), 1.0), axis, k)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn close(a: Vec3, b: Vec3) {
        assert!(size(minus(a, b)) < 1e-6, "{a:?} != {b:?}");
    }

    const X: Vec3 = [1.0, 0.0, 0.0];
    const Y: Vec3 = [0.0, 1.0, 0.0];

    #[test]
    fn an_estimate_leaves_both_connectors_straight() {
        let found = estimated(
            ([0.0; 3], Some(Y)),
            ([90.0, 0.0, 0.0], None),
            [
                Exit {
                    straight: 25.0,
                    ..Exit::FREE
                },
                Exit::FREE,
            ],
            &[],
        );
        close(found[0], [0.0; 3]);
        close(found[1], [0.0, 25.0, 0.0]);
        // It goes on the way it left before it turns.
        assert!(found[2][1] > 25.0 && found[2][0] < 1.0, "{found:?}");
        close(found[found.len() - 1], [90.0, 0.0, 0.0]);
    }

    #[test]
    fn a_shaped_bundle_goes_through_its_points_as_the_page_draws_it() {
        #[derive(serde::Deserialize)]
        struct Case {
            a: Side,
            b: Side,
            straight: [f64; 2],
            points: Vec<Vec3>,
            run: Vec<Vec3>,
        }
        let cases: Vec<Case> =
            serde_json::from_str(include_str!("../../../tests/shaped-runs.json")).unwrap();
        for case in cases {
            let exits = case.straight.map(|straight| Exit {
                straight,
                ..Exit::FREE
            });
            let found = shaped(case.a, case.b, exits, &case.points);
            for p in &case.points {
                assert!(found.iter().any(|q| size(minus(*p, *q)) < 1e-6));
            }
            assert_eq!(found.len(), case.run.len());
            for (p, q) in found.iter().zip(&case.run) {
                assert!(size(minus(*p, *q)) < 1e-3, "{p:?} != {q:?}");
            }
        }
    }

    #[test]
    fn a_path_stays_put_while_its_ends_do() {
        let path = [[0.0; 3], [50.0, 10.0, 0.0], [100.0, 0.0, 0.0]];
        // Its first leg is not quite along the connector: someone drew it so.
        let found = reseated(&path, (path[0], Some(X)), (path[2], Some(X.map(|c| -c))));
        assert_eq!(found, path);
    }

    #[test]
    fn a_moved_end_takes_the_path_along_and_leaves_the_other() {
        let path = [[0.0; 3], [50.0, 0.0, 0.0], [100.0, 0.0, 0.0]];
        let up = [100.0, 0.0, 20.0];
        let found = reseated(&path, (path[0], None), (up, None));
        close(found[0], path[0]);
        close(found[1], [50.0, 0.0, 10.0]);
        close(found[2], up);
    }

    #[test]
    fn a_turned_connector_turns_the_start_of_its_path() {
        let path: Vec<Vec3> = (0..=20).map(|i| [f64::from(i) * 10.0, 0.0, 0.0]).collect();
        let at = [0.0, 5.0, 0.0];
        let found = reseated(&path, (at, Some(Y)), (path[20], None));
        close(found[0], at);
        let first = unit(minus(found[1], found[0])).unwrap();
        assert!(dot(first, Y) > 0.9, "{first:?}");
        close(found[20], path[20]);
    }

    #[test]
    fn a_direction_turns_straight_back_too() {
        close(rotated(X, X, Y), Y);
        close(rotated(X, X, X.map(|c| -c)), [-1.0, 0.0, 0.0]);
    }
}
