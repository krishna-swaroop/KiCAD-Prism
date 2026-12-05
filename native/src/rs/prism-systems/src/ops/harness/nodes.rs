//! Node edits: the fields `set-harness-node` may change per kind, and the bundle join when a
//! breakout or splice on two bundles goes.

use super::super::{Op, Step, name, reject};
use super::{mpn, optional, route, ways};
use crate::document::FreePose;
use crate::harness::{Bundle, Node, NodeKind};

/// The fields one `set-harness-node` changes; `Some(None)` clears.
pub(super) struct NodeEdit {
    name: Option<String>,
    ways: Option<Option<u32>>,
    plug: Option<Option<String>>,
    receptacle: Option<Option<String>>,
    mpn: Option<Option<String>>,
}

impl NodeEdit {
    /// Read the fields, refusing a patch field on another kind and an MPN on a non-splice.
    pub(super) fn read(op: &Op, kind: NodeKind) -> Step<Self> {
        let edit = Self {
            name: op
                .contains_key("name")
                .then(|| name(op, "name"))
                .transpose()?,
            ways: optional(op, "ways", ways)?,
            plug: optional(op, "plug", mpn("plug"))?,
            receptacle: optional(op, "receptacle", mpn("receptacle"))?,
            mpn: optional(op, "mpn", mpn("mpn"))?,
        };
        if edit.mpn.is_some() && kind != NodeKind::Splice {
            return Err(reject("not-a-splice", "only a splice has an mpn"));
        }
        let patch_fields = edit.ways.is_some() || edit.plug.is_some() || edit.receptacle.is_some();
        if patch_fields && kind != NodeKind::Patch {
            return Err(reject(
                "not-a-patch",
                "only a patch connector has ways, a plug and a receptacle",
            ));
        }
        Ok(edit)
    }

    pub(super) fn apply(self, node: &mut Node) {
        if let Some(v) = self.name {
            node.name = v;
        }
        if let Some(v) = self.ways {
            node.ways = v;
        }
        if let Some(v) = self.plug {
            node.plug = v;
        }
        if let Some(v) = self.receptacle {
            node.receptacle = v;
        }
        if let Some(v) = self.mpn {
            node.mpn = v;
        }
    }
}

/// The users that block a node's removal, all but its dead-end bundle when it takes one along.
pub(super) fn users_but(users: Vec<String>, dead_end: Option<&str>) -> Vec<String> {
    users
        .into_iter()
        .filter(|u| Some(u.as_str()) != dead_end)
        .collect()
}

/// Join the two bundles at node `id` into `keep`: far ends, summed length, joined route.
/// Returns the removed bundle's id.
pub(super) fn join_through(
    b: &mut super::super::Batch<'_>,
    at: usize,
    id: &str,
    keep: usize,
    gone: usize,
    pose: Option<FreePose>,
) -> String {
    let other = |bundle: &Bundle| {
        if bundle.a == id {
            bundle.b.clone()
        } else {
            bundle.a.clone()
        }
    };
    let bundles = &mut b.doc.harnesses[at].bundles;
    let far = other(&bundles[gone]);
    let near = other(&bundles[keep]);
    let length = bundles[keep]
        .length_mm
        .zip(bundles[gone].length_mm)
        .map(|(x, y)| x + y);
    let joined = route::joined(&bundles[keep], &bundles[gone], id, pose);
    bundles[keep].a = near;
    bundles[keep].b = far;
    bundles[keep].length_mm = length;
    bundles[keep].route = joined;
    bundles.remove(gone).id
}
