//! Where every body sits in 3D.
//!
//! A pose someone set, by hand or from CAD, always wins, and moves only what hangs from it. Otherwise a mate lines its two
//! boards up: the pads of its joined pins, fitted in the plane, give the offset, the turn
//! and whether one board is turned over. Pads say nothing about height, so the boards are
//! [`GAP_MM`] apart unless the mate says how far. Two boards the same way up are joined through one of them, and pads do not
//! say which is on top, so the free side is taken. Nor do they show a card that stands on a
//! backplane: a board that would run into another is left beside the rest, as is one no mate
//! reaches.

use super::Context;
use super::harness::Solid;
use crate::connector::Connector;
use crate::document::{Kind, Placed};
use crate::out::{BodyPose, Bounds, ConnectionOut};
use crate::pose::Pose;
use std::collections::{BTreeMap, HashMap};

/// The space between two mated boards until someone places them, mm.
const GAP_MM: f64 = 10.0;
/// The space between boards nobody has placed, mm.
const ASIDE_MM: f64 = 20.0;
/// How far a pad may miss its partner for two boards to count as lined up, mm. The two halves of
/// a surface-mount connector often have rows a little apart: their leads bend out differently.
const FIT_MM: f64 = 0.5;
/// Sides given to a body whose size is not known, mm.
const UNKNOWN_MM: f64 = 50.0;

/// Where two joined pins' pads are, each on its own board.
type Pair = ([f64; 2], [f64; 2]);

/// A mate that lines its boards up: its id, the two occurrences, and where the second may sit
/// in the first's frame, likeliest first.
type Step<'a> = (&'a str, &'a str, &'a str, Vec<Pose>);
type Found<'a> = BTreeMap<&'a str, BodyPose>;

/// Every occurrence's and body's pose in document order, then the placed patch connectors'.
///
/// Setting one never moves what does not hang from it: everything else stays where it would be
/// with nothing set, and only what a mate hangs from a moved board goes with it.
pub(crate) fn places(cx: &Context<'_>, connections: &[ConnectionOut]) -> Vec<BodyPose> {
    let doc = cx.document;
    let occurrences = doc.occurrences.iter().map(|o| o.id.as_str());
    let ids: Vec<&str> = occurrences
        .chain(doc.bodies.iter().map(|b| b.id.as_str()))
        .collect();
    // A patch connector is only in 3D once someone puts it there.
    let patches: Vec<&str> = doc
        .patches
        .iter()
        .map(|p| p.id.as_str())
        .filter(|id| doc.poses.contains_key(*id))
        .collect();
    let steps: Vec<Step<'_>> = connections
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
    let untouched = untouched(cx, &ids, &steps);
    let mut found: Found<'_> = BTreeMap::new();
    for id in ids.iter().chain(&patches) {
        if let Some(Placed { pose, measured }) = doc.poses.get(*id) {
            let mut set = body(id, "set", None, *pose);
            set.measured.clone_from(measured);
            found.insert(id, set);
        }
    }
    for (id, at) in &untouched {
        if at.source == "mate" && at.via.is_none() {
            found.entry(id).or_insert_with(|| at.clone());
        }
    }
    follow(cx, &steps, &mut found, |_| true);
    for (id, at) in untouched {
        found.entry(id).or_insert(at);
    }
    let sized = |mut at: BodyPose| {
        at.bounds_mm = cx.interface(&at.id).and_then(|i| i.bounds);
        at
    };
    ids.iter()
        .chain(&patches)
        .filter_map(|id| found.remove(id).map(sized))
        .collect()
}

/// Every board that is somewhere with its tall parts, those in packages named with the package.
pub(crate) fn solids(cx: &Context<'_>, places: &[BodyPose]) -> Vec<Solid> {
    let mut found = Vec::new();
    for at in places {
        let Some(interface) = cx.interface(&at.id) else {
            continue;
        };
        if cx.document.occurrence(&at.id).map(|o| o.kind) == Some(Kind::Board) {
            let name = cx.name(&at.id);
            let board = interface
                .bounds
                .map(|bounds| Solid::board(&at.id, &name, at.pose, bounds, &interface.tall));
            found.extend(board.into_iter().flatten());
        }
        found.extend(interface.boards.iter().flat_map(|b| {
            let name = format!("{} in {}", b.name, cx.name(&at.id));
            Solid::board(&at.id, &name, at.pose.then(&b.pose), b.bounds, &b.tall)
        }));
    }
    found
}

/// Where everything sits while nobody has set anything. In each group that mates line up, the
/// board most mates meet holds still and the rest follow it. The largest such board's group is
/// at the origin; the other groups, and then what no mate places, stand in a row beside it.
fn untouched<'a>(cx: &Context<'_>, ids: &[&'a str], steps: &[Step<'a>]) -> Found<'a> {
    let mates = |id: &str| steps.iter().filter(|s| s.1 == id || s.2 == id).count();
    let mut anchors: Vec<&str> = ids.iter().copied().filter(|id| mates(id) > 0).collect();
    anchors.sort_by_key(|id| std::cmp::Reverse(mates(id)));
    let mut found: Found<'a> = BTreeMap::new();
    for anchor in anchors {
        if found.contains_key(anchor) {
            continue;
        }
        let mut group = BTreeMap::from([(anchor, body(anchor, "mate", None, Pose::IDENTITY))]);
        follow(cx, steps, &mut group, |id| !found.contains_key(id));
        if !found.is_empty() {
            if group.len() == 1 {
                continue;
            }
            let boxed = around(cx, &group);
            let right = around(cx, &found).max_mm[0] + ASIDE_MM;
            for at in group.values_mut() {
                at.pose.translation_mm[0] += right - boxed.min_mm[0];
                at.pose.translation_mm[1] -= boxed.min_mm[1];
            }
        }
        found.append(&mut group);
    }
    aside(cx, ids, &mut found);
    found
}

/// Carry poses along the mates, from what is already in `found` to whatever `may` be placed.
fn follow<'a>(
    cx: &Context<'_>,
    steps: &[Step<'a>],
    found: &mut Found<'a>,
    may: impl Fn(&str) -> bool,
) {
    let mut blocked: Vec<&str> = Vec::new();
    loop {
        let next = steps.iter().find_map(|(mate, a, b, steps)| {
            let (at, to, back) = match (found.get(a), found.get(b)) {
                (Some(at), None) => (at, *b, false),
                (None, Some(at)) => (at, *a, true),
                _ => return None,
            };
            let pose = |step: &Pose| at.pose.then(&if back { step.inverse() } else { *step });
            (!blocked.contains(mate) && may(to))
                .then(|| (*mate, to, steps.iter().map(pose).collect::<Vec<_>>()))
        });
        let Some((mate, to, poses)) = next else { break };
        let own = bounds(cx, to);
        let free = poses.into_iter().find(|pose| {
            let here = turned(&own, pose);
            !found
                .iter()
                .any(|(id, other)| overlap(&here, &turned(&bounds(cx, id), &other.pose)))
        });
        match free {
            Some(pose) => {
                found.insert(to, body(to, "mate", Some(mate), pose));
            }
            None => blocked.push(mate),
        }
    }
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

/// The box round everything in `found`.
fn around(cx: &Context<'_>, found: &Found<'_>) -> Bounds {
    let boxes = found.iter().map(|(id, b)| turned(&bounds(cx, id), &b.pose));
    boxes.fold(Bounds::EMPTY, |all, b| all.with(&b))
}

/// Lay what is left in a row, to the right of everything placed.
fn aside<'a>(cx: &Context<'_>, ids: &[&'a str], found: &mut Found<'a>) {
    let mut right = if found.is_empty() {
        0.0
    } else {
        around(cx, found).max_mm[0] + ASIDE_MM
    };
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

/// Whether the pads a mate joins fit only with `b` turned over; None when they do not say.
pub(super) fn turned_over(cx: &Context<'_>, c: &ConnectionOut) -> Option<bool> {
    fitted(cx, c).map(|(_, _, flipped)| flipped)
}

/// How the pads of the pins a mate joins fit.
fn fitted(cx: &Context<'_>, c: &ConnectionOut) -> Option<([f64; 2], f64, bool)> {
    let conn_a = cx.connector(&c.a.occ, &c.a.conn)?;
    let conn_b = cx.connector(&c.b.occ, &c.b.conn)?;
    let (pads_a, pads_b) = (pads(conn_a)?, pads(conn_b)?);
    let rows = |only: bool| -> Vec<Pair> {
        let pad = |pads: &Pads<'_>, pin: &str| {
            let (at, several) = pads.get(pin)?;
            (!only || !several).then_some(*at)
        };
        let rows = c.pins.iter();
        rows.filter_map(|row| Some((pad(&pads_a, &row.a.number)?, pad(&pads_b, &row.b.number)?)))
            .collect()
    };
    // Of a pin with several pads, as a shield has, nothing says which meets which.
    let mut pairs = rows(true);
    if pairs.len() < 3 {
        pairs = rows(false);
    }
    fit(&pairs)
}

/// Where `b`'s board may sit in `a`'s, from the pads of the pins the mate joins.
fn step(cx: &Context<'_>, c: &ConnectionOut) -> Option<Vec<Pose>> {
    let (offset, turn, flipped) = fitted(cx, c)?;
    let thick = |occ: &str| cx.interface(occ)?.bounds.map(|b| b.max_mm[2] - b.min_mm[2]);
    let (ta, tb) = (thick(&c.a.occ)?, thick(&c.b.occ)?);
    let apart = c.gap_mm.unwrap_or(GAP_MM) + (ta + tb) / 2.0;
    let above = cx.above(c, flipped);
    let up = above.unwrap_or(!cx.connector(&c.a.occ, &c.a.conn)?.board.as_ref()?.bottom);
    let z = if up { apart } else { -apart };
    let at = |z: f64| Pose::planar([offset[0], offset[1], z], turn, flipped);
    Some(if flipped || above.is_some() {
        vec![at(z)]
    } else {
        vec![at(z), at(-z)]
    })
}

/// Pin → where its first pad is, and whether it has several.
type Pads<'a> = HashMap<&'a str, ([f64; 2], bool)>;

fn pads(connector: &Connector) -> Option<Pads<'_>> {
    let mut found: Pads<'_> = HashMap::new();
    for pad in &connector.board.as_ref()?.pads {
        found
            .entry(&pad.pin)
            .and_modify(|(_, several)| *several = true)
            .or_insert(([pad.x, pad.y], false));
    }
    Some(found)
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
