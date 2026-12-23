//! What a CAD tool says of a harness's cables, against the bundles the harness has.
//!
//! The tool sends each cable route as its anchors, or a drawn path as its curves. A route belongs to the bundle it is named
//! after (`B4` or `h1/b4`). Nothing here changes the document: taking a length is an edit.

use crate::cad_shape::{Shape, Sketch, Standing, shape};
use crate::harness::{Bundle, Harness};
use serde::{Deserialize, Serialize};

pub(crate) type Point = [f64; 3];

/// How far apart two paths may be, mm, and still run the same way.
const SAME_PATH_MM: f64 = 0.5;
/// Lengths closer than this are the same, mm.
const SAME_MM: f64 = 0.05;
/// A turn closer to straight back than this has no arc, radians.
const REVERSAL: f64 = 1e-3;
/// Curves whose ends are closer than this meet, mm.
const MEET_MM: f64 = 0.01;

/// A CAD design as `prism systems link` sends it.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Link {
    #[serde(default)]
    pub routes: Vec<Route>,
    /// The harness as Prism drew it there and someone has shaped it since.
    #[serde(default)]
    pub sketch: Option<Sketch>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Route {
    pub name: String,
    /// The outside diameter the tool draws, mm.
    #[serde(default)]
    pub od_mm: Option<f64>,
    /// The length of each span, when the tool cuts the cable to length.
    #[serde(default)]
    pub lengths_mm: Option<Vec<f64>>,
    #[serde(default)]
    pub anchors: Vec<Anchor>,
    /// A drawn path's curves, in any order and direction, instead of anchors.
    #[serde(default)]
    pub curves: Vec<Curve>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Curve {
    pub from: Point,
    pub to: Point,
    pub length_mm: f64,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Anchor {
    /// Where it is, mm; none when the tool lost the part it was on.
    #[serde(default)]
    pub at: Option<Point>,
    /// The bend the cable rounds this corner with, instead of passing through it.
    #[serde(default)]
    pub round_mm: Option<f64>,
}

/// How a bundle and its route compare.
#[derive(Clone, Copy, Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum State {
    Same,
    /// The route's length is not the bundle's, or the bundle has none.
    Changed,
    /// The route cannot be measured.
    Broken,
    /// Several routes have the bundle's name.
    Ambiguous,
    /// No route has the bundle's name.
    Missing,
}

#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Routed {
    pub bundle: String,
    pub state: State,
    /// The route's length, mm, to a tenth.
    pub length_mm: Option<f64>,
    pub od_mm: Option<f64>,
    /// Where the route runs, corner to corner, mm.
    pub path: Vec<Point>,
    /// Why the route cannot be measured.
    pub reason: Option<&'static str>,
}

#[derive(Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Compared {
    /// One per bundle, in document order.
    pub bundles: Vec<Routed>,
    /// Routes named after no bundle of this harness.
    pub unmatched: Vec<String>,
    /// How the harness's own sketch branches; none when it has no sketch.
    pub shape: Option<Shape>,
}

pub(crate) fn distance(a: Point, b: Point) -> f64 {
    (0..3).map(|i| (b[i] - a[i]).powi(2)).sum::<f64>().sqrt()
}

/// The angle a path turns through at `b`, radians.
fn turn(a: Point, b: Point, c: Point) -> f64 {
    let (u, v) = (distance(a, b), distance(b, c));
    if u == 0.0 || v == 0.0 {
        return 0.0;
    }
    let dot: f64 = (0..3).map(|i| (b[i] - a[i]) * (c[i] - b[i])).sum();
    (dot / (u * v)).clamp(-1.0, 1.0).acos()
}

/// The curves end to end as one path, from the end that comes first in the list; none when
/// they branch, close on themselves or leave a gap.
fn joined(curves: &[Curve]) -> Option<Vec<Point>> {
    let meet = |a: Point, b: Point| distance(a, b) <= MEET_MM;
    let ends = |p: Point| {
        let all = curves.iter().flat_map(|c| [c.from, c.to]);
        all.filter(|q| meet(p, *q)).count()
    };
    let start = curves
        .iter()
        .flat_map(|c| [c.from, c.to])
        .find(|p| ends(*p) == 1)?;
    let mut path = vec![start];
    let mut left: Vec<&Curve> = curves.iter().collect();
    while !left.is_empty() {
        let at = path[path.len() - 1];
        if path.len() > 1 && ends(at) != 2 {
            return None;
        }
        let next = left
            .iter()
            .position(|c| meet(at, c.from) || meet(at, c.to))?;
        let curve = left.swap_remove(next);
        path.push(if meet(at, curve.from) {
            curve.to
        } else {
            curve.from
        });
    }
    Some(path)
}

/// The route's length and corners, or why it has none.
fn measure(route: &Route) -> Result<(f64, Vec<Point>), &'static str> {
    if !route.curves.is_empty() {
        let path = joined(&route.curves).ok_or("not-one-path")?;
        return Ok((route.curves.iter().map(|c| c.length_mm).sum(), path));
    }
    let path: Vec<Point> = route
        .anchors
        .iter()
        .map(|a| a.at)
        .collect::<Option<_>>()
        .ok_or("lost-anchor")?;
    if path.len() < 2 {
        return Err("too-short");
    }
    if let Some(lengths) = &route.lengths_mm {
        return Ok((lengths.iter().sum(), path));
    }
    let spans: Vec<f64> = path.windows(2).map(|p| distance(p[0], p[1])).collect();
    let mut length: f64 = spans.iter().sum();
    // How much of each span its corners' arcs use up.
    let mut used = vec![0.0; spans.len()];
    for i in 1..path.len() - 1 {
        let Some(radius) = route.anchors[i].round_mm.filter(|r| *r > 0.0) else {
            continue;
        };
        let angle = turn(path[i - 1], path[i], path[i + 1]);
        if std::f64::consts::PI - angle < REVERSAL {
            return Err("reversal");
        }
        let tangent = radius * (angle / 2.0).tan();
        used[i - 1] += tangent;
        used[i] += tangent;
        length += radius * angle - 2.0 * tangent;
    }
    if used.iter().zip(&spans).any(|(u, s)| *u > s + SAME_MM) {
        return Err("bend-does-not-fit");
    }
    Ok((length, path))
}

fn names(route: &Route, harness: &Harness, bundle: &Bundle) -> bool {
    let name = route.name.trim();
    let own = name.split_once('/').map_or(Some(name), |(h, b)| {
        h.eq_ignore_ascii_case(&harness.id).then_some(b)
    });
    own.is_some_and(|b| b.trim().eq_ignore_ascii_case(&bundle.id))
}

/// Whether two paths run the same way.
fn alike(one: &[Point], other: &[Point]) -> bool {
    let near = |path: &[Point], p: Point| {
        path.windows(2).any(|w| {
            let (a, b) = (w[0], w[1]);
            let whole = distance(a, b).powi(2);
            let along: f64 = (0..3).map(|k| (p[k] - a[k]) * (b[k] - a[k])).sum();
            let t = if whole > 0.0 {
                (along / whole).clamp(0.0, 1.0)
            } else {
                0.0
            };
            distance(p, [0, 1, 2].map(|k| a[k] + (b[k] - a[k]) * t)) <= SAME_PATH_MM
        })
    };
    one.iter().all(|p| near(other, *p)) && other.iter().all(|p| near(one, *p))
}

/// Whether a bundle has the length CAD gives it, and runs where it does when CAD tells.
fn agree(bundle: &Bundle, length: f64, path: Option<&[Point]>) -> State {
    let own = bundle.length_mm;
    let there = path.is_none_or(|p| bundle.path.as_ref().is_some_and(|own| alike(own, p)));
    if there && own.is_some_and(|mm| (mm - length).abs() <= SAME_MM) {
        State::Same
    } else {
        State::Changed
    }
}

/// Take what the sketch says of each bundle over what the names of its curves do.
fn reshape(bundles: &mut [Routed], harness: &Harness, sketch: &Sketch, shape: &Shape) {
    // A curve that runs elsewhere now, or may, does not measure the bundle it was drawn for.
    for (routed, bundle) in bundles.iter_mut().zip(&harness.bundles) {
        let drawn = sketch.drawn.iter().find(|d| d.bundle == bundle.id);
        let elsewhere = drawn.is_some_and(|d| {
            shape.state == Standing::Held
                || (shape.state == Standing::Behind && (&d.a, &d.b) != (&bundle.a, &bundle.b))
        });
        if elsewhere && routed.state != State::Ambiguous {
            *routed = Routed {
                state: State::Missing,
                length_mm: None,
                path: Vec::new(),
                reason: None,
                ..routed.clone()
            };
        }
    }
    // A sketch that reads as a harness says more than the names of its curves do.
    if shape.bundles.is_empty() {
        return;
    }
    for (routed, bundle) in bundles.iter_mut().zip(&harness.bundles) {
        let own = shape
            .bundles
            .iter()
            .find(|b| b.kept && b.id.as_ref() == Some(&bundle.id));
        match own {
            _ if routed.state == State::Ambiguous => {}
            None if shape.state == Standing::Proposed => {
                *routed = Routed {
                    state: State::Broken,
                    length_mm: None,
                    path: Vec::new(),
                    reason: Some("reshaped"),
                    ..routed.clone()
                }
            }
            Some(b) => {
                if let Some(length) = b.length_mm {
                    *routed = Routed {
                        state: agree(bundle, length, b.path.as_deref()),
                        length_mm: Some(length),
                        path: b
                            .path
                            .clone()
                            .unwrap_or_else(|| vec![shape.points[&b.a], shape.points[&b.b]]),
                        reason: None,
                        ..routed.clone()
                    }
                }
            }
            None => {}
        }
    }
}

/// Compare every bundle of `harness` with the route named after it.
pub fn compare(harness: &Harness, link: &Link) -> Compared {
    let shape = link.sketch.as_ref().map(|s| shape(harness, s));
    let mut bundles: Vec<Routed> = harness
        .bundles
        .iter()
        .map(|bundle| {
            let mut found = link.routes.iter().filter(|r| names(r, harness, bundle));
            let blank = |state, reason| Routed {
                bundle: bundle.id.clone(),
                state,
                length_mm: None,
                od_mm: None,
                path: Vec::new(),
                reason,
            };
            let Some(route) = found.next() else {
                return blank(State::Missing, None);
            };
            if found.next().is_some() {
                return blank(State::Ambiguous, None);
            }
            match measure(route) {
                Err(reason) => blank(State::Broken, Some(reason)),
                Ok((length, path)) => {
                    let length = (length * 10.0).round() / 10.0;
                    Routed {
                        length_mm: Some(length),
                        od_mm: route.od_mm,
                        path,
                        ..blank(agree(bundle, length, None), None)
                    }
                }
            }
        })
        .collect();
    if let (Some(sketch), Some(shape)) = (&link.sketch, &shape) {
        reshape(&mut bundles, harness, sketch, shape);
    }
    let unmatched = link
        .routes
        .iter()
        .filter(|r| !harness.bundles.iter().any(|b| names(r, harness, b)))
        .map(|r| r.name.clone())
        .collect();
    Compared {
        bundles,
        unmatched,
        shape,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn harness() -> Harness {
        serde_json::from_value(json!({ "id": "h1", "name": "Main", "bundles": [
            { "id": "b1", "a": "c1", "b": "bp1", "lengthMm": 100.0 }, { "id": "b2", "a": "bp1", "b": "c2" }] }))
        .unwrap()
    }

    fn of(routes: serde_json::Value) -> Compared {
        compare(
            &harness(),
            &serde_json::from_value(json!({ "routes": routes })).unwrap(),
        )
    }

    #[test]
    fn a_route_belongs_to_the_bundle_it_is_named_after() {
        let line = |name: &str, x: f64| json!({ "name": name, "anchors": [{ "at": [0, 0, 0] }, { "at": [x, 0, 0] }] });
        let found = of(json!([
            line("B1", 100.0),
            line("H1/b2", 80.0),
            line("h2/b1", 5.0),
            line("Coolant", 5.0)
        ]));
        let states: Vec<_> = found
            .bundles
            .iter()
            .map(|b| (b.state, b.length_mm))
            .collect();
        assert_eq!(
            states,
            [(State::Same, Some(100.0)), (State::Changed, Some(80.0))]
        );
        assert_eq!(found.unmatched, ["h2/b1", "Coolant"]);
        let twice = of(json!([line("b1", 1.0), line("h1/b1", 2.0)]));
        assert_eq!(twice.bundles[0].state, State::Ambiguous);
        assert_eq!(twice.bundles[1].state, State::Missing);
    }

    #[test]
    fn a_drawing_the_harness_has_moved_on_from_measures_only_what_is_as_it_was() {
        let drawn = |second: &str, extra: serde_json::Value| {
            let line = |c: &str, from: [f64; 3], to: [f64; 3]| json!({ "curve": c, "from": from, "to": to, "lengthMm": 50.0 });
            let mut pieces = vec![
                line("w1", [0.0; 3], [50.0, 0.0, 0.0]),
                line("w2", [50.0, 0.0, 0.0], [100.0, 0.0, 0.0]),
            ];
            pieces.extend(extra.as_array().unwrap().clone());
            let link = json!({
                "routes": [
                    { "name": "h1/b1", "curves": [{ "from": [0, 0, 0], "to": [50, 0, 0], "lengthMm": 50.0 }] },
                    { "name": "h1/b2", "curves": [{ "from": [50, 0, 0], "to": [100, 0, 0], "lengthMm": 50.0 }] }],
                "sketch": { "pieces": pieces, "places": { "c1": [0, 0, 0], "bp1": [50, 0, 0], second: [100, 0, 0] },
                    "drawn": [{ "bundle": "b1", "a": "c1", "b": "bp1", "curves": ["w1"] }, { "bundle": "b2", "a": "bp1", "b": second, "curves": ["w2"] }] }
            });
            let found = compare(&harness(), &serde_json::from_value(link).unwrap());
            let lengths: Vec<_> = found.bundles.iter().map(|b| b.length_mm).collect();
            (found.shape.unwrap().state, lengths)
        };
        assert_eq!(
            drawn("c2", json!([])),
            (Standing::Same, vec![Some(50.0), Some(50.0)])
        );
        assert_eq!(
            drawn("c9", json!([])),
            (Standing::Behind, vec![Some(50.0), None])
        );
        let loose =
            json!([{ "curve": "w3", "from": [50, 0, 0], "to": [50, 9, 0], "lengthMm": 9.0 }]);
        assert_eq!(drawn("c2", loose), (Standing::Held, vec![None, None]));
    }

    #[test]
    fn a_rounded_corner_is_shorter_than_a_sharp_one() {
        let corner = |round: Option<f64>| {
            of(json!([{ "name": "b2", "anchors": [{ "at": [0, 0, 0] }, { "at": [100, 0, 0], "roundMm": round }, { "at": [100, 100, 0] }] }]))
                .bundles[1].length_mm
        };
        assert_eq!(corner(None), Some(200.0));
        // Two 20 mm tangents give way to a quarter circle of radius 20.
        assert_eq!(corner(Some(20.0)), Some(191.4));
    }

    #[test]
    fn a_route_that_cannot_be_measured_says_why_and_has_no_length() {
        let why = |anchors: serde_json::Value| {
            let b = &of(json!([{ "name": "b2", "anchors": anchors }])).bundles[1];
            assert_eq!((b.state, b.length_mm), (State::Broken, None));
            b.reason
        };
        assert_eq!(why(json!([{ "at": [0, 0, 0] }, {}])), Some("lost-anchor"));
        assert_eq!(why(json!([{ "at": [0, 0, 0] }])), Some("too-short"));
        assert_eq!(
            why(
                json!([{ "at": [0, 0, 0] }, { "at": [9, 0, 0], "roundMm": 2 }, { "at": [0, 0, 0] }])
            ),
            Some("reversal")
        );
        assert_eq!(
            why(
                json!([{ "at": [0, 0, 0] }, { "at": [10, 0, 0], "roundMm": 20 }, { "at": [10, 90, 0] }])
            ),
            Some("bend-does-not-fit")
        );
    }

    #[test]
    fn drawn_curves_make_one_path_in_any_order_and_direction() {
        let curve = |from: [f64; 3], to: [f64; 3], mm: f64| json!({ "from": from, "to": to, "lengthMm": mm });
        let (a, b, c, d) = (
            [0.0; 3],
            [80.0, 0.0, 0.0],
            [100.0, 20.0, 0.0],
            [100.0, 100.0, 0.0],
        );
        let drawn = |curves: serde_json::Value| {
            of(json!([{ "name": "B2", "curves": curves }]))
                .bundles
                .remove(1)
        };
        let path = drawn(json!([
            curve(a, b, 80.0),
            curve(d, c, 80.0),
            curve(b, c, 31.416)
        ]));
        assert_eq!((path.length_mm, path.path), (Some(191.4), vec![a, b, c, d]));
        let none = |curves| assert_eq!(drawn(curves).reason, Some("not-one-path"));
        none(json!([curve(a, b, 80.0), curve(c, d, 80.0)]));
        none(json!([
            curve(a, b, 80.0),
            curve(b, c, 31.0),
            curve(b, d, 90.0)
        ]));
        none(json!([
            curve(a, b, 80.0),
            curve(b, c, 31.0),
            curve(c, a, 90.0)
        ]));
    }

    #[test]
    fn a_cable_cut_to_length_keeps_that_length() {
        let found = of(
            json!([{ "name": "b2", "odMm": 6.0, "lengthsMm": [60.0, 70.5], "anchors": [{ "at": [0, 0, 0] }, { "at": [50, 0, 0] }, { "at": [100, 0, 0] }] }]),
        );
        assert_eq!(
            (found.bundles[1].length_mm, found.bundles[1].od_mm),
            (Some(130.5), Some(6.0))
        );
    }
}
