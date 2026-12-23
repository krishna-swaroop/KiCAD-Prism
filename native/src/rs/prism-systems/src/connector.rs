//! One connector in the shape every source gives it, whatever its owner.

use crate::out::Seat;
use serde::{Deserialize, Serialize};

/// Where a connector comes from.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Owner {
    Board,
    Device,
    Package,
}

/// A connector datum: origin, mating normal and key direction, in the connector's own frame, mm.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct Datum {
    pub origin: [f64; 3],
    pub normal: [f64; 3],
    pub key: [f64; 3],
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
    /// A package port's or a device's pins that share a net inside it have the same group.
    pub group: Option<u32>,
    /// The net's name in the package, when two of the package's nets are named `net`.
    pub net_in_package: Option<String>,
}

impl Pin {
    /// What a bought-in unit calls it, when that says more than its number. A board's pin goes by
    /// its net: the symbol's `NC` on a pin without one is no signal.
    pub fn own_name(&self) -> Option<&str> {
        own_name(self.name.as_deref().filter(|_| self.device), &self.number)
    }
}

/// A pin's name, unless it is blank or only repeats the number.
pub fn own_name<'a>(name: Option<&'a str>, number: &str) -> Option<&'a str> {
    name.map(str::trim)
        .filter(|n| !n.is_empty() && *n != number)
}

/// A pad in the connector's footprint (library) frame, mm.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
pub struct Pad {
    pub pin: String,
    pub x: f64,
    pub y: f64,
}

/// A footprint's pads in its board's frame (Y up), mm, and its side.
#[derive(Clone, Debug, PartialEq)]
pub struct OnBoard {
    pub bottom: bool,
    pub pads: Vec<Pad>,
    /// The footprint's anchor.
    pub at: [f64; 2],
    pub turn_deg: f64,
    /// The least and greatest corner of its courtyard, turned back to 0°, Y up.
    pub courtyard: Option<[[f64; 2]; 2]>,
}

/// How much farther a right-angled connector's body reaches past its contacts on its open side
/// than on the opposite one, mm. An upright one's shroud is off centre by less.
const LIES_OVER_MM: f64 = 3.5;

/// The mating face of a connector that lies on its board, in the board's frame, mm.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct SideFace {
    pub at: [f64; 2],
    /// Its middle above the board's surface.
    pub height: f64,
    pub out: [f64; 2],
}

impl OnBoard {
    /// Where a right-angled connector opens. None when its body stands over its contacts, so it
    /// opens away from the board, or when the footprint has no courtyard to tell.
    pub fn side_face(&self) -> Option<SideFace> {
        let [min, max] = self.courtyard?;
        let (s, c) = self.turn_deg.to_radians().sin_cos();
        let contacts: Vec<[f64; 2]> = self
            .pads
            .iter()
            .filter(|p| takes_cavity(&p.pin))
            .map(|p| {
                let (x, y) = (p.x - self.at[0], p.y - self.at[1]);
                [x * c + y * s, y * c - x * s]
            })
            .collect();
        let first = *contacts.first()?;
        let least = |i: usize| contacts.iter().map(|p| p[i]).fold(first[i], f64::min);
        let most = |i: usize| contacts.iter().map(|p| p[i]).fold(first[i], f64::max);
        let lean = [0, 1].map(|i| (max[i] - most(i)) - (least(i) - min[i]));
        let axis = usize::from(lean[1].abs() > lean[0].abs());
        if lean[axis].abs() < LIES_OVER_MM {
            return None;
        }
        let across = 1 - axis;
        let mut at = [0.0; 2];
        at[axis] = if lean[axis] > 0.0 {
            max[axis]
        } else {
            min[axis]
        };
        at[across] = f64::midpoint(least(across), most(across));
        let mut out = [0.0; 2];
        out[axis] = lean[axis].signum();
        let turned = |[x, y]: [f64; 2]| [x * c - y * s, x * s + y * c];
        let [x, y] = turned(at);
        Some(SideFace {
            at: [self.at[0] + x, self.at[1] + y],
            // Its contacts bend down to the board, so rows as deep as this stand as high.
            height: (most(axis) - least(axis)) / 2.0 + pitch(&contacts),
            out: turned(out),
        })
    }

    /// A direction in the footprint's library frame (Y down, Z up), in the board's.
    pub fn vector(&self, [x, y, z]: [f64; 3]) -> [f64; 3] {
        let (s, c) = self.turn_deg.to_radians().sin_cos();
        // A footprint on the back is stored mirrored, and what stood up hangs down.
        let (y, z) = if self.bottom { (-y, -z) } else { (y, z) };
        [x * c + y * s, x * s - y * c, z]
    }
}

/// A connector of an occurrence. `datum` is a device's or a package port's own;
/// a board connector's comes from its catalog part. `detected` is false for a
/// board component that is a connector only because the system names it.
#[derive(Clone, Debug, PartialEq)]
pub struct Connector {
    pub name: String,
    pub owner: Owner,
    pub mpn: Option<String>,
    /// A board connector's footprint id as the board names it (`Lib:Name`); None for devices and
    /// package ports. It picks the catalog part's footprint datum.
    pub footprint: Option<String>,
    pub mount: Option<String>,
    pub datum: Option<Datum>,
    pub detected: bool,
    /// True when a board component is marked Do-Not-Populate (`dnp: true`).
    pub dnp: bool,
    /// MPNs this connector names as its mating parts (a device's `Prism.<conn>.MatingPart`).
    pub mating: Vec<String>,
    /// The contacts and backshell a device's maker lists for its mating part.
    pub contacts: Vec<String>,
    pub backshell: Option<String>,
    pub pins: Vec<Pin>,
    pub pads: Vec<Pad>,
    /// Where the footprint's pads are on its own board; None for devices and package ports.
    pub board: Option<OnBoard>,
    /// Where a package port is in the package, as its revision froze it; None for the others.
    pub seat: Option<Seat>,
    /// A package port's inner occurrence names, outermost first, as its revision froze
    /// them: where the port comes from inside the package. Empty for boards and
    /// devices, and for a port of a revision that did not record it.
    pub path: Vec<String>,
}

/// The least distance between two contacts, or 0 for a single one.
fn pitch(contacts: &[[f64; 2]]) -> f64 {
    let gaps = contacts.iter().enumerate().flat_map(|(i, p)| {
        let rest = &contacts[i + 1..];
        rest.iter().map(|q| (p[0] - q[0]).hypot(p[1] - q[1]))
    });
    let least = gaps.filter(|g| *g > 1e-3).fold(f64::INFINITY, f64::min);
    if least.is_finite() { least } else { 0.0 }
}

/// Pad numbers KiCad's libraries give mounting and shield pads (KLC): they take no cavity.
const NO_CAVITY: [&str; 2] = ["MP", "SH"];

/// Whether a pad is a contact: not a mounting, alignment or shield pad.
pub(crate) fn takes_cavity(number: &str) -> bool {
    !number.is_empty() && !NO_CAVITY.iter().any(|n| number.eq_ignore_ascii_case(n))
}

impl Connector {
    /// Pins a cable housing needs a cavity for: all but the mounting and shield pads.
    pub fn cavity_pins(&self) -> usize {
        self.pins.iter().filter(|p| takes_cavity(&p.number)).count()
    }

    /// A device connector with no part and no mating part: wires leave the device with no
    /// connector, so its harness end takes no housing.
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
            contacts: Vec::new(),
            backshell: None,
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
                    group: None,
                    net_in_package: None,
                })
                .collect(),
            pads: Vec::new(),
            board: None,
            seat: None,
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
