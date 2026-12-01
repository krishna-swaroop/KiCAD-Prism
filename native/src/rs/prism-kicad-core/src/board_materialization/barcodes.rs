//! KiCad 10 barcodes (`PCB_BARCODE`) as technical and copper graphics.
//!
//! KiCad stores only a barcode's parameters and draws it on load
//! (`PCB_BARCODE::AssembleBarcode`):
//!
//! 1. zint encodes the text; its dark modules are unit squares.
//! 2. The bounding box of the dark modules is stretched to `(size w h)`
//!    and centred on the barcode's position (`rescaleSymbolPoly`).
//! 3. A visible caption, in the stroke font at `text_height` with a pen of
//!    `text_height / 8`, is centred under the symbol 1 mm below it
//!    (`ComputeTextPoly`).
//! 4. A knockout barcode is the bounding box of symbol and caption, grown by
//!    `max(margin, ceil(10% of the smaller side) to 0.1 mm)` on each axis,
//!    with symbol and caption removed.
//! 5. On a back layer the result is mirrored left-right about the position,
//!    then everything is turned by the barcode's angle.
//!
//! Encoding is [`crate::barcode`], a port of the zint release KiCad ships.

use super::emit::Origin;
use super::geometry::{mm, nm64};
use super::graphics::{Drawn, line_to, point, region, swept};
use super::technical::{PlacedGraphic, record_uid, unbound};
use crate::barcode::{BarcodeEcc, BarcodeKind, BarcodeSymbol, encode_barcode};
use crate::newstroke::{NewstrokeLimits, NewstrokeRequest, realize_newstroke_kicad_a0};
use crate::pcb::{PcbBarcode, PcbFootprint, PcbFootprintBarcode};
use crate::text_layout::{TextHorizontalAlignment, TextVerticalAlignment};
use prism_kicad_contracts::generated::materialization_document::{
    Affine2D, BindingSourceKind, Nm, Shape2d,
};

const NM_PER_MM: f64 = 1_000_000.0;
/// The caption's gap under the symbol (`ComputeTextPoly`: 1 mm).
const CAPTION_GAP_NM: i64 = 1_000_000;
/// Knockout margins are rounded up to whole 0.1 mm.
const KNOCKOUT_STEP_NM: i64 = 100_000;
/// KiCad's smallest barcode side (`rescaleSymbolPoly`: 0.01 mm).
const MIN_SIDE_NM: i64 = 10_000;

/// Board and footprint barcodes as placed graphics, one per barcode, on the
/// barcode's own layer.
pub(crate) fn barcode_graphics(
    board: &[PcbBarcode],
    owned: &[PcbFootprintBarcode],
    footprints: &[PcbFootprint],
) -> Vec<PlacedGraphic> {
    let mut out = Vec::new();
    for (position, barcode) in board.iter().enumerate() {
        let uid = record_uid(
            "barcode",
            barcode.uuid.as_deref().unwrap_or_default(),
            position,
        );
        out.push(placed(
            barcode,
            unbound(BindingSourceKind::BoardGraphic, uid),
        ));
    }
    for (position, owned) in owned.iter().enumerate() {
        let barcode = &owned.barcode;
        let uid = record_uid(
            "footprint_barcode",
            barcode.uuid.as_deref().unwrap_or_default(),
            position,
        );
        let mut origin = unbound(BindingSourceKind::FootprintGraphic, uid);
        origin.refdes = footprints
            .get(owned.footprint_index)
            .and_then(|footprint| footprint.reference.clone())
            .filter(|reference| !reference.is_empty());
        out.push(placed(barcode, origin));
    }
    out
}

fn placed(barcode: &PcbBarcode, origin: Origin) -> PlacedGraphic {
    let mut drawn = Drawn::default();
    draw_barcode(barcode, &mut drawn);
    PlacedGraphic {
        layer: barcode.layer.clone(),
        origin,
        affine: barcode_affine(barcode),
        drawn,
        offset_nm: 0,
    }
}

/// Mirror left-right on a back layer, then KiCad's turn by the angle
/// (counter-clockwise on screen), then the position.
fn barcode_affine(barcode: &PcbBarcode) -> Affine2D {
    let (sin, cos) = snapped(barcode.angle.to_radians());
    let mirror = if is_back(&barcode.layer) { -1.0 } else { 1.0 };
    Affine2D {
        m11: cos * mirror,
        m12: sin,
        m21: -sin * mirror,
        m22: cos,
        tx_nm: Nm(super::geometry::nm(barcode.at.x)),
        ty_nm: Nm(super::geometry::nm(barcode.at.y)),
    }
}

fn snapped(angle: f64) -> (f64, f64) {
    let snap = |value: f64| {
        [-1.0, 0.0, 1.0]
            .into_iter()
            .find(|exact| (value - exact).abs() < 1e-12)
            .unwrap_or(value)
    };
    (snap(angle.sin()), snap(angle.cos()))
}

/// `BOARD::IsBackLayer`: every `B.` layer is drawn mirrored.
fn is_back(layer: &str) -> bool {
    layer.starts_with("B.")
}

fn kind_of(name: &str) -> Option<BarcodeKind> {
    match name {
        "code39" => Some(BarcodeKind::Code39),
        "code128" => Some(BarcodeKind::Code128),
        "datamatrix" | "data_matrix" => Some(BarcodeKind::DataMatrix),
        "qr" | "qrcode" => Some(BarcodeKind::QrCode),
        "microqr" | "micro_qr" => Some(BarcodeKind::MicroQrCode),
        _ => None,
    }
}

fn ecc_of(level: Option<&str>) -> BarcodeEcc {
    match level.map(str::to_ascii_uppercase).as_deref() {
        Some("M") => BarcodeEcc::M,
        Some("Q") => BarcodeEcc::Q,
        Some("H") => BarcodeEcc::H,
        _ => BarcodeEcc::L,
    }
}

/// One barcode in its own frame: centred on its position, unturned.
fn draw_barcode(barcode: &PcbBarcode, drawn: &mut Drawn) {
    let Some(symbol) = encoded(barcode, drawn) else {
        return;
    };
    let size = (
        nm64(barcode.width).max(MIN_SIDE_NM),
        nm64(barcode.height).max(MIN_SIDE_NM),
    );
    let mut parts = module_rects(&symbol, size);
    let mut bounds = Bounds::centred(size);
    if barcode.show_text {
        match caption(barcode, size.1) {
            Ok(Some((shapes, text_bounds))) => {
                parts.extend(shapes);
                bounds = bounds.union(text_bounds);
            }
            Ok(None) => {}
            Err(message) => drawn
                .unsupported
                .push(("barcode_text_not_realized", message)),
        }
    }
    if barcode.knockout {
        let (dx, dy) = knockout_margins(barcode, size);
        let grown = bounds.grown(dx, dy);
        drawn.shapes.extend(region(&grown.corners()));
        drawn.cuts.extend(parts);
    } else {
        drawn.shapes.extend(parts);
    }
}

/// The zint symbol, or why KiCad draws nothing for this barcode.
fn encoded(barcode: &PcbBarcode, drawn: &mut Drawn) -> Option<BarcodeSymbol> {
    let Some(kind) = kind_of(&barcode.kind) else {
        let message = format!("barcode type {:?} is not one KiCad reads", barcode.kind);
        drawn.unsupported.push(("barcode_type_unknown", message));
        return None;
    };
    if barcode.text.is_empty() {
        return None;
    }
    if barcode.text.contains("${") {
        drawn.unsupported.push((
            "barcode_text_variables_unresolved",
            format!("barcode text {:?} is encoded as written", barcode.text),
        ));
    }
    match encode_barcode(kind, ecc_of(barcode.ecc_level.as_deref()), &barcode.text) {
        Ok(symbol) => Some(symbol),
        Err(error) => {
            let message = format!("barcode {:?}: {}", barcode.text, error.message);
            drawn.unsupported.push(("barcode_not_encoded", message));
            None
        }
    }
}

/// Axis-aligned bounds in whole nanometres.
#[derive(Clone, Copy, Debug, PartialEq)]
struct Bounds {
    min: (i64, i64),
    max: (i64, i64),
}

impl Bounds {
    fn centred((width, height): (i64, i64)) -> Self {
        let (half_w, half_h) = (width / 2, height / 2);
        Self {
            min: (-half_w, -half_h),
            max: (width - half_w, height - half_h),
        }
    }

    fn union(self, other: Self) -> Self {
        Self {
            min: (self.min.0.min(other.min.0), self.min.1.min(other.min.1)),
            max: (self.max.0.max(other.max.0), self.max.1.max(other.max.1)),
        }
    }

    fn grown(self, dx: i64, dy: i64) -> Self {
        Self {
            min: (self.min.0 - dx, self.min.1 - dy),
            max: (self.max.0 + dx, self.max.1 + dy),
        }
    }

    fn corners(self) -> [[i64; 2]; 4] {
        [
            [self.min.0, self.min.1],
            [self.max.0, self.min.1],
            [self.max.0, self.max.1],
            [self.min.0, self.max.1],
        ]
    }
}

/// Dark-module extent of the symbol in module units: columns, then rows.
fn dark_extent(symbol: &BarcodeSymbol) -> Option<((usize, usize), (usize, usize))> {
    let mut extent: Option<((usize, usize), (usize, usize))> = None;
    for row in 0..symbol.rows() {
        for col in (0..symbol.width()).filter(|&col| symbol.is_dark(row, col)) {
            let ((c0, c1), (r0, r1)) = extent.unwrap_or(((col, col + 1), (row, row + 1)));
            extent = Some((
                (c0.min(col), c1.max(col + 1)),
                (r0.min(row), r1.max(row + 1)),
            ));
        }
    }
    extent
}

/// Every horizontal run of dark modules as one rectangle, the dark extent
/// stretched to `size` and centred. Edges are rounded once from module
/// units, so neighbouring rectangles share them exactly.
fn module_rects(symbol: &BarcodeSymbol, size: (i64, i64)) -> Vec<Shape2d> {
    let Some(((c0, c1), (r0, r1))) = dark_extent(symbol) else {
        return Vec::new();
    };
    let bounds = Bounds::centred(size);
    let edge = |index: usize, start: usize, end: usize, low: i64, span: i64| -> i64 {
        let fraction = (index - start) as f64 / (end - start) as f64;
        low + (fraction * span as f64).round() as i64
    };
    let x = |col: usize| edge(col, c0, c1, bounds.min.0, size.0);
    let y = |row: usize| edge(row, r0, r1, bounds.min.1, size.1);
    let mut rects = Vec::new();
    for row in r0..r1 {
        let mut col = c0;
        while col < c1 {
            if !symbol.is_dark(row, col) {
                col += 1;
                continue;
            }
            let start = col;
            while col < c1 && symbol.is_dark(row, col) {
                col += 1;
            }
            let (left, right, top, bottom) = (x(start), x(col), y(row), y(row + 1));
            rects.extend(region(&[
                [left, top],
                [right, top],
                [right, bottom],
                [left, bottom],
            ]));
        }
    }
    rects
}

/// `ceil(min(w, h) / 10)` rounded up to 0.1 mm, at least the saved margins.
fn knockout_margins(barcode: &PcbBarcode, (width, height): (i64, i64)) -> (i64, i64) {
    let ten_percent = (width.min(height) + 9) / 10;
    let rounded = (ten_percent + KNOCKOUT_STEP_NM - 1) / KNOCKOUT_STEP_NM * KNOCKOUT_STEP_NM;
    (
        nm64(barcode.margins.x).max(rounded),
        nm64(barcode.margins.y).max(rounded),
    )
}

/// The caption's strokes under the symbol, and their bounds.
fn caption(
    barcode: &PcbBarcode,
    symbol_height: i64,
) -> Result<Option<(Vec<Shape2d>, Bounds)>, String> {
    let height = nm64(barcode.text_height).max(1);
    // `GetPenSizeForNormal`: an eighth of the height, at least 1 nm.
    let pen = ((height as f64 / 8.0).round() as i64).max(1);
    let request = NewstrokeRequest {
        text: &barcode.text,
        position_x_mm: 0.0,
        position_y_mm: 0.0,
        size_x_mm: mm(height),
        size_y_mm: mm(height),
        angle_degrees: 0.0,
        horizontal_alignment: TextHorizontalAlignment::Center,
        vertical_alignment: TextVerticalAlignment::Center,
        mirrored: false,
        italic: false,
        bold: false,
        stroke_width_mm: Some(mm(pen)),
    };
    let realized = realize_newstroke_kicad_a0(request, NewstrokeLimits::default())
        .map_err(|cause| format!("barcode caption {:?}: {}", barcode.text, cause.message))?;
    let width = (realized.effective_stroke_width_mm * NM_PER_MM).round() as i64;
    let lines: Vec<Vec<(i64, i64)>> = realized
        .polylines
        .iter()
        .map(|line| {
            line.points
                .iter()
                .map(|p| (nm64(p.x_mm), nm64(p.y_mm)))
                .collect()
        })
        .filter(|points: &Vec<(i64, i64)>| !points.is_empty())
        .collect();
    let Some(ink) = ink_bounds(&lines, width / 2) else {
        return Ok(None);
    };
    // Centred under the symbol, its top 1 mm below the symbol's bottom.
    let symbol_bottom = Bounds::centred((0, symbol_height)).max.1;
    let dx = -(ink.min.0 + ink.max.0) / 2;
    let dy = symbol_bottom - ink.min.1 + CAPTION_GAP_NM;
    let shapes = lines
        .iter()
        .map(|points| stroke(points, (dx, dy), width))
        .collect();
    let placed = Bounds {
        min: (ink.min.0 + dx, ink.min.1 + dy),
        max: (ink.max.0 + dx, ink.max.1 + dy),
    };
    Ok(Some((shapes, placed)))
}

/// Bounds of stroked polylines: their points grown by half the pen.
fn ink_bounds(lines: &[Vec<(i64, i64)>], half_pen: i64) -> Option<Bounds> {
    let mut points = lines.iter().flatten();
    let &(x, y) = points.next()?;
    let mut bounds = Bounds {
        min: (x, y),
        max: (x, y),
    };
    for &(x, y) in points {
        bounds = bounds.union(Bounds {
            min: (x, y),
            max: (x, y),
        });
    }
    Some(bounds.grown(half_pen, half_pen))
}

/// One caption polyline moved by `offset`; a single point is a dot.
fn stroke(points: &[(i64, i64)], (dx, dy): (i64, i64), width: i64) -> Shape2d {
    let moved: Vec<(i64, i64)> = points.iter().map(|&(x, y)| (x + dx, y + dy)).collect();
    let (x, y) = moved[0];
    let mut segments: Vec<_> = moved[1..].iter().map(|&(x, y)| line_to(x, y)).collect();
    if segments.is_empty() {
        // A dot: a zero-length round-capped stroke is a disk of the pen.
        segments.push(line_to(x, y));
    }
    swept(point(x, y), segments, width)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn barcode(layer: &str, angle: f64) -> PcbBarcode {
        PcbBarcode {
            at: crate::pcb::PcbPoint { x: 10.0, y: 20.0 },
            angle,
            layer: layer.to_owned(),
            width: 12.0,
            height: 8.0,
            text: "PRISM".to_owned(),
            text_height: 1.5,
            kind: "qr".to_owned(),
            ecc_level: Some("M".to_owned()),
            locked: false,
            show_text: true,
            knockout: false,
            margins: crate::pcb::PcbPoint { x: 0.0, y: 0.0 },
            uuid: None,
            source_range: 0..0,
        }
    }

    #[test]
    fn knockout_margins_are_a_tenth_of_the_smaller_side_rounded_up_to_a_tenth_of_a_mm() {
        let mut code = barcode("F.SilkS", 0.0);
        code.width = 42.0;
        code.height = 44.0;
        // 4.2 mm, already a multiple of 0.1 mm; saved margins of 1 and 2 mm lose.
        code.margins = crate::pcb::PcbPoint { x: 1.0, y: 2.0 };
        assert_eq!(
            knockout_margins(&code, (42_000_000, 44_000_000)),
            (4_200_000, 4_200_000)
        );
        // 0.123 mm rounds up to 0.2 mm; a 5 mm saved margin wins on x.
        code.margins = crate::pcb::PcbPoint { x: 5.0, y: 0.0 };
        assert_eq!(
            knockout_margins(&code, (1_230_000, 9_000_000)),
            (5_000_000, 200_000)
        );
    }

    #[test]
    fn back_layers_mirror_before_the_turn() {
        let front = barcode_affine(&barcode("F.Cu", 90.0));
        let back = barcode_affine(&barcode("B.Cu", 90.0));
        // KiCad turns +x to -y (up the page) by a quarter turn.
        assert_eq!((front.m11, front.m21), (0.0, -1.0));
        // Mirrored first, +x is -x before the turn, so it ends up at +y.
        assert_eq!((back.m11, back.m21), (0.0, 1.0));
        assert_eq!((back.m12, back.m22), (front.m12, front.m22));
    }
}
