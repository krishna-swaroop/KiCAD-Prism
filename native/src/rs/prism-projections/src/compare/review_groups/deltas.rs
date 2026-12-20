//! Property deltas and reviewer verbs ported from `review_evidence.py`
//! (`comparison-property-model.ts`).

use super::facts::{
    details_map, fields_map, is_footprint_primitive, is_pcb_copper, object_kind, reasons_iter,
    side_map,
};
use super::text::{encoded_value, format_value, humanize, position_text};
use serde_json::{Map, Value};
use std::borrow::Cow;
use std::collections::{BTreeMap, HashSet};

/// Ordered `(reason, verb)` table matching `REASON_VERB` insertion order in Python.
const REASON_VERB: &[(&str, &str)] = &[
    ("renamed", "Re-annotated"),
    ("lib-changed", "Replaced"),
    ("instance-replaced", "Replaced"),
    ("symbol-fields-changed", "Updated"),
    ("properties-changed", "Updated"),
    ("dnp-changed", "Updated"),
    ("content-changed", "Updated"),
    ("object-added", "Added"),
    ("object-removed", "Removed"),
    ("instance-count-changed", "Re-instanced"),
    ("moved", "Moved"),
    ("rotated", "Rotated"),
    ("mirrored", "Mirrored"),
    ("layer-changed", "Re-layered"),
    ("net-changed", "Re-netted"),
    ("net-renamed", "Renamed"),
    ("connectivity-changed", "Reconnected"),
    ("label-count-changed", "Re-labelled"),
    ("bus-membership-changed", "Re-grouped"),
    ("sheet-changed", "Re-pathed"),
    ("re-pathed", "Re-pathed"),
];

const DEFAULT_VERB: &str = "Updated";
const FIELD_EDIT_REASONS: &[&str] = &[
    "symbol-fields-changed",
    "properties-changed",
    "content-changed",
];

/// One reviewer-facing property delta row.
#[derive(Clone, Debug)]
pub(crate) struct PropertyDelta {
    pub(crate) label: String,
    pub(crate) old_value: Value,
    pub(crate) new_value: Value,
    pub(crate) verb: &'static str,
}

fn reason_verb(reason: &str) -> &'static str {
    REASON_VERB
        .iter()
        .find_map(|(key, verb)| (*key == reason).then_some(*verb))
        .unwrap_or(DEFAULT_VERB)
}

fn field_affinity(folded: &str) -> Option<(&'static [&'static str], Option<&'static str>)> {
    match folded {
        "designator" | "reference" | "refdes" => Some((&["renamed"], Some("Re-annotated"))),
        "libid" | "lib_id" | "library" | "design item id" | "symbol" | "footprint library" => {
            Some((&["lib-changed", "instance-replaced"], None))
        }
        "position" => Some((&["moved"], Some("Moved"))),
        "rotation" => Some((&["rotated"], Some("Rotated"))),
        "mirror" => Some((&["mirrored"], Some("Mirrored"))),
        "layer" | "layers" => Some((&["layer-changed"], Some("Re-layered"))),
        "net" => Some((&["net-changed", "net-renamed"], Some("Re-netted"))),
        "dnp" => Some((&["dnp-changed"], Some("Updated"))),
        "sheet" => Some((&["sheet-changed", "re-pathed"], Some("Re-pathed"))),
        _ => None,
    }
}

fn verb_for_property(label: &str, declared: &HashSet<&str>) -> &'static str {
    let folded = label.trim().to_ascii_lowercase();
    if let Some((candidates, fallback)) = field_affinity(&folded) {
        if let Some(matched) = candidates.iter().find(|r| declared.contains(**r)) {
            return reason_verb(matched);
        }
        if let Some(fb) = fallback {
            return fb;
        }
    }
    if let Some(edit) = FIELD_EDIT_REASONS.iter().find(|r| declared.contains(**r)) {
        return reason_verb(edit);
    }
    for (reason, verb) in REASON_VERB {
        if declared.contains(*reason) {
            return verb;
        }
    }
    DEFAULT_VERB
}

fn field_pair(value: &Value) -> (Value, Value) {
    match value.as_object() {
        Some(map) => (
            map.get("old").cloned().unwrap_or(Value::Null),
            map.get("new").cloned().unwrap_or(Value::Null),
        ),
        None => (Value::Null, Value::Null),
    }
}

fn without_schematic_placement(value: &Value) -> Value {
    match value {
        Value::Array(items) => {
            Value::Array(items.iter().map(without_schematic_placement).collect())
        }
        Value::Object(map) => {
            let mut out = Map::new();
            for (key, entry) in map {
                let lower = key.to_lowercase();
                if lower != "at" && lower != "position" {
                    out.insert(key.clone(), without_schematic_placement(entry));
                }
            }
            Value::Object(out)
        }
        other => other.clone(),
    }
}

fn schematic_placement_only_field(label: &str, value: &Value) -> bool {
    let folded = label.trim().to_lowercase();
    if folded == "position" {
        return true;
    }
    if !folded.ends_with("attributes") {
        return false;
    }
    let (old_value, new_value) = field_pair(value);
    encoded_value(&without_schematic_placement(&old_value))
        == encoded_value(&without_schematic_placement(&new_value))
}

fn is_routing(change: &Map<String, Value>) -> bool {
    change
        .get("objectKind")
        .and_then(Value::as_str)
        .is_some_and(is_pcb_copper)
}

fn is_footprint_primitive_field(folded_label: &str) -> bool {
    matches!(
        folded_label,
        "graphic type" | "layer" | "position" | "reference" | "rotation" | "stroke"
    )
}

struct AggregateEntry {
    folded_key: String,
    label: String,
    old_values: BTreeMap<String, Value>,
    new_values: BTreeMap<String, Value>,
}

struct DeltaCollector<'a> {
    rows: Vec<PropertyDelta>,
    seen: HashSet<String>,
    reasons: HashSet<&'a str>,
}

impl<'a> DeltaCollector<'a> {
    fn new(changes: &'a [Cow<'a, Map<String, Value>>]) -> Self {
        let reasons = changes.iter().flat_map(|c| reasons_iter(c)).collect();
        Self {
            rows: Vec::new(),
            seen: HashSet::new(),
            reasons,
        }
    }

    fn push(&mut self, label: String, old_value: Value, new_value: Value) {
        let key = format!(
            "{label}:{}:{}",
            format_value(&old_value),
            format_value(&new_value)
        );
        if !self.seen.insert(key) {
            return;
        }
        let verb = verb_for_property(&label, &self.reasons);
        self.rows.push(PropertyDelta {
            label,
            old_value,
            new_value,
            verb,
        });
    }
}

fn record_aggregate(
    aggregate: &mut Vec<AggregateEntry>,
    folded_label: &str,
    label: &str,
    value: &Value,
) {
    let (old_value, new_value) = field_pair(value);
    let entry = if let Some(pos) = aggregate
        .iter()
        .position(|item| item.folded_key == folded_label)
    {
        &mut aggregate[pos]
    } else {
        aggregate.push(AggregateEntry {
            folded_key: folded_label.to_owned(),
            label: label.to_owned(),
            old_values: BTreeMap::new(),
            new_values: BTreeMap::new(),
        });
        aggregate.last_mut().expect("just pushed")
    };
    if !old_value.is_null() {
        entry.old_values.insert(format_value(&old_value), old_value);
    }
    if !new_value.is_null() {
        entry.new_values.insert(format_value(&new_value), new_value);
    }
}

fn push_change_fields(
    change: &Map<String, Value>,
    changes_len: usize,
    routing_group: bool,
    aggregate: &mut Vec<AggregateEntry>,
    collector: &mut DeltaCollector<'_>,
) {
    let Some(fields) = fields_map(change) else {
        return;
    };
    let domain = change.get("domain").and_then(Value::as_str);
    let classification = change.get("classification").and_then(Value::as_str);
    let obj_kind = object_kind(change);
    for (label, value) in fields {
        let folded_label = label.to_lowercase();
        if domain == Some("schematic")
            && classification != Some("secondary")
            && schematic_placement_only_field(label, value)
        {
            continue;
        }
        if routing_group {
            if matches!(folded_label.as_str(), "position" | "reference") {
                continue;
            }
            record_aggregate(aggregate, &folded_label, label, value);
            continue;
        }
        if changes_len > 1
            && is_footprint_primitive(&obj_kind)
            && is_footprint_primitive_field(&folded_label)
        {
            continue;
        }
        let (old_value, new_value) = field_pair(value);
        collector.push(humanize(label), old_value, new_value);
    }
}

/// Property delta rows for a slice of changes, matching `property_deltas` in `review_evidence.py`.
pub(crate) fn property_deltas(changes: &[Cow<'_, Map<String, Value>>]) -> Vec<PropertyDelta> {
    let mut collector = DeltaCollector::new(changes);
    let routing_group = changes.len() > 1 && changes.iter().all(|c| is_routing(c));
    let mut aggregate: Vec<AggregateEntry> = Vec::new();

    for change in changes {
        let change = change.as_ref();
        push_change_fields(
            change,
            changes.len(),
            routing_group,
            &mut aggregate,
            &mut collector,
        );
        if changes.len() == 1 {
            let old_pos = position_text(side_map(change, "base").and_then(|s| s.get("at")));
            let new_pos = position_text(side_map(change, "head").and_then(|s| s.get("at")));
            if (old_pos.is_some() || new_pos.is_some()) && old_pos != new_pos {
                collector.push(
                    "Position".to_owned(),
                    old_pos.map_or(Value::Null, Value::String),
                    new_pos.map_or(Value::Null, Value::String),
                );
            }
        }
        if let Some(sheet) = details_map(change)
            .and_then(|d| d.get("sheetChange"))
            .and_then(Value::as_object)
            .filter(|m| !m.is_empty())
        {
            collector.push(
                "Sheet".to_owned(),
                sheet.get("old").cloned().unwrap_or(Value::Null),
                sheet.get("new").cloned().unwrap_or(Value::Null),
            );
        }
    }

    for entry in aggregate {
        let old_keys: Vec<&str> = entry.old_values.keys().map(String::as_str).collect();
        let new_keys: Vec<&str> = entry.new_values.keys().map(String::as_str).collect();
        if old_keys == new_keys {
            continue;
        }
        let old_val = if old_keys.is_empty() {
            Value::Null
        } else {
            Value::String(old_keys.join(", "))
        };
        let new_val = if new_keys.is_empty() {
            Value::Null
        } else {
            Value::String(new_keys.join(", "))
        };
        collector.push(humanize(&entry.label), old_val, new_val);
    }

    collector.rows
}
