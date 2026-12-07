//! The derived view's documents, field for field as the Python engine wrote them
//! (the API, SDK and MCP serve them unchanged): a missing value is `null`.

use crate::connector::{Datum, Pad, Pin};
use crate::document::{AuthoredMapping, End, LogicalRequirements, Source};
use serde::Serialize;
use serde_json::{Map, Value};

/// A pin as the view shows it.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct PinOut {
    pub number: String,
    pub name: Option<String>,
    #[serde(rename = "type")]
    pub kind: Option<String>,
    pub net: Option<String>,
}

impl From<&Pin> for PinOut {
    fn from(pin: &Pin) -> Self {
        Self {
            number: pin.number.clone(),
            name: pin.name.clone(),
            kind: pin.kind.clone(),
            net: pin.net.clone(),
        }
    }
}

/// A catalog part as a connector names it.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PartRef {
    pub component_id: String,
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

/// A pin of one end that the mapping gives no partner (P1-08: the ICD lists it).
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Unpaired {
    /// `a` or `b`.
    pub side: &'static str,
    pub pin: PinOut,
}

/// Physical harness allocation status for a logical connection.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct LogicalAllocation {
    /// `"unallocated"`, `"partial"`, or `"routed"`.
    pub status: &'static str,
    pub wired_pins: usize,
    pub total_pins: usize,
    pub harness_ids: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub estimated_od_mm: Option<f64>,
    /// Placed 3D anchor of endpoint A in root frame (mm), for unrouted 3D airwires.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub point_a_mm: Option<[f64; 3]>,
    /// Placed 3D anchor of endpoint B in root frame (mm), for unrouted 3D airwires.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub point_b_mm: Option<[f64; 3]>,
}

/// Emergent shared 3D routing corridor summary along an authored pathway.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct CorridorOut {
    pub pathway_id: String,
    pub name: String,
    pub bundle_ids: Vec<String>,
    pub combined_od_mm: f64,
    pub emc_classes: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub emc_conflict: Option<String>,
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
    /// The authored mapping (D35); null when the catalog decides.
    pub mapping: Option<AuthoredMapping>,
    pub pair: Option<PairOut>,
    pub pins: Vec<PinRow>,
    /// Pins without a partner when mapped or partial: A's, then B's, each in connector order.
    pub unpaired: Vec<Unpaired>,
    /// Electrical/routing requirements on a logical connection.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub requirements: Option<LogicalRequirements>,
    /// Physical harness realization status for a logical connection.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub allocation: Option<LogicalAllocation>,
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

/// What a release freezes for a package port.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Exported {
    pub mpn: Option<String>,
    pub mount: Option<String>,
    pub datum: Option<Datum>,
    pub pads: Vec<Pad>,
    /// The connector frame in this system's root body frame (P3-02b, D53): `origin`, `normal`
    /// (frame z) and `key` (frame x), right-handed, so a nesting system uses it as it is,
    /// without the library mirror `datum` needs. Absent when the connector has no datum
    /// or nothing places its occurrence (`unplaced`).
    #[serde(rename = "bodyDatum", skip_serializing_if = "Option::is_none")]
    pub body_datum: Option<Datum>,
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
    /// then that connector's own path when the end is a nested package's port (F20).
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

/// A finding with its stable key.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Finding {
    pub key: String,
    pub code: &'static str,
    pub severity: Severity,
    pub message: String,
    pub items: Vec<String>,
    /// What resolves it, when Prism can do it for the user (D35).
    pub action: Option<Action>,
    pub accepted: Option<Acceptance>,
    /// Canonical digest of the finding's failing payload so acceptances reopen if faults change.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub fingerprint: Option<String>,
}

/// What resolves a finding: a catalog import, or one op the client applies as it is.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(untagged)]
pub enum Action {
    Import(ImportAction),
    Op(OpAction),
}

/// One op that resolves a finding; `kind` names the op (`set-harness-end-parts`, `make-cable`).
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct OpAction {
    pub kind: &'static str,
    pub op: serde_json::Value,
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
    /// Sub-ports the boards' nets suggest (D33), never stored until accepted.
    #[serde(rename = "subportSuggestions")]
    pub subport_suggestions: Vec<SubportSuggestion>,
    /// B2B mates the catalog suggests (D28), never stored until accepted.
    pub suggestions: Vec<MateSuggestion>,
    /// Harnesses (phase 2); absent when the system has none.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub harnesses: Vec<HarnessOut>,
    /// Shared 3D pathway corridors with combined packed OD and EMC checks; absent when none.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub corridors: Vec<CorridorOut>,
    /// 3D placement (phase 3); absent when the system has no occurrences.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub placement: Option<PlacementView>,
    pub findings: Vec<Finding>,
    pub counts: Counts,
}

/// Every occurrence's pose in the root's body frame (PHASE3-DESIGN §8).
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct PlacementView {
    pub root: String,
    pub occurrences: Vec<PlacementOut>,
    /// Mates that close a loop, with how far the loop misses.
    pub loops: Vec<LoopOut>,
}

/// One occurrence's pose.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct PlacementOut {
    pub occ: String,
    /// `root`, `mate` (placed through `via`), `free` (its stored pose) or `unplaced`.
    pub source: &'static str,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub via: Option<String>,
    pub pose: PoseOut,
}

/// A pose as numbers: position mm, angles degrees (fixed X, then Y, then Z), and the column-major matrix.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct PoseOut {
    pub x: f64,
    pub y: f64,
    pub z: f64,
    pub rx: f64,
    pub ry: f64,
    pub rz: f64,
    pub matrix: Vec<f64>,
}

/// A mate outside the placement tree: where it would put its child against where the tree did.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct LoopOut {
    pub connection: String,
    #[serde(rename = "offsetMm")]
    pub offset_mm: f64,
    #[serde(rename = "angleDeg")]
    pub angle_deg: f64,
}

/// A suggested sub-port (D33): `accept` is the op that stores it, once the client adds an `id`.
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

/// A suggested B2B mate (D28) between two free rigid connectors whose parts mate.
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

// ------------------------------------------------------------------ harnesses (phase 2)

/// A harness as the view shows it (PHASE2-DESIGN §4).
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct HarnessOut {
    pub id: String,
    pub name: String,
    /// How the designators are numbered (F16).
    pub numbering: crate::harness::Numbering,
    /// Each port, node, bundle, wire and cable's designator (`C1`, `W3`, `CB1`…), by id (F16).
    pub designators: std::collections::BTreeMap<String, String>,
    pub ends: Vec<HarnessEndOut>,
    pub nodes: Vec<HarnessNodeOut>,
    pub bundles: Vec<BundleOut>,
    pub wires: Vec<WireOut>,
    pub assemblies: Vec<AssemblyOut>,
    pub cables: Vec<CableOut>,
    pub bom: Vec<BomLine>,
}

/// A cable or twisted group (F7) and its cores.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct CableOut {
    pub id: String,
    pub name: String,
    pub jacket: bool,
    pub shield: bool,
    pub mpn: Option<String>,
    /// Core name (`1`… or `S`) and wire id, cores in number order, the shield last.
    pub cores: Vec<CoreOut>,
    /// The longest core's length; null while no core's length is known.
    pub length_mm: Option<f64>,
}

/// One core of a cable.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct CoreOut {
    pub core: String,
    pub wire: String,
}

/// A wire's cable and core.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct WireCableOut {
    pub id: String,
    pub name: String,
    pub core: String,
    /// `CB1.2`: the cable's name and the core.
    pub label: String,
    pub jacket: bool,
}

/// A harness end with the connector it mates with.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct HarnessEndOut {
    pub id: String,
    pub occ: String,
    pub occurrence: String,
    pub conn: String,
    /// The sub-port the end binds, when it binds one (D-H11).
    pub subport: Option<String>,
    /// Where a nested package's port comes from inside it, outermost first (F20); empty
    /// for a board's or device's connector.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub path: Vec<String>,
    /// The block side the port sits on: `left` or `right`.
    pub side: &'static str,
    /// `ok`, `missing` (no such connector), `unknown` (the source is not ready) or
    /// `unbound` (a port wired to nothing, D-H1).
    pub status: &'static str,
    pub mpn: Option<String>,
    pub mount: Option<String>,
    pub housing: Option<String>,
    pub contact: Option<String>,
    /// The backshell accessory's part, for readers written before accessories.
    pub backshell: Option<String>,
    /// The connector's other parts (F6), in kind order.
    pub accessories: Vec<AccessoryOut>,
    /// Catalog proposals for the parts (D40), best first.
    pub proposals: PartProposals,
    pub assembly: String,
    /// Every pin of the connector, or of its sub-port, with the wire on its cavity.
    pub cavities: Vec<CavityOut>,
    /// The board connector's mating datum in the system's root frame (D-H13): where the
    /// harness connector sits. None while the occurrence is unplaced or the part has no datum.
    pub pose: Option<EndPoseOut>,
}

/// A connector datum frame in the root frame, mm: origin, mating normal (z) and key (x).
pub type EndPoseOut = crate::connector::Datum;

/// Parts the catalog proposes for an end.
#[derive(Clone, Debug, Default, Serialize, PartialEq)]
pub struct PartProposals {
    pub housing: Vec<String>,
    pub contact: Vec<String>,
}

/// One cavity: the connector pin it mates with, and the wire on it.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct CavityOut {
    #[serde(flatten)]
    pub pin: PinOut,
    pub wire: Option<String>,
    /// The cavity's own contact part (F6); null when it takes the end's.
    pub contact: Option<String>,
    /// Its pads' centres in the board connector's footprint frame, mm (F13); empty when
    /// the connector has no footprint (a device or package port).
    pub pads: Vec<[f64; 2]>,
    /// Its first pad on the board connector's mating face, root frame, mm: where its wire
    /// terminates in 3D. Null while the occurrence is unplaced or the connector has no
    /// footprint or datum.
    #[serde(rename = "atMm")]
    pub at_mm: Option<[f64; 3]>,
}

/// An end's accessory (F6).
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct AccessoryOut {
    /// `backshell`, `boot`, `dust-cover`, `lock`, `seal` or `cavity-plug`.
    pub kind: &'static str,
    pub mpn: String,
    /// How many: as typed, one by default, and a cavity plug's the end's unwired cavities.
    pub qty: u32,
}

/// A bundle's covering (F6).
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct CoveringOut {
    /// `sleeve`, `heat-shrink`, `tape`, `conduit` or `braid`.
    pub kind: &'static str,
    pub mpn: Option<String>,
}

#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct HarnessNodeOut {
    pub id: String,
    pub kind: &'static str,
    pub name: String,
    pub ways: Option<u32>,
    pub plug: Option<String>,
    pub receptacle: Option<String>,
    /// A splice's part.
    pub mpn: Option<String>,
    /// Wires through it (a patch's used cavities), or meeting at a splice.
    pub used: usize,
    /// A patch's two assemblies, plug side first; a breakout's or splice's one.
    pub assemblies: Vec<String>,
}

#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BundleOut {
    pub id: String,
    pub a: String,
    pub b: String,
    /// The typed length; null when none is typed.
    pub length_mm: Option<f64>,
    /// The route's polyline length (phase 3, D55); null without a route or a known anchor.
    pub routed_mm: Option<f64>,
    /// The route's tightest turn radius (D56); null when it has no bend or is not routed.
    pub min_bend_mm: Option<f64>,
    /// The polyline from `a` through the route to `b`, root frame, mm; null while an anchor is not placed.
    pub points_mm: Option<Vec<[f64; 3]>>,
    /// For an unrouted bundle, waypoints clear of the placed bodies (R3); never a route (D55).
    pub suggested_mm: Option<Vec<[f64; 3]>>,
    /// Which length wires use: `typed`, `routed`, `suggested` or `none`.
    pub length_source: &'static str,
    /// The length in use (typed, else routed, else along the suggested route); null with none.
    pub used_mm: Option<f64>,
    pub assembly: Option<String>,
    pub wires: Vec<String>,
    pub covering: Option<CoveringOut>,
    /// The packed cross section (F12); its outline is the bundle OD the bend check uses. Null
    /// when any member has no OD or no wire runs through.
    pub section: Option<SectionOut>,
}

/// A bundle's cross section (F12): its members packed in the smallest circle found.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SectionOut {
    /// The outline's diameter, mm.
    pub packed_mm: f64,
    /// Largest first.
    pub members: Vec<SectionMember>,
}

/// One circle of a cross section: a wire, or a cable with the wires it carries here.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SectionMember {
    /// `wire`, `cable` or `twist`.
    pub kind: &'static str,
    /// The wire id, the harness cable id, or `MPN#n` for a catalog cable part.
    pub id: String,
    pub wires: Vec<String>,
    pub d_mm: f64,
    /// The centre about the outline's centre, mm.
    pub x_mm: f64,
    pub y_mm: f64,
    /// A twist's lay length, mm; null when unset or not a twist.
    pub lay_mm: Option<f64>,
}

/// One end of a wire with the pin it lands on.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct WireEndOut {
    pub end: String,
    pub occ: String,
    pub conn: String,
    pub cavity: String,
    /// Backshell or open when the end takes no cavity; null otherwise.
    pub termination: Option<crate::harness::Termination>,
    /// The pin the cavity mates with; null when the connector has no such pin.
    pub pin: Option<PinOut>,
}

/// A wire's piece inside one assembly (D39): `w1` when no patch splits it, else `w1.1`, `w1.2`, …
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SegmentOut {
    pub id: String,
    /// End or node ids, then the cavity there.
    pub from: SegmentPoint,
    pub to: SegmentPoint,
    pub bundles: Vec<String>,
    pub assembly: Option<String>,
    pub length_mm: Option<f64>,
}

#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct SegmentPoint {
    pub point: String,
    pub cavity: String,
}

#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct WireOut {
    pub id: String,
    pub a: WireEndOut,
    pub b: WireEndOut,
    /// The signal: the typed one, else the nets' shared short name, else both names, else
    /// the pin names.
    pub signal: String,
    /// The signal was typed on the wire (F10).
    pub signal_typed: bool,
    /// The system net id; null when either pin is missing.
    pub net: Option<String>,
    pub awg: Option<u32>,
    pub colour: Option<crate::harness::Colour>,
    #[serde(rename = "type")]
    pub wire_type: Option<String>,
    /// Its construction over the harness default's (F21); null when neither gives one.
    pub spec: Option<crate::wire_spec::WireSpec>,
    /// The conductor's diameter, mm; null without a gauge or strand data.
    pub conductor_mm: Option<f64>,
    /// The outer diameter, mm: the `type` part's, else conductor and wall; null without either.
    pub od_mm: Option<f64>,
    /// The cable it is a core of; null when loose.
    pub cable: Option<WireCableOut>,
    /// Bundle ids from a to b; null when the ends are not joined.
    pub route: Option<Vec<String>>,
    pub segments: Vec<SegmentOut>,
    /// The whole wire's length; null until every bundle on its route has one.
    pub length_mm: Option<f64>,
    /// `typed` when every bundle's length is typed, `routed` when any is routed, `suggested` when any
    /// follows a suggested route, `none`
    /// while unknown (D55).
    pub length_source: &'static str,
    /// Optional design load current carried by this wire, A.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub current_a: Option<f64>,
}

#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct AssemblyOut {
    pub id: String,
    pub name: String,
    pub ends: Vec<String>,
    pub nodes: Vec<String>,
    pub segments: Vec<String>,
}

/// One harness BOM line, per assembly (D39).
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BomLine {
    pub assembly: Option<String>,
    /// `housing`, `contact`, an accessory kind (`backshell`, `boot`, `dust-cover`, `lock`, `seal`,
    /// `cavity-plug`), `patch-plug`, `patch-receptacle`, `splice`, `wire`, `cable` or `covering`.
    pub kind: &'static str,
    pub mpn: Option<String>,
    pub quantity: f64,
    /// `pcs`, or `mm` for wire and cable.
    pub unit: &'static str,
    pub awg: Option<u32>,
    pub colour: Option<String>,
    /// Where it goes: end ids for parts, segment ids for wire, cable ids for cable.
    pub refs: Vec<String>,
    /// Wire whose length is still unknown is counted here, not in `quantity`.
    pub unknown_length: usize,
}
