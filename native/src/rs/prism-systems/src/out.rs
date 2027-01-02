//! The derived view's documents, field for field as the Python engine wrote them
//! (the API, SDK and MCP serve them unchanged): a missing value is `null`.

use crate::connector::{Datum, Pad, Pin};
use crate::derive::HarnessOut;
use crate::derive::SystemBomLine;
use crate::document::{AuthoredMapping, End, Faces, Source};
use crate::harness::Measured;
use crate::patch::{Mounting, PatchKind, PatchPin, Through};
use crate::pose::{Pose, Vec3};
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use std::collections::BTreeMap;

/// A pin as the view shows it.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct PinOut {
    pub number: String,
    pub name: Option<String>,
    #[serde(rename = "type")]
    pub kind: Option<String>,
    pub net: Option<String>,
    /// Pins with the same group share a net: on an export in this system, on a device inside it.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub group: Option<u32>,
}

impl From<&Pin> for PinOut {
    fn from(pin: &Pin) -> Self {
        Self {
            number: pin.number.clone(),
            name: pin.name.clone(),
            kind: pin.kind.clone(),
            net: pin.net.clone(),
            group: pin.group.filter(|_| pin.device),
        }
    }
}

/// A catalog part as a connector names it.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PartRef {
    /// None for a part the catalog does not have.
    pub component_id: Option<String>,
    pub mpn: String,
    pub name: Option<String>,
    pub manufacturer: Option<String>,
}

/// A connector of an occurrence.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ConnectorOut {
    pub name: String,
    pub mpn: Option<String>,
    pub part: Option<PartRef>,
    pub mount: Option<String>,
    pub has_datum: bool,
    pub pin_count: usize,
    pub pins: Vec<PinOut>,
}

/// An occurrence with its source status, its change candidate and its connectors.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct OccurrenceOut {
    pub id: String,
    pub name: String,
    pub kind: &'static str,
    pub source: Source,
    pub status: &'static str,
    pub change: Option<Source>,
    pub connectors: Vec<ConnectorOut>,
}

/// The pair data a connection used.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PairOut {
    pub mated_gap_mm: Option<f64>,
    pub mated_gap_tol_mm: Option<f64>,
    pub key_relation: Option<String>,
    pub pin_map: Option<Map<String, Value>>,
}

/// One mapped pin pair of a connection and the system net it joins.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct PinRow {
    pub a: PinOut,
    pub b: PinOut,
    pub net: String,
}

/// A pin of one end that the mapping gives no partner.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Unpaired {
    /// `a` or `b`.
    pub side: &'static str,
    pub pin: PinOut,
}

/// A connection with its pin mapping.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct ConnectionOut {
    pub id: String,
    pub kind: String,
    pub a: End,
    pub b: End,
    pub status: &'static str,
    pub basis: Option<&'static str>,
    /// The authored mapping; null when the catalog decides.
    pub mapping: Option<AuthoredMapping>,
    pub pair: Option<PairOut>,
    pub pins: Vec<PinRow>,
    /// Pins without a partner: A's, then B's, each in connector order.
    pub unpaired: Vec<Unpaired>,
    /// Free pins whose net or pin names agree, unless the catalog maps the connection. They
    /// join no nets until the author accepts them into the mapping.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub proposed: Vec<ProposedPair>,
    /// The harnesses that carry a link. Their wires then join the nets, not the mapping, which
    /// says what they should join.
    pub harnesses: Vec<String>,
    /// The patch connectors a link goes through, from `a`.
    pub through: Vec<Through>,
    /// The link's way, stretch by stretch, for pins that go the same way.
    pub stretches: Vec<StretchOut>,
    /// How many of a link's mapped pins are wired from end to end.
    pub wired: usize,
    /// The side each end of a mate takes, where its connector is stack-through.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub faces: Option<Faces>,
    /// The space between a mate's boards, where someone set it, mm.
    #[serde(rename = "gapMm", skip_serializing_if = "Option::is_none")]
    pub gap_mm: Option<f64>,
    /// The link is for testing only.
    #[serde(rename = "testOnly")]
    pub test_only: bool,
}

/// A link between two patch connectors, or one and the link's own end (null).
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct StretchOut {
    pub from: Option<String>,
    pub to: Option<String>,
    /// The harness that carries it; null while none does.
    pub harness: Option<String>,
    /// How many of the link's mapped pins go this way.
    pub pins: usize,
    /// How many of them have a wire here.
    pub wired: usize,
}

/// A patch connector: its pinout, and what plugs into it.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PatchOut {
    pub id: String,
    pub name: String,
    pub kind: PatchKind,
    pub mounting: Mounting,
    pub pin_count: u32,
    pub part: Option<String>,
    /// The harnesses on half `a`, then those on half `b`.
    pub harnesses: [Vec<String>; 2],
    pub pins: Vec<PatchPinOut>,
}

/// One pin of a patch connector, the same on both halves.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct PatchPinOut {
    pub number: String,
    /// The link pins it carries.
    pub on: Vec<PatchPin>,
    /// What it carries, by name.
    pub net: Option<String>,
    /// The wires on it at half `a`, as `h1/w3`.
    pub a: Vec<String>,
    /// The wires on it at half `b`.
    pub b: Vec<String>,
}

/// A pin pair a link could join, for the author to accept.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct ProposedPair {
    pub a: PinOut,
    pub b: PinOut,
}

/// One board-local net in a system net.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct LocalNet {
    pub occ: String,
    pub net: String,
}

/// A system net: board nets joined through mapped mates, and net-less pins.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Net {
    pub id: String,
    pub name: Option<String>,
    pub label: String,
    pub nets: Vec<LocalNet>,
    pub pins: Vec<String>,
}

/// What a revision freezes for a package port.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Exported {
    pub mpn: Option<String>,
    pub mount: Option<String>,
    pub datum: Option<Datum>,
    pub pads: Vec<Pad>,
    /// Where it is in the system; null when that is not known.
    pub at: Option<Seat>,
}

/// Where a connector is, and the way its mating part comes off it.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Seat {
    pub point_mm: Vec3,
    /// Unit length.
    pub normal: Vec3,
    pub source: SeatSource,
    /// Where each contact comes to its mating face, by pin number; empty when only its middle is known.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub pins: BTreeMap<String, Vec3>,
    /// The mating part on it, for a harness's end.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub housing: Option<Housing>,
}

/// The body of a harness's connector: about as big as what it mates needs, not a maker's drawing.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Housing {
    /// The middle of its mating face.
    pub at_mm: Vec3,
    /// Unit length: along its rows, towards pin 1.
    pub key: Vec3,
    /// Along its rows, across them, and out of the connector it mates.
    pub size_mm: Vec3,
}

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum SeatSource {
    Catalog,
    /// Someone marked it on its shape.
    Marked,
    /// Its footprint: the side its body opens to.
    Body,
    /// The middle of its pads.
    Pads,
}

/// An export with the pins it exposes.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct ExportOut {
    pub id: String,
    pub name: String,
    pub end: End,
    pub pins: Vec<PinOut>,
    pub connector: Option<Exported>,
    /// The occurrence names the port comes from, outermost first: its end's occurrence,
    /// then that connector's own path when the end is a nested package's port.
    pub path: Vec<String>,
}

/// A finding's severity, worst first.
#[derive(Clone, Copy, Debug, Serialize, PartialEq, Eq, PartialOrd, Ord)]
#[serde(rename_all = "lowercase")]
pub enum Severity {
    Error,
    Warning,
    Info,
}

impl Severity {
    /// The severity named `name`.
    pub fn parse(name: &str) -> Option<Self> {
        match name {
            "error" => Some(Self::Error),
            "warning" => Some(Self::Warning),
            "info" => Some(Self::Info),
            _ => None,
        }
    }
}

/// Who accepted a finding, when, and why.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Acceptance {
    pub note: String,
    pub by: String,
    pub at: String,
}

/// A pin whose net the schematic and the board do not agree on.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct PinNets {
    pub number: String,
    /// None when the schematic leaves it unconnected.
    pub schematic: Option<String>,
    /// The nets its pads are on; empty when they are on none.
    pub pcb: Vec<String>,
}

/// A finding with its stable key.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Finding {
    pub key: String,
    pub code: &'static str,
    pub severity: Severity,
    pub message: String,
    pub items: Vec<String>,
    /// The pins it counts, for a net the schematic and the board do not agree on.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub pins: Vec<PinNets>,
    /// What resolves it, when Prism can do it for the user.
    pub action: Option<Action>,
    pub accepted: Option<Acceptance>,
    /// Canonical digest of the finding's failing payload so acceptances reopen if faults change.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub fingerprint: Option<String>,
}

/// What resolves a finding.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(untagged)]
pub enum Action {
    Import(ImportAction),
    Edit(EditAction),
}

/// Ops to send, as they are, to this system.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct EditAction {
    pub kind: &'static str,
    pub label: String,
    pub ops: Vec<Value>,
}

/// The catalog's project import of one component (`POST /api/catalog/import-sessions/projects`,
/// scope `component`).
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ImportAction {
    pub kind: &'static str,
    pub scope: &'static str,
    pub project_id: String,
    pub source_revision: String,
    pub selection: Selection,
}

/// Which component an import takes.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Selection {
    pub reference: String,
}

/// Open findings per severity, and how many are accepted.
#[derive(Clone, Copy, Debug, Default, Serialize, PartialEq, Eq)]
pub struct Counts {
    pub error: usize,
    pub warning: usize,
    pub info: usize,
    pub accepted: usize,
}

/// The derived view of a system.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct View {
    /// `pending` while a board is still being prepared: the view is partial.
    pub status: &'static str,
    pub occurrences: Vec<OccurrenceOut>,
    pub connections: Vec<ConnectionOut>,
    pub nets: Vec<Net>,
    pub exports: Vec<ExportOut>,
    pub harnesses: Vec<HarnessOut>,
    pub patches: Vec<PatchOut>,
    /// What to buy and cut for every harness together, then the feed-throughs and connector savers.
    pub bom: Vec<SystemBomLine>,
    /// Where every occurrence and body sits in 3D.
    pub places: Vec<BodyPose>,
    /// Sub-ports the boards' nets suggest, never stored until accepted.
    #[serde(rename = "subportSuggestions")]
    pub subport_suggestions: Vec<SubportSuggestion>,
    /// mates the catalog suggests, never stored until accepted.
    pub suggestions: Vec<MateSuggestion>,
    pub findings: Vec<Finding>,
    pub counts: Counts,
}

/// Where one occurrence or body sits, in the system's frame.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct BodyPose {
    pub id: String,
    /// `set` by someone, lined up by a `mate` at an assumed height, or `unplaced`.
    pub source: &'static str,
    /// The mate that lined it up.
    pub via: Option<String>,
    #[serde(flatten)]
    pub pose: Pose,
    /// The CAD design a set pose came from.
    pub measured: Option<Measured>,
    /// The box round it in its own frame; null when its size is not known.
    #[serde(rename = "boundsMm")]
    pub bounds_mm: Option<Bounds>,
}

/// A box: its least and greatest corner, mm.
#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Bounds {
    pub min_mm: Vec3,
    pub max_mm: Vec3,
}

impl Bounds {
    /// Holds nothing: joined with any box, it gives that box.
    pub const EMPTY: Bounds = Bounds {
        min_mm: [f64::INFINITY; 3],
        max_mm: [f64::NEG_INFINITY; 3],
    };

    /// The box round both.
    #[must_use]
    pub fn with(&self, other: &Bounds) -> Bounds {
        Bounds {
            min_mm: [0, 1, 2].map(|i| self.min_mm[i].min(other.min_mm[i])),
            max_mm: [0, 1, 2].map(|i| self.max_mm[i].max(other.max_mm[i])),
        }
    }
}

/// A suggested sub-port: `accept` is the op that stores it, once the client adds an `id`.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct SubportSuggestion {
    pub key: String,
    pub occ: String,
    pub conn: String,
    pub name: String,
    /// `sheet` or `net-family`.
    pub basis: &'static str,
    pub pins: Vec<String>,
    pub nets: Vec<String>,
    pub accept: Value,
}

/// A suggested mate between two free rigid connectors whose parts mate.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct MateSuggestion {
    /// `sug:<occA>/<connA>~<occB>/<connB>`, sides sorted.
    pub key: String,
    pub a: End,
    pub b: End,
    /// `catalog-pair` or `mating-part`.
    pub basis: &'static str,
    /// Its group of competing candidates, numbered from 1 in key order.
    pub group: usize,
    /// False when it is the only candidate of both its connectors: `accept-suggestions` with `all` takes it.
    pub ambiguous: bool,
    /// The pair has a mated gap and key relation, so the mate will map.
    pub complete: bool,
    /// How well the two boards' nets agree across the pins, to choose between rivals.
    pub nets: NetAgreement,
}

/// Pins whose nets agree across a suggested mate: through the pair's pin map, else pin n to pin n.
#[derive(Clone, Copy, Debug, Default, Serialize, PartialEq)]
pub struct NetAgreement {
    /// Pin pairs with a net on both sides and the same name without its sheet path.
    pub agree: usize,
    /// Pin pairs with a net on both sides.
    pub compared: usize,
}
