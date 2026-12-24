//! `geometry` op `coupling`: how long tracks run beside or over each other.

use super::{nets_matching, parse, xy};
use crate::board::{Board, Piece};
use crate::error::LayoutError;
use crate::geom::shape::Core;
use crate::geom::{Pt, round_mm};
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::BTreeMap;

/// Tracks within this angle run in parallel (sine of 10 degrees).
const PARALLEL_SINE: f64 = 0.173_648;
/// Chord tolerance of arcs, millimetres.
const TOLERANCE: f64 = 0.005;

#[derive(Debug, Deserialize)]
#[serde(untagged)]
enum GapLimit {
    Mm(f64),
    /// `"2w"`: multiples of the victim's track width.
    Widths(String),
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Request {
    nets: Vec<String>,
    /// Aggressors to consider; every other net by default.
    #[serde(default)]
    against: Vec<String>,
    #[serde(default = "default_gap")]
    gap_below: GapLimit,
    #[serde(default = "yes")]
    broadside: bool,
    #[serde(default)]
    min_overlap: f64,
    #[serde(default = "default_limit")]
    limit: usize,
}

fn default_gap() -> GapLimit {
    GapLimit::Widths("3w".to_owned())
}
fn yes() -> bool {
    true
}
fn default_limit() -> usize {
    50
}

impl GapLimit {
    fn millimetres(&self, width: f64) -> Result<f64, LayoutError> {
        let value = match self {
            Self::Mm(value) => Some(*value),
            Self::Widths(text) => text
                .strip_suffix('w')
                .and_then(|n| n.parse::<f64>().ok())
                .map(|n| n * width),
        };
        value.filter(|v| v.is_finite() && *v >= 0.0).ok_or_else(|| {
            LayoutError::request(
                "invalid-request",
                "gapBelow takes millimetres or track widths such as \"2w\"",
            )
        })
    }
}

/// A straight stretch of track.
#[derive(Clone, Copy)]
pub struct Straight {
    pub a: Pt,
    pub b: Pt,
    pub half: f64,
}

/// The straight stretches of a track; arcs become chords.
#[must_use]
pub fn straights(piece: &Piece) -> Vec<Straight> {
    let Core::Chain(segments) = &piece.shape.core else {
        return Vec::new();
    };
    let mut points = Vec::new();
    let mut out = Vec::new();
    for segment in segments {
        points.clear();
        points.push(segment.start());
        segment.flatten_into(&mut points, TOLERANCE);
        out.extend(points.windows(2).map(|w| Straight {
            a: w[0],
            b: w[1],
            half: piece.shape.radius,
        }));
    }
    out
}

/// A parallel run: its length, its least edge gap (negative where outlines
/// overlap in plan) and where that is.
struct Run {
    length: f64,
    gap: f64,
    ends: (Pt, Pt),
}

fn parallel_run(victim: &Straight, other: &Straight) -> Option<Run> {
    let length = victim.a.dist(victim.b);
    let along = (victim.b - victim.a).unit();
    let heading = (other.b - other.a).unit();
    if length < 1.0e-6 || heading.len() < 0.5 || along.cross(heading).abs() > PARALLEL_SINE {
        return None;
    }
    let project = |p: Pt| (p - victim.a).dot(along);
    let (t0, t1) = (project(other.a), project(other.b));
    let (low, high) = (t0.min(t1).max(0.0), t0.max(t1).min(length));
    if high - low <= 1.0e-6 {
        return None;
    }
    // The other centreline over the shared stretch.
    let on_other = |t: f64| other.a + (other.b - other.a) * ((t - t0) / (t1 - t0));
    let lateral = |t: f64| along.cross(on_other(t) - victim.a);
    let (side_low, side_high) = (lateral(low), lateral(high));
    let nearest = if side_low * side_high < 0.0 {
        0.0
    } else {
        side_low.abs().min(side_high.abs())
    };
    let at = if side_low.abs() <= side_high.abs() {
        low
    } else {
        high
    };
    Some(Run {
        length: high - low,
        gap: nearest - victim.half - other.half,
        ends: (victim.a + along * at, on_other(at)),
    })
}

#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
struct Key {
    victim: usize,
    aggressor: usize,
    slice: usize,
    other_slice: usize,
}

struct Total {
    overlap: f64,
    gap: f64,
    ends: (Pt, Pt),
}

fn collect(
    board: &Board,
    request: &Request,
    victims: &[usize],
    admitted: &dyn Fn(usize) -> bool,
) -> Result<BTreeMap<Key, Total>, LayoutError> {
    let mut totals: BTreeMap<Key, Total> = BTreeMap::new();
    for &net in victims {
        for index in &board.net_pieces[net] {
            let piece = &board.pieces[*index as usize];
            if !piece.kind.is_track() {
                continue;
            }
            let limit = request.gap_below.millimetres(piece.shape.radius * 2.0)?;
            let first = piece.slice.saturating_sub(usize::from(request.broadside));
            let last =
                (piece.slice + usize::from(request.broadside)).min(board.conductors.len() - 1);
            for slice in first..=last {
                // Broadside coupling needs the outlines to overlap in plan.
                let reach = if slice == piece.slice { limit } else { 0.0 };
                for other in board.near(slice, &piece.bbox.grown(reach)) {
                    let other = &board.pieces[other as usize];
                    if other.kind.is_track() && other.net != net && admitted(other.net) {
                        add_runs(&mut totals, piece, other, reach);
                    }
                }
            }
        }
    }
    Ok(totals)
}

fn add_runs(totals: &mut BTreeMap<Key, Total>, piece: &Piece, other: &Piece, reach: f64) {
    let key = Key {
        victim: piece.net,
        aggressor: other.net,
        slice: piece.slice,
        other_slice: other.slice,
    };
    let others = straights(other);
    for victim in straights(piece) {
        for candidate in &others {
            let Some(run) = parallel_run(&victim, candidate).filter(|r| r.gap < reach) else {
                continue;
            };
            let total = totals.entry(key).or_insert(Total {
                overlap: 0.0,
                gap: f64::INFINITY,
                ends: run.ends,
            });
            total.overlap += run.length;
            if run.gap < total.gap {
                total.gap = run.gap;
                total.ends = run.ends;
            }
        }
    }
}

fn is_pair(board: &Board, a: usize, b: usize) -> bool {
    let (a, b) = (board.net_name(a), board.net_name(b));
    board
        .diff_pairs
        .iter()
        .any(|(_, p, n)| (p == a && n == b) || (p == b && n == a))
}

/// Run the op.
pub fn run(board: &Board, request: &Value) -> Result<Value, LayoutError> {
    let request: Request = parse(request)?;
    let victims = nets_matching(board, &request.nets)?;
    let against = if request.against.is_empty() {
        None
    } else {
        Some(nets_matching(board, &request.against)?)
    };
    let admitted = |net: usize| against.as_ref().is_none_or(|list| list.contains(&net));
    let totals = collect(board, &request, &victims, &admitted)?;
    let mut rows: Vec<(f64, Value)> = totals
        .iter()
        .filter(|(_, t)| t.overlap >= request.min_overlap)
        .map(|(key, total)| {
            let broadside = key.slice != key.other_slice;
            let mut row = json!({
                "net": board.net_name(key.victim), "aggressor": board.net_name(key.aggressor),
                "relation": if broadside { "broadside" } else { "same-layer" },
                "layer": board.layer(key.slice), "aggressor_layer": board.layer(key.other_slice),
                "overlap_mm": round_mm(total.overlap),
                "diff_pair": is_pair(board, key.victim, key.aggressor),
                "witness": {"segment": [xy(total.ends.0), xy(total.ends.1)]},
            });
            if broadside {
                let upper = key.slice.min(key.other_slice);
                let height = board.conductors[upper].below.map(|n| n.height_mm);
                row["dielectric_mm"] = json!(height.map(round_mm));
            } else {
                row["min_gap_mm"] = json!(round_mm(total.gap.max(0.0)));
            }
            (total.overlap, row)
        })
        .collect();
    rows.sort_by(|a, b| b.0.total_cmp(&a.0));
    let (rows, omitted) = super::capped(rows.into_iter().map(|(_, r)| r).collect(), request.limit);
    Ok(json!({
        "schema": "prism.layout.geometry.a0", "op": "coupling",
        "runs": rows, "runs_omitted": omitted,
    }))
}
