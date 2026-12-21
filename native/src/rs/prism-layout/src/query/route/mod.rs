//! `route-topology`: how a net is really routed, pad to pad.

pub mod graph;
pub mod path;
pub mod stubs;

use super::{Target, capped, nets_matching, parse, select};
use crate::board::connect::{Connectivity, connectivity};
use crate::board::{Board, Kind};
use crate::error::LayoutError;
use crate::geom::curve::Seg;
use crate::geom::shape::Core;
use crate::geom::{BBox, round_mm};
use graph::Graph;
use path::{Search, Summary};
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::BTreeSet;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Request {
    nets: Vec<String>,
    #[serde(default)]
    from: Option<Target>,
    /// Components (`U4`) or pads (`U4.3`).
    #[serde(default)]
    to: Vec<String>,
    #[serde(default = "every_report")]
    report: Vec<String>,
    /// Paths and stubs listed per net.
    #[serde(default = "default_limit")]
    limit: usize,
}

fn every_report() -> Vec<String> {
    ["paths", "stubs", "islands", "unrouted"]
        .map(str::to_owned)
        .to_vec()
}

fn default_limit() -> usize {
    64
}

/// The routed centreline length of `net`, summed as `route-metrics` sums it.
#[must_use]
pub fn track_length(board: &Board, net: usize) -> f64 {
    board.net_pieces[net]
        .iter()
        .map(|i| &board.pieces[*i as usize])
        .filter(|p| p.kind.is_track())
        .map(|p| match &p.shape.core {
            Core::Chain(segments) => segments.iter().map(Seg::length).sum::<f64>(),
            _ => 0.0,
        })
        .sum()
}

/// Vias on `net`.
#[must_use]
pub fn via_count(board: &Board, net: usize) -> usize {
    board
        .barrels
        .iter()
        .filter(|b| b.via && b.net == net)
        .count()
}

fn source_pads(
    board: &Board,
    graph: &Graph,
    from: Option<&Target>,
) -> Result<Vec<usize>, LayoutError> {
    let Some(target) = from else {
        return Ok(first_pad(graph).into_iter().collect());
    };
    let chosen: BTreeSet<&str> = select(board, target)?
        .pieces
        .iter()
        .map(|i| board.pieces[*i as usize].uid.as_str())
        .collect();
    Ok((0..graph.pads.len())
        .filter(|p| chosen.contains(board.pieces[graph.pads[*p].piece as usize].uid.as_str()))
        .collect())
}

/// Without a `from`, the first pad by name; the row's `from` says which.
fn first_pad(graph: &Graph) -> Option<usize> {
    (0..graph.pads.len()).min_by_key(|p| graph.pads[*p].name.as_str())
}

fn is_wanted(name: &str, wanted: &[String]) -> bool {
    wanted.is_empty()
        || wanted
            .iter()
            .any(|w| w == name || name.rsplit_once('.').is_some_and(|(r, _)| r == w))
}

fn paths(board: &Board, net: usize, graph: &Graph, sources: &[usize], to: &[String]) -> Vec<Value> {
    let nodes: Vec<usize> = sources.iter().map(|p| graph.pads[*p].node).collect();
    let search = Search::from(graph, &nodes);
    let mut order: Vec<usize> = (0..graph.pads.len())
        .filter(|p| !sources.contains(p) && is_wanted(&graph.pads[*p].name, to))
        .collect();
    order.sort_by(|a, b| graph.pads[*a].name.cmp(&graph.pads[*b].name));
    order
        .into_iter()
        .map(|pad| {
            let name = &graph.pads[pad].name;
            let Some(trace) = search.trace(graph, graph.pads[pad].node) else {
                return json!({"to": name, "connected": false});
            };
            let start = graph.pads.iter().find(|p| p.node == trace.nodes[0]);
            let mut row = json!({
                "from": start.map(|p| &p.name), "to": name, "connected": true,
            });
            let summary = Summary::of(board, graph, &trace).json(board, net);
            if let Value::Object(fields) = &mut row {
                fields.extend(summary);
            }
            row
        })
        .collect()
}

/// The longest route from `sources` to a wanted pad: the net's trunk.
fn trunk(board: &Board, graph: &Graph, sources: &[usize], to: &[String]) -> Vec<usize> {
    let nodes: Vec<usize> = sources.iter().map(|p| graph.pads[*p].node).collect();
    let search = Search::from(graph, &nodes);
    graph
        .pads
        .iter()
        .enumerate()
        .filter(|(i, pad)| !sources.contains(i) && is_wanted(&pad.name, to))
        .filter_map(|(_, pad)| search.trace(graph, pad.node))
        .map(|trace| (Summary::of(board, graph, &trace).reach_mm(), trace.nodes))
        .max_by(|a, b| a.0.total_cmp(&b.0))
        .map(|(_, nodes)| nodes)
        .unwrap_or_default()
}

/// The cluster of the route's start, else the one with most pads: the other
/// clusters are the islands.
fn main_cluster(
    board: &Board,
    links: &Connectivity,
    graph: &Graph,
    sources: &[usize],
) -> Option<usize> {
    if let Some(source) = sources.first() {
        return links.of(graph.pads[*source].piece);
    }
    let mut pads = vec![0usize; links.clusters];
    for (piece, cluster) in links.pieces.iter().zip(&links.cluster) {
        pads[*cluster] += 1 + 1000 * usize::from(board.pieces[*piece as usize].kind == Kind::Pad);
    }
    (0..links.clusters).max_by_key(|c| (pads[*c], usize::MAX - c))
}

fn islands(board: &Board, links: &Connectivity, main: Option<usize>) -> Vec<Value> {
    let mut rows = Vec::new();
    for cluster in (0..links.clusters).filter(|c| Some(*c) != main) {
        let mut extent = BBox::empty();
        let mut pads = BTreeSet::new();
        let mut layers = BTreeSet::new();
        let mut kinds = BTreeSet::new();
        let members = links.pieces.iter().zip(&links.cluster);
        for (piece, _) in members.filter(|(_, c)| **c == cluster) {
            let piece = &board.pieces[*piece as usize];
            extent.include_box(&piece.bbox);
            layers.insert(piece.slice);
            kinds.insert(piece.kind.as_str());
            if piece.kind == Kind::Pad {
                pads.extend(board.pad_name(piece));
            }
        }
        rows.push(json!({
            "pads": pads, "kinds": kinds,
            "layers": layers.iter().map(|s| board.layer(*s)).collect::<Vec<_>>(),
            "region_mm": extent.json(),
        }));
    }
    rows
}

/// Pins whose pad touches no other copper of the net, or that have no pad.
fn unrouted(board: &Board, net: usize, links: &Connectivity) -> Vec<Value> {
    let mut owners: Vec<BTreeSet<&str>> = vec![BTreeSet::new(); links.clusters];
    for (piece, cluster) in links.pieces.iter().zip(&links.cluster) {
        owners[*cluster].insert(&board.pieces[*piece as usize].uid);
    }
    let name = board.net_name(net);
    let on_net = board
        .index
        .terminals
        .iter()
        .filter(|t| t.net_name.as_deref() == Some(name));
    let mut pins: BTreeSet<(&str, &str)> = on_net
        .map(|t| (t.reference.as_str(), t.pin.as_str()))
        .collect();
    // A board without a schematic still says which pads want connecting.
    for piece in &board.net_pieces[net] {
        let piece = &board.pieces[*piece as usize];
        if let (Some(comp), Some(pad)) = (piece.comp, piece.pad.as_deref()) {
            pins.insert((&board.components[comp].refdes, pad));
        }
    }
    if pins.len() < 2 {
        return Vec::new();
    }
    let mut rows = Vec::new();
    for (refdes, pin) in pins {
        let pieces: Vec<u32> = board
            .component(refdes)
            .map(|c| &board.components[c].pieces)
            .into_iter()
            .flatten()
            .copied()
            .filter(|i| {
                let piece = &board.pieces[*i as usize];
                piece.net == net && piece.pad.as_deref() == Some(pin)
            })
            .collect();
        let reason = if pieces.is_empty() {
            "no-pad-on-board"
        } else if pieces
            .iter()
            .all(|i| links.of(*i).is_some_and(|c| owners[c].len() == 1))
        {
            "no-copper"
        } else {
            continue;
        };
        rows.push(json!({"pad": format!("{refdes}.{pin}"), "reason": reason}));
    }
    rows
}

fn net_row(board: &Board, net: usize, request: &Request) -> Result<Value, LayoutError> {
    let has = |name: &str| request.report.iter().any(|r| r == name);
    let graph = Graph::build(board, net);
    let sources = source_pads(board, &graph, request.from.as_ref())?;
    let name = board.net_name(net);
    let mut layers = BTreeSet::new();
    for piece in &board.net_pieces[net] {
        let piece = &board.pieces[*piece as usize];
        // A plated hole has copper on every layer it crosses: not a route.
        if piece.kind.is_track() || piece.kind == Kind::Zone {
            layers.insert(piece.slice);
        }
    }
    let metrics = board.metrics.iter().find(|m| m.net_name == name);
    let mut row = json!({
        "net": name,
        "net_class": board.nets[net].class,
        "role": board.nets[net].role.as_str(),
        "from": sources.iter().map(|p| graph.pads[*p].name.as_str()).collect::<Vec<_>>(),
        "routed_length_mm": round_mm(track_length(board, net)),
        "via_count": via_count(board, net),
        "routed_layers": layers.iter().map(|s| board.layer(*s)).collect::<Vec<_>>(),
        "route_metrics": metrics.map(|m| json!({
            "route_length_mm": m.route_length_nm as f64 / 1.0e6, "via_count": m.via_count,
        })),
    });
    if has("paths") && sources.is_empty() && request.from.is_some() {
        row["paths"] = json!([]);
        row["note"] = json!("`from` has no pad on this net");
    } else if has("paths") {
        let (rows, omitted) = capped(
            paths(board, net, &graph, &sources, &request.to),
            request.limit,
        );
        row["paths"] = json!(rows);
        row["paths_omitted"] = json!(omitted);
    }
    if has("stubs") {
        let (rows, omitted) = capped(
            stubs::stubs(board, &graph, &trunk(board, &graph, &sources, &request.to)),
            request.limit,
        );
        row["stubs"] = json!(rows);
        row["stubs_omitted"] = json!(omitted);
    }
    if has("islands") || has("unrouted") {
        let links = connectivity(board, net);
        if has("islands") {
            let main = main_cluster(board, &links, &graph, &sources);
            row["islands"] = json!(islands(board, &links, main));
        }
        if has("unrouted") {
            row["unrouted"] = json!(unrouted(board, net, &links));
        }
    }
    Ok(row)
}

/// Run `route-topology`.
pub fn run(board: &Board, request: &Value) -> Result<Value, LayoutError> {
    let request: Request = parse(request)?;
    let known = every_report();
    if let Some(bad) = request.report.iter().find(|r| !known.contains(r)) {
        return Err(LayoutError::request(
            "invalid-request",
            format!("report takes {}; not {bad:?}", known.join(", ")),
        ));
    }
    let nets = nets_matching(board, &request.nets)?;
    let rows = nets
        .iter()
        .map(|net| net_row(board, *net, &request))
        .collect::<Result<Vec<_>, _>>()?;
    Ok(json!({"schema": "prism.layout.route_topology.a0", "nets": rows}))
}
