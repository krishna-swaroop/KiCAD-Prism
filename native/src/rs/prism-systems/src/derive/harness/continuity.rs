//! What a tester should find on a harness by itself, with nothing plugged into it: the points
//! its wires join, and the parts between them. Two wires of one system net that only a board
//! joins are apart here, and so are the two halves of a patch connector.

use super::out::{Continuity, EndOut, NetCheck, PartCheck, TestPoint};
use super::{Union, point};
use crate::harness::{EndKind, Harness, Land, WireEnd};
use std::collections::HashMap;

/// Its nets in the order of the ends and their pins, those no probe reaches last.
pub(super) fn continuity(h: &Harness, ends: &[EndOut]) -> Continuity {
    let mut union = Union::default();
    let at = |wire: &str, side: &str, end: &WireEnd| {
        let kind = h.end(&end.at).map(|e| (e.kind, None));
        point(&h.id, kind, wire, side, end)
    };
    let mut found: Vec<([usize; 3], String, TestPoint)> = Vec::new();
    for (order, wire) in h.wires.iter().enumerate() {
        let points = [("a", &wire.a), ("b", &wire.b)].map(|(side, end)| {
            let name = at(&wire.id, side, end);
            if let Some((place, probe)) = probe(ends, &wire.id, order, end) {
                found.push((place, name.clone(), probe));
            }
            name
        });
        union.union(&points[0], &points[1]);
    }
    found.sort_by_key(|(place, ..)| *place);

    let mut nets: Vec<NetCheck> = Vec::new();
    let mut index: HashMap<usize, usize> = HashMap::new();
    let mut net = |root: usize, nets: &mut Vec<NetCheck>| {
        *index.entry(root).or_insert_with(|| {
            nets.push(NetCheck::default());
            nets.len() - 1
        })
    };
    for (_, name, probe) in found {
        let own = net(union.find_id(&name), &mut nets);
        // Wires that share a contact share its point.
        if !nets[own].points.contains(&probe) {
            nets[own].points.push(probe);
        }
    }
    for wire in &h.wires {
        let own = net(union.find_id(&at(&wire.id, "a", &wire.a)), &mut nets);
        nets[own].wires.push(wire.id.clone());
    }
    let parts = h
        .nodes
        .iter()
        .filter(|n| !n.kind.sides().is_empty())
        .map(|node| PartCheck {
            id: node.id.clone(),
            nets: node
                .kind
                .sides()
                .iter()
                .map(|side| {
                    let root = union.find_id(&format!("{}/{}/{side}", h.id, node.id));
                    index.get(&root).copied()
                })
                .collect(),
        })
        .collect();
    Continuity { nets, parts }
}

/// Where a probe meets a wire's end, and its place in the list; none inside the harness or
/// where the wire is cut back.
fn probe(
    ends: &[EndOut],
    wire: &str,
    order: usize,
    end: &WireEnd,
) -> Option<([usize; 3], TestPoint)> {
    let first = ends.iter().position(|e| e.item.id == end.at)?;
    if end.land == Some(Land::Open) {
        return None;
    }
    let found = &ends[first];
    let lead = found.item.kind == EndKind::Lead;
    let pin = found
        .pins
        .iter()
        .position(|p| Some(&p.number) == end.cavity.as_ref());
    let shell = usize::from(end.land == Some(Land::Backshell));
    let last = pin.unwrap_or(if lead { order } else { usize::MAX });
    let point = TestPoint {
        at: end.at.clone(),
        cavity: end.cavity.clone(),
        land: end.land,
        wire: lead.then(|| wire.to_owned()),
    };
    Some(([first, shell, last], point))
}
