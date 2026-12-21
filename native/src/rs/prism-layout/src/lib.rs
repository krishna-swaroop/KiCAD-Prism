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

/// A finished answer.
#[derive(Clone, Debug, PartialEq)]
pub struct Answer {
    pub document: Value,
    /// The picture of a `render-copper` asked for as a PNG; its document then
    /// has no `svg`.
    pub png: Option<Vec<u8>>,
}

/// Where finished answers are kept.
#[derive(Clone, Copy, Debug)]
pub struct Cache<'a> {
    pub dir: &'a Path,
    /// What names the build of this program: another build may answer
    /// differently, so it never reads this one's answers.
    pub build: &'a [u8],
}

fn compute(
    board: &Board,
    command: Command,
    request: &Value,
    png: bool,
) -> Result<Answer, LayoutError> {
    if png && command == Command::RenderCopper && request.is_object() {
        let (document, png) = render::run_png(board, request)?;
        return Ok(Answer {
            document,
            png: Some(png),
        });
    }
    Ok(Answer {
        document: answer(board, command, request)?,
        png: None,
    })
}

/// Answer `request` on the bundle at `path`, through `cache` when there is
/// one. `png` asks `render-copper` for a PNG instead of its SVG.
pub fn answer_bundle(
    path: &Path,
    command: Command,
    request: &Value,
    png: bool,
    cache: Option<Cache<'_>>,
) -> Result<Answer, LayoutError> {
    let source = Source::open(path)?;
    let Some(cache) = cache else {
        return compute(&source.board()?, command, request, png);
    };
    let entry = cache::Entry::new(cache, &source.manifest_bytes()?, command, request, png);
    if let Some(known) = entry.read() {
        return Ok(known);
    }
    let result = compute(&source.board()?, command, request, png)?;
    entry.write(&result);
    Ok(result)
}
