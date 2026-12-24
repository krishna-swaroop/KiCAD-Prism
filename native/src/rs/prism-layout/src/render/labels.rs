//! Pad and part labels: inside the pad where they fit, else a callout with a
//! leader to free space.

use super::paths::{coordinate, position};
use super::request::{PadLabel, PartLabel, Request, View};
use crate::board::{Board, Kind, Piece};
use crate::geom::{BBox, Pt, round_mm};
use prism_artwork::artwork::svg::escape;
use serde_json::{Value, json};
use std::collections::BTreeSet;
use std::fmt::Write;

/// Mean advance of a sans-serif glyph, in ems.
const ADVANCE: f64 = 0.62;
/// Text sizes in pixels.
const LEAST_PX: f64 = 9.0;
const MOST_PX: f64 = 22.0;
const CALLOUT_PX: f64 = 12.0;

/// Writes labels without overlapping.
pub struct Labeler<'a> {
    board: &'a Board,
    view: &'a View,
    px: f64,
    ink: String,
    halo: String,
    taken: Vec<BBox>,
    /// Texts written inside pads: a front and a back pad can share a place.
    inside: Vec<BBox>,
    pub table: Vec<Value>,
}

/// One text.
struct Text<'a> {
    text: &'a str,
    at: Pt,
    size: f64,
    upright: bool,
}

impl<'a> Labeler<'a> {
    #[must_use]
    pub fn new(board: &'a Board, view: &'a View, ink: String, halo: String) -> Self {
        Self {
            board,
            view,
            px: view.scale(),
            ink,
            halo,
            taken: Vec::new(),
            inside: Vec::new(),
            table: Vec::new(),
        }
    }

    fn text(&self, out: &mut String, text: &Text<'_>) {
        let (x, y) = (coordinate(text.at.x), coordinate(text.at.y));
        let turn = if text.upright {
            format!(r#" transform="rotate(-90 {x} {y})""#)
        } else {
            String::new()
        };
        let _ = write!(
            out,
            r#"<text x="{x}" y="{y}" dy=".35em" font-size="{}" stroke-width="{}"{turn}>{}</text>"#,
            coordinate(text.size),
            coordinate(text.size * 0.22),
            escape(text.text)
        );
    }

    /// The size at which `text` fits `extent`, if it is legible.
    fn fitting(&self, text: &str, extent: &BBox) -> Option<(f64, bool)> {
        let length = text.chars().count() as f64 * ADVANCE;
        let upright = extent.height() > extent.width();
        let (long, short) = if upright {
            (extent.height(), extent.width())
        } else {
            (extent.width(), extent.height())
        };
        let size = (long * 0.92 / length)
            .min(short * 0.85)
            .min(MOST_PX * self.px);
        (size >= LEAST_PX * self.px).then_some((size, upright))
    }

    fn free(&self, area: &BBox) -> bool {
        self.view.window.contains(Pt::new(area.min_x, area.min_y))
            && self.view.window.contains(Pt::new(area.max_x, area.max_y))
            && self.taken.iter().all(|t| !t.intersects(area))
    }

    /// Free space for a callout near `extent`, away from `middle` first.
    fn callout(&self, text: &str, extent: &BBox, middle: Pt) -> Option<BBox> {
        let size = CALLOUT_PX * self.px;
        let half = Pt::new(
            text.chars().count() as f64 * ADVANCE * size / 2.0,
            size * 0.6,
        );
        let at = extent.center();
        let outward = (at - middle).unit();
        let mut directions: Vec<Pt> = (0..16)
            .map(|i| {
                let angle = f64::from(i) * std::f64::consts::TAU / 16.0;
                Pt::new(libm::cos(angle), libm::sin(angle))
            })
            .collect();
        directions.sort_by(|a, b| b.dot(outward).total_cmp(&a.dot(outward)));
        for ring in 1..=5 {
            let reach = f64::from(ring) * 14.0 * self.px;
            for way in &directions {
                let center = at
                    + Pt::new(
                        way.x * (extent.width() / 2.0 + half.x + reach),
                        way.y * (extent.height() / 2.0 + half.y + reach),
                    );
                let area = BBox::from_xywh(
                    center.x - half.x,
                    center.y - half.y,
                    half.x * 2.0,
                    half.y * 2.0,
                );
                if self.free(&area) {
                    return Some(area);
                }
            }
        }
        None
    }

    fn pad(&mut self, out: &mut String, pad: &Piece, name: &str) {
        let middle = pad
            .comp
            .map_or_else(Pt::default, |c| self.part_extent(c).center());
        let fitting = self.fitting(name, &pad.bbox).and_then(|(size, upright)| {
            let long = name.chars().count() as f64 * ADVANCE * size;
            let (w, h) = if upright { (size, long) } else { (long, size) };
            let at = pad.bbox.center();
            let area = BBox::from_xywh(at.x - w / 2.0, at.y - h / 2.0, w, h);
            let free = self.inside.iter().all(|t| !t.intersects(&area));
            free.then_some((size, upright, area))
        });
        let placement = if let Some((size, upright, area)) = fitting {
            self.inside.push(area);
            self.text(
                out,
                &Text {
                    text: name,
                    at: pad.bbox.center(),
                    size,
                    upright,
                },
            );
            "pad"
        } else if let Some(area) = self.callout(name, &pad.bbox, middle) {
            let end = Pt::new(
                pad.bbox.center().x.clamp(area.min_x, area.max_x),
                pad.bbox.center().y.clamp(area.min_y, area.max_y),
            );
            let _ = write!(
                out,
                r#"<path d="M{}L{}" fill="none" stroke="{}" stroke-width="{}" stroke-opacity="0.7"/>"#,
                position(pad.bbox.center()),
                position(end),
                self.ink,
                coordinate(self.px)
            );
            self.text(
                out,
                &Text {
                    text: name,
                    at: area.center(),
                    size: CALLOUT_PX * self.px,
                    upright: false,
                },
            );
            self.taken.push(area);
            "callout"
        } else {
            // No room: the table still says what the pad is.
            "table"
        };
        let at = pad.shape.anchor();
        self.table.push(json!({
            "label": name, "net": self.board.net_name(pad.net),
            "pin_name": self.board.pin_name(pad),
            "x_mm": round_mm(at.x), "y_mm": round_mm(at.y), "placement": placement,
        }));
    }

    fn part_extent(&self, comp: usize) -> BBox {
        let mut extent = BBox::empty();
        for piece in &self.board.components[comp].pieces {
            extent.include_box(&self.board.pieces[*piece as usize].bbox);
        }
        extent
    }

    /// The pads drawn, once each, in board order.
    fn pads(&self) -> Vec<&'a Piece> {
        let mut seen = BTreeSet::new();
        let board = self.board;
        let mut pads = Vec::new();
        for slice in self.view.layers.iter().rev() {
            for index in board.near(*slice, &self.view.window) {
                let pad = &board.pieces[index as usize];
                if pad.kind == Kind::Pad
                    && self.view.shows(pad.net)
                    && self.view.window.contains(pad.bbox.center())
                    && seen.insert(&pad.uid)
                {
                    pads.push(pad);
                }
            }
        }
        pads
    }

    fn pad_text(&self, pad: &Piece, style: PadLabel) -> Option<String> {
        match style {
            PadLabel::None => None,
            PadLabel::RefPin => self.board.pad_name(pad),
            PadLabel::PinName => self
                .board
                .pin_name(pad)
                .map(str::to_owned)
                .or_else(|| pad.pad.clone()),
        }
        .filter(|text| !text.is_empty() && !text.ends_with('.'))
    }

    fn parts(&mut self, out: &mut String, parts: &BTreeSet<usize>) {
        for comp in parts {
            let extent = self.part_extent(*comp).grown(3.0 * self.px);
            let _ = write!(
                out,
                r#"<rect x="{}" y="{}" width="{}" height="{}" fill="none" stroke="{}" stroke-width="{}" stroke-opacity="0.45"/>"#,
                coordinate(extent.min_x),
                coordinate(extent.min_y),
                coordinate(extent.width()),
                coordinate(extent.height()),
                self.ink,
                coordinate(self.px)
            );
            let board = self.board;
            let name = board.components[*comp].refdes.as_str();
            let size = 14.0 * self.px;
            let width = name.chars().count() as f64 * ADVANCE * size;
            let spots = [
                Pt::new(extent.center().x, extent.min_y - size * 0.6),
                Pt::new(extent.center().x, extent.max_y + size * 0.6),
                extent.center(),
            ];
            let area =
                |at: Pt| BBox::from_xywh(at.x - width / 2.0, at.y - size * 0.55, width, size * 1.1);
            if let Some(at) = spots.into_iter().find(|at| self.free(&area(*at))) {
                self.text(
                    out,
                    &Text {
                        text: name,
                        at,
                        size,
                        upright: false,
                    },
                );
                self.taken.push(area(at));
            }
        }
    }

    /// Write the labels `request` asks for.
    pub fn write(&mut self, out: &mut String, request: &Request) {
        let pads = self.pads();
        let style = request.labels.pads.unwrap_or(if self.view.whole_board {
            PadLabel::None
        } else {
            PadLabel::RefPin
        });
        let _ = write!(
            out,
            r#"<g class="labels" text-anchor="middle" fill="{}" stroke="{}" paint-order="stroke" stroke-linejoin="round">"#,
            self.ink, self.halo
        );
        // Callouts keep clear of every pad.
        self.taken = pads.iter().map(|p| p.bbox).collect();
        if request.labels.parts.unwrap_or(PartLabel::Ref) == PartLabel::Ref {
            let parts: BTreeSet<usize> = pads.iter().filter_map(|p| p.comp).collect();
            self.parts(out, &parts);
        }
        // The part in focus, then listed nets, get the free space first.
        let mut order: Vec<&Piece> = pads;
        order.sort_by_key(|p| {
            let focus = self.view.focus.is_some() && p.comp == self.view.focus;
            (!focus, !self.view.listed.contains(&p.net))
        });
        for pad in order {
            if let Some(name) = self.pad_text(pad, style) {
                self.pad(out, pad, &name);
            }
        }
        out.push_str("</g>");
    }
}
