//! Streaming SVG renderer for both Design Comparison overlays and the
//! single-revision Fabrication Viewer.
//!
//! In view mode, clear-polarity mask detection, palette colouring, and the
//! responsive minimum-stroke CSS ladder are all emitted in a single streaming
//! pass without post-hoc regex scans over multi-MB SVGs.

use std::f64::consts::PI;
use std::fmt::Write as _;

use crate::types::{
    Aperture, ApertureShape, Bounds, GerberLayer, MacroPrimitive, OpKind, Sweep, write_svg_number,
};

pub const BASE_COLOUR: &str = "#f85149";
pub const COMPARE_COLOUR: &str = "#3fb950";
pub const RENDER_BACKGROUND: &str = "#0b0f14";

const MASK_ON: &str = "#ffffff";
const MASK_OFF: &str = "#000000";
const MASK_ID: &str = "layer";

const MIN_STROKE_PX: f64 = 1.5;
const LADDER_FROM_PX: f64 = 160.0;
const LADDER_TO_PX: f64 = 30_000.0;
const LADDER_STEP: f64 = 1.2;
const ARC_SEGMENT_RADIANS: f64 = PI / 24.0;

#[derive(Clone, Copy)]
struct RenderOptions<'a> {
    colour: &'a str,
    background: &'a str,
    min_stroke: bool,
    min_holes: bool,
}

/// Validate an SVG hex colour string (`#RGB`, `#RRGGBB`, or `#RRGGBBAA`),
/// falling back to a neutral grey on malformed inputs to prevent XML injection.
fn sanitize_colour(raw: &str) -> &str {
    let b = raw.as_bytes();
    let valid =
        matches!(b.len(), 4 | 7 | 9) && b[0] == b'#' && b[1..].iter().all(u8::is_ascii_hexdigit);
    if valid { raw } else { "#afafaf" }
}

/// Draw one parsed layer as SVG in KiCad board coordinates for Design Comparison.
#[must_use]
pub fn render_compare_svg(
    layer: &GerberLayer,
    bounds: Bounds,
    colour: &str,
    background: &str,
) -> String {
    let colour = sanitize_colour(colour);
    let background = sanitize_colour(background);
    let mut out = String::with_capacity(layer.ops.len().saturating_mul(96) + 256);
    write_svg_open(&mut out, bounds);
    write_backdrop_rect(&mut out, bounds, background);
    let opts = RenderOptions {
        colour,
        background,
        min_stroke: false,
        min_holes: false,
    };
    write_ops(&mut out, layer, opts);
    out.push_str("</svg>");
    out
}

/// Draw one parsed layer as SVG for the Fabrication Viewer in a single streaming pass.
#[must_use]
pub fn render_view_svg(layer: &GerberLayer, bounds: Bounds, colour: &str, holes: bool) -> String {
    let colour = sanitize_colour(colour);
    let needs_mask = layer_uses_clear(layer);
    let mut out = String::with_capacity(layer.ops.len().saturating_mul(112) + 2048);
    write_svg_open(&mut out, bounds);
    write_min_stroke_style(&mut out, bounds.2 - bounds.0);

    if needs_mask {
        out.push_str("<defs><mask id=\"");
        out.push_str(MASK_ID);
        out.push_str("\" maskUnits=\"userSpaceOnUse\" ");
        write_box_attrs(&mut out, bounds);
        out.push('>');
        write_backdrop_rect(&mut out, bounds, MASK_OFF);
        let opts = RenderOptions {
            colour: MASK_ON,
            background: MASK_OFF,
            min_stroke: true,
            min_holes: holes,
        };
        write_ops(&mut out, layer, opts);
        out.push_str("</mask></defs><rect ");
        write_box_attrs(&mut out, bounds);
        out.push_str(" fill=\"");
        out.push_str(colour);
        out.push_str("\" mask=\"url(#");
        out.push_str(MASK_ID);
        out.push_str(")\"/>");
    } else {
        let opts = RenderOptions {
            colour,
            background: MASK_OFF,
            min_stroke: true,
            min_holes: holes,
        };
        write_ops(&mut out, layer, opts);
    }

    out.push_str("</svg>");
    out
}

fn write_svg_open(out: &mut String, bounds: Bounds) {
    let (x0, y0, x1, y1) = bounds;
    out.push_str("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"");
    write_svg_number(out, x0);
    out.push(' ');
    write_svg_number(out, y0);
    out.push(' ');
    write_svg_number(out, x1 - x0);
    out.push(' ');
    write_svg_number(out, y1 - y0);
    out.push_str("\" preserveAspectRatio=\"xMidYMid meet\">");
}

fn write_box_attrs(out: &mut String, bounds: Bounds) {
    let (x0, y0, x1, y1) = bounds;
    out.push_str("x=\"");
    write_svg_number(out, x0);
    out.push_str("\" y=\"");
    write_svg_number(out, y0);
    out.push_str("\" width=\"");
    write_svg_number(out, x1 - x0);
    out.push_str("\" height=\"");
    write_svg_number(out, y1 - y0);
    out.push('"');
}

fn write_backdrop_rect(out: &mut String, bounds: Bounds, fill: &str) {
    out.push_str("<rect ");
    write_box_attrs(out, bounds);
    out.push_str(" fill=\"");
    out.push_str(fill);
    out.push_str("\"/>");
}

fn write_min_stroke_style(out: &mut String, extent_mm: f64) {
    out.push_str("<style>");
    let mut width = LADDER_FROM_PX;
    while width <= LADDER_TO_PX {
        let pixel_mm = MIN_STROKE_PX * extent_mm / width;
        let rounded_width = width.round_ties_even() as i64;
        let _ = write!(
            out,
            "@media (min-width:{rounded_width}px){{svg{{--m:{pixel_mm:.6}px}}}}"
        );
        width *= LADDER_STEP;
    }
    out.push_str("</style>");
}

/// Detect whether any rendered element on `layer` will paint with clear polarity
/// (`MASK_OFF`), requiring `<mask>` compositing in view mode.
fn layer_uses_clear(layer: &GerberLayer) -> bool {
    for op in &layer.ops {
        if !op.dark {
            match op.kind {
                OpKind::Flash => {
                    if !op.points.is_empty()
                        && layer
                            .apertures
                            .get(op.aperture.as_ref())
                            .is_some_and(aperture_draws_dark)
                    {
                        return true;
                    }
                }
                OpKind::Region => return true,
                OpKind::Draw | OpKind::Arc | OpKind::RegionEdge => {
                    if op.points.len() >= 2 {
                        return true;
                    }
                }
            }
            continue;
        }
        if op.kind == OpKind::Flash
            && !op.points.is_empty()
            && let Some(aperture) = layer.apertures.get(op.aperture.as_ref())
        {
            if aperture.hole_diameter().is_some() {
                return true;
            }
            if aperture.shape == ApertureShape::Macro
                && macro_has_clear_primitive(&aperture.primitives)
            {
                return true;
            }
        }
    }
    false
}

fn aperture_draws_dark(aperture: &Aperture) -> bool {
    match aperture.shape {
        ApertureShape::Circle
        | ApertureShape::Drill
        | ApertureShape::Rectangle
        | ApertureShape::Obround
        | ApertureShape::Polygon => !aperture.params.is_empty(),
        ApertureShape::Macro => aperture.primitives.iter().any(primitive_draws_dark),
    }
}

fn primitive_draws_dark(prim: &MacroPrimitive) -> bool {
    let v = &prim.values;
    match prim.code {
        1 => v.len() >= 4 && v[0] != 0.0,
        4 => v.len() >= 4 && v[0] != 0.0,
        5 => v.len() >= 5 && v[0] != 0.0,
        20 => v.len() >= 6 && v[0] != 0.0,
        21 | 22 => v.len() >= 5 && v[0] != 0.0,
        6 | 7 => v.len() >= 4,
        _ => false,
    }
}

fn macro_has_clear_primitive(primitives: &[MacroPrimitive]) -> bool {
    primitives.iter().any(|prim| {
        let v = &prim.values;
        match prim.code {
            1 => v.len() >= 4 && v[0] == 0.0,
            4 => v.len() >= 4 && v[0] == 0.0,
            5 => v.len() >= 5 && v[0] == 0.0,
            20 => v.len() >= 6 && v[0] == 0.0,
            21 | 22 => v.len() >= 5 && v[0] == 0.0,
            6 | 7 => v.len() >= 4 && v[3] > 0.0,
            _ => false,
        }
    })
}

fn write_ops(out: &mut String, layer: &GerberLayer, opts: RenderOptions<'_>) {
    let mut arc_buf: Vec<(f64, f64)> = Vec::new();
    for op in &layer.ops {
        let aperture = layer.apertures.get(op.aperture.as_ref());
        let dark = if op.dark {
            opts.colour
        } else {
            opts.background
        };
        let clear = if op.dark {
            opts.background
        } else {
            opts.colour
        };
        match op.kind {
            OpKind::Flash => {
                if let Some(pt) = op.points.first() {
                    write_flash(
                        out,
                        aperture,
                        (pt.x_mm(), pt.y_mm()),
                        dark,
                        clear,
                        op.dark,
                        opts.min_holes,
                    );
                }
            }
            OpKind::Region => {
                write_qpolygon(out, &op.points, dark);
            }
            OpKind::Draw | OpKind::RegionEdge => {
                if op.points.len() >= 2 {
                    let width = stroke_width(aperture);
                    write_qpolyline(out, &op.points, dark, width, opts.min_stroke);
                }
            }
            OpKind::Arc => {
                if op.points.len() >= 2 {
                    arc_buf.clear();
                    let start = (op.points[0].x_mm(), op.points[0].y_mm());
                    let end = (op.points[1].x_mm(), op.points[1].y_mm());
                    let off = op.offset.map_or((0.0, 0.0), |o| (o.x_mm(), o.y_mm()));
                    flatten_arc(start, end, off, op.sweep, &mut arc_buf);
                    let width = stroke_width(aperture);
                    write_fpolyline(out, &arc_buf, dark, width, opts.min_stroke);
                }
            }
        }
    }
}

fn write_flash(
    out: &mut String,
    aperture: Option<&Aperture>,
    pos: (f64, f64),
    dark: &str,
    clear: &str,
    op_dark: bool,
    min_holes: bool,
) {
    let (x, y) = pos;
    let Some(aperture) = aperture else {
        return;
    };
    let params = &aperture.params;
    match aperture.shape {
        ApertureShape::Circle | ApertureShape::Drill => {
            if let Some(&diameter) = params.first() {
                write_circle(out, x, -y, diameter / 2.0, dark, min_holes);
            }
        }
        ApertureShape::Rectangle => {
            if let Some(&w) = params.first() {
                let h = params.get(1).copied().unwrap_or(w);
                write_rect(out, x - w / 2.0, -y - h / 2.0, w, h, None, dark);
            }
        }
        ApertureShape::Obround => {
            if let Some(&w) = params.first() {
                let h = params.get(1).copied().unwrap_or(w);
                write_rect(
                    out,
                    x - w / 2.0,
                    -y - h / 2.0,
                    w,
                    h,
                    Some(w.min(h) / 2.0),
                    dark,
                );
            }
        }
        ApertureShape::Polygon => {
            if let Some(&diameter) = params.first() {
                let vertices = params.get(1).map_or(3, |&v| v as i64);
                let rotation = params.get(2).copied().unwrap_or(0.0);
                let pts = regular_polygon(x, y, diameter, vertices, rotation);
                write_fpolygon(out, &pts, dark);
            }
        }
        ApertureShape::Macro => {
            write_macro_elements(out, &aperture.primitives, x, y, dark, clear, min_holes);
        }
    }
    // RS-274X §4.4.6: standard aperture holes are transparent, never additive.
    // On a clear-polarity (`%LPC*%`) flash, emitting `clear` would invert the hole back to dark copper.
    if op_dark && let Some(hole_d) = aperture.hole_diameter() {
        write_circle(out, x, -y, hole_d / 2.0, clear, false);
    }
}

fn write_macro_elements(
    out: &mut String,
    primitives: &[MacroPrimitive],
    x: f64,
    y: f64,
    dark: &str,
    clear: &str,
    min_holes: bool,
) {
    for prim in primitives {
        write_macro_primitive(out, prim, (x, y), dark, clear, min_holes);
    }
}

fn write_macro_primitive(
    out: &mut String,
    prim: &MacroPrimitive,
    origin: (f64, f64),
    dark: &str,
    clear: &str,
    min_holes: bool,
) {
    let (x, y) = origin;
    let v = &prim.values;
    let exposure = |idx: usize| if v[idx] != 0.0 { dark } else { clear };
    match prim.code {
        1 if v.len() >= 4 => {
            let (cx, cy) = rotate(v[2], v[3], v.get(4).copied().unwrap_or(0.0));
            write_circle(out, x + cx, -(y + cy), v[1] / 2.0, exposure(0), min_holes);
        }
        4 if v.len() >= 4 => write_macro_outline(out, v, origin, exposure(0)),
        5 if v.len() >= 5 => {
            let rot = v.get(5).copied().unwrap_or(0.0);
            let (cx, cy) = rotate(v[2], v[3], rot);
            let pts = regular_polygon(x + cx, y + cy, v[4], v[1] as i64, rot);
            write_fpolygon(out, &pts, exposure(0));
        }
        20 if v.len() >= 6 => {
            let rot = v.get(6).copied().unwrap_or(0.0);
            let s = rotate(v[2], v[3], rot);
            let e = rotate(v[4], v[5], rot);
            write_macro_line(
                out,
                x + s.0,
                -(y + s.1),
                x + e.0,
                -(y + e.1),
                v[1],
                exposure(0),
            );
        }
        21 | 22 if v.len() >= 5 => write_macro_box(out, prim.code, v, origin, exposure(0)),
        6 | 7 if v.len() >= 4 => {
            let rot_idx = if prim.code == 6 { 8 } else { 5 };
            let (cx, cy) = rotate(v[0], v[1], v.get(rot_idx).copied().unwrap_or(0.0));
            write_circle(out, x + cx, -(y + cy), v[2] / 2.0, dark, min_holes);
            if v[3] > 0.0 {
                write_circle(out, x + cx, -(y + cy), v[3] / 2.0, clear, min_holes);
            }
        }
        _ => {}
    }
}

fn write_macro_outline(out: &mut String, v: &[f64], origin: (f64, f64), fill: &str) {
    let rotation = if v.len() % 2 == 1 {
        v[v.len() - 1]
    } else {
        0.0
    };
    let mut pts = Vec::with_capacity(v.len() / 2);
    let mut idx = 2;
    while idx + 1 < v.len() {
        let (px, py) = rotate(v[idx], v[idx + 1], rotation);
        pts.push((origin.0 + px, origin.1 + py));
        idx += 2;
    }
    write_fpolygon(out, &pts, fill);
}

fn write_macro_box(out: &mut String, code: u8, v: &[f64], origin: (f64, f64), fill: &str) {
    let rotation = v.get(5).copied().unwrap_or(0.0);
    let corners = if code == 21 {
        let (hw, hh, cx, cy) = (v[1] / 2.0, v[2] / 2.0, v[3], v[4]);
        [
            (cx - hw, cy - hh),
            (cx + hw, cy - hh),
            (cx + hw, cy + hh),
            (cx - hw, cy + hh),
        ]
    } else {
        let (w, h, lx, ly) = (v[1], v[2], v[3], v[4]);
        [(lx, ly), (lx + w, ly), (lx + w, ly + h), (lx, ly + h)]
    };
    let pts: Vec<(f64, f64)> = corners
        .into_iter()
        .map(|(px, py)| {
            let (rx, ry) = rotate(px, py, rotation);
            (origin.0 + rx, origin.1 + ry)
        })
        .collect();
    write_fpolygon(out, &pts, fill);
}

fn write_circle(out: &mut String, cx: f64, cy: f64, r: f64, fill: &str, min_holes: bool) {
    out.push_str("<circle cx=\"");
    write_svg_number(out, cx);
    out.push_str("\" cy=\"");
    write_svg_number(out, cy);
    out.push_str("\" r=\"");
    write_svg_number(out, r);
    out.push('"');
    if min_holes {
        out.push_str(" style=\"r:max(");
        write_svg_number(out, r);
        out.push_str("px,calc(var(--m,0px)/2))\"");
    }
    out.push_str(" fill=\"");
    out.push_str(fill);
    out.push_str("\"/>");
}

fn write_rect(out: &mut String, x: f64, y: f64, w: f64, h: f64, rx: Option<f64>, fill: &str) {
    out.push_str("<rect x=\"");
    write_svg_number(out, x);
    out.push_str("\" y=\"");
    write_svg_number(out, y);
    out.push_str("\" width=\"");
    write_svg_number(out, w);
    out.push_str("\" height=\"");
    write_svg_number(out, h);
    if let Some(radius) = rx {
        out.push_str("\" rx=\"");
        write_svg_number(out, radius);
    }
    out.push_str("\" fill=\"");
    out.push_str(fill);
    out.push_str("\"/>");
}

fn write_macro_line(
    out: &mut String,
    x1: f64,
    y1: f64,
    x2: f64,
    y2: f64,
    width: f64,
    stroke: &str,
) {
    out.push_str("<line x1=\"");
    write_svg_number(out, x1);
    out.push_str("\" y1=\"");
    write_svg_number(out, y1);
    out.push_str("\" x2=\"");
    write_svg_number(out, x2);
    out.push_str("\" y2=\"");
    write_svg_number(out, y2);
    out.push_str("\" stroke=\"");
    out.push_str(stroke);
    out.push_str("\" stroke-width=\"");
    write_svg_number(out, width);
    out.push_str("\" stroke-linecap=\"butt\"/>");
}

fn write_qpolygon(out: &mut String, points: &[crate::types::QPoint], fill: &str) {
    out.push_str("<polygon points=\"");
    for (idx, pt) in points.iter().enumerate() {
        if idx > 0 {
            out.push(' ');
        }
        write_svg_number(out, pt.x_mm());
        out.push(',');
        write_svg_number(out, -pt.y_mm());
    }
    out.push_str("\" fill=\"");
    out.push_str(fill);
    out.push_str("\"/>");
}

fn write_fpolygon(out: &mut String, points: &[(f64, f64)], fill: &str) {
    out.push_str("<polygon points=\"");
    for (idx, &(x, y)) in points.iter().enumerate() {
        if idx > 0 {
            out.push(' ');
        }
        write_svg_number(out, x);
        out.push(',');
        write_svg_number(out, -y);
    }
    out.push_str("\" fill=\"");
    out.push_str(fill);
    out.push_str("\"/>");
}

fn write_qpolyline(
    out: &mut String,
    points: &[crate::types::QPoint],
    stroke: &str,
    width: f64,
    min_stroke: bool,
) {
    out.push_str("<polyline points=\"");
    for (idx, pt) in points.iter().enumerate() {
        if idx > 0 {
            out.push(' ');
        }
        write_svg_number(out, pt.x_mm());
        out.push(',');
        write_svg_number(out, -pt.y_mm());
    }
    write_polyline_tail(out, stroke, width, min_stroke);
}

fn write_fpolyline(
    out: &mut String,
    points: &[(f64, f64)],
    stroke: &str,
    width: f64,
    min_stroke: bool,
) {
    out.push_str("<polyline points=\"");
    for (idx, &(x, y)) in points.iter().enumerate() {
        if idx > 0 {
            out.push(' ');
        }
        write_svg_number(out, x);
        out.push(',');
        write_svg_number(out, -y);
    }
    write_polyline_tail(out, stroke, width, min_stroke);
}

fn write_polyline_tail(out: &mut String, stroke: &str, width: f64, min_stroke: bool) {
    out.push_str("\" fill=\"none\" stroke=\"");
    out.push_str(stroke);
    out.push_str("\" stroke-width=\"");
    write_svg_number(out, width);
    out.push('"');
    if min_stroke {
        out.push_str(" style=\"stroke-width:max(");
        write_svg_number(out, width);
        out.push_str("px,var(--m,0px))\"");
    }
    out.push_str(" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>");
}

fn stroke_width(aperture: Option<&Aperture>) -> f64 {
    let Some(aperture) = aperture else {
        return 0.0;
    };
    if matches!(aperture.shape, ApertureShape::Circle | ApertureShape::Drill)
        && let Some(&d) = aperture.params.first()
    {
        return d;
    }
    if let Some(&first) = aperture.params.first() {
        let second = aperture.params.get(1).copied().unwrap_or(first);
        return first.min(second);
    }
    aperture.half_extent.0.max(aperture.half_extent.1) * 2.0
}

fn rotate(x: f64, y: f64, degrees: f64) -> (f64, f64) {
    if degrees == 0.0 {
        return (x, y);
    }
    let rad = degrees.to_radians();
    let (sin, cos) = rad.sin_cos();
    (x * cos - y * sin, x * sin + y * cos)
}

fn regular_polygon(
    cx: f64,
    cy: f64,
    diameter: f64,
    vertices: i64,
    rotation: f64,
) -> Vec<(f64, f64)> {
    let radius = diameter / 2.0;
    let count = vertices.clamp(3, 64) as usize;
    let base_rad = rotation.to_radians();
    let step = 2.0 * PI / (count as f64);
    (0..count)
        .map(|idx| {
            let angle = base_rad + step * (idx as f64);
            let (sin, cos) = angle.sin_cos();
            (cx + radius * cos, cy + radius * sin)
        })
        .collect()
}

fn flatten_arc(
    start: (f64, f64),
    end: (f64, f64),
    offset: (f64, f64),
    sweep: Option<Sweep>,
    out: &mut Vec<(f64, f64)>,
) {
    let cx = start.0 + offset.0;
    let cy = start.1 + offset.1;
    let radius = (start.0 - cx).hypot(start.1 - cy);
    if radius <= 0.0 {
        out.push(start);
        out.push(end);
        return;
    }
    let start_angle = (start.1 - cy).atan2(start.0 - cx);
    let end_angle = (end.1 - cy).atan2(end.0 - cx);
    let mut span = end_angle - start_angle;
    if sweep == Some(Sweep::Cw) {
        while span > 0.0 {
            span -= 2.0 * PI;
        }
        if span == 0.0 {
            span = -2.0 * PI;
        }
    } else {
        while span < 0.0 {
            span += 2.0 * PI;
        }
        if span == 0.0 {
            span = 2.0 * PI;
        }
    }
    let steps = ((span.abs() / ARC_SEGMENT_RADIANS) as usize + 1).max(2);
    out.reserve(steps + 1);
    for idx in 0..=steps {
        let angle = start_angle + span * (idx as f64) / (steps as f64);
        let (sin, cos) = angle.sin_cos();
        out.push((cx + radius * cos, cy + radius * sin));
    }
}
