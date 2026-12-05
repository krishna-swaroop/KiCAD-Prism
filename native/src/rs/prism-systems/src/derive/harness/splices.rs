//! Splices (F8) in the view: one with no part, and one fewer than two wires meet at.

use crate::harness::Node;

/// The splice names each finding lists.
#[derive(Default)]
pub(super) struct Splices {
    pub unset: Vec<String>,
    pub open: Vec<String>,
}

impl Splices {
    pub(super) fn check(&mut self, n: &Node, meeting: usize) {
        if n.mpn.is_none() {
            self.unset.push(n.name.clone());
        }
        if meeting < 2 {
            self.open.push(n.name.clone());
        }
    }
}

/// Wires meeting at a splice, else wires through the node (a patch's used cavities).
pub(super) fn used(h: &crate::harness::Harness, n: &Node, meeting: usize) -> usize {
    if n.kind == crate::harness::NodeKind::Splice {
        meeting
    } else {
        h.wires
            .iter()
            .filter(|w| w.via.iter().any(|v| v.node == n.id))
            .count()
    }
}
