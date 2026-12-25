//! Rust port of Design Comparison's server-side review queue
//! (`review_evidence.py`, `review_groups.py`, and `with_references()`).
//!
//! Produces exact JSON parity with `fixtures/review-groups/expected.json`
//! for both `"sch"` and `"pcb"` domains, plus the precomputed review sidecar
//! document (`prism.design_compare_review_v1`) written by `prism-kicad compare --review-out`.

mod deltas;
mod facts;
mod grouping;
mod noise;
mod queue;
mod text;

#[cfg(test)]
mod tests;

use grouping::{GroupingContext, group_changes};
use noise::{prepare_changes_for_review, semantic_net_renames};
use queue::{group_summary, queue_section, review_impact_for_group};
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use std::collections::{HashMap, HashSet};
use text::{natural_sort_key, non_empty_str, text as value_text};

/// Schema identifier for the precomputed review sidecar document.
pub const REVIEW_SIDECAR_SCHEMA: &str = "prism.design_compare_review_v1";

/// Version of the grouping algorithm. A sidecar freezes the grouping at
/// compare time, so every change to the grouping result must bump this here,
/// in `REVIEW_GROUPS_VERSION` of `backend/app/services/design_query/review_groups.py`
/// and in `fixtures/review-groups/groups-version.txt`. The backend serves a
/// precomputed sidecar only when its recorded version equals its own.
pub const REVIEW_GROUPS_VERSION: u32 = 2;

/// Review domain (`"sch"` or `"pcb"`).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Domain {
    /// Schematic review queue.
    Sch,
    /// PCB review queue.
    Pcb,
}

impl Domain {
    const fn tab_key(self) -> &'static str {
        match self {
            Self::Sch => "schematic",
            Self::Pcb => "pcb",
        }
    }
}

/// One review queue row without attached `references` (exact fixture shape).
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct ReviewGroup {
    /// Stable group identifier.
    pub id: String,
    /// Merged change kind (`added`, `removed`, `changed`).
    pub kind: String,
    /// Human-readable group title.
    pub title: String,
    /// One-line summary.
    pub summary: String,
    /// Discipline impact label.
    pub impact: String,
    /// Queue section (`components`, `nets`, `rules`, `layout`).
    pub section: String,
    /// Sorted list of contributing change IDs.
    #[serde(rename = "changeIds")]
    pub change_ids: Vec<String>,
}

/// One review queue row including naturally sorted `references` (API/sidecar shape).
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct ReviewGroupWithRefs {
    /// Stable group identifier.
    pub id: String,
    /// Merged change kind (`added`, `removed`, `changed`).
    pub kind: String,
    /// Human-readable group title.
    pub title: String,
    /// One-line summary.
    pub summary: String,
    /// Discipline impact label.
    pub impact: String,
    /// Queue section (`components`, `nets`, `rules`, `layout`).
    pub section: String,
    /// Sorted list of contributing change IDs.
    #[serde(rename = "changeIds")]
    pub change_ids: Vec<String>,
    /// Naturally sorted component designators referenced by the group's changes.
    pub references: Vec<String>,
}

/// Precomputed review sidecar document written by `prism-kicad compare --review-out`.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct ReviewSidecarDocument {
    /// Schema identifier (`prism.design_compare_review_v1`).
    pub schema: String,
    /// Grouping algorithm version the sidecar was computed with.
    #[serde(rename = "groupsVersion")]
    pub groups_version: u32,
    /// Precomputed schematic review groups (with `references`).
    pub sch: Vec<ReviewGroupWithRefs>,
    /// Precomputed PCB review groups (with `references`).
    pub pcb: Vec<ReviewGroupWithRefs>,
}

fn extract_changes<'a>(result: &'a Value, tab: &str) -> Vec<&'a Map<String, Value>> {
    result
        .get(tab)
        .and_then(Value::as_object)
        .and_then(|section| section.get("changes"))
        .and_then(Value::as_array)
        .map(|items| items.iter().filter_map(Value::as_object).collect())
        .unwrap_or_default()
}

fn compute_domain_groups(
    schematic_changes: &[&Map<String, Value>],
    pcb_changes: &[&Map<String, Value>],
    bom: Option<&Value>,
    domain: Domain,
) -> Vec<ReviewGroup> {
    let prepared = match domain {
        Domain::Sch => prepare_changes_for_review(schematic_changes, &HashSet::new()),
        Domain::Pcb => {
            let renames = semantic_net_renames(schematic_changes);
            prepare_changes_for_review(pcb_changes, &renames)
        }
    };
    let ctx = GroupingContext::new(&prepared, bom);
    let groups = group_changes(prepared, &ctx);
    groups
        .into_iter()
        .map(|group| {
            let summary = group_summary(&group);
            let impact = review_impact_for_group(&group).to_owned();
            let section = queue_section(&group).to_owned();
            let mut change_ids: Vec<String> = group
                .changes
                .iter()
                .map(|change| value_text(change.get("id")))
                .collect();
            change_ids.sort();
            ReviewGroup {
                id: group.id,
                kind: group.kind,
                title: group.label,
                summary,
                impact,
                section,
                change_ids,
            }
        })
        .collect()
}

/// Compute the review queue for one domain of a `DesignCompareResultA1` document.
#[must_use]
pub fn review_groups(result: &Value, domain: Domain) -> Vec<ReviewGroup> {
    let schematic_changes = extract_changes(result, "schematic");
    let pcb_changes = match domain {
        Domain::Sch => Vec::new(),
        Domain::Pcb => extract_changes(result, "pcb"),
    };
    compute_domain_groups(&schematic_changes, &pcb_changes, result.get("bom"), domain)
}

/// Attach naturally sorted `references` to each review group, matching
/// `with_references()` in `backend/app/api/design_compare_review.py`.
#[must_use]
pub fn with_references(
    groups: Vec<ReviewGroup>,
    result: &Value,
    domain: Domain,
) -> Vec<ReviewGroupWithRefs> {
    let changes = extract_changes(result, domain.tab_key());
    attach_references(groups, &changes)
}

fn attach_references(
    groups: Vec<ReviewGroup>,
    changes: &[&Map<String, Value>],
) -> Vec<ReviewGroupWithRefs> {
    let mut reference_of: HashMap<String, &str> = HashMap::with_capacity(changes.len());
    for map in changes {
        if let Some(reference) = non_empty_str(map.get("reference")) {
            reference_of.insert(value_text(map.get("id")), reference);
        }
    }
    groups
        .into_iter()
        .map(|group| {
            let mut refs: HashSet<&str> = HashSet::new();
            for change_id in &group.change_ids {
                if let Some(&reference) = reference_of.get(change_id.as_str()) {
                    refs.insert(reference);
                }
            }
            let mut sorted_refs: Vec<String> = refs.into_iter().map(str::to_owned).collect();
            sorted_refs.sort_by_cached_key(|reference| natural_sort_key(reference));
            ReviewGroupWithRefs {
                id: group.id,
                kind: group.kind,
                title: group.title,
                summary: group.summary,
                impact: group.impact,
                section: group.section,
                change_ids: group.change_ids,
                references: sorted_refs,
            }
        })
        .collect()
}

/// Compute both `"sch"` and `"pcb"` review queues (including `references`)
/// for a `DesignCompareResultA1` JSON document.
#[must_use]
pub fn build_review_document(result: &Value) -> ReviewSidecarDocument {
    let schematic_changes = extract_changes(result, "schematic");
    let pcb_changes = extract_changes(result, "pcb");
    let bom = result.get("bom");
    let sch_raw = compute_domain_groups(&schematic_changes, &pcb_changes, bom, Domain::Sch);
    let pcb_raw = compute_domain_groups(&schematic_changes, &pcb_changes, bom, Domain::Pcb);
    ReviewSidecarDocument {
        schema: REVIEW_SIDECAR_SCHEMA.to_owned(),
        groups_version: REVIEW_GROUPS_VERSION,
        sch: attach_references(sch_raw, &schematic_changes),
        pcb: attach_references(pcb_raw, &pcb_changes),
    }
}
