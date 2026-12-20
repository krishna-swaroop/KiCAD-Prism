//! Layer-by-layer geometric diff and spatial-grid region clustering.
//!
//! Normalizes geometry so representation-only changes never cause spurious diffs:
//! - Linear traces (`Draw`) and region edges (`RegionEdge`) are direction-invariant
//!   (`A -> B` equals `B -> A`), making pours invariant to winding & start vertex.
//! - Arcs (`Arc`) are direction-invariant (`A -> B CW` equals `B -> A CCW` around
//!   the same center; full circles are sweep-invariant).
//! - Polarity epochs preserve RS-274X painter's-algorithm clear-over-dark vs
//!   dark-over-clear ordering while remaining order-invariant within each run.

use std::collections::{HashMap, HashSet};
use std::sync::Arc;

use serde::Serialize;

use crate::types::{
    Bounds, GerberLayer, GerberOp, MAX_REGION_MM, OpKind, QPoint, REGION_MERGE_MM, Sweep, round_dp,
};

/// One numbered fabrication difference, in Gerber plot space.
#[derive(Debug, Clone, PartialEq)]
pub struct DifferenceRegion {
    pub index: usize,
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
    pub added: usize,
    pub removed: usize,
}

impl DifferenceRegion {
    #[must_use]
    pub fn kind(&self) -> &'static str {
        if self.added > 0 && self.removed > 0 {
            "changed"
        } else if self.added > 0 {
            "added"
        } else {
            "removed"
        }
    }

    /// Convert from Gerber plot space (Y up) to KiCad board coordinates (Y down).
    #[must_use]
    pub fn to_board_dict(&self) -> BoardDifferenceRegion {
        BoardDifferenceRegion {
            index: self.index,
            kind: self.kind(),
            x: round_dp(self.x, 4),
            y: round_dp(-(self.y + self.height), 4),
            width: round_dp(self.width, 4),
            height: round_dp(self.height, 4),
            added_ops: self.added,
            removed_ops: self.removed,
        }
    }
}

/// JSON payload for one region in KiCad board millimetres.
#[derive(Debug, Clone, Serialize)]
pub struct BoardDifferenceRegion {
    pub index: usize,
    pub kind: &'static str,
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
    #[serde(rename = "addedOps")]
    pub added_ops: usize,
    #[serde(rename = "removedOps")]
    pub removed_ops: usize,
}

#[derive(Debug, Clone, PartialEq, Eq, Hash)]
enum SigPoints {
    One(QPoint),
    Two(QPoint, QPoint),
    Many(Vec<QPoint>),
}

#[derive(Debug, Clone, PartialEq, Eq, Hash)]
struct OpSignature {
    kind: OpKind,
    aperture: Arc<str>,
    dark: bool,
    polarity_epoch: u32,
    points: SigPoints,
    offset: Option<QPoint>,
    sweep: Option<Sweep>,
}

struct DiffItem {
    signature: OpSignature,
    bounds: Bounds,
}

fn point_order(a: QPoint, b: QPoint) -> std::cmp::Ordering {
    a.x.cmp(&b.x).then_with(|| a.y.cmp(&b.y))
}

fn canonical_segment(a: QPoint, b: QPoint) -> SigPoints {
    if point_order(a, b) == std::cmp::Ordering::Greater {
        SigPoints::Two(b, a)
    } else {
        SigPoints::Two(a, b)
    }
}

fn canonical_arc(
    a: QPoint,
    b: QPoint,
    offset: Option<QPoint>,
    sweep: Option<Sweep>,
) -> (SigPoints, Option<QPoint>, Option<Sweep>) {
    if a == b {
        // Full 360-degree circle around (a + offset): sweep direction produces identical geometry.
        return (SigPoints::Two(a, b), offset, sweep.map(|_| Sweep::Ccw));
    }
    if point_order(a, b) == std::cmp::Ordering::Greater {
        let flipped_offset = offset.map(|off| QPoint {
            x: a.x.saturating_add(off.x).saturating_sub(b.x),
            y: a.y.saturating_add(off.y).saturating_sub(b.y),
        });
        let flipped_sweep = sweep.map(|s| match s {
            Sweep::Cw => Sweep::Ccw,
            Sweep::Ccw => Sweep::Cw,
        });
        (SigPoints::Two(b, a), flipped_offset, flipped_sweep)
    } else {
        (SigPoints::Two(a, b), offset, sweep)
    }
}

/// Convert a parsed layer into normalized diff items with painter's-algorithm polarity epochs.
fn diffable_items(layer: &GerberLayer) -> Vec<DiffItem> {
    let mut items = Vec::with_capacity(layer.ops.len());
    let mut epoch: u32 = 0;
    let mut last_dark: Option<bool> = None;

    for op in &layer.ops {
        if op.points.is_empty() {
            continue;
        }
        if let Some(prev) = last_dark
            && prev != op.dark
        {
            epoch = epoch.saturating_add(1);
        }
        last_dark = Some(op.dark);

        let half = layer.half_extent(&op.aperture);
        if op.kind == OpKind::Region && op.points.len() >= 2 {
            push_region_edges(op, epoch, half, &mut items);
            continue;
        }
        let (points, offset, sweep) = match op.kind {
            OpKind::Flash if op.points.len() == 1 => (SigPoints::One(op.points[0]), None, None),
            OpKind::Draw | OpKind::RegionEdge if op.points.len() == 2 => {
                (canonical_segment(op.points[0], op.points[1]), None, None)
            }
            OpKind::Arc if op.points.len() == 2 => {
                canonical_arc(op.points[0], op.points[1], op.offset, op.sweep)
            }
            _ => (SigPoints::Many(op.points.clone()), op.offset, op.sweep),
        };
        items.push(DiffItem {
            signature: OpSignature {
                kind: op.kind,
                aperture: Arc::clone(&op.aperture),
                dark: op.dark,
                polarity_epoch: epoch,
                points,
                offset,
                sweep,
            },
            bounds: op.bounds(half),
        });
    }
    items
}

fn push_region_edges(op: &GerberOp, epoch: u32, half: (f64, f64), out: &mut Vec<DiffItem>) {
    let first = op.points[0];
    let last = *op.points.last().unwrap_or(&first);
    for window in op.points.windows(2) {
        if window[0] != window[1] {
            out.push(region_edge_item(op, epoch, half, window[0], window[1]));
        }
    }
    if first != last {
        out.push(region_edge_item(op, epoch, half, last, first));
    }
}

fn region_edge_item(
    op: &GerberOp,
    epoch: u32,
    half: (f64, f64),
    start: QPoint,
    end: QPoint,
) -> DiffItem {
    let x0 = start.x_mm().min(end.x_mm()) - half.0;
    let y0 = start.y_mm().min(end.y_mm()) - half.1;
    let x1 = start.x_mm().max(end.x_mm()) + half.0;
    let y1 = start.y_mm().max(end.y_mm()) + half.1;
    DiffItem {
        signature: OpSignature {
            kind: OpKind::RegionEdge,
            aperture: Arc::clone(&op.aperture),
            dark: op.dark,
            polarity_epoch: epoch,
            points: canonical_segment(start, end),
            offset: None,
            sweep: None,
        },
        bounds: (x0, y0, x1, y1),
    }
}

/// Compute numbered difference regions between two revisions of one layer.
#[must_use]
pub fn diff_layer(base: &GerberLayer, head: &GerberLayer) -> Vec<DifferenceRegion> {
    let base_items = diffable_items(base);
    let head_items = diffable_items(head);

    let mut base_counts: HashMap<&OpSignature, usize> = HashMap::with_capacity(base_items.len());
    for item in &base_items {
        *base_counts.entry(&item.signature).or_insert(0) += 1;
    }
    let mut head_counts: HashMap<&OpSignature, usize> = HashMap::with_capacity(head_items.len());
    for item in &head_items {
        *head_counts.entry(&item.signature).or_insert(0) += 1;
    }
    if base_counts == head_counts {
        return Vec::new();
    }

    let mut removed: HashMap<&OpSignature, usize> = HashMap::new();
    for (&sig, &bc) in &base_counts {
        let hc = head_counts.get(sig).copied().unwrap_or(0);
        if bc > hc {
            removed.insert(sig, bc - hc);
        }
    }
    let mut added: HashMap<&OpSignature, usize> = HashMap::new();
    for (&sig, &hc) in &head_counts {
        let bc = base_counts.get(sig).copied().unwrap_or(0);
        if hc > bc {
            added.insert(sig, hc - bc);
        }
    }

    let mut boxes: Vec<(bool, Bounds)> = Vec::new();
    for item in &base_items {
        if let Some(count) = removed.get_mut(&item.signature)
            && *count > 0
        {
            *count -= 1;
            boxes.push((false, item.bounds));
        }
    }
    for item in &head_items {
        if let Some(count) = added.get_mut(&item.signature)
            && *count > 0
        {
            *count -= 1;
            boxes.push((true, item.bounds));
        }
    }
    if boxes.is_empty() {
        return Vec::new();
    }
    cluster(boxes)
}

fn cell_coord(value: f64, cell: f64) -> i64 {
    (value / cell).floor() as i64
}

fn cluster(mut boxes: Vec<(bool, Bounds)>) -> Vec<DifferenceRegion> {
    let merge = REGION_MERGE_MM;
    let max_ext = MAX_REGION_MM;
    let cell = max_ext.max(merge * 2.0);

    boxes.sort_by(|a, b| {
        a.1.0
            .total_cmp(&b.1.0)
            .then_with(|| a.1.1.total_cmp(&b.1.1))
    });

    let mut grid: HashMap<(i64, i64), Vec<usize>> = HashMap::new();
    let mut extents: Vec<[f64; 4]> = Vec::new();
    let mut counts: Vec<[usize; 2]> = Vec::new();
    let mut seen: HashSet<usize> = HashSet::new();

    for (is_added, bx) in boxes {
        if !bx.0.is_finite() || !bx.1.is_finite() || !bx.2.is_finite() || !bx.3.is_finite() {
            continue;
        }
        // Any box already larger than `max_ext` cannot merge with any other cluster;
        // emit it directly without scanning or inserting into the spatial grid.
        if bx.2 - bx.0 > max_ext || bx.3 - bx.1 > max_ext {
            extents.push([bx.0, bx.1, bx.2, bx.3]);
            let mut cnt = [0, 0];
            cnt[usize::from(!is_added)] = 1;
            counts.push(cnt);
            continue;
        }
        let target = find_merge_target(bx, cell, merge, max_ext, &grid, &mut extents, &mut seen);
        let idx = match target {
            Some((idx, grew)) => {
                if grew {
                    register_cluster(idx, extents[idx], cell, &mut grid);
                }
                idx
            }
            None => {
                let idx = extents.len();
                let ext = [bx.0, bx.1, bx.2, bx.3];
                extents.push(ext);
                counts.push([0, 0]);
                register_cluster(idx, ext, cell, &mut grid);
                idx
            }
        };
        counts[idx][usize::from(!is_added)] += 1;
    }

    let mut regions: Vec<DifferenceRegion> = extents
        .into_iter()
        .zip(counts)
        .map(|(ext, cnt)| DifferenceRegion {
            index: 0,
            x: ext[0],
            y: ext[1],
            width: ext[2] - ext[0],
            height: ext[3] - ext[1],
            added: cnt[0],
            removed: cnt[1],
        })
        .collect();

    regions.sort_by(|a, b| {
        (-(a.y + a.height))
            .total_cmp(&(-(b.y + b.height)))
            .then_with(|| a.x.total_cmp(&b.x))
    });
    for (idx, region) in regions.iter_mut().enumerate() {
        region.index = idx + 1;
    }
    regions
}

fn register_cluster(
    index: usize,
    ext: [f64; 4],
    cell: f64,
    grid: &mut HashMap<(i64, i64), Vec<usize>>,
) {
    let gx0 = cell_coord(ext[0], cell);
    let gx1 = cell_coord(ext[2], cell);
    let gy0 = cell_coord(ext[1], cell);
    let gy1 = cell_coord(ext[3], cell);
    for gx in gx0..=gx1 {
        for gy in gy0..=gy1 {
            let bucket = grid.entry((gx, gy)).or_default();
            if !bucket.contains(&index) {
                bucket.push(index);
            }
        }
    }
}

fn find_merge_target(
    bx: Bounds,
    cell: f64,
    merge: f64,
    max_ext: f64,
    grid: &HashMap<(i64, i64), Vec<usize>>,
    extents: &mut [[f64; 4]],
    seen: &mut HashSet<usize>,
) -> Option<(usize, bool)> {
    seen.clear();
    let gx0 = cell_coord(bx.0, cell) - 1;
    let gx1 = cell_coord(bx.2, cell) + 1;
    let gy0 = cell_coord(bx.1, cell) - 1;
    let gy1 = cell_coord(bx.3, cell) + 1;

    for gx in gx0..=gx1 {
        for gy in gy0..=gy1 {
            let Some(bucket) = grid.get(&(gx, gy)) else {
                continue;
            };
            for &index in bucket {
                if !seen.insert(index) {
                    continue;
                }
                let [x0, y0, x1, y1] = extents[index];
                if bx.0 - merge > x1 || bx.2 + merge < x0 || bx.1 - merge > y1 || bx.3 + merge < y0
                {
                    continue;
                }
                let merged = [x0.min(bx.0), y0.min(bx.1), x1.max(bx.2), y1.max(bx.3)];
                if merged[2] - merged[0] > max_ext || merged[3] - merged[1] > max_ext {
                    continue;
                }
                let grew = merged != extents[index];
                extents[index] = merged;
                return Some((index, grew));
            }
        }
    }
    None
}
