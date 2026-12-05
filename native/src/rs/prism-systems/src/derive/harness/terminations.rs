//! Wire ends without a cavity: a wire floating at both ends, a non-shield wire left open at
//! one end, and a wire landed on a backshell the end has no part for.

use super::super::nets::SPLICE;
use super::super::node;
use crate::connector::Pin;
use crate::harness::{AccessoryKind, Harness, SHIELD_CORE, Termination, Wire, WireEnd};

/// The wire ids each finding lists.
#[derive(Default)]
pub(super) struct Terminations {
    pub floating: Vec<String>,
    pub loose: Vec<String>,
    pub bare: Vec<String>,
}

fn is_shield(w: &Wire) -> bool {
    w.cable.as_ref().is_some_and(|c| c.core == SHIELD_CORE)
}

pub(super) fn check(h: &Harness) -> Terminations {
    let mut t = Terminations::default();
    for w in &h.wires {
        let ends = [&w.a, &w.b];
        let open = ends
            .iter()
            .filter(|e| e.termination == Some(Termination::Open))
            .count();
        if open == 2 {
            t.floating.push(w.id.clone());
        } else if open == 1 && !is_shield(w) {
            t.loose.push(w.id.clone());
        }
        let bare = ends.iter().any(|e| {
            e.termination == Some(Termination::Backshell)
                && h.end(&e.end)
                    .is_some_and(|end| end.accessory(AccessoryKind::Backshell).is_none())
        });
        if bare {
            t.bare.push(w.id.clone());
        }
    }
    t
}

/// A wire end's union-find node, and whether it is virtual (a splice or a backshell, never a
/// pin); none for an open end, an unbound end or a missing pin.
pub(super) fn net_node(h: &Harness, end: &WireEnd, pin: Option<&Pin>) -> Option<(String, bool)> {
    if h.is_splice(&end.end) {
        return Some((format!("{SPLICE}{}/{}", h.id, end.end), true));
    }
    match end.termination {
        Some(Termination::Backshell) => {
            Some((format!("{SPLICE}{}/{}:backshell", h.id, end.end), true))
        }
        Some(Termination::Open) => None,
        None => {
            let (occ, conn) = h.end(&end.end)?.bound()?;
            Some((node(occ, conn, pin?), false))
        }
    }
}

/// For a wire open at one end, its other end and that end's pin: the wire carries that net
/// without joining anything.
pub(super) fn open_far<'a, 'p>(
    w: &'a Wire,
    pa: Option<&'p Pin>,
    pb: Option<&'p Pin>,
) -> Option<(&'a WireEnd, Option<&'p Pin>)> {
    let open = |e: &WireEnd| e.termination == Some(Termination::Open);
    if open(&w.a) {
        Some((&w.b, pb))
    } else if open(&w.b) {
        Some((&w.a, pa))
    } else {
        None
    }
}
