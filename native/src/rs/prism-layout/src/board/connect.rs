//! Connectivity: pieces that share positive area on a slice, and pieces a
//! plated hole joins across slices.

use super::{Board, Piece};
use crate::geom::BBox;
use std::collections::HashMap;

/// Union-find over piece indexes.
struct Sets(Vec<u32>);

impl Sets {
    fn find(&mut self, mut item: usize) -> usize {
        while self.0[item] as usize != item {
            let parent = self.0[item] as usize;
            self.0[item] = self.0[parent];
            item = self.0[item] as usize;
        }
        item
    }

    fn join(&mut self, a: usize, b: usize) {
        let (a, b) = (self.find(a), self.find(b));
        if a != b {
            self.0[a.max(b)] = a.min(b) as u32;
        }
    }
}

/// The copper of one net, grouped into connected clusters.
#[derive(Debug)]
pub struct Connectivity {
    /// Piece indexes of the net.
    pub pieces: Vec<u32>,
    /// Cluster id of each entry of `pieces`, numbered from 0.
    pub cluster: Vec<usize>,
    pub clusters: usize,
}

impl Connectivity {
    /// The cluster of piece `index`.
    #[must_use]
    pub fn of(&self, index: u32) -> Option<usize> {
        self.pieces
            .binary_search(&index)
            .ok()
            .map(|position| self.cluster[position])
    }
}

fn join_overlaps(board: &Board, pieces: &[u32], local: &HashMap<u32, usize>, sets: &mut Sets) {
    for (position, &index) in pieces.iter().enumerate() {
        let piece = &board.pieces[index as usize];
        for other in board.near(piece.slice, &piece.bbox) {
            let Some(&other_position) = local.get(&other) else {
                continue;
            };
            if other_position <= position || sets.find(position) == sets.find(other_position) {
                continue;
            }
            if piece.shape.overlaps(&board.pieces[other as usize].shape) {
                sets.join(position, other_position);
            }
        }
    }
}

/// True when `piece` is a land of the hole with UID `uid`.
fn is_land(piece: &Piece, uid: &str) -> bool {
    !uid.is_empty() && piece.uid == uid
}

fn join_barrels(
    board: &Board,
    net: usize,
    pieces: &[u32],
    local: &HashMap<u32, usize>,
    sets: &mut Sets,
) {
    let mut lands: HashMap<&str, Vec<usize>> = HashMap::new();
    for (position, &index) in pieces.iter().enumerate() {
        lands
            .entry(board.pieces[index as usize].uid.as_str())
            .or_default()
            .push(position);
    }
    for barrel in board.barrels.iter().filter(|b| b.plated && b.net == net) {
        let mut joined: Vec<usize> = lands
            .get(barrel.uid.as_str())
            .map(|v| {
                v.iter()
                    .copied()
                    .filter(|&p| is_land(&board.pieces[pieces[p] as usize], &barrel.uid))
                    .collect()
            })
            .unwrap_or_default();
        let window: BBox = barrel.drill.bbox();
        for slice in barrel.first..=barrel.last {
            for other in board.near(slice, &window) {
                if let Some(&position) = local.get(&other)
                    && barrel.drill.overlaps(&board.pieces[other as usize].shape)
                {
                    joined.push(position);
                }
            }
        }
        for pair in joined.windows(2) {
            sets.join(pair[0], pair[1]);
        }
    }
}

/// The connectivity of `net` (net 0, "no net", connects nothing).
#[must_use]
pub fn connectivity(board: &Board, net: usize) -> Connectivity {
    let pieces = if net == 0 {
        Vec::new()
    } else {
        board.net_pieces[net].clone()
    };
    let local: HashMap<u32, usize> = pieces.iter().enumerate().map(|(p, &i)| (i, p)).collect();
    let mut sets = Sets((0..pieces.len() as u32).collect());
    join_overlaps(board, &pieces, &local, &mut sets);
    join_barrels(board, net, &pieces, &local, &mut sets);
    let mut ids: HashMap<usize, usize> = HashMap::new();
    let cluster = (0..pieces.len())
        .map(|position| {
            let root = sets.find(position);
            let next = ids.len();
            *ids.entry(root).or_insert(next)
        })
        .collect();
    Connectivity {
        pieces,
        cluster,
        clusters: ids.len(),
    }
}
