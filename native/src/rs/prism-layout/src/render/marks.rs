//! `marks`: rows of the other queries, or points, segments and boxes, drawn
//! over the copper.

use super::paths::{coordinate, position};
use crate::error::LayoutError;
use crate::geom::{BBox, Pt};
use prism_artwork::artwork::svg::escape;
use serde_json::{Map, Value};
use std::fmt::Write;

#[derive(Debug, PartialEq)]
enum Figure {
    Point(Pt),
    Segment(Pt, Pt),
    Box(BBox),
}

/// One mark: its figures, label and colour.
#[derive(Debug)]
struct Mark {
    figures: Vec<Figure>,
    label: Option<String>,
    color: Option<String>,
}

fn point(value: &Value) -> Option<Pt> {
    let [x, y] = value.as_array()?.as_slice() else {
        return None;
    };
    Some(Pt::new(x.as_f64()?, y.as_f64()?)).filter(|p| p.x.is_finite() && p.y.is_finite())
}

fn segment(value: &Value) -> Option<Figure> {
    let [a, b] = value.as_array()?.as_slice() else {
        return None;
    };
    Some(Figure::Segment(point(a)?, point(b)?))
}

fn extent(value: &Value) -> Option<Figure> {
    let numbers: Vec<f64> = match value {
        Value::Array(list) => list.iter().filter_map(Value::as_f64).collect(),
        Value::Object(fields) => ["x", "y", "width", "height"]
            .iter()
            .filter_map(|name| fields.get(*name)?.as_f64())
            .collect(),
        _ => return None,
    };
    let [x, y, width, height] = numbers.as_slice() else {
        return None;
    };
    Some(Figure::Box(BBox::from_xywh(*x, *y, *width, *height)))
}

/// Two fields that are the ends of one segment.
const ENDS: [(&str, &str); 2] = [("point_a", "point_b"), ("start", "end")];
/// Fields holding a further mark, or a list of them.
const NESTED: [&str; 8] = [
    "witness",
    "mark",
    "void",
    "largest_void",
    "narrowest_neck",
    "voids",
    "stitching_via",
    "bridging_part",
];

fn figures(fields: &Map<String, Value>, out: &mut Vec<Figure>) {
    for name in ["point", "at"] {
        out.extend(fields.get(name).and_then(point).map(Figure::Point));
    }
    let intervals = fields.get("intervals").and_then(Value::as_array);
    for name in ["segment", "interval", "points"] {
        out.extend(fields.get(name).and_then(segment));
    }
    if let Some(list) = intervals.filter(|l| !l.is_empty()) {
        out.extend(list.iter().filter_map(segment));
    } else {
        for (a, b) in ENDS {
            let ends = fields
                .get(a)
                .and_then(point)
                .zip(fields.get(b).and_then(point));
            out.extend(ends.map(|(a, b)| Figure::Segment(a, b)));
        }
    }
    let direct = ["box", "bbox"].iter().filter_map(|n| fields.get(*n));
    out.extend(direct.filter_map(extent));
    for name in NESTED {
        match fields.get(name) {
            Some(Value::Object(inner)) => {
                // `void` may be a box itself.
                match extent(&fields[name]) {
                    Some(figure) => out.push(figure),
                    None => figures(inner, out),
                }
            }
            Some(Value::Array(list)) => match extent(&fields[name]) {
                Some(figure) => out.push(figure),
                None => list
                    .iter()
                    .filter_map(Value::as_object)
                    .for_each(|inner| figures(inner, out)),
            },
            _ => {}
        }
    }
}

fn is_color(text: &str) -> bool {
    let hex = text
        .strip_prefix('#')
        .is_some_and(|d| matches!(d.len(), 3 | 6) && d.bytes().all(|b| b.is_ascii_hexdigit()));
    hex || (!text.is_empty() && text.len() <= 24 && text.bytes().all(|b| b.is_ascii_alphabetic()))
}

fn read(value: &Value, index: usize) -> Result<Mark, LayoutError> {
    let bad = |what: &str| LayoutError::request("invalid-mark", format!("marks[{index}] {what}"));
    let fields = value.as_object().ok_or_else(|| bad("is not an object"))?;
    let mut found = Vec::new();
    figures(fields, &mut found);
    if found.is_empty() {
        return Err(bad(
            "has no point, segment, interval, box or void, nor a query row's witness",
        ));
    }
    let text = |name: &str| fields.get(name).and_then(Value::as_str).map(str::to_owned);
    let color = text("color");
    if color.as_deref().is_some_and(|c| !is_color(c)) {
        return Err(bad("has a color that is not #rgb, #rrggbb or a name"));
    }
    let nested = fields.get("mark").and_then(|m| m["label"].as_str());
    Ok(Mark {
        figures: found,
        label: text("label").or_else(|| nested.map(str::to_owned)),
        color,
    })
}

fn draw(out: &mut String, figure: &Figure, color: &str, px: f64) {
    let thin = coordinate(2.0 * px);
    let dot = |out: &mut String, at: Pt, radius: f64| {
        let (x, y, r) = (coordinate(at.x), coordinate(at.y), coordinate(radius));
        let _ = write!(
            out,
            r#"<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="{color}" stroke-width="{thin}"/>"#
        );
    };
    match figure {
        Figure::Point(at) => {
            dot(out, *at, 7.0 * px);
            dot(out, *at, px);
        }
        Figure::Segment(a, b) => {
            let _ = write!(
                out,
                r#"<path d="M{}L{}" stroke="{color}" stroke-width="{}" fill="none"/>"#,
                position(*a),
                position(*b),
                coordinate(3.0 * px)
            );
            dot(out, *a, 4.0 * px);
            dot(out, *b, 4.0 * px);
        }
        Figure::Box(extent) => {
            let _ = write!(
                out,
                r#"<rect x="{}" y="{}" width="{}" height="{}" fill="{color}" fill-opacity="0.18" stroke="{color}" stroke-width="{thin}"/>"#,
                coordinate(extent.min_x),
                coordinate(extent.min_y),
                coordinate(extent.width()),
                coordinate(extent.height())
            );
        }
    }
}

/// Where the mark's label goes: right of its first figure.
fn label_at(figure: &Figure, px: f64) -> Pt {
    let shift = Pt::new(10.0 * px, -8.0 * px);
    match figure {
        Figure::Point(at) => *at + shift,
        Figure::Segment(a, b) => (*a + *b) * 0.5 + shift,
        Figure::Box(extent) => Pt::new(extent.min_x, extent.min_y) + Pt::new(0.0, -6.0 * px),
    }
}

/// Write every mark. `px` is one pixel in millimetres.
pub fn write(
    out: &mut String,
    marks: &[Value],
    px: f64,
    (color, halo): (&str, &str),
) -> Result<(), LayoutError> {
    out.push_str(r#"<g class="marks" stroke-linecap="round">"#);
    for (index, value) in marks.iter().enumerate() {
        let mark = read(value, index)?;
        let color = mark.color.as_deref().unwrap_or(color);
        for figure in &mark.figures {
            draw(out, figure, color, px);
        }
        if let Some(label) = &mark.label {
            let at = label_at(&mark.figures[0], px);
            let _ = write!(
                out,
                r#"<text x="{}" y="{}" font-size="{}" fill="{color}" stroke="{halo}" stroke-width="{}" paint-order="stroke">{}</text>"#,
                coordinate(at.x),
                coordinate(at.y),
                coordinate(15.0 * px),
                coordinate(4.0 * px),
                escape(label)
            );
        }
    }
    out.push_str("</g>");
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn query_rows_are_marks() {
        let rows = [
            json!({"point_a": [0, 0], "point_b": [1, 0], "distance_mm": 1}),
            json!({"start": [0, 0], "end": [1, 0], "intervals": [[[0, 0], [1, 0]]]}),
            json!({"bbox": {"x": 1, "y": 2, "width": 3, "height": 4}, "area_mm2": 12}),
            json!({"witness": {"segment": [[0, 0], [1, 1]]}}),
            json!({"at": [3, 4]}),
            json!({"void": [1, 2, 3, 4]}),
        ];
        for row in rows {
            assert_eq!(read(&row, 0).unwrap().figures.len(), 1, "{row}");
        }
    }

    #[test]
    fn a_mark_is_checked() {
        assert!(read(&json!({"label": "x"}), 0).is_err());
        let hostile = json!({"point": [0, 0], "color": "red\"/><script>"});
        assert_eq!(read(&hostile, 0).unwrap_err().code, "invalid-mark");
        let mut out = String::new();
        let mark = [json!({"point": [0, 0], "label": "<b>"})];
        write(&mut out, &mark, 0.01, ("red", "black")).unwrap();
        assert!(out.contains("&lt;b&gt;"));
    }
}
