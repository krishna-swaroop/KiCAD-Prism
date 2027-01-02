//! What the engine is given about each occurrence's source, and each occurrence's
//! interface built from it. The caller reads boards, the
//! catalog and revisions; nothing here does I/O.
//!
//! The pool is keyed by source, not by occurrence, so one request can carry both
//! a pinned source and the newer one a change review derives against.

use crate::board::{self, Detected, Occurrences, SystemInterface};
use crate::connector::{Connector, Datum, Owner, Pad, Pin};
use crate::derive::turned;
use crate::document::{Document, Kind, Occurrence, Source, TypedConnector};
use crate::out::{Bounds, Seat};
use crate::pose::{Pose, Vec3};
use crate::tall::TallPart;
use crate::text::py_str;
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use std::borrow::Cow;
use std::collections::{BTreeMap, BTreeSet, HashMap};
use std::sync::Arc;

/// Every source the request's documents pin or are offered.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Sources {
    /// `projectId@commit` → the board at that commit.
    #[serde(default)]
    pub boards: BTreeMap<String, BoardSource>,
    /// `systemId@revision` → the revision's frozen exports; an absent key is a revision that does not exist.
    #[serde(default)]
    pub revisions: BTreeMap<String, Revision>,
    #[serde(default)]
    pub catalog: Catalog,
    /// `projectId` → the tip of the branch a followed board imports.
    #[serde(default)]
    pub tips: BTreeMap<String, String>,
    /// `systemId` → its latest revision number.
    #[serde(default)]
    pub latest_revisions: BTreeMap<String, i64>,
}

/// How far a source could be read.
#[derive(Clone, Copy, Debug, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Status {
    Ready,
    Pending,
    Failed,
    Restricted,
}

impl Status {
    /// The status as the view spells it.
    pub fn as_str(self) -> &'static str {
        match self {
            Status::Ready => "ready",
            Status::Pending => "pending",
            Status::Failed => "failed",
            Status::Restricted => "restricted",
        }
    }
}

/// Parsed board projections held in a persistent worker's memory so repeated
/// engine calls reuse them without re-reading or cloning multi-megabyte JSON.
#[derive(Clone, Debug)]
pub struct CachedBoard {
    system_interface: SystemInterface,
    detected: Vec<Detected>,
}

impl CachedBoard {
    pub fn new(system_interface: SystemInterface, occurrences: &Occurrences) -> Self {
        let detected = board::detected(&system_interface, occurrences);
        Self {
            system_interface,
            detected,
        }
    }

    pub fn system_interface(&self) -> &SystemInterface {
        &self.system_interface
    }

    /// Rough heap footprint estimate for bounding the persistent worker board cache.
    pub fn approx_bytes(&self) -> usize {
        let mut bytes = std::mem::size_of::<Self>()
            + self.detected.len() * std::mem::size_of::<Detected>()
            + self.system_interface.diagnostics.len() * 128;
        for c in &self.system_interface.components {
            bytes += 256 + c.pins.len() * 192;
            if let Some(g) = &c.geometry {
                bytes += 128 + g.pads.len() * 96;
            }
        }
        bytes
    }
}

/// A board at one commit: its two projections when ready.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BoardSource {
    pub status: Status,
    #[serde(default)]
    pub detail: Option<String>,
    #[serde(default)]
    pub system_interface: Option<SystemInterface>,
    #[serde(default)]
    pub occurrences: Option<Occurrences>,
    /// The parts that stand well off it.
    #[serde(default)]
    pub tall_parts: Vec<TallPart>,
    /// True when the board's projections live in the persistent worker's cache.
    #[serde(default)]
    pub cached: bool,
    /// Arc-backed projections hydrated by `prism-kicad system --serve`.
    #[serde(skip)]
    pub cached_data: Option<Arc<CachedBoard>>,
}

impl BoardSource {
    /// The board's parts, preferring the worker's kept board.
    pub fn interface(&self) -> Option<&SystemInterface> {
        match self.cached_data.as_deref() {
            Some(cached) => Some(&cached.system_interface),
            None => self
                .occurrences
                .as_ref()
                .and(self.system_interface.as_ref()),
        }
    }

    /// Which of [`Self::interface`]'s components the board says are connectors.
    fn detected(&self) -> Cow<'_, [Detected]> {
        match (&self.cached_data, &self.system_interface, &self.occurrences) {
            (Some(cached), ..) => Cow::Borrowed(&cached.detected),
            (None, Some(si), Some(occurrences)) => Cow::Owned(board::detected(si, occurrences)),
            _ => Cow::Borrowed(&[]),
        }
    }
}

/// A system revision as a nesting system reads it: its frozen exports.
#[derive(Clone, Debug, Default, Deserialize)]
pub struct Revision {
    #[serde(default)]
    pub restricted: bool,
    #[serde(default)]
    pub exports: Vec<RevisionExport>,
    /// Every system the revision contains, at any depth.
    #[serde(default)]
    pub contains: Vec<String>,
    /// Where the revision's occurrences and bodies sit.
    #[serde(default)]
    pub places: Vec<RevisionPlace>,
}

/// Where one thing inside a revision sits, and its size when it is known.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RevisionPlace {
    pub translation_mm: Vec3,
    pub rotation: [f64; 4],
    #[serde(default, rename = "boundsMm")]
    pub bounds: Option<Bounds>,
    /// Its name when it is a board.
    #[serde(default)]
    pub board: Option<String>,
    /// That board's parts that stand well off it.
    #[serde(default)]
    pub tall_parts: Vec<TallPart>,
}

impl RevisionPlace {
    fn pose(&self) -> Pose {
        Pose {
            translation_mm: self.translation_mm,
            rotation: self.rotation,
        }
    }
}

impl Revision {
    /// The box round everything in it whose size is known.
    fn bounds(&self) -> Option<Bounds> {
        let boxes = self
            .places
            .iter()
            .filter_map(|p| Some(turned(&p.bounds?, &p.pose())));
        boxes.reduce(|a, b| a.with(&b))
    }

    fn boards(&self) -> Vec<InnerBoard> {
        let boards = self.places.iter().filter_map(|p| {
            Some(InnerBoard {
                name: p.board.clone()?,
                pose: p.pose(),
                bounds: p.bounds?,
                tall: p.tall_parts.clone(),
            })
        });
        boards.collect()
    }
}

/// One frozen export: the package's port.
#[derive(Clone, Debug, Deserialize)]
pub struct RevisionExport {
    pub name: String,
    #[serde(default)]
    pub pins: Vec<RevisionPin>,
    #[serde(default)]
    pub connector: Option<Frozen>,
    /// The inner occurrence names the port comes from, outermost first.
    #[serde(default)]
    pub path: Vec<String>,
}

/// A port pin with the inner system's net.
#[derive(Clone, Debug, Deserialize)]
pub struct RevisionPin {
    pub number: Value,
    #[serde(default)]
    pub name: Option<String>,
    #[serde(default, rename = "type")]
    pub kind: Option<String>,
    #[serde(default)]
    pub net: Option<String>,
    /// Pins with the same group share a net inside the revision.
    #[serde(default)]
    pub group: Option<u32>,
}

/// What a revision freezes for a port: the connector's part, mount, datum and pads, and
/// its datum in the package's root body frame.
#[derive(Clone, Debug, Deserialize)]
pub struct Frozen {
    #[serde(default)]
    pub mpn: Option<String>,
    #[serde(default)]
    pub mount: Option<String>,
    /// The inner connector's datum in its own library frame (KiCad's, left-handed).
    #[serde(default)]
    pub datum: Option<Datum>,
    #[serde(default)]
    pub pads: Vec<Pad>,
    /// Where it is in the package; None in a revision made before that was kept.
    #[serde(default)]
    pub at: Option<Seat>,
}

/// The catalog facts a view needs (`catalog.system_parts.gather`).
#[derive(Clone, Debug, Default, Deserialize)]
pub struct Catalog {
    /// `lower(mpn)` → the one active part with that MPN.
    #[serde(default)]
    pub parts: BTreeMap<String, Part>,
    /// `componentId|revisionId` → the device revision.
    #[serde(default)]
    pub devices: BTreeMap<String, Device>,
    /// `a|b` → the pair data seen from part `a`.
    #[serde(default)]
    pub pairs: BTreeMap<String, Pair>,
}

impl Catalog {
    /// The part with this MPN, ignoring case.
    pub fn by_mpn(&self, mpn: &str) -> Option<&Part> {
        self.parts.get(&mpn.trim().to_lowercase())
    }

    /// What the catalog says of this MPN as a harness part.
    pub fn facts(&self, mpn: &str) -> Option<&HarnessFacts> {
        self.by_mpn(mpn)?.harness.as_ref()
    }

    /// Mating pair record between parts `a` and `b`, if paired in the catalog.
    pub fn pair(&self, a: &Part, b: &Part) -> Option<&Pair> {
        self.pairs
            .get(&format!("{}|{}", a.component_id, b.component_id))
    }
}

/// A catalog part.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Part {
    pub component_id: String,
    pub mpn: String,
    #[serde(default)]
    pub name: Option<String>,
    #[serde(default)]
    pub manufacturer: Option<String>,
    #[serde(default)]
    pub connector: bool,
    #[serde(default)]
    pub mount: Option<String>,
    #[serde(default)]
    pub datum: Option<Datum>,
    #[serde(default)]
    pub datum_error: Option<String>,
    /// Footprint id → the datum for connectors placed with that footprint; it wins over
    /// [`Part::datum`]. See [`Part::footprint_datum`] for how a board's footprint finds its key.
    #[serde(default)]
    pub footprint_datums: BTreeMap<String, FootprintDatum>,
    #[serde(default)]
    pub harness: Option<HarnessFacts>,
    /// What a harness that mates it is usually finished with, the default first.
    #[serde(default)]
    pub part_sets: Vec<PartSet>,
    /// The wires it is bought with, for a pre-wired connector or a ready-made cable.
    #[serde(default)]
    pub pinout: Option<Pinout>,
}

/// The wires a part is bought with.
#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Pinout {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub length_mm: Option<f64>,
    pub wires: Vec<PinoutWire>,
}

impl Pinout {
    /// Whether it has a connector at both ends.
    pub fn is_cable(&self) -> bool {
        self.wires.iter().any(|w| w.to.is_some())
    }
}

#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq)]
pub struct PinoutWire {
    pub pin: String,
    /// The pin of a ready-made cable's other connector.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub to: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub color: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub stripe: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub awg: Option<i32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mm2: Option<f64>,
}

/// Parts that finish a harness on a connector together, by MPN.
#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PartSet {
    pub name: String,
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub default: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub housing: Option<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub contacts: Vec<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub seals: Vec<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub plug: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub backshell: Option<String>,
}

/// What a harness needs to know of a housing, contact, seal, wire or cable.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HarnessFacts {
    pub role: String,
    #[serde(default)]
    pub contact_family: Option<String>,
    #[serde(default)]
    pub gauge_min_awg: Option<String>,
    #[serde(default)]
    pub gauge_max_awg: Option<String>,
    /// The conductor areas it takes, or is made in.
    #[serde(default)]
    pub area_min_mm2: Option<f64>,
    #[serde(default)]
    pub area_max_mm2: Option<f64>,
    /// Over the insulation or jacket.
    #[serde(default)]
    pub od_mm: Option<f64>,
    /// The diameters it fits over.
    #[serde(default)]
    pub diameter_min_mm: Option<f64>,
    #[serde(default)]
    pub diameter_max_mm: Option<f64>,
    /// How many times smaller heat-shrink gets.
    #[serde(default)]
    pub shrink_ratio: Option<f64>,
    /// How much insulation a contact, terminal or splice wants off.
    #[serde(default)]
    pub strip_mm: Option<f64>,
    /// How far a wire goes into it.
    #[serde(default)]
    pub insertion_mm: Option<f64>,
    /// The way a wire takes through a backshell.
    #[serde(default)]
    pub entry_mm: Option<f64>,
    /// How thick a covering's wall is once it is on.
    #[serde(default)]
    pub wall_mm: Option<f64>,
    /// The most a wire's or cable's insulation is rated for.
    #[serde(default)]
    pub voltage_v: Option<f64>,
    /// The tightest a wire or cable may bend.
    #[serde(default)]
    pub bend_radius_mm: Option<f64>,
}

/// A part's datum for one footprint: the datum, or why it cannot be read.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FootprintDatum {
    #[serde(default)]
    pub datum: Option<Datum>,
    #[serde(default)]
    pub datum_error: Option<String>,
}

/// The name after a footprint id's library (`Lib:Name` → `Name`); the id itself without one.
fn footprint_name(id: &str) -> &str {
    id.split_once(':').map_or(id, |(_, name)| name)
}

impl Part {
    /// The footprint datum for a connector placed with `footprint`, or None when the part
    /// has none for it. A key matches the full id first; then a key that is only the name; then
    /// the one key whose name after the colon is the footprint's name, so a board that renamed
    /// its library still matches. Several such keys are ambiguous and match none.
    pub fn footprint_datum(&self, footprint: Option<&str>) -> Option<&FootprintDatum> {
        let id = footprint.map(str::trim).filter(|f| !f.is_empty())?;
        if let Some(found) = self.footprint_datums.get(id) {
            return Some(found);
        }
        let name = footprint_name(id);
        if let Some(found) = self.footprint_datums.get(name) {
            return Some(found);
        }
        let mut hits = self
            .footprint_datums
            .iter()
            .filter(|(key, _)| footprint_name(key) == name);
        match (hits.next(), hits.next()) {
            (Some((_, found)), None) => Some(found),
            _ => None,
        }
    }
}

/// A device revision: its connectors from its stored interface when it is a device.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Device {
    #[serde(default)]
    pub found: bool,
    #[serde(default)]
    pub is_device: bool,
    #[serde(default)]
    pub connectors: Vec<DeviceConnector>,
    #[serde(default)]
    pub errors: Vec<DeviceError>,
    #[serde(default)]
    pub latest_released: Option<String>,
}

/// One device connector.
#[derive(Clone, Debug, Default, Deserialize)]
pub struct DeviceConnector {
    pub name: String,
    #[serde(default)]
    pub part: Option<String>,
    /// MPNs of the parts it mates with.
    #[serde(default, rename = "matingParts")]
    pub mating_parts: Vec<String>,
    /// MPNs of the contacts its mating part takes.
    #[serde(default)]
    pub contacts: Vec<String>,
    #[serde(default)]
    pub backshell: Option<String>,
    #[serde(default)]
    pub datum: Option<Datum>,
    #[serde(default)]
    pub pins: Vec<DevicePin>,
    #[serde(default)]
    pub pads: Vec<DevicePad>,
}

/// One device connector pin.
#[derive(Clone, Debug, Default, Deserialize)]
pub struct DevicePin {
    pub pin: Value,
    #[serde(default)]
    pub name: Option<String>,
    #[serde(default, rename = "type")]
    pub kind: Option<String>,
    /// Pins with the same label, on any of the device's connectors, are one net inside it.
    #[serde(default)]
    pub joined: Option<String>,
}

/// One device connector pad, in the connector's frame.
#[derive(Clone, Debug, Deserialize)]
pub struct DevicePad {
    pub pin: Value,
    pub x: f64,
    pub y: f64,
}

/// A revision-blocking device error.
#[derive(Clone, Debug, Deserialize)]
pub struct DeviceError {
    pub code: String,
    pub message: String,
}

/// Pair data seen from one part.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Pair {
    #[serde(default)]
    pub mated_gap_mm: Option<f64>,
    #[serde(default)]
    pub mated_gap_tol_mm: Option<f64>,
    #[serde(default)]
    pub key_relation: Option<String>,
    /// This part's pin → the partner's pin, in the catalog's order.
    #[serde(default)]
    pub pin_map: Option<Map<String, Value>>,
}

/// One occurrence's interface.
#[derive(Clone, Debug)]
pub struct Interface {
    pub status: Status,
    pub detail: Option<String>,
    pub connectors: Vec<Connector>,
    pub device_errors: Vec<DeviceError>,
    /// Board-level extraction diagnostics from `system-interface.json`.
    pub board_diagnostics: Vec<board::BoardDiagnostic>,
    /// The box round it in its own frame, when its size is known.
    pub bounds: Option<Bounds>,
    /// A board's parts that stand well off it.
    pub tall: Vec<TallPart>,
    /// The boards in a package.
    pub boards: Vec<InnerBoard>,
}

/// A board in a package: where it sits there, and its size.
#[derive(Clone, Debug)]
pub struct InnerBoard {
    pub name: String,
    pub pose: Pose,
    pub bounds: Bounds,
    pub tall: Vec<TallPart>,
}

impl Interface {
    fn failed(detail: impl Into<String>) -> Self {
        Self {
            status: Status::Failed,
            detail: Some(detail.into()),
            connectors: Vec::new(),
            device_errors: Vec::new(),
            board_diagnostics: Vec::new(),
            bounds: None,
            tall: Vec::new(),
            boards: Vec::new(),
        }
    }

    fn restricted(detail: impl Into<String>) -> Self {
        Self {
            status: Status::Restricted,
            detail: Some(detail.into()),
            connectors: Vec::new(),
            device_errors: Vec::new(),
            board_diagnostics: Vec::new(),
            bounds: None,
            tall: Vec::new(),
            boards: Vec::new(),
        }
    }

    /// The connector with this name.
    pub fn connector(&self, name: &str) -> Option<&Connector> {
        self.connectors.iter().find(|c| c.name == name)
    }
}

/// `occurrence id` → its interface, shared with the systems that differ in another one.
pub type Interfaces = BTreeMap<String, Arc<Interface>>;

/// The pool key of a board source.
pub fn board_key(source: &Source) -> String {
    format!(
        "{}@{}",
        source.project_id.as_deref().unwrap_or(""),
        source.commit.as_deref().unwrap_or("")
    )
}

/// The catalog key of a device source.
pub fn device_key(source: &Source) -> String {
    format!(
        "{}|{}",
        source.component_id.as_deref().unwrap_or(""),
        source.revision_id.as_deref().unwrap_or("")
    )
}

/// The pool key of a package source.
pub fn revision_key(source: &Source) -> String {
    format!(
        "{}@{}",
        source.system_id.as_deref().unwrap_or(""),
        source.revision.unwrap_or(0)
    )
}

/// Casefolded MPNs the catalog marks as connectors.
pub(crate) fn connector_mpns(sources: &Sources) -> Vec<String> {
    sources
        .catalog
        .parts
        .iter()
        .filter(|(_, part)| part.connector)
        .map(|(key, _)| crate::text::casefold(key.trim()))
        .collect()
}

/// One occurrence's interface, using precomputed `connector_mpns`.
pub(crate) fn interface_for(
    document: &Document,
    occ: &Occurrence,
    sources: &Sources,
    connector_mpns: &[String],
) -> Interface {
    match occ.kind {
        Kind::Board => board_interface(occ, sources, connector_mpns, &document.named_ends(&occ.id)),
        Kind::Device => device_interface(occ, sources),
        Kind::Package => package_interface(occ, sources),
    }
}

/// Every occurrence's interface.
pub fn interfaces(document: &Document, sources: &Sources) -> Interfaces {
    let mpns = connector_mpns(sources);
    document
        .occurrences
        .iter()
        .map(|occ| {
            let found = interface_for(document, occ, sources, &mpns);
            (occ.id.clone(), Arc::new(found))
        })
        .collect()
}

fn board_interface(
    occ: &Occurrence,
    sources: &Sources,
    connector_mpns: &[String],
    named: &[String],
) -> Interface {
    let Some(board) = sources.boards.get(&board_key(&occ.source)) else {
        return Interface::failed("not read");
    };
    let (Status::Ready, Some(si)) = (board.status, board.interface()) else {
        if board.status == Status::Restricted {
            return Interface::restricted(
                board
                    .detail
                    .clone()
                    .unwrap_or_else(|| "access to this board is restricted".to_owned()),
            );
        }
        let detail =
            (board.status != Status::Pending).then(|| board.detail.clone().unwrap_or_default());
        let mut interface = Interface::failed("");
        interface.status = if board.status == Status::Pending {
            Status::Pending
        } else {
            Status::Failed
        };
        interface.detail = detail;
        return interface;
    };
    let connectors = board::connectors(si, &board.detected(), connector_mpns, named);
    Interface {
        status: Status::Ready,
        detail: None,
        connectors,
        device_errors: Vec::new(),
        board_diagnostics: si.diagnostics.clone(),
        bounds: board_bounds(si),
        tall: board.tall_parts.clone(),
        boards: Vec::new(),
    }
}

fn board_bounds(si: &board::SystemInterface) -> Option<Bounds> {
    let (o, half) = (si.board_outline_mm?, si.board_thickness_mm? / 2.0);
    Some(Bounds {
        min_mm: [o.min_mm[0], o.min_mm[1], -half],
        max_mm: [o.max_mm[0], o.max_mm[1], half],
    })
}

/// A device with no catalog part: the connectors someone typed.
fn typed_interface(connectors: &[TypedConnector]) -> Interface {
    let connector = |c: &TypedConnector| DeviceConnector {
        name: c.name.clone(),
        part: c.part.clone(),
        pins: match &c.pins {
            Some(pins) => pins
                .iter()
                .map(|p| DevicePin {
                    pin: Value::from(p.number.clone()),
                    name: p.name.clone(),
                    kind: p.no_connect.then(|| "no_connect".to_owned()),
                    joined: p.joined.clone(),
                })
                .collect(),
            None => (1..=c.pin_count)
                .map(|n| DevicePin {
                    pin: Value::from(n.to_string()),
                    ..DevicePin::default()
                })
                .collect(),
        },
        ..DeviceConnector::default()
    };
    Interface {
        status: Status::Ready,
        detail: None,
        connectors: device_connectors(&connectors.iter().map(connector).collect::<Vec<_>>()),
        device_errors: Vec::new(),
        board_diagnostics: Vec::new(),
        bounds: None,
        tall: Vec::new(),
        boards: Vec::new(),
    }
}

fn device_interface(occ: &Occurrence, sources: &Sources) -> Interface {
    if let Some(connectors) = &occ.connectors {
        return typed_interface(connectors);
    }
    let device = sources
        .catalog
        .devices
        .get(&device_key(&occ.source))
        .cloned()
        .unwrap_or_default();
    if !device.found {
        return Interface::failed("the catalog revision is not on this part");
    }
    if !device.is_device {
        let mut failed = Interface::failed("the part is not a system device");
        failed.device_errors = device.errors;
        return failed;
    }
    Interface {
        status: Status::Ready,
        detail: None,
        connectors: device_connectors(&device.connectors),
        device_errors: device.errors,
        board_diagnostics: Vec::new(),
        bounds: None,
        tall: Vec::new(),
        boards: Vec::new(),
    }
}

/// A device's connectors; its pins with one label get one group.
fn device_connectors(connectors: &[DeviceConnector]) -> Vec<Connector> {
    let mut groups: HashMap<&str, u32> = HashMap::new();
    connectors
        .iter()
        .map(|c| {
            let mut own = device_connector(c);
            own.pins.group(c.pins.iter().map(|said| {
                let next = u32::try_from(groups.len()).unwrap_or(u32::MAX);
                let label = said.joined.as_deref().filter(|l| !l.is_empty());
                label.map(|l| *groups.entry(l).or_insert(next))
            }));
            own
        })
        .collect()
}

fn device_connector(c: &DeviceConnector) -> Connector {
    Connector {
        name: c.name.clone(),
        owner: Owner::Device,
        mpn: c.part.clone().filter(|p| !p.is_empty()),
        footprint: None,
        mount: None,
        datum: c.datum.clone(),
        detected: true,
        dnp: false,
        mating: c.mating_parts.clone(),
        contacts: c.contacts.clone(),
        backshell: c.backshell.clone(),
        pins: c
            .pins
            .iter()
            .map(|p| Pin {
                number: py_str(&p.pin),
                name: Some(p.name.clone().unwrap_or_default()),
                kind: Some(p.kind.clone().unwrap_or_default()),
                net: None,
                device: true,
                pcb_nets: None,
                net_ambiguous: false,
                power_net: false,
                group: None,
                net_in_package: None,
            })
            .collect(),
        pads: c
            .pads
            .iter()
            .map(|p| Pad {
                pin: py_str(&p.pin),
                x: p.x,
                y: p.y,
            })
            .collect(),
        board: None,
        seat: None,
        path: Vec::new(),
    }
}

/// A revision's exports as the package's ports.
fn package_interface(occ: &Occurrence, sources: &Sources) -> Interface {
    let Some(revision) = sources.revisions.get(&revision_key(&occ.source)) else {
        return Interface::failed(format!(
            "revision {} does not exist",
            occ.source.revision.unwrap_or(0)
        ));
    };
    if revision.restricted {
        return Interface::restricted("access to this package revision is restricted");
    }
    // A net name is only unique on its board: boards in a package reuse names.
    let mut groups: HashMap<&str, BTreeSet<Option<u32>>> = HashMap::new();
    for pin in revision.exports.iter().flat_map(|e| &e.pins) {
        if let Some(net) = pin.net.as_deref() {
            groups.entry(net).or_default().insert(pin.group);
        }
    }
    let ambiguous = |p: &RevisionPin| {
        let net = p.net.as_deref();
        net.is_some_and(|n| groups.get(n).is_some_and(|g| g.len() > 1))
    };
    let within = |export: &RevisionExport, p: &RevisionPin| {
        let net = p.net.as_deref()?;
        Some(format!(
            "{}/{}",
            export.path.join("/"),
            net.trim_start_matches('/')
        ))
    };
    let mut connectors = Vec::new();
    for export in &revision.exports {
        let frozen = export.connector.clone();
        let port = Connector {
            name: export.name.clone(),
            owner: Owner::Package,
            mpn: frozen.as_ref().and_then(|f| f.mpn.clone()),
            footprint: None,
            mount: frozen.as_ref().and_then(|f| f.mount.clone()),
            datum: frozen.as_ref().and_then(|f| f.datum.clone()),
            detected: true,
            dnp: false,
            mating: Vec::new(),
            contacts: Vec::new(),
            backshell: None,
            pins: export
                .pins
                .iter()
                .map(|p| Pin {
                    number: py_str(&p.number),
                    name: p.name.clone(),
                    kind: p.kind.clone(),
                    net: p.net.clone(),
                    device: false,
                    pcb_nets: None,
                    net_ambiguous: false,
                    power_net: false,
                    group: p.group,
                    net_in_package: ambiguous(p).then(|| within(export, p)).flatten(),
                })
                .collect(),
            board: None,
            seat: frozen.as_ref().and_then(|f| f.at.clone()),
            path: export.path.clone(),
            pads: frozen.map(|f| f.pads).unwrap_or_default(),
        };
        crate::connector::put(&mut connectors, port);
    }
    Interface {
        status: Status::Ready,
        detail: None,
        connectors,
        device_errors: Vec::new(),
        board_diagnostics: Vec::new(),
        bounds: revision.bounds(),
        tall: Vec::new(),
        boards: revision.boards(),
    }
}

/// `occurrence id` → newer source: a followed board's branch tip, a device's
/// latest released revision, a package's latest revision. Only what differs from the pin.
pub fn candidates(document: &Document, sources: &Sources) -> BTreeMap<String, Source> {
    let mut found = BTreeMap::new();
    for occ in &document.occurrences {
        let source = &occ.source;
        let candidate = match occ.kind {
            Kind::Board if source.follow == Some(true) => board_candidate(source, sources),
            Kind::Device if occ.connectors.is_some() => None,
            Kind::Device => {
                let device = sources.catalog.devices.get(&device_key(source));
                let latest = device
                    .and_then(|d| d.latest_released.clone())
                    .filter(|l| !l.is_empty());
                latest
                    .filter(|l| Some(l) != source.revision_id.as_ref())
                    .map(|l| Source {
                        revision_id: Some(l),
                        ..Source::default()
                    })
            }
            Kind::Package => {
                let latest = source
                    .system_id
                    .as_ref()
                    .and_then(|s| sources.latest_revisions.get(s))
                    .copied();
                latest
                    .filter(|l| *l > source.revision.unwrap_or(0))
                    .map(|l| Source {
                        revision: Some(l),
                        ..Source::default()
                    })
            }
            Kind::Board => None,
        };
        if let Some(candidate) = candidate {
            found.insert(occ.id.clone(), candidate);
        }
    }
    found
}

fn board_candidate(source: &Source, sources: &Sources) -> Option<Source> {
    let tip = source
        .project_id
        .as_ref()
        .and_then(|p| sources.tips.get(p))
        .filter(|t| !t.is_empty())?;
    let commit = source.commit.as_deref().unwrap_or("");
    (!tip.starts_with(commit)).then(|| Source {
        commit: Some(tip.clone()),
        ..Source::default()
    })
}
