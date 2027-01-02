//! A harness as the view shows it: what the document stores, and what follows from it.
//! A stored field that is absent was not set; what the item then takes is beside it.

use super::size::Size;
use crate::harness::{
    Bundle, Cable, Defaults, Fitting, HarnessEnd, Land, Node, Note, Picture, Wire, WireEnd,
};
use crate::out::{PartRef, Seat};
use crate::patch::{Saver, Stretch};
use crate::pose::Vec3;
use crate::sources::{PartSet, Pinout};
use serde::Serialize;

#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct HarnessOut {
    pub id: String,
    pub name: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub part_number: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub part_revision: Option<String>,
    pub links: Vec<Stretch>,
    pub defaults: Defaults,
    pub ends: Vec<EndOut>,
    pub nodes: Vec<NodeOut>,
    pub bundles: Vec<BundleOut>,
    pub wires: Vec<WireOut>,
    pub cables: Vec<CableOut>,
    /// Wires that could be added, for the author to accept.
    pub proposed: Vec<ProposedWire>,
    pub bom: Vec<BomLine>,
    pub continuity: Continuity,
    /// What the workshop has to know, each with those of its items that are still there.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub notes: Vec<Note>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub pictures: Vec<Picture>,
}

/// What a tester should find while nothing is plugged in: each net joined, and open to every
/// other but through a part.
#[derive(Clone, Debug, Default, Serialize, PartialEq)]
pub struct Continuity {
    pub nets: Vec<NetCheck>,
    pub parts: Vec<PartCheck>,
}

#[derive(Clone, Debug, Default, Serialize, PartialEq)]
pub struct NetCheck {
    /// Where a probe reaches it, in the ends' order.
    pub points: Vec<TestPoint>,
    pub wires: Vec<String>,
}

#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct TestPoint {
    /// The harness end.
    pub at: String,
    pub cavity: Option<String>,
    pub land: Option<Land>,
    /// On a lead, whose wires stay apart.
    pub wire: Option<String>,
}

/// A resistor or diode, and the net on each side (`1` and `2`, or `a` and `k`), as its place in
/// `nets`; null where no wire is.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct PartCheck {
    pub id: String,
    pub nets: Vec<Option<usize>>,
}

#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct EndOut {
    #[serde(flatten)]
    pub item: HarnessEnd,
    pub designator: String,
    /// What it mates, as `Board J1` or a patch connector's name; null for the others.
    pub name: Option<String>,
    /// The connector saver on what it mates; null without one.
    pub saver: Option<Saver>,
    /// The harness that brings the housing both share, when it is not this one.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub housing_in: Option<String>,
    /// The ready-made cable it is a connector of.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub comes_with: Option<String>,
    /// The wires its part is bought with, for a pre-wired connector.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pinout: Option<Pinout>,
    /// Where it is in 3D; null when nobody has said, and for a terminal or lead.
    pub at: Option<Seat>,
    /// Which of the harness's parts it is in, from 1; one harness should be one.
    pub assembly: usize,
    /// Its cavities, in the connector's order.
    pub pins: Vec<EndPin>,
    /// Parts that mate the connector, while none is chosen: a device's own, then the catalog's.
    pub proposed_parts: Vec<PartRef>,
    /// What the device's maker lists for the part that mates it, while none is chosen.
    pub proposed_contacts: Vec<PartRef>,
    pub proposed_backshell: Option<PartRef>,
    /// The part sets of what it mates, while it has neither a housing nor contacts.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub proposed_sets: Vec<PartSet>,
    /// What is on the housing its wires go through, whichever harness brings it.
    #[serde(skip)]
    pub(super) fitted: Vec<Fitting>,
    /// What its wires take unless they say otherwise.
    pub wire_lengths: Lengths,
}

/// A cavity: the pin it meets, its wires, and what is fitted in it.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct EndPin {
    pub number: String,
    pub name: Option<String>,
    pub net: Option<String>,
    /// The board keeps the pin unconnected.
    pub reserved: bool,
    pub wires: Vec<String>,
    pub contact: Option<String>,
    pub seal: Option<String>,
    pub plug: Option<String>,
    /// `contact` and `seal` when one was chosen without knowing that it fits the wire.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub unchecked: Vec<&'static str>,
}

#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct NodeOut {
    #[serde(flatten)]
    pub item: Node,
    pub designator: String,
    pub assembly: usize,
}

#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BundleOut {
    #[serde(flatten)]
    pub item: Bundle,
    pub designator: String,
    /// The wires that run through it.
    pub wires: Vec<String>,
    /// Estimated diameter over what covers all of it; null while a wire's is unknown.
    pub diameter_mm: Option<f64>,
    /// The same without its coverings.
    #[serde(skip)]
    pub(super) bare_mm: Option<f64>,
    pub min_bend_mm: Option<f64>,
    /// Where it runs in 3D, in place of its stored `path`; null while an end has no place.
    pub run: Option<Run>,
}

/// A bundle in 3D, from its `a` end, mm in the system's frame.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Run {
    pub points: Vec<Vec3>,
    pub source: RunSource,
    /// What tells its CAD path from any other.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub path_id: Option<String>,
    /// What it is drawn as thick as, mm. Sizes nobody gave are guessed.
    pub diameter_mm: f64,
    /// What runs in it, largest first.
    pub section: Vec<Member>,
}

/// A wire, twist or cable in a bundle's cross section: its middle from the bundle's and its diameter, mm.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Member {
    pub id: String,
    pub x: f64,
    pub y: f64,
    pub d: f64,
}

#[derive(Clone, Copy, Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum RunSource {
    /// Someone shaped it in CAD.
    Cad,
    /// Someone shaped it in Prism.
    Shaped,
    /// Nobody has: a few points a curve through them shows what it joins.
    Estimated,
}

/// What a length was taken from.
#[derive(Clone, Copy, Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Basis {
    /// Typed for this end of the wire.
    Wire,
    /// Typed for all wires at the connector.
    End,
    /// The catalog's, for the part there.
    Part,
    Harness,
}

/// One length at the end of a wire.
#[derive(Clone, Debug, Default, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Term {
    /// Null while nobody has said; it then counts as nothing.
    pub mm: Option<f64>,
    pub basis: Option<Basis>,
    /// The MPN it is from.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub from: Option<String>,
    /// What it would be without the length someone typed.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub given: Option<f64>,
    /// The MPN the catalog has no such length for.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub missing: Option<String>,
}

/// The lengths at one end; absent where there is nothing to have one.
#[derive(Clone, Debug, Default, Serialize, PartialEq)]
pub struct Lengths {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub strip: Option<Term>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub insertion: Option<Term>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub entry: Option<Term>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra: Option<Term>,
}

#[derive(Clone, Debug, Default, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct WireLengths {
    /// All the bundles it runs through; null while one has no length.
    pub bundles_mm: Option<f64>,
    pub a: Lengths,
    pub b: Lengths,
}

#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct WireOut {
    #[serde(flatten)]
    pub item: Wire,
    pub designator: String,
    /// The net it carries, by name.
    pub signal: Option<String>,
    /// The system net it is part of.
    pub net: Option<String>,
    /// Its gauge, its own, its part's or the harness's; null when it is sized in mm².
    pub gauge: Option<i32>,
    /// The same in mm²; null when it is sized in gauges.
    pub size_mm2: Option<f64>,
    /// The MPN it is cut from, its own or the harness's.
    pub cut_from: Option<String>,
    pub diameter_mm: Option<f64>,
    pub cut_mm: Option<f64>,
    /// What a cut that follows the bundles is made of.
    pub lengths: WireLengths,
    /// The pre-wired connector or ready-made cable it is bought with.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub comes_with: Option<String>,
    /// `bought`, `typed`, or `bundles`; null while the length is unknown.
    pub length_basis: Option<&'static str>,
    /// The bundles it runs through, from its `a` end.
    pub route: Vec<String>,
    pub assembly: usize,
}

impl WireOut {
    pub(super) fn size(&self) -> Option<Size> {
        Size::typed(self.gauge, self.size_mm2)
    }
}

#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct CableOut {
    #[serde(flatten)]
    pub item: Cable,
    pub designator: String,
    pub wires: Vec<String>,
    /// The wires its part is bought with, when it is ready-made.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pinout: Option<Pinout>,
    /// Its longest wire; null while any is unknown.
    pub cut_mm: Option<f64>,
    /// Over its jacket: its own, or its part's.
    #[serde(skip)]
    pub(super) jacket_mm: Option<f64>,
}

#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct ProposedWire {
    pub a: WireEnd,
    pub b: WireEnd,
    pub link: String,
    /// `link`: its mapping joins these pins; `name`: their names agree; `number`: only their numbers do.
    pub basis: &'static str,
    pub signal: Option<String>,
}

/// One thing to buy or cut, and where it goes.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BomLine {
    /// Such as `housing`, `contact`, `wire` or a fitting's own kind.
    pub kind: String,
    pub mpn: Option<String>,
    pub manufacturer: Option<String>,
    /// What it is when there is no MPN to say so.
    pub description: Option<String>,
    pub quantity: usize,
    /// Total length of what is cut, of the pieces whose length is known.
    pub length_mm: Option<f64>,
    /// Pieces whose length is unknown.
    pub unknown_lengths: usize,
    pub items: Vec<String>,
}

/// One thing to buy or cut for the whole system, and what takes it.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SystemBomLine {
    pub kind: String,
    pub mpn: Option<String>,
    pub manufacturer: Option<String>,
    pub description: Option<String>,
    pub quantity: usize,
    pub length_mm: Option<f64>,
    pub unknown_lengths: usize,
    pub uses: Vec<BomUse>,
}

/// How much of a line one harness takes, or the system itself.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BomUse {
    /// None for what no harness brings: feed-throughs and connector savers.
    pub harness: Option<String>,
    pub quantity: usize,
    pub length_mm: Option<f64>,
    pub unknown_lengths: usize,
    pub items: Vec<BomItem>,
}

#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct BomItem {
    /// In its harness, or in the system: a patch connector's id or `occ/conn`.
    pub id: String,
    pub name: String,
}
