//! System Builder's engine (PHASE1-DESIGN D21, amended 2026-12-03).
//!
//! Pure functions over JSON-shaped inputs: the system document's ops
//! ([`ops::apply`]), each occurrence's interface from the sources the caller read
//! ([`sources`]), the derived view ([`derive::derive`]), narrowing and comparing
//! views and tracing a pin ([`view`]), change review ([`changes`]) and releases ([`release`]). The
//! backend reads boards, the catalog and releases and calls this engine through
//! `prism-kicad system`; nothing here does I/O.

pub mod board;
pub mod changes;
pub mod connector;
pub mod derive;
pub mod document;
pub mod harness;
pub mod ops;
pub mod out;
pub mod pose;
pub mod release;
pub mod request;
pub mod sources;
pub mod text;
pub mod trace;
pub mod view;
pub mod wire_spec;

use document::Document;
use out::View;
use sources::Sources;

/// The view of `document` with its change candidates.
pub fn view(document: &Document, sources: &Sources) -> View {
    let interfaces = sources::interfaces(document, sources);
    let candidates = sources::candidates(document, sources);
    derive::derive(document, &interfaces, &sources.catalog, &candidates)
}
