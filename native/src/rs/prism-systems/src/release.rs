//! What a release of a system freezes, and what stops one (PHASE1-DESIGN §8, P1-07).
//!
//! A release stores the system's view, so a nesting system reads the frozen
//! exports, and the systems it contains at any depth, so a cycle is refused by
//! looking up one list. A release needs a ready view with no open errors and no
//! package that contains the system itself.
//!
//! Since P3-02b a release also freezes its **scene** (D53): every occurrence's pose
//! in the system's root body frame with the source it pins, so a package places as
//! one rigid body and a scene reader can flatten nested packages release by release.
//! Each export's connector carries `bodyDatum`, its frame in that same root body
//! frame (see [`crate::out::Exported`]).

use crate::document::{Document, Kind, Source};
use crate::out::{PoseOut, View};
use crate::sources::{Interfaces, ModelBox, Sources};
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
    /// The frozen scene (P3-02b); None when the system has no occurrences.
    pub scene: Option<Scene>,
    /// Empty when the release can be made.
    pub blockers: Vec<Blocker>,
}

/// A release's frozen scene: each occurrence's pose in the root body frame (D53).
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Scene {
    /// The root occurrence: its body frame is the package's body frame.
    pub root: String,
    /// Every occurrence, in document order.
    pub occurrences: Vec<SceneOccurrence>,
    /// Each placed body's box in the root body frame, mm: a package's bodies for suggested
    /// routes and collisions (R3, R5); empty when nothing placed has a body.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub body_boxes_mm: Vec<ModelBox>,
}

/// One occurrence of a frozen scene. A package's `source` names the release whose own
/// scene goes inside it, so a reader flattens nesting one release at a time:
/// `pose(inner in outer root) = pose(package) ∘ pose(inner in the package's root)`.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SceneOccurrence {
    pub occ: String,
    pub kind: &'static str,
    /// The pinned source, without `follow`: a board's `projectId` and `commit`, a device's
    /// `componentId` and `revisionId`, a package's `systemId` and `release`.
    pub source: Source,
    /// `root`, `mate`, `free` or `unplaced`, as the view placed it.
    pub placed_by: &'static str,
    pub pose: PoseOut,
}

/// The scene `view` places for `document`; `interfaces` give the bodies its box goes round.
pub fn scene(document: &Document, view: &View, interfaces: &Interfaces) -> Option<Scene> {
    let placement = view.placement.as_ref()?;
    let occurrences = placement
        .occurrences
        .iter()
        .filter_map(|p| {
            let occ = document.occurrence(&p.occ)?;
            Some(SceneOccurrence {
                occ: p.occ.clone(),
                kind: occ.kind.as_str(),
                source: Source {
                    follow: None,
                    ..occ.source.clone()
                },
                placed_by: p.source,
                pose: p.pose.clone(),
            })
        })
        .collect();
    Some(Scene {
        root: placement.root.clone(),
        occurrences,
        body_boxes_mm: crate::derive::placed_boxes(placement, interfaces)
            .into_iter()
            .map(|(min_mm, max_mm)| ModelBox { min_mm, max_mm })
            .collect(),
    })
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
        scene: scene(
            document,
            &view,
            &crate::sources::interfaces(document, sources),
        ),
        view,
        contains,
        blockers,
    }
}
