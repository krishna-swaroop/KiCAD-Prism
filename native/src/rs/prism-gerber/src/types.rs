//! Core types, quantization, and formatting helpers shared across parsing,
//! geometric comparison, and SVG rendering.

use std::collections::HashMap;
use std::f64::consts::{FRAC_PI_2, PI, TAU};
use std::fmt::{self, Write as _};
use std::sync::Arc;

/// Coordinate quantum in millimetres (0.1 µm). Matches `fabrication_compare_service._QUANTUM_MM`.
pub const QUANTUM_MM: f64 = 1e-4;

/// Maximum gap (mm) between two changed operation extents to merge into one region.
pub const REGION_MERGE_MM: f64 = 0.5;

/// Ceiling (mm) on any merged difference region's width or height.
pub const MAX_REGION_MM: f64 = 8.0;

/// View rendering version. Matches `fabrication_view_service.RENDER_VERSION`.
pub const RENDER_VERSION: u32 = 5;

/// Error returned when a Gerber file contains no recognizable Gerber syntax or ops.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct GerberParseError {
    pub message: String,
}

impl GerberParseError {
    pub fn new(message: impl Into<String>) -> Self {
        Self {
            message: message.into(),
        }
    }
}

impl fmt::Display for GerberParseError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.message)
    }
}

impl std::error::Error for GerberParseError {}

/// Quantise a coordinate in millimetres to integer `QUANTUM_MM` ticks using
/// round-ties-to-even (matching Python's `round(value / _QUANTUM_MM)`).
#[inline]
#[must_use]
pub fn quantise_ticks(value: f64) -> i64 {
    (value / QUANTUM_MM).round_ties_even() as i64
}

/// Convert quantised ticks back to board millimetres, avoiding `-0.0`.
#[inline]
#[must_use]
pub fn ticks_to_mm(ticks: i64) -> f64 {
    if ticks == 0 {
        0.0
    } else {
        (ticks as f64) * QUANTUM_MM
    }
}

/// Quantise a millimetre value and return it as `f64`.
#[inline]
#[must_use]
pub fn quantise(value: f64) -> f64 {
    ticks_to_mm(quantise_ticks(value))
}

/// Round `value` to `decimals` decimal places using round-ties-to-even (Python `round()`).
#[inline]
#[must_use]
pub fn round_dp(value: f64, decimals: i32) -> f64 {
    let factor = 10_f64.powi(decimals);
    let rounded = (value * factor).round_ties_even() / factor;
    if rounded == 0.0 { 0.0 } else { rounded }
}

/// Format a float matching Python's `f"{value:.6g}"` for canonical aperture keys.
#[must_use]
pub fn format_g6(value: f64) -> String {
    if !value.is_finite() {
        return format!("{value}");
    }
    let value = if value == 0.0 { 0.0 } else { value };
    if value == 0.0 {
        return "0".to_owned();
    }
    let sign = if value < 0.0 { "-" } else { "" };
    let abs = value.abs();
    // Format with 5 decimal digits in scientific notation (6 significant digits total).
    let sci = format!("{abs:.5e}");
    let Some((mantissa, exp_str)) = sci.split_once('e') else {
        return format!("{sign}{abs}");
    };
    let exp: i32 = exp_str.parse().unwrap_or(0);
    if !(-4..6).contains(&exp) {
        let trimmed = trim_decimal(mantissa);
        let exp_sign = if exp >= 0 { "+" } else { "-" };
        let exp_abs = exp.unsigned_abs();
        return format!("{sign}{trimmed}e{exp_sign}{exp_abs:02}");
    }
    // Fixed-point representation with (5 - exp) decimal places.
    let digits: String = mantissa.chars().filter(|&c| c != '.').collect();
    let fixed = place_decimal(&digits, exp);
    format!("{sign}{}", trim_decimal(&fixed))
}

fn place_decimal(digits: &str, exp: i32) -> String {
    if exp < 0 {
        let zeros = (-exp - 1) as usize;
        format!("0.{}{digits}", "0".repeat(zeros))
    } else {
        let int_len = (exp + 1) as usize;
        if int_len >= digits.len() {
            format!("{digits}{}", "0".repeat(int_len - digits.len()))
        } else {
            format!("{}.{}", &digits[..int_len], &digits[int_len..])
        }
    }
}

fn trim_decimal(text: &str) -> &str {
    if text.contains('.') {
        text.trim_end_matches('0').trim_end_matches('.')
    } else {
        text
    }
}

/// Append a formatted SVG coordinate matching `fabrication_compare_service.svg_number`.
pub fn write_svg_number(out: &mut String, value: f64) {
    let clean = if value == 0.0 || value.abs() < 5e-5 {
        0.0
    } else {
        value
    };
    let start = out.len();
    let _ = write!(out, "{clean:.4}");
    let slice = &out[start..];
    if slice.contains('.') {
        let trimmed_len = slice.trim_end_matches('0').trim_end_matches('.').len();
        out.truncate(start + trimmed_len);
    }
    if out.len() == start || &out[start..] == "-0" {
        out.truncate(start);
        out.push('0');
    }
}

/// Format a single SVG coordinate number.
#[must_use]
pub fn svg_number(value: f64) -> String {
    let mut out = String::with_capacity(12);
    write_svg_number(&mut out, value);
    out
}

/// Quantised 2D point stored as integer ticks for exact hashing and comparison.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct QPoint {
    pub x: i64,
    pub y: i64,
}

impl QPoint {
    #[inline]
    #[must_use]
    pub fn from_mm(x: f64, y: f64) -> Self {
        Self {
            x: quantise_ticks(x),
            y: quantise_ticks(y),
        }
    }

    #[inline]
    #[must_use]
    pub fn x_mm(self) -> f64 {
        ticks_to_mm(self.x)
    }

    #[inline]
    #[must_use]
    pub fn y_mm(self) -> f64 {
        ticks_to_mm(self.y)
    }
}

/// Axis-aligned bounding box `(x0, y0, x1, y1)` in millimetres.
pub type Bounds = (f64, f64, f64, f64);

/// Evaluated primitive of an aperture macro instantiation.
#[derive(Debug, Clone, PartialEq)]
pub struct MacroPrimitive {
    pub code: u8,
    pub values: Vec<f64>,
}

/// Aperture shape category.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ApertureShape {
    Circle,
    Rectangle,
    Obround,
    Polygon,
    Macro,
    Drill,
}

impl ApertureShape {
    #[must_use]
    pub fn code(self) -> &'static str {
        match self {
            Self::Circle => "C",
            Self::Rectangle => "R",
            Self::Obround => "O",
            Self::Polygon => "P",
            Self::Macro => "macro",
            Self::Drill => "drill",
        }
    }
}

/// A resolved aperture, independent of D-code numbering.
#[derive(Debug, Clone)]
pub struct Aperture {
    pub shape: ApertureShape,
    pub params: Vec<f64>,
    pub macro_name: Option<String>,
    pub half_extent: (f64, f64),
    pub approximate: bool,
    pub primitives: Vec<MacroPrimitive>,
    pub key: String,
}

impl Aperture {
    #[must_use]
    pub fn build_key(shape: ApertureShape, macro_name: Option<&str>, params: &[f64]) -> String {
        let name = macro_name.unwrap_or_else(|| shape.code());
        let mut key = String::with_capacity(name.len() + 1 + params.len() * 8);
        key.push_str(name);
        key.push(':');
        for (idx, &param) in params.iter().enumerate() {
            if idx > 0 {
                key.push(',');
            }
            key.push_str(&format_g6(param));
        }
        key
    }

    /// Optional circular hole diameter (mm) defined on standard RS-274X apertures (`C`, `R`, `O`, `P`).
    #[must_use]
    pub fn hole_diameter(&self) -> Option<f64> {
        let raw = match self.shape {
            ApertureShape::Circle => self.params.get(1).copied(),
            ApertureShape::Rectangle | ApertureShape::Obround => self.params.get(2).copied(),
            ApertureShape::Polygon => self.params.get(3).copied(),
            ApertureShape::Macro | ApertureShape::Drill => None,
        };
        raw.filter(|&d| d > 0.0)
    }
}

/// Operation kind.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum OpKind {
    Flash,
    Draw,
    Arc,
    Region,
    RegionEdge,
}

/// Arc sweep direction.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Sweep {
    Cw,
    Ccw,
}

/// One plotted element, normalised to board millimetres.
#[derive(Debug, Clone)]
pub struct GerberOp {
    pub kind: OpKind,
    pub aperture: Arc<str>,
    pub points: Vec<QPoint>,
    pub dark: bool,
    pub offset: Option<QPoint>,
    pub sweep: Option<Sweep>,
}

/// Exact axis-aligned bounding box of a circular arc in Gerber millimetres,
/// including start, end, and any cardinal quadrant extrema (`0`, `π/2`, `π`,
/// `3π/2`) swept in `sweep` direction (including full 360° arcs).
#[must_use]
pub fn arc_extrema(
    start: (f64, f64),
    end: (f64, f64),
    offset: (f64, f64),
    sweep: Option<Sweep>,
) -> Bounds {
    let mut min_x = start.0.min(end.0);
    let mut max_x = start.0.max(end.0);
    let mut min_y = start.1.min(end.1);
    let mut max_y = start.1.max(end.1);

    let cx = start.0 + offset.0;
    let cy = start.1 + offset.1;
    let radius = (start.0 - cx).hypot(start.1 - cy);
    if !radius.is_finite() || radius <= 0.0 {
        return (min_x, min_y, max_x, max_y);
    }

    let start_angle = (start.1 - cy).atan2(start.0 - cx);
    let end_angle = (end.1 - cy).atan2(end.0 - cx);
    let mut span = end_angle - start_angle;
    if sweep == Some(Sweep::Cw) {
        while span > 0.0 {
            span -= TAU;
        }
        if span == 0.0 {
            span = -TAU;
        }
    } else {
        while span < 0.0 {
            span += TAU;
        }
        if span == 0.0 {
            span = TAU;
        }
    }

    let full_circle = span.abs() >= TAU;
    let cardinals = [
        (0.0, 1.0, 0.0),
        (FRAC_PI_2, 0.0, 1.0),
        (PI, -1.0, 0.0),
        (3.0 * FRAC_PI_2, 0.0, -1.0),
    ];
    for (angle, dx, dy) in cardinals {
        let swept = if full_circle {
            true
        } else if sweep == Some(Sweep::Cw) {
            (start_angle - angle).rem_euclid(TAU) <= -span
        } else {
            (angle - start_angle).rem_euclid(TAU) <= span
        };
        if swept {
            let px = cx + radius * dx;
            let py = cy + radius * dy;
            min_x = min_x.min(px);
            max_x = max_x.max(px);
            min_y = min_y.min(py);
            max_y = max_y.max(py);
        }
    }

    (min_x, min_y, max_x, max_y)
}

impl GerberOp {
    #[must_use]
    pub fn bounds(&self, half_extent: (f64, f64)) -> Bounds {
        let mut min_x = f64::INFINITY;
        let mut min_y = f64::INFINITY;
        let mut max_x = f64::NEG_INFINITY;
        let mut max_y = f64::NEG_INFINITY;
        for pt in &self.points {
            let x = pt.x_mm();
            let y = pt.y_mm();
            if x < min_x {
                min_x = x;
            }
            if x > max_x {
                max_x = x;
            }
            if y < min_y {
                min_y = y;
            }
            if y > max_y {
                max_y = y;
            }
        }
        if self.kind == OpKind::Arc
            && self.points.len() >= 2
            && let Some(off) = self.offset
        {
            let start = (self.points[0].x_mm(), self.points[0].y_mm());
            let end = (self.points[1].x_mm(), self.points[1].y_mm());
            let (ax0, ay0, ax1, ay1) =
                arc_extrema(start, end, (off.x_mm(), off.y_mm()), self.sweep);
            min_x = min_x.min(ax0);
            min_y = min_y.min(ay0);
            max_x = max_x.max(ax1);
            max_y = max_y.max(ay1);
        }
        (
            min_x - half_extent.0,
            min_y - half_extent.1,
            max_x + half_extent.0,
            max_y + half_extent.1,
        )
    }
}

/// A parsed Gerber or Excellon layer.
#[derive(Debug, Clone, Default)]
pub struct GerberLayer {
    pub ops: Vec<GerberOp>,
    pub apertures: HashMap<String, Aperture>,
    pub warnings: Vec<String>,
}

impl GerberLayer {
    #[must_use]
    pub fn half_extent(&self, aperture_key: &str) -> (f64, f64) {
        self.apertures
            .get(aperture_key)
            .map_or((0.0, 0.0), |aperture| aperture.half_extent)
    }

    #[must_use]
    pub fn bounds(&self) -> Option<Bounds> {
        let mut extent: Option<Bounds> = None;
        for op in &self.ops {
            if op.points.is_empty() {
                continue;
            }
            let b = op.bounds(self.half_extent(&op.aperture));
            extent = Some(match extent {
                None => b,
                Some((x0, y0, x1, y1)) => (x0.min(b.0), y0.min(b.1), x1.max(b.2), y1.max(b.3)),
            });
        }
        extent
    }
}

/// File grammar kind.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum LayerKind {
    Gerber,
    Excellon,
}

impl LayerKind {
    #[must_use]
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Gerber => "gerber",
            Self::Excellon => "excellon",
        }
    }
}

/// One discovered fabrication file prior to parsing.
#[derive(Debug, Clone)]
pub struct FabricationLayer {
    pub function: String,
    pub name: String,
    pub filename: String,
    pub text: String,
    pub kind: LayerKind,
}

/// Replace any non-filename-safe character run with `_`. Matches `fabrication_compare_service.safe_name`.
#[must_use]
pub fn safe_name(name: &str) -> String {
    let mut out = String::with_capacity(name.len());
    let mut in_bad = false;
    for ch in name.chars() {
        let ok = ch.is_ascii_alphanumeric() || matches!(ch, '.' | '_' | '-');
        if ok {
            out.push(ch);
            in_bad = false;
        } else if !in_bad {
            out.push('_');
            in_bad = true;
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn format_g6_matches_python() {
        assert_eq!(format_g6(0.0), "0");
        assert_eq!(format_g6(-0.0), "0");
        assert_eq!(format_g6(0.25), "0.25");
        assert_eq!(format_g6(0.3), "0.3");
        assert_eq!(format_g6(1.0), "1");
        assert_eq!(format_g6(100_000.0), "100000");
        assert_eq!(format_g6(1_000_000.0), "1e+06");
        assert_eq!(format_g6(1e-5), "1e-05");
        assert_eq!(format_g6(1e-4), "0.0001");
        assert_eq!(format_g6(12.34567), "12.3457");
    }

    #[test]
    fn svg_number_formats_cleanly() {
        assert_eq!(svg_number(0.0), "0");
        assert_eq!(svg_number(-0.0), "0");
        assert_eq!(svg_number(0.25), "0.25");
        assert_eq!(svg_number(10.0), "10");
        assert_eq!(svg_number(-5.125), "-5.125");
        assert_eq!(svg_number(-1e-6), "0");
    }
}
