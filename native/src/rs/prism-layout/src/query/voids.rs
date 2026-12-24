//! `plane-voids`: how whole the reference is under pads or in a region.

use super::plane::{Reference, copper_in};
use super::{Layers, capped, component, nets_matching, parse, xy};
use crate::board::{Board, Piece};
use crate::error::LayoutError;
use crate::geom::shape::{Core, Region, Shape};
use crate::geom::{BBox, poly, round_mm, round_to};
use geo::{MultiPolygon, Polygon};
use serde::Deserialize;
use serde_json::{Value, json};
use std::sync::Arc;

/// Smaller voids are chord error.
const SLIVER_MM2: f64 = 1.0e-4;

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct Under {
    components: Vec<String>,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct Rectangle {
    x: f64,
    y: f64,
    width: f64,
    height: f64,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Request {
    #[serde(default)]
    under: Option<Under>,
    #[serde(default)]
    region: Option<Rectangle>,
    /// `adjacent` (with `under`), `all`, or layer names.
    #[serde(default)]
    layers: Option<Layers>,
    reference: Reference,
    #[serde(default = "default_limit")]
    limit: usize,
}

fn default_limit() -> usize {
    200
}

fn void_json(polygon: &Polygon<f64>) -> Value {
    json!({
        "bbox": poly::bounds(polygon).json(),
        "area_mm2": round_to(poly::polygon_area(polygon), 4),
    })
}

fn real_voids(open: MultiPolygon<f64>) -> Vec<Polygon<f64>> {
    let mut voids: Vec<Polygon<f64>> = open
        .0
        .into_iter()
        .filter(|p| poly::polygon_area(p) > SLIVER_MM2)
        .collect();
    voids.sort_by(|a, b| poly::polygon_area(b).total_cmp(&poly::polygon_area(a)));
    voids
}

fn adjacent(board: &Board, slice: usize) -> Vec<usize> {
    let conductor = &board.conductors[slice];
    [conductor.above, conductor.below]
        .into_iter()
        .flatten()
        .map(|n| n.conductor)
        .collect()
}

fn pad_row(board: &Board, pad: &Piece, slice: usize, reference: &[usize]) -> Value {
    let copper = poly::union_shapes([&pad.shape]);
    let plane = copper_in(board, slice, reference, &pad.bbox.grown(0.01));
    let voids = real_voids(poly::difference(&copper, &plane));
    let open: f64 = voids.iter().map(poly::polygon_area).sum();
    let coverage = 1.0 - open / poly::area(&copper).max(1.0e-12);
    json!({
        "pad": board.pad_name(pad), "net": board.net_name(pad.net),
        "pad_layer": board.layer(pad.slice), "layer": board.layer(slice),
        "at": xy(pad.shape.anchor()),
        "coverage": round_to(coverage.clamp(0.0, 1.0), 4),
        "voids": voids.iter().take(10).map(void_json).collect::<Vec<_>>(),
    })
}

fn under(
    board: &Board,
    parts: &[String],
    layers: Option<&[usize]>,
    reference: &[usize],
) -> Result<Vec<Value>, LayoutError> {
    let mut rows = Vec::new();
    for name in parts {
        let part = &board.components[component(board, name)?];
        for index in &part.pieces {
            let pad = &board.pieces[*index as usize];
            let slices = layers.map_or_else(|| adjacent(board, pad.slice), <[usize]>::to_vec);
            for slice in slices.into_iter().filter(|s| *s != pad.slice) {
                rows.push(pad_row(board, pad, slice, reference));
            }
        }
    }
    Ok(rows)
}

/// The least copper width left between two voids.
fn narrowest_neck(voids: &[Polygon<f64>]) -> Option<Value> {
    let shapes: Vec<(Shape, BBox)> = voids
        .iter()
        .map(|p| {
            let mut rings = vec![poly::ring_points(p.exterior())];
            rings.extend(p.interiors().iter().map(poly::ring_points));
            let shape = Shape {
                core: Core::Region(Arc::new(Region::new(rings))),
                radius: 0.0,
            };
            (shape, poly::bounds(p))
        })
        .collect();
    let mut best = None;
    let mut width = f64::INFINITY;
    for (position, (first, extent)) in shapes.iter().enumerate() {
        for (second, other) in &shapes[position + 1..] {
            if extent.distance(other) >= width {
                continue;
            }
            // Voids that touch leave no copper between them.
            if let Some(gap) = first
                .gap(second, width.min(1.0e6))
                .filter(|g| g.distance > 1.0e-4)
                && gap.distance < width
            {
                width = gap.distance;
                best = Some(gap);
            }
        }
    }
    best.map(|gap| json!({"width_mm": round_mm(gap.distance), "segment": [xy(gap.a), xy(gap.b)]}))
}

fn region_row(board: &Board, window: &BBox, slice: usize, reference: &[usize]) -> Value {
    let whole = MultiPolygon::new(vec![poly::rectangle(window)]);
    // Outside the board there is no plane to perforate.
    let board_part = poly::intersection(&whole, &board.outline);
    let plane = copper_in(board, slice, reference, window);
    let voids = real_voids(poly::difference(&board_part, &plane));
    let open: f64 = voids.iter().map(poly::polygon_area).sum();
    let total = poly::area(&board_part);
    json!({
        "layer": board.layer(slice), "area_mm2": round_to(total, 4),
        "open_fraction": if total > 0.0 { json!(round_to(open / total, 4)) } else { Value::Null },
        "void_count": voids.len(),
        "largest_void": voids.first().map(void_json),
        "narrowest_neck": narrowest_neck(&voids),
    })
}

/// Run `plane-voids`.
pub fn run(board: &Board, request: &Value) -> Result<Value, LayoutError> {
    let request: Request = parse(request)?;
    let reference = nets_matching(board, &request.reference.nets)?;
    let layers = match &request.layers {
        None => None,
        Some(Layers::One(name)) if name == "adjacent" => None,
        Some(layers) => Some(layers.resolve(board)?),
    };
    let names: Vec<&str> = reference.iter().map(|n| board.net_name(*n)).collect();
    let mut out = json!({"schema": "prism.layout.plane_voids.a0", "reference": names});
    match (&request.under, &request.region) {
        (Some(parts), None) => {
            let rows = under(board, &parts.components, layers.as_deref(), &reference)?;
            let (rows, omitted) = capped(rows, request.limit);
            out["pads"] = json!(rows);
            out["pads_omitted"] = json!(omitted);
        }
        (None, Some(r)) => {
            let layers = layers.ok_or_else(|| {
                LayoutError::request(
                    "invalid-request",
                    "a region has no adjacent layer: name layers, or give \"all\"",
                )
            })?;
            let window = BBox::from_xywh(r.x, r.y, r.width, r.height);
            if !(r.width > 0.0 && r.height > 0.0) {
                return Err(LayoutError::request(
                    "invalid-request",
                    "a region has a positive width and height",
                ));
            }
            out["region_mm"] = window.json();
            out["layers"] = layers
                .iter()
                .map(|s| region_row(board, &window, *s, &reference))
                .collect();
        }
        _ => {
            return Err(LayoutError::request(
                "invalid-request",
                "plane-voids takes either under or region",
            ));
        }
    }
    Ok(out)
}
