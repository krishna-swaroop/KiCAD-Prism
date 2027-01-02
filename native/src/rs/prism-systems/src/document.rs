//! The stored `prism.system.v5` document: authored decisions only.

use crate::assembly::{Assembly, Part};
use crate::harness::{Harness, Measured};
use crate::patch::{Patch, Saver, Stretch, Through};
use crate::pose::{Pose, Vec3};
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use std::collections::{BTreeMap, BTreeSet};

/// The document's schema id.
pub const SCHEMA: &str = "prism.system.v5";
/// The document's schema version.
pub const VERSION: u32 = 1;

/// A system document. Absent groups read as empty.
#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Document {
    #[serde(default = "schema")]
    pub schema: String,
    #[serde(default = "version")]
    pub version: u32,
    #[serde(default)]
    pub occurrences: Vec<Occurrence>,
    #[serde(default)]
    pub connections: Vec<Connection>,
    #[serde(default)]
    pub subports: Vec<Subport>,
    #[serde(default)]
    pub exports: Vec<Export>,
    /// Where harnesses plug into each other.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub patches: Vec<Patch>,
    /// Connector savers, by `occ/conn`, or by the id of the patch connector they are on.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub savers: BTreeMap<String, Saver>,
    /// Connectors a board plugs into from either side, as `occ/conn`, that neither the catalog nor
    /// their own symbol says so of.
    #[serde(default, skip_serializing_if = "BTreeSet::is_empty")]
    pub stack_through: BTreeSet<String>,
    #[serde(default)]
    pub harnesses: Vec<Harness>,
    /// Harness id → designator letters → the highest number given out, so that no number is
    /// used twice even once its item or harness is gone.
    #[serde(default)]
    pub harness_numbers: BTreeMap<String, BTreeMap<String, u32>>,
    #[serde(default)]
    pub dismissed_subport_suggestions: Vec<String>,
    #[serde(default)]
    pub dismissed_suggestions: Vec<String>,
    #[serde(default)]
    pub accepted_findings: Vec<AcceptedFinding>,
    /// Parts that are only a 3D model: a frame, a fan, an enclosure.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub bodies: Vec<Body>,
    /// Where occurrences, bodies and patch connectors sit in 3D, in the system's frame, by id.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub poses: BTreeMap<String, Placed>,
    /// Decks and other parts of the whole that things are in.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub sections: Vec<Section>,
    /// Occurrence, body or patch connector → the section it is in.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub in_section: BTreeMap<String, String>,
    /// The mechanical team's CAD assembly, once one is brought in.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub assembly: Option<Assembly>,
    /// Occurrence, body, patch connector or section → the part of the assembly it is.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub assembly_parts: BTreeMap<String, Part>,
    /// Sheet layout: item id → layout object. The engine never reads it.
    #[serde(default)]
    pub layout: Map<String, Value>,
    #[serde(default)]
    pub retired_ids: Vec<String>,
}

fn schema() -> String {
    SCHEMA.to_owned()
}

fn version() -> u32 {
    VERSION
}

impl Document {
    /// A new, empty system.
    pub fn empty() -> Self {
        Self {
            schema: schema(),
            version: VERSION,
            ..Self::default()
        }
    }

    /// Whether the system itself says the connector is stack-through.
    pub fn marked_stack_through(&self, occ: &str, conn: &str) -> bool {
        !self.stack_through.is_empty() && self.stack_through.contains(&format!("{occ}/{conn}"))
    }

    /// The harnesses that carry any of this link, in document order.
    pub fn harnesses_of<'a>(&'a self, link: &'a str) -> impl Iterator<Item = &'a Harness> {
        self.harnesses
            .iter()
            .filter(move |h| h.links.iter().any(|s| s.link == link))
    }

    /// The harness that carries this stretch.
    pub fn harness_of(&self, stretch: &Stretch) -> Option<&Harness> {
        self.harnesses.iter().find(|h| h.links.contains(stretch))
    }

    /// The patch connector with this id.
    pub fn patch(&self, id: &str) -> Option<&Patch> {
        self.patches.iter().find(|p| p.id == id)
    }

    /// The occurrence with this id.
    pub fn occurrence(&self, id: &str) -> Option<&Occurrence> {
        self.occurrences.iter().find(|o| o.id == id)
    }
}

/// A part that is only a 3D model. It has no connectors and nothing on the sheet.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Body {
    pub id: String,
    pub name: String,
    /// The stored model's key.
    pub model: String,
}

/// A deck or other part of the whole.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Section {
    pub id: String,
    pub name: String,
}

/// A connector of a device that has no catalog part: its pins are numbered from 1 unless `pins`
/// lists them.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct TypedConnector {
    pub name: String,
    pub pin_count: u32,
    /// Every pin, in order, once someone has given their names; `pin_count` of them.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub pins: Option<Vec<TypedPin>>,
    /// Its MPN.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub part: Option<String>,
    /// Where it is on the device's shape.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub at: Option<Spot>,
}

/// A pin as its maker lists it.
#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct TypedPin {
    /// What the housing calls it, such as `12`, `A3` or `c`.
    pub number: String,
    /// The signal on it.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub name: Option<String>,
    /// The device's pins with the same label, on any connector, are one net inside it.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub joined: Option<String>,
    /// The maker says to leave it open.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub no_connect: bool,
}

/// A point on a shape and the way it faces, in the thing's own frame.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Spot {
    pub point_mm: [f64; 3],
    /// Unit length.
    pub normal: [f64; 3],
}

/// A pose someone set, and the CAD design it was read from.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(from = "PlacedFields")]
pub struct Placed {
    #[serde(flatten)]
    pub pose: Pose,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub measured: Option<Measured>,
}

/// [`Placed`] as it is read: a flattened field cannot read numbers from text with
/// serde_json's `arbitrary_precision`.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct PlacedFields {
    translation_mm: Vec3,
    rotation: [f64; 4],
    #[serde(default)]
    measured: Option<Measured>,
}

impl From<PlacedFields> for Placed {
    fn from(read: PlacedFields) -> Self {
        Self {
            pose: Pose {
                translation_mm: read.translation_mm,
                rotation: read.rotation,
            },
            measured: read.measured,
        }
    }
}

/// What an occurrence places.
#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Kind {
    Board,
    Device,
    Package,
}

impl Kind {
    /// The kind's name as the document spells it.
    pub fn as_str(self) -> &'static str {
        match self {
            Kind::Board => "board",
            Kind::Device => "device",
            Kind::Package => "package",
        }
    }
}

/// One placed board, device or package.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct Occurrence {
    pub id: String,
    pub name: String,
    pub kind: Kind,
    #[serde(default)]
    pub source: Source,
    /// A device's own connectors, when it has no catalog part. Its source is then empty.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub connectors: Option<Vec<TypedConnector>>,
}

/// A pinned source. A board names `projectId`, `commit` and `follow`; a device
/// `componentId` and `revisionId`; a package `systemId` and `revision`.
#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Source {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub project_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub commit: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub follow: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub component_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub revision_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub system_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub revision: Option<i64>,
}

/// One end of a connection, sub-port or export: an occurrence's connector, maybe one sub-port of it.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct End {
    pub occ: String,
    pub conn: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub subport: Option<String>,
}

/// A connection between two connectors or sub-ports (a `mate`, board to board, or a `link` that a harness will carry).
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Connection {
    pub id: String,
    pub kind: String,
    pub a: End,
    pub b: End,
    /// The authored pin mapping; absent when the catalog decides (a mate) or nobody has yet (a link).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mapping: Option<AuthoredMapping>,
    /// The patch connectors a link goes through, from `a` to `b`.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub through: Vec<Through>,
    /// The sides of its stack-through connectors a mate takes.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub faces: Option<Faces>,
    /// The space between the two boards of a mate, mm.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub gap_mm: Option<f64>,
    /// A link for testing only: it does not fly.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub test_only: bool,
}

/// A side of a stack-through connector.
#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Face {
    Top,
    Bottom,
}

impl Face {
    /// The side that plugs into this one.
    #[must_use]
    pub fn other(self) -> Self {
        match self {
            Self::Top => Self::Bottom,
            Self::Bottom => Self::Top,
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::Top => "top",
            Self::Bottom => "bottom",
        }
    }
}

/// The side each end of a mate takes, where its connector is stack-through.
#[derive(Clone, Copy, Debug, Default, Deserialize, Serialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub struct Faces {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub a: Option<Face>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub b: Option<Face>,
}

/// A pin mapping the system's author decided: pin number to pin number,
/// or an explicit pin map in the author's order.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(tag = "kind", rename_all = "kebab-case")]
pub enum AuthoredMapping {
    /// Each pin meets the pin with the same number.
    ByNumber,
    /// `a pin → b pin`.
    PinMap {
        #[serde(rename = "pinMap")]
        pin_map: serde_json::Map<String, serde_json::Value>,
    },
}

impl Document {
    /// The connector names each occurrence's connections, sub-ports and exports name.
    #[must_use]
    pub fn named_ends(&self, occ: &str) -> Vec<String> {
        let ends = self
            .connections
            .iter()
            .flat_map(|c| [(&c.a.occ, &c.a.conn), (&c.b.occ, &c.b.conn)])
            .chain(self.subports.iter().map(|s| (&s.occ, &s.conn)))
            .chain(self.exports.iter().map(|e| (&e.end.occ, &e.end.conn)));
        let mut names: Vec<String> = ends
            .filter(|(o, _)| o.as_str() == occ)
            .map(|(_, c)| c.clone())
            .collect();
        names.sort();
        names.dedup();
        names
    }
}

/// A named, ordered set of one connector's pins.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct Subport {
    pub id: String,
    pub occ: String,
    pub conn: String,
    pub name: String,
    pub pins: Vec<String>,
}

/// One connector or sub-port the system offers as its interface.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct Export {
    pub id: String,
    pub name: String,
    pub end: End,
}

/// A finding someone accepted, with the note it requires.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct AcceptedFinding {
    pub key: String,
    pub note: String,
    pub by: String,
    pub at: String,
    /// Canonical payload digest of the accepted finding; when present, acceptance only
    /// applies while the newly derived finding has the same fingerprint.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub fingerprint: Option<String>,
}
