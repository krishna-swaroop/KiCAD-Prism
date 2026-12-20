//! Queue metadata (impact, summary, section) ported from `review_groups.py`
//! (`comparison-review-queue.ts`).

use super::facts::{
    details_map, fields_map, has_reason, is_pcb_component_child, is_pcb_copper, is_rule_kind,
    kind_noun, meaningful_field_entries, object_kind, page_for, reasons_iter, side_map,
};
use super::grouping::InternalGroup;
use super::text::{compact_value, non_empty_str, text};
use serde_json::{Map, Value};
use std::borrow::Cow;
use std::collections::HashSet;

const FABRICATION_LAYERS: &[&str] = &[
    ".cu",
    ".mask",
    ".paste",
    ".silks",
    ".fab",
    ".crtyd",
    "edge.cuts",
];

const ASSEMBLY_FIELD_NAMES: &[&str] = &[
    "value",
    "footprint",
    "description",
    "datasheet",
    "part number",
    "manufacturer",
    "dnp",
    "in bom",
    "exclude from bom",
    "substitution",
    "board only",
    "position file",
];

fn is_spatial_reason(reason: &str) -> bool {
    matches!(
        reason,
        "moved" | "rotated" | "mirrored" | "layer-changed" | "lib-changed"
    )
}

fn change_has_layer_match(change: &Map<String, Value>, pred: impl Fn(&str) -> bool) -> bool {
    for side in ["base", "head"] {
        if let Some(side_obj) = side_map(change, side) {
            if let Some(list) = side_obj.get("layers").and_then(Value::as_array)
                && list.iter().filter_map(Value::as_str).any(&pred)
            {
                return true;
            }
            if let Some(layer) = non_empty_str(side_obj.get("layer"))
                && pred(layer)
            {
                return true;
            }
        }
    }
    false
}

fn has_fabrication_layer(change: &Map<String, Value>) -> bool {
    change_has_layer_match(change, |layer| {
        let lower = layer.to_lowercase();
        FABRICATION_LAYERS
            .iter()
            .any(|suffix| lower.contains(suffix))
    })
}

fn has_assembly_evidence(change: &Map<String, Value>) -> bool {
    if has_reason(change, "dnp-changed") {
        return true;
    }
    fields_map(change).is_some_and(|fields| {
        fields.keys().any(|field| {
            let lower = field.trim().to_lowercase();
            ASSEMBLY_FIELD_NAMES.iter().any(|name| lower.contains(name))
        })
    })
}

fn is_mechanical(group: &InternalGroup<'_>) -> bool {
    if group.label == "Board outline" {
        return true;
    }
    if group.changes.iter().any(|change| {
        change_has_layer_match(change, |layer| {
            let lower = layer.to_lowercase();
            lower.contains("edge.cuts") || lower.contains("margin")
        })
    }) {
        return true;
    }
    group.changes.iter().any(|change| {
        fields_map(change).is_some_and(|fields| {
            fields.keys().any(|field| {
                let lower = field.to_lowercase();
                lower.contains("keepout")
                    || lower.contains("courtyard")
                    || lower.contains("mounting hole")
                    || lower.contains("board outline")
            })
        })
    })
}

fn pcb_impact(
    group: &InternalGroup<'_>,
    pcb_changes: &[&Map<String, Value>],
    kinds: &HashSet<String>,
    reasons: &HashSet<&str>,
) -> &'static str {
    let net_assignment_only = !reasons.is_empty()
        && reasons
            .iter()
            .all(|r| matches!(*r, "net-changed" | "renamed" | "properties-changed"))
        && group.changes.iter().all(|change| {
            fields_map(change).is_some_and(|fields| {
                !fields.is_empty() && fields.keys().all(|k| k.trim().to_lowercase() == "net")
            })
        });
    if net_assignment_only
        || (group.category == "nets" && !reasons.iter().any(|r| is_spatial_reason(r)))
    {
        return "electrical";
    }
    if kinds
        .iter()
        .any(|k| is_pcb_copper(k) || is_pcb_component_child(k) || k == "footprint")
        || pcb_changes.iter().any(|c| has_fabrication_layer(c))
        || reasons.iter().any(|r| is_spatial_reason(r))
    {
        return "fabrication";
    }
    if pcb_changes.iter().any(|c| has_assembly_evidence(c)) || group.category == "components" {
        return "assembly";
    }
    "fabrication"
}

/// Which discipline owns the proof behind one review row (`review_impact_for_group`).
pub(crate) fn review_impact_for_group(group: &InternalGroup<'_>) -> &'static str {
    if group.classification == "secondary" {
        return "documentation";
    }
    let kinds: HashSet<String> = group
        .changes
        .iter()
        .map(|c| object_kind(c).into_owned())
        .collect();
    if group.category == "rules" || kinds.iter().any(|k| is_rule_kind(k)) {
        return "constraints";
    }
    let reasons: HashSet<&str> = group.changes.iter().flat_map(|c| reasons_iter(c)).collect();
    if is_mechanical(group) {
        return "mechanical";
    }
    let pcb_changes: Vec<&Map<String, Value>> = group
        .changes
        .iter()
        .map(Cow::as_ref)
        .filter(|c| c.get("domain").and_then(Value::as_str) == Some("pcb"))
        .collect();
    if !pcb_changes.is_empty() {
        return pcb_impact(group, &pcb_changes, &kinds, &reasons);
    }
    if matches!(group.category.as_str(), "nets" | "sheets") {
        return "electrical";
    }
    if group.changes.iter().any(|c| has_assembly_evidence(c)) {
        return "assembly";
    }
    if matches!(group.category.as_str(), "components" | "symbols") {
        return "electrical";
    }
    "documentation"
}

fn status_summary(changes: &[Cow<'_, Map<String, Value>>]) -> String {
    let mut added = 0usize;
    let mut removed = 0usize;
    let mut changed = 0usize;
    for change in changes {
        match change.get("kind").and_then(Value::as_str) {
            Some("added") => added += 1,
            Some("removed") => removed += 1,
            Some("changed") => changed += 1,
            _ => {}
        }
    }
    let mut parts = Vec::new();
    if added > 0 {
        parts.push(format!("{added} added"));
    }
    if removed > 0 {
        parts.push(format!("{removed} removed"));
    }
    if changed > 0 {
        parts.push(format!("{changed} modified"));
    }
    parts.join(" · ")
}

fn kind_summary(changes: &[Cow<'_, Map<String, Value>>]) -> String {
    // Preserve first-seen insertion order to match Python dict + stable sort.
    let mut counts: Vec<(String, usize)> = Vec::new();
    for change in changes {
        let kind = object_kind(change);
        if let Some((_, count)) = counts.iter_mut().find(|(k, _)| k.as_str() == kind.as_ref()) {
            *count += 1;
        } else {
            counts.push((kind.into_owned(), 1));
        }
    }
    counts.sort_by_key(|a| std::cmp::Reverse(a.1));
    counts
        .into_iter()
        .take(3)
        .map(|(kind, count)| format!("{count} {}", kind_noun(&kind, count)))
        .collect::<Vec<_>>()
        .join(" · ")
}

fn unique_document_paths(group: &InternalGroup<'_>) -> usize {
    let mut paths: HashSet<String> = HashSet::new();
    for change in &group.changes {
        if let Some(p) = non_empty_str(change.get("page")) {
            paths.insert(p.to_owned());
        }
        for side in ["base", "head"] {
            if let Some(p) =
                non_empty_str(side_map(change, side).and_then(|s| s.get("documentPath")))
            {
                paths.insert(p.to_owned());
            }
        }
        if let Some(targets) = details_map(change)
            .and_then(|d| d.get("targets"))
            .and_then(Value::as_array)
        {
            for target in targets {
                if let Some(p) =
                    non_empty_str(target.as_object().and_then(|t| t.get("documentPath")))
                {
                    paths.insert(p.to_owned());
                }
            }
        }
    }
    paths.len()
}

fn summary_rank(change: &Map<String, Value>) -> u8 {
    let kind = object_kind(change);
    if matches!(kind.as_ref(), "symbol" | "footprint") {
        0
    } else if kind == "pad" {
        1
    } else if is_pcb_component_child(&kind) {
        2
    } else {
        1
    }
}

fn change_detail_summary(group: &InternalGroup<'_>, change: &Map<String, Value>) -> Option<String> {
    let details = details_map(change);
    if has_reason(change, "connectivity-changed")
        && let Some(conn) = details
            .and_then(|d| d.get("connectivity"))
            .and_then(Value::as_object)
            .filter(|m| !m.is_empty())
    {
        let mut terminals = Vec::new();
        if let Some(added) = conn.get("addedTerminals").and_then(Value::as_array) {
            for item in added {
                terminals.push(format!("+{}", text(Some(item))));
            }
        }
        if let Some(removed) = conn.get("removedTerminals").and_then(Value::as_array) {
            for item in removed {
                terminals.push(format!("−{}", text(Some(item))));
            }
        }
        return Some(if terminals.is_empty() {
            "Connectivity changed".to_owned()
        } else {
            terminals.join(", ")
        });
    }
    if has_reason(change, "instance-replaced") {
        return Some("Instance replaced (same RefDes)".to_owned());
    }
    if has_reason(change, "instance-count-changed")
        && let Some(delta) = details
            .and_then(|d| d.get("instanceCount"))
            .and_then(Value::as_object)
            .filter(|m| !m.is_empty())
    {
        return Some(format!(
            "Instances {} → {}",
            text(delta.get("old")),
            text(delta.get("new"))
        ));
    }
    if has_reason(change, "label-count-changed")
        && let Some(delta) = details
            .and_then(|d| d.get("labelInstances"))
            .and_then(Value::as_object)
            .filter(|m| !m.is_empty())
    {
        return Some(format!(
            "Labels {} → {}",
            text(delta.get("old")),
            text(delta.get("new"))
        ));
    }
    if has_reason(change, "sheet-changed")
        && let Some(delta) = details
            .and_then(|d| d.get("sheetChange"))
            .and_then(Value::as_object)
            .filter(|m| !m.is_empty())
    {
        let old_sheet = delta
            .get("old")
            .filter(|v| !v.is_null())
            .map_or_else(|| "—".to_owned(), |v| text(Some(v)));
        let new_sheet = delta
            .get("new")
            .filter(|v| !v.is_null())
            .map_or_else(|| "—".to_owned(), |v| text(Some(v)));
        return Some(format!("Sheet {old_sheet} → {new_sheet}"));
    }
    let obj_kind = object_kind(change);
    let fields: Vec<String> = meaningful_field_entries(change)
        .into_iter()
        .filter(|(name, _)| {
            !(group.category == "components"
                && is_pcb_component_child(&obj_kind)
                && matches!(
                    name.to_lowercase().as_str(),
                    "reference" | "layer" | "stroke"
                ))
        })
        .take(2)
        .map(|(name, sides)| {
            format!(
                "{name}: {} → {}",
                compact_value(&sides.old),
                compact_value(&sides.new)
            )
        })
        .collect();
    if !fields.is_empty() {
        return Some(fields.join(" · "));
    }
    None
}

/// One-line reviewer summary matching `group_summary` in `review_groups.py`.
pub(crate) fn group_summary(group: &InternalGroup<'_>) -> String {
    let changes = &group.changes;
    let page_count = unique_document_paths(group);
    let has_added = changes
        .iter()
        .any(|c| c.get("kind").and_then(Value::as_str) == Some("added"));
    let has_removed = changes
        .iter()
        .any(|c| c.get("kind").and_then(Value::as_str) == Some("removed"));
    let references: HashSet<&str> = changes
        .iter()
        .filter_map(|c| non_empty_str(c.get("reference")))
        .collect();
    if has_added && has_removed && references.len() == 1 && page_count > 1 {
        let old_page = changes
            .iter()
            .find(|c| c.get("kind").and_then(Value::as_str) == Some("removed"))
            .map(|c| page_for(c))
            .unwrap_or_default();
        let new_page = changes
            .iter()
            .find(|c| c.get("kind").and_then(Value::as_str) == Some("added"))
            .map(|c| page_for(c))
            .unwrap_or_default();
        return format!("Moved: {old_page} → {new_page}");
    }
    if let Some(derived) = changes
        .first()
        .and_then(|c| c.get("derivedFrom"))
        .and_then(Value::as_object)
        && derived.get("kind").and_then(Value::as_str) == Some("net-rename")
    {
        let objects = changes.len();
        let suffix = if objects == 1 { "" } else { "s" };
        return format!(
            "Renamed from {} · {objects} board object{suffix} follow the schematic",
            text(derived.get("old"))
        );
    }
    if group.label == "Layout-only changes" {
        return kind_summary(changes);
    }
    if group.category == "rules" && changes.len() > 1 {
        return status_summary(changes);
    }

    let mut ranked: Vec<&Map<String, Value>> = changes.iter().map(Cow::as_ref).collect();
    ranked.sort_by_key(|c| summary_rank(c));
    for change in ranked {
        if let Some(summary) = change_detail_summary(group, change) {
            return summary;
        }
    }

    if changes.len() > 1 {
        let statuses = status_summary(changes);
        let kinds: HashSet<String> = changes
            .iter()
            .map(|c| object_kind(c).into_owned())
            .collect();
        return if kinds.len() > 1 {
            format!("{statuses} · {}", kind_summary(changes))
        } else {
            statuses
        };
    }
    if let Some(first) = changes.first() {
        if has_reason(first, "net-changed") {
            return "Net assignment changed".to_owned();
        }
        if has_reason(first, "lib-changed") {
            return "Library item changed".to_owned();
        }
        if has_reason(first, "renamed") {
            return "Renamed".to_owned();
        }
        if has_reason(first, "re-pathed") {
            return "Hierarchy path changed".to_owned();
        }
    }
    String::new()
}

/// Queue section matching `queue_section` in `review_groups.py`.
pub(crate) fn queue_section(group: &InternalGroup<'_>) -> &'static str {
    if group.classification == "secondary" {
        return "layout";
    }
    match group.category.as_str() {
        "components" | "symbols" | "sheets" => "components",
        "nets" | "zones" => "nets",
        "rules" => "rules",
        _ => "layout",
    }
}
