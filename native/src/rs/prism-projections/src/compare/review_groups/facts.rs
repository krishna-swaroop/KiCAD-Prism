//! Change-fact helpers ported from `review_evidence.py` (`comparison-change-facts.ts`).

use super::text::{first_not_null, is_power_ref_prefix, non_empty_str, text, values_equivalent};
use serde_json::{Map, Value};
use std::borrow::Cow;
use std::collections::BTreeSet;

/// Category display order matching `CATEGORY_ORDER` in `review_evidence.py`.
pub(crate) fn category_order(category: &str) -> u8 {
    match category {
        "rules" => 0,
        "components" | "symbols" => 1,
        "nets" => 2,
        "zones" => 3,
        "sheets" => 4,
        "text" => 5,
        "graphics" => 6,
        _ => 9,
    }
}

fn is_known_category(category: &str) -> bool {
    matches!(
        category,
        "rules"
            | "components"
            | "symbols"
            | "nets"
            | "zones"
            | "sheets"
            | "text"
            | "graphics"
            | "other"
    )
}

/// Reviewer noun for an object kind, matching `_CHANGE_KINDS` in `review_evidence.py`.
pub(crate) fn kind_noun(kind: &str, count: usize) -> String {
    let base = match kind {
        "symbol" => "symbol",
        "pin" => "pin",
        "sheet" => "sheet",
        "sheet-pin" => "sheet pin",
        "no-connect" => "no connect",
        "wire" => "wire",
        "junction" => "junction",
        "bus" => "bus",
        "bus-entry" => "bus entry",
        "label" => "label",
        "footprint" => "footprint",
        "pad" => "pad",
        "track" => "track",
        "arc" => "arc",
        "via" => "via",
        "zone" => "zone",
        "footprint-graphic" => "footprint graphic",
        "footprint-text" => "footprint text",
        "graphic" => "graphic",
        "group" => "group",
        "text" => "text",
        "image" => "image",
        "table" => "table",
        "board-constraint" => "board constraint",
        "board-default" => "board default",
        "custom-rule" => "custom rule",
        "drc-exclusion" => "drc exclusion",
        "drc-severity" => "drc severity",
        "erc-exclusion" => "erc exclusion",
        "erc-pin-rule" => "erc pin rule",
        "fabrication-output" => "fabrication output",
        "net-class" => "net class",
        "net-class-assignment" => "net class assignment",
        "routing-preset" => "routing preset",
        "teardrop-setting" => "teardrop setting",
        "zone-setting" => "zone setting",
        _ => "",
    };
    let noun = if base.is_empty() {
        kind.replace(['-', '_'], " ")
    } else {
        base.to_owned()
    };
    if count == 1 { noun } else { format!("{noun}s") }
}

pub(crate) fn is_schematic_wiring(kind: &str) -> bool {
    matches!(kind, "wire" | "junction" | "bus" | "bus-entry")
}

pub(crate) fn is_pcb_copper(kind: &str) -> bool {
    matches!(kind, "track" | "arc" | "via")
}

pub(crate) fn is_pcb_component_child(kind: &str) -> bool {
    matches!(
        kind,
        "pad" | "zone" | "footprint-graphic" | "footprint-text"
    )
}

pub(crate) fn is_rule_kind(kind: &str) -> bool {
    matches!(
        kind,
        "board-constraint"
            | "board-default"
            | "custom-rule"
            | "drc-exclusion"
            | "drc-severity"
            | "erc-exclusion"
            | "erc-pin-rule"
            | "fabrication-output"
            | "net-class"
            | "net-class-assignment"
            | "routing-preset"
            | "teardrop-setting"
            | "zone-setting"
    )
}

pub(crate) fn is_schematic_label(kind: &str) -> bool {
    kind == "label"
}

pub(crate) fn is_footprint_primitive(kind: &str) -> bool {
    matches!(kind, "footprint-graphic" | "footprint-text")
}

pub(crate) fn is_net_reason(reason: &str) -> bool {
    matches!(
        reason,
        "connectivity-changed" | "net-renamed" | "label-count-changed"
    )
}

pub(crate) fn is_schematic_layout_reason(reason: &str) -> bool {
    matches!(
        reason,
        "moved" | "rotated" | "mirrored" | "properties-changed"
    )
}

fn is_layout_field(name: &str) -> bool {
    let folded = name.trim().to_lowercase();
    matches!(folded.as_str(), "position" | "rotation" | "mirror") || folded.ends_with(" attributes")
}

fn is_structured_geometry_key(key: &str) -> bool {
    matches!(
        key,
        "at" | "points"
            | "position"
            | "rotation"
            | "size"
            | "uuid"
            | "tstamp"
            | "sourceUuid"
            | "busUid"
    )
}

pub(crate) fn reasons_iter(change: &Map<String, Value>) -> impl Iterator<Item = &str> {
    change
        .get("reasons")
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .filter_map(Value::as_str)
}

pub(crate) fn has_reason(change: &Map<String, Value>, target: &str) -> bool {
    reasons_iter(change).any(|reason| reason == target)
}

pub(crate) fn fields_map(change: &Map<String, Value>) -> Option<&Map<String, Value>> {
    change.get("fields").and_then(Value::as_object)
}

pub(crate) fn details_map(change: &Map<String, Value>) -> Option<&Map<String, Value>> {
    change.get("details").and_then(Value::as_object)
}

pub(crate) fn side_map<'a>(
    change: &'a Map<String, Value>,
    side: &str,
) -> Option<&'a Map<String, Value>> {
    change.get(side).and_then(Value::as_object)
}

pub(crate) fn object_kind(change: &Map<String, Value>) -> Cow<'_, str> {
    match change.get("objectKind") {
        None | Some(Value::Null) => Cow::Borrowed("object"),
        Some(Value::String(s)) if s.is_ascii() && !s.bytes().any(|b| b.is_ascii_uppercase()) => {
            Cow::Borrowed(s.as_str())
        }
        Some(value) => Cow::Owned(text(Some(value)).to_lowercase()),
    }
}

pub(crate) fn union_layers(change: &Map<String, Value>) -> Vec<String> {
    let mut layers = BTreeSet::new();
    for side in ["base", "head"] {
        if let Some(list) = side_map(change, side)
            .and_then(|s| s.get("layers"))
            .and_then(Value::as_array)
        {
            for item in list {
                if let Some(s) = item.as_str() {
                    layers.insert(s.to_owned());
                }
            }
        }
    }
    layers.into_iter().collect()
}

pub(crate) fn has_native_parent(change: &Map<String, Value>) -> bool {
    ["base", "head"].iter().any(|side| {
        non_empty_str(side_map(change, side).and_then(|s| s.get("parentSourceId"))).is_some()
    })
}

fn normalize_category(category: &str) -> &str {
    if category == "board" {
        "other"
    } else if is_known_category(category) {
        category
    } else {
        "other"
    }
}

fn is_schematic_power_reference(change: &Map<String, Value>) -> bool {
    if change.get("domain").and_then(Value::as_str) != Some("schematic") {
        return false;
    }
    let val = first_not_null(&[change.get("reference"), change.get("label")]);
    is_power_ref_prefix(&text(val))
}

pub(crate) fn semantic_category(change: &Map<String, Value>) -> String {
    let raw_cat = text(change.get("category"));
    let category = normalize_category(&raw_cat);
    let kind = object_kind(change);
    if category == "rules" || is_rule_kind(&kind) {
        return "rules".to_owned();
    }
    let domain = change.get("domain").and_then(Value::as_str);
    if domain == Some("pcb") && non_empty_str(change.get("reference")).is_some() {
        if kind == "pad" {
            let is_net_pad = change.get("kind").and_then(Value::as_str) == Some("changed")
                && (has_reason(change, "net-changed")
                    || fields_map(change).is_some_and(|f| f.contains_key("Net")));
            return if is_net_pad { "nets" } else { "components" }.to_owned();
        }
        if is_pcb_component_child(&kind) && (kind != "zone" || has_native_parent(change)) {
            return "components".to_owned();
        }
    }
    if category == "zones" {
        return "zones".to_owned();
    }
    if is_schematic_power_reference(change)
        || non_empty_str(change.get("net")).is_some()
        || reasons_iter(change).any(is_net_reason)
    {
        return "nets".to_owned();
    }
    category.to_owned()
}

pub(crate) fn reference_for(change: &Map<String, Value>) -> Option<String> {
    let target_ref = details_map(change)
        .and_then(|d| d.get("targets"))
        .and_then(Value::as_array)
        .and_then(|targets| {
            targets.iter().find_map(|target| {
                non_empty_str(target.as_object().and_then(|t| t.get("reference")))
            })
        })
        .map(|s| Value::String(s.to_owned()));
    let picked = first_not_null(&[
        change.get("reference"),
        side_map(change, "head").and_then(|s| s.get("reference")),
        side_map(change, "base").and_then(|s| s.get("reference")),
        target_ref.as_ref(),
    ])?;
    let rendered = text(Some(picked));
    if rendered.is_empty() {
        None
    } else {
        Some(rendered)
    }
}

pub(crate) fn page_for_str(change: &Map<String, Value>) -> &str {
    let target_path = details_map(change)
        .and_then(|d| d.get("targets"))
        .and_then(Value::as_array)
        .and_then(|targets| {
            targets.iter().find_map(|target| {
                non_empty_str(target.as_object().and_then(|t| t.get("documentPath")))
            })
        });
    non_empty_str(change.get("page"))
        .or_else(|| non_empty_str(side_map(change, "head").and_then(|s| s.get("documentPath"))))
        .or_else(|| non_empty_str(side_map(change, "base").and_then(|s| s.get("documentPath"))))
        .or(target_path)
        .unwrap_or("Schematic")
}

pub(crate) fn page_for(change: &Map<String, Value>) -> String {
    page_for_str(change).to_owned()
}

/// Old/new sides of a field entry.
#[derive(Clone, Debug)]
pub(crate) struct FieldSides {
    pub(crate) old: Value,
    pub(crate) new: Value,
}

pub(crate) fn field_sides(value: &Value) -> Option<FieldSides> {
    let map = value.as_object()?;
    if !map.contains_key("old") && !map.contains_key("new") {
        return None;
    }
    Some(FieldSides {
        old: map.get("old").cloned().unwrap_or(Value::Null),
        new: map.get("new").cloned().unwrap_or(Value::Null),
    })
}

fn parsed_structured_value(value: &Value) -> Value {
    match value {
        Value::String(s) => serde_json::from_str::<Value>(s).unwrap_or_else(|_| value.clone()),
        other => other.clone(),
    }
}

fn without_structured_geometry(value: &Value) -> Value {
    let parsed = parsed_structured_value(value);
    match parsed {
        Value::Array(items) => {
            Value::Array(items.iter().map(without_structured_geometry).collect())
        }
        Value::Object(map) => {
            let mut out = Map::new();
            for (key, entry) in map {
                if !is_structured_geometry_key(&key) {
                    out.insert(key, without_structured_geometry(&entry));
                }
            }
            Value::Object(out)
        }
        other => other,
    }
}

fn ends_with_content_ignore_ascii_case(name: &str) -> bool {
    let trimmed = name.trim();
    trimmed.len() >= 7
        && trimmed
            .as_bytes()
            .last_chunk::<7>()
            .is_some_and(|tail| tail.eq_ignore_ascii_case(b"content"))
}

fn is_structured_geometry_only_field(name: &str, sides: &FieldSides) -> bool {
    if !ends_with_content_ignore_ascii_case(name) {
        return false;
    }
    let old_value = parsed_structured_value(&sides.old);
    let new_value = parsed_structured_value(&sides.new);
    if !old_value.is_object() || !new_value.is_object() {
        return false;
    }
    !values_equivalent(&old_value, &new_value)
        && values_equivalent(
            &without_structured_geometry(&old_value),
            &without_structured_geometry(&new_value),
        )
}

pub(crate) fn has_structured_geometry_only_field(change: &Map<String, Value>) -> bool {
    let Some(fields) = fields_map(change) else {
        return false;
    };
    fields.iter().any(|(name, value)| {
        ends_with_content_ignore_ascii_case(name)
            && field_sides(value)
                .is_some_and(|sides| is_structured_geometry_only_field(name, &sides))
    })
}

pub(crate) fn meaningful_field_entries(change: &Map<String, Value>) -> Vec<(String, FieldSides)> {
    let Some(fields) = fields_map(change) else {
        return Vec::new();
    };
    let mut entries = Vec::new();
    for (name, value) in fields {
        if is_layout_field(name) {
            continue;
        }
        let Some(sides) = field_sides(value) else {
            continue;
        };
        if values_equivalent(&sides.old, &sides.new) {
            continue;
        }
        if is_structured_geometry_only_field(name, &sides) {
            continue;
        }
        entries.push((name.clone(), sides));
    }
    entries
}

pub(crate) fn has_meaningful_fields(change: &Map<String, Value>) -> bool {
    let Some(fields) = fields_map(change) else {
        return false;
    };
    fields.iter().any(|(name, value)| {
        if is_layout_field(name) {
            return false;
        }
        let Some(sides) = field_sides(value) else {
            return false;
        };
        !values_equivalent(&sides.old, &sides.new)
            && !is_structured_geometry_only_field(name, &sides)
    })
}

pub(crate) fn is_same_page_layout_only(change: &Map<String, Value>) -> bool {
    if change.get("domain").and_then(Value::as_str) != Some("schematic")
        || change.get("kind").and_then(Value::as_str) != Some("changed")
    {
        return false;
    }
    if has_structured_geometry_only_field(change) && !has_meaningful_fields(change) {
        return true;
    }
    let mut saw_reason = false;
    for reason in reasons_iter(change) {
        saw_reason = true;
        if !is_schematic_layout_reason(reason) {
            return false;
        }
    }
    if !saw_reason {
        return false;
    }
    !has_meaningful_fields(change)
}

pub(crate) fn parent_symbol_key(change: &Map<String, Value>) -> String {
    let kind = text(change.get("kind"));
    let reference = reference_for(change).unwrap_or_default();
    let page = page_for(change);
    format!("{kind}:{reference}:{page}")
}

pub(crate) fn string_field_pair(
    change: &Map<String, Value>,
    names: &[&str],
) -> Option<(String, String)> {
    let fields = fields_map(change)?;
    for name in names {
        if let Some(sides) = fields.get(*name).and_then(field_sides)
            && let (Some(old), Some(new)) = (sides.old.as_str(), sides.new.as_str())
        {
            return Some((old.to_owned(), new.to_owned()));
        }
    }
    None
}

pub(crate) fn change_position(change: &Map<String, Value>) -> Option<&Map<String, Value>> {
    let head_at = side_map(change, "head")
        .and_then(|s| s.get("at"))
        .and_then(Value::as_object)
        .filter(|m| !m.is_empty());
    if head_at.is_some() {
        return head_at;
    }
    let base_at = side_map(change, "base")
        .and_then(|s| s.get("at"))
        .and_then(Value::as_object)
        .filter(|m| !m.is_empty());
    if base_at.is_some() {
        return base_at;
    }
    details_map(change)
        .and_then(|d| d.get("targets"))
        .and_then(Value::as_array)
        .and_then(|targets| {
            targets.iter().find_map(|target| {
                target
                    .as_object()
                    .and_then(|t| t.get("at"))
                    .and_then(Value::as_object)
                    .filter(|m| !m.is_empty())
            })
        })
}
