//! Harnesses (PHASE2-DESIGN §2, D36–D44): ends, breakouts and patch connectors joined by
//! bundles, and the wires between end cavities. Authored decisions only; routes, signals,
//! segments and assemblies are derived.

use serde::{Deserialize, Serialize};

/// One harness: its own ids for ends, nodes, bundles and wires, never reused.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Harness {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub defaults: Defaults,
    #[serde(default)]
    pub ends: Vec<HarnessEnd>,
    #[serde(default)]
    pub nodes: Vec<Node>,
    #[serde(default)]
    pub bundles: Vec<Bundle>,
    #[serde(default)]
    pub wires: Vec<Wire>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub retired_ids: Vec<String>,
}

impl Harness {
    /// Every live id inside the harness.
    pub fn ids(&self) -> impl Iterator<Item = &str> {
        self.ends
            .iter()
            .map(|e| e.id.as_str())
            .chain(self.nodes.iter().map(|n| n.id.as_str()))
            .chain(self.bundles.iter().map(|b| b.id.as_str()))
            .chain(self.wires.iter().map(|w| w.id.as_str()))
    }

    /// The end with this id.
    pub fn end(&self, id: &str) -> Option<&HarnessEnd> {
        self.ends.iter().find(|e| e.id == id)
    }

    /// The node with this id.
    pub fn node(&self, id: &str) -> Option<&Node> {
        self.nodes.iter().find(|n| n.id == id)
    }

    /// The side of the end at `index`: its own, else left for the first end and right after.
    #[must_use]
    pub fn side(&self, index: usize) -> Side {
        self.ends[index]
            .side
            .unwrap_or(if index == 0 { Side::Left } else { Side::Right })
    }

    /// Whether `id` is an end or a node, the things a bundle joins.
    pub fn is_point(&self, id: &str) -> bool {
        self.end(id).is_some() || self.node(id).is_some()
    }
}

/// What new wires take, and the length each end adds to a wire (D42, D44).
#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Defaults {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub awg: Option<u32>,
    #[serde(default, rename = "type", skip_serializing_if = "Option::is_none")]
    pub wire_type: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub end_allowance_mm: Option<f64>,
    /// Minimum bend radius as a multiple of the bundle's outer diameter (phase 3, D56);
    /// unset means no bend check.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub bend_ratio: Option<f64>,
}

/// A harness end: a port of the harness block (D-H1). Bound, it is the cable side of an
/// occurrence's connector, or of one sub-port of it; several harnesses may share a
/// connector through distinct sub-ports (D-H11). Unbound, it is a port nothing is wired to.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct HarnessEnd {
    pub id: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub occ: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub conn: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub subport: Option<String>,
    /// The block side the port sits on; unset, the first end is left and the rest right.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub side: Option<Side>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub housing: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub contact: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub backshell: Option<String>,
}

impl HarnessEnd {
    /// The occurrence and connector the end is bound to.
    #[must_use]
    pub fn bound(&self) -> Option<(&str, &str)> {
        Some((self.occ.as_deref()?, self.conn.as_deref()?))
    }
}

/// A side of the harness block.
#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Side {
    Left,
    Right,
}

impl Side {
    /// As the view names it.
    #[must_use]
    pub fn name(self) -> &'static str {
        match self {
            Self::Left => "left",
            Self::Right => "right",
        }
    }
}

/// What a node is.
#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum NodeKind {
    /// Where bundles part; lengths are measured to it.
    Breakout,
    /// A plug and receptacle pair that splits the harness into assemblies (D39).
    Patch,
}

/// A breakout or a patch connector.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct Node {
    pub id: String,
    pub kind: NodeKind,
    pub name: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub ways: Option<u32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub plug: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub receptacle: Option<String>,
    /// Where the node sits in 3D, in the root body frame (phase 3, D54).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub pose: Option<crate::document::FreePose>,
}

/// A run of wires between two ends or nodes; the bundles of a harness form a tree.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Bundle {
    pub id: String,
    pub a: String,
    pub b: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub length_mm: Option<f64>,
    /// Waypoints from `a` to `b` in the root body frame, mm (phase 3, D54); the ends are
    /// anchored at `a` and `b`, so an empty route is a straight run.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub route: Option<Vec<Point>>,
}

/// A 3D point in the root body frame, mm.
#[derive(Clone, Copy, Debug, Default, Deserialize, Serialize, PartialEq)]
pub struct Point {
    pub x: f64,
    pub y: f64,
    pub z: f64,
}

impl Point {
    /// As an array.
    #[must_use]
    pub fn xyz(self) -> [f64; 3] {
        [self.x, self.y, self.z]
    }
}

/// One end of a wire: a harness end and the cavity (the mated connector's pin number).
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
pub struct WireEnd {
    pub end: String,
    pub cavity: String,
}

/// A wire's cavity in a patch connector it passes through.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
pub struct Via {
    pub node: String,
    pub cavity: String,
}

/// Insulation colour, with an optional stripe.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
pub struct Colour {
    pub base: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub stripe: Option<String>,
}

/// A wire from cavity to cavity (D38). Its route is the bundle path between its ends.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct Wire {
    pub id: String,
    pub a: WireEnd,
    pub b: WireEnd,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub awg: Option<u32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub colour: Option<Colour>,
    #[serde(default, rename = "type", skip_serializing_if = "Option::is_none")]
    pub wire_type: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub twist: Option<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub via: Vec<Via>,
}

/// The bundle path between two points of a bundle forest, as bundle ids in order; `None`
/// when they are not joined. Bundles that close a loop are skipped (a finding reports them).
#[must_use]
pub fn route(bundles: &[Bundle], from: &str, to: &str) -> Option<Vec<String>> {
    if from == to {
        return Some(Vec::new());
    }
    let mut seen = vec![from.to_owned()];
    let mut frontier = vec![(from.to_owned(), Vec::<String>::new())];
    while let Some((at, path)) = frontier.pop() {
        for bundle in bundles {
            let next = if bundle.a == at {
                &bundle.b
            } else if bundle.b == at {
                &bundle.a
            } else {
                continue;
            };
            if seen.contains(next) {
                continue;
            }
            let mut path = path.clone();
            path.push(bundle.id.clone());
            if next == to {
                return Some(path);
            }
            seen.push(next.clone());
            frontier.push((next.clone(), path));
        }
    }
    None
}
