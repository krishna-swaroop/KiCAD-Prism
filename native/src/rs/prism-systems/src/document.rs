//! The stored `prism.system.v4` document (PHASE1-DESIGN §4.2): authored decisions only.

use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};

/// The document's schema id.
pub const SCHEMA: &str = "prism.system.v4";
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
    #[serde(default)]
    pub dismissed_subport_suggestions: Vec<String>,
    #[serde(default)]
    pub dismissed_suggestions: Vec<String>,
    #[serde(default)]
    pub accepted_findings: Vec<AcceptedFinding>,
    /// Harnesses (phase 2, D36); absent in documents that have none.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub harnesses: Vec<crate::harness::Harness>,
    /// Sheet layout: item id → layout object. The engine never reads it.
    #[serde(default)]
    pub layout: Map<String, Value>,
    #[serde(default)]
    pub retired_ids: Vec<String>,
    /// 3D free poses (phase 3, D50): occurrence id → pose in the root's body frame.
    #[serde(default, skip_serializing_if = "std::collections::BTreeMap::is_empty")]
    pub layout3d: std::collections::BTreeMap<String, FreePose>,
    /// The occurrence the 3D frame is rooted at (D49); unset means the first occurrence.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub root_occurrence: Option<String>,
    /// Pathways (R4): guides every harness route follows; absent in documents that have none.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub pathways: Vec<Pathway>,
}

/// A pathway (R4): a polyline of guide points in the root body frame, mm, shared by every
/// harness. Pathways whose points meet join into one network.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct Pathway {
    pub id: String,
    pub name: String,
    pub points: Vec<crate::harness::Point>,
}

/// A free 3D pose (D50): mm, and degrees about fixed X, then Y, then Z.
#[derive(Clone, Copy, Debug, Default, Deserialize, Serialize, PartialEq)]
pub struct FreePose {
    pub x: f64,
    pub y: f64,
    pub z: f64,
    pub rx: f64,
    pub ry: f64,
    pub rz: f64,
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

    /// The occurrence with this id.
    pub fn occurrence(&self, id: &str) -> Option<&Occurrence> {
        self.occurrences.iter().find(|o| o.id == id)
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
    pub source: Source,
}

/// A pinned source (D19). A board names `projectId`, `commit` and `follow`; a device
/// `componentId` and `revisionId`; a package `systemId` and `release`.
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
    pub release: Option<i64>,
}

/// One end of a connection, sub-port or export: an occurrence's connector, maybe one sub-port of it.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct End {
    pub occ: String,
    pub conn: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub subport: Option<String>,
}

/// Electrical and routing intent attached to a logical connection.
#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct LogicalRequirements {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub signal_class: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub max_current_a: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub max_drop_mv: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub shielded: Option<bool>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub twisted_pair: Option<bool>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub emc_class: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub note: Option<String>,
}

/// A connection between two connectors or sub-ports (`b2b` direct mate, or `logical` electrical link).
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct Connection {
    pub id: String,
    pub kind: String,
    pub a: End,
    pub b: End,
    /// The authored pin mapping (D35); absent when the catalog or logical matcher decides.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mapping: Option<AuthoredMapping>,
    /// Electrical/routing intent for `logical` connections.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub requirements: Option<LogicalRequirements>,
}

/// A pin mapping the system's author decided (D35): pin number to pin number,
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
    /// The connector names each occurrence's connections, sub-ports and exports name (D35).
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

/// A named, ordered set of one connector's pins (D33).
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct Subport {
    pub id: String,
    pub occ: String,
    pub conn: String,
    pub name: String,
    pub pins: Vec<String>,
}

/// One connector or sub-port the system offers as its interface (D31).
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct Export {
    pub id: String,
    pub name: String,
    pub end: End,
}

/// A finding someone accepted, with the note D27 requires.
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
