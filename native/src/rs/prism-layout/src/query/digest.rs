//! `digest`: the board in one page of numbers.

use super::{Selection, capped};
use crate::board::meta::{ROLE_RULE, Role};
use crate::board::{Board, Kind};
use crate::error::LayoutError;
use crate::geom::{BBox, Pt, poly, round_mm, round_to};
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::{BTreeMap, BTreeSet};

/// Points per layer of the coverage estimate.
const SAMPLES: f64 = 6000.0;

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct Request {
    /// Rows per list.
    #[serde(default = "default_limit")]
    limit: usize,
}

fn default_limit() -> usize {
    15
}

/// Sample points inside the board, on a square lattice.
fn lattice(board: &Board) -> Vec<Pt> {
    let extent = board.outline_bbox;
    let step = (extent.width() * extent.height() / SAMPLES)
        .sqrt()
        .max(0.01);
    let polygons: Vec<crate::geom::shape::Region> = board
        .outline
        .0
        .iter()
        .map(|p| {
            let mut rings = vec![poly::ring_points(p.exterior())];
            rings.extend(p.interiors().iter().map(poly::ring_points));
            crate::geom::shape::Region::new(rings)
        })
        .collect();
    let (columns, rows) = (
        (extent.width() / step) as usize,
        (extent.height() / step) as usize,
    );
    (0..=rows)
        .flat_map(|r| (0..=columns).map(move |c| (r, c)))
        .map(|(r, c)| {
            Pt::new(
                extent.min_x + (c as f64 + 0.5) * step,
                extent.min_y + (r as f64 + 0.5) * step,
            )
        })
        .filter(|p| polygons.iter().any(|region| region.contains(*p)))
        .collect()
}

fn coverage(board: &Board, slice: usize, points: &[Pt]) -> f64 {
    let hit = points
        .iter()
        .filter(|p| {
            board
                .near(slice, &BBox::around(**p, 0.0))
                .into_iter()
                .any(|i| board.pieces[i as usize].shape.covers(**p))
        })
        .count();
    hit as f64 / points.len().max(1) as f64
}

fn layers(board: &Board) -> Vec<Value> {
    let points = lattice(board);
    let mut counts = vec![BTreeMap::<&str, usize>::new(); board.conductors.len()];
    for piece in &board.pieces {
        *counts[piece.slice].entry(piece.kind.as_str()).or_default() += 1;
    }
    board
        .conductors
        .iter()
        .enumerate()
        .map(|(slice, conductor)| {
            let side = |n: Option<crate::board::stack::Neighbor>| {
                n.map(|n| {
                    json!({
                        "layer": board.layer(n.conductor), "dielectric_mm": round_mm(n.height_mm),
                        "eps_r": round_to(n.eps_r, 4),
                    })
                })
            };
            json!({
                "layer": conductor.name, "slice": conductor.key,
                "thickness_mm": round_mm(conductor.thickness_mm),
                "above": side(conductor.above), "below": side(conductor.below),
                "primitives": counts[slice],
                "copper_coverage_estimate": round_to(coverage(board, slice, &points), 3),
            })
        })
        .collect()
}

fn densest(board: &Board, limit: usize) -> Vec<Value> {
    let mut parts: Vec<(usize, &str, usize)> = board
        .components
        .iter()
        .enumerate()
        .map(|(i, c)| {
            let pads: BTreeSet<&str> = c
                .pieces
                .iter()
                .filter_map(|p| board.pieces[*p as usize].pad.as_deref())
                .filter(|p| !p.is_empty())
                .collect();
            (pads.len(), c.refdes.as_str(), i)
        })
        .collect();
    parts.sort_by(|a, b| b.0.cmp(&a.0).then(a.1.cmp(b.1)));
    parts
        .iter()
        .take(limit)
        .map(|(pins, refdes, i)| {
            let part = &board.components[*i];
            let bounds = Selection {
                pieces: part.pieces.clone(),
                ..Selection::default()
            };
            json!({
                "ref": refdes, "value": part.value, "pins": pins,
                "side": if part.back { "back" } else { "front" },
                "at": bounds.center(board).json(), "dnp": part.dnp,
            })
        })
        .collect()
}

fn net_row(board: &Board, net: usize, pads: usize) -> Value {
    let mut layers = BTreeSet::new();
    let mut zones = 0;
    for piece in board.net_pieces[net]
        .iter()
        .map(|i| &board.pieces[*i as usize])
    {
        // A plated hole has copper on every layer it crosses: not a route.
        if piece.kind.is_track() || piece.kind == Kind::Zone {
            layers.insert(piece.slice);
        }
        zones += usize::from(piece.kind == Kind::Zone);
    }
    let vias = super::route::via_count(board, net);
    json!({
        "net": board.net_name(net), "pads": pads, "vias": vias, "zone_fills": zones,
        "routed_layers": layers.iter().map(|s| board.layer(*s)).collect::<Vec<_>>(),
    })
}

/// Distinct pads per net.
fn fanout(board: &Board) -> Vec<usize> {
    let mut pads: Vec<BTreeSet<&str>> = vec![BTreeSet::new(); board.nets.len()];
    for piece in board.pieces.iter().filter(|p| p.kind == Kind::Pad) {
        pads[piece.net].insert(&piece.uid);
    }
    pads.iter().map(BTreeSet::len).collect()
}

fn nets(board: &Board, limit: usize) -> Value {
    let pads = fanout(board);
    let mut order: Vec<usize> = (1..board.nets.len()).collect();
    order.sort_by_key(|n| (std::cmp::Reverse(pads[*n]), board.net_name(*n)));
    let of = |role: Role| -> Vec<Value> {
        let rows = order.iter().filter(|n| board.nets[**n].role == role);
        rows.map(|n| net_row(board, *n, pads[*n])).collect()
    };
    let (ground, power) = (of(Role::Ground), of(Role::Power));
    let (signals, _) = capped(of(Role::Signal), limit);
    let (power, power_omitted) = capped(power, limit.max(30));
    json!({
        "count": board.nets.len() - 1,
        "routed": (1..board.nets.len()).filter(|n| {
            board.net_pieces[*n].iter().any(|i| board.pieces[*i as usize].kind.is_track())
        }).count(),
        "role_rule": ROLE_RULE,
        "ground": ground, "power": power, "power_omitted": power_omitted,
        "top_signal_fanout": signals,
    })
}

/// Run `digest`.
pub fn run(board: &Board, request: &Value) -> Result<Value, LayoutError> {
    let request: Request = super::parse(request)?;
    let pairs: Vec<Value> = board
        .diff_pairs
        .iter()
        .map(|(base, p, n)| {
            let length = |name: &str| {
                board
                    .net(name)
                    .map(|i| round_mm(super::route::track_length(board, i)))
            };
            json!({
                "base": base, "positive": p, "negative": n,
                "positive_mm": length(p), "negative_mm": length(n),
            })
        })
        .collect();
    let back = board.components.iter().filter(|c| c.back).count();
    let thickness: f64 = board
        .conductors
        .iter()
        .map(|c| c.thickness_mm + c.below.map_or(0.0, |b| b.height_mm))
        .sum();
    Ok(json!({
        "schema": "prism.layout.digest.a0",
        "design_key": board.index.design_key,
        "board": {
            "bbox_mm": board.outline_bbox.json(),
            "area_mm2": round_to(poly::area(&board.outline), 3),
            "copper_to_copper_thickness_mm": round_mm(thickness),
        },
        "stackup": {
            "source": if board.stackup_present { "board" } else { "kicad-default" },
            "copper_layers": layers(board),
        },
        "components": {
            "count": board.components.len(),
            "front": board.components.len() - back, "back": back,
            "dnp": board.components.iter().filter(|c| c.dnp).count(),
            "densest": densest(board, request.limit),
        },
        "vias": board.barrels.iter().filter(|b| b.via).count(),
        "nets": nets(board, request.limit),
        "diff_pairs": pairs,
    }))
}
