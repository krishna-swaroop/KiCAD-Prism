//! What the engine is given about each occurrence's source, and each occurrence's
//! interface built from it (PHASE1-DESIGN §5). The caller reads boards, the
//! catalog and releases; nothing here does I/O.
//!
//! The pool is keyed by source, not by occurrence, so one request can carry both
//! a pinned source and the newer one a change review derives against.

use crate::board::{self, Occurrences, SystemInterface};
use crate::connector::{Connector, Datum, Owner, Pad, Pin};
use crate::document::{Document, Kind, Occurrence, Source};
use crate::pose::{Vec3, library};
use crate::text::py_str;
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use std::collections::BTreeMap;
use std::sync::Arc;

/// Every source the request's documents pin or are offered.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Sources {
    /// `projectId@commit` → the board at that commit.
    #[serde(default)]
    pub boards: BTreeMap<String, BoardSource>,
    /// `systemId@release` → the release's frozen exports; an absent key is a release that does not exist.
    #[serde(default)]
    pub releases: BTreeMap<String, Release>,
    #[serde(default)]
    pub catalog: Catalog,
    /// `projectId` → the tip of the branch a followed board imports.
    #[serde(default)]
    pub tips: BTreeMap<String, String>,
    /// `systemId` → its latest release number.
    #[serde(default)]
    pub latest_releases: BTreeMap<String, i64>,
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
    pub system_interface: SystemInterface,
    pub occurrences: Occurrences,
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
    /// True when the board's projections live in the persistent worker's cache.
    #[serde(default)]
    pub cached: bool,
    /// Arc-backed projections hydrated by `prism-kicad system --serve`.
    #[serde(skip)]
    pub cached_data: Option<Arc<CachedBoard>>,
}

impl BoardSource {
    /// Ready projections, preferring the worker's zero-clone cached board.
    pub fn projections(&self) -> Option<(&SystemInterface, &Occurrences)> {
        if let Some(cached) = self.cached_data.as_deref() {
            return Some((&cached.system_interface, &cached.occurrences));
        }
        Some((self.system_interface.as_ref()?, self.occurrences.as_ref()?))
    }
}

/// A system release as a nesting system reads it: its frozen exports (D31).
#[derive(Clone, Debug, Default, Deserialize)]
pub struct Release {
    #[serde(default)]
    pub restricted: bool,
    #[serde(default)]
    pub exports: Vec<ReleaseExport>,
    /// Every system the release contains, at any depth (P1-07).
    #[serde(default)]
    pub contains: Vec<String>,
    /// Each placed body's box in the release's root body frame, mm; empty in releases made
    /// before they were frozen, or with nothing placed that has a body.
    #[serde(default, rename = "bodyBoxesMm")]
    pub body_boxes_mm: Vec<ModelBox>,
}

/// One frozen export: the package's port.
#[derive(Clone, Debug, Deserialize)]
pub struct ReleaseExport {
    pub name: String,
    #[serde(default)]
    pub pins: Vec<ReleasePin>,
    #[serde(default)]
    pub connector: Option<Frozen>,
    /// The inner occurrence names the port comes from, outermost first (F20).
    #[serde(default)]
    pub path: Vec<String>,
}

/// A port pin with the inner system's net.
#[derive(Clone, Debug, Deserialize)]
pub struct ReleasePin {
    pub number: Value,
    #[serde(default)]
    pub name: Option<String>,
    #[serde(default, rename = "type")]
    pub kind: Option<String>,
    #[serde(default)]
    pub net: Option<String>,
}

/// What a release freezes for a port: the connector's part, mount, datum and pads, and
/// (P3-02b) its datum in the package's root body frame.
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
    /// The connector frame in the package's root body frame (right-handed, never
    /// mirrored again); absent in releases made before P3-02b, whose ports a mate
    /// then cannot place (`place.datum-missing`).
    #[serde(default, rename = "bodyDatum")]
    pub body_datum: Option<Datum>,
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
    /// `lower(contact family)` → the MPNs of contacts in that family, in MPN order (D40).
    #[serde(default)]
    pub contacts: BTreeMap<String, Vec<String>>,
}

impl Catalog {
    /// The part with this MPN, ignoring case.
    pub fn by_mpn(&self, mpn: &str) -> Option<&Part> {
        self.parts.get(&mpn.trim().to_lowercase())
    }

    /// Mating pair record between parts `a` and `b`, if paired in the catalog.
    pub fn pair(&self, a: &Part, b: &Part) -> Option<&Pair> {
        self.pairs
            .get(&format!("{}|{}", a.component_id, b.component_id))
    }

    /// Cable-side parts paired with `part` in the catalog (housings, or parts mounted on a
    /// cable), in MPN order.
    pub fn cable_partners(&self, part: &Part) -> Vec<&Part> {
        let prefix = format!("{}|", part.component_id);
        let mut found: Vec<&Part> = self
            .pairs
            .keys()
            .filter_map(|k| k.strip_prefix(&prefix))
            .filter_map(|id| self.parts.values().find(|p| p.component_id == id))
            .filter(|p| p.is_housing() || p.mount.as_deref() == Some("cable"))
            .collect();
        found.sort_by(|a, b| a.mpn.cmp(&b.mpn));
        found.dedup_by(|a, b| a.component_id == b.component_id);
        found
    }
}

/// A part's harness fields (catalog migration 15), as `harness_fields.harness_facts` reads them.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HarnessFacts {
    #[serde(default)]
    pub role: Option<String>,
    #[serde(default)]
    pub cavities: Option<u32>,
    #[serde(default)]
    pub contact_family: Option<String>,
    #[serde(default)]
    pub gauge_min_awg: Option<String>,
    #[serde(default)]
    pub gauge_max_awg: Option<String>,
    /// How many wires a cable carries.
    #[serde(default)]
    pub conductors: Option<u32>,
    /// A wire's or cable's outer diameter, mm.
    #[serde(default)]
    pub od_mm: Option<f64>,
    /// Whether a cable part is shielded.
    #[serde(default)]
    pub shielded: Option<bool>,
    /// Minimum bundle/wire diameter a sleeve, conduit, or heat-shrink covers, mm.
    #[serde(default)]
    pub diameter_min_mm: Option<f64>,
    /// Maximum bundle/wire diameter a sleeve, conduit, or heat-shrink covers, mm.
    #[serde(default)]
    pub diameter_max_mm: Option<f64>,
    /// Heat-shrink recovery ratio (e.g. `2.0` for 2:1).
    #[serde(default)]
    pub shrink_ratio: Option<f64>,
    /// Rated continuous current per contact or conductor, A.
    #[serde(default)]
    pub current_rating_a: Option<f64>,
    /// Rated working voltage, V.
    #[serde(default)]
    pub voltage_rating_v: Option<f64>,
    /// Contact resistance per mated contact, mΩ.
    #[serde(default)]
    pub contact_resistance_mohm: Option<f64>,
    /// Conductor DC resistance, Ω/m at 20 °C.
    #[serde(default)]
    pub dc_resistance_ohm_per_m: Option<f64>,
    /// Maximum rated insulation/contact temperature, °C.
    #[serde(default)]
    pub temp_rating_c: Option<f64>,
}

impl HarnessFacts {
    /// The gauges the part takes, thickest to thinnest, when both ends of the range read.
    pub fn gauges(&self) -> Option<(u32, u32)> {
        let read = |v: &Option<String>| v.as_deref()?.trim().parse::<u32>().ok();
        let (x, y) = (read(&self.gauge_min_awg)?, read(&self.gauge_max_awg)?);
        Some((x.min(y), x.max(y)))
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
    /// Footprint id → the datum for connectors placed with that footprint (D61); it wins over
    /// [`Part::datum`]. See [`Part::footprint_datum`] for how a board's footprint finds its key.
    #[serde(default)]
    pub footprint_datums: BTreeMap<String, FootprintDatum>,
    /// Harness fields; absent when the part has no harness role.
    #[serde(default)]
    pub harness: Option<HarnessFacts>,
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
    /// The footprint datum for a connector placed with `footprint` (D61), or None when the part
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

    fn role(&self) -> Option<&str> {
        self.harness.as_ref()?.role.as_deref()
    }

    /// Whether the part's harness role is `housing`.
    pub fn is_housing(&self) -> bool {
        self.role() == Some("housing")
    }
}

/// A device revision: its connectors from its stored interface (P1-03) when it is a device.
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
    /// Its model's box in the footprint library frame (Y down), mm.
    #[serde(default)]
    pub model_box_mm: Option<ModelBox>,
}

/// An axis-aligned box, mm.
#[derive(Clone, Copy, Debug, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelBox {
    pub min_mm: Vec3,
    pub max_mm: Vec3,
}

/// One device connector.
#[derive(Clone, Debug, Deserialize)]
pub struct DeviceConnector {
    pub name: String,
    #[serde(default)]
    pub part: Option<String>,
    /// MPNs of the parts it mates with.
    #[serde(default, rename = "matingParts")]
    pub mating_parts: Vec<String>,
    #[serde(default)]
    pub datum: Option<Datum>,
    #[serde(default)]
    pub pins: Vec<DevicePin>,
    #[serde(default)]
    pub pads: Vec<DevicePad>,
}

/// One device connector pin.
#[derive(Clone, Debug, Deserialize)]
pub struct DevicePin {
    pub pin: Value,
    #[serde(default)]
    pub name: Option<String>,
    #[serde(default, rename = "type")]
    pub kind: Option<String>,
}

/// One device connector pad, in the connector's frame.
#[derive(Clone, Debug, Deserialize)]
pub struct DevicePad {
    pub pin: Value,
    pub x: f64,
    pub y: f64,
}

/// A release-blocking device error.
#[derive(Clone, Debug, Deserialize)]
pub struct DeviceError {
    pub code: String,
    pub message: String,
}

/// Pair data seen from one part (D16, D29).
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
    /// Non-connector board components (ICs, passives, test points) for silicon trace & ERC.
    pub parts: Vec<board::BoardPart>,
    pub device_errors: Vec<DeviceError>,
    /// Board-level extraction diagnostics from `system-interface.json`.
    pub board_diagnostics: Vec<board::BoardDiagnostic>,
    /// A board's thickness, mm, for back-side connectors (phase 3).
    pub thickness_mm: Option<f64>,
    /// The occurrence's body as boxes in its body frame, mm: a board's outline from its bottom
    /// face to its top (z = 0; parts on it are not included), a device's model, a package's
    /// frozen box per placed body. Empty without an outline, a model or frozen boxes.
    pub body_boxes: Vec<(Vec3, Vec3)>,
}

impl Interface {
    fn failed(detail: impl Into<String>) -> Self {
        Self {
            status: Status::Failed,
            detail: Some(detail.into()),
            connectors: Vec::new(),
            parts: Vec::new(),
            device_errors: Vec::new(),
            board_diagnostics: Vec::new(),
            thickness_mm: None,
            body_boxes: Vec::new(),
        }
    }

    fn restricted(detail: impl Into<String>) -> Self {
        Self {
            status: Status::Restricted,
            detail: Some(detail.into()),
            connectors: Vec::new(),
            parts: Vec::new(),
            device_errors: Vec::new(),
            board_diagnostics: Vec::new(),
            thickness_mm: None,
            body_boxes: Vec::new(),
        }
    }

    /// The connector with this name.
    pub fn connector(&self, name: &str) -> Option<&Connector> {
        self.connectors.iter().find(|c| c.name == name)
    }
}

/// `occurrence id` → its interface.
pub type Interfaces = BTreeMap<String, Interface>;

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
pub fn release_key(source: &Source) -> String {
    format!(
        "{}@{}",
        source.system_id.as_deref().unwrap_or(""),
        source.release.unwrap_or(0)
    )
}

/// Every occurrence's interface.
pub fn interfaces(document: &Document, sources: &Sources) -> Interfaces {
    let connector_mpns: Vec<String> = sources
        .catalog
        .parts
        .iter()
        .filter(|(_, part)| part.connector)
        .map(|(key, _)| crate::text::casefold(key.trim()))
        .collect();
    document
        .occurrences
        .iter()
        .map(|occ| {
            let interface = match occ.kind {
                Kind::Board => {
                    board_interface(occ, sources, &connector_mpns, &document.named_ends(&occ.id))
                }
                Kind::Device => device_interface(occ, sources),
                Kind::Package => package_interface(occ, sources),
            };
            (occ.id.clone(), interface)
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
    let (Status::Ready, Some((si, occurrences))) = (board.status, board.projections()) else {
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
    let connectors = board::connectors(si, occurrences, connector_mpns, named);
    let parts = board::board_parts(si, &connectors);
    Interface {
        status: Status::Ready,
        detail: None,
        connectors,
        parts,
        device_errors: Vec::new(),
        board_diagnostics: si.diagnostics.clone(),
        thickness_mm: si.board_thickness_mm,
        body_boxes: si
            .board_outline_mm
            .map(|o| {
                let t = si.board_thickness_mm.unwrap_or(0.0);
                (
                    [o.min_mm[0], o.min_mm[1], -t],
                    [o.max_mm[0], o.max_mm[1], 0.0],
                )
            })
            .into_iter()
            .collect(),
    }
}

fn device_interface(occ: &Occurrence, sources: &Sources) -> Interface {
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
        connectors: device.connectors.iter().map(device_connector).collect(),
        parts: Vec::new(),
        device_errors: device.errors,
        board_diagnostics: Vec::new(),
        thickness_mm: None,
        // The library frame is Y down; the body frame turns it right-handed (Y negated).
        body_boxes: device
            .model_box_mm
            .map(|b| {
                let (p, q) = (library(b.min_mm), library(b.max_mm));
                (
                    [0, 1, 2].map(|i| p[i].min(q[i])),
                    [0, 1, 2].map(|i| p[i].max(q[i])),
                )
            })
            .into_iter()
            .collect(),
    }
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
        placement: None,
        body_datum: None,
        path: Vec::new(),
    }
}

/// A release's exports as the package's ports (D31).
fn package_interface(occ: &Occurrence, sources: &Sources) -> Interface {
    let Some(release) = sources.releases.get(&release_key(&occ.source)) else {
        return Interface::failed(format!(
            "release {} does not exist",
            occ.source.release.unwrap_or(0)
        ));
    };
    if release.restricted {
        return Interface::restricted("access to this package release is restricted");
    }
    let mut connectors = Vec::new();
    for export in &release.exports {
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
                })
                .collect(),
            body_datum: frozen.as_ref().and_then(|f| f.body_datum.clone()),
            path: export.path.clone(),
            pads: frozen.map(|f| f.pads).unwrap_or_default(),
            placement: None,
        };
        crate::connector::put(&mut connectors, port);
    }
    Interface {
        status: Status::Ready,
        detail: None,
        connectors,
        parts: Vec::new(),
        device_errors: Vec::new(),
        board_diagnostics: Vec::new(),
        thickness_mm: None,
        body_boxes: release
            .body_boxes_mm
            .iter()
            .map(|b| (b.min_mm, b.max_mm))
            .collect(),
    }
}

/// `occurrence id` → newer source (D19): a followed board's branch tip, a device's
/// latest released revision, a package's latest release. Only what differs from the pin.
pub fn candidates(document: &Document, sources: &Sources) -> BTreeMap<String, Source> {
    let mut found = BTreeMap::new();
    for occ in &document.occurrences {
        let source = &occ.source;
        let candidate = match occ.kind {
            Kind::Board if source.follow == Some(true) => board_candidate(source, sources),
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
                    .and_then(|s| sources.latest_releases.get(s))
                    .copied();
                latest
                    .filter(|l| *l > source.release.unwrap_or(0))
                    .map(|l| Source {
                        release: Some(l),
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
