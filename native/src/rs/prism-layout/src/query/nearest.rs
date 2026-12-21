//! `geometry` op `nearest`: matching parts nearest to each pin, in a straight
//! line or along the copper.

use super::route::graph::Graph;
use super::route::path::{Search, Summary};
use super::{Target, describe, parse, regex, select};
use crate::board::{Board, Kind, Piece};
use crate::error::LayoutError;
use crate::geom::round_mm;
use regex::Regex;
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::{BTreeMap, BTreeSet};

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct To {
    /// A regular expression over designators.
    #[serde(default)]
    ref_pattern: Option<String>,
    /// `from`: the pin's own net; or a net name.
    #[serde(default)]
    net_of: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Request {
    from: Target,
    to: To,
    #[serde(default)]
    metric: Option<String>,
    #[serde(default = "default_limit")]
    limit: usize,
}

fn default_limit() -> usize {
    3
}

/// A candidate pad with its ranking key and its row.
struct Found {
    key: f64,
    row: Value,
}

/// Rank, keep the best pad of each part, cut to `limit`.
fn rank(mut found: Vec<Found>, limit: usize) -> Vec<Value> {
    found.sort_by(|a, b| a.key.total_cmp(&b.key));
    let mut seen = BTreeSet::new();
    found
        .into_iter()
        .filter(|f| seen.insert(f.row["ref"].as_str().unwrap_or_default().to_owned()))
        .take(limit)
        .map(|f| f.row)
        .collect()
}

fn accepts(board: &Board, from: &Piece, comp: Option<usize>, pattern: Option<&Regex>) -> bool {
    comp.is_some_and(|c| {
        Some(c) != from.comp && pattern.is_none_or(|p| p.is_match(&board.components[c].refdes))
    })
}

fn straight(
    board: &Board,
    from: &Piece,
    net: Option<usize>,
    pattern: Option<&Regex>,
) -> Vec<Found> {
    let pads = board.pieces.iter().filter(|p| {
        p.kind == Kind::Pad
            && net.is_none_or(|n| p.net == n)
            && accepts(board, from, p.comp, pattern)
    });
    pads.filter_map(|pad| {
        let gap = from.shape.gap(&pad.shape, f64::MAX / 4.0)?;
        let mut row = describe(board, pad);
        row["distance_mm"] = json!(round_mm(gap.distance));
        row["points"] = json!([gap.a.json(), gap.b.json()]);
        Some(Found {
            key: gap.distance,
            row,
        })
    })
    .collect()
}

fn routed(board: &Board, from: &Piece, graph: &Graph, pattern: Option<&Regex>) -> Vec<Found> {
    let Some(start) = graph
        .pads
        .iter()
        .find(|p| board.pieces[p.piece as usize].uid == from.uid)
    else {
        return Vec::new();
    };
    let search = Search::from(graph, &[start.node]);
    let mut found = Vec::new();
    for pad in &graph.pads {
        if !accepts(board, from, pad.comp, pattern) {
            continue;
        }
        let Some(trace) = search.trace(graph, pad.node) else {
            continue;
        };
        let path = Summary::of(board, graph, &trace);
        let mut row = describe(board, &board.pieces[pad.piece as usize]);
        row["length_mm"] = json!(round_mm(path.track_mm));
        row["via_count"] = json!(path.vias);
        row["barrel_mm"] = json!(round_mm(path.barrel_mm));
        row["viaPour"] = json!(path.pours > 0);
        if path.pours > 0 {
            row["pour_span_mm"] = json!(round_mm(path.pour_mm));
        }
        found.push(Found {
            key: path.reach_mm(),
            row,
        });
    }
    found
}

/// Run the op.
pub fn run(board: &Board, request: &Value) -> Result<Value, LayoutError> {
    let request: Request = parse(request)?;
    let metric = request.metric.as_deref().unwrap_or("euclid");
    if !matches!(metric, "euclid" | "routed") {
        return Err(LayoutError::request(
            "invalid-request",
            "metric takes euclid or routed",
        ));
    }
    let from = select(board, &request.from)?;
    let pattern = request.to.ref_pattern.as_deref().map(regex).transpose()?;
    let other_net = match request.to.net_of.as_deref() {
        None | Some("from") => None,
        Some(name) => Some(
            board
                .net(name)
                .ok_or_else(|| LayoutError::request("unknown-net", format!("no net {name:?}")))?,
        ),
    };
    if metric == "routed" && other_net.is_some() {
        return Err(LayoutError::request(
            "invalid-request",
            "a routed distance stays on the pin's own net: netOf takes from",
        ));
    }
    let own_net = request.to.net_of.is_some();
    let mut graphs: BTreeMap<usize, Graph> = BTreeMap::new();
    let mut seen = BTreeSet::new();
    let mut rows = Vec::new();
    for index in &from.pieces {
        let pad = &board.pieces[*index as usize];
        if pad.kind != Kind::Pad || !seen.insert(pad.uid.as_str()) {
            continue;
        }
        let found = if metric == "routed" {
            if pad.net == 0 {
                Vec::new()
            } else {
                let graph = graphs
                    .entry(pad.net)
                    .or_insert_with(|| Graph::build(board, pad.net));
                routed(board, pad, graph, pattern.as_ref())
            }
        } else {
            let net = other_net.or(own_net.then_some(pad.net));
            straight(board, pad, net, pattern.as_ref())
        };
        rows.push(json!({
            "from": describe(board, pad), "nearest": rank(found, request.limit),
        }));
    }
    Ok(json!({
        "schema": "prism.layout.geometry.a0", "op": "nearest", "metric": metric, "pins": rows,
    }))
}
