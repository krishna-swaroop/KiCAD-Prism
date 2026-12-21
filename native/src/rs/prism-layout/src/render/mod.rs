//! `render-copper`: the copper of a window as SVG, with nothing on it that is
//! not copper, a hole, the board edge, a label or a mark.

mod labels;
mod marks;
mod palette;
mod paths;
mod raster;
mod request;

use crate::board::meta::Role;
use crate::board::{Board, Kind};
use crate::error::LayoutError;
use crate::geom::{BBox, poly, round_to};
use crate::query::parse;
use labels::Labeler;
use palette::Palette;
use paths::{Ink, coordinate, ring_path};
use prism_artwork::artwork::svg::{escape, number};
use request::{ColorBy, Request, View, Zones};
use serde_json::{Value, json};
use std::collections::{BTreeMap, BTreeSet};
use std::fmt::Write;

/// Opacity of zone areas.
const OUTLINE_FILL: f64 = 0.16;
const FULL_FILL: f64 = 0.55;

/// One net's copper on one layer.
#[derive(Default)]
struct NetInk {
    zones: Ink,
    tracks: Ink,
    pads: Ink,
}

#[derive(PartialEq, Eq, PartialOrd, Ord)]
struct LegendKey {
    name: Option<String>,
    color: String,
    role: &'static str,
}

type Legend = BTreeMap<LegendKey, BTreeSet<usize>>;

struct Drawing<'a> {
    board: &'a Board,
    request: &'a Request,
    view: View,
    palette: Palette,
    legend: Legend,
}

impl Drawing<'_> {
    fn collect(&self, slice: usize) -> BTreeMap<usize, NetInk> {
        let mut nets: BTreeMap<usize, NetInk> = BTreeMap::new();
        let window = self.view.window.grown(1.0);
        for index in self.board.near(slice, &self.view.window) {
            let piece = &self.board.pieces[index as usize];
            if !self.view.shows(piece.net) {
                continue;
            }
            let zone = piece.kind == Kind::Zone;
            if zone && self.request.zones == Zones::Off {
                continue;
            }
            let ink = nets.entry(piece.net).or_default();
            let target = match piece.kind {
                Kind::Zone => &mut ink.zones,
                Kind::Pad | Kind::Via => &mut ink.pads,
                _ => &mut ink.tracks,
            };
            target.add(&piece.shape, &window);
        }
        nets
    }

    fn note(&mut self, net: usize, slice: usize) {
        let paint = self.palette.paint(self.board, &self.view, net, slice);
        let layer_colored = self.request.color_by == ColorBy::Layer
            || (self.request.color_by == ColorBy::Net && (paint.other || net == 0));
        let (name, role) = if layer_colored {
            (None, "layer")
        } else if self.request.color_by == ColorBy::NetClass
            && self.board.nets[net].role != Role::Ground
        {
            (Some(self.board.nets[net].class.clone()), "net-class")
        } else {
            let net = &self.board.nets[net];
            (Some(net.name.clone()), net.role.as_str())
        };
        let key = LegendKey {
            name,
            color: paint.color.hex(),
            role,
        };
        self.legend.entry(key).or_default().insert(slice);
    }

    fn layer(&self, slice: usize, top: bool) -> (String, Vec<usize>) {
        let mut svg = String::with_capacity(1 << 18);
        let out = &mut svg;
        let nets = self.collect(slice);
        let opacity = if top {
            1.0
        } else {
            self.request.fade.layers_below_top
        };
        let _ = write!(
            out,
            r#"<g class="layer" data-layer="{}" opacity="{}">"#,
            escape(self.board.layer(slice)),
            number(opacity)
        );
        // Pours first, then the others, then what was asked about.
        let mut order: Vec<usize> = nets.keys().copied().collect();
        order.sort_by_key(|n| (self.view.listed.contains(n), *n));
        for net in &order {
            self.zones(out, *net, slice, &nets[net].zones);
        }
        for net in &order {
            let ink = &nets[net];
            if ink.tracks.is_empty() && ink.pads.is_empty() {
                continue;
            }
            let paint = self.palette.paint(self.board, &self.view, *net, slice);
            self.open_net(
                out,
                *net,
                if paint.other {
                    self.request.fade.others
                } else {
                    1.0
                },
            );
            ink.tracks.write(out, &paint.color.hex());
            let pad = paint.color.toward(self.palette.theme.ink, 0.25);
            ink.pads.write(out, &pad.hex());
            out.push_str("</g>");
        }
        out.push_str("</g>");
        (svg, order)
    }

    fn open_net(&self, out: &mut String, net: usize, opacity: f64) {
        let _ = write!(
            out,
            r#"<g data-net="{}" opacity="{}">"#,
            escape(self.board.net_name(net)),
            number(opacity)
        );
    }

    fn zones(&self, out: &mut String, net: usize, slice: usize, ink: &Ink) {
        if ink.is_empty() {
            return;
        }
        let paint = self.palette.paint(self.board, &self.view, net, slice);
        let color = paint.color.hex();
        let fade = if paint.other {
            self.request.fade.others
        } else {
            1.0
        };
        let fill = if self.request.zones == Zones::Fill {
            FULL_FILL
        } else {
            OUTLINE_FILL
        };
        self.open_net(out, net, fade);
        ink.write_pours(out, &color, fill, 1.2 * self.view.scale());
        out.push_str("</g>");
    }

    fn holes(&self, out: &mut String) {
        let background = self.palette.theme.background.hex();
        let mut drills = Ink::default();
        for barrel in &self.board.barrels {
            let drawn = self
                .view
                .layers
                .iter()
                .any(|s| (barrel.first..=barrel.last).contains(s));
            if drawn
                && self.view.shows(barrel.net)
                && self.view.window.intersects(&barrel.drill.bbox())
            {
                drills.add(&barrel.drill, &self.view.window);
            }
        }
        out.push_str(r#"<g class="holes">"#);
        drills.write(out, &background);
        out.push_str("</g>");
    }

    fn edge(&self, out: &mut String) {
        let mut path = String::new();
        for polygon in &self.board.outline.0 {
            ring_path(&mut path, &poly::ring_points(polygon.exterior()));
            for hole in polygon.interiors() {
                ring_path(&mut path, &poly::ring_points(hole));
            }
        }
        let _ = write!(
            out,
            r#"<path class="board-edge" fill="none" stroke="{}" stroke-width="{}" d="{path}"/>"#,
            self.palette.theme.outline.hex(),
            coordinate(1.5 * self.view.scale())
        );
    }

    fn scale_bar(&self, out: &mut String) {
        let window = self.view.window;
        let px = self.view.scale();
        let target = window.width() / 6.0;
        let decade = libm::pow(10.0, target.log10().floor());
        let length = [5.0, 2.0, 1.0]
            .into_iter()
            .map(|m| m * decade)
            .find(|l| *l <= target)
            .unwrap_or(decade);
        let (x, y) = (window.min_x + 14.0 * px, window.max_y - 14.0 * px);
        let ink = self.palette.theme.ink.hex();
        let _ = write!(
            out,
            r#"<g class="scale"><path d="M{x} {y}h{l}" fill="none" stroke="{ink}" stroke-width="{w}" stroke-linecap="butt"/><text x="{x}" y="{t}" font-size="{size}" fill="{ink}" stroke="{halo}" stroke-width="{h}" paint-order="stroke">{name} mm</text></g>"#,
            x = coordinate(x),
            y = coordinate(y),
            l = coordinate(length),
            w = coordinate(3.0 * px),
            t = coordinate(y - 7.0 * px),
            size = coordinate(13.0 * px),
            halo = self.palette.theme.background.hex(),
            h = coordinate(3.0 * px),
            name = number(length),
        );
    }

    fn legend_json(&self) -> Vec<Value> {
        self.legend
            .iter()
            .map(|(key, slices)| {
                let layers: Vec<&str> = slices.iter().map(|s| self.board.layer(*s)).collect();
                json!({"net": key.name, "color": key.color, "layers": layers, "role": key.role})
            })
            .collect()
    }

    fn header(&self, out: &mut String) {
        let BBox { min_x, min_y, .. } = self.view.window;
        let extent = format!(
            r#"x="{}" y="{}" width="{}" height="{}""#,
            coordinate(min_x),
            coordinate(min_y),
            coordinate(self.view.window.width()),
            coordinate(self.view.window.height())
        );
        let _ = write!(
            out,
            r#"<svg xmlns="http://www.w3.org/2000/svg" width="{}" height="{}" viewBox="{} {} {} {}" font-family="Helvetica, Arial, sans-serif" stroke-linecap="round" stroke-linejoin="round"><rect {extent} fill="{}"/>"#,
            self.view.width_px,
            self.view.height_px,
            coordinate(min_x),
            coordinate(min_y),
            coordinate(self.view.window.width()),
            coordinate(self.view.window.height()),
            self.palette.theme.background.hex()
        );
    }
}

/// Run `render-copper` as a PNG: the document without its `svg`, and the
/// file's bytes.
pub fn run_png(board: &Board, request: &Value) -> Result<(Value, Vec<u8>), LayoutError> {
    let size: Request = parse(request)?;
    let view = size.view(board)?;
    let pixels = u64::from(view.width_px) * u64::from(view.height_px);
    if pixels > raster::MAX_PIXELS {
        return Err(LayoutError::request(
            "picture-too-large",
            format!(
                "a PNG of {} x {} pixels is over {} pixels; ask for a smaller width",
                view.width_px,
                view.height_px,
                raster::MAX_PIXELS
            ),
        ));
    }
    let mut document = run(board, request)?;
    let svg = document
        .as_object_mut()
        .and_then(|fields| fields.remove("svg"));
    let svg = svg.as_ref().and_then(Value::as_str).unwrap_or_default();
    let png = raster::png(svg, view.width_px, view.height_px)?;
    Ok((document, png))
}

/// Run `render-copper`; the document's `svg` is the picture.
pub fn run(board: &Board, request: &Value) -> Result<Value, LayoutError> {
    let request: Request = parse(request)?;
    let view = request.view(board)?;
    let palette = Palette::new(board, &view, request.color_by, request.theme);
    let mut drawing = Drawing {
        board,
        request: &request,
        view,
        palette,
        legend: Legend::new(),
    };
    let mut svg = String::with_capacity(1 << 20);
    drawing.header(&mut svg);
    let layers = drawing.view.layers.clone();
    let top = layers.len() - 1;
    let drawn: Vec<(String, Vec<usize>)> = std::thread::scope(|scope| {
        let drawing = &drawing;
        let workers: Vec<_> = layers
            .iter()
            .enumerate()
            .map(|(index, slice)| scope.spawn(move || drawing.layer(*slice, index == top)))
            .collect();
        workers
            .into_iter()
            .map(|worker| {
                worker
                    .join()
                    .unwrap_or_else(|panic| std::panic::resume_unwind(panic))
            })
            .collect()
    });
    for (slice, (layer, nets)) in layers.iter().zip(drawn) {
        svg.push_str(&layer);
        for net in nets {
            drawing.note(net, *slice);
        }
    }
    drawing.holes(&mut svg);
    drawing.edge(&mut svg);
    let theme = &drawing.palette.theme;
    let (ink, halo) = (theme.ink.hex(), theme.background.hex());
    let mut labeler = Labeler::new(board, &drawing.view, ink, halo.clone());
    labeler.write(&mut svg, &request);
    let table = labeler.table;
    marks::write(
        &mut svg,
        &request.marks,
        drawing.view.scale(),
        (&theme.mark.hex(), &halo),
    )?;
    drawing.scale_bar(&mut svg);
    svg.push_str("</svg>\n");
    Ok(json!({
        "schema": "prism.layout.render_copper.a0",
        "width_px": drawing.view.width_px, "height_px": drawing.view.height_px,
        "scale_mm_per_px": round_to(drawing.view.scale(), 9),
        "region_mm": drawing.view.window.json(),
        "layers": layers.iter().map(|s| board.layer(*s)).collect::<Vec<_>>(),
        "legend": drawing.legend_json(), "labels": table,
        "nets_without_copper": drawing.view.without_copper, "svg": svg,
    }))
}
