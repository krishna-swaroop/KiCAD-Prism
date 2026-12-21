//! The queries, and the request vocabulary they share: targets (component,
//! pad, net, point), layer sets and net patterns.

pub mod coupling;
pub mod delay;
pub mod digest;
pub mod distance;
pub mod nearest;
pub mod plane;
pub mod route;
pub mod spatial;
pub mod voids;

use crate::board::{Board, Piece};
use crate::error::LayoutError;
use crate::geom::shape::Shape;
use crate::geom::{Pt, round_mm};
use regex::Regex;
use serde::Deserialize;
use serde::de::DeserializeOwned;
use serde_json::{Map, Value, json};

/// Parse `request` into `T`, naming what is wrong.
pub fn parse<T: DeserializeOwned>(request: &Value) -> Result<T, LayoutError> {
    T::deserialize(request).map_err(|e| LayoutError::request("invalid-request", e.to_string()))
}

/// Something on the board a query is about.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields, default)]
pub struct Target {
    pub component: Option<String>,
    pub pin: Option<String>,
    /// A regular expression over pin names.
    pub pin_name: Option<String>,
    /// A net name, or a pattern with `*` and `?`.
    pub net: Option<String>,
    /// `REF.pin`.
    pub pad: Option<String>,
    pub point: Option<[f64; 2]>,
}

/// The copper (and bare positions) a [`Target`] names.
#[derive(Debug, Default)]
pub struct Selection {
    pub pieces: Vec<u32>,
    /// Positions with no copper of their own: a point, or a part with none.
    pub points: Vec<Pt>,
    pub component: Option<usize>,
    pub nets: Vec<usize>,
    pub label: String,
}

impl Selection {
    /// Every shape selected, with its piece when it has one.
    pub fn shapes<'a>(&self, board: &'a Board) -> Vec<(Shape, Option<&'a Piece>)> {
        let mut shapes: Vec<(Shape, Option<&Piece>)> = self
            .pieces
            .iter()
            .map(|i| {
                let piece = &board.pieces[*i as usize];
                (piece.shape.clone(), Some(piece))
            })
            .collect();
        shapes.extend(self.points.iter().map(|p| (Shape::point(*p), None)));
        shapes
    }

    /// The centre of everything selected.
    #[must_use]
    pub fn center(&self, board: &Board) -> Pt {
        let mut bounds = crate::geom::BBox::empty();
        for (shape, _) in self.shapes(board) {
            bounds.include_box(&shape.bbox());
        }
        if bounds.is_empty() {
            Pt::default()
        } else {
            bounds.center()
        }
    }
}

/// Turn a `*`/`?` pattern into an anchored expression.
fn glob(pattern: &str) -> Result<Regex, LayoutError> {
    let mut expression = String::from("^");
    for character in pattern.chars() {
        match character {
            '*' => expression.push_str(".*"),
            '?' => expression.push('.'),
            other => expression.push_str(&regex::escape(&other.to_string())),
        }
    }
    expression.push('$');
    regex(&expression)
}

/// A compiled expression from a request.
pub fn regex(expression: &str) -> Result<Regex, LayoutError> {
    Regex::new(expression).map_err(|e| LayoutError::request("invalid-pattern", e.to_string()))
}

/// The nets named by `patterns`: an exact name first, else a `*`/`?` pattern.
/// Every pattern must match something.
pub fn nets_matching(board: &Board, patterns: &[String]) -> Result<Vec<usize>, LayoutError> {
    let mut found = Vec::new();
    for pattern in patterns {
        if let Some(net) = board.net(pattern).filter(|n| *n != 0) {
            found.push(net);
            continue;
        }
        let expression = glob(pattern)?;
        let before = found.len();
        found.extend((1..board.nets.len()).filter(|i| expression.is_match(board.net_name(*i))));
        if found.len() == before {
            return Err(LayoutError::request(
                "unknown-net",
                format!("no net matches {pattern:?}"),
            ));
        }
    }
    found.sort_unstable();
    found.dedup();
    Ok(found)
}

/// The component called `refdes`.
pub fn component(board: &Board, refdes: &str) -> Result<usize, LayoutError> {
    board.component(refdes).ok_or_else(|| {
        LayoutError::request("unknown-component", format!("no component {refdes:?}"))
    })
}

fn component_pieces(board: &Board, comp: usize, target: &Target) -> Result<Vec<u32>, LayoutError> {
    let names = target.pin_name.as_deref().map(regex).transpose()?;
    Ok(board.components[comp]
        .pieces
        .iter()
        .copied()
        .filter(|&i| {
            let piece = &board.pieces[i as usize];
            let pin_matches = target
                .pin
                .as_ref()
                .is_none_or(|p| piece.pad.as_ref() == Some(p));
            let name_matches = names
                .as_ref()
                .is_none_or(|re| board.pin_name(piece).is_some_and(|n| re.is_match(n)));
            pin_matches && name_matches
        })
        .collect())
}

fn select_part(board: &Board, refdes: &str, target: &Target) -> Result<Selection, LayoutError> {
    let comp = component(board, refdes)?;
    let pieces = component_pieces(board, comp, target)?;
    let filtered = target.pin.is_some() || target.pin_name.is_some();
    if pieces.is_empty() && filtered {
        return Err(LayoutError::request(
            "unknown-pin",
            format!("{refdes} has no matching pad"),
        ));
    }
    let points = if pieces.is_empty() {
        vec![board.components[comp].position]
    } else {
        Vec::new()
    };
    let label = match &target.pin {
        Some(pin) => format!("{refdes}.{pin}"),
        None => refdes.to_owned(),
    };
    Ok(Selection {
        pieces,
        points,
        component: Some(comp),
        nets: Vec::new(),
        label,
    })
}

/// Resolve `target` on `board`.
pub fn select(board: &Board, target: &Target) -> Result<Selection, LayoutError> {
    if let Some(pad) = &target.pad {
        let (refdes, pin) = pad.rsplit_once('.').ok_or_else(|| {
            LayoutError::request("invalid-pad", format!("{pad:?} is not REF.pin"))
        })?;
        let filtered = Target {
            pin: Some(pin.to_owned()),
            ..target.clone()
        };
        return select_part(board, refdes, &filtered);
    }
    if let Some(refdes) = &target.component {
        return select_part(board, refdes, target);
    }
    if let Some(pattern) = &target.net {
        let nets = nets_matching(board, std::slice::from_ref(pattern))?;
        return Ok(Selection {
            pieces: nets
                .iter()
                .flat_map(|n| board.net_pieces[*n].iter().copied())
                .collect(),
            points: Vec::new(),
            component: None,
            nets,
            label: pattern.clone(),
        });
    }
    if let Some([x, y]) = target.point {
        return Ok(Selection {
            points: vec![Pt::new(x, y)],
            label: format!("({x}, {y})"),
            ..Selection::default()
        });
    }
    Err(LayoutError::request(
        "empty-target",
        "a target takes component, pad, net or point",
    ))
}

/// A layer set of a request: `"all"`, one name, or a list of names.
#[derive(Clone, Debug, Deserialize)]
#[serde(untagged)]
pub enum Layers {
    One(String),
    Many(Vec<String>),
}

impl Layers {
    /// The conductor indexes named.
    pub fn resolve(&self, board: &Board) -> Result<Vec<usize>, LayoutError> {
        let names: Vec<&str> = match self {
            Self::One(name) if name == "all" => return Ok((0..board.conductors.len()).collect()),
            Self::One(name) => vec![name],
            Self::Many(names) => names.iter().map(String::as_str).collect(),
        };
        names
            .into_iter()
            .map(|name| {
                board.conductor(name).ok_or_else(|| {
                    LayoutError::request("unknown-layer", format!("no copper layer {name:?}"))
                })
            })
            .collect()
    }
}

/// The identity of one piece in a result.
#[must_use]
pub fn describe(board: &Board, piece: &Piece) -> Value {
    let mut out = Map::new();
    out.insert("kind".into(), json!(piece.kind.as_str()));
    out.insert("layer".into(), json!(board.layer(piece.slice)));
    out.insert("net".into(), json!(board.net_name(piece.net)));
    if let Some(comp) = piece.comp {
        out.insert("ref".into(), json!(board.components[comp].refdes));
    }
    if let Some(pad) = &piece.pad {
        out.insert("pad".into(), json!(pad));
    }
    if let Some(name) = board.pin_name(piece) {
        out.insert("pin_name".into(), json!(name));
    }
    out.insert("op_index".into(), json!(piece.op));
    Value::Object(out)
}

/// `[x, y]` rounded to the nanometre.
#[must_use]
pub fn xy(point: Pt) -> Value {
    json!(point.json())
}

/// A millimetre length for output.
#[must_use]
pub fn length(value: f64) -> Value {
    json!(round_mm(value))
}

/// Keep at most `limit` rows and say how many were cut.
pub fn capped(mut rows: Vec<Value>, limit: usize) -> (Vec<Value>, usize) {
    let omitted = rows.len().saturating_sub(limit);
    rows.truncate(limit);
    (rows, omitted)
}
