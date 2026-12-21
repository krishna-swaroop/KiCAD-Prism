//! The `render-copper` request.

use crate::board::{Board, Kind};
use crate::error::LayoutError;
use crate::geom::BBox;
use crate::query::{Layers, Selection, Target, nets_matching, select};
use serde::Deserialize;
use serde_json::Value;
use std::collections::BTreeSet;

/// Around what the window is drawn.
#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Around {
    #[serde(default)]
    component: Option<String>,
    #[serde(default)]
    net: Option<String>,
    #[serde(default)]
    pad: Option<String>,
    #[serde(default)]
    point: Option<[f64; 2]>,
    #[serde(default, alias = "margin")]
    margin_mm: Option<f64>,
}

/// `"board"`, `{around, margin}` or `{box}`.
#[derive(Debug, Deserialize)]
#[serde(untagged)]
pub enum Window {
    Named(String),
    Box {
        #[serde(rename = "box")]
        extent: [f64; 4],
    },
    Around {
        around: Around,
        #[serde(default, alias = "margin")]
        margin_mm: Option<f64>,
    },
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Show {
    #[default]
    All,
    Listed,
    Touching,
}

#[derive(Debug, Default, Deserialize)]
#[serde(deny_unknown_fields, default)]
pub struct Nets {
    show: Show,
    list: Vec<String>,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum ColorBy {
    #[default]
    Net,
    Layer,
    NetClass,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields, default)]
pub struct Fade {
    pub others: f64,
    pub layers_below_top: f64,
}

impl Default for Fade {
    fn default() -> Self {
        Self {
            others: 0.3,
            layers_below_top: 0.4,
        }
    }
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Zones {
    #[default]
    Outline,
    Fill,
    Off,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize)]
pub enum PadLabel {
    #[serde(rename = "ref.pin")]
    RefPin,
    #[serde(rename = "pinName")]
    PinName,
    #[serde(rename = "none")]
    None,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum PartLabel {
    Ref,
    None,
}

#[derive(Debug, Default, Deserialize)]
#[serde(deny_unknown_fields, default)]
pub struct Labels {
    pub pads: Option<PadLabel>,
    pub parts: Option<PartLabel>,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Theme {
    #[default]
    Dark,
    Light,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Request {
    pub region: Window,
    #[serde(default)]
    pub layers: Option<Layers>,
    #[serde(default)]
    pub nets: Nets,
    #[serde(default)]
    pub color_by: ColorBy,
    #[serde(default)]
    pub fade: Fade,
    #[serde(default)]
    pub zones: Zones,
    #[serde(default)]
    pub labels: Labels,
    #[serde(default)]
    pub marks: Vec<Value>,
    #[serde(default = "default_width")]
    pub width: u32,
    #[serde(default)]
    pub theme: Theme,
}

fn default_width() -> u32 {
    1600
}

fn invalid(message: &str) -> LayoutError {
    LayoutError::request("invalid-request", message)
}

/// The resolved window and what it is about.
pub struct View {
    pub window: BBox,
    pub layers: Vec<usize>,
    pub listed: BTreeSet<usize>,
    pub shown: Option<BTreeSet<usize>>,
    /// The component the window is around.
    pub focus: Option<usize>,
    pub whole_board: bool,
    pub width_px: u32,
    pub height_px: u32,
}

impl View {
    /// Board millimetres per pixel.
    #[must_use]
    pub fn scale(&self) -> f64 {
        self.window.width() / f64::from(self.width_px)
    }

    /// True when `net` is drawn.
    #[must_use]
    pub fn shows(&self, net: usize) -> bool {
        self.shown.as_ref().is_none_or(|nets| nets.contains(&net))
    }
}

fn window(board: &Board, region: &Window) -> Result<(BBox, Selection), LayoutError> {
    let (around, outer) = match region {
        Window::Named(name) if name == "board" => {
            let margin = board.outline_bbox.width().max(board.outline_bbox.height()) * 0.02;
            return Ok((board.outline_bbox.grown(margin), Selection::default()));
        }
        Window::Named(_) => {
            return Err(invalid(
                "region takes \"board\", {\"box\": [x, y, width, height]} or {\"around\": ...}",
            ));
        }
        Window::Box {
            extent: [x, y, w, h],
        } => {
            return Ok((BBox::from_xywh(*x, *y, *w, *h), Selection::default()));
        }
        Window::Around { around, margin_mm } => (around, *margin_mm),
    };
    let target = Target {
        component: around.component.clone(),
        net: around.net.clone(),
        pad: around.pad.clone(),
        point: around.point,
        ..Target::default()
    };
    let selection = select(board, &target)?;
    let mut extent = BBox::empty();
    for (shape, _) in selection.shapes(board) {
        extent.include_box(&shape.bbox());
    }
    let margin = around.margin_mm.or(outer).unwrap_or(3.0);
    Ok((extent.grown(margin), selection))
}

/// Nets with a pad on one of `parts`.
fn nets_of_parts(board: &Board, parts: &BTreeSet<usize>) -> BTreeSet<usize> {
    let pads = parts
        .iter()
        .flat_map(|c| board.components[*c].pieces.iter());
    pads.map(|i| board.pieces[*i as usize].net)
        .filter(|n| *n != 0)
        .collect()
}

fn shown_nets(
    board: &Board,
    nets: &Nets,
    listed: &BTreeSet<usize>,
    focus: Option<usize>,
) -> Result<Option<BTreeSet<usize>>, LayoutError> {
    match nets.show {
        Show::All => Ok(None),
        Show::Listed if listed.is_empty() => Err(invalid("show listed needs nets.list")),
        Show::Listed => Ok(Some(listed.clone())),
        Show::Touching => {
            let mut parts: BTreeSet<usize> = focus.into_iter().collect();
            for net in listed {
                let pieces = board.net_pieces[*net]
                    .iter()
                    .map(|i| &board.pieces[*i as usize]);
                parts.extend(
                    pieces
                        .filter(|p| p.kind == Kind::Pad)
                        .filter_map(|p| p.comp),
                );
            }
            if parts.is_empty() {
                return Err(invalid(
                    "show touching needs nets.list or a region around a component",
                ));
            }
            let mut shown = nets_of_parts(board, &parts);
            shown.extend(listed);
            Ok(Some(shown))
        }
    }
}

fn check(request: &Request) -> Result<(), LayoutError> {
    if !(64..=8192).contains(&request.width) {
        return Err(invalid("width takes 64 to 8192 pixels"));
    }
    for value in [request.fade.others, request.fade.layers_below_top] {
        if !(0.0..=1.0).contains(&value) {
            return Err(invalid("fade values are 0 to 1"));
        }
    }
    Ok(())
}

/// Front and back copper, the focused part's side on top.
fn default_layers(board: &Board, focus: Option<usize>) -> Vec<usize> {
    let last = board.conductors.len() - 1;
    let mut layers = if focus.is_some_and(|c| board.components[c].back) {
        vec![0, last]
    } else {
        vec![last, 0]
    };
    layers.dedup();
    layers
}

impl Request {
    /// Resolve names and sizes against `board`.
    pub fn view(&self, board: &Board) -> Result<View, LayoutError> {
        check(self)?;
        let (window, selection) = window(board, &self.region)?;
        let (width, height) = (window.width(), window.height());
        if !(width.is_finite() && height.is_finite() && width > 1.0e-3 && height > 1.0e-3) {
            return Err(invalid("the region has no area"));
        }
        let height_px = (f64::from(self.width) * height / width).round();
        if height_px > 32_768.0 {
            return Err(invalid("the region is too tall for this width"));
        }
        let listed: BTreeSet<usize> = nets_matching(board, &self.nets.list)?
            .into_iter()
            .chain(selection.nets.iter().copied())
            .collect();
        let layers = match &self.layers {
            Some(layers) => layers.resolve(board)?,
            None => default_layers(board, selection.component),
        };
        if layers.is_empty() {
            return Err(invalid("layers is empty"));
        }
        Ok(View {
            shown: shown_nets(board, &self.nets, &listed, selection.component)?,
            window,
            layers,
            listed,
            focus: selection.component,
            whole_board: matches!(self.region, Window::Named(_)),
            width_px: self.width,
            height_px: (height_px as u32).max(1),
        })
    }
}
