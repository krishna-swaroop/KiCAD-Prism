//! Where every body sits in 3D (R-40).
//!
//! A pose someone set, by hand or from CAD, always wins. Otherwise a mate lines its two
//! boards up: the pads of its joined pins, fitted in the plane, give the offset, the turn
//! and whether one board is turned over. Pads say nothing about height, so the boards are
//! [`GAP_MM`] apart, and nothing about a card that stands on a backplane, so a board that
//! would run into another is left beside the rest, as is one no mate reaches.

use super::Context;
use crate::connector::{Connector, Pad};
use crate::document::Placed;
use crate::out::{BodyPose, Bounds, ConnectionOut};
use crate::pose::Pose;
use std::collections::BTreeMap;

/// The space between two mated boards until someone places them, mm.
const GAP_MM: f64 = 10.0;
/// The space between boards nobody has placed, mm.
const ASIDE_MM: f64 = 20.0;
/// How far a pad may miss its partner for two boards to count as lined up, mm.
const FIT_MM: f64 = 0.2;
/// Sides given to a body whose size is not known, mm.
const UNKNOWN_MM: f64 = 50.0;

/// Where two joined pins' pads are, each on its own board.
type Pair = ([f64; 2], [f64; 2]);

/// Every occurrence's and body's pose, in document order.
pub(crate) fn places(cx: &Context<'_>, connections: &[ConnectionOut]) -> Vec<BodyPose> {
    let doc = cx.document;
    let ids = || {
        let occurrences = doc.occurrences.iter().map(|o| o.id.as_str());
        occurrences.chain(doc.bodies.iter().map(|b| b.id.as_str()))
    };
    let mut found: BTreeMap<&str, BodyPose> = BTreeMap::new();
    for id in ids() {
        if let Some(Placed { pose, measured }) = doc.poses.get(id) {
            let mut set = body(id, "set", None, *pose);
            set.measured.clone_from(measured);
            found.insert(id, set);
        }
    }
    let steps: Vec<(&str, &str, &str, Pose)> = connections
        .iter()
        .filter(|c| c.kind == "mate" && c.a.occ != c.b.occ)
        .filter_map(|c| {
            Some((
                c.id.as_str(),
                c.a.occ.as_str(),
                c.b.occ.as_str(),
                step(cx, c)?,
            ))
        })
        .collect();
    // With nothing set, the board most mates meet stays where it is and the rest follow it.
    if found.is_empty() {
        let mates = |id: &str| steps.iter().filter(|s| s.1 == id || s.2 == id).count();
        let first = ids().rev().max_by_key(|id| mates(id));
        if let Some(id) = first.filter(|id| mates(id) > 0) {
            found.insert(id, body(id, "mate", None, Pose::IDENTITY));
        }
    }
    let mut blocked: Vec<&str> = Vec::new();
    loop {
        let next = steps.iter().find_map(|(mate, a, b, step)| {
            let (at, to, step) = match (found.get(a), found.get(b)) {
                (Some(at), None) => (at, *b, *step),
                (None, Some(at)) => (at, *a, step.inverse()),
                _ => return None,
            };
            (!blocked.contains(mate)).then(|| (*mate, to, at.pose.then(&step)))
        });
        let Some((mate, to, pose)) = next else { break };
        let here = turned(&bounds(cx, to), &pose);
        if found
            .iter()
            .any(|(id, other)| overlap(&here, &turned(&bounds(cx, id), &other.pose)))
        {
            blocked.push(mate);
        } else {
            found.insert(to, body(to, "mate", Some(mate), pose));
        }
    }
    aside(cx, ids(), &mut found);
    let sized = |mut at: BodyPose| {
        at.bounds_mm = cx.interface(&at.id).and_then(|i| i.bounds);
        at
    };
    ids().filter_map(|id| found.remove(id).map(sized)).collect()
}

fn body(id: &str, source: &'static str, via: Option<&str>, pose: Pose) -> BodyPose {
    BodyPose {
        id: id.to_owned(),
        source,
        via: via.map(str::to_owned),
        pose: pose.canonical(f64::MAX).unwrap_or(pose),
        measured: None,
        bounds_mm: None,
    }
}

/// Lay what is left in a row, to the right of everything placed.
fn aside<'a>(
    cx: &Context<'_>,
    ids: impl Iterator<Item = &'a str>,
    found: &mut BTreeMap<&'a str, BodyPose>,
) {
    let mut right = found
        .iter()
        .map(|(id, b)| turned(&bounds(cx, id), &b.pose).max_mm[0] + ASIDE_MM)
        .fold(0.0, f64::max);
    for id in ids {
        if found.contains_key(id) {
            continue;
        }
        let own = bounds(cx, id);
        let pose = Pose {
            translation_mm: [right - own.min_mm[0], -own.min_mm[1], 0.0],
            ..Pose::IDENTITY
        };
        right += own.max_mm[0] - own.min_mm[0] + ASIDE_MM;
        found.insert(id, body(id, "unplaced", None, pose));
    }
}

/// Where `b`'s board sits in `a`'s, from the pads of the pins the mate joins.
fn step(cx: &Context<'_>, c: &ConnectionOut) -> Option<Pose> {
    let conn_a = cx.connector(&c.a.occ, &c.a.conn)?;
    let conn_b = cx.connector(&c.b.occ, &c.b.conn)?;
    let pads: Vec<Pair> = c
        .pins
        .iter()
        .filter_map(|row| Some((pad(conn_a, &row.a.number)?, pad(conn_b, &row.b.number)?)))
        .collect();
    let (offset, turn, flipped) = fit(&pads)?;
    let thick = |occ: &str| cx.interface(occ)?.bounds.map(|b| b.max_mm[2] - b.min_mm[2]);
    let (ta, tb) = (thick(&c.a.occ)?, thick(&c.b.occ)?);
    let apart = GAP_MM + (ta + tb) / 2.0;
    let z = if conn_a.board.as_ref()?.bottom {
        -apart
    } else {
        apart
    };
    Some(Pose::planar([offset[0], offset[1], z], turn, flipped))
}

fn pad(connector: &Connector, pin: &str) -> Option<[f64; 2]> {
    let pads: &[Pad] = &connector.board.as_ref()?.pads;
    pads.iter().find(|p| p.pin == pin).map(|p| [p.x, p.y])
}

/// The offset, turn and flip that carry the second points onto the first; None unless exactly
/// one of the two sides up does.
fn fit(pairs: &[Pair]) -> Option<([f64; 2], f64, bool)> {
    if pairs.len() < 3 {
        return None;
    }
    let n = pairs.len() as f64;
    let mean =
        |of: fn(&Pair) -> [f64; 2]| [0, 1].map(|i| pairs.iter().map(|p| of(p)[i]).sum::<f64>() / n);
    let (ma, mb) = (mean(|p| p.0), mean(|p| p.1));
    let fits = [false, true].map(|flipped| {
        let side = if flipped { -1.0 } else { 1.0 };
        let (mut sin, mut cos) = (0.0, 0.0);
        for (a, b) in pairs {
            let (ax, ay) = (a[0] - ma[0], a[1] - ma[1]);
            let (bx, by) = (side * (b[0] - mb[0]), b[1] - mb[1]);
            cos += ax * bx + ay * by;
            sin += ay * bx - ax * by;
        }
        let turn = sin.atan2(cos);
        let (s, c) = turn.sin_cos();
        let to = |b: [f64; 2]| [side * b[0] * c - b[1] * s, side * b[0] * s + b[1] * c];
        let at = to(mb);
        let offset = [ma[0] - at[0], ma[1] - at[1]];
        let worst = pairs
            .iter()
            .map(|(a, b)| {
                let p = to(*b);
                (p[0] + offset[0] - a[0]).hypot(p[1] + offset[1] - a[1])
            })
            .fold(0.0, f64::max);
        (worst <= FIT_MM).then_some((offset, turn, flipped))
    });
    match fits {
        [Some(only), None] | [None, Some(only)] => Some(only),
        _ => None,
    }
}

fn bounds(cx: &Context<'_>, id: &str) -> Bounds {
    let known = cx.interface(id).and_then(|i| i.bounds);
    known.unwrap_or(Bounds {
        min_mm: [0.0; 3],
        max_mm: [UNKNOWN_MM; 3],
    })
}

/// The box round `own` once its frame sits at `pose`.
pub(crate) fn turned(own: &Bounds, pose: &Pose) -> Bounds {
    let mut out = Bounds::EMPTY;
    for corner in 0..8 {
        let at = [0, 1, 2].map(|i| {
            if corner >> i & 1 == 0 {
                own.min_mm[i]
            } else {
                own.max_mm[i]
            }
        });
        let p = pose.point(at);
        out = out.with(&Bounds {
            min_mm: p,
            max_mm: p,
        });
    }
    out
}

/// Whether two boxes share more than a touching face.
fn overlap(a: &Bounds, b: &Bounds) -> bool {
    (0..3).all(|i| a.min_mm[i] < b.max_mm[i] - 0.01 && b.min_mm[i] < a.max_mm[i] - 0.01)
}

#[cfg(test)]
mod tests {
    use super::*;

    const FIELD: [[f64; 2]; 4] = [[0.0, 0.0], [2.0, 0.0], [0.0, 5.0], [2.0, 5.0]];

    #[test]
    fn a_pad_field_gives_the_offset_the_turn_and_the_flip() {
        for flipped in [false, true] {
            let pose = Pose::planar([30.0, -4.0, 0.0], 1.1, flipped);
            let pairs: Vec<_> = FIELD
                .iter()
                .map(|b| {
                    let a = pose.point([b[0], b[1], 0.0]);
                    ([a[0], a[1]], *b)
                })
                .collect();
            let (offset, turn, found) = fit(&pairs).expect("it fits one way up");
            assert_eq!(found, flipped);
            assert!((turn - 1.1).abs() < 1e-9);
            assert!((offset[0] - 30.0).abs() < 1e-9 && (offset[1] + 4.0).abs() < 1e-9);
        }
    }

    #[test]
    fn pads_that_fit_both_ways_up_or_neither_give_nothing() {
        let row: Vec<_> = [0.0, 1.0, 2.0].map(|x| ([x, 0.0], [x, 0.0])).to_vec();
        assert!(
            fit(&row).is_none(),
            "a single row looks the same turned over"
        );
        let bent = [
            ([0.0, 0.0], [0.0, 0.0]),
            ([2.0, 0.0], [3.0, 0.0]),
            ([0.0, 5.0], [0.0, 5.0]),
        ];
        assert!(fit(&bent).is_none());
    }
}
