//! B2B pin mapping from geometry (D16, PHASE1-DESIGN §5.3).
//!
//! Both pin fields go into the first connector's datum frame, with the second
//! turned as the pair's `keyRelation` says, and pads within
//! [`PAIR_TOLERANCE_MM`] pair up. Geometry needs pads in the mating face, so it
//! maps only connectors that mate along their footprint's Z axis; a right-angle
//! connector needs a pin map.

use crate::connector::{Datum, Pad};

/// Pads closer than this after the transform are the same position, mm.
pub const PAIR_TOLERANCE_MM: f64 = 0.1;

type Vector = [f64; 3];

fn cross(a: Vector, b: Vector) -> Vector {
    [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ]
}

fn dot(a: Vector, b: Vector) -> f64 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

/// `(origin, key, third axis)`, or None when the pads are not in the mating face.
fn frame(datum: &Datum) -> Option<(Vector, Vector, Vector)> {
    if (datum.normal[2].abs() - 1.0).abs() > 1e-6 {
        return None;
    }
    Some((datum.origin, datum.key, cross(datum.normal, datum.key)))
}

fn local(pads: &[Pad], (origin, key, third): (Vector, Vector, Vector)) -> Vec<(&str, f64, f64)> {
    pads.iter()
        .map(|pad| {
            let d = [pad.x - origin[0], pad.y - origin[1], -origin[2]];
            (pad.pin.as_str(), dot(d, key), dot(d, third))
        })
        .collect()
}

/// `a pin → b pin` by position with B's key `turn` (+1 aligned, −1 opposite) to A's.
///
/// Mated, B's normal opposes A's and its key is `turn`·A's key, so B's third
/// axis is −`turn`·A's: a B pad at (u, w) in its own frame sits at
/// (`turn`·u, −`turn`·w) in A's. None when either datum's pads are not in its
/// mating face. A pin whose pads land on two different partners is left out.
/// The pairs come in A's pad order.
pub fn geometry_map(
    a: (&Datum, &[Pad]),
    b: (&Datum, &[Pad]),
    turn: f64,
) -> Option<Vec<(String, String)>> {
    let (frame_a, frame_b) = (frame(a.0)?, frame(b.0)?);
    let b_pads: Vec<(&str, f64, f64)> = local(b.1, frame_b)
        .into_iter()
        .map(|(pin, u, w)| (pin, turn * u, -turn * w))
        .collect();
    let mut partners: Vec<(&str, Vec<&str>)> = Vec::new();
    let mut reverse: Vec<(&str, Vec<&str>)> = Vec::new();
    for (pin_a, ua, wa) in local(a.1, frame_a) {
        for &(pin_b, ub, wb) in &b_pads {
            if (ua - ub).hypot(wa - wb) <= PAIR_TOLERANCE_MM {
                add(&mut partners, pin_a, pin_b);
                add(&mut reverse, pin_b, pin_a);
            }
        }
    }
    let single = |pin: &str| {
        reverse
            .iter()
            .find(|(b, _)| *b == pin)
            .is_some_and(|(_, found)| found.len() == 1)
    };
    Some(
        partners
            .iter()
            .filter(|(_, found)| found.len() == 1 && single(found[0]))
            .map(|(a, found)| ((*a).to_owned(), found[0].to_owned()))
            .collect(),
    )
}

fn add<'a>(map: &mut Vec<(&'a str, Vec<&'a str>)>, key: &'a str, value: &'a str) {
    match map.iter_mut().find(|(k, _)| *k == key) {
        Some((_, found)) => {
            if !found.contains(&value) {
                found.push(value);
            }
        }
        None => map.push((key, vec![value])),
    }
}
