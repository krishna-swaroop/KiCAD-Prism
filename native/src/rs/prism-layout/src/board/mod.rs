//! One revision's copper, lowered from the bundle's materialization and
//! joined with the projections that name it. Nothing here reads KiCad files:
//! the `.kicad_pro` is the bundle's own `sources/` member.

pub mod connect;
pub mod load;
pub mod lower;
pub mod meta;
pub mod stack;

use crate::geom::grid::Grid;
use crate::geom::shape::Shape;
use crate::geom::{BBox, Pt};
use geo::MultiPolygon;
use meta::{NetMetrics, Project, Role, SemanticIndex, Terminal};
use stack::Conductor;
use std::collections::{BTreeMap, HashMap};

/// What a piece of copper is.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind {
    Track,
    Arc,
    Pad,
    Via,
    Zone,
    Graphic,
}

impl Kind {
    /// The output spelling.
    #[must_use]
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Track => "track",
            Self::Arc => "track_arc",
            Self::Pad => "pad",
            Self::Via => "via",
            Self::Zone => "zone_fill",
            Self::Graphic => "graphic",
        }
    }

    /// True for tracks and track arcs.
    #[must_use]
    pub fn is_track(self) -> bool {
        matches!(self, Self::Track | Self::Arc)
    }
}

/// One copper primitive on one conductor slice.
#[derive(Debug)]
pub struct Piece {
    /// Operation index in the materialization.
    pub op: u32,
    /// Conductor index.
    pub slice: usize,
    /// Net index (0 = no net).
    pub net: usize,
    pub kind: Kind,
    pub comp: Option<usize>,
    pub pad: Option<String>,
    /// The KiCad item's UID.
    pub uid: String,
    pub shape: Shape,
    pub bbox: BBox,
}

/// One drilled hole (a via barrel or a pad hole).
#[derive(Debug)]
pub struct Barrel {
    pub op: u32,
    pub net: usize,
    pub via: bool,
    pub uid: String,
    pub comp: Option<usize>,
    pub pad: Option<String>,
    /// First and last conductor the hole crosses.
    pub first: usize,
    pub last: usize,
    pub plated: bool,
    pub center: Pt,
    pub drill: Shape,
}

impl Barrel {
    /// The drill diameter (a slot's width).
    #[must_use]
    pub fn drill_mm(&self) -> f64 {
        self.drill.radius * 2.0
    }

    /// True when `piece` is a land of this hole. Vias pasted by other tools
    /// can share a UID, so a via's land must also meet its drill.
    #[must_use]
    pub fn has_land(&self, piece: &Piece) -> bool {
        !self.uid.is_empty()
            && piece.uid == self.uid
            && (!self.via || self.drill.overlaps(&piece.shape))
    }
}

/// A net of the board.
#[derive(Debug)]
pub struct Net {
    pub name: String,
    pub class: String,
    pub role: Role,
}

/// A placed footprint.
#[derive(Debug)]
pub struct Component {
    pub refdes: String,
    pub value: String,
    pub footprint: String,
    pub back: bool,
    pub dnp: bool,
    pub position: Pt,
    /// Indexes of its pad pieces.
    pub pieces: Vec<u32>,
}

/// A loaded revision.
#[derive(Debug)]
pub struct Board {
    pub conductors: Vec<Conductor>,
    pub nets: Vec<Net>,
    pub components: Vec<Component>,
    pub pieces: Vec<Piece>,
    pub barrels: Vec<Barrel>,
    pub diff_pairs: Vec<(String, String, String)>,
    /// Board area with its cutouts.
    pub outline: MultiPolygon<f64>,
    pub outline_bbox: BBox,
    pub index: SemanticIndex,
    pub metrics: Vec<NetMetrics>,
    pub project: Project,
    pub stackup_present: bool,
    /// Spatial index of pieces per conductor.
    pub grids: Vec<Grid>,
    /// Piece indexes per net.
    pub net_pieces: Vec<Vec<u32>>,
    net_by_name: HashMap<String, usize>,
    comp_by_ref: HashMap<String, usize>,
    pins: BTreeMap<(String, String), usize>,
}

impl Board {
    /// The index of the net called `name`.
    #[must_use]
    pub fn net(&self, name: &str) -> Option<usize> {
        self.net_by_name.get(name).copied()
    }

    /// The index of component `refdes`.
    #[must_use]
    pub fn component(&self, refdes: &str) -> Option<usize> {
        self.comp_by_ref.get(refdes).copied()
    }

    /// The schematic terminal of `refdes` pin `pin`.
    #[must_use]
    pub fn terminal(&self, refdes: &str, pin: &str) -> Option<&Terminal> {
        self.pins
            .get(&(refdes.to_owned(), pin.to_owned()))
            .map(|i| &self.index.terminals[*i])
    }

    /// The pin name of a piece's pad, if the schematic gives one.
    #[must_use]
    pub fn pin_name(&self, piece: &Piece) -> Option<&str> {
        let comp = &self.components[piece.comp?];
        let name = self
            .terminal(&comp.refdes, piece.pad.as_deref()?)?
            .pin_name
            .as_deref()?;
        (!name.is_empty() && name != "~").then_some(name)
    }

    /// `"U1.3"` of a pad piece.
    #[must_use]
    pub fn pad_name(&self, piece: &Piece) -> Option<String> {
        let comp = &self.components[piece.comp?];
        Some(format!("{}.{}", comp.refdes, piece.pad.as_deref()?))
    }

    /// The conductor named `name` (KiCad layer name or slice key).
    #[must_use]
    pub fn conductor(&self, name: &str) -> Option<usize> {
        self.conductors
            .iter()
            .position(|c| c.name.eq_ignore_ascii_case(name) || c.key == name)
    }

    /// The KiCad layer name of conductor `slice`.
    #[must_use]
    pub fn layer(&self, slice: usize) -> &str {
        &self.conductors[slice].name
    }

    /// Pieces on `slice` whose extent meets `window`.
    pub fn near(&self, slice: usize, window: &BBox) -> Vec<u32> {
        self.grids[slice].query(window)
    }

    /// The name of net `net`.
    #[must_use]
    pub fn net_name(&self, net: usize) -> &str {
        &self.nets[net].name
    }
}
