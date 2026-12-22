//! A harness as the view shows it: what the document stores, and what follows from it.
//! A stored field that is absent was not set; what the item then takes is beside it.

use crate::harness::{Bundle, Cable, Defaults, HarnessEnd, Node, Wire, WireEnd};
use crate::out::PartRef;
use serde::Serialize;

#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct HarnessOut {
    pub id: String,
    pub name: String,
    pub links: Vec<String>,
    pub defaults: Defaults,
    pub ends: Vec<EndOut>,
    pub nodes: Vec<NodeOut>,
    pub bundles: Vec<BundleOut>,
    pub wires: Vec<WireOut>,
    pub cables: Vec<CableOut>,
    /// Wires that could be added, for the author to accept.
    pub proposed: Vec<ProposedWire>,
    pub bom: Vec<BomLine>,
    /// What is built on its own: its inline connectors cut the harness into these.
    pub assemblies: Vec<AssemblyOut>,
}

/// A part of the harness that comes apart from the rest at its inline connectors.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct AssemblyOut {
    /// What its items call it, from 1.
    pub number: usize,
    /// The author's name for it, else `Piece 1`.
    pub name: String,
    pub ends: Vec<String>,
    pub bom: Vec<BomLine>,
}

#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct EndOut {
    #[serde(flatten)]
    pub item: HarnessEnd,
    pub designator: String,
    /// The connector it mates, as `Board J1`; null for the others.
    pub name: Option<String>,
    /// Which assembly it is in, from 1.
    pub assembly: usize,
    /// Its cavities, in the connector's order.
    pub pins: Vec<EndPin>,
    /// Catalog parts that mate the connector, while no part is chosen.
    pub proposed_parts: Vec<PartRef>,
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
    /// Estimated diameter; null while a wire's is unknown.
    pub diameter_mm: Option<f64>,
    pub min_bend_mm: Option<f64>,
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
    /// Its gauge, its own or the harness's.
    pub gauge: Option<i32>,
    /// The MPN it is cut from, its own or the harness's.
    pub cut_from: Option<String>,
    pub diameter_mm: Option<f64>,
    pub cut_mm: Option<f64>,
    /// `typed`, or `bundles`; null while the length is unknown.
    pub length_basis: Option<&'static str>,
    /// The bundles it runs through, from its `a` end.
    pub route: Vec<String>,
    pub assembly: usize,
}

#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct CableOut {
    #[serde(flatten)]
    pub item: Cable,
    pub designator: String,
    pub wires: Vec<String>,
    /// Its longest wire; null while any is unknown.
    pub cut_mm: Option<f64>,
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
