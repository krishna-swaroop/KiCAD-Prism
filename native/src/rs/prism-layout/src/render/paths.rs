//! Copper as SVG path data, in board millimetres.

use crate::geom::curve::Seg;
use crate::geom::shape::{Core, Shape};
use crate::geom::{BBox, Pt, poly};
use prism_artwork::artwork::svg::number;
use std::collections::BTreeMap;
use std::f64::consts::PI;
use std::fmt::Write;

/// A coordinate to a tenth of a micrometre.
#[must_use]
pub fn coordinate(value: f64) -> String {
    number((value * 1.0e4).round() / 1.0e4)
}

/// `x y`.
#[must_use]
pub fn position(point: Pt) -> String {
    format!("{} {}", coordinate(point.x), coordinate(point.y))
}

fn push(out: &mut String, command: char, point: Pt) {
    let _ = write!(out, "{command}{}", position(point));
}

fn push_seg(out: &mut String, segment: &Seg) {
    match segment {
        Seg::Line(_, end) => push(out, 'L', *end),
        Seg::Arc(arc) => {
            // One SVG arc cannot draw a full circle, so every arc is two.
            for end in [arc.at(0.5), arc.end] {
                let large = u8::from(arc.sweep.abs() / 2.0 > PI);
                let _ = write!(
                    out,
                    "A{r} {r} 0 {large} {sweep} {}",
                    position(end),
                    r = coordinate(arc.radius),
                    sweep = u8::from(arc.sweep > 0.0),
                );
            }
        }
    }
}

/// The copper of one net on one layer: strokes by width, areas by the width
/// of the pen that grew them.
#[derive(Default)]
pub struct Ink {
    strokes: BTreeMap<u64, String>,
    areas: BTreeMap<u64, String>,
}

/// Widths as whole tenths of a micrometre, so they can key a map.
fn width_key(radius: f64) -> u64 {
    (radius * 2.0e4).round().max(0.0) as u64
}

impl Ink {
    /// Add `shape`, areas cut to `window`.
    pub fn add(&mut self, shape: &Shape, window: &BBox) {
        let key = width_key(shape.radius);
        match &shape.core {
            Core::Point(point) => {
                let path = self.strokes.entry(key).or_default();
                push(path, 'M', *point);
                path.push_str("h0");
            }
            Core::Chain(segments) => {
                let path = self.strokes.entry(key).or_default();
                let mut last: Option<Pt> = None;
                for segment in segments {
                    if last.is_none_or(|p| p.dist(segment.start()) > 1.0e-6) {
                        push(path, 'M', segment.start());
                    }
                    push_seg(path, segment);
                    last = Some(segment.end());
                }
            }
            Core::Region(region) => {
                let path = self.areas.entry(key).or_default();
                let reach = window.grown(shape.radius);
                for ring in region.rings() {
                    let inside = if reach
                        .contains(Pt::new(region.bbox().min_x, region.bbox().min_y))
                        && reach.contains(Pt::new(region.bbox().max_x, region.bbox().max_y))
                    {
                        ring.clone()
                    } else {
                        poly::clip_ring(ring, &reach)
                    };
                    ring_path(path, &inside);
                }
            }
        }
    }

    #[must_use]
    pub fn is_empty(&self) -> bool {
        self.strokes
            .values()
            .chain(self.areas.values())
            .all(String::is_empty)
    }

    /// Write the elements; `color` is a colour or `currentColor`.
    pub fn write(&self, out: &mut String, color: &str) {
        for (key, path) in self.areas.iter().filter(|(_, p)| !p.is_empty()) {
            let _ = write!(
                out,
                r#"<path fill="{color}" fill-rule="evenodd" d="{path}""#
            );
            if *key > 0 {
                let _ = write!(
                    out,
                    r#" stroke="{color}" stroke-width="{}" stroke-linejoin="round""#,
                    number(*key as f64 / 1.0e4)
                );
            }
            out.push_str("/>");
        }
        for (key, path) in &self.strokes {
            let _ = write!(
                out,
                r#"<path fill="none" stroke="{color}" stroke-width="{}" d="{path}"/>"#,
                number(*key as f64 / 1.0e4)
            );
        }
    }

    /// Write the areas as pours: filled at `fill` opacity, their edges drawn
    /// `edge` millimetres wide.
    pub fn write_pours(&self, out: &mut String, color: &str, fill: f64, edge: f64) {
        for (key, path) in self.areas.iter().filter(|(_, p)| !p.is_empty()) {
            if *key > 0 {
                // The pen that grew the area covers its edge: one opacity
                // for both, so that they do not darken each other.
                let _ = write!(
                    out,
                    r#"<path fill="{color}" fill-rule="evenodd" stroke="{color}" stroke-width="{}" opacity="{}" d="{path}"/>"#,
                    number(*key as f64 / 1.0e4),
                    number(fill)
                );
            } else {
                let _ = write!(
                    out,
                    r#"<path fill="{color}" fill-rule="evenodd" fill-opacity="{}" stroke="{color}" stroke-width="{}" stroke-opacity="0.75" d="{path}"/>"#,
                    number(fill),
                    number(edge)
                );
            }
        }
    }
}

/// Append a closed ring.
pub fn ring_path(out: &mut String, ring: &[Pt]) {
    let Some((first, rest)) = ring.split_first().filter(|(_, rest)| rest.len() > 1) else {
        return;
    };
    push(out, 'M', *first);
    for point in rest {
        push(out, 'L', *point);
    }
    out.push('Z');
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::geom::curve::push_arc;

    #[test]
    fn a_track_arc_stays_an_arc() {
        let mut segments = Vec::new();
        push_arc(
            &mut segments,
            Pt::new(1.0, 0.0),
            Pt::new(0.0, 1.0),
            Pt::new(-1.0, 0.0),
        );
        let mut ink = Ink::default();
        ink.add(
            &Shape {
                core: Core::Chain(segments),
                radius: 0.1,
            },
            &BBox::from_xywh(-2.0, -2.0, 4.0, 4.0),
        );
        let mut out = String::new();
        ink.write(&mut out, "red");
        assert_eq!(
            out,
            r#"<path fill="none" stroke="red" stroke-width="0.2" d="M1 0A1 1 0 0 1 0 1A1 1 0 0 1 -1 0"/>"#
        );
    }
}
