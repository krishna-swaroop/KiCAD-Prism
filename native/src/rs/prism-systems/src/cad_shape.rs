//! How a harness drawn in a CAD tool branches, against how it branches in Prism.
//!
//! A harness is a tree, so a bundle is known by which connectors lie on either side of it, whatever its curve is called
//! and wherever its branches sit. Moving a branch therefore changes lengths only; a leg that leaves from somewhere else
//! makes a bundle with another split, and that is what is offered. Nothing is guessed: a drawing that does not join up
//! says why instead.

use crate::cad::{Point, distance};
use crate::harness::{Harness, NodeKind};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};

/// Curve ends closer than this are one point, mm.
const MEET_MM: f64 = 0.05;
/// How far a connector may be from the end of its curve, mm.
const PLACE_MM: f64 = 0.5;

/// The harness's own sketch.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Sketch {
    /// Its curves, cut wherever another one ends on them.
    pub pieces: Vec<Piece>,
    /// Where each connector and branch was last seen, mm.
    pub places: BTreeMap<String, Point>,
    /// The bundles Prism drew, or last agreed on.
    pub drawn: Vec<Drawn>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Piece {
    pub curve: String,
    pub from: Point,
    pub to: Point,
    pub length_mm: f64,
    /// Nobody has moved the curve since Prism drew it, so its length means nothing.
    #[serde(default)]
    pub as_drawn: bool,
    /// The points along it, close together, when the tool told them.
    #[serde(default)]
    pub points: Vec<Point>,
}

#[derive(Debug, Deserialize)]
pub struct Drawn {
    pub bundle: String,
    pub a: String,
    pub b: String,
    #[serde(default)]
    pub curves: Vec<String>,
}

#[derive(Clone, Copy, Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Standing {
    /// It branches as the harness does.
    Same,
    /// It branches another way, which can be taken.
    Proposed,
    /// The harness has changed since it was drawn, and the drawing has not.
    Behind,
    /// It cannot be taken as it is.
    Held,
}

#[derive(Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Shape {
    pub state: Standing,
    /// Why it is held.
    pub reason: Option<&'static str>,
    /// The connector or branch the reason is about.
    pub point: Option<String>,
    /// Every bundle as drawn. None while it is held or behind.
    pub bundles: Vec<Shaped>,
    /// Where its connectors and branches are, mm; new branches are `new1`, `new2`.
    pub points: BTreeMap<String, Point>,
}

#[derive(Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Shaped {
    /// The bundle it is, or is most of; none for a new one.
    pub id: Option<String>,
    pub a: String,
    pub b: String,
    /// To a tenth; none while part of it is as Prism drew it.
    pub length_mm: Option<f64>,
    /// How much of which drawn bundles it is made of.
    pub from: Vec<Portion>,
    pub curves: Vec<String>,
    /// Where it runs, from `a` to `b`; none while part of it is as Prism drew it or is not told.
    pub path: Option<Vec<Point>>,
    /// It joins the same connectors as the bundle in Prism does.
    pub kept: bool,
}

#[derive(Debug, Serialize, PartialEq)]
pub struct Portion {
    pub bundle: String,
    /// 0 to 1.
    pub share: f64,
}

type Problem = (&'static str, Option<String>);
/// The fixed points on either side of a bundle, the lesser first.
type Split = (BTreeSet<String>, BTreeSet<String>);

struct Edge {
    a: usize,
    b: usize,
    pieces: Vec<usize>,
}

fn reach(edges: &[(usize, usize)], start: usize) -> BTreeSet<usize> {
    let mut seen = BTreeSet::from([start]);
    let mut left = vec![start];
    while let Some(here) = left.pop() {
        for (a, b) in edges {
            if *a == here || *b == here {
                let far = if *a == here { *b } else { *a };
                if seen.insert(far) {
                    left.push(far);
                }
            }
        }
    }
    seen
}

fn splits(edges: &[(usize, usize)], fixed: &BTreeMap<usize, String>) -> Vec<Split> {
    let mut on: BTreeMap<usize, Vec<(usize, usize)>> = BTreeMap::new();
    for (i, (a, b)) in edges.iter().enumerate() {
        on.entry(*a).or_default().push((i, *b));
        on.entry(*b).or_default().push((i, *a));
    }
    let side = |start: usize, without: usize| -> BTreeSet<String> {
        let mut seen = BTreeSet::from([start]);
        let mut left = vec![start];
        while let Some(here) = left.pop() {
            for (i, far) in on.get(&here).into_iter().flatten() {
                if *i != without && seen.insert(*far) {
                    left.push(*far);
                }
            }
        }
        seen.iter().filter_map(|v| fixed.get(v).cloned()).collect()
    };
    edges
        .iter()
        .enumerate()
        .map(|(i, (a, b))| {
            let (p, q) = (side(*a, i), side(*b, i));
            if p <= q { (p, q) } else { (q, p) }
        })
        .collect()
}

/// A tree of named points, and which of them are fixed: everything but a bare branch, which is only where bundles meet.
struct Tree {
    names: Vec<String>,
    edges: Vec<(usize, usize)>,
    fixed: BTreeMap<usize, String>,
}

impl Tree {
    fn new<'a>(bundles: impl Iterator<Item = (&'a str, &'a str)>, harness: &Harness) -> Self {
        let mut names: Vec<String> = Vec::new();
        let mut index = |name: &str| {
            names.iter().position(|n| n == name).unwrap_or_else(|| {
                names.push(name.to_owned());
                names.len() - 1
            })
        };
        let edges: Vec<_> = bundles.map(|(a, b)| (index(a), index(b))).collect();
        let bare = |name: &str| {
            !harness.ends.iter().any(|e| e.id == name)
                && harness.nodes.iter().find(|n| n.id == name).is_none_or(|n| {
                    n.kind == NodeKind::Branch && n.label.is_none() && n.coverings.is_empty()
                })
        };
        let fixed = names
            .iter()
            .enumerate()
            .filter(|(i, name)| {
                let ways = edges.iter().filter(|(a, b)| a == i || b == i).count();
                ways < 3 || !bare(name)
            })
            .map(|(i, name)| (i, name.clone()))
            .collect();
        Self {
            names,
            edges,
            fixed,
        }
    }

    fn splits(&self) -> Vec<Split> {
        splits(&self.edges, &self.fixed)
    }
}

fn alike(a: &[Split], b: &[Split]) -> bool {
    a.len() == b.len() && a.iter().collect::<BTreeSet<_>>() == b.iter().collect::<BTreeSet<_>>()
}

/// The drawing as bundles between the fixed points of `tree` and whatever branches it has.
struct Drawing {
    at: Vec<Point>,
    edges: Vec<Edge>,
    fixed: BTreeMap<usize, String>,
}

impl Drawing {
    fn read(sketch: &Sketch, tree: &Tree) -> Result<Self, Problem> {
        let mut at: Vec<Point> = Vec::new();
        let mut index = |p: Point| {
            at.iter()
                .position(|q| distance(p, *q) <= MEET_MM)
                .unwrap_or_else(|| {
                    at.push(p);
                    at.len() - 1
                })
        };
        let mut edges: Vec<Edge> = sketch
            .pieces
            .iter()
            .enumerate()
            .map(|(i, p)| Edge {
                a: index(p.from),
                b: index(p.to),
                pieces: vec![i],
            })
            .collect();
        let mut fixed = BTreeMap::new();
        for name in tree.fixed.values() {
            let near = sketch.places.get(name).and_then(|p| {
                let gaps = at.iter().enumerate().map(|(i, q)| (i, distance(*p, *q)));
                gaps.filter(|(_, gap)| *gap <= PLACE_MM)
                    .min_by(|a, b| a.1.total_cmp(&b.1))
            });
            let Some((vertex, _)) = near else {
                return Err(("not-joined", Some(name.clone())));
            };
            if fixed.insert(vertex, name.clone()).is_some() {
                return Err(("same-point", Some(name.clone())));
            }
        }
        // What touches none of the harness is something else someone drew.
        let pairs = |edges: &[Edge]| edges.iter().map(|e| (e.a, e.b)).collect::<Vec<_>>();
        let all = pairs(&edges);
        edges.retain(|e| reach(&all, e.a).iter().any(|v| fixed.contains_key(v)));
        // A point two curves meet at is only a joint in one bundle.
        loop {
            let ways = |v: usize| -> Vec<usize> {
                let on = edges.iter().enumerate();
                on.filter(|(_, e)| e.a == v || e.b == v)
                    .map(|(i, _)| i)
                    .collect()
            };
            let loose = |v: &usize| !fixed.contains_key(v);
            if edges.iter().any(|e| e.a == e.b) {
                return Err(("loop", None));
            }
            let ends = edges
                .iter()
                .flat_map(|e| [e.a, e.b])
                .collect::<BTreeSet<_>>();
            let Some(joint) = ends
                .iter()
                .copied()
                .filter(loose)
                .find(|v| ways(*v).len() == 2)
            else {
                if ends
                    .iter()
                    .filter(|v| loose(v))
                    .any(|v| ways(*v).len() == 1)
                {
                    return Err(("loose-end", None));
                }
                break;
            };
            let on = ways(joint);
            let far = |e: &Edge| if e.a == joint { e.b } else { e.a };
            let second = edges.remove(on[1]);
            let first = &mut edges[on[0]];
            let (a, b) = (far(first), far(&second));
            first.pieces.extend(second.pieces);
            (first.a, first.b) = (a, b);
        }
        let own = pairs(&edges);
        let parts = |edges: &[(usize, usize)], points: BTreeSet<usize>| {
            let sets = points.iter().map(|p| reach(edges, *p));
            sets.collect::<BTreeSet<_>>().len()
        };
        let used = own.iter().flat_map(|(a, b)| [*a, *b]);
        let points: BTreeSet<usize> = used.chain(fixed.keys().copied()).collect();
        let count = parts(&own, points.clone());
        if own.len() + count != points.len() {
            return Err(("loop", None));
        }
        if count > parts(&tree.edges, (0..tree.names.len()).collect()) {
            let first = fixed.keys().next().copied().unwrap_or_default();
            let with = reach(&own, first);
            let away = fixed.iter().find(|(v, _)| !with.contains(v));
            return Err(("not-joined", away.map(|(_, name)| name.clone())));
        }
        Ok(Self { at, edges, fixed })
    }

    fn splits(&self) -> Vec<Split> {
        let edges: Vec<_> = self.edges.iter().map(|e| (e.a, e.b)).collect();
        splits(&edges, &self.fixed)
    }

    /// What each of its points is called: a branch keeps its name while the same bundles meet there, or where it stands.
    fn names(&self, sketch: &Sketch, tree: &Tree) -> BTreeMap<usize, String> {
        let meeting = |edges: &[(usize, usize)], splits: &[Split], v: usize| -> BTreeSet<Split> {
            let on = edges.iter().zip(splits);
            on.filter(|((a, b), _)| *a == v || *b == v)
                .map(|(_, s)| s.clone())
                .collect()
        };
        let own: Vec<_> = self.edges.iter().map(|e| (e.a, e.b)).collect();
        let (mine, theirs) = (self.splits(), tree.splits());
        let mut names = self.fixed.clone();
        let branches: BTreeSet<usize> = own.iter().flat_map(|(a, b)| [*a, *b]).collect();
        let mut free: Vec<usize> = (0..tree.names.len())
            .filter(|i| !tree.fixed.contains_key(i))
            .collect();
        for by_place in [false, true] {
            for v in &branches {
                if names.contains_key(v) {
                    continue;
                }
                let found = free.iter().position(|n| {
                    if by_place {
                        let place = sketch.places.get(&tree.names[*n]);
                        place.is_some_and(|p| distance(*p, self.at[*v]) <= PLACE_MM)
                    } else {
                        meeting(&tree.edges, &theirs, *n) == meeting(&own, &mine, *v)
                    }
                });
                if let Some(i) = found {
                    names.insert(*v, tree.names[free.remove(i)].clone());
                }
            }
        }
        let mut new = 0;
        for v in branches {
            names.entry(v).or_insert_with(|| {
                new += 1;
                format!("new{new}")
            });
        }
        names
    }
}

/// The drawn bundle a piece of curve is part of.
fn owner<'a>(piece: &Piece, sketch: &'a Sketch) -> Option<&'a str> {
    let on: Vec<_> = sketch
        .drawn
        .iter()
        .filter(|d| d.curves.contains(&piece.curve))
        .collect();
    // Two bundles can lie along one curve; each has an end of its own there.
    let ends = |d: &Drawn| {
        [&d.a, &d.b]
            .iter()
            .filter_map(|n| sketch.places.get(*n))
            .filter(|p| {
                distance(**p, piece.from) <= PLACE_MM || distance(**p, piece.to) <= PLACE_MM
            })
            .count()
    };
    on.into_iter()
        .rev()
        .max_by_key(|d| ends(d))
        .map(|d| d.bundle.as_str())
}

/// A bundle that was cut goes on as its longest part: give each edge without a bundle in `ids` the
/// one it has most of, when no other edge is that bundle. `length`: of pieces drawn for a bundle.
fn heirs(
    ids: &mut [Option<usize>],
    drawing: &Drawing,
    harness: &Harness,
    length: &dyn Fn(&[usize], Option<&str>) -> f64,
) {
    let mut parts: Vec<(f64, usize, usize)> = Vec::new();
    for (e, edge) in drawing.edges.iter().enumerate() {
        for (b, bundle) in harness.bundles.iter().enumerate() {
            let mm = length(&edge.pieces, Some(&bundle.id));
            if mm > 0.0 {
                parts.push((mm, e, b));
            }
        }
    }
    parts.sort_by(|p, q| q.0.total_cmp(&p.0));
    for (_, e, b) in parts {
        if ids[e].is_none() && !ids.contains(&Some(b)) {
            ids[e] = Some(b);
        }
    }
}

/// The curves some pieces are of, each once.
fn curves(sketch: &Sketch, pieces: &[usize]) -> Vec<String> {
    let mut found: Vec<String> = Vec::new();
    for p in pieces {
        let curve = &sketch.pieces[*p].curve;
        if !found.contains(curve) {
            found.push(curve.clone());
        }
    }
    found
}

/// How far a path may be from the curve it stands for, mm.
const TRUE_MM: f64 = 0.05;

/// The pieces end to end from `start`; none when one does not say where it runs.
fn path(sketch: &Sketch, pieces: &[usize], start: Point) -> Option<Vec<Point>> {
    let mut left: Vec<&Piece> = pieces.iter().map(|p| &sketch.pieces[*p]).collect();
    let mut path = vec![start];
    while !left.is_empty() {
        let at = path[path.len() - 1];
        let meets = |p: Point| distance(p, at) <= 2.0 * MEET_MM;
        let next = left.iter().position(|p| meets(p.from) || meets(p.to))?;
        let piece = left.swap_remove(next);
        let mut points = piece.points.clone();
        if points.len() < 2 {
            return None;
        }
        if !meets(points[0]) {
            points.reverse();
        }
        path.extend(points.into_iter().skip(1));
    }
    Some(thinned(&path))
}

/// The fewest of `path`'s points that stay true to it (Ramer, Douglas and Peucker).
fn thinned(path: &[Point]) -> Vec<Point> {
    let mut keep = vec![false; path.len()];
    let mut spans = vec![(0, path.len() - 1)];
    while let Some((from, to)) = spans.pop() {
        (keep[from], keep[to]) = (true, true);
        let off = |i: usize| {
            let (a, b, p) = (path[from], path[to], path[i]);
            let whole = distance(a, b).powi(2);
            let along: f64 = (0..3).map(|k| (p[k] - a[k]) * (b[k] - a[k])).sum();
            let t = if whole > 0.0 {
                (along / whole).clamp(0.0, 1.0)
            } else {
                0.0
            };
            distance(p, [0, 1, 2].map(|k| a[k] + (b[k] - a[k]) * t))
        };
        let farthest = (from + 1..to)
            .map(|i| (i, off(i)))
            .max_by(|a, b| a.1.total_cmp(&b.1));
        if let Some((i, gap)) = farthest
            && gap > TRUE_MM
        {
            spans.extend([(from, i), (i, to)]);
        }
    }
    let kept = path.iter().zip(keep).filter(|(_, k)| *k);
    kept.map(|(p, _)| p.map(|c| (c * 100.0).round() / 100.0 + 0.0))
        .collect()
}

/// Compare how `sketch` branches with how `harness` does.
pub fn shape(harness: &Harness, sketch: &Sketch) -> Shape {
    let bare = |state, reason: Option<Problem>| {
        let (reason, point) = reason.map_or((None, None), |(r, p)| (Some(r), p));
        Shape {
            state,
            reason,
            point,
            bundles: Vec::new(),
            points: BTreeMap::new(),
        }
    };
    let ours = Tree::new(
        harness.bundles.iter().map(|b| (b.a.as_str(), b.b.as_str())),
        harness,
    );
    let drawn = Tree::new(
        sketch.drawn.iter().map(|b| (b.a.as_str(), b.b.as_str())),
        harness,
    );
    let (now, was) = (ours.splits(), drawn.splits());
    let read = Drawing::read(sketch, &ours);
    let same = read.as_ref().is_ok_and(|d| alike(&d.splits(), &now));
    if !same && !alike(&now, &was) {
        // Prism has changed since. Only a drawing that has not may be brought up to it.
        return match Drawing::read(sketch, &drawn) {
            Ok(d) if alike(&d.splits(), &was) => bare(Standing::Behind, None),
            Ok(_) => bare(Standing::Held, Some(("changed-in-both", None))),
            Err(problem) => bare(Standing::Held, Some(problem)),
        };
    }
    let drawing = match read {
        Ok(drawing) => drawing,
        Err(problem) => return bare(Standing::Held, Some(problem)),
    };
    let names = drawing.names(sketch, &ours);
    let owners: Vec<_> = sketch.pieces.iter().map(|p| owner(p, sketch)).collect();
    let length = |pieces: &[usize], bundle: Option<&str>| -> f64 {
        let own = pieces
            .iter()
            .filter(|i| bundle.is_none() || owners[**i] == bundle);
        own.map(|i| sketch.pieces[*i].length_mm).sum()
    };
    let whole: Vec<usize> = (0..sketch.pieces.len()).collect();
    let mut ids: Vec<Option<usize>> = drawing
        .splits()
        .iter()
        .map(|s| now.iter().position(|n| n == s))
        .collect();
    let kept: Vec<bool> = ids.iter().map(Option::is_some).collect();
    heirs(&mut ids, &drawing, harness, &length);
    let bundles = drawing
        .edges
        .iter()
        .enumerate()
        .map(|(i, edge)| {
            let old = ids[i].map(|b| &harness.bundles[b]);
            let (mut a, mut b) = (names[&edge.a].clone(), names[&edge.b].clone());
            if old.is_some_and(|o| o.a == b || o.b == a) {
                std::mem::swap(&mut a, &mut b);
            }
            let measured = edge.pieces.iter().all(|p| !sketch.pieces[*p].as_drawn);
            let starts = if a == names[&edge.a] { edge.a } else { edge.b };
            let path = || path(sketch, &edge.pieces, drawing.at[starts]);
            Shaped {
                id: old.map(|o| o.id.clone()),
                a,
                b,
                length_mm: measured.then(|| (length(&edge.pieces, None) * 10.0).round() / 10.0),
                from: harness
                    .bundles
                    .iter()
                    .filter_map(|o| {
                        let mm = length(&edge.pieces, Some(&o.id));
                        (mm > 0.0).then(|| Portion {
                            bundle: o.id.clone(),
                            share: mm / length(&whole, Some(&o.id)),
                        })
                    })
                    .collect(),
                curves: curves(sketch, &edge.pieces),
                path: if measured { path() } else { None },
                kept: kept[i],
            }
        })
        .collect();
    Shape {
        bundles,
        points: names
            .into_iter()
            .map(|(v, name)| (name, drawing.at[v]))
            .collect(),
        ..bare(
            if same {
                Standing::Same
            } else {
                Standing::Proposed
            },
            None,
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::{Value, json};

    /// `c1` and `c2` at the ends of a trunk, `c3` and `c4` leaving from its middle.
    fn harness(bundles: Value) -> Harness {
        serde_json::from_value(json!({ "id": "h1", "name": "Main",
            "ends": [{ "id": "c1", "kind": "terminal" }, { "id": "c2", "kind": "terminal" }, { "id": "c3", "kind": "terminal" }, { "id": "c4", "kind": "terminal" }],
            "nodes": [{ "id": "bp1", "kind": "branch" }, { "id": "bp2", "kind": "branch" }], "bundles": bundles }))
        .unwrap()
    }

    fn star() -> Value {
        json!([{ "id": "b1", "a": "c1", "b": "bp1" }, { "id": "b2", "a": "bp1", "b": "c2" },
               { "id": "b3", "a": "bp1", "b": "c3" }, { "id": "b4", "a": "bp1", "b": "c4" }])
    }

    const C1: [f64; 3] = [0.0, 0.0, 0.0];
    const C2: [f64; 3] = [200.0, 0.0, 0.0];
    const C3: [f64; 3] = [100.0, 80.0, 0.0];
    const C4: [f64; 3] = [100.0, -80.0, 0.0];
    const MID: [f64; 3] = [100.0, 0.0, 0.0];
    const Q: [f64; 3] = [40.0, 0.0, 0.0];

    fn piece(curve: &str, from: Point, to: Point) -> Value {
        json!({ "curve": curve, "from": from, "to": to, "lengthMm": distance(from, to) })
    }

    fn of(harness: &Harness, drawn: &Value, pieces: &[Value]) -> Shape {
        let drawn: Vec<Value> = drawn.as_array().unwrap().iter().map(|b| {
            json!({ "bundle": b["id"], "a": b["a"], "b": b["b"], "curves": [b["id"].as_str().unwrap().replace('b', "w")] })
        }).collect();
        let sketch = json!({ "pieces": pieces, "drawn": drawn, "places": { "c1": C1, "c2": C2, "c3": C3, "c4": C4, "bp1": MID } });
        shape(harness, &serde_json::from_value(sketch).unwrap())
    }

    fn short(s: &Shape) -> Vec<(Option<&str>, &str, &str, Option<f64>)> {
        s.bundles
            .iter()
            .map(|b| (b.id.as_deref(), b.a.as_str(), b.b.as_str(), b.length_mm))
            .collect()
    }

    #[test]
    fn a_leg_that_leaves_earlier_is_a_new_branch() {
        let h = harness(star());
        let found = of(
            &h,
            &star(),
            &[
                piece("w1", C1, Q),
                piece("w1", Q, MID),
                piece("w2", MID, C2),
                piece("w3", Q, C3),
                piece("w4", MID, C4),
            ],
        );
        assert_eq!(found.state, Standing::Proposed);
        assert_eq!(
            short(&found),
            [
                (Some("b1"), "c1", "new1", Some(40.0)),
                (None, "new1", "bp1", Some(60.0)),
                (Some("b2"), "bp1", "c2", Some(100.0)),
                (Some("b3"), "new1", "c3", Some(100.0)),
                (Some("b4"), "bp1", "c4", Some(80.0)),
            ]
        );
        assert_eq!(found.points["new1"], Q);
        assert_eq!(found.bundles[1].from[0].bundle, "b1");
        assert!((found.bundles[1].from[0].share - 0.6).abs() < 1e-9);
        assert!(!found.bundles[1].kept && found.bundles[0].kept);
    }

    #[test]
    fn moving_the_branch_or_drawing_a_bundle_anew_only_changes_lengths() {
        let h = harness(star());
        let found = of(
            &h,
            &star(),
            &[
                piece("w8", C1, [20.0, 0.0, 0.0]),
                piece("w9", Q, [20.0, 0.0, 0.0]),
                piece("w2", Q, C2),
                piece("w3", Q, C3),
                piece("w4", C4, Q),
                piece("w7", [900.0, 0.0, 0.0], [950.0, 0.0, 0.0]),
            ],
        );
        assert_eq!(found.state, Standing::Same);
        assert_eq!(short(&found)[0], (Some("b1"), "c1", "bp1", Some(40.0)));
        assert_eq!(found.bundles[0].curves, ["w8", "w9"]);
        assert_eq!(short(&found)[3], (Some("b4"), "bp1", "c4", Some(100.0)));
        assert_eq!(found.points["bp1"], Q);
    }

    #[test]
    fn a_bundle_runs_along_its_pieces_from_its_own_start() {
        let h = harness(star());
        let with = |mut p: Value, points: Value| {
            p["points"] = points;
            p
        };
        let found = of(
            &h,
            &star(),
            &[
                with(
                    piece("w1", Q, C1),
                    json!([Q, [20.0, 9.0, 0.0], [10.0, 4.5, 0.0], C1]),
                ),
                with(piece("w2", Q, MID), json!([Q, MID])),
                with(piece("w5", C2, MID), json!([C2, [150.0, 0.0, 0.0], MID])),
                piece("w3", Q, C3),
                piece("w4", Q, C4),
            ],
        );
        // The point halfway along a straight part says nothing.
        assert_eq!(found.bundles[0].path, Some(vec![C1, [20.0, 9.0, 0.0], Q]));
        assert_eq!(found.bundles[1].path, Some(vec![Q, C2]));
        assert_eq!(found.bundles[2].path, None);
    }

    #[test]
    fn a_curve_still_as_prism_drew_it_has_no_length() {
        let h = harness(star());
        let mut first = piece("w1", C1, Q);
        first["asDrawn"] = json!(true);
        let found = of(
            &h,
            &star(),
            &[
                first,
                piece("w2", Q, C2),
                piece("w3", Q, C3),
                piece("w4", Q, C4),
            ],
        );
        assert_eq!(found.bundles[0].length_mm, None);
        assert_eq!(found.bundles[0].from[0].share, 1.0);
    }

    #[test]
    fn a_drawing_that_does_not_join_up_says_why() {
        let h = harness(star());
        let all = [
            piece("w1", C1, MID),
            piece("w2", MID, C2),
            piece("w3", MID, C3),
            piece("w4", MID, C4),
        ];
        let with = |extra: Value| of(&h, &star(), &[&all[..], &[extra]].concat());
        assert_eq!(with(piece("w5", Q, C3)).reason, Some("loose-end"));
        assert_eq!(with(piece("w5", C1, C3)).reason, Some("loop"));
        let without = of(&h, &star(), &all[..3]);
        assert_eq!(
            (without.state, without.reason, without.point.as_deref()),
            (Standing::Held, Some("not-joined"), Some("c4"))
        );
    }

    #[test]
    fn a_change_made_in_prism_is_never_offered_back() {
        let changed = json!([{ "id": "b1", "a": "c1", "b": "bp2" }, { "id": "b5", "a": "bp2", "b": "bp1" }, { "id": "b2", "a": "bp1", "b": "c2" },
            { "id": "b3", "a": "bp2", "b": "c3" }, { "id": "b4", "a": "bp1", "b": "c4" }]);
        let h = harness(changed);
        let untouched = [
            piece("w1", C1, MID),
            piece("w2", MID, C2),
            piece("w3", MID, C3),
            piece("w4", MID, C4),
        ];
        assert_eq!(of(&h, &star(), &untouched).state, Standing::Behind);
        let other = [
            piece("w1", C1, Q),
            piece("w1", Q, MID),
            piece("w2", MID, C2),
            piece("w3", MID, C3),
            piece("w4", Q, C4),
        ];
        assert_eq!(of(&h, &star(), &other).reason, Some("changed-in-both"));
        // Once it has been taken, the drawing is what Prism has, before Prism's note of it is.
        let taken = [
            piece("w1", C1, Q),
            piece("w1", Q, MID),
            piece("w2", MID, C2),
            piece("w3", Q, C3),
            piece("w4", MID, C4),
        ];
        let found = of(&h, &star(), &taken);
        assert_eq!(found.state, Standing::Same);
        assert_eq!(short(&found)[1], (Some("b5"), "bp2", "bp1", Some(60.0)));
        assert_eq!(found.points["bp2"], Q);
    }

    #[test]
    fn a_branch_that_is_gone_leaves_one_bundle() {
        let two = json!([{ "id": "b1", "a": "c1", "b": "bp1" }, { "id": "b2", "a": "bp1", "b": "bp2" }, { "id": "b3", "a": "bp2", "b": "c2" },
            { "id": "b4", "a": "bp1", "b": "c3" }, { "id": "b5", "a": "bp2", "b": "c4" }]);
        let h = harness(two.clone());
        let found = of(
            &h,
            &two,
            &[
                piece("w1", C1, MID),
                piece("w2", MID, [150.0, 0.0, 0.0]),
                piece("w3", [150.0, 0.0, 0.0], C2),
                piece("w4", MID, C3),
                piece("w5", MID, C4),
            ],
        );
        assert_eq!(found.state, Standing::Proposed);
        assert_eq!(short(&found)[1], (Some("b3"), "bp1", "c2", Some(100.0)));
        assert_eq!(found.bundles[1].from.len(), 2);
        assert_eq!(found.bundles.len(), 4);
    }
}
