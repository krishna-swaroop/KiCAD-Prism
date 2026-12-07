//! Harnesses (PHASE2-DESIGN §2, D36–D44): ends, breakouts and patch connectors joined by
//! bundles, and the wires between end cavities. Authored decisions only; routes, signals,
//! segments and assemblies are derived.

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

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
    /// Cables and twisted groups (F7); a wire names its cable and core.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub cables: Vec<Cable>,
    /// How designators are numbered (F16); unset is static.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub numbering: Option<Numbering>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub retired_ids: Vec<String>,
}

/// How a harness numbers its designators (F16).
#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Numbering {
    /// In the order things were added.
    Static,
    /// By place on the harness schematic.
    Position,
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
            .chain(self.cables.iter().map(|c| c.id.as_str()))
    }

    /// The cable with this id.
    pub fn cable(&self, id: &str) -> Option<&Cable> {
        self.cables.iter().find(|c| c.id == id)
    }

    /// An unused id with this prefix: not live, never retired, not in `taken`.
    #[must_use]
    pub fn free_id(&self, prefix: &str, taken: &[String]) -> String {
        (1..)
            .map(|n| format!("{prefix}{n}"))
            .find(|id| {
                !self.ids().any(|x| x == id)
                    && !self.retired_ids.contains(id)
                    && !taken.contains(id)
            })
            .expect("an unused id")
    }

    /// Turn the twist groups of documents written before cables (`wire.twist`) into
    /// unjacketed cables, cores numbered in wire order, and a free-standing backshell into an
    /// accessory.
    pub fn upgrade(&mut self) {
        let mut groups: Vec<(String, String)> = Vec::new();
        for i in 0..self.wires.len() {
            let Some(twist) = self.wires[i].twist.take() else {
                continue;
            };
            let id = match groups.iter().find(|(name, _)| *name == twist) {
                Some((_, id)) => id.clone(),
                None => {
                    let id = self.free_id("cb", &[]);
                    self.cables.push(Cable {
                        id: id.clone(),
                        name: twist.clone(),
                        jacket: false,
                        shield: false,
                        mpn: None,
                        lay_mm: None,
                    });
                    groups.push((twist, id.clone()));
                    id
                }
            };
            let core = self.next_core(&id);
            self.wires[i].cable = Some(Core { cable: id, core });
        }
        for end in &mut self.ends {
            if let Some(mpn) = end.backshell.take() {
                end.put_accessory(Accessory {
                    kind: AccessoryKind::Backshell,
                    mpn,
                    qty: None,
                });
            }
        }
    }

    /// The next free numbered core of a cable.
    #[must_use]
    pub fn next_core(&self, cable: &str) -> String {
        let used = |n: &String| {
            self.wires.iter().any(|w| {
                w.cable
                    .as_ref()
                    .is_some_and(|c| c.cable == cable && &c.core == n)
            })
        };
        (1..)
            .map(|n: u32| n.to_string())
            .find(|n| !used(n))
            .expect("a free core")
    }

    /// The wires of a cable, in document order.
    pub fn cores<'a>(&'a self, cable: &'a str) -> impl Iterator<Item = &'a Wire> + 'a {
        self.wires
            .iter()
            .filter(move |w| w.cable.as_ref().is_some_and(|c| c.cable == cable))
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

    /// Whether `id` is a splice.
    pub fn is_splice(&self, id: &str) -> bool {
        self.node(id).is_some_and(|n| n.kind == NodeKind::Splice)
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
    /// The construction new and unspecified wires take (F21).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub spec: Option<crate::wire_spec::WireSpec>,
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
    /// Read only, from documents written before accessories; [`Harness::upgrade`] moves it.
    #[serde(default, skip_serializing)]
    pub backshell: Option<String>,
    /// Contact parts for single cavities, over the end's `contact` (F6).
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub contacts: BTreeMap<String, String>,
    /// The connector's other parts, one per kind (F6).
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub accessories: Vec<Accessory>,
}

/// A connector accessory (F6): a part and how many. A cavity plug's count is the end's
/// unwired cavities, so it has none.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct Accessory {
    pub kind: AccessoryKind,
    pub mpn: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub qty: Option<u32>,
}

/// What an accessory is.
#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq, PartialOrd, Ord)]
#[serde(rename_all = "kebab-case")]
pub enum AccessoryKind {
    Backshell,
    Boot,
    DustCover,
    Lock,
    Seal,
    CavityPlug,
}

impl AccessoryKind {
    pub const ALL: [Self; 6] = [
        Self::Backshell,
        Self::Boot,
        Self::DustCover,
        Self::Lock,
        Self::Seal,
        Self::CavityPlug,
    ];

    /// As documents and the BOM name it.
    #[must_use]
    pub fn name(self) -> &'static str {
        match self {
            Self::Backshell => "backshell",
            Self::Boot => "boot",
            Self::DustCover => "dust-cover",
            Self::Lock => "lock",
            Self::Seal => "seal",
            Self::CavityPlug => "cavity-plug",
        }
    }

    /// From its name.
    #[must_use]
    pub fn parse(name: &str) -> Option<Self> {
        Self::ALL.into_iter().find(|k| k.name() == name)
    }
}

/// A bundle's covering (F6): sleeving, heat-shrink, tape, conduit or braid along its length.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct Covering {
    pub kind: CoveringKind,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mpn: Option<String>,
}

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum CoveringKind {
    Sleeve,
    HeatShrink,
    Tape,
    Conduit,
    Braid,
}

impl CoveringKind {
    pub const ALL: [Self; 5] = [
        Self::Sleeve,
        Self::HeatShrink,
        Self::Tape,
        Self::Conduit,
        Self::Braid,
    ];

    #[must_use]
    pub fn name(self) -> &'static str {
        match self {
            Self::Sleeve => "sleeve",
            Self::HeatShrink => "heat-shrink",
            Self::Tape => "tape",
            Self::Conduit => "conduit",
            Self::Braid => "braid",
        }
    }

    #[must_use]
    pub fn parse(name: &str) -> Option<Self> {
        Self::ALL.into_iter().find(|k| k.name() == name)
    }
}

impl HarnessEnd {
    /// The accessory of a kind.
    #[must_use]
    pub fn accessory(&self, kind: AccessoryKind) -> Option<&Accessory> {
        self.accessories.iter().find(|a| a.kind == kind)
    }

    /// The contact part of a cavity: its own, else the end's.
    #[must_use]
    pub fn contact_of(&self, cavity: &str) -> Option<&String> {
        self.contacts.get(cavity).or(self.contact.as_ref())
    }

    /// Put an accessory in, replacing one of its kind; kinds stay in [`AccessoryKind`] order.
    pub fn put_accessory(&mut self, accessory: Accessory) {
        self.accessories.retain(|a| a.kind != accessory.kind);
        self.accessories.push(accessory);
        self.accessories.sort_by_key(|a| a.kind);
    }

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
    /// Where wires join (F8): a wire end may name it instead of a port's cavity.
    Splice,
}

impl NodeKind {
    /// As the view names it.
    #[must_use]
    pub fn name(self) -> &'static str {
        match self {
            Self::Breakout => "breakout",
            Self::Patch => "patch",
            Self::Splice => "splice",
        }
    }
}

/// A breakout, a patch connector or a splice.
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
    /// A splice's part.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mpn: Option<String>,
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
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub covering: Option<Covering>,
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

/// Where a wire end lands at a harness end without a cavity: on the backshell (a shield or
/// drain), or nowhere (a cut-back, floating end).
#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum Termination {
    Backshell,
    Open,
}

impl Termination {
    pub const ALL: [Self; 2] = [Self::Backshell, Self::Open];

    #[must_use]
    pub fn name(self) -> &'static str {
        match self {
            Self::Backshell => "backshell",
            Self::Open => "open",
        }
    }

    #[must_use]
    pub fn parse(text: &str) -> Option<Self> {
        Self::ALL.into_iter().find(|t| t.name() == text)
    }
}

/// One end of a wire: a harness end and the cavity (the mated connector's pin number), a
/// harness end and a [`Termination`], or a splice node and no cavity.
#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq, Eq)]
pub struct WireEnd {
    pub end: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub cavity: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub termination: Option<Termination>,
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
    /// A typed signal name, in place of the one taken from the board nets (F10).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub signal: Option<String>,
    /// The cable and core the wire is (F7).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub cable: Option<Core>,
    /// Read only, from documents written before cables; [`Harness::upgrade`] moves it.
    #[serde(default, skip_serializing)]
    pub twist: Option<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub via: Vec<Via>,
    /// Its construction, over the harness default's (F21).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub spec: Option<crate::wire_spec::WireSpec>,
    /// Optional design current carried by this wire, A.
    #[serde(default, rename = "currentA", skip_serializing_if = "Option::is_none")]
    pub current_a: Option<f64>,
}

/// The shield's core name: the shield is a conductor of its cable, wired like a core.
pub const SHIELD_CORE: &str = "S";

/// A cable (F7): a jacketed bundle of cores with an optional shield, or, without a jacket,
/// wires twisted together. Its cores are the wires that name it.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct Cable {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub jacket: bool,
    #[serde(default)]
    pub shield: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mpn: Option<String>,
    /// The twist's lay length, mm: one full turn of the cores.
    #[serde(default, rename = "layMm", skip_serializing_if = "Option::is_none")]
    pub lay_mm: Option<f64>,
}

/// A wire's place in a cable: `1`, `2`… or [`SHIELD_CORE`].
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
pub struct Core {
    pub cable: String,
    pub core: String,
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
