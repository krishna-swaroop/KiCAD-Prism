//! A board's connectors at one commit, from two projections
//! every bundle holds:
//!
//! - `projections/system-interface.json` (`prism.system_interface.v1`): per
//!   component, the MPN, the pins with their nets, pin names and types, and the
//!   pads in the board frame;
//! - `projections/occurrences.json`: every symbol's fields, keyed by the same KIID paths.
//!
//! On top of them this module decides which components are connectors
//! and gives each pad in the footprint's library frame, which the catalog's
//! connector datum is written in. v1's own `candidate` field follows the
//! removed V1 rules and is ignored.

use crate::connector::{Connector, OnBoard, Owner, Pad, Pin};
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
    #[serde(default)]
    pub courtyard: Option<Courtyard>,
}

/// The extent of a footprint's courtyard in its own frame as the board stores it, with +y up.
#[derive(Clone, Copy, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Courtyard {
    pub min_mm: [f64; 2],
    pub max_mm: [f64; 2],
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
/// A connector with a side above its board and one below; `yes` says nothing of that.
const STACKS: [&str; 2] = ["stackthrough", "stack"];
const NO: [&str; 3] = ["no", "false", "0"];

/// Whether a component is a system connector, as far as its own board says.
///
/// In order: `Prism.Connector` yes, stack-through or no; a test point is never one; a lib id or
/// footprint library with a `Connector…` token (e.g. `Connector_Generic`,
/// `Acme_Connectors`), or either named as a connector itself (`acme:Conn_01x04`); an MPN the
/// catalog files as a connector. The reference designator plays no part.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Detected {
    Yes,
    /// One that says it is stack-through.
    Stacks,
    No,
    /// When the catalog files this MPN, casefolded, as a connector.
    IfCataloged(String),
}

impl Detected {
    fn holds(&self, connector_mpns: &[String]) -> bool {
        match self {
            Self::Yes | Self::Stacks => true,
            Self::No => false,
            Self::IfCataloged(mpn) => connector_mpns.contains(mpn),
        }
    }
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
/// `Acme_Connectors`, `Acme-Connector`, `AcmeConnectors`).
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

/// Whether a symbol or footprint is itself named as one, as KiCad names its own (`Conn_01x04`,
/// `Connector_Samtec_…`): an in-house library is often named after its owner.
fn is_connector_name(identifier: &str) -> bool {
    let name = casefold(identifier.rsplit(':').next().unwrap_or(identifier));
    let ends = |rest: &str| !rest.starts_with(|c: char| c.is_ascii_lowercase());
    name.strip_prefix("connector").is_some_and(ends)
        || name
            .strip_prefix("conn")
            .is_some_and(|rest| rest.starts_with('_'))
}

/// The raw `Prism.Connector` value, or None when the symbol has no such field.
pub fn connector_field(fields: &Map<String, Value>) -> Option<String> {
    fields
        .iter()
        .find(|(name, _)| fold(name) == CONNECTOR_FIELD)
        .map(|(_, value)| py_str(value))
}

fn detect(
    lib_id: &str,
    footprint: &str,
    fields: Option<&Map<String, Value>>,
    mpn: Option<&str>,
) -> Detected {
    let explicit = casefold(fields.and_then(connector_field).unwrap_or_default().trim());
    if YES.contains(&explicit.as_str()) {
        return Detected::Yes;
    }
    if STACKS.contains(&fold(&explicit).as_str()) {
        return Detected::Stacks;
    }
    if NO.contains(&explicit.as_str())
        || casefold(lib_id.rsplit(':').next().unwrap_or(lib_id)).starts_with("testpoint")
    {
        return Detected::No;
    }
    if [lib_id, footprint]
        .iter()
        .any(|id| is_connector_library(library(id)) || is_connector_name(id))
    {
        return Detected::Yes;
    }
    mpn.map(|m| casefold(m.trim()))
        .filter(|m| !m.is_empty())
        .map_or(Detected::No, Detected::IfCataloged)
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
    if value.is_finite() && value.abs() < 1e6 {
        let scaled = value * 10_000.0;
        let frac = scaled - scaled.floor();
        if (frac - 0.5).abs() > 1e-4 {
            let rounded = scaled.round_ties_even() / 10_000.0;
            return if rounded == 0.0 { 0.0 } else { rounded };
        }
    }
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
fn fields_for<'a>(
    component: &Component,
    by_key: &HashMap<&str, &'a Map<String, Value>>,
) -> Option<&'a Map<String, Value>> {
    std::iter::once(&component.port_key)
        .chain(&component.member_keys)
        .find_map(|key| by_key.get(key.as_str()).copied())
}

/// What the board says of each of its components, in order. It depends on the board alone, so a
/// board that is kept keeps this with it.
pub fn detected(si: &SystemInterface, occurrences: &Occurrences) -> Vec<Detected> {
    let by_key = fields_by_key(occurrences);
    si.components
        .iter()
        .map(|component| {
            detect(
                &component.lib_id,
                component.footprint.as_deref().unwrap_or(""),
                fields_for(component, &by_key),
                component.mpn.as_deref(),
            )
        })
        .collect()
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
        group: None,
        net_in_package: None,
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

fn on_board(g: &Geometry) -> OnBoard {
    let pads = g.pads.iter().map(|pad| Pad {
        pin: py_str(&pad.pad),
        x: pad.position_mm[0],
        y: pad.position_mm[1],
    });
    OnBoard {
        bottom: g.side == "bottom",
        pads: pads.collect(),
        at: g.position_mm,
        turn_deg: g.rotation_deg,
        courtyard: g.courtyard.map(|c| [c.min_mm, c.max_mm]),
    }
}

/// The board's connectors: every component that classifies as one, and any
/// component in `named`, in component order. `connector_mpns` are casefolded.
pub fn connectors(
    si: &SystemInterface,
    detected: &[Detected],
    connector_mpns: &[String],
    named: &[String],
) -> Vec<Connector> {
    let mut found: Vec<Connector> = Vec::new();
    for (component, detected) in si.components.iter().zip(detected) {
        let reference = py_str(&component.reference);
        let footprint = component.footprint.as_deref().unwrap_or("");
        let is_connector = detected.holds(connector_mpns);
        if !is_connector && !named.contains(&reference) {
            continue;
        }
        let connector = Connector {
            name: reference,
            owner: Owner::Board,
            mpn: component.mpn.clone(),
            footprint: Some(footprint.to_owned()).filter(|f| !f.trim().is_empty()),
            mount: (*detected == Detected::Stacks)
                .then(|| crate::derive::stack::STACK_THROUGH.to_owned()),
            datum: None,
            detected: is_connector,
            dnp: component.dnp,
            mating: Vec::new(),
            contacts: Vec::new(),
            backshell: None,
            pins: component.pins.iter().map(pin).collect(),
            pads: pads(component.geometry.as_ref()),
            board: component.geometry.as_ref().map(on_board),
            seat: None,
            path: Vec::new(),
        };
        crate::connector::put(&mut found, connector);
    }
    found
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn round4_matches_format_precision() {
        for v in [
            0.0,
            -0.0,
            -0.00001,
            0.00005,
            0.00015,
            0.00025,
            1.23454,
            1.23455,
            1.23456,
            -12.34565,
            123.456749,
            123.456751,
            99999.99995,
            1.5e7,
            f64::NAN,
        ] {
            let expected: f64 = format!("{v:.4}").parse().unwrap_or(v);
            let expected = if expected == 0.0 { 0.0 } else { expected };
            let got = round4(v);
            assert!(
                (got.is_nan() && expected.is_nan()) || got.to_bits() == expected.to_bits(),
                "round4({v}) = {got}, expected {expected}"
            );
        }
    }

    fn found(
        lib_id: &str,
        footprint: &str,
        fields: &Map<String, Value>,
        mpn: Option<&str>,
        connector_mpns: &[String],
    ) -> bool {
        detect(lib_id, footprint, Some(fields), mpn).holds(connector_mpns)
    }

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
        assert!(found("Connector:X", "", &fields, None, &[]));
        assert!(!found(
            "TestPoint:TestPoint",
            "Connector:x",
            &fields,
            None,
            &[]
        ));
        assert!(found(
            "Lib:X",
            "",
            &fields,
            Some(" ADM6-30 "),
            &["adm6-30".into()]
        ));
        fields.insert("Prism Connector".into(), Value::from(" No "));
        assert!(!found("Connector:X", "", &fields, None, &[]));
    }

    #[test]
    fn company_prefixed_connector_libraries_classify_without_false_positives() {
        let fields = Map::new();
        assert!(found(
            "Acme_Connectors:ADM6-30-X-X-4-0-A-X",
            "",
            &fields,
            None,
            &[]
        ));
        assert!(found(
            "Acme_SOMs:SOM_J15",
            "Acme_Connectors:ADF6-30-03.5-L-4-0-A-TR",
            &fields,
            None,
            &[]
        ));
        assert!(found("Acme-Connector-2mm:HDR", "", &fields, None, &[]));
        assert!(found("AcmeConnectors:J15", "", &fields, None, &[]));
        assert!(!found(
            "TestPoint:TestPoint",
            "Acme_Connectors:TP1",
            &fields,
            None,
            &[]
        ));
        assert!(!found(
            "Disconnector:SW1",
            "Jumper:SolderJumper_2_Open",
            &fields,
            None,
            &[]
        ));
    }

    #[test]
    fn a_part_named_as_a_connector_is_one_whatever_its_library() {
        for name in [
            "acme:Connector_02x60_Odd_Even",
            "acme:Conn_01x04",
            "acme:Connector",
            "Connector_Samtec_QTH",
        ] {
            assert!(super::is_connector_name(name), "{name}");
        }
        for name in [
            "Connector:TestPoint",
            "acme:Connection_Mark",
            "acme:Connectorless",
            "acme:Controller",
            "acme:USB_C",
            "",
        ] {
            assert!(!super::is_connector_name(name), "{name}");
        }
    }
}
