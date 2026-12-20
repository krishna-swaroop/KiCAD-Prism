//! Byte-level RS-274X Gerber parser.
//!
//! Implements full RS-274X coordinate formats (`L`/`T` zero suppression,
//! `A`/`I` absolute/incremental, independent X/Y formats), single- (`G74`) and
//! multi-quadrant (`G75`) arc center resolution, multi-contour & arc-bearing
//! `G36`/`G37` regions, step-and-repeat (`%SR...%`) blocks, and aperture macro
//! local variables, unit scaling, and origin rotations.

use std::collections::HashMap;
use std::f64::consts::{FRAC_PI_2, PI};
use std::sync::Arc;

use crate::macro_expr;
use crate::types::{
    Aperture, ApertureShape, GerberLayer, GerberOp, GerberParseError, MacroPrimitive, OpKind,
    QPoint, Sweep,
};

const SCALE_MM: f64 = 1.0;
const SCALE_IN: f64 = 25.4;
const ARC_REGION_SEGMENT_RADIANS: f64 = PI / 24.0;
const MAX_LAYER_OPS: usize = 2_000_000;
const MAX_MACRO_VAR_INDEX: usize = 256;

#[derive(Clone, Copy, PartialEq, Eq)]
enum Interpolation {
    Linear,
    Cw,
    Ccw,
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum QuadrantMode {
    Single,
    Multi,
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum ZeroMode {
    /// `L`: leading zeros omitted (default).
    OmitLeading,
    /// `T`: trailing zeros omitted.
    OmitTrailing,
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum CoordMode {
    Absolute,
    Incremental,
}

#[derive(Clone, Copy)]
struct FormatSpec {
    zero_mode: ZeroMode,
    coord_mode: CoordMode,
    x_int: u32,
    x_dec: u32,
    y_int: u32,
    y_dec: u32,
}

impl Default for FormatSpec {
    fn default() -> Self {
        Self {
            zero_mode: ZeroMode::OmitLeading,
            coord_mode: CoordMode::Absolute,
            x_int: 4,
            x_dec: 6,
            y_int: 4,
            y_dec: 6,
        }
    }
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum DrawOp {
    D01,
    D02,
    D03,
}

#[derive(Clone, Copy)]
struct StepRepeat {
    nx: u32,
    ny: u32,
    dx_mm: f64,
    dy_mm: f64,
}

impl Default for StepRepeat {
    fn default() -> Self {
        Self {
            nx: 1,
            ny: 1,
            dx_mm: 0.0,
            dy_mm: 0.0,
        }
    }
}

impl StepRepeat {
    fn is_active(self) -> bool {
        self.nx > 1 || self.ny > 1
    }
}

/// Parse one RS-274X Gerber layer into normalised board-millimetre operations.
pub fn parse_gerber(text: &str) -> Result<GerberLayer, GerberParseError> {
    let body = strip_comments(text);
    let (directives, stream) = split_extended(&body);

    let (scale, format) = extract_units_and_format(&directives);
    let macros = extract_macros(&directives);
    let mut layer = GerberLayer::default();
    let aperture_by_code = extract_apertures(&directives, &macros, scale, &mut layer);

    let mut state = StreamState::new(scale, format);
    for raw in stream.split('*') {
        let cmd = raw.trim();
        if !cmd.is_empty() {
            state.process_command(cmd, &aperture_by_code, &mut layer);
        }
    }
    state.flush_step_repeat(&mut layer);

    if layer.ops.is_empty() && !text.contains('%') && !text.contains("D0") {
        return Err(GerberParseError::new("no plotted operations found"));
    }
    Ok(layer)
}

/// Strip `G04[^*]*\*` comments in a single linear pass.
fn strip_comments(text: &str) -> String {
    let bytes = text.as_bytes();
    let mut out = String::with_capacity(text.len());
    let mut i = 0;
    let mut seg_start = 0;
    while i + 3 <= bytes.len() {
        if &bytes[i..i + 3] == b"G04"
            && let Some(rel_star) = bytes[i + 3..].iter().position(|&b| b == b'*')
        {
            out.push_str(&text[seg_start..i]);
            i = i + 3 + rel_star + 1;
            seg_start = i;
            continue;
        }
        i += 1;
    }
    out.push_str(&text[seg_start..]);
    out
}

/// Extract `%...%` extended blocks while keeping positional `%LP...%` and `%SR...%` inline.
fn split_extended(body: &str) -> (Vec<&str>, String) {
    let bytes = body.as_bytes();
    let mut directives = Vec::new();
    let mut stream = String::with_capacity(body.len());
    let mut i = 0;
    let mut seg_start = 0;

    while i < bytes.len() {
        if bytes[i] == b'%'
            && let Some(rel_end) = bytes[i + 1..].iter().position(|&b| b == b'%')
            && rel_end > 0
        {
            let dir = &body[i + 1..i + 1 + rel_end];
            stream.push_str(&body[seg_start..i]);
            directives.push(dir);
            for raw_stmt in dir.split('*') {
                let stmt = raw_stmt.trim();
                if stmt.starts_with("LP") || stmt.starts_with("SR") {
                    stream.push('*');
                    stream.push_str(stmt);
                    stream.push('*');
                }
            }
            i = i + 1 + rel_end + 1;
            seg_start = i;
            continue;
        }
        i += 1;
    }
    stream.push_str(&body[seg_start..]);
    (directives, stream)
}

fn extract_units_and_format(directives: &[&str]) -> (f64, FormatSpec) {
    let mut scale = SCALE_MM;
    let mut format = FormatSpec::default();
    for directive in directives {
        for raw in directive.split('*') {
            let stmt = raw.trim();
            if stmt.is_empty() {
                continue;
            }
            if let Some(parsed) = parse_format_spec(stmt) {
                format = parsed;
            } else if let Some(unit) = stmt.strip_prefix("MO")
                && unit.len() >= 2
            {
                if unit[..2].eq_ignore_ascii_case("IN") {
                    scale = SCALE_IN;
                } else if unit[..2].eq_ignore_ascii_case("MM") {
                    scale = SCALE_MM;
                }
            }
        }
    }
    (scale, format)
}

/// Match `^FS(?:L|T)?(?:A|I)?X(\d)(\d)Y(\d)(\d)$`.
fn parse_format_spec(stmt: &str) -> Option<FormatSpec> {
    let b = stmt.as_bytes();
    if b.len() < 8 || &b[..2] != b"FS" {
        return None;
    }
    let mut pos = 2;
    let zero_mode = match b.get(pos) {
        Some(b'L') => {
            pos += 1;
            ZeroMode::OmitLeading
        }
        Some(b'T') => {
            pos += 1;
            ZeroMode::OmitTrailing
        }
        _ => ZeroMode::OmitLeading,
    };
    let coord_mode = match b.get(pos) {
        Some(b'A') => {
            pos += 1;
            CoordMode::Absolute
        }
        Some(b'I') => {
            pos += 1;
            CoordMode::Incremental
        }
        _ => CoordMode::Absolute,
    };
    if pos + 6 != b.len() {
        return None;
    }
    let ok = b[pos] == b'X'
        && b[pos + 1].is_ascii_digit()
        && b[pos + 2].is_ascii_digit()
        && b[pos + 3] == b'Y'
        && b[pos + 4].is_ascii_digit()
        && b[pos + 5].is_ascii_digit();
    if ok {
        Some(FormatSpec {
            zero_mode,
            coord_mode,
            x_int: u32::from(b[pos + 1] - b'0'),
            x_dec: u32::from(b[pos + 2] - b'0'),
            y_int: u32::from(b[pos + 4] - b'0'),
            y_dec: u32::from(b[pos + 5] - b'0'),
        })
    } else {
        None
    }
}

fn extract_macros<'a>(directives: &[&'a str]) -> HashMap<&'a str, &'a str> {
    let mut macros = HashMap::new();
    for directive in directives {
        if let Some(rest) = directive.strip_prefix("AM") {
            let (head, body) = rest.split_once('*').unwrap_or((rest, ""));
            macros.insert(head.trim(), body);
        }
    }
    macros
}

fn extract_apertures(
    directives: &[&str],
    macros: &HashMap<&str, &str>,
    scale: f64,
    layer: &mut GerberLayer,
) -> HashMap<u32, Arc<str>> {
    let mut by_code = HashMap::new();
    for directive in directives {
        let trimmed = directive.trim().trim_end_matches('*');
        let Some((code, shape, raw_params)) = parse_aperture_def(trimmed) else {
            continue;
        };
        let params = parse_aperture_params(raw_params);
        let aperture = build_aperture(shape, &params, macros, scale, layer);
        let key_arc: Arc<str> = Arc::from(aperture.key.as_str());
        layer.apertures.insert(aperture.key.clone(), aperture);
        by_code.insert(code, key_arc);
    }
    by_code
}

/// Match `^ADD(\d+)([^,]+)(?:,(.*))?$`.
fn parse_aperture_def(text: &str) -> Option<(u32, &str, Option<&str>)> {
    let rest = text.strip_prefix("ADD")?;
    let digits_end = rest.bytes().take_while(u8::is_ascii_digit).count();
    if digits_end == 0 {
        return None;
    }
    let code: u32 = rest[..digits_end].parse().ok()?;
    let after_code = &rest[digits_end..];
    if after_code.is_empty() {
        return None;
    }
    let (shape, raw_params) = match after_code.split_once(',') {
        Some((s, p)) => (s, Some(p)),
        None => (after_code, None),
    };
    if shape.is_empty() {
        return None;
    }
    Some((code, shape.trim(), raw_params))
}

fn parse_finite_f64(text: &str) -> Option<f64> {
    text.parse::<f64>().ok().filter(|v| v.is_finite())
}

fn parse_aperture_params(raw_params: Option<&str>) -> Vec<f64> {
    let Some(raw) = raw_params else {
        return Vec::new();
    };
    raw.split('X')
        .filter_map(|tok| {
            let t = tok.trim();
            if t.is_empty() {
                None
            } else {
                Some(parse_finite_f64(t).unwrap_or(0.0))
            }
        })
        .collect()
}

fn build_aperture(
    shape: &str,
    params: &[f64],
    macros: &HashMap<&str, &str>,
    scale: f64,
    layer: &mut GerberLayer,
) -> Aperture {
    let std_shape = match shape {
        "C" => Some(ApertureShape::Circle),
        "R" => Some(ApertureShape::Rectangle),
        "O" => Some(ApertureShape::Obround),
        "P" => Some(ApertureShape::Polygon),
        _ => None,
    };
    if let Some(shape_kind) = std_shape {
        let scaled: Vec<f64> = scale_standard_params(shape_kind, params, scale);
        let half_extent = standard_half_extent(shape_kind, &scaled);
        let key = Aperture::build_key(shape_kind, None, &scaled);
        return Aperture {
            shape: shape_kind,
            params: scaled,
            macro_name: None,
            half_extent,
            approximate: false,
            primitives: Vec::new(),
            key,
        };
    }

    let body = macros.get(shape).copied().unwrap_or("");
    let (mut primitives, approximate) = evaluate_macro_primitives(body, params);
    if (scale - 1.0).abs() > f64::EPSILON {
        for prim in &mut primitives {
            scale_macro_primitive(prim, scale);
        }
    }
    let extent = macro_half_extent(&primitives);
    let scaled_params: Vec<f64> = params
        .iter()
        .map(|&v| {
            let scaled = v * scale;
            if scaled.is_finite() { scaled } else { 0.0 }
        })
        .collect();
    if approximate {
        layer
            .warnings
            .push(format!("aperture macro {shape} extent approximated"));
    }
    let key = Aperture::build_key(ApertureShape::Macro, Some(shape), &scaled_params);
    Aperture {
        shape: ApertureShape::Macro,
        params: scaled_params,
        macro_name: Some(shape.to_owned()),
        half_extent: extent,
        approximate,
        primitives,
        key,
    }
}

/// Scale standard aperture dimensional parameters to mm (leaving Polygon's vertex count and rotation unscaled).
fn scale_standard_params(shape: ApertureShape, params: &[f64], scale: f64) -> Vec<f64> {
    let safe_scale = |v: f64| {
        let s = v * scale;
        if s.is_finite() { s } else { 0.0 }
    };
    if shape != ApertureShape::Polygon {
        return params.iter().map(|&v| safe_scale(v)).collect();
    }
    params
        .iter()
        .enumerate()
        .map(|(idx, &v)| match idx {
            0 | 3 => safe_scale(v), // outer diameter and optional hole diameter
            _ => v,                 // vertex count and rotation degrees
        })
        .collect()
}

/// Scale dimensional coordinates in an evaluated macro primitive from file units into millimetres.
fn scale_macro_primitive(prim: &mut MacroPrimitive, scale: f64) {
    let apply = |val: &mut f64| {
        let scaled = *val * scale;
        *val = if scaled.is_finite() { scaled } else { 0.0 };
    };
    let v = &mut prim.values;
    match prim.code {
        // 1: exposure, diameter, cx, cy [, rot]
        1 => {
            for idx in [1, 2, 3] {
                if let Some(val) = v.get_mut(idx) {
                    apply(val);
                }
            }
        }
        // 4: exposure, n_verts, x0, y0, ..., xn, yn [, rot]
        4 => {
            let end = if v.len() % 2 == 1 {
                v.len().saturating_sub(1)
            } else {
                v.len()
            };
            for val in v.iter_mut().take(end).skip(2) {
                apply(val);
            }
        }
        // 5: exposure, n_verts, cx, cy, diam [, rot]
        5 => {
            for idx in [2, 3, 4] {
                if let Some(val) = v.get_mut(idx) {
                    apply(val);
                }
            }
        }
        // 6: cx, cy, outer_d, ring_thick, gap, max_rings, cross_thick, cross_len [, rot]
        // 7: cx, cy, outer_d, inner_d, gap [, rot]
        6 | 7 => {
            let count = if prim.code == 6 { 8 } else { 5 };
            for idx in 0..count.min(v.len()) {
                if prim.code == 6 && idx == 5 {
                    continue; // max_rings is a count
                }
                apply(&mut v[idx]);
            }
        }
        // 20: exposure, width, x1, y1, x2, y2 [, rot]
        20 => {
            for idx in 1..6.min(v.len()) {
                apply(&mut v[idx]);
            }
        }
        // 21 / 22: exposure, width, height, x, y [, rot]
        21 | 22 => {
            for idx in 1..5.min(v.len()) {
                apply(&mut v[idx]);
            }
        }
        _ => {}
    }
}

fn standard_half_extent(shape: ApertureShape, params: &[f64]) -> (f64, f64) {
    let Some(&first) = params.first() else {
        return (0.0, 0.0);
    };
    match shape {
        ApertureShape::Circle | ApertureShape::Polygon => (first / 2.0, first / 2.0),
        ApertureShape::Rectangle | ApertureShape::Obround => {
            let height = params.get(1).copied().unwrap_or(first);
            (first / 2.0, height / 2.0)
        }
        ApertureShape::Macro | ApertureShape::Drill => (0.0, 0.0),
    }
}

fn evaluate_macro_primitives(body: &str, args: &[f64]) -> (Vec<MacroPrimitive>, bool) {
    let mut vars: Vec<f64> = args.to_vec();
    let mut primitives = Vec::new();
    let mut approximate = false;

    for raw_prim in body.split('*') {
        let trimmed = raw_prim.trim();
        if trimmed.is_empty() {
            continue;
        }
        // Local variable definition inside macro body: `$4=$1/2` (RS-274X §4.5.4).
        if let Some((idx, expr)) = parse_macro_var_assign(trimmed) {
            if idx > MAX_MACRO_VAR_INDEX {
                approximate = true;
                continue;
            }
            if let Some(val) = macro_expr::evaluate(expr, &vars) {
                if vars.len() < idx {
                    vars.resize(idx, 0.0);
                }
                vars[idx - 1] = val;
            } else {
                approximate = true;
            }
            continue;
        }
        let tokens: Vec<&str> = trimmed
            .split(',')
            .map(str::trim)
            .filter(|t| !t.is_empty())
            .collect();
        if tokens.len() < 2 {
            continue;
        }
        let code_str = tokens[0];
        if code_str.starts_with('0') && code_str.len() > 1 {
            continue;
        }
        let mut values = Vec::with_capacity(tokens.len() - 1);
        for token in &tokens[1..] {
            match macro_expr::evaluate(token, &vars) {
                Some(val) => values.push(val),
                None => approximate = true,
            }
        }
        if values.is_empty() {
            continue;
        }
        let parsed_code = match code_str {
            "1" => Some(1),
            "4" => Some(4),
            "5" => Some(5),
            "6" => Some(6),
            "7" => Some(7),
            "20" => Some(20),
            "21" => Some(21),
            "22" => Some(22),
            _ => None,
        };
        match parsed_code {
            Some(code) => primitives.push(MacroPrimitive { code, values }),
            None => approximate = true,
        }
    }
    (primitives, approximate)
}

fn parse_macro_var_assign(stmt: &str) -> Option<(usize, &str)> {
    let rest = stmt.strip_prefix('$')?;
    let (lhs, rhs) = rest.split_once('=')?;
    let digits = lhs.trim();
    if digits.is_empty() || !digits.bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    let idx = match digits.parse::<usize>() {
        Ok(0) | Err(_) => usize::MAX, // Flag as out-of-range so caller sets approximate = true.
        Ok(val) => val,
    };
    Some((idx, rhs.trim()))
}

fn primitive_reach(primitive: &MacroPrimitive) -> f64 {
    let v = &primitive.values;
    match primitive.code {
        1 if v.len() >= 4 => v[2].hypot(v[3]) + v[1] / 2.0,
        21 if v.len() >= 5 => v[3].hypot(v[4]) + v[1].hypot(v[2]) / 2.0,
        22 if v.len() >= 5 => {
            let cx = v[3] + v[1] / 2.0;
            let cy = v[4] + v[2] / 2.0;
            cx.hypot(cy) + v[1].hypot(v[2]) / 2.0
        }
        20 if v.len() >= 6 => {
            let half = v[1] / 2.0;
            (v[2].hypot(v[3]) + half).max(v[4].hypot(v[5]) + half)
        }
        4 if v.len() >= 4 => {
            let mut max_r = 0.0_f64;
            let mut idx = 2;
            while idx + 1 < v.len() {
                max_r = max_r.max(v[idx].hypot(v[idx + 1]));
                idx += 2;
            }
            max_r
        }
        5 if v.len() >= 5 => v[2].hypot(v[3]) + v[4] / 2.0,
        6 | 7 if v.len() >= 3 => v[0].hypot(v[1]) + v[2] / 2.0,
        _ => 0.0,
    }
}

fn macro_half_extent(primitives: &[MacroPrimitive]) -> (f64, f64) {
    let reach = primitives
        .iter()
        .map(primitive_reach)
        .fold(0.0_f64, f64::max);
    (reach, reach)
}

struct StreamState {
    scale: f64,
    format: FormatSpec,
    x_divisor: f64,
    y_divisor: f64,
    empty_aperture: Arc<str>,
    region_aperture: Arc<str>,
    current_aperture: Arc<str>,
    x: f64,
    y: f64,
    cursor: QPoint,
    dark: bool,
    interpolation: Interpolation,
    quadrant: QuadrantMode,
    in_region: bool,
    region_points: Vec<QPoint>,
    modal_op: Option<DrawOp>,
    step_repeat: StepRepeat,
    sr_buffer: Vec<GerberOp>,
    ops_limit_warned: bool,
}

impl StreamState {
    fn new(scale: f64, format: FormatSpec) -> Self {
        let empty: Arc<str> = Arc::from("");
        Self {
            scale,
            format,
            x_divisor: 10_f64.powi(format.x_dec as i32),
            y_divisor: 10_f64.powi(format.y_dec as i32),
            current_aperture: Arc::clone(&empty),
            empty_aperture: empty,
            region_aperture: Arc::from("region"),
            x: 0.0,
            y: 0.0,
            cursor: QPoint { x: 0, y: 0 },
            dark: true,
            interpolation: Interpolation::Linear,
            quadrant: QuadrantMode::Multi,
            in_region: false,
            region_points: Vec::new(),
            modal_op: None,
            step_repeat: StepRepeat::default(),
            sr_buffer: Vec::new(),
            ops_limit_warned: false,
        }
    }

    fn emit_op(&mut self, op: GerberOp, layer: &mut GerberLayer) {
        if self.step_repeat.is_active() {
            if self.sr_buffer.len() < MAX_LAYER_OPS {
                self.sr_buffer.push(op);
            } else if !self.ops_limit_warned {
                self.ops_limit_warned = true;
                layer.warnings.push(format!(
                    "layer exceeded maximum operation limit ({MAX_LAYER_OPS}) and was truncated"
                ));
            }
        } else if layer.ops.len() < MAX_LAYER_OPS {
            layer.ops.push(op);
        } else if !self.ops_limit_warned {
            self.ops_limit_warned = true;
            layer.warnings.push(format!(
                "layer exceeded maximum operation limit ({MAX_LAYER_OPS}) and was truncated"
            ));
        }
    }

    fn flush_step_repeat(&mut self, layer: &mut GerberLayer) {
        if self.sr_buffer.is_empty() {
            return;
        }
        let sr = self.step_repeat;
        let buffered = std::mem::take(&mut self.sr_buffer);
        let nx = sr.nx.max(1);
        let ny = sr.ny.max(1);
        let remaining = MAX_LAYER_OPS.saturating_sub(layer.ops.len());
        let total = nx
            .checked_mul(ny)
            .and_then(|copies| usize::try_from(copies).ok())
            .and_then(|copies| copies.checked_mul(buffered.len()));
        if !sr.dx_mm.is_finite() || !sr.dy_mm.is_finite() || total.is_none_or(|t| t > remaining) {
            layer.warnings.push(format!(
                "step-and-repeat block exceeded maximum operation limit ({MAX_LAYER_OPS}) and was truncated"
            ));
            let take = buffered.len().min(remaining);
            layer.ops.extend(buffered.into_iter().take(take));
            return;
        }
        if let Some(reserve_count) = total {
            layer.ops.reserve(reserve_count);
        }
        for ix in 0..nx {
            let tx = crate::types::quantise_ticks(f64::from(ix) * sr.dx_mm);
            for iy in 0..ny {
                let ty = crate::types::quantise_ticks(f64::from(iy) * sr.dy_mm);
                for op in &buffered {
                    let mut copy = op.clone();
                    if tx != 0 || ty != 0 {
                        for pt in &mut copy.points {
                            pt.x = pt.x.saturating_add(tx);
                            pt.y = pt.y.saturating_add(ty);
                        }
                    }
                    layer.ops.push(copy);
                }
            }
        }
    }

    fn flush_region(&mut self, layer: &mut GerberLayer) {
        if self.region_points.len() >= 2 {
            let pts = std::mem::take(&mut self.region_points);
            self.emit_op(
                GerberOp {
                    kind: OpKind::Region,
                    aperture: Arc::clone(&self.region_aperture),
                    points: pts,
                    dark: self.dark,
                    offset: None,
                    sweep: None,
                },
                layer,
            );
        } else {
            self.region_points.clear();
        }
    }

    fn process_command(
        &mut self,
        cmd: &str,
        aperture_by_code: &HashMap<u32, Arc<str>>,
        layer: &mut GerberLayer,
    ) {
        if self.handle_control(cmd, aperture_by_code, layer) {
            return;
        }
        let body = self.strip_inline_g_code(cmd);
        let parsed = parse_coords_and_d_code(body);
        if !parsed.has_any_coord && parsed.d_op.is_none() {
            return;
        }
        if let Some(raw_x) = parsed.x {
            let mm = decode_gerber_coord(
                raw_x,
                self.format.x_int,
                self.format.x_dec,
                self.x_divisor,
                self.format.zero_mode,
                self.scale,
            );
            if self.format.coord_mode == CoordMode::Incremental {
                self.x += mm;
            } else {
                self.x = mm;
            }
        }
        if let Some(raw_y) = parsed.y {
            let mm = decode_gerber_coord(
                raw_y,
                self.format.y_int,
                self.format.y_dec,
                self.y_divisor,
                self.format.zero_mode,
                self.scale,
            );
            if self.format.coord_mode == CoordMode::Incremental {
                self.y += mm;
            } else {
                self.y = mm;
            }
        }
        let Some(operation) = parsed.d_op.or(self.modal_op) else {
            return;
        };
        self.modal_op = Some(operation);
        let point = QPoint::from_mm(self.x, self.y);
        let oi = parsed.i.map_or(0.0, |raw| {
            decode_gerber_coord(
                raw,
                self.format.x_int,
                self.format.x_dec,
                self.x_divisor,
                self.format.zero_mode,
                self.scale,
            )
        });
        let oj = parsed.j.map_or(0.0, |raw| {
            decode_gerber_coord(
                raw,
                self.format.y_int,
                self.format.y_dec,
                self.y_divisor,
                self.format.zero_mode,
                self.scale,
            )
        });
        self.apply_operation(operation, point, oi, oj, layer);
    }

    fn handle_control(
        &mut self,
        cmd: &str,
        aperture_by_code: &HashMap<u32, Arc<str>>,
        layer: &mut GerberLayer,
    ) -> bool {
        if let Some(digits) = cmd.strip_prefix('D')
            && !digits.is_empty()
            && digits.bytes().all(|b| b.is_ascii_digit())
            && let Ok(code) = digits.parse::<u32>()
            && code >= 10
        {
            self.current_aperture = aperture_by_code
                .get(&code)
                .map_or_else(|| Arc::clone(&self.empty_aperture), Arc::clone);
            return true;
        }
        if let Some(digits) = cmd.strip_prefix("G54D")
            && let Ok(code) = digits.parse::<u32>()
        {
            self.current_aperture = aperture_by_code
                .get(&code)
                .map_or_else(|| Arc::clone(&self.empty_aperture), Arc::clone);
            return true;
        }
        match cmd {
            "G01" | "G1" => self.interpolation = Interpolation::Linear,
            "G02" | "G2" => self.interpolation = Interpolation::Cw,
            "G03" | "G3" => self.interpolation = Interpolation::Ccw,
            "G74" => self.quadrant = QuadrantMode::Single,
            "G75" => self.quadrant = QuadrantMode::Multi,
            "G36" => {
                self.in_region = true;
                self.region_points.clear();
            }
            "G37" => {
                self.flush_region(layer);
                self.in_region = false;
            }
            "M02" | "M0" | "M2" => {
                self.flush_step_repeat(layer);
                self.step_repeat = StepRepeat::default();
            }
            _ if cmd.starts_with("LP") => {
                self.dark = !cmd[2..].starts_with(['C', 'c']);
            }
            _ if cmd.starts_with("SR") => {
                self.flush_step_repeat(layer);
                self.step_repeat = parse_step_repeat(&cmd[2..], self.scale);
            }
            _ => return false,
        }
        true
    }

    /// Match `^G0?([123])(?=[XYIJD])`, update interpolation, and return remainder.
    fn strip_inline_g_code<'a>(&mut self, cmd: &'a str) -> &'a str {
        let b = cmd.as_bytes();
        if b.first() != Some(&b'G') {
            return cmd;
        }
        let mut pos = 1;
        if b.get(pos) == Some(&b'0') {
            pos += 1;
        }
        let interp = match b.get(pos) {
            Some(b'1') => Interpolation::Linear,
            Some(b'2') => Interpolation::Cw,
            Some(b'3') => Interpolation::Ccw,
            _ => return cmd,
        };
        if matches!(b.get(pos + 1), Some(b'X' | b'Y' | b'I' | b'J' | b'D')) {
            self.interpolation = interp;
            &cmd[pos + 1..]
        } else {
            cmd
        }
    }

    fn apply_operation(
        &mut self,
        operation: DrawOp,
        point: QPoint,
        oi: f64,
        oj: f64,
        layer: &mut GerberLayer,
    ) {
        if self.in_region {
            self.apply_region_op(operation, point, oi, oj, layer);
            return;
        }
        match operation {
            DrawOp::D02 => {
                self.cursor = point;
            }
            DrawOp::D03 => {
                self.emit_op(
                    GerberOp {
                        kind: OpKind::Flash,
                        aperture: self.current_aperture.clone(),
                        points: vec![point],
                        dark: self.dark,
                        offset: None,
                        sweep: None,
                    },
                    layer,
                );
                self.cursor = point;
            }
            DrawOp::D01 => {
                if self.interpolation == Interpolation::Linear {
                    self.emit_op(
                        GerberOp {
                            kind: OpKind::Draw,
                            aperture: self.current_aperture.clone(),
                            points: vec![self.cursor, point],
                            dark: self.dark,
                            offset: None,
                            sweep: None,
                        },
                        layer,
                    );
                } else {
                    let sweep = if self.interpolation == Interpolation::Cw {
                        Sweep::Cw
                    } else {
                        Sweep::Ccw
                    };
                    if self.quadrant == QuadrantMode::Single && point == self.cursor {
                        // RS-274X §4.7.2: start == end in G74 single-quadrant mode is a 0-degree arc.
                        self.cursor = point;
                        return;
                    }
                    let (ri, rj) = resolve_arc_offset(
                        self.quadrant,
                        (self.cursor.x_mm(), self.cursor.y_mm()),
                        (point.x_mm(), point.y_mm()),
                        (oi, oj),
                        sweep,
                    );
                    self.emit_op(
                        GerberOp {
                            kind: OpKind::Arc,
                            aperture: self.current_aperture.clone(),
                            points: vec![self.cursor, point],
                            dark: self.dark,
                            offset: Some(QPoint::from_mm(ri, rj)),
                            sweep: Some(sweep),
                        },
                        layer,
                    );
                }
                self.cursor = point;
            }
        }
    }

    fn apply_region_op(
        &mut self,
        operation: DrawOp,
        point: QPoint,
        oi: f64,
        oj: f64,
        layer: &mut GerberLayer,
    ) {
        match operation {
            DrawOp::D02 => {
                // Inside G36..G37, D02 closes any existing contour and starts a new one.
                if self.region_points.len() >= 2 {
                    self.flush_region(layer);
                } else {
                    self.region_points.clear();
                }
                self.region_points.push(point);
            }
            DrawOp::D01 => {
                if self.region_points.is_empty() {
                    self.region_points.push(self.cursor);
                }
                if self.interpolation == Interpolation::Linear {
                    if self.region_points.last().copied() != Some(point) {
                        self.region_points.push(point);
                    }
                } else {
                    let sweep = if self.interpolation == Interpolation::Cw {
                        Sweep::Cw
                    } else {
                        Sweep::Ccw
                    };
                    if self.quadrant == QuadrantMode::Single && point == self.cursor {
                        self.cursor = point;
                        return;
                    }
                    let start = (self.cursor.x_mm(), self.cursor.y_mm());
                    let end = (point.x_mm(), point.y_mm());
                    let (ri, rj) = resolve_arc_offset(self.quadrant, start, end, (oi, oj), sweep);
                    append_flattened_arc(start, end, (ri, rj), sweep, &mut self.region_points);
                }
            }
            DrawOp::D03 => {}
        }
        self.cursor = point;
    }
}

/// Resolve arc center offset `(I, J)` from `start`.
///
/// In `Multi` (`G75`) mode, `(I, J)` are already signed offsets.
/// In `Single` (`G74`) mode, `(I, J)` are unsigned magnitudes; choose among the
/// 4 candidate centers `(start ± |I|, start ± |J|)` the one matching both radii
/// with a valid single-quadrant (`<= 90°`) sweep in `sweep` direction.
fn resolve_arc_offset(
    quadrant: QuadrantMode,
    start: (f64, f64),
    end: (f64, f64),
    raw_offset: (f64, f64),
    sweep: Sweep,
) -> (f64, f64) {
    if quadrant == QuadrantMode::Multi {
        return raw_offset;
    }
    let ai = raw_offset.0.abs();
    let aj = raw_offset.1.abs();
    let candidates = [(ai, aj), (ai, -aj), (-ai, aj), (-ai, -aj)];
    let mut best = raw_offset;
    let mut best_score = f64::INFINITY;

    for (ci, cj) in candidates {
        let cx = start.0 + ci;
        let cy = start.1 + cj;
        let r_start = (start.0 - cx).hypot(start.1 - cy);
        let r_end = (end.0 - cx).hypot(end.1 - cy);
        if r_start <= 0.0 {
            continue;
        }
        let a0 = (start.1 - cy).atan2(start.0 - cx);
        let a1 = (end.1 - cy).atan2(end.0 - cx);
        let span = directed_span(a0, a1, sweep, false);
        let abs_span = span.abs();
        let radius_err = (r_start - r_end).abs();
        // Prefer candidates within a single quadrant (<= pi/2 + small tolerance).
        let quad_penalty = if abs_span <= FRAC_PI_2 + 1e-4 {
            0.0
        } else {
            1e6 + abs_span
        };
        let score = radius_err + quad_penalty;
        if score < best_score {
            best_score = score;
            best = (ci, cj);
        }
    }
    best
}

fn directed_span(start_angle: f64, end_angle: f64, sweep: Sweep, full_on_zero: bool) -> f64 {
    let mut span = end_angle - start_angle;
    match sweep {
        Sweep::Cw => {
            while span > 0.0 {
                span -= 2.0 * PI;
            }
            if full_on_zero && span == 0.0 {
                span = -2.0 * PI;
            }
        }
        Sweep::Ccw => {
            while span < 0.0 {
                span += 2.0 * PI;
            }
            if full_on_zero && span == 0.0 {
                span = 2.0 * PI;
            }
        }
    }
    span
}

fn append_flattened_arc(
    start: (f64, f64),
    end: (f64, f64),
    offset: (f64, f64),
    sweep: Sweep,
    out: &mut Vec<QPoint>,
) {
    let cx = start.0 + offset.0;
    let cy = start.1 + offset.1;
    let radius = (start.0 - cx).hypot(start.1 - cy);
    if radius <= 0.0 {
        let qend = QPoint::from_mm(end.0, end.1);
        if out.last().copied() != Some(qend) {
            out.push(qend);
        }
        return;
    }
    let start_angle = (start.1 - cy).atan2(start.0 - cx);
    let end_angle = (end.1 - cy).atan2(end.0 - cx);
    let span = directed_span(start_angle, end_angle, sweep, true);
    let steps = ((span.abs() / ARC_REGION_SEGMENT_RADIANS) as usize + 1).max(2);
    for idx in 1..=steps {
        let angle = start_angle + span * (idx as f64) / (steps as f64);
        let (sin, cos) = angle.sin_cos();
        let pt = QPoint::from_mm(cx + radius * cos, cy + radius * sin);
        if out.last().copied() != Some(pt) {
            out.push(pt);
        }
    }
}

/// Parse `SR` parameters `X<nx>Y<ny>I<dx>J<dy>` (or empty to reset).
fn parse_step_repeat(rest: &str, scale: f64) -> StepRepeat {
    let trimmed = rest.trim();
    if trimmed.is_empty() {
        return StepRepeat::default();
    }
    let mut sr = StepRepeat::default();
    let b = trimmed.as_bytes();
    let mut i = 0;
    while i < b.len() {
        let tag = b[i];
        if matches!(tag, b'X' | b'Y' | b'I' | b'J') {
            let start = i + 1;
            let mut end = start;
            if matches!(b.get(end), Some(b'+' | b'-')) {
                end += 1;
            }
            while end < b.len() && (b[end].is_ascii_digit() || b[end] == b'.') {
                end += 1;
            }
            if end > start {
                let slice = &trimmed[start..end];
                match tag {
                    b'X' => sr.nx = slice.parse::<u32>().unwrap_or(1).max(1),
                    b'Y' => sr.ny = slice.parse::<u32>().unwrap_or(1).max(1),
                    b'I' => {
                        let v = parse_finite_f64(slice).unwrap_or(0.0) * scale;
                        sr.dx_mm = if v.is_finite() { v } else { 0.0 };
                    }
                    b'J' => {
                        let v = parse_finite_f64(slice).unwrap_or(0.0) * scale;
                        sr.dy_mm = if v.is_finite() { v } else { 0.0 };
                    }
                    _ => {}
                }
                i = end;
                continue;
            }
        }
        i += 1;
    }
    sr
}

struct ParsedCoord<'a> {
    negative: bool,
    digits: &'a str,
}

fn decode_gerber_coord(
    raw: ParsedCoord<'_>,
    int_digits: u32,
    dec_digits: u32,
    divisor: f64,
    zero_mode: ZeroMode,
    scale: f64,
) -> f64 {
    let mut value: i64 = 0;
    for &b in raw.digits.as_bytes() {
        value = value.saturating_mul(10).saturating_add(i64::from(b - b'0'));
    }
    if zero_mode == ZeroMode::OmitTrailing {
        let total = (int_digits + dec_digits) as usize;
        if raw.digits.len() < total {
            let missing = (total - raw.digits.len()).min(18) as u32;
            value = value.saturating_mul(10_i64.saturating_pow(missing));
        }
    }
    let signed = if raw.negative { -value } else { value };
    (signed as f64) / divisor * scale
}

struct ParsedMove<'a> {
    x: Option<ParsedCoord<'a>>,
    y: Option<ParsedCoord<'a>>,
    i: Option<ParsedCoord<'a>>,
    j: Option<ParsedCoord<'a>>,
    has_any_coord: bool,
    d_op: Option<DrawOp>,
}

fn parse_coords_and_d_code(cmd: &str) -> ParsedMove<'_> {
    let b = cmd.as_bytes();
    let mut out = ParsedMove {
        x: None,
        y: None,
        i: None,
        j: None,
        has_any_coord: false,
        d_op: parse_trailing_d_code(b),
    };
    let mut idx = 0;
    while idx < b.len() {
        let axis = b[idx];
        if matches!(axis, b'X' | b'Y' | b'I' | b'J')
            && let Some((coord, next_idx)) = parse_coord_digits(cmd, idx + 1)
        {
            out.has_any_coord = true;
            match axis {
                b'X' => out.x = Some(coord),
                b'Y' => out.y = Some(coord),
                b'I' => out.i = Some(coord),
                b'J' => out.j = Some(coord),
                _ => {}
            }
            idx = next_idx;
            continue;
        }
        idx += 1;
    }
    out
}

fn parse_coord_digits(cmd: &str, start: usize) -> Option<(ParsedCoord<'_>, usize)> {
    let b = cmd.as_bytes();
    let mut pos = start;
    let negative = match b.get(pos) {
        Some(b'-') => {
            pos += 1;
            true
        }
        Some(b'+') => {
            pos += 1;
            false
        }
        _ => false,
    };
    let digits_start = pos;
    while pos < b.len() && b[pos].is_ascii_digit() {
        pos += 1;
    }
    if pos == digits_start {
        return None;
    }
    Some((
        ParsedCoord {
            negative,
            digits: &cmd[digits_start..pos],
        },
        pos,
    ))
}

/// Match `D0?([123])$` at the end of a command.
fn parse_trailing_d_code(b: &[u8]) -> Option<DrawOp> {
    let len = b.len();
    if len >= 2 {
        let last = b[len - 1];
        let op = match last {
            b'1' => Some(DrawOp::D01),
            b'2' => Some(DrawOp::D02),
            b'3' => Some(DrawOp::D03),
            _ => None,
        }?;
        if b[len - 2] == b'D' {
            return Some(op);
        }
        if len >= 3 && b[len - 2] == b'0' && b[len - 3] == b'D' {
            return Some(op);
        }
    }
    None
}
