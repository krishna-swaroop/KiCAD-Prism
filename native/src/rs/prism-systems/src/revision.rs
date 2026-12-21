//! What a revision of a system freezes, and what stops one.
//!
//! A revision stores the system's view, so a nesting system reads the frozen
//! exports, and the systems it contains at any depth, so a cycle is refused by
//! looking up one list. A revision needs a ready view with no open errors and no
//! package that contains the system itself.

use crate::document::{Document, Kind};
use crate::out::View;
use crate::sources::Sources;
use serde::Serialize;
use std::collections::BTreeSet;

/// Why a revision cannot be made.
#[derive(Clone, Debug, Serialize, PartialEq, Eq)]
pub struct Blocker {
    /// `pending`, `errors` or `cycle`.
    pub reason: &'static str,
    pub detail: String,
}

/// The revision a system would make now.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Revision {
    pub view: View,
    /// Every system its packages contain, at any depth, sorted.
    pub contains: Vec<String>,
    /// Empty when the revision can be made.
    pub blockers: Vec<Blocker>,
}

/// The systems `document`'s packages are and contain, from the revisions they pin.
pub fn contains(document: &Document, sources: &Sources) -> Vec<String> {
    let mut found = BTreeSet::new();
    for occ in document
        .occurrences
        .iter()
        .filter(|o| o.kind == Kind::Package)
    {
        let (Some(system), Some(number)) = (&occ.source.system_id, occ.source.revision) else {
            continue;
        };
        found.insert(system.clone());
        if let Some(revision) = sources.revisions.get(&format!("{system}@{number}")) {
            found.extend(revision.contains.iter().cloned());
        }
    }
    found.into_iter().collect()
}

/// Revision `document`, the document of system `system`.
pub fn revision(document: &Document, sources: &Sources, system: &str) -> Revision {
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
    Revision {
        view,
        contains,
        blockers,
    }
}
