//! System Builder's engine.
//!
//! Pure functions over JSON-shaped inputs: the system document's ops
//! ([`ops::apply`]), each occurrence's interface from the sources the caller read
//! ([`sources`]), the derived view ([`derive::derive`]), narrowing and comparing
//! views ([`view`]), change review ([`changes`]), revisions ([`revision`]) and
//! following a net from board to board ([`trace`]). The
//! backend reads boards, the catalog and revisions and calls this engine through
//! `prism-kicad system`; nothing here does I/O.

pub mod assembly;
pub mod board;
pub mod cad;
mod cad_shape;
pub mod changes;
pub mod connector;
pub mod derive;
pub mod document;
pub mod harness;
pub mod names;
pub mod ops;
pub mod out;
pub mod patch;
pub mod pose;
pub mod request;
pub mod revision;
pub mod sources;
pub mod step;
pub mod tall;
pub mod text;
pub mod trace;
pub mod view;

use document::Document;
use out::View;
use sources::Sources;

/// The view of `document` with its change candidates.
pub fn view(document: &Document, sources: &Sources) -> View {
    let interfaces = sources::interfaces(document, sources);
    let candidates = sources::candidates(document, sources);
    derive::derive(document, &interfaces, sources, &candidates)
}
