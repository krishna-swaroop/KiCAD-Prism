//! A board's connectors at one commit (PHASE1-DESIGN §3.1), from two projections
//! every bundle holds:
//!
//! - `projections/system-interface.json` (`prism.system_interface.v1`): per
//!   component, the MPN, the pins with their nets, pin names and types, and the
//!   pads in the board frame;
//! - `projections/occurrences.json`: every symbol's fields, keyed by the same KIID paths.
//!
//! On top of them this module decides which components are connectors (D6, D18)
//! and gives each pad in the footprint's library frame, which the catalog's
//! connector datum is written in (D15). v1's own `candidate` field follows the
//! removed V1 rules and is ignored.

use crate::connector::{Connector, Owner, Pad, Pin, Placement};
use crate::text::{casefold, py_str};
use serde::Deserialize;
use serde_json::{Map, Value};
use std::collections::HashMap;

/// The part of `prism.system_interface.v1` the engine reads.
#[derive(Clone, Debug, Default, Deserialize)]
pub struct SystemInterface {
    #[serde(default)]
    pub components: Vec<Component>,
    /// Null when the board has no thickness (or no board).
    #[serde(default, rename = "boardThicknessMm")]
    pub board_thickness_mm: Option<f64>,
    /// The box round the board's `Edge.Cuts`, board frame (Y up), mm; null with no outline.
    #[serde(default, rename = "boardOutlineMm")]
    pub board_outline_mm: Option<Outline>,
    /// Board extraction diagnostics (`pin_net_ambiguous`, `unannotated_connector`, …).
    #[serde(default)]
    pub diagnostics: Vec<BoardDiagnostic>,
}

/// One diagnostic from `prism.system_interface.v1`.
#[derive(Clone, Debug, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct BoardDiagnostic {
    pub code: String,
    #[serde(default)]
    pub port_key: Option<String>,
    #[serde(default)]
    pub pad: Option<String>,
    #[serde(default)]
    pub detail: Option<String>,
}

/// A board outline's box in the board frame (Y up), mm.
#[derive(Clone, Copy, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Outline {
    pub min_mm: [f64; 2],
    pub max_mm: [f64; 2],
}

/// One component of the system-interface projection.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Component {
    pub reference: Value,
    pub port_key: String,
    #[serde(default)]
    pub member_keys: Vec<String>,
    pub lib_id: String,
    #[serde(default)]
    pub footprint: Option<String>,
    #[serde(default)]
    pub value: Option<String>,
    #[serde(default)]
    pub mpn: Option<String>,
    #[serde(default)]
    pub dnp: bool,
    #[serde(default)]
    pub pins: Vec<ComponentPin>,
    #[serde(default)]
    pub geometry: Option<Geometry>,
}

/// One pin (pad) of a component.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ComponentPin {
    pub pad: Value,
    #[serde(default)]
    pub nets: Option<Vec<String>>,
    #[serde(default)]
    pub pcb_nets: Option<Vec<String>>,
    #[serde(default)]
    pub pin_names: Option<Vec<String>>,
    #[serde(default)]
    pub pin_types: Option<Vec<String>>,
    #[serde(default)]
    pub power_net: bool,
}

/// A component's footprint placement, in the board frame with +y up.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Geometry {
    pub position_mm: [f64; 2],
    pub rotation_deg: f64,
    pub side: String,
    #[serde(default)]
    pub pads: Vec<GeometryPad>,
}

/// One footprint pad in the board frame.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GeometryPad {
    pub pad: Value,
    pub position_mm: [f64; 2],
}

/// The part of the occurrences projection the engine reads.
#[derive(Clone, Debug, Default, Deserialize)]
pub struct Occurrences {
    #[serde(default)]
    pub symbols: Vec<Symbol>,
}

/// One symbol unit and its fields.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Symbol {
    pub kiid_path: String,
    #[serde(default)]
    pub properties: Option<Map<String, Value>>,
}

/// `Prism.Connector` after folding: case and punctuation do not matter.
const CONNECTOR_FIELD: &str = "prismconnector";
const YES: [&str; 3] = ["yes", "true", "1"];
const NO: [&str; 3] = ["no", "false", "0"];

/// Why a component is, or is not, a connector.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Reason {
    Field,
    Library,
    Catalog,
    None,
}

fn fold(name: &str) -> String {
    casefold(name)
        .chars()
        .filter(|c| c.is_ascii_lowercase() || c.is_ascii_digit())
        .collect()
}

fn library(identifier: &str) -> &str {
    identifier
        .split_once(':')
        .map_or("", |(library, _)| library)
}

/// Whether a KiCad library name designates connectors (e.g. `Connector_Generic`,
/// `Pixxel_Connectors`, `Acme-Connector`, `PixxelConnectors`).
fn is_connector_library(lib: &str) -> bool {
    let mut prev_lower = false;
    let mut start = 0;
    for (i, ch) in lib.char_indices() {
        if !ch.is_ascii_alphanumeric() {
            if casefold(&lib[start..i]).starts_with("connector") {
                return true;
            }
            start = i + ch.len_utf8();
            prev_lower = false;
        } else if prev_lower && ch.is_ascii_uppercase() {
            if casefold(&lib[start..i]).starts_with("connector") {
                return true;
            }
            start = i;
            prev_lower = false;
        } else {
            prev_lower = ch.is_ascii_lowercase();
        }
    }
    casefold(&lib[start..]).starts_with("connector")
}

/// The raw `Prism.Connector` value, or None when the symbol has no such field.
pub fn connector_field(fields: &Map<String, Value>) -> Option<String> {
    fields
        .iter()
        .find(|(name, _)| fold(name) == CONNECTOR_FIELD)
        .map(|(_, value)| py_str(value))
}

/// Whether a component is a system connector, and why (D6, D18).
///
/// In order: `Prism.Connector` yes or no; a test point is never one; a lib id or
/// footprint library with a `Connector…` token (e.g. `Connector_Generic`,
/// `Pixxel_Connectors`); an MPN the catalog files as a connector
/// (`connector_mpns`, casefolded). The reference designator plays no part.
pub fn classify(
    lib_id: &str,
    footprint: &str,
    fields: &Map<String, Value>,
    mpn: Option<&str>,
    connector_mpns: &[String],
) -> (bool, Reason) {
    let explicit = casefold(connector_field(fields).unwrap_or_default().trim());
    if YES.contains(&explicit.as_str()) {
        return (true, Reason::Field);
    }
    if NO.contains(&explicit.as_str()) {
        return (false, Reason::Field);
    }
    if casefold(lib_id.rsplit(':').next().unwrap_or(lib_id)).starts_with("testpoint") {
        return (false, Reason::None);
    }
    if [lib_id, footprint]
        .iter()
        .any(|id| is_connector_library(library(id)))
    {
        return (true, Reason::Library);
    }
    let folded = mpn.map(|m| casefold(m.trim())).filter(|m| !m.is_empty());
    if folded.is_some_and(|m| connector_mpns.contains(&m)) {
        return (true, Reason::Catalog);
    }
    (false, Reason::None)
}

/// A board-frame pad position in its footprint's library frame (KiCad's Y down, front side).
///
/// v1 writes `x = fx + lx·c + ly·s` and `y = −(fy − lx·s + ly·c)`; this inverts it.
/// A footprint on the back is stored with its library Y negated, so the back
/// side negates `ly` once more. Rounded to 1e-4 mm like v1's board frame.
pub fn footprint_frame(
    board: [f64; 2],
    anchor: [f64; 2],
    rotation_deg: f64,
    side: &str,
) -> [f64; 2] {
    let angle = rotation_deg.to_radians();
    let (s, c) = angle.sin_cos();
    let dx = board[0] - anchor[0];
    let dy = -board[1] + anchor[1];
    let x = dx * c - dy * s;
    let mut y = dx * s + dy * c;
    if side == "bottom" {
        y = -y;
    }
    [round4(x), round4(y)]
}

/// Python's `round(value, 4)` (correctly rounded, ties to even), with −0 as 0.
fn round4(value: f64) -> f64 {
    let rounded: f64 = format!("{value:.4}").parse().unwrap_or(value);
    if rounded == 0.0 { 0.0 } else { rounded }
}

fn fields_by_key(occurrences: &Occurrences) -> HashMap<&str, &Map<String, Value>> {
    occurrences
        .symbols
        .iter()
        .filter_map(|s| s.properties.as_ref().map(|p| (s.kiid_path.as_str(), p)))
        .collect()
}

/// The component's symbol fields: its port unit's, else the first unit found.
fn fields_for(
    component: &Component,
    by_key: &HashMap<&str, &Map<String, Value>>,
) -> Map<String, Value> {
    std::iter::once(&component.port_key)
        .chain(&component.member_keys)
        .find_map(|key| by_key.get(key.as_str()))
        .map(|fields| (*fields).clone())
        .unwrap_or_default()
}

fn pin(pin: &ComponentPin) -> Pin {
    let first = |list: &Option<Vec<String>>| list.as_ref().and_then(|l| l.first().cloned());
    let net_ambiguous = pin.nets.as_ref().is_some_and(|n| n.len() > 1);
    Pin {
        number: py_str(&pin.pad),
        name: Some(first(&pin.pin_names).unwrap_or_default()),
        kind: Some(first(&pin.pin_types).unwrap_or_default()),
        net: first(&pin.nets),
        device: false,
        pcb_nets: pin.pcb_nets.clone(),
        net_ambiguous,
        power_net: pin.power_net,
    }
}

fn pads(geometry: Option<&Geometry>) -> Vec<Pad> {
    let Some(g) = geometry else { return Vec::new() };
    g.pads
        .iter()
        .map(|pad| {
            (
                py_str(&pad.pad),
                footprint_frame(pad.position_mm, g.position_mm, g.rotation_deg, &g.side),
            )
        })
        .filter(|(number, _)| !number.is_empty())
        .map(|(pin, [x, y])| Pad { pin, x, y })
        .collect()
}

/// The board's connectors: every component that classifies as one, and any
/// component in `named` (D35), in component order. `connector_mpns` are casefolded.
pub fn connectors(
    si: &SystemInterface,
    occurrences: &Occurrences,
    connector_mpns: &[String],
    named: &[String],
) -> Vec<Connector> {
    let by_key = fields_by_key(occurrences);
    let mut found: Vec<Connector> = Vec::new();
    for component in &si.components {
        let reference = py_str(&component.reference);
        let fields = fields_for(component, &by_key);
        let footprint = component.footprint.as_deref().unwrap_or("");
        let (is_connector, _) = classify(
            &component.lib_id,
            footprint,
            &fields,
            component.mpn.as_deref(),
            connector_mpns,
        );
        if !is_connector && !named.contains(&reference) {
            continue;
        }
        let connector = Connector {
            name: reference,
            owner: Owner::Board,
            mpn: component.mpn.clone(),
            footprint: Some(footprint.to_owned()).filter(|f| !f.trim().is_empty()),
            mount: None,
            datum: None,
            detected: is_connector,
            dnp: component.dnp,
            mating: Vec::new(),
            pins: component.pins.iter().map(pin).collect(),
            pads: pads(component.geometry.as_ref()),
            placement: component.geometry.as_ref().map(|g| Placement {
                position: g.position_mm,
                rotation_deg: g.rotation_deg,
                bottom: g.side == "bottom",
            }),
            body_datum: None,
            path: Vec::new(),
        };
        crate::connector::put(&mut found, connector);
    }
    found
}

/// Functional role of a non-connector component on a board, used for silicon-to-silicon
/// tracing, passive bridging, and system-net ERC.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum PartRole {
    Ic,
    Passive,
    TestPoint,
    Other,
}

impl PartRole {
    pub fn as_str(self) -> &'static str {
        match self {
            PartRole::Ic => "ic",
            PartRole::Passive => "passive",
            PartRole::TestPoint => "test_point",
            PartRole::Other => "component",
        }
    }
}

/// A non-connector component retained from `system-interface.json`.
#[derive(Clone, Debug)]
pub struct BoardPart {
    pub reference: String,
    pub lib_id: String,
    pub value: Option<String>,
    pub mpn: Option<String>,
    pub dnp: bool,
    pub role: PartRole,
    pub pins: Vec<Pin>,
}

fn ref_prefix(reference: &str) -> String {
    reference
        .chars()
        .take_while(char::is_ascii_alphabetic)
        .collect::<String>()
        .to_uppercase()
}

fn is_active_pin_type(kind: Option<&str>) -> bool {
    matches!(
        kind.map(str::to_lowercase).as_deref(),
        Some(
            "output"
                | "power_out"
                | "input"
                | "power_in"
                | "bidirectional"
                | "tri_state"
                | "open_collector"
                | "open_emitter"
        )
    )
}

fn classify_part_role(reference: &str, lib_id: &str, pins: &[Pin]) -> PartRole {
    let sym = casefold(lib_id.rsplit(':').next().unwrap_or(lib_id));
    let prefix = ref_prefix(reference);
    if sym.starts_with("testpoint") || prefix == "TP" {
        return PartRole::TestPoint;
    }
    if matches!(prefix.as_str(), "R" | "RN" | "L" | "FB" | "F" | "D" | "C") && pins.len() <= 2 {
        return PartRole::Passive;
    }
    if matches!(prefix.as_str(), "U" | "IC" | "Q" | "M" | "Y" | "X")
        || pins.iter().any(|p| is_active_pin_type(p.kind.as_deref()))
    {
        return PartRole::Ic;
    }
    PartRole::Other
}

impl BoardPart {
    /// True for a 2-pin non-DNP series passive (`R`, `L`, `FB`, `F`, `D`) that conducts DC
    /// between its two pins (excluding capacitors `C`, which block DC / decouple to ground).
    pub fn is_series_bridgeable(&self) -> bool {
        if self.dnp || self.pins.len() != 2 {
            return false;
        }
        matches!(
            ref_prefix(&self.reference).as_str(),
            "R" | "L" | "FB" | "F" | "D"
        )
    }

    /// True for a non-DNP resistor (`R*`, 2 pins), used for open-drain pull-up detection.
    pub fn is_resistor(&self) -> bool {
        !self.dnp && self.pins.len() == 2 && ref_prefix(&self.reference) == "R"
    }
}

/// Non-connector components retained from `system-interface.json`, skipping anything already
/// classified as a system connector.
pub fn board_parts(si: &SystemInterface, connectors: &[Connector]) -> Vec<BoardPart> {
    let conn_names: std::collections::HashSet<&str> =
        connectors.iter().map(|c| c.name.as_str()).collect();
    let mut out = Vec::new();
    for component in &si.components {
        let reference = py_str(&component.reference);
        if reference.is_empty()
            || reference.starts_with('#')
            || conn_names.contains(reference.as_str())
        {
            continue;
        }
        let pins: Vec<Pin> = component.pins.iter().map(pin).collect();
        let role = classify_part_role(&reference, &component.lib_id, &pins);
        out.push(BoardPart {
            reference,
            lib_id: component.lib_id.clone(),
            value: component.value.clone(),
            mpn: component.mpn.clone(),
            dnp: component.dnp,
            role,
            pins,
        });
    }
    out
}

/// Every component MPN, for the catalog lookup of rule 4.
pub fn mpns(si: &SystemInterface) -> Vec<String> {
    let mut found: Vec<String> = si
        .components
        .iter()
        .filter_map(|c| c.mpn.clone())
        .filter(|m| !m.is_empty())
        .collect();
    found.sort();
    found.dedup();
    found
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_back_side_negates_library_y() {
        assert_eq!(
            footprint_frame([11.0, -2.0], [10.0, 0.0], 0.0, "top"),
            [1.0, 2.0]
        );
        assert_eq!(
            footprint_frame([11.0, -2.0], [10.0, 0.0], 0.0, "bottom"),
            [1.0, -2.0]
        );
        assert_eq!(
            footprint_frame([10.0, 1.0], [10.0, 0.0], 90.0, "top"),
            [1.0, 0.0]
        );
    }

    #[test]
    fn the_field_wins_and_test_points_never_connect() {
        let mut fields = Map::new();
        assert_eq!(
            classify("Connector:X", "", &fields, None, &[]),
            (true, Reason::Library)
        );
        assert_eq!(
            classify("TestPoint:TestPoint", "Connector:x", &fields, None, &[]),
            (false, Reason::None)
        );
        assert_eq!(
            classify("Lib:X", "", &fields, Some(" ADM6-30 "), &["adm6-30".into()]),
            (true, Reason::Catalog)
        );
        fields.insert("Prism Connector".into(), Value::from(" No "));
        assert_eq!(
            classify("Connector:X", "", &fields, None, &[]),
            (false, Reason::Field)
        );
    }

    #[test]
    fn company_prefixed_connector_libraries_classify_without_false_positives() {
        let fields = Map::new();
        assert_eq!(
            classify(
                "Pixxel_Connectors:ADM6-30-X-X-4-0-A-X",
                "",
                &fields,
                None,
                &[]
            ),
            (true, Reason::Library)
        );
        assert_eq!(
            classify(
                "Pixxel_JTYU_SOMs:JTYU_OBC_SOM_J15",
                "Pixxel_Connectors:ADF6-30-03.5-L-4-0-A-TR",
                &fields,
                None,
                &[]
            ),
            (true, Reason::Library)
        );
        assert_eq!(
            classify("Acme-Connector-2mm:HDR", "", &fields, None, &[]),
            (true, Reason::Library)
        );
        assert_eq!(
            classify("PixxelConnectors:J15", "", &fields, None, &[]),
            (true, Reason::Library)
        );
        assert_eq!(
            classify(
                "TestPoint:TestPoint",
                "Pixxel_Connectors:TP1",
                &fields,
                None,
                &[]
            ),
            (false, Reason::None)
        );
        assert_eq!(
            classify(
                "Disconnector:SW1",
                "Jumper:SolderJumper_2_Open",
                &fields,
                None,
                &[]
            ),
            (false, Reason::None)
        );
    }
}
