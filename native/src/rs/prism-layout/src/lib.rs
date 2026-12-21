//! Layout review over a `.prism` design bundle: the queries an agent needs to
//! judge a PCB with numbers, and a renderer of just its copper.
//!
//! Everything comes from the bundle: copper from
//! `materialization/board.kmpack`, names, pin types and values from the
//! semantic index, and delay profiles from the bundle's `.kicad_pro`. No
//! KiCad file is parsed here.

#![forbid(unsafe_code)]

pub mod board;
pub mod cache;
pub mod error;
pub mod geom;
mod parallel;
pub mod query;
pub mod render;

pub use error::{ErrorKind, LayoutError};

use board::Board;
use board::load::Source;
use serde_json::Value;
use std::path::Path;

/// A query of this crate.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Command {
    Digest,
    Geometry,
    RouteTopology,
    ReferencePlane,
    PlaneVoids,
    RenderCopper,
}

impl Command {
    pub const ALL: [Self; 6] = [
        Self::Digest,
        Self::Geometry,
        Self::RouteTopology,
        Self::ReferencePlane,
        Self::PlaneVoids,
        Self::RenderCopper,
    ];

    /// The command word.
    #[must_use]
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Digest => "digest",
            Self::Geometry => "geometry",
            Self::RouteTopology => "route-topology",
            Self::ReferencePlane => "reference-plane",
            Self::PlaneVoids => "plane-voids",
            Self::RenderCopper => "render-copper",
        }
    }

    /// The command called `word`.
    #[must_use]
    pub fn from_word(word: &str) -> Option<Self> {
        Self::ALL.into_iter().find(|c| c.as_str() == word)
    }
}

/// Answer `request` on a loaded board.
pub fn answer(board: &Board, command: Command, request: &Value) -> Result<Value, LayoutError> {
    if !request.is_object() {
        return Err(LayoutError::request(
            "invalid-request",
            "the request is not a JSON object",
        ));
    }
    match command {
        Command::Digest => query::digest::run(board, request),
        Command::Geometry => query::spatial::run(board, request),
        Command::RouteTopology => query::route::run(board, request),
        Command::ReferencePlane => query::plane::run(board, request),
        Command::PlaneVoids => query::voids::run(board, request),
        Command::RenderCopper => render::run(board, request),
    }
}

/// Answer `request` on the bundle at `path`, through the result cache in
/// `cache_dir` when there is one.
pub fn answer_bundle(
    path: &Path,
    command: Command,
    request: &Value,
    cache_dir: Option<&Path>,
) -> Result<Value, LayoutError> {
    let source = Source::open(path)?;
    let Some(dir) = cache_dir else {
        return answer(&source.board()?, command, request);
    };
    let entry = cache::Entry::new(dir, &source.manifest_bytes()?, command, request);
    if let Some(known) = entry.read() {
        return Ok(known);
    }
    let result = answer(&source.board()?, command, request)?;
    entry.write(&result);
    Ok(result)
}
