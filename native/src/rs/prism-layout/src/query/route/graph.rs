//! The route graph of one net.
//!
//! Tracks are centrelines split where other copper meets them. Pads, via
//! lands and pours are contracted nodes: crossing one adds no length.
//! Copper decides what connects, so a track that passes through a pad, or
//! ends anywhere on a pour, is joined to it.

use crate::board::{Board, Kind, Piece};
use crate::geom::curve::Seg;
use crate::geom::shape::Core;
use crate::geom::{EPS, Pt};
use std::collections::HashMap;

/// A centreline end this close to another centreline meets it, millimetres.
const HIT: f64 = 1.0e-3;

/// What a node stands for.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum NodeKind {
    /// A point of a track centreline.
    Point,
    /// A pad, on every layer it has (index into [`Graph::pads`]).
    Pad(usize),
    /// A via's copper on one layer.
    Via,
    /// A zone fill or a copper graphic.
    Pour,
}

#[derive(Clone, Copy, Debug)]
pub struct Node {
    pub kind: NodeKind,
    pub at: Pt,
    pub slice: usize,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum EdgeKind {
    /// Part of the track with this piece index.
    Track(u32),
    /// Part of the barrel with this index.
    Barrel(usize),
    /// Touching copper.
    Link,
}

#[derive(Clone, Copy, Debug)]
pub struct Edge {
    pub a: usize,
    pub b: usize,
    pub length: f64,
    pub kind: EdgeKind,
}

/// A pad of the net.
#[derive(Debug)]
pub struct PadNode {
    pub node: usize,
    pub comp: Option<usize>,
    /// `REF.pin`.
    pub name: String,
    pub piece: u32,
}

/// The graph.
#[derive(Debug)]
pub struct Graph {
    pub nodes: Vec<Node>,
    pub edges: Vec<Edge>,
    /// Edge indexes at each node.
    pub at_node: Vec<Vec<usize>>,
    pub pads: Vec<PadNode>,
}

/// Union-find that tells whether two pieces are joined already.
struct Joined(Vec<usize>);

impl Joined {
    fn root(&mut self, mut i: usize) -> usize {
        while self.0[i] != i {
            self.0[i] = self.0[self.0[i]];
            i = self.0[i];
        }
        i
    }

    /// Join the two; false when they were joined before.
    fn join(&mut self, a: usize, b: usize) -> bool {
        let (a, b) = (self.root(a), self.root(b));
        self.0[a.max(b)] = a.min(b);
        a != b
    }
}

struct Builder<'a> {
    board: &'a Board,
    pieces: &'a [u32],
    local: HashMap<u32, usize>,
    nodes: Vec<Node>,
    links: Vec<(usize, usize)>,
    points: HashMap<(i64, i64, usize), usize>,
    /// The node of each piece that is not a track.
    contact: Vec<Option<usize>>,
    /// Distances along each track and the node there.
    splits: Vec<Vec<(f64, usize)>>,
    pads: Vec<PadNode>,
    joined: Joined,
}

/// The centreline of a track.
fn chain(piece: &Piece) -> &[Seg] {
    match &piece.shape.core {
        Core::Chain(segments) => segments,
        _ => &[],
    }
}

/// The nearest centreline point and its distance along the chain.
fn along(segments: &[Seg], point: Pt) -> (Pt, f64) {
    let mut before = 0.0;
    let mut best = (Pt::default(), 0.0, f64::INFINITY);
    for segment in segments {
        let (near, fraction) = segment.closest(point);
        let distance = near.dist(point);
        if distance < best.2 {
            best = (near, before + fraction * segment.length(), distance);
        }
        before += segment.length();
    }
    (best.0, best.1)
}

fn ends(segments: &[Seg]) -> Option<[Pt; 2]> {
    Some([segments.first()?.start(), segments.last()?.end()])
}

impl<'a> Builder<'a> {
    fn new(board: &'a Board, net: usize) -> Self {
        let pieces = &board.net_pieces[net];
        let count = pieces.len();
        Self {
            board,
            pieces,
            local: pieces.iter().enumerate().map(|(p, i)| (*i, p)).collect(),
            nodes: Vec::new(),
            links: Vec::new(),
            points: HashMap::new(),
            contact: vec![None; count],
            splits: vec![Vec::new(); count],
            pads: Vec::new(),
            joined: Joined((0..count).collect()),
        }
    }

    fn piece(&self, position: usize) -> &'a Piece {
        &self.board.pieces[self.pieces[position] as usize]
    }

    fn node(&mut self, kind: NodeKind, at: Pt, slice: usize) -> usize {
        self.nodes.push(Node { kind, at, slice });
        self.nodes.len() - 1
    }

    fn point(&mut self, at: Pt, slice: usize) -> usize {
        let key = (
            (at.x * 1.0e6).round() as i64,
            (at.y * 1.0e6).round() as i64,
            slice,
        );
        if let Some(node) = self.points.get(&key) {
            return *node;
        }
        let node = self.node(NodeKind::Point, at, slice);
        self.points.insert(key, node);
        node
    }

    /// Give every pad, via land and pour its node.
    fn contacts(&mut self) {
        let mut by_uid: HashMap<&str, usize> = HashMap::new();
        for position in 0..self.pieces.len() {
            let piece = self.piece(position);
            let at = piece.shape.anchor();
            let kind = match piece.kind {
                Kind::Track | Kind::Arc => continue,
                Kind::Via => NodeKind::Via,
                Kind::Zone | Kind::Graphic => NodeKind::Pour,
                Kind::Pad => {
                    if !piece.uid.is_empty()
                        && let Some(node) = by_uid.get(piece.uid.as_str())
                    {
                        self.contact[position] = Some(*node);
                        continue;
                    }
                    NodeKind::Pad(self.pads.len())
                }
            };
            let node = self.node(kind, at, piece.slice);
            if piece.kind == Kind::Pad {
                by_uid.insert(&piece.uid, node);
                self.pads.push(PadNode {
                    node,
                    comp: piece.comp,
                    name: self.board.pad_name(piece).unwrap_or_default(),
                    piece: self.pieces[position],
                });
            }
            self.contact[position] = Some(node);
        }
    }

    fn track_ends(&mut self) {
        for position in 0..self.pieces.len() {
            let piece = self.piece(position);
            if !piece.kind.is_track() {
                continue;
            }
            let segments = chain(piece);
            let length = segments.iter().map(Seg::length).sum();
            if let Some([start, end]) = ends(segments) {
                let start = self.point(start, piece.slice);
                let end = self.point(end, piece.slice);
                self.splits[position].extend([(0.0, start), (length, end)]);
            }
        }
    }

    /// Same-net pieces that share copper on a slice, once per pair.
    fn overlapping(&self) -> Vec<(usize, usize)> {
        let mut pairs = Vec::new();
        for (position, index) in self.pieces.iter().enumerate() {
            let piece = &self.board.pieces[*index as usize];
            for other in self.board.near(piece.slice, &piece.bbox) {
                if let Some(&other_position) = self.local.get(&other)
                    && other_position > position
                    && piece
                        .shape
                        .overlaps(&self.board.pieces[other as usize].shape)
                {
                    pairs.push((position, other_position));
                }
            }
        }
        pairs
    }

    fn meet_tracks(&mut self, a: usize, b: usize) {
        for (track, other) in [(a, b), (b, a)] {
            let segments = chain(self.piece(track));
            let slice = self.piece(track).slice;
            for end in ends(chain(self.piece(other))).into_iter().flatten() {
                let (near, at) = along(segments, end);
                if near.dist(end) <= HIT {
                    let node = self.point(end, slice);
                    self.splits[track].push((at, node));
                    self.joined.join(a, b);
                }
            }
        }
        self.cross_tracks(a, b);
    }

    fn cross_tracks(&mut self, a: usize, b: usize) {
        let slice = self.piece(a).slice;
        let mut found = Vec::new();
        for first in chain(self.piece(a)) {
            for second in chain(self.piece(b)) {
                first.crossings(second, &mut found);
                for at in found
                    .drain(..)
                    .map(|f| first.point_at(f))
                    .collect::<Vec<_>>()
                {
                    self.split_both(a, b, at, at, slice);
                    self.joined.join(a, b);
                }
            }
        }
    }

    /// Split `a` at `on_a` and `b` at `on_b`, and join the two points.
    fn split_both(&mut self, a: usize, b: usize, on_a: Pt, on_b: Pt, slice: usize) {
        let (near_a, at_a) = along(chain(self.piece(a)), on_a);
        let (near_b, at_b) = along(chain(self.piece(b)), on_b);
        let node_a = self.point(near_a, slice);
        let node_b = self.point(near_b, slice);
        self.splits[a].push((at_a, node_a));
        self.splits[b].push((at_b, node_b));
        if node_a != node_b {
            self.links.push((node_a, node_b));
        }
    }

    /// Join a track to a pad, via land or pour it runs into.
    fn meet_contact(&mut self, track: usize, contact: usize, node: usize) {
        let piece = self.piece(track);
        let copper = self.piece(contact);
        let segments = chain(piece);
        let mut met = false;
        for end in ends(segments).into_iter().flatten() {
            if copper.shape.covers(end) {
                let point = self.point(end, piece.slice);
                self.links.push((point, node));
                met = true;
            }
        }
        if !met {
            let (near, at) = along(segments, copper.shape.anchor());
            if copper.shape.covers(near) {
                let point = self.point(near, piece.slice);
                self.splits[track].push((at, point));
                self.links.push((point, node));
                met = true;
            }
        }
        if met {
            self.joined.join(track, contact);
        }
    }

    fn meet(&mut self, pairs: &[(usize, usize)]) {
        for &(a, b) in pairs {
            match (self.contact[a], self.contact[b]) {
                (None, None) => self.meet_tracks(a, b),
                (None, Some(node)) => self.meet_contact(a, b, node),
                (Some(node), None) => self.meet_contact(b, a, node),
                (Some(first), Some(second)) => {
                    self.joined.join(a, b);
                    if first != second {
                        self.links.push((first, second));
                    }
                }
            }
        }
        // What only touches off-centre joins where nothing better did.
        for &(a, b) in pairs {
            if self.joined.join(a, b) {
                self.join_off_centre(a, b);
            }
        }
    }

    fn join_off_centre(&mut self, a: usize, b: usize) {
        let (first, second) = (self.piece(a), self.piece(b));
        let slice = first.slice;
        let Some(gap) = first.shape.gap(&second.shape, 0.0) else {
            return;
        };
        match (self.contact[a], self.contact[b]) {
            (None, None) => self.split_both(a, b, gap.a, gap.b, slice),
            (None, Some(node)) | (Some(node), None) => {
                let track = if self.contact[a].is_none() { a } else { b };
                let (near, at) = along(chain(self.piece(track)), gap.a);
                let point = self.point(near, slice);
                self.splits[track].push((at, point));
                self.links.push((point, node));
            }
            _ => {}
        }
    }

    /// Join what each plated hole meets; returns the via barrels' nodes.
    fn barrels(&mut self, net: usize) -> Vec<(usize, Vec<usize>)> {
        let mut lands: HashMap<(&str, usize), Vec<(&Piece, usize)>> = HashMap::new();
        for position in 0..self.pieces.len() {
            if let Some(node) = self.contact[position] {
                let piece = self.piece(position);
                let same = lands.entry((&piece.uid, piece.slice)).or_default();
                same.push((piece, node));
            }
        }
        let mut stacks = Vec::new();
        let board = self.board;
        for (number, barrel) in board.barrels.iter().enumerate() {
            if barrel.net != net || !barrel.plated {
                continue;
            }
            let mut stack = Vec::new();
            for slice in barrel.first..=barrel.last {
                let land = lands
                    .get(&(barrel.uid.as_str(), slice))
                    .and_then(|same| same.iter().find(|(piece, _)| barrel.has_land(piece)))
                    .map(|(_, node)| *node);
                let node = land.unwrap_or_else(|| self.node(NodeKind::Via, barrel.center, slice));
                for other in board.near(slice, &barrel.drill.bbox()) {
                    let Some(&position) = self.local.get(&other) else {
                        continue;
                    };
                    if land.is_none()
                        && let Some(contact) = self.contact[position]
                        && barrel.drill.overlaps(&board.pieces[other as usize].shape)
                    {
                        self.links.push((node, contact));
                    }
                }
                stack.push(node);
            }
            stacks.push((number, stack));
        }
        stacks
    }

    fn track_edges(&mut self) -> Vec<Edge> {
        let mut edges = Vec::new();
        for (position, splits) in self.splits.iter_mut().enumerate() {
            splits.sort_by(|a, b| a.0.total_cmp(&b.0));
            for pair in splits.windows(2) {
                let (from, to) = (pair[0], pair[1]);
                if from.1 == to.1 {
                    continue;
                }
                edges.push(Edge {
                    a: from.1,
                    b: to.1,
                    length: to.0 - from.0,
                    kind: if to.0 - from.0 > EPS {
                        EdgeKind::Track(self.pieces[position])
                    } else {
                        EdgeKind::Link
                    },
                });
            }
        }
        edges
    }
}

/// Barrel edges between the layers on which something meets the via; a layer
/// with only the via's own land is not part of any route.
fn barrel_edges(
    board: &Board,
    nodes: &[Node],
    stacks: &[(usize, Vec<usize>)],
    edges: &mut Vec<Edge>,
) {
    let mut used = vec![false; nodes.len()];
    for edge in edges.iter() {
        used[edge.a] = true;
        used[edge.b] = true;
    }
    for (barrel, stack) in stacks {
        let is_via = board.barrels[*barrel].via;
        let active: Vec<usize> = stack.iter().copied().filter(|n| used[*n]).collect();
        for pair in active.windows(2) {
            if pair[0] == pair[1] {
                continue;
            }
            let depth = |n: usize| board.conductors[nodes[n].slice].z_mm;
            edges.push(Edge {
                a: pair[0],
                b: pair[1],
                length: (depth(pair[1]) - depth(pair[0])).abs(),
                kind: if is_via {
                    EdgeKind::Barrel(*barrel)
                } else {
                    EdgeKind::Link
                },
            });
        }
    }
}

impl Graph {
    /// The route graph of `net`.
    #[must_use]
    pub fn build(board: &Board, net: usize) -> Self {
        let mut builder = Builder::new(board, net);
        builder.contacts();
        builder.track_ends();
        let pairs = builder.overlapping();
        builder.meet(&pairs);
        let stacks = builder.barrels(net);
        let mut edges = builder.track_edges();
        edges.extend(builder.links.iter().map(|(a, b)| Edge {
            a: *a,
            b: *b,
            length: 0.0,
            kind: EdgeKind::Link,
        }));
        barrel_edges(board, &builder.nodes, &stacks, &mut edges);
        let mut at_node = vec![Vec::new(); builder.nodes.len()];
        for (index, edge) in edges.iter().enumerate() {
            at_node[edge.a].push(index);
            at_node[edge.b].push(index);
        }
        Self {
            nodes: builder.nodes,
            edges,
            at_node,
            pads: builder.pads,
        }
    }

    /// The other end of `edge`.
    #[must_use]
    pub fn across(&self, edge: usize, node: usize) -> usize {
        let e = &self.edges[edge];
        if e.a == node { e.b } else { e.a }
    }
}
