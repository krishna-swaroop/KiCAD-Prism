//! Dangling branches of a route.

use super::graph::{EdgeKind, Graph, NodeKind};
use crate::board::Board;
use crate::geom::round_mm;
use crate::query::xy;
use serde_json::{Value, json};
use std::collections::BTreeSet;

/// Touching nodes merged into one, with the track and barrel edges at each.
struct Contracted {
    of: Vec<usize>,
    edges: Vec<Vec<usize>>,
    pads: Vec<Vec<usize>>,
    pour: Vec<bool>,
    via: Vec<bool>,
}

fn root(parent: &mut [usize], mut node: usize) -> usize {
    while parent[node] != node {
        parent[node] = parent[parent[node]];
        node = parent[node];
    }
    node
}

impl Contracted {
    fn new(graph: &Graph) -> Self {
        let count = graph.nodes.len();
        let mut parent: Vec<usize> = (0..count).collect();
        for edge in graph.edges.iter().filter(|e| e.kind == EdgeKind::Link) {
            let (a, b) = (root(&mut parent, edge.a), root(&mut parent, edge.b));
            parent[a.max(b)] = a.min(b);
        }
        let of: Vec<usize> = (0..count).map(|n| root(&mut parent, n)).collect();
        let mut out = Self {
            edges: vec![Vec::new(); count],
            pads: vec![Vec::new(); count],
            pour: vec![false; count],
            via: vec![false; count],
            of,
        };
        for (index, edge) in graph.edges.iter().enumerate() {
            let (a, b) = (out.of[edge.a], out.of[edge.b]);
            if edge.kind != EdgeKind::Link && a != b {
                out.edges[a].push(index);
                out.edges[b].push(index);
            }
        }
        for (index, node) in graph.nodes.iter().enumerate() {
            let group = out.of[index];
            match node.kind {
                NodeKind::Pad(pad) => out.pads[group].push(pad),
                NodeKind::Pour => out.pour[group] = true,
                NodeKind::Via => out.via[group] = true,
                NodeKind::Point => {}
            }
        }
        out
    }

    /// Where a walk along the route has to stop.
    fn ends_walk(&self, group: usize) -> bool {
        self.edges[group].len() != 2 || !self.pads[group].is_empty() || self.pour[group]
    }
}

struct Walk {
    end: usize,
    length: f64,
    /// The node of the last edge that lies in `end`.
    at: usize,
    start: usize,
    layers: Vec<usize>,
}

fn walk(graph: &Graph, contracted: &Contracted, leaf: usize) -> Walk {
    let mut edge = contracted.edges[leaf][0];
    let near = |index: usize, group: usize| {
        let e = &graph.edges[index];
        if contracted.of[e.a] == group {
            e.a
        } else {
            e.b
        }
    };
    let mut out = Walk {
        end: leaf,
        length: 0.0,
        at: leaf,
        start: near(edge, leaf),
        layers: Vec::new(),
    };
    loop {
        let from = near(edge, out.end);
        out.at = graph.across(edge, from);
        out.end = contracted.of[out.at];
        out.length += graph.edges[edge].length;
        let slice = graph.nodes[out.at].slice;
        if !out.layers.contains(&slice) {
            out.layers.push(slice);
        }
        if contracted.ends_walk(out.end) {
            return out;
        }
        let next = contracted.edges[out.end].iter().find(|e| **e != edge);
        match next {
            Some(following) => edge = *following,
            None => return out,
        }
    }
}

/// Every branch off `trunk` that ends, and every open end. The trunk is the
/// nodes of the route the net is read along: its own two ends are no stubs.
#[must_use]
pub fn stubs(board: &Board, graph: &Graph, trunk: &[usize]) -> Vec<Value> {
    let contracted = Contracted::new(graph);
    let trunk: BTreeSet<usize> = trunk.iter().map(|n| contracted.of[*n]).collect();
    let mut rows = Vec::new();
    for leaf in 0..graph.nodes.len() {
        if contracted.edges[leaf].len() != 1 || contracted.pour[leaf] || trunk.contains(&leaf) {
            continue;
        }
        let found = walk(graph, &contracted, leaf);
        let pads: Vec<&str> = contracted.pads[leaf]
            .iter()
            .map(|p| graph.pads[*p].name.as_str())
            .collect();
        let termination = if !pads.is_empty() {
            "pad"
        } else if contracted.via[leaf] {
            "via"
        } else {
            "open"
        };
        let branches = contracted.edges[found.end].len() >= 3;
        let twin = contracted.edges[found.end].len() == 1
            && contracted.pads[found.end].is_empty()
            && !contracted.pour[found.end]
            && found.end < leaf;
        if twin || (termination == "pad" && !branches) {
            continue;
        }
        let mut row = json!({
            "from": xy(graph.nodes[found.at].at),
            "to": xy(graph.nodes[found.start].at),
            "length_mm": round_mm(found.length),
            "layers": found.layers.iter().map(|s| board.layer(*s)).collect::<Vec<_>>(),
            "termination": termination,
        });
        if !pads.is_empty() {
            row["pads"] = json!(pads);
        }
        rows.push(row);
    }
    rows
}
