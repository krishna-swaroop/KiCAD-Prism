//! `reference-plane`: the return path under routed nets, by polygon booleans
//! of the tracks' copper against the reference copper on adjacent layers.

use super::coupling::{Straight, straights};
use super::route::graph::{EdgeKind, Graph};
use super::{capped, nets_matching, parse, xy};
use crate::board::{Board, Kind};
use crate::error::LayoutError;
use crate::geom::shape::{Region, Shape};
use crate::geom::{BBox, Pt, poly, round_mm, segment_distance};
use crate::parallel;
use geo::{MultiPolygon, Polygon};
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::BTreeMap;

/// Uncovered slivers narrower than the booleans' chord error are not real.
const SLIVER_MM2: f64 = 1.0e-5;
/// Plane edges this close to a net's own hole are that hole's antipad.
const OWN_HOLE_MM: f64 = 1.0;
/// How far a reference is looked for beside a via.
const VIA_REACH_MM: f64 = 3.0;

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Reference {
    pub nets: Vec<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Request {
    nets: Vec<String>,
    /// Always explicit: which nets count as a reference is the caller's call.
    reference: Reference,
    #[serde(default)]
    sides: Option<String>,
    #[serde(default)]
    guard: f64,
    #[serde(default)]
    min_length: f64,
    #[serde(default = "every_report")]
    report: Vec<String>,
    #[serde(default = "default_limit")]
    limit: usize,
}

fn every_report() -> Vec<String> {
    ["uncovered", "splits", "layerChanges", "edgeProximity"]
        .map(str::to_owned)
        .to_vec()
}

fn default_limit() -> usize {
    100
}

/// The copper of `nets` on `slice` inside `window`.
#[must_use]
pub fn copper_in(board: &Board, slice: usize, nets: &[usize], window: &BBox) -> MultiPolygon<f64> {
    let mut polygons = Vec::new();
    for index in board.near(slice, window) {
        let piece = &board.pieces[index as usize];
        if nets.contains(&piece.net) {
            poly::add_clipped(&piece.shape, window, &mut polygons);
        }
    }
    poly::union(&polygons)
}

/// The tracks of one net on one layer.
struct Route {
    net: usize,
    slice: usize,
    lines: Vec<Straight>,
    extent: BBox,
}

fn routes(board: &Board, nets: &[usize]) -> Vec<Route> {
    let mut found: BTreeMap<(usize, usize), Route> = BTreeMap::new();
    for &net in nets {
        for index in &board.net_pieces[net] {
            let piece = &board.pieces[*index as usize];
            if !piece.kind.is_track() {
                continue;
            }
            let route = found.entry((net, piece.slice)).or_insert_with(|| Route {
                net,
                slice: piece.slice,
                lines: Vec::new(),
                extent: BBox::empty(),
            });
            route.lines.extend(straights(piece));
            route.extent.include_box(&piece.bbox);
        }
    }
    found.into_values().collect()
}

/// The reference copper beside a route on one adjacent layer.
struct SidePlane {
    slice: usize,
    copper: MultiPolygon<f64>,
}

fn side_planes(board: &Board, route: &Route, reference: &[usize], guard: f64) -> Vec<SidePlane> {
    let conductor = &board.conductors[route.slice];
    let window = route.extent.grown(guard + 0.5);
    [conductor.above, conductor.below]
        .into_iter()
        .flatten()
        .map(|neighbor| SidePlane {
            slice: neighbor.conductor,
            copper: copper_in(board, neighbor.conductor, reference, &window),
        })
        .collect()
}

/// A stretch of centreline.
struct Interval {
    start: Pt,
    end: Pt,
}

impl Interval {
    fn length(&self) -> f64 {
        self.start.dist(self.end)
    }

    fn middle(&self) -> Pt {
        (self.start + self.end) * 0.5
    }
}

/// One connected area of track copper with no reference over or under it.
struct Bare {
    extent: BBox,
    intervals: Vec<Interval>,
}

impl Bare {
    fn length(&self) -> f64 {
        self.intervals.iter().map(Interval::length).sum()
    }

    fn longest(&self) -> Option<&Interval> {
        self.intervals
            .iter()
            .max_by(|a, b| a.length().total_cmp(&b.length()))
    }
}

/// The track outline of `line`, square-ended, grown by `guard`.
fn outline(line: &Straight, guard: f64) -> Polygon<f64> {
    let along = (line.b - line.a).unit();
    let side = Pt::new(-along.y, along.x) * (line.half + guard);
    poly::polygon(&[line.a + side, line.b + side, line.b - side, line.a - side])
}

/// The stretch of `line` beside `bare`.
fn stretch(line: &Straight, guard: f64, bare: &MultiPolygon<f64>) -> Option<Interval> {
    let length = line.a.dist(line.b);
    if length < 1.0e-6 {
        return None;
    }
    let shared = poly::intersection(&MultiPolygon::new(vec![outline(line, guard)]), bare);
    let along = (line.b - line.a).unit();
    let (mut low, mut high) = (f64::INFINITY, f64::NEG_INFINITY);
    for polygon in shared
        .0
        .iter()
        .filter(|p| poly::polygon_area(p) > SLIVER_MM2 / 10.0)
    {
        for point in poly::ring_points(polygon.exterior()) {
            let t = (point - line.a).dot(along).clamp(0.0, length);
            low = low.min(t);
            high = high.max(t);
        }
    }
    (high - low > 1.0e-6).then(|| Interval {
        start: line.a + along * low,
        end: line.a + along * high,
    })
}

fn track_copper(route: &Route, guard: f64) -> MultiPolygon<f64> {
    let shapes: Vec<Shape> = route
        .lines
        .iter()
        .map(|l| Shape {
            core: crate::geom::shape::Core::Chain(vec![crate::geom::curve::Seg::Line(l.a, l.b)]),
            radius: l.half + guard,
        })
        .collect();
    poly::union_shapes(&shapes)
}

fn bare_areas(route: &Route, guard: f64, uncovered: &MultiPolygon<f64>) -> Vec<Bare> {
    let mut found = Vec::new();
    for polygon in &uncovered.0 {
        if poly::polygon_area(polygon) < SLIVER_MM2 {
            continue;
        }
        let extent = poly::bounds(polygon);
        let area = MultiPolygon::new(vec![polygon.clone()]);
        let intervals: Vec<Interval> = route
            .lines
            .iter()
            .filter(|l| {
                BBox::of_segment(l.a, l.b)
                    .grown(l.half + guard)
                    .intersects(&extent)
            })
            .filter_map(|l| stretch(l, guard, &area))
            .collect();
        if !intervals.is_empty() {
            found.push(Bare { extent, intervals });
        }
    }
    found
}

/// True for the short gap a net's own via or pad hole makes in the plane.
fn at_own_hole(board: &Board, net: usize, bare: &Bare) -> bool {
    board.barrels.iter().any(|b| {
        b.net == net
            && bare.extent.contains(b.center)
            && bare.length() < b.drill_mm() + 2.0 * OWN_HOLE_MM
    })
}

/// The net of whatever copper lies at `point` on `slice`.
fn copper_at(board: &Board, slice: usize, point: Pt) -> Option<&str> {
    board
        .near(slice, &BBox::around(point, 0.0))
        .into_iter()
        .map(|i| &board.pieces[i as usize])
        .find(|p| p.shape.covers(point))
        .map(|p| board.net_name(p.net))
}

fn bare_json(
    board: &Board,
    reference: &[usize],
    route: &Route,
    slices: &[usize],
    bare: &Bare,
) -> Value {
    let longest = bare.longest();
    let over: Vec<Value> = slices
        .iter()
        .map(|s| {
            json!({
                "layer": board.layer(*s),
                "copper_net": longest.and_then(|i| copper_at(board, *s, i.middle())),
            })
        })
        .collect();
    // The centreline still has its reference: only an edge hangs over.
    let edge_only = longest.is_some_and(|i| {
        let net = |s: &usize| copper_at(board, *s, i.middle()).and_then(|n| board.net(n));
        slices
            .iter()
            .filter_map(net)
            .any(|n| reference.contains(&n))
    });
    json!({
        "net": board.net_name(route.net), "layer": board.layer(route.slice),
        "reference_layers": over, "edge_only": edge_only,
        "length_mm": round_mm(bare.length()),
        "start": longest.map(|i| xy(i.start)), "end": longest.map(|i| xy(i.end)),
        "intervals": bare.intervals.iter().take(20).map(|i| json!([xy(i.start), xy(i.end)])).collect::<Vec<_>>(),
        "region_mm": bare.extent.json(),
        "at_own_hole": at_own_hole(board, route.net, bare),
    })
}

/// The reference nets whose copper bounds `bare` on `slice`, beside the track.
fn bounding_nets(board: &Board, slice: usize, reference: &[usize], bare: &Bare) -> Vec<usize> {
    let mut nets = Vec::new();
    for interval in &bare.intervals {
        for end in [interval.start, interval.end] {
            for index in board.near(slice, &BBox::around(end, 0.01)) {
                let piece = &board.pieces[index as usize];
                if reference.contains(&piece.net)
                    && !nets.contains(&piece.net)
                    && piece.shape.gap(&Shape::point(end), 0.01).is_some()
                {
                    nets.push(piece.net);
                }
            }
        }
    }
    nets
}

fn split_json(board: &Board, route: &Route, slice: usize, nets: &[usize], bare: &Bare) -> Value {
    let at = bare
        .longest()
        .map_or_else(|| bare.extent.center(), Interval::middle);
    json!({
        "net": board.net_name(route.net), "layer": board.layer(route.slice),
        "reference_layer": board.layer(slice), "at": xy(at),
        "between": nets.iter().map(|n| board.net_name(*n)).collect::<Vec<_>>(),
        "gap_mm": round_mm(bare.length()),
    })
}

/// The least distance from the track's edge to an edge of the plane.
fn edge_proximity(board: &Board, route: &Route, plane: &SidePlane) -> Option<Value> {
    let holes: Vec<Pt> = board
        .barrels
        .iter()
        .filter(|b| b.net == route.net)
        .map(|b| b.center)
        .collect();
    let window = route.extent.grown(0.5);
    // An edge along the window is where the copper was cut, not where it ends.
    let on_window = |a: Pt, b: Pt| {
        let sides = |p: Pt| {
            [
                p.x - window.min_x,
                window.max_x - p.x,
                p.y - window.min_y,
                window.max_y - p.y,
            ]
        };
        sides(a)
            .into_iter()
            .zip(sides(b))
            .any(|(d, e)| d.abs() < 1.0e-6 && e.abs() < 1.0e-6)
    };
    let mut best: Option<(f64, Pt, Pt)> = None;
    for polygon in &plane.copper.0 {
        let mut rings = vec![poly::ring_points(polygon.exterior())];
        rings.extend(polygon.interiors().iter().map(poly::ring_points));
        let region = Region::new(rings);
        for line in &route.lines {
            let reach = best.map_or(5.0, |b| b.0 + line.half).max(line.half);
            for (a, b) in region.edges_in(&BBox::of_segment(line.a, line.b).grown(reach)) {
                if on_window(a, b) {
                    continue;
                }
                let (distance, on_line, on_edge) = segment_distance(line.a, line.b, a, b);
                let edge = distance - line.half;
                if best.is_none_or(|b| edge < b.0)
                    && !holes.iter().any(|h| h.dist(on_edge) < OWN_HOLE_MM)
                {
                    best = Some((edge, on_line, on_edge));
                }
            }
        }
    }
    let (edge, on_line, on_edge) = best?;
    Some(json!({
        "net": board.net_name(route.net), "layer": board.layer(route.slice),
        "reference_layer": board.layer(plane.slice),
        "distance_mm": round_mm(edge), "overhangs": edge < 0.0,
        "witness": {"segment": [xy(on_line), xy(on_edge)]},
    }))
}

/// The nearest adjacent layer with reference copper beside `at`.
fn via_reference(
    board: &Board,
    slice: usize,
    reference: &[usize],
    at: Pt,
) -> Option<(usize, usize)> {
    let conductor = &board.conductors[slice];
    let mut sides: Vec<_> = [conductor.above, conductor.below]
        .into_iter()
        .flatten()
        .collect();
    sides.sort_by(|a, b| a.height_mm.total_cmp(&b.height_mm));
    sides.into_iter().find_map(|side| {
        let here = Shape::point(at);
        board
            .near(side.conductor, &BBox::around(at, VIA_REACH_MM))
            .into_iter()
            .map(|i| &board.pieces[i as usize])
            // A via's own land is not a plane.
            .filter(|p| reference.contains(&p.net) && p.kind == Kind::Zone)
            .filter_map(|p| Some((p.shape.gap(&here, VIA_REACH_MM)?.distance, p.net)))
            .min_by(|a, b| a.0.total_cmp(&b.0))
            .map(|(_, net)| (side.conductor, net))
    })
}

/// The nearest plated hole joining both reference layers.
fn stitching(board: &Board, net: usize, slices: (usize, usize), at: Pt) -> Option<Value> {
    let (first, last) = (slices.0.min(slices.1), slices.0.max(slices.1));
    board
        .barrels
        .iter()
        .filter(|b| b.plated && b.net == net && b.first <= first && b.last >= last)
        .min_by(|a, b| a.center.dist(at).total_cmp(&b.center.dist(at)))
        .map(|b| {
            json!({
                "at": xy(b.center), "distance_mm": round_mm(b.center.dist(at)),
                "kind": if b.via { "via" } else { "pad_hole" },
                "op_index": b.op,
            })
        })
}

/// The nearest two-pad part joining two reference nets.
fn bridging_part(board: &Board, nets: (usize, usize), at: Pt) -> Option<Value> {
    let mut best: Option<(f64, usize)> = None;
    for (index, part) in board.components.iter().enumerate() {
        let [a, b] = part.pieces.as_slice() else {
            continue;
        };
        let (a, b) = (&board.pieces[*a as usize], &board.pieces[*b as usize]);
        let joins = (a.net, b.net) == nets || (b.net, a.net) == nets;
        let distance = a.shape.anchor().dist(at).min(b.shape.anchor().dist(at));
        if joins && !part.dnp && best.is_none_or(|b| distance < b.0) {
            best = Some((distance, index));
        }
    }
    let (distance, index) = best?;
    let part = &board.components[index];
    Some(json!({
        "ref": part.refdes, "value": part.value, "at": xy(part.position),
        "distance_mm": round_mm(distance),
    }))
}

fn layer_changes(board: &Board, net: usize, reference: &[usize]) -> Vec<Value> {
    let graph = Graph::build(board, net);
    let mut spans: BTreeMap<usize, (usize, usize)> = BTreeMap::new();
    for edge in &graph.edges {
        if let EdgeKind::Barrel(barrel) = edge.kind {
            let (a, b) = (graph.nodes[edge.a].slice, graph.nodes[edge.b].slice);
            let span = spans.entry(barrel).or_insert((a.min(b), a.max(b)));
            *span = (span.0.min(a).min(b), span.1.max(a).max(b));
        }
    }
    spans
        .into_iter()
        .map(|(barrel, (from, to))| {
            let at = board.barrels[barrel].center;
            let before = via_reference(board, from, reference, at);
            let after = via_reference(board, to, reference, at);
            let side = |r: Option<(usize, usize)>| {
                r.map(|(s, n)| json!({"layer": board.layer(s), "net": board.net_name(n)}))
            };
            let mut row = json!({
                "net": board.net_name(net), "at": xy(at),
                "from_layer": board.layer(from), "to_layer": board.layer(to),
                "reference_before": side(before), "reference_after": side(after),
            });
            match (before, after) {
                (Some(b), Some(a)) if b == a => row["return"] = json!("same-plane"),
                (Some(b), Some(a)) if b.1 == a.1 => {
                    row["return"] = json!("stitching-via");
                    row["stitching_via"] = json!(stitching(board, b.1, (b.0, a.0), at));
                }
                (Some(b), Some(a)) => {
                    row["return"] = json!("bridging-part");
                    row["bridging_part"] = json!(bridging_part(board, (b.1, a.1), at));
                }
                _ => row["return"] = json!("no-reference"),
            }
            row
        })
        .collect()
}

#[derive(Default)]
struct Rows {
    uncovered: Vec<(f64, Value)>,
    splits: Vec<Value>,
    edges: Vec<Value>,
}

struct Check<'a> {
    board: &'a Board,
    request: &'a Request,
    reference: Vec<usize>,
    nearest_one: bool,
}

impl Check<'_> {
    fn has(&self, name: &str) -> bool {
        self.request.report.iter().any(|r| r == name)
    }

    fn uncovered(&self, route: &Route, slices: &[usize], bare: &[Bare], rows: &mut Rows) {
        for area in bare
            .iter()
            .filter(|b| b.length() >= self.request.min_length)
        {
            let row = bare_json(self.board, &self.reference, route, slices, area);
            rows.uncovered.push((area.length(), row));
        }
    }

    fn route(&self, route: &Route, rows: &mut Rows) {
        let guard = self.request.guard;
        let planes = side_planes(self.board, route, &self.reference, guard);
        let copper = track_copper(route, guard);
        let mut remaining = copper.clone();
        for plane in &planes {
            let bare = bare_areas(route, guard, &poly::difference(&copper, &plane.copper));
            if self.nearest_one {
                remaining = poly::difference(&remaining, &plane.copper);
            } else if self.has("uncovered") {
                self.uncovered(route, &[plane.slice], &bare, rows);
            }
            if self.has("splits") {
                for area in &bare {
                    let nets = bounding_nets(self.board, plane.slice, &self.reference, area);
                    if nets.len() > 1 {
                        rows.splits
                            .push(split_json(self.board, route, plane.slice, &nets, area));
                    }
                }
            }
            if self.has("edgeProximity") {
                rows.edges.extend(edge_proximity(self.board, route, plane));
            }
        }
        if self.nearest_one && self.has("uncovered") {
            let slices: Vec<usize> = planes.iter().map(|p| p.slice).collect();
            self.uncovered(route, &slices, &bare_areas(route, guard, &remaining), rows);
        }
    }
}

fn check_request(request: &Request) -> Result<bool, LayoutError> {
    let bad = |message: String| Err(LayoutError::request("invalid-request", message));
    let known = every_report();
    if let Some(name) = request.report.iter().find(|r| !known.contains(r)) {
        return bad(format!("report takes {}; not {name:?}", known.join(", ")));
    }
    if !(request.guard.is_finite() && request.guard >= 0.0) {
        return bad("guard is a number of millimetres, 0 or more".to_owned());
    }
    match request.sides.as_deref().unwrap_or("nearest-both") {
        "nearest-both" => Ok(false),
        "nearest-one" => Ok(true),
        other => bad(format!(
            "sides takes nearest-both or nearest-one; not {other:?}"
        )),
    }
}

/// Run `reference-plane`.
pub fn run(board: &Board, request: &Value) -> Result<Value, LayoutError> {
    let request: Request = parse(request)?;
    let nearest_one = check_request(&request)?;
    let reference = nets_matching(board, &request.reference.nets)?;
    let mut nets = nets_matching(board, &request.nets)?;
    nets.retain(|n| !reference.contains(n));
    let check = Check {
        board,
        request: &request,
        reference,
        nearest_one,
    };
    let mut rows = Rows::default();
    for part in parallel::map(&routes(board, &nets), |route| {
        let mut rows = Rows::default();
        check.route(route, &mut rows);
        rows
    }) {
        rows.uncovered.extend(part.uncovered);
        rows.splits.extend(part.splits);
        rows.edges.extend(part.edges);
    }
    let names = |list: &[usize]| -> Vec<String> {
        list.iter().map(|n| board.net_name(*n).to_owned()).collect()
    };
    let mut out = json!({
        "schema": "prism.layout.reference_plane.a0", "nets": names(&nets),
        "reference": names(&check.reference),
        "sides": if nearest_one { "nearest-one" } else { "nearest-both" },
        "guard_mm": request.guard, "min_length_mm": request.min_length,
    });
    let mut put = |name: &str, list: Vec<Value>| {
        let (list, omitted) = capped(list, request.limit);
        out[name] = json!(list);
        out[format!("{name}_omitted")] = json!(omitted);
    };
    if check.has("uncovered") {
        rows.uncovered.sort_by(|a, b| b.0.total_cmp(&a.0));
        put(
            "uncovered",
            rows.uncovered.into_iter().map(|r| r.1).collect(),
        );
    }
    if check.has("splits") {
        put("splits", rows.splits);
    }
    if check.has("layerChanges") {
        let changes = parallel::map(&nets, |n| layer_changes(board, *n, &check.reference));
        put("layerChanges", changes.into_iter().flatten().collect());
    }
    if check.has("edgeProximity") {
        put("edgeProximity", rows.edges);
    }
    Ok(out)
}
