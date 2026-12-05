//! Splices (F8): removing one merges the two wires that meet there.

use super::super::{Batch, Step, reject};
use super::retire;
use crate::harness::{Wire, WireEnd};

/// Before a splice goes: two wires meeting there become one, the first keeping its id,
/// cable and vias plus the second's vias. More than two can't merge.
pub(super) fn merge_through(b: &mut Batch<'_>, at: usize, node: usize) -> Step {
    let h = &b.doc.harnesses[at];
    let id = h.nodes[node].id.clone();
    let meeting: Vec<usize> = (0..h.wires.len())
        .filter(|&i| h.wires[i].a.end == id || h.wires[i].b.end == id)
        .collect();
    let (keep, gone) = match meeting.as_slice() {
        [] => return Ok(()),
        &[keep, gone] => (keep, gone),
        many => {
            return Err(reject(
                "in-use",
                format!(
                    "{} wires meet at {}; remove all but two first",
                    many.len(),
                    h.nodes[node].name
                ),
            ));
        }
    };
    let far = |w: &Wire| -> WireEnd {
        if w.a.end == id {
            w.b.clone()
        } else {
            w.a.clone()
        }
    };
    let (a, z) = (far(&h.wires[keep]), far(&h.wires[gone]));
    if a == z {
        return Err(reject(
            "invalid",
            "both wires at the splice end on one cavity",
        ));
    }
    let wires = &mut b.doc.harnesses[at].wires;
    let extra = wires[gone].via.clone();
    let w = &mut wires[keep];
    w.a = a;
    w.b = z;
    w.via.extend(extra);
    let gone_id = wires.remove(gone).id;
    retire(b, at, &gone_id);
    Ok(())
}
