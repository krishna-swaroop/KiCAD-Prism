//! A harness as the document stores it: wires between the connectors its links join.
//!
//! An item's id is its designator in lower case (`w12` is W12), so a harness has one name
//! per thing. Numbers count up per letter and are never given to another item.

use crate::document::Document;
use crate::patch::{Half, Patch, Stop, Stretch};
use crate::pose::Vec3;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap, HashSet};

/// A harness: one assembly, the links it carries, and what it is made of.
#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Harness {
    pub id: String,
    pub name: String,
    /// What the finished harness is ordered and filed under.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub part_number: Option<String>,
    /// Its revision under that number, which is not the system's.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub part_revision: Option<String>,
    /// What it carries: links, whole or between patch connectors. Each stretch is in one
    /// harness at most.
    #[serde(default)]
    pub links: Vec<Stretch>,
    #[serde(default)]
    pub defaults: Defaults,
    #[serde(default)]
    pub ends: Vec<HarnessEnd>,
    #[serde(default)]
    pub nodes: Vec<Node>,
    #[serde(default)]
    pub bundles: Vec<Bundle>,
    #[serde(default)]
    pub wires: Vec<Wire>,
    #[serde(default)]
    pub cables: Vec<Cable>,
    /// What whoever builds it has to know, in the order it is printed.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub notes: Vec<Note>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub pictures: Vec<Picture>,
    /// Designator letters → the highest number given out, removed items included. The document
    /// keeps it apart, since it is not part of the design.
    #[serde(skip)]
    pub(crate) last_numbers: BTreeMap<String, u32>,
}

/// An instruction for the workshop.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Note {
    pub text: String,
    /// The items it is about. One that has gone since is not listed any more.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub at: Vec<String>,
}

/// A picture someone brought into the system, printed with the notes.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Picture {
    /// Its name among the system's pictures.
    pub file: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub caption: Option<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub at: Vec<String>,
}

/// What a wire or bundle that does not say otherwise takes.
#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Defaults {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub awg: Option<i32>,
    /// Its conductor's area, in place of a gauge.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mm2: Option<f64>,
    /// The wire part's MPN.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub part: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub od_mm: Option<f64>,
    /// Added to a routed wire at each end.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub end_allowance_mm: Option<f64>,
    /// Least bend radius over the bundle's diameter.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub bend_ratio: Option<f64>,
}

#[derive(Clone, Copy, Debug, Default, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum EndKind {
    /// Mates a connector of the system. Comes and goes with the harness's links.
    #[default]
    Connector,
    /// Mates a half of a patch connector, and comes and goes with the links too.
    Patch,
    /// One lug or stud that joins every wire on it.
    Terminal,
    /// Bare or supplier-terminated wires that stay apart.
    Lead,
}

/// How wires finish on a board or device without a housing that mates it.
#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Finish {
    /// Ring terminals, on studs or screws.
    Ring,
    Spade,
    /// Ferrules, in clamps.
    Ferrule,
    /// Nothing but solder.
    Solder,
    /// In a connector bought with its wires in it, which `part` is. Never one pin's alone.
    Prewired,
}

impl Finish {
    /// Whether its wires take a contact, terminal or ferrule.
    pub fn gripped(self) -> bool {
        !matches!(self, Self::Solder | Self::Prewired)
    }
}

/// Where wires finish.
#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct HarnessEnd {
    pub id: String,
    #[serde(default)]
    pub kind: EndKind,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub label: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub occ: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub conn: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub patch: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub half: Option<Half>,
    /// How its wires finish when no housing mates it; the contacts to choose from are then
    /// terminals or ferrules.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub finish: Option<Finish>,
    /// The housing's, the terminal's or the pre-wired connector's MPN.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub part: Option<String>,
    /// Contacts to choose from; each wired cavity takes the first that fits its wire.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub contacts: Vec<String>,
    /// Seals to choose from, the same way, by the wire's diameter.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub seals: Vec<String>,
    /// What closes a cavity without a wire.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub plug: Option<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub accessories: Vec<Fitting>,
    /// Ferrites, clips and the like, which only the parts list knows of.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub parts: Vec<Extra>,
    /// What its wires take unless they say otherwise.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub lengths: Option<OwnLengths>,
    /// Cavity → what it takes instead of the choice by size.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub cavities: BTreeMap<String, Cavity>,
}

impl HarnessEnd {
    /// How a cavity's wire finishes; None in a housing.
    pub fn finish_at(&self, cavity: &str) -> Option<Finish> {
        let own = self.cavities.get(cavity).and_then(|c| c.finish);
        own.or(self.finish)
    }

    /// Whether the contacts to choose from are for this cavity.
    pub fn chooses(&self, cavity: &str) -> bool {
        let finish = self.finish_at(cavity);
        finish == self.finish && finish.is_none_or(Finish::gripped)
    }
}

/// A backshell, boot, sleeve or other part fitted to an end, bundle or branch.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Fitting {
    /// What it is, such as `backshell`, `boot`, `braid` or `heat-shrink`.
    pub kind: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub part: Option<String>,
    /// How much is cut; on a bundle, its whole length when absent.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub length_mm: Option<f64>,
}

/// Any other part that goes with an end or a bundle. It changes no length, diameter or check.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Extra {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub part: Option<String>,
    /// How many; one when absent.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub quantity: Option<u32>,
}

#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Cavity {
    /// When this one finishes unlike the others.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub finish: Option<Finish>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub contact: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub seal: Option<String>,
}

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum NodeKind {
    /// Where bundles meet.
    Branch,
    /// Joins every wire on it.
    Splice,
    /// Between its sides `1` and `2`.
    Resistor,
    /// Between its sides `a` (anode) and `k`.
    Diode,
    /// Between its sides `1` and `2`, which it joins until it blows.
    Fuse,
}

/// A point inside the harness.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Node {
    pub id: String,
    pub kind: NodeKind,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub label: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub part: Option<String>,
    /// The fuse's own MPN, where `part` is its holder.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub fuse: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub value: Option<String>,
    /// Where someone put it in 3D, mm in the system's frame. A bundle with a `path` has it where that ends.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub at: Option<Vec3>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub coverings: Vec<Fitting>,
}

/// How far from the system's origin a bundle may run, mm.
const FAR_MM: f64 = 100_000.0;
/// The most points a bundle's path may have.
const MOST_POINTS: usize = 2000;
/// The most points someone may shape a bundle through.
const MOST_SHAPED: usize = 100;
const MOST_NOTES: usize = 100;
const MOST_PICTURES: usize = 24;

/// A run of the harness between two ends or nodes. The bundles never form a loop.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Bundle {
    pub id: String,
    pub a: String,
    pub b: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub label: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub length_mm: Option<f64>,
    /// Where `lengthMm` was measured; none when someone typed it.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub measured: Option<Measured>,
    /// `lengthMm` came from cutting or gathering bundles on the drawing: nobody has measured or typed it.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub estimated: bool,
    /// Where it runs in 3D as someone shaped it in CAD, from `a` to `b`, mm in the system's frame.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub path: Option<Vec<Vec3>>,
    /// The points someone had it run through in Prism's own 3D view, from `a` to `b`, without its
    /// ends. Not with a `path`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub points: Option<Vec<Vec3>>,
    /// The CAD path that was shaped on, as `path_id` tells it from others, so that the linked design may
    /// draw over that one and no other.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub replaces: Option<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub coverings: Vec<Fitting>,
    /// Ferrites, clips and the like, which only the parts list knows of.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub parts: Vec<Extra>,
}

/// The CAD design a length came from.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Measured {
    pub tool: String,
    pub design: String,
}

/// How a wire finishes at a connector without taking a cavity.
#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Land {
    /// On the backshell or connector body.
    Backshell,
    /// Cut back and insulated.
    Open,
}

/// Lengths someone typed in place of the catalog's or the harness's.
#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct OwnLengths {
    /// Insulation taken off. Printed, and no part of the cut.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub strip_mm: Option<f64>,
    /// How far the wire goes into its contact, terminal or splice.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub insertion_mm: Option<f64>,
    /// Its way through the backshell.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub entry_mm: Option<f64>,
    /// To spare, in place of the harness's.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub extra_mm: Option<f64>,
}

/// One end of a wire: an end or node, with the cavity or side it takes there.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct WireEnd {
    pub at: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub cavity: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub land: Option<Land>,
    /// Its own lengths here, over the connector's. They stay behind when the wire moves.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub lengths: Option<OwnLengths>,
}

impl WireEnd {
    /// Whether both are the same cavity, landing or splice, whatever their lengths.
    pub fn same_point(&self, other: &Self) -> bool {
        (&self.at, &self.cavity, self.land) == (&other.at, &other.cavity, other.land)
    }
}

/// One conductor.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Wire {
    pub id: String,
    pub a: WireEnd,
    pub b: WireEnd,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub label: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub awg: Option<i32>,
    /// Its conductor's area, in place of a gauge.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mm2: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub part: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub od_mm: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub color: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub stripe: Option<String>,
    /// Text printed on or sleeved over the wire, from its `a` end.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub markers: Vec<String>,
    /// The cut length someone typed; it wins over the bundles'.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub length_mm: Option<f64>,
    /// The cable it is a core of.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub cable: Option<String>,
    /// The core's name in the cable; `S` is the shield.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub core: Option<String>,
    /// The group it is twisted with.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub twist: Option<String>,
    /// Someone meant it to share its contact with another wire.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub shared: bool,
    /// Why it is as it is; a wire on a reserved pin needs one.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub note: Option<String>,
}

impl Wire {
    pub fn ends(&self) -> [&WireEnd; 2] {
        [&self.a, &self.b]
    }

    pub fn is_shield(&self) -> bool {
        self.cable.is_some() && self.core.as_deref() == Some(SHIELD)
    }
}

/// The name of a cable's shield among its cores.
pub const SHIELD: &str = "S";

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum CableKind {
    /// Cores in a jacket.
    Cable,
    /// Loose wires twisted together.
    Twist,
}

/// A cable or a twisted group; its wires name it.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Cable {
    pub id: String,
    pub kind: CableKind,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub label: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub part: Option<String>,
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub shielded: bool,
    /// Bought ready-made, with the connectors its cores are on.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub bought: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub od_mm: Option<f64>,
}

/// Why a harness cannot be stored: a reason code and what is wrong.
pub(crate) type Problem = (&'static str, String);

/// An item's designator: its id in capitals.
pub fn designator(id: &str) -> String {
    id.to_uppercase()
}

/// `w12` → (`w`, 12). None for anything that is not letters then a number from 1.
pub(crate) fn numbered(id: &str) -> Option<(&str, u32)> {
    let at = id.find(|c: char| !c.is_ascii_lowercase())?;
    let (letters, digits) = id.split_at(at);
    let plain = digits.bytes().all(|b| b.is_ascii_digit()) && !digits.starts_with('0');
    (!letters.is_empty() && plain).then(|| Some((letters, digits.parse().ok()?)))?
}

impl EndKind {
    pub(crate) fn letters(self) -> &'static str {
        match self {
            Self::Connector | Self::Patch => "c",
            Self::Terminal | Self::Lead => "t",
        }
    }
}

impl HarnessEnd {
    /// Whether it comes and goes with the harness's links.
    pub(crate) fn follows_links(&self) -> bool {
        matches!(self.kind, EndKind::Connector | EndKind::Patch)
    }

    /// The connector or patch half it mates.
    pub(crate) fn stop(&self) -> Option<Stop> {
        match self.kind {
            EndKind::Connector => Some(Stop::Connector {
                occ: self.occ.clone()?,
                conn: self.conn.clone()?,
            }),
            EndKind::Patch => Some(Stop::Half {
                patch: self.patch.clone()?,
                half: self.half?,
            }),
            EndKind::Terminal | EndKind::Lead => None,
        }
    }

    /// What it mates, as two names no other connector has: `(occ, conn)`, or a patch
    /// connector and its half.
    pub(crate) fn place(&self) -> Option<(&str, &str)> {
        match self.kind {
            EndKind::Patch => Some((self.patch.as_deref()?, self.half?.as_str())),
            _ => self.occ.as_deref().zip(self.conn.as_deref()),
        }
    }
}

impl NodeKind {
    pub(crate) fn letters(self) -> &'static str {
        match self {
            Self::Branch => "bp",
            Self::Splice => "s",
            Self::Resistor => "r",
            Self::Diode => "d",
            Self::Fuse => "f",
        }
    }

    /// The names of its two sides; empty when all its wires meet.
    pub fn sides(self) -> &'static [&'static str] {
        match self {
            Self::Resistor | Self::Fuse => &["1", "2"],
            Self::Diode => &["a", "k"],
            Self::Branch | Self::Splice => &[],
        }
    }
}

impl CableKind {
    pub(crate) fn letters(self) -> &'static str {
        match self {
            Self::Cable => "cb",
            Self::Twist => "tw",
        }
    }
}

impl Harness {
    pub fn end(&self, id: &str) -> Option<&HarnessEnd> {
        self.ends.iter().find(|e| e.id == id)
    }

    pub fn node(&self, id: &str) -> Option<&Node> {
        self.nodes.iter().find(|n| n.id == id)
    }

    pub fn cable(&self, id: &str) -> Option<&Cable> {
        self.cables.iter().find(|c| c.id == id)
    }

    /// Every item's id with the letters its kind takes.
    pub(crate) fn ids(&self) -> impl Iterator<Item = (&str, &'static str)> {
        let ends = self.ends.iter().map(|e| (e.id.as_str(), e.kind.letters()));
        let nodes = self.nodes.iter().map(|n| (n.id.as_str(), n.kind.letters()));
        let cables = self
            .cables
            .iter()
            .map(|c| (c.id.as_str(), c.kind.letters()));
        let bundles = self.bundles.iter().map(|b| (b.id.as_str(), "b"));
        let wires = self.wires.iter().map(|w| (w.id.as_str(), "w"));
        ends.chain(nodes).chain(cables).chain(bundles).chain(wires)
    }

    /// The next id of a kind, now given out.
    pub(crate) fn next_id(&mut self, letters: &str) -> String {
        let last = self.last_numbers.entry(letters.to_owned()).or_insert(0);
        *last += 1;
        format!("{letters}{last}")
    }

    /// Give the harness an end for each connector and patch half its links reach. Ends no link
    /// needs go, unless a wire or bundle is still on them: [`Harness::check`] then says so.
    pub(crate) fn follow_links(&mut self, document: &Document) {
        let mut wanted: Vec<Stop> = Vec::new();
        for stretch in &self.links {
            let link = document.connections.iter().find(|c| c.id == stretch.link);
            for stop in link.and_then(|l| l.stops(stretch)).into_iter().flatten() {
                if !wanted.contains(&stop) {
                    wanted.push(stop);
                }
            }
        }
        self.ends
            .retain(|e| !e.follows_links() || e.stop().is_some_and(|s| wanted.contains(&s)));
        for stop in wanted {
            if self.ends.iter().any(|e| e.stop().as_ref() == Some(&stop)) {
                continue;
            }
            let id = self.next_id("c");
            let blank = HarnessEnd::default();
            self.ends.push(match stop {
                Stop::Connector { occ, conn } => HarnessEnd {
                    id,
                    occ: Some(occ),
                    conn: Some(conn),
                    ..blank
                },
                Stop::Half { patch, half } => HarnessEnd {
                    id,
                    kind: EndKind::Patch,
                    patch: Some(patch),
                    half: Some(half),
                    ..blank
                },
            });
        }
    }

    /// What notes and pictures say they are about, each item once.
    pub(crate) fn say_once(&mut self) {
        for at in self.about() {
            let mut seen = HashSet::new();
            at.retain(|id| seen.insert(id.clone()));
        }
    }

    /// Notes and pictures are about what a new harness has. Another item may get the number of
    /// one it does not have.
    pub(crate) fn forget_missing(&mut self) {
        let here: HashSet<String> = self.ids().map(|(id, _)| id.to_owned()).collect();
        for at in self.about() {
            at.retain(|id| here.contains(id));
        }
        self.say_once();
    }

    fn about(&mut self) -> impl Iterator<Item = &mut Vec<String>> {
        let notes = self.notes.iter_mut().map(|n| &mut n.at);
        notes.chain(self.pictures.iter_mut().map(|p| &mut p.at))
    }

    /// Whether the harness holds together: every id is of its kind and used once, and every
    /// reference names something that can take it. Whether the design is right is for the
    /// findings.
    pub(crate) fn check(&self, patches: &[Patch]) -> Result<(), Problem> {
        self.check_ids()?;
        self.check_ends(patches)?;
        self.check_sizes()?;
        let twist = |c: &&Cable| c.bought && c.kind == CableKind::Twist;
        if let Some(cable) = self.cables.iter().find(twist) {
            let detail = "only a cable is bought ready-made";
            return Err(("invalid", format!("{}: {detail}", cable.id)));
        }
        self.check_bundles()?;
        if self.notes.len() > MOST_NOTES || self.pictures.len() > MOST_PICTURES {
            let detail =
                format!("a harness has at most {MOST_NOTES} notes and {MOST_PICTURES} pictures");
            return Err(("invalid", detail));
        }
        self.check_wires(patches)
    }

    fn check_ids(&self) -> Result<(), Problem> {
        let mut seen = HashSet::new();
        for (id, letters) in self.ids() {
            match numbered(id) {
                Some((found, number)) if found == letters => {
                    if number > self.last_numbers.get(letters).copied().unwrap_or(0) {
                        return Err(("invalid-id", format!("{id} was never given out")));
                    }
                }
                _ => {
                    return Err((
                        "invalid-id",
                        format!("{id} must be {letters} and a number, such as {letters}1"),
                    ));
                }
            }
            if !seen.insert(id) {
                return Err(("id-taken", format!("{id} is used twice")));
            }
        }
        Ok(())
    }

    fn check_sizes(&self) -> Result<(), Problem> {
        let fused = |n: &&Node| n.fuse.is_some() && n.kind != NodeKind::Fuse;
        if let Some(node) = self.nodes.iter().find(fused) {
            return Err(("invalid", format!("{}: only a fuse has a fuse", node.id)));
        }
        let twice = |awg: Option<i32>, mm2: Option<f64>| awg.is_some() && mm2.is_some();
        let wire = self.wires.iter().find(|w| twice(w.awg, w.mm2));
        let what = match wire {
            Some(wire) => wire.id.as_str(),
            None if twice(self.defaults.awg, self.defaults.mm2) => "defaults",
            None => return Ok(()),
        };
        let detail = "a size is awg or mm2, not both; set the other to null";
        Err(("invalid", format!("{what}: {detail}")))
    }

    fn check_ends(&self, patches: &[Patch]) -> Result<(), Problem> {
        let mut stops: HashSet<Stop> = HashSet::new();
        for end in &self.ends {
            if end.stop().is_some_and(|stop| !stops.insert(stop)) {
                let detail = "another end is on the same connector or patch half";
                return Err(("id-taken", format!("{}: {detail}", end.id)));
            }
            let bound = [end.occ.is_some(), end.conn.is_some()];
            let halved = [end.patch.is_some(), end.half.is_some()];
            let shaped = match end.kind {
                EndKind::Connector => bound == [true; 2] && halved == [false; 2],
                EndKind::Patch => {
                    let known = |id: &String| patches.iter().any(|p| p.id == *id);
                    bound == [false; 2]
                        && end.half.is_some()
                        && end.patch.as_ref().is_some_and(known)
                }
                EndKind::Terminal | EndKind::Lead => bound == [false; 2] && halved == [false; 2],
            };
            if !shaped {
                let detail = "a connector end names its board's connector, a patch end its half, others neither";
                return Err(("invalid", format!("{}: {detail}", end.id)));
            }
            let finishes = end
                .finish
                .or_else(|| end.cavities.values().find_map(|c| c.finish));
            if finishes.is_some() && end.kind != EndKind::Connector {
                let detail = "only an end on a board or device has a finish";
                return Err(("invalid", format!("{}: {detail}", end.id)));
            }
            let prewired = end.finish == Some(Finish::Prewired);
            if end.finish.is_some()
                && ((end.part.is_some() && !prewired)
                    || end.plug.is_some()
                    || !end.seals.is_empty())
            {
                let detail = "with a finish it has no housing, seals or plugs; set part, seals and plug to null";
                return Err(("invalid", format!("{}: {detail}", end.id)));
            }
            let mut own = end.cavities.values().filter_map(|c| c.finish);
            if own.any(|f| prewired || f == Finish::Prewired) {
                let detail =
                    "pre-wired is for a whole connector, whose pins have no finish of their own";
                return Err(("invalid", format!("{}: {detail}", end.id)));
            }
        }
        Ok(())
    }

    fn check_bundles(&self) -> Result<(), Problem> {
        let near = |p: &Vec3| p.iter().all(|c| c.is_finite() && c.abs() <= FAR_MM);
        if let Some(node) = self.nodes.iter().find(|n| !n.at.iter().all(near)) {
            return Err(("invalid", format!("{} is too far away", node.id)));
        }
        for bundle in &self.bundles {
            let fits = |p: &Vec<Vec3>| (2..=MOST_POINTS).contains(&p.len()) && p.iter().all(near);
            if !bundle.path.as_ref().is_none_or(fits) {
                return Err(("invalid", format!("{} has no such path", bundle.id)));
            }
            let shaped = |p: &Vec<Vec3>| p.len() <= MOST_SHAPED && p.iter().all(near);
            if !bundle.points.as_ref().is_none_or(shaped) {
                let detail = format!("{} takes up to {MOST_SHAPED} points", bundle.id);
                return Err(("invalid", detail));
            }
            if bundle.path.is_some() && bundle.points.is_some() {
                let detail = "has a path from CAD or points, not both";
                return Err(("invalid", format!("{} {detail}", bundle.id)));
            }
        }
        let mut group: HashMap<&str, &str> = HashMap::new();
        fn root<'a>(group: &HashMap<&'a str, &'a str>, mut at: &'a str) -> &'a str {
            while let Some(&next) = group.get(at) {
                at = next;
            }
            at
        }
        for bundle in &self.bundles {
            for at in [&bundle.a, &bundle.b] {
                if self.end(at).is_none() && self.node(at).is_none() {
                    return Err((
                        "not-found",
                        format!("{} runs to {at}, which is not in the harness", bundle.id),
                    ));
                }
            }
            let (a, b) = (root(&group, &bundle.a), root(&group, &bundle.b));
            if a == b {
                return Err((
                    "loop",
                    format!(
                        "{} would close a loop, leaving a wire two ways to go",
                        bundle.id
                    ),
                ));
            }
            group.insert(a, b);
        }
        Ok(())
    }

    fn check_wires(&self, patches: &[Patch]) -> Result<(), Problem> {
        // Cavity → the wire on it that nobody marked as sharing.
        let mut taken: HashMap<(&str, &str), &str> = HashMap::new();
        for wire in &self.wires {
            for end in wire.ends() {
                self.check_wire_end(wire, end, patches)?;
                let on_connector = self.end(&end.at).is_some();
                if let (true, false, Some(cavity)) = (on_connector, wire.shared, &end.cavity)
                    && let Some(other) = taken.insert((&end.at, cavity), &wire.id)
                {
                    return Err((
                        "cavity-taken",
                        format!(
                            "{} cavity {cavity} already has {}",
                            designator(&end.at),
                            designator(other)
                        ),
                    ));
                }
            }
            if wire.a.same_point(&wire.b) {
                return Err((
                    "invalid",
                    format!("{} starts and finishes at one point", wire.id),
                ));
            }
            self.check_group(wire, wire.cable.as_deref(), CableKind::Cable)?;
            self.check_group(wire, wire.twist.as_deref(), CableKind::Twist)?;
            if wire.core.is_some() != wire.cable.is_some() {
                return Err((
                    "invalid",
                    format!("{}: a core and its cable go together", wire.id),
                ));
            }
        }
        let mut cores = HashSet::new();
        for wire in &self.wires {
            if let (Some(cable), Some(core)) = (&wire.cable, &wire.core)
                && !cores.insert((cable, core))
            {
                return Err(("core-taken", format!("{cable} has two cores named {core}")));
            }
        }
        Ok(())
    }

    fn check_group(&self, wire: &Wire, id: Option<&str>, kind: CableKind) -> Result<(), Problem> {
        match id {
            Some(id) if self.cable(id).is_none_or(|c| c.kind != kind) => Err((
                "not-found",
                format!("{} is in {id}, which is not in the harness", wire.id),
            )),
            _ => Ok(()),
        }
    }

    fn check_wire_end(&self, wire: &Wire, end: &WireEnd, patches: &[Patch]) -> Result<(), Problem> {
        let (id, at) = (&wire.id, &end.at);
        let bare = end.cavity.is_none() && end.land.is_none();
        if let Some(found) = self.end(at) {
            let ok = match found.kind {
                EndKind::Connector | EndKind::Patch => end.cavity.is_some() != end.land.is_some(),
                EndKind::Terminal | EndKind::Lead => bare,
            };
            let patch = patches.iter().find(|p| Some(&p.id) == found.patch.as_ref());
            let lost = patch.filter(|p| end.cavity.as_deref().is_some_and(|c| !p.has(c)));
            return match (ok, lost) {
                (true, None) => Ok(()),
                (true, Some(p)) => Err((
                    "invalid",
                    format!("{id}: {} has pins 1 to {}", p.name, p.pin_count),
                )),
                _ => Err((
                    "invalid",
                    format!(
                        "{id}: a connector takes a cavity or a landing, {at} as it is does not"
                    ),
                )),
            };
        }
        let Some(node) = self.node(at) else {
            return Err((
                "not-found",
                format!("{id} runs to {at}, which is not in the harness"),
            ));
        };
        let sides = node.kind.sides();
        let ok = match (node.kind, end.cavity.as_deref()) {
            (NodeKind::Branch, _) => false,
            (NodeKind::Splice, _) => bare,
            (_, Some(side)) => sides.contains(&side) && end.land.is_none(),
            (_, None) => false,
        };
        if ok {
            Ok(())
        } else {
            let detail = match node.kind {
                NodeKind::Branch => "wires pass a branch, they do not finish there".to_owned(),
                NodeKind::Splice => "a splice has no cavities".to_owned(),
                _ => format!("{at} has sides {}", sides.join(" and ")),
            };
            Err(("invalid", format!("{id}: {detail}")))
        }
    }
}
