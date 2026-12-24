//! `geometry`: near, distance, at, vias, area; and the dispatch of its ops.

use super::distance::{LayerRelation, Side, closest};
use super::{Layers, Target, capped, coupling, describe, nearest, parse, select, xy};
use crate::board::{Barrel, Board, Kind};
use crate::error::LayoutError;
use crate::geom::shape::Shape;
use crate::geom::{BBox, Pt, poly, round_mm, round_to};
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::BTreeMap;

fn all_layers() -> Layers {
    Layers::One("all".to_owned())
}

fn default_limit() -> usize {
    50
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Near {
    around: Target,
    radius: f64,
    #[serde(default = "every_kind")]
    kinds: Vec<String>,
    #[serde(default = "all_layers")]
    layers: Layers,
    #[serde(default = "default_limit")]
    limit: usize,
}

fn every_kind() -> Vec<String> {
    ["component", "pad", "via", "net"]
        .map(str::to_owned)
        .to_vec()
}

/// A finite radius that is not negative.
fn radius_of(value: f64) -> Result<f64, LayoutError> {
    if value.is_finite() && value >= 0.0 {
        Ok(value)
    } else {
        Err(LayoutError::request(
            "invalid-request",
            "a radius is a number of millimetres, 0 or more",
        ))
    }
}

/// The least distance to each piece within `radius` of the selection.
fn pieces_near(
    board: &Board,
    shapes: &[Shape],
    layers: &[usize],
    radius: f64,
) -> BTreeMap<u32, f64> {
    let mut found: BTreeMap<u32, f64> = BTreeMap::new();
    for shape in shapes {
        let window = shape.bbox().grown(radius);
        for &slice in layers {
            for index in board.near(slice, &window) {
                let known = found.get(&index).copied().unwrap_or(f64::INFINITY);
                if known <= 0.0 {
                    continue;
                }
                let other = &board.pieces[index as usize].shape;
                if let Some(gap) = shape.gap(other, radius.min(known)) {
                    found.insert(index, gap.distance.min(known));
                }
            }
        }
    }
    found
}

/// The nearest entry per key, nearest first.
fn ranked<K: Ord + Clone>(
    rows: impl Iterator<Item = (K, f64, u32)>,
    limit: usize,
    make: impl Fn(&K, u32, f64) -> Value,
) -> (Vec<Value>, usize) {
    let mut least: BTreeMap<K, (f64, u32)> = BTreeMap::new();
    for (key, distance, piece) in rows {
        let entry = least.entry(key).or_insert((distance, piece));
        if distance < entry.0 {
            *entry = (distance, piece);
        }
    }
    let mut order: Vec<(K, (f64, u32))> = least.into_iter().collect();
    order.sort_by(|a, b| a.1.0.total_cmp(&b.1.0));
    capped(
        order.iter().map(|(k, (d, p))| make(k, *p, *d)).collect(),
        limit,
    )
}

fn near(board: &Board, request: &Value) -> Result<Value, LayoutError> {
    let request: Near = parse(request)?;
    let radius = radius_of(request.radius)?;
    let known = every_kind();
    if let Some(bad) = request.kinds.iter().find(|k| !known.contains(k)) {
        return Err(LayoutError::request(
            "invalid-request",
            format!("kinds takes {}; not {bad:?}", known.join(", ")),
        ));
    }
    let anchor = select(board, &request.around)?;
    let layers = request.layers.resolve(board)?;
    let shapes: Vec<Shape> = anchor.shapes(board).into_iter().map(|(s, _)| s).collect();
    let mut found = pieces_near(board, &shapes, &layers, radius);
    found.retain(|i, _| !anchor.pieces.contains(i));
    let rows = || {
        found
            .iter()
            .map(|(i, d)| (*i, *d, &board.pieces[*i as usize]))
    };
    let mut out = json!({
        "schema": "prism.layout.geometry.a0", "op": "near",
        "around": anchor.label, "radius_mm": radius,
    });
    let mut put = |name: &str, (list, omitted): (Vec<Value>, usize)| {
        out[name] = json!(list);
        out[format!("{name}_omitted")] = json!(omitted);
    };
    let limit = request.limit;
    if request.kinds.iter().any(|k| k == "component") {
        let parts = rows()
            .filter(|(_, _, p)| p.kind == Kind::Pad && p.comp != anchor.component)
            .filter_map(|(i, d, p)| p.comp.map(|c| (c, d, i)));
        put(
            "components",
            ranked(parts, limit, |comp, _, distance| {
                let part = &board.components[*comp];
                json!({
                    "ref": part.refdes, "value": part.value, "distance_mm": round_mm(distance),
                    "side": if part.back { "back" } else { "front" }, "dnp": part.dnp,
                    "at": xy(part.position),
                })
            }),
        );
    }
    if request.kinds.iter().any(|k| k == "pad") {
        let pads = rows()
            .filter(|(_, _, p)| p.kind == Kind::Pad)
            .map(|(i, d, p)| (p.uid.as_str(), d, i));
        put("pads", ranked(pads, limit, |_, i, d| placed(board, i, d)));
    }
    if request.kinds.iter().any(|k| k == "via") {
        let vias = rows()
            .filter(|(_, _, p)| p.kind == Kind::Via)
            .map(|(i, d, p)| (p.uid.as_str(), d, i));
        put("vias", ranked(vias, limit, |_, i, d| placed(board, i, d)));
    }
    if request.kinds.iter().any(|k| k == "net") {
        let nets = rows()
            .filter(|(_, _, p)| p.net != 0 && !anchor.nets.contains(&p.net))
            .map(|(i, d, p)| (p.net, d, i));
        put(
            "nets",
            ranked(nets, limit, |net, piece, distance| {
                json!({
                    "net": board.net_name(*net), "role": board.nets[*net].role.as_str(),
                    "distance_mm": round_mm(distance),
                    "nearest": describe(board, &board.pieces[piece as usize]),
                })
            }),
        );
    }
    Ok(out)
}

/// `describe` with a position and a distance.
fn placed(board: &Board, index: u32, distance: f64) -> Value {
    let piece = &board.pieces[index as usize];
    let mut row = describe(board, piece);
    row["at"] = xy(piece.shape.anchor());
    row["distance_mm"] = json!(round_mm(distance));
    row
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Distance {
    a: Target,
    b: Target,
    /// `same` (default), `adjacent` or `any`.
    #[serde(default)]
    layers: Option<String>,
}

fn distance(board: &Board, request: &Value) -> Result<Value, LayoutError> {
    let request: Distance = parse(request)?;
    let name = request.layers.as_deref().unwrap_or("same");
    let relation = match name {
        "same" => LayerRelation::Same,
        "adjacent" => LayerRelation::Adjacent,
        "any" => LayerRelation::Any,
        other => {
            return Err(LayoutError::request(
                "invalid-request",
                format!("layers takes same, adjacent or any; not {other:?}"),
            ));
        }
    };
    let (first, second) = (select(board, &request.a)?, select(board, &request.b)?);
    if first.pieces.iter().any(|i| second.pieces.contains(i)) {
        return Err(LayoutError::request(
            "overlapping-targets",
            "a and b share copper, so their distance is 0",
        ));
    }
    let found = closest(
        &Side::new(board, &first.pieces, &first.points),
        &Side::new(board, &second.pieces, &second.points),
        relation,
    );
    let mut out = json!({
        "schema": "prism.layout.geometry.a0", "op": "distance",
        "a": first.label, "b": second.label, "layers": name,
    });
    let Some(found) = found else {
        out["distance_mm"] = Value::Null;
        out["note"] = json!("no copper of a and b is on such a pair of layers");
        return Ok(out);
    };
    let piece = |i: Option<u32>| i.map(|i| &board.pieces[i as usize]);
    out["distance_mm"] = json!(round_mm(found.gap.distance));
    out["point_a"] = xy(found.gap.a);
    out["point_b"] = xy(found.gap.b);
    out["layer_a"] = json!(piece(found.a).map(|p| board.layer(p.slice)));
    out["layer_b"] = json!(piece(found.b).map(|p| board.layer(p.slice)));
    out["binding_a"] = json!(piece(found.a).map(|p| describe(board, p)));
    out["binding_b"] = json!(piece(found.b).map(|p| describe(board, p)));
    out["mark"] = json!({
        "segment": [xy(found.gap.a), xy(found.gap.b)],
        "label": format!("{} mm", round_to(found.gap.distance, 3)),
    });
    Ok(out)
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct At {
    point: [f64; 2],
    #[serde(default = "all_layers")]
    layers: Layers,
}

fn at(board: &Board, request: &Value) -> Result<Value, LayoutError> {
    let request: At = parse(request)?;
    let point = Pt::new(request.point[0], request.point[1]);
    let window = BBox::around(point, 0.0);
    let mut hits = Vec::new();
    for slice in request.layers.resolve(board)? {
        for index in board.near(slice, &window) {
            let piece = &board.pieces[index as usize];
            if piece.shape.covers(point) {
                hits.push(describe(board, piece));
            }
        }
    }
    let holes: Vec<Value> = board
        .barrels
        .iter()
        .filter(|b| b.drill.covers(point))
        .map(|b| barrel_json(board, b))
        .collect();
    Ok(json!({
        "schema": "prism.layout.geometry.a0", "op": "at", "point": xy(point),
        "copper": hits, "holes": holes,
    }))
}

fn barrel_json(board: &Board, barrel: &Barrel) -> Value {
    json!({
        "kind": if barrel.via { "via" } else { "pad_hole" },
        "net": board.net_name(barrel.net), "at": xy(barrel.center),
        "drill_mm": round_mm(barrel.drill_mm()), "plated": barrel.plated,
        "span": [board.layer(barrel.first), board.layer(barrel.last)],
        "op_index": barrel.op,
    })
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Vias {
    #[serde(default)]
    around: Option<Target>,
    /// `[x, y, width, height]`, instead of `around`.
    #[serde(default)]
    region: Option<[f64; 4]>,
    #[serde(default)]
    radius: f64,
    /// Only `net` is grouped by; accepted so that a request can say so.
    #[serde(default)]
    group_by: Option<String>,
    #[serde(default = "default_limit")]
    limit: usize,
}

fn vias(board: &Board, request: &Value) -> Result<Value, LayoutError> {
    let request: Vias = parse(request)?;
    if request.group_by.as_deref().is_some_and(|g| g != "net") {
        return Err(LayoutError::request("invalid-request", "groupBy takes net"));
    }
    let radius = radius_of(request.radius)?;
    let shapes: Vec<Shape> = match (&request.around, request.region) {
        (Some(target), None) => select(board, target)?
            .shapes(board)
            .into_iter()
            .map(|(s, _)| s)
            .collect(),
        (None, Some([x, y, w, h])) => vec![crate::board::load::rectangle_shape(&BBox::from_xywh(
            x, y, w, h,
        ))],
        _ => {
            return Err(LayoutError::request(
                "invalid-request",
                "vias takes either around or region",
            ));
        }
    };
    let extents: Vec<BBox> = shapes.iter().map(|s| s.bbox().grown(radius)).collect();
    let mut lands: BTreeMap<&str, f64> = BTreeMap::new();
    for piece in board.pieces.iter().filter(|p| p.kind == Kind::Via) {
        let size = lands.entry(&piece.uid).or_insert(0.0);
        *size = size.max(piece.shape.radius * 2.0);
    }
    let mut groups: BTreeMap<usize, Vec<&Barrel>> = BTreeMap::new();
    for barrel in board.barrels.iter().filter(|b| b.via) {
        let near = shapes.iter().zip(&extents).any(|(shape, extent)| {
            extent.intersects(&barrel.drill.bbox()) && shape.gap(&barrel.drill, radius).is_some()
        });
        if near {
            groups.entry(barrel.net).or_default().push(barrel);
        }
    }
    let total: usize = groups.values().map(Vec::len).sum();
    let mut rows: Vec<(usize, Value)> = groups
        .iter()
        .map(|(net, list)| {
            let mut spans: BTreeMap<String, usize> = BTreeMap::new();
            let mut sizes: BTreeMap<String, usize> = BTreeMap::new();
            for barrel in list {
                let span = format!("{}-{}", board.layer(barrel.first), board.layer(barrel.last));
                *spans.entry(span).or_default() += 1;
                let land = lands.get(barrel.uid.as_str()).copied().unwrap_or(0.0);
                let size = format!("{}/{}", round_mm(land), round_mm(barrel.drill_mm()));
                *sizes.entry(size).or_default() += 1;
            }
            let at: Vec<Value> = list
                .iter()
                .take(request.limit)
                .map(|b| xy(b.center))
                .collect();
            let row = json!({
                "net": board.net_name(*net), "role": board.nets[*net].role.as_str(),
                "count": list.len(), "size_drill_mm": sizes, "spans": spans, "at": at,
            });
            (list.len(), row)
        })
        .collect();
    rows.sort_by_key(|(count, _)| std::cmp::Reverse(*count));
    Ok(json!({
        "schema": "prism.layout.geometry.a0", "op": "vias", "total": total,
        "nets": rows.into_iter().map(|(_, r)| r).collect::<Vec<_>>(),
    }))
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Area {
    net: String,
    #[serde(default = "all_layers")]
    layers: Layers,
}

fn area(board: &Board, request: &Value) -> Result<Value, LayoutError> {
    let request: Area = parse(request)?;
    let layers = request.layers.resolve(board)?;
    let mut rows = Vec::new();
    for net in super::nets_matching(board, &[request.net])? {
        let mut total = 0.0;
        let mut per_layer = serde_json::Map::new();
        for &slice in &layers {
            let pieces = board.net_pieces[net]
                .iter()
                .map(|i| &board.pieces[*i as usize])
                .filter(|p| p.slice == slice);
            let shapes: Vec<&Shape> = pieces.map(|p| &p.shape).collect();
            if shapes.is_empty() {
                continue;
            }
            let copper = poly::area(&poly::union_shapes(shapes));
            total += copper;
            per_layer.insert(board.layer(slice).to_owned(), json!(round_to(copper, 4)));
        }
        rows.push(json!({
            "net": board.net_name(net), "per_layer_mm2": per_layer,
            "total_mm2": round_to(total, 4),
        }));
    }
    Ok(json!({"schema": "prism.layout.geometry.a0", "op": "area", "nets": rows}))
}

/// Run `geometry`: the op named by `op`.
pub fn run(board: &Board, request: &Value) -> Result<Value, LayoutError> {
    let mut fields = request.as_object().cloned().unwrap_or_default();
    let op = fields.remove("op");
    let fields = Value::Object(fields);
    match op.as_ref().and_then(Value::as_str).unwrap_or_default() {
        "near" => near(board, &fields),
        "distance" => distance(board, &fields),
        "at" => at(board, &fields),
        "vias" => vias(board, &fields),
        "nearest" => nearest::run(board, &fields),
        "area" => area(board, &fields),
        "coupling" => coupling::run(board, &fields),
        _ => Err(LayoutError::request(
            "invalid-request",
            "op takes near, distance, at, vias, nearest, area or coupling",
        )),
    }
}
