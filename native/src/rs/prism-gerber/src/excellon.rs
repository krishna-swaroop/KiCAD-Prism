//! Byte-level Excellon NC drill parser.
//!
//! Supports `METRIC`/`INCH` and `M71`/`M72` unit switching, `TZ` (leading zeros
//! suppressed) vs `LZ` (trailing zeros suppressed) zero suppression, explicit
//! format specifications (`000.000`, `;FILE_FORMAT=m:n`), `G85` canned slots,
//! and `G00`/`M15`/`G01`/`M16` routed slots without emitting phantom holes on
//! `G00` rapid positioning moves.

use std::collections::HashMap;
use std::sync::Arc;

use crate::types::{Aperture, ApertureShape, GerberLayer, GerberOp, OpKind, QPoint, round_dp};

#[derive(Clone, Copy, PartialEq, Eq)]
enum ZeroSuppression {
    /// `TZ`: trailing zeros kept, leading zeros suppressed (default).
    KeepTrailing,
    /// `LZ`: leading zeros kept, trailing zeros suppressed.
    KeepLeading,
}

/// Parse an Excellon NC drill file into the shared `GerberLayer` model.
#[must_use]
pub fn parse_excellon(text: &str) -> GerberLayer {
    let mut layer = GerberLayer::default();
    let mut state = ExcellonState::default();

    for raw in text.lines() {
        let line = raw.trim();
        if line.is_empty() {
            continue;
        }
        if line.starts_with(';') {
            state.parse_comment(line);
            continue;
        }
        if matches!(line, "M30" | "M00") {
            break;
        }
        if state.handle_header_or_mode(line, &mut layer) {
            continue;
        }
        if state.in_header {
            state.parse_tool_definition(line, &mut layer);
            continue;
        }
        state.parse_body_line(line, &mut layer);
    }
    layer
}

struct ExcellonState {
    scale: f64,
    int_digits: u32,
    dec_digits: u32,
    has_explicit_format: bool,
    zero_mode: ZeroSuppression,
    tools: HashMap<u32, Arc<str>>,
    empty_tool: Arc<str>,
    pending_function: String,
    current_tool: Arc<str>,
    in_header: bool,
    x: f64,
    y: f64,
    cursor: QPoint,
    routing: bool,
}

impl Default for ExcellonState {
    fn default() -> Self {
        let empty: Arc<str> = Arc::from("");
        Self {
            scale: 1.0,
            int_digits: 3,
            dec_digits: 3,
            has_explicit_format: false,
            zero_mode: ZeroSuppression::KeepTrailing,
            tools: HashMap::new(),
            current_tool: Arc::clone(&empty),
            empty_tool: empty,
            pending_function: String::new(),
            in_header: true,
            x: 0.0,
            y: 0.0,
            cursor: QPoint { x: 0, y: 0 },
            routing: false,
        }
    }
}

impl ExcellonState {
    fn parse_comment(&mut self, line: &str) {
        if let Some(idx) = line.find("TA.AperFunction,") {
            self.pending_function = line[idx + "TA.AperFunction,".len()..].trim().to_owned();
        }
        // Support `;FILE_FORMAT=3:3` or `;FORMAT={3:3/...}` header comments.
        if let Some(idx) = line.find("FILE_FORMAT=") {
            let rest = &line[idx + "FILE_FORMAT=".len()..];
            if let Some((i, d)) = parse_colon_format(rest) {
                self.int_digits = i;
                self.dec_digits = d;
                self.has_explicit_format = true;
            }
        }
    }

    fn handle_header_or_mode(&mut self, line: &str, layer: &mut GerberLayer) -> bool {
        match line {
            "M48" | "FMAT,2" | "G90" => return true,
            "G05" => {
                self.routing = false;
                return true;
            }
            "M71" => {
                let unit_changed = (self.scale - 1.0).abs() > f64::EPSILON;
                self.scale = 1.0;
                if !self.has_explicit_format && unit_changed {
                    self.int_digits = 3;
                    self.dec_digits = 3;
                }
                return true;
            }
            "M72" => {
                let unit_changed = (self.scale - 25.4).abs() > f64::EPSILON;
                self.scale = 25.4;
                if !self.has_explicit_format && unit_changed {
                    self.int_digits = 2;
                    self.dec_digits = 4;
                }
                return true;
            }
            "G91" => {
                layer
                    .warnings
                    .push("incremental drill coordinates are not supported".to_owned());
                return true;
            }
            "%" => {
                self.in_header = false;
                return true;
            }
            "M15" => {
                self.routing = true;
                return true;
            }
            "M16" | "M17" => {
                self.routing = false;
                return true;
            }
            _ => {}
        }
        if line.starts_with("METRIC") || line.starts_with("INCH") {
            let is_inch = line.starts_with("INCH");
            self.scale = if is_inch { 25.4 } else { 1.0 };
            if !self.has_explicit_format {
                self.int_digits = if is_inch { 2 } else { 3 };
                self.dec_digits = if is_inch { 4 } else { 3 };
            }
            for part in line.split(',').skip(1) {
                let tok = part.trim();
                if tok.eq_ignore_ascii_case("LZ") {
                    self.zero_mode = ZeroSuppression::KeepLeading;
                } else if tok.eq_ignore_ascii_case("TZ") {
                    self.zero_mode = ZeroSuppression::KeepTrailing;
                } else if let Some((i, d)) = parse_zero_template(tok) {
                    self.int_digits = i;
                    self.dec_digits = d;
                    self.has_explicit_format = true;
                }
            }
            return true;
        }
        false
    }

    fn parse_tool_definition(&mut self, line: &str, layer: &mut GerberLayer) -> Option<Arc<str>> {
        let (code, diameter) = match_tool_def(line)?;
        let size = diameter * self.scale;
        if !size.is_finite() {
            return None;
        }
        let function = if self.pending_function.is_empty() {
            "Drill".to_owned()
        } else {
            std::mem::take(&mut self.pending_function)
        };
        let params = vec![round_dp(size, 6)];
        let key = Aperture::build_key(ApertureShape::Drill, Some(&function), &params);
        let aperture = Aperture {
            shape: ApertureShape::Drill,
            params,
            macro_name: Some(function),
            half_extent: (size / 2.0, size / 2.0),
            approximate: false,
            primitives: Vec::new(),
            key: key.clone(),
        };
        let key_arc: Arc<str> = Arc::from(key.as_str());
        layer.apertures.insert(key, aperture);
        self.tools.insert(code, Arc::clone(&key_arc));
        Some(key_arc)
    }

    fn parse_body_line(&mut self, line: &str, layer: &mut GerberLayer) {
        if let Some(key_arc) = self.parse_tool_definition(line, layer) {
            self.current_tool = key_arc;
            return;
        }
        if let Some(digits) = line.strip_prefix('T')
            && !digits.is_empty()
            && digits.bytes().all(|b| b.is_ascii_digit())
            && let Ok(code) = digits.parse::<u32>()
        {
            self.current_tool = self
                .tools
                .get(&code)
                .map_or_else(|| Arc::clone(&self.empty_tool), Arc::clone);
            return;
        }
        let (is_rapid_move, cleared_routing, body) = strip_motion_prefix(line);
        if cleared_routing {
            self.routing = false;
        }
        let (head, slot) = match body.split_once("G85") {
            Some((h, s)) => (h, Some(s)),
            None => (body, None),
        };
        if !self.apply_coords(head) {
            return;
        }
        let start = QPoint::from_mm(self.x, self.y);
        if let Some(slot_part) = slot {
            self.apply_coords(slot_part);
            self.cursor = QPoint::from_mm(self.x, self.y);
            layer.ops.push(GerberOp {
                kind: OpKind::Draw,
                aperture: self.current_tool.clone(),
                points: vec![start, self.cursor],
                dark: true,
                offset: None,
                sweep: None,
            });
            return;
        }
        if self.routing {
            layer.ops.push(GerberOp {
                kind: OpKind::Draw,
                aperture: self.current_tool.clone(),
                points: vec![self.cursor, start],
                dark: true,
                offset: None,
                sweep: None,
            });
        } else if !is_rapid_move {
            layer.ops.push(GerberOp {
                kind: OpKind::Flash,
                aperture: self.current_tool.clone(),
                points: vec![start],
                dark: true,
                offset: None,
                sweep: None,
            });
        }
        self.cursor = start;
    }

    fn apply_coords(&mut self, text: &str) -> bool {
        let b = text.as_bytes();
        let mut idx = 0;
        let mut found = false;
        while idx < b.len() {
            let axis = b[idx];
            if matches!(axis, b'X' | b'Y')
                && let Some((token, next_idx)) = read_excellon_token(text, idx + 1)
            {
                let value = excellon_value(
                    token,
                    self.scale,
                    self.int_digits,
                    self.dec_digits,
                    self.zero_mode,
                );
                if axis == b'X' {
                    self.x = value;
                } else {
                    self.y = value;
                }
                found = true;
                idx = next_idx;
                continue;
            }
            idx += 1;
        }
        found
    }
}

fn parse_bounded_u32(text: &str) -> Option<u32> {
    let mut acc: Option<u32> = None;
    for b in text.bytes().take_while(u8::is_ascii_digit) {
        acc = Some(
            acc.unwrap_or(0)
                .checked_mul(10)?
                .checked_add(u32::from(b - b'0'))?,
        );
    }
    acc.map(|v| v.min(9))
}

fn parse_colon_format(text: &str) -> Option<(u32, u32)> {
    let (left, right) = text.split_once(':')?;
    Some((parse_bounded_u32(left)?, parse_bounded_u32(right)?))
}

fn parse_zero_template(tok: &str) -> Option<(u32, u32)> {
    let (left, right) = tok.split_once('.')?;
    if !left.is_empty()
        && !right.is_empty()
        && left.bytes().all(|b| b == b'0')
        && right.bytes().all(|b| b == b'0')
    {
        Some(((left.len() as u32).min(9), (right.len() as u32).min(9)))
    } else {
        None
    }
}

/// Match `^T(\d+)(?:[CFS]([\d.]+))+` and extract tool code plus `C([\d.]+)` diameter.
fn match_tool_def(line: &str) -> Option<(u32, f64)> {
    let rest = line.strip_prefix('T')?;
    let digits_end = rest.bytes().take_while(u8::is_ascii_digit).count();
    if digits_end == 0 {
        return None;
    }
    let code: u32 = rest[..digits_end].parse().ok()?;
    let b = rest.as_bytes();
    let mut pos = digits_end;
    let mut saw_param = false;
    let mut diameter: Option<f64> = None;

    while pos < b.len() {
        let tag = b[pos];
        if !matches!(tag, b'C' | b'F' | b'S') {
            break;
        }
        pos += 1;
        let val_start = pos;
        while pos < b.len() && (b[pos].is_ascii_digit() || b[pos] == b'.') {
            pos += 1;
        }
        if pos == val_start {
            break;
        }
        saw_param = true;
        if tag == b'C' && diameter.is_none() {
            diameter = rest[val_start..pos]
                .parse::<f64>()
                .ok()
                .filter(|v| v.is_finite());
        }
    }
    if saw_param {
        Some((code, diameter?))
    } else {
        None
    }
}

/// Strip leading `G00`/`G01`/`G05`/`G0`/`G1` (requiring next byte is not an ASCII digit).
/// Returns `(is_rapid_move, cleared_routing, remainder)`.
fn strip_motion_prefix(line: &str) -> (bool, bool, &str) {
    let not_digit = |rest: &str| !rest.as_bytes().first().is_some_and(u8::is_ascii_digit);
    if let Some(rest) = line.strip_prefix("G00").filter(|r| not_digit(r)) {
        return (true, false, rest);
    }
    if let Some(rest) = line.strip_prefix("G01").filter(|r| not_digit(r)) {
        return (false, false, rest);
    }
    if let Some(rest) = line.strip_prefix("G05").filter(|r| not_digit(r)) {
        return (false, true, rest);
    }
    if let Some(rest) = line.strip_prefix("G0").filter(|r| not_digit(r)) {
        return (true, false, rest);
    }
    if let Some(rest) = line.strip_prefix("G1").filter(|r| not_digit(r)) {
        return (false, false, rest);
    }
    (false, false, line)
}

fn read_excellon_token(text: &str, start: usize) -> Option<(&str, usize)> {
    let b = text.as_bytes();
    let mut pos = start;
    if matches!(b.get(pos), Some(b'-' | b'+')) {
        pos += 1;
    }
    let num_start = pos;
    while pos < b.len() && (b[pos].is_ascii_digit() || b[pos] == b'.') {
        pos += 1;
    }
    if pos == num_start {
        return None;
    }
    Some((&text[start..pos], pos))
}

fn excellon_value(
    token: &str,
    scale: f64,
    int_digits: u32,
    dec_digits: u32,
    zero_mode: ZeroSuppression,
) -> f64 {
    if token.contains('.') {
        let val = token
            .parse::<f64>()
            .ok()
            .filter(|v| v.is_finite())
            .unwrap_or(0.0)
            * scale;
        return if val.is_finite() { val } else { 0.0 };
    }
    let sign = if token.starts_with('-') { -1.0 } else { 1.0 };
    let digits = token.trim_start_matches(['+', '-']);
    let mut raw: i64 = if digits.is_empty() {
        0
    } else {
        digits.parse().unwrap_or(0)
    };
    if zero_mode == ZeroSuppression::KeepLeading {
        let total = (int_digits + dec_digits) as usize;
        if digits.len() < total {
            let missing = (total - digits.len()).min(18) as u32;
            raw = raw.saturating_mul(10_i64.saturating_pow(missing));
        }
    }
    let val = sign * (raw as f64) / 10_f64.powi(dec_digits as i32) * scale;
    if val.is_finite() { val } else { 0.0 }
}
