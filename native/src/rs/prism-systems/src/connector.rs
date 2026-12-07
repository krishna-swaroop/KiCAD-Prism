//! One connector in the shape every source gives it, whatever its owner.

use serde::{Deserialize, Serialize};

/// Where a connector comes from.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Owner {
    Board,
    Device,
    Package,
}

/// A connector datum (D15): origin, mating normal and key direction, in the connector's own frame, mm.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct Datum {
    pub origin: [f64; 3],
    pub normal: [f64; 3],
    pub key: [f64; 3],
}

/// Where a board connector's footprint sits: its board-frame position (+y up), mm,
/// its rotation, degrees, and whether it is on the back.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Placement {
    pub position: [f64; 2],
    pub rotation_deg: f64,
    pub bottom: bool,
}

/// A connector pin. `device` marks a device pin, which has no net of its own.
#[derive(Clone, Debug, PartialEq)]
pub struct Pin {
    pub number: String,
    pub name: Option<String>,
    pub kind: Option<String>,
    pub net: Option<String>,
    pub device: bool,
    /// Connected PCB pad nets when the board projection reported them.
    pub pcb_nets: Option<Vec<String>>,
    /// True when the board projection reported more than one schematic net on this pin.
    pub net_ambiguous: bool,
    /// True when the board projection marked this pin's net as driven by a power symbol.
    pub power_net: bool,
}

/// A pad in the connector's footprint (library) frame, mm.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct Pad {
    pub pin: String,
    pub x: f64,
    pub y: f64,
}

/// A connector of an occurrence. `datum` is a device's or a package port's own;
/// a board connector's comes from its catalog part. `detected` is false for a
/// board component that is a connector only because the system names it (D35).
#[derive(Clone, Debug, PartialEq)]
pub struct Connector {
    pub name: String,
    pub owner: Owner,
    pub mpn: Option<String>,
    /// A board connector's footprint id as the board names it (`Lib:Name`); None for devices and
    /// package ports. It picks the catalog part's footprint datum (D61).
    pub footprint: Option<String>,
    pub mount: Option<String>,
    pub datum: Option<Datum>,
    pub detected: bool,
    /// True when a board component is marked Do-Not-Populate (`dnp: true`).
    pub dnp: bool,
    /// MPNs this connector names as its mating parts (a device's `Prism.<conn>.MatingPart`).
    pub mating: Vec<String>,
    pub pins: Vec<Pin>,
    pub pads: Vec<Pad>,
    /// A board connector's footprint placement (phase 3); None for devices and package ports.
    pub placement: Option<Placement>,
    /// A package port's datum in the package's root body frame, as its release froze it
    /// (P3-02b). Right-handed, unlike `datum`, which stays in the inner connector's
    /// library frame for pin geometry. None for boards and devices, and for a port of a
    /// release made before P3-02b or whose connector the inner system did not place.
    pub body_datum: Option<Datum>,
    /// A package port's inner occurrence names, outermost first, as its release froze
    /// them (F20): where the port comes from inside the package. Empty for boards and
    /// devices, and for a port of a release that did not record it.
    pub path: Vec<String>,
}

/// Pad numbers KiCad's libraries give mounting and shield pads (KLC): they take no cavity.
const NO_CAVITY: [&str; 2] = ["MP", "SH"];

impl Connector {
    /// Pins a cable housing needs a cavity for: all but the mounting and shield pads.
    pub fn cavity_pins(&self) -> usize {
        self.pins
            .iter()
            .filter(|p| !NO_CAVITY.iter().any(|n| p.number.eq_ignore_ascii_case(n)))
            .count()
    }

    /// A device connector with no part and no mating part: wires leave the device with no
    /// connector, so its harness end takes no housing (D12, amended 2026-12-06).
    pub fn is_lead_exit(&self) -> bool {
        self.owner == Owner::Device && self.mpn.is_none() && self.mating.is_empty()
    }

    /// The pin with this number.
    pub fn pin(&self, number: &str) -> Option<&Pin> {
        self.pins.iter().find(|p| p.number == number)
    }
}

/// Add `connector`, replacing one of the same name in place (a later component wins, like a dict).
pub fn put(connectors: &mut Vec<Connector>, connector: Connector) {
    match connectors.iter_mut().find(|c| c.name == connector.name) {
        Some(existing) => *existing = connector,
        None => connectors.push(connector),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn conn(owner: Owner, mpn: Option<&str>, pins: &[&str]) -> Connector {
        Connector {
            name: "J1".into(),
            owner,
            mpn: mpn.map(str::to_owned),
            footprint: None,
            mount: None,
            datum: None,
            detected: true,
            dnp: false,
            mating: Vec::new(),
            pins: pins
                .iter()
                .map(|n| Pin {
                    number: (*n).into(),
                    name: None,
                    kind: None,
                    net: None,
                    device: false,
                    pcb_nets: None,
                    net_ambiguous: false,
                    power_net: false,
                })
                .collect(),
            pads: Vec::new(),
            placement: None,
            body_datum: None,
            path: Vec::new(),
        }
    }

    #[test]
    fn mounting_and_shield_pads_take_no_cavity() {
        let j = conn(
            Owner::Board,
            Some("BM04B-SRSS-TB"),
            &["1", "2", "3", "4", "MP", "sh"],
        );
        assert_eq!(j.cavity_pins(), 4);
    }

    #[test]
    fn a_device_connector_without_parts_is_a_lead_exit() {
        assert!(conn(Owner::Device, None, &["1"]).is_lead_exit());
        assert!(!conn(Owner::Device, Some("SHR-04V-S"), &["1"]).is_lead_exit());
        assert!(!conn(Owner::Board, None, &["1"]).is_lead_exit());
        let mut mated = conn(Owner::Device, None, &["1"]);
        mated.mating.push("SHR-04V-S".into());
        assert!(!mated.is_lead_exit());
    }
}
