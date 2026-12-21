//! Reading a `.prism` bundle into a [`Board`].

use super::lower::{lower, region_shape};
use super::meta::{
    IndexComponent, NetMetrics, Placements, Project, Role, RouteMetrics, SemanticIndex, Stackup,
    net_roles,
};
use super::stack::conductors;
use super::{Barrel, Board, Component, Kind, Net, Piece};
use crate::error::LayoutError;
use crate::geom::grid::Grid;
use crate::geom::poly;
use crate::geom::shape::{Core, Shape};
use crate::geom::{BBox, Pt};
use crate::parallel;
use geo::MultiPolygon;
use prism_bundle::zip::FileSource;
use prism_bundle::{BundleReader, Limits, Work};
use prism_kicad_contracts::generated::materialization_document::{
    BindingEntry, BindingSourceKind, BoardSide, HoleOperation, HolePlating, MaterialAction,
    MaterialOperation, MaterializationDocumentA1, SliceRole, SurfaceMaterial, SurfaceOperation,
};
use prism_kicad_materialization_pack::{PackError, PackLimits, PackReader};
use serde::de::DeserializeOwned;
use std::collections::{BTreeMap, HashMap};
use std::fs::File;
use std::path::Path;

/// An opened bundle.
pub struct Source {
    reader: BundleReader<FileSource>,
}

impl Source {
    /// Open `path` and check its listing.
    pub fn open(path: &Path) -> Result<Self, LayoutError> {
        let fail = |detail: String| LayoutError::bundle("input-not-found", detail);
        let file =
            File::open(path).map_err(|e| fail(format!("--bundle could not be opened: {e}")))?;
        let source =
            FileSource::new(file).map_err(|e| fail(format!("--bundle could not be read: {e}")))?;
        let reader = BundleReader::open(source, &Limits::defaults(Work::Verify)).map_err(|_| {
            LayoutError::bundle("bundle-invalid", "--bundle is not a design bundle")
        })?;
        Ok(Self { reader })
    }

    /// The manifest's bytes: they name every member's digest, so they identify
    /// the bundle's content.
    pub fn manifest_bytes(&self) -> Result<Vec<u8>, LayoutError> {
        self.required("bundle.json")
    }

    fn member(&self, path: &str) -> Result<Option<Vec<u8>>, LayoutError> {
        self.reader.member(path).transpose().map_err(|finding| {
            LayoutError::bundle("bundle-invalid", format!("{path} is invalid: {finding}"))
        })
    }

    fn required(&self, path: &str) -> Result<Vec<u8>, LayoutError> {
        self.member(path)?.ok_or_else(|| {
            LayoutError::bundle(
                "missing-member",
                format!("the bundle has no {path}; build it through the board stage"),
            )
        })
    }

    fn json<T: DeserializeOwned + Default>(&self, path: &str) -> Result<T, LayoutError> {
        match self.member(path)? {
            None => Ok(T::default()),
            Some(bytes) => serde_json::from_slice(&bytes).map_err(|e| {
                LayoutError::bundle("bundle-invalid", format!("{path} does not decode: {e}"))
            }),
        }
    }

    /// The `.kicad_pro` under `sources/`, when there is one that decodes.
    fn project(&self) -> Result<Project, LayoutError> {
        let manifest: serde_json::Value = self.json("bundle.json")?;
        let Some(file) = manifest["config"]["project_file"].as_str() else {
            return Ok(Project::default());
        };
        Ok(self
            .member(&format!("sources/{file}"))?
            .and_then(|bytes| serde_json::from_slice(&bytes).ok())
            .unwrap_or_default())
    }

    fn projections(&self) -> Result<Projections, LayoutError> {
        let metrics: RouteMetrics = self.json("projections/route-metrics.json")?;
        let stackup: Stackup = self.json("projections/stackup.json")?;
        Ok(Projections {
            index: self.json("projections/semantic-index.json")?,
            placements: self.json("projections/placements.json")?,
            metrics: metrics.nets,
            project: self.project()?,
            stackup_present: stackup.present,
        })
    }

    /// Load the board. The projections and the copper are read side by side.
    pub fn board(&self) -> Result<Board, LayoutError> {
        std::thread::scope(|scope| {
            let projections = scope.spawn(|| self.projections());
            let pack_bytes = self.required("materialization/board.kmpack")?;
            let pack = PackReader::open(&pack_bytes, PackLimits::default()).map_err(pack_error)?;
            let mut builder = Builder::new(pack.header());
            for lowered in decode(&pack, &builder)? {
                builder.add(lowered);
            }
            let projections = projections
                .join()
                .map_err(|_| LayoutError::bundle("bundle-invalid", "a projection is invalid"))??;
            builder.finish(projections)
        })
    }
}

fn pack_error(error: PackError) -> LayoutError {
    LayoutError::bundle("bundle-invalid", format!("board.kmpack: {error}"))
}

/// What the chunks a query reads hold, in pack order, decoded and lowered on
/// a few threads.
fn decode(pack: &PackReader<'_>, builder: &Builder<'_>) -> Result<Vec<Lowered>, LayoutError> {
    let chunks = &pack.header().chunks;
    let wanted: Vec<usize> = (0..chunks.len())
        .filter(|i| builder.wants(&chunks[*i].slice_key))
        .collect();
    let parts = parallel::map(&wanted, |chunk| {
        let operations = pack.chunk(*chunk)?;
        Ok(operations
            .iter()
            .filter_map(|o| builder.lower(o))
            .collect::<Vec<_>>())
    });
    let mut lowered = Vec::new();
    for part in parts {
        lowered.extend(part.map_err(pack_error)?);
    }
    Ok(lowered)
}

/// One operation in board millimetres.
enum Lowered {
    Piece(Piece),
    Barrel(Barrel),
    /// Board area.
    Added(Shape),
    /// A cutout of it.
    Cut(Shape),
}

struct Projections {
    index: SemanticIndex,
    placements: Placements,
    metrics: Vec<NetMetrics>,
    project: Project,
    stackup_present: bool,
}

struct Builder<'a> {
    header: &'a MaterializationDocumentA1,
    binding: Vec<Option<&'a BindingEntry>>,
    conductors: Vec<super::stack::Conductor>,
    slice_of: HashMap<&'a str, usize>,
    profile_slice: Option<&'a str>,
    nets: Vec<String>,
    net_of: HashMap<&'a str, usize>,
    comp_of: HashMap<&'a str, usize>,
    pieces: Vec<Piece>,
    barrels: Vec<Barrel>,
    added: Vec<Shape>,
    cut: Vec<Shape>,
}

impl<'a> Builder<'a> {
    fn new(header: &'a MaterializationDocumentA1) -> Self {
        let conductors = conductors(&header.stack);
        let slice_of = header
            .stack
            .slices
            .iter()
            .filter(|s| s.role == SliceRole::Conductor)
            .filter_map(|s| {
                conductors
                    .iter()
                    .position(|c| c.key == s.key)
                    .map(|i| (s.key.as_str(), i))
            })
            .collect();
        let profile_slice = header
            .stack
            .slices
            .iter()
            .filter(|s| s.role == SliceRole::Dielectric)
            .min_by_key(|s| s.order)
            .map(|s| s.key.as_str());
        let mut nets = vec![String::new()];
        let mut net_of = HashMap::new();
        for net in header.nets.iter().filter(|n| !n.key.is_empty()) {
            net_of.insert(net.key.as_str(), nets.len());
            nets.push(net.key.clone());
        }
        let comp_of = header
            .components
            .iter()
            .enumerate()
            .map(|(i, c)| (c.refdes.as_str(), i))
            .collect();
        let size = header
            .binding
            .iter()
            .map(|b| b.operation_index as usize + 1)
            .max()
            .unwrap_or(0);
        let mut binding = vec![None; size];
        for entry in &header.binding {
            binding[entry.operation_index as usize] = Some(entry);
        }
        Self {
            header,
            binding,
            conductors,
            slice_of,
            profile_slice,
            nets,
            net_of,
            comp_of,
            pieces: Vec::new(),
            barrels: Vec::new(),
            added: Vec::new(),
            cut: Vec::new(),
        }
    }

    /// Chunks of silkscreen, paste and mask slices hold nothing a query reads.
    fn wants(&self, slice_key: &str) -> bool {
        self.header
            .stack
            .slices
            .iter()
            .find(|s| s.key == slice_key)
            .is_none_or(|s| {
                !matches!(
                    s.role,
                    SliceRole::Silkscreen | SliceRole::Paste | SliceRole::SolderMask
                )
            })
    }

    fn bound(&self, op: u32) -> Option<&'a BindingEntry> {
        self.binding.get(op as usize).copied().flatten()
    }

    fn add(&mut self, lowered: Lowered) {
        match lowered {
            Lowered::Piece(piece) => self.pieces.push(piece),
            Lowered::Barrel(barrel) => self.barrels.push(barrel),
            Lowered::Added(shape) => self.added.push(shape),
            Lowered::Cut(shape) => self.cut.push(shape),
        }
    }

    /// `operation` in board millimetres, when a query reads it.
    fn lower(&self, operation: &MaterialOperation) -> Option<Lowered> {
        match operation {
            MaterialOperation::SurfaceOperation(surface) => self.surface(surface),
            MaterialOperation::HoleOperation(hole) => self.hole(hole),
        }
    }

    fn outline_part(&self, surface: &SurfaceOperation) -> Option<Lowered> {
        let is_profile = self
            .bound(surface.index)
            .is_some_and(|b| b.source_kind == BindingSourceKind::Profile);
        if !is_profile {
            return None;
        }
        let offset = surface.offset_nm.as_ref().map_or(0, |n| i64::from(n.0));
        let shape = lower(&surface.shape, &surface.affine, offset)?;
        Some(match surface.action {
            MaterialAction::Add => Lowered::Added(shape),
            MaterialAction::Subtract => Lowered::Cut(shape),
        })
    }

    fn surface(&self, surface: &SurfaceOperation) -> Option<Lowered> {
        if Some(surface.slice_key.as_str()) == self.profile_slice {
            return self.outline_part(surface);
        }
        let slice = *self.slice_of.get(surface.slice_key.as_str())?;
        if surface.material != SurfaceMaterial::Copper || surface.action != MaterialAction::Add {
            return None;
        }
        let offset = surface.offset_nm.as_ref().map_or(0, |n| i64::from(n.0));
        let shape = lower(&surface.shape, &surface.affine, offset)?;
        let bound = self.bound(surface.index);
        let kind = match bound.map(|b| &b.source_kind) {
            Some(BindingSourceKind::Track) => Kind::Track,
            Some(BindingSourceKind::TrackArc) => Kind::Arc,
            Some(BindingSourceKind::Pad) => Kind::Pad,
            Some(BindingSourceKind::Via) => Kind::Via,
            Some(BindingSourceKind::ZoneFill) => Kind::Zone,
            _ => Kind::Graphic,
        };
        let net = surface
            .net_key
            .as_deref()
            .or_else(|| bound.and_then(|b| b.net_key.as_deref()))
            .and_then(|k| self.net_of.get(k).copied())
            .unwrap_or(0);
        let bbox = shape.bbox();
        Some(Lowered::Piece(Piece {
            op: surface.index,
            slice,
            net,
            kind,
            comp: bound
                .and_then(|b| b.refdes.as_deref())
                .and_then(|r| self.comp_of.get(r).copied()),
            pad: bound.and_then(|b| b.pad_number.clone()),
            uid: bound.map(|b| b.source_uid.clone()).unwrap_or_default(),
            shape,
            bbox,
        }))
    }

    fn hole(&self, hole: &HoleOperation) -> Option<Lowered> {
        let start = *self.slice_of.get(hole.start_slice_key.as_str())?;
        let end = *self.slice_of.get(hole.end_slice_key.as_str())?;
        let drill = lower(&hole.shape, &hole.affine, 0)?;
        let bound = self.bound(hole.index);
        let net = hole
            .net_key
            .as_deref()
            .or_else(|| bound.and_then(|b| b.net_key.as_deref()))
            .and_then(|k| self.net_of.get(k).copied())
            .unwrap_or(0);
        let center = match &drill.core {
            Core::Point(p) => *p,
            _ => drill.bbox().center(),
        };
        Some(Lowered::Barrel(Barrel {
            op: hole.index,
            net,
            via: bound.is_some_and(|b| b.source_kind == BindingSourceKind::Via),
            uid: bound.map(|b| b.source_uid.clone()).unwrap_or_default(),
            comp: bound
                .and_then(|b| b.refdes.as_deref())
                .and_then(|r| self.comp_of.get(r).copied()),
            pad: bound.and_then(|b| b.pad_number.clone()),
            first: start.min(end),
            last: start.max(end),
            plated: hole.plating == HolePlating::Plated,
            center,
            drill,
        }))
    }

    fn components(&self, data: &Projections) -> Vec<Component> {
        let values: HashMap<&str, &IndexComponent> = data
            .index
            .components
            .iter()
            .map(|c| (c.reference.as_str(), c))
            .collect();
        let dnp: HashMap<&str, bool> = data
            .placements
            .footprints
            .iter()
            .map(|f| (f.reference.as_str(), f.dnp))
            .collect();
        self.header
            .components
            .iter()
            .map(|c| {
                let record = values.get(c.refdes.as_str());
                Component {
                    refdes: c.refdes.clone(),
                    value: record.map(|r| r.value.clone()).unwrap_or_default(),
                    footprint: c.footprint.clone(),
                    back: c.side == BoardSide::Back,
                    dnp: dnp.get(c.refdes.as_str()).copied().unwrap_or(false)
                        || record.is_some_and(|r| r.fields.get("DNP").is_some_and(|v| v == "Yes")),
                    position: Pt::new(
                        super::lower::mm(i64::from(c.affine.tx_nm.0)),
                        super::lower::mm(i64::from(c.affine.ty_nm.0)),
                    ),
                    pieces: Vec::new(),
                }
            })
            .collect()
    }

    /// The board's area: the profile's additions less its cutouts.
    fn outline(&self) -> MultiPolygon<f64> {
        let added = poly::union_shapes(&self.added);
        let cut = poly::union_shapes(&self.cut);
        poly::difference(&added, &cut)
    }

    fn grids(&self) -> Vec<Grid> {
        let mut extents = vec![Vec::new(); self.conductors.len()];
        for (position, piece) in self.pieces.iter().enumerate() {
            extents[piece.slice].push((position as u32, piece.bbox));
        }
        extents.into_iter().map(Grid::build).collect()
    }

    fn finish(self, data: Projections) -> Result<Board, LayoutError> {
        if self.conductors.is_empty() {
            return Err(LayoutError::bundle(
                "no-copper",
                "the materialization has no conductor slice",
            ));
        }
        let outline = self.outline();
        let mut outline_bbox = BBox::empty();
        for polygon in &outline.0 {
            outline_bbox.include_box(&poly::bounds(polygon));
        }
        if outline_bbox.is_empty() {
            for piece in &self.pieces {
                outline_bbox.include_box(&piece.bbox);
            }
        }
        let outline = if outline.0.is_empty() {
            MultiPolygon::new(vec![poly::rectangle(&outline_bbox)])
        } else {
            outline
        };
        let mut components = self.components(&data);
        let roles = net_roles(&data.index);
        let classes: BTreeMap<&str, &str> = self
            .header
            .nets
            .iter()
            .filter_map(|n| n.net_class.as_deref().map(|c| (n.key.as_str(), c)))
            .collect();
        let nets: Vec<Net> = self
            .nets
            .iter()
            .map(|name| Net {
                name: name.clone(),
                class: classes.get(name.as_str()).copied().unwrap_or("").to_owned(),
                role: roles.get(name).copied().unwrap_or(Role::Signal),
            })
            .collect();
        let mut net_pieces = vec![Vec::new(); nets.len()];
        for (position, piece) in self.pieces.iter().enumerate() {
            net_pieces[piece.net].push(position as u32);
            if let (Some(comp), Kind::Pad) = (piece.comp, piece.kind) {
                components[comp].pieces.push(position as u32);
            }
        }
        let grids = self.grids();
        Ok(Board {
            net_by_name: net_names(&nets),
            comp_by_ref: components
                .iter()
                .enumerate()
                .map(|(i, c)| (c.refdes.clone(), i))
                .collect(),
            pins: data
                .index
                .terminals
                .iter()
                .enumerate()
                .map(|(i, t)| ((t.reference.clone(), t.pin.clone()), i))
                .collect(),
            diff_pairs: self
                .header
                .diff_pairs
                .iter()
                .map(|p| {
                    (
                        p.base_name.clone(),
                        p.positive_net_key.clone(),
                        p.negative_net_key.clone(),
                    )
                })
                .collect(),
            conductors: self.conductors,
            nets,
            components,
            pieces: self.pieces,
            barrels: self.barrels,
            outline,
            outline_bbox,
            index: data.index,
            metrics: data.metrics,
            project: data.project,
            stackup_present: data.stackup_present,
            grids,
            net_pieces,
        })
    }
}

/// A region shape over plain points, for callers building test boards.
#[must_use]
pub fn rectangle_shape(extent: &BBox) -> Shape {
    region_shape(
        vec![vec![
            Pt::new(extent.min_x, extent.min_y),
            Pt::new(extent.max_x, extent.min_y),
            Pt::new(extent.max_x, extent.max_y),
            Pt::new(extent.min_x, extent.max_y),
        ]],
        0.0,
    )
}

/// Net indexes by name. KiCad writes a `/` inside a label as `{slash}` in a
/// net name but prints `/`; the printed form finds the net too, unless another
/// net is really called that.
fn net_names(nets: &[Net]) -> HashMap<String, usize> {
    let numbered = || nets.iter().enumerate();
    let printed = numbered()
        .filter(|(_, net)| net.name.contains("{slash}"))
        .map(|(i, net)| (net.name.replace("{slash}", "/"), i));
    printed
        .chain(numbered().map(|(i, net)| (net.name.clone(), i)))
        .collect()
}
