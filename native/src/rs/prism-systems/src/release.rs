//! What a release of a system freezes, and what stops one (PHASE1-DESIGN §8, P1-07).
//!
//! A release stores the system's view, so a nesting system reads the frozen
//! exports, and the systems it contains at any depth, so a cycle is refused by
//! looking up one list. A release needs a ready view with no open errors and no
//! package that contains the system itself.

use crate::document::{Document, Kind};
use crate::out::View;
use crate::sources::Sources;
use serde::Serialize;
use std::collections::BTreeSet;

/// Why a release cannot be made.
#[derive(Clone, Debug, Serialize, PartialEq, Eq)]
pub struct Blocker {
    /// `pending`, `errors` or `cycle`.
    pub reason: &'static str,
    pub detail: String,
}

/// The release a system would make now.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Release {
    pub view: View,
    /// Every system its packages contain, at any depth, sorted.
    pub contains: Vec<String>,
    /// Empty when the release can be made.
    pub blockers: Vec<Blocker>,
}

/// The systems `document`'s packages are and contain, from the releases they pin.
pub fn contains(document: &Document, sources: &Sources) -> Vec<String> {
    let mut found = BTreeSet::new();
    for occ in document
        .occurrences
        .iter()
        .filter(|o| o.kind == Kind::Package)
    {
        let (Some(system), Some(number)) = (&occ.source.system_id, occ.source.release) else {
            continue;
        };
        found.insert(system.clone());
        if let Some(release) = sources.releases.get(&format!("{system}@{number}")) {
            found.extend(release.contains.iter().cloned());
        }
    }
    found.into_iter().collect()
}

/// Release `document`, the document of system `system`.
pub fn release(document: &Document, sources: &Sources, system: &str) -> Release {
    let view = crate::view(document, sources);
    let contains = contains(document, sources);
    let mut blockers = Vec::new();
    if view.status != "ready" {
        blockers.push(Blocker {
            reason: "pending",
            detail: "a source is still being prepared".to_owned(),
        });
    }
    if view.counts.error > 0 {
        let n = view.counts.error;
        blockers.push(Blocker {
            reason: "errors",
            detail: format!("{n} unaccepted error{}", if n == 1 { "" } else { "s" }),
        });
    }
    if contains.iter().any(|s| s == system) {
        blockers.push(Blocker {
            reason: "cycle",
            detail: "a package contains this system".to_owned(),
        });
    }
    Release {
        view,
        contains,
        blockers,
    }
}
