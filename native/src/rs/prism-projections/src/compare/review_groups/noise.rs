//! Noise suppression, review ordering, part identity, and net alias maps
//! ported from `review_evidence.py`.

use super::facts::{
    change_position, field_sides, fields_map, has_native_parent, has_reason,
    has_structured_geometry_only_field, is_pcb_component_child, is_pcb_copper,
    is_same_page_layout_only, is_schematic_label, is_schematic_wiring, meaningful_field_entries,
    object_kind, page_for_str, parent_symbol_key, reasons_iter, string_field_pair,
};
use super::text::{
    is_generated_net_name, is_mpn_field, is_value_field, non_empty_str, text, value_as_i64,
};
use serde_json::{Map, Value};
use std::borrow::Cow;
use std::collections::{HashMap, HashSet};

fn local_net_name(value: &str) -> &str {
    value
        .split('/')
        .rfind(|part| !part.is_empty())
        .unwrap_or(value)
}

fn rename_key(page: &str, old_name: &str, new_name: &str) -> String {
    format!(
        "{page}\u{0000}{}\u{0000}{}",
        local_net_name(old_name),
        local_net_name(new_name)
    )
}

fn semantic_net_rename_keys(changes: &[&Map<String, Value>]) -> HashSet<String> {
    let mut keys = HashSet::new();
    for change in changes {
        if !has_reason(change, "net-renamed") {
            continue;
        }
        if let Some((old, new)) = string_field_pair(change, &["name"]) {
            keys.insert(rename_key(page_for_str(change), &old, &new));
        }
    }
    keys
}

fn is_duplicate_native_label_rename(
    change: &Map<String, Value>,
    rename_keys: &HashSet<String>,
) -> bool {
    if rename_keys.is_empty()
        || change.get("domain").and_then(Value::as_str) != Some("schematic")
        || change.get("kind").and_then(Value::as_str) != Some("changed")
        || !is_schematic_label(&object_kind(change))
    {
        return false;
    }
    let Some((old, new)) = string_field_pair(change, &["Net", "Text"]) else {
        return false;
    };
    if !rename_keys.contains(&rename_key(page_for_str(change), &old, &new)) {
        return false;
    }
    meaningful_field_entries(change)
        .iter()
        .all(|(name, _)| matches!(name.to_lowercase().as_str(), "net" | "text"))
}

fn net_rename_pair_key(old_name: &str, new_name: &str) -> String {
    format!("{}\u{0000}{}", old_name.trim(), new_name.trim())
}

/// Net renames the schematic resolved, keyed `old\0new` for the board pass.
pub(crate) fn semantic_net_renames(changes: &[&Map<String, Value>]) -> HashSet<String> {
    let mut keys = HashSet::new();
    for change in changes {
        if !has_reason(change, "net-renamed") {
            continue;
        }
        if let Some((old, new)) = string_field_pair(change, &["name", "Net"]) {
            keys.insert(net_rename_pair_key(&old, &new));
        }
    }
    keys
}

fn derivative_net_rename(
    change: &Map<String, Value>,
    renames: &HashSet<String>,
) -> Option<(String, String)> {
    if renames.is_empty()
        || change.get("domain").and_then(Value::as_str) != Some("pcb")
        || change.get("kind").and_then(Value::as_str) != Some("changed")
    {
        return None;
    }
    let reasons: Vec<&str> = reasons_iter(change).collect();
    if reasons.is_empty() || reasons.iter().any(|r| *r != "net-changed") {
        return None;
    }
    let (old, new) = string_field_pair(change, &["Net"])?;
    if meaningful_field_entries(change)
        .iter()
        .any(|(name, _)| name.trim().to_lowercase() != "net")
    {
        return None;
    }
    if !renames.contains(&net_rename_pair_key(&old, &new)) {
        return None;
    }
    Some((old, new))
}

fn is_generated_net_rename_only(change: &Map<String, Value>) -> bool {
    if change.get("domain").and_then(Value::as_str) != Some("schematic") {
        return false;
    }
    let reasons: Vec<&str> = reasons_iter(change).collect();
    if !reasons.contains(&"net-renamed") || reasons.iter().any(|r| *r != "net-renamed") {
        return false;
    }
    string_field_pair(change, &["name"])
        .is_some_and(|(old, new)| is_generated_net_name(&old) && is_generated_net_name(&new))
}

fn kind_order(kind: &str) -> i32 {
    match kind {
        "removed" => 0,
        "changed" => 1,
        "added" => 2,
        _ => 0,
    }
}

fn review_sort_key(change: &Map<String, Value>) -> (String, i32, u8, i64, i64, String) {
    let page = page_for_str(change).to_owned();
    let kind = kind_order(change.get("kind").and_then(Value::as_str).unwrap_or(""));
    let (missing_pos, y_nm, x_nm) = match change_position(change) {
        Some(at) => (
            0u8,
            value_as_i64(at.get("yNm").unwrap_or(&Value::Null)),
            value_as_i64(at.get("xNm").unwrap_or(&Value::Null)),
        ),
        None => (1u8, 0, 0),
    };
    let id = match change.get("id") {
        Some(Value::String(s)) => s.clone(),
        other => text(other),
    };
    (page, kind, missing_pos, y_nm, x_nm, id)
}

fn is_suppressed_schematic_pin(
    change: &Map<String, Value>,
    parent_symbol_events: &HashSet<String>,
) -> bool {
    if is_same_page_layout_only(change) {
        return true;
    }
    let change_kind = change.get("kind").and_then(Value::as_str);
    let parent_key = parent_symbol_key(change);
    if matches!(change_kind, Some("added" | "removed"))
        && parent_symbol_events.contains(&parent_key)
    {
        return true;
    }
    change_kind == Some("changed")
        && parent_symbol_events.contains(&parent_key)
        && meaningful_field_entries(change)
            .iter()
            .all(|(name, _)| name.trim().to_lowercase() == "reference")
}

fn is_suppressed_change(
    change: &Map<String, Value>,
    kind: &str,
    net_rename_keys: &HashSet<String>,
    parent_symbol_events: &HashSet<String>,
    parent_footprint_events: &HashSet<String>,
) -> bool {
    if has_structured_geometry_only_field(change)
        || is_duplicate_native_label_rename(change, net_rename_keys)
        || is_generated_net_rename_only(change)
    {
        return true;
    }
    let domain = change.get("domain").and_then(Value::as_str);
    if domain == Some("schematic") && kind == "pin" {
        return is_suppressed_schematic_pin(change, parent_symbol_events);
    }
    domain == Some("pcb")
        && is_pcb_component_child(kind)
        && (kind != "zone" || has_native_parent(change))
        && matches!(
            change.get("kind").and_then(Value::as_str),
            Some("added" | "removed")
        )
        && parent_footprint_events.contains(&parent_symbol_key(change))
}

/// Turn parser events into reviewer-level evidence, sorted in `review_order`.
pub(crate) fn prepare_changes_for_review<'a>(
    changes: &[&'a Map<String, Value>],
    net_renames: &HashSet<String>,
) -> Vec<Cow<'a, Map<String, Value>>> {
    let parent_symbol_events: HashSet<String> = changes
        .iter()
        .filter(|c| {
            c.get("domain").and_then(Value::as_str) == Some("schematic")
                && object_kind(c) == "symbol"
        })
        .map(|c| parent_symbol_key(c))
        .collect();
    let parent_footprint_events: HashSet<String> = changes
        .iter()
        .filter(|c| {
            c.get("domain").and_then(Value::as_str) == Some("pcb")
                && object_kind(c) == "footprint"
                && matches!(
                    c.get("kind").and_then(Value::as_str),
                    Some("added" | "removed")
                )
        })
        .map(|c| parent_symbol_key(c))
        .collect();
    let net_rename_keys = semantic_net_rename_keys(changes);
    let mut prepared: Vec<Cow<'a, Map<String, Value>>> = Vec::with_capacity(changes.len());

    for &change in changes {
        let kind = object_kind(change);
        if is_suppressed_change(
            change,
            &kind,
            &net_rename_keys,
            &parent_symbol_events,
            &parent_footprint_events,
        ) {
            continue;
        }
        if let Some((old, new)) = derivative_net_rename(change, net_renames) {
            let mut cloned = change.clone();
            cloned.insert(
                "classification".to_owned(),
                Value::String("secondary".to_owned()),
            );
            let mut derived = Map::new();
            derived.insert("kind".to_owned(), Value::String("net-rename".to_owned()));
            derived.insert("old".to_owned(), Value::String(old));
            derived.insert("new".to_owned(), Value::String(new));
            cloned.insert("derivedFrom".to_owned(), Value::Object(derived));
            prepared.push(Cow::Owned(cloned));
        } else if (change.get("domain").and_then(Value::as_str) == Some("schematic")
            && is_schematic_wiring(&kind)
            && non_empty_str(change.get("net")).is_none()
            && matches!(
                change.get("kind").and_then(Value::as_str),
                Some("added" | "removed")
            ))
            || is_same_page_layout_only(change)
        {
            let mut cloned = change.clone();
            cloned.insert(
                "classification".to_owned(),
                Value::String("secondary".to_owned()),
            );
            prepared.push(Cow::Owned(cloned));
        } else {
            prepared.push(Cow::Borrowed(change));
        }
    }

    prepared.sort_by_cached_key(|change| review_sort_key(change));
    prepared
}

// ---------------------------------------------------------------------------
// Part identity and net aliases
// ---------------------------------------------------------------------------

#[derive(Clone, Debug)]
struct PartSide {
    value: String,
    mpn: String,
}

impl PartSide {
    fn key(&self) -> String {
        format!(
            "{}\u{0000}{}",
            self.value.to_lowercase(),
            self.mpn.to_lowercase()
        )
    }

    fn label(&self) -> &str {
        if !self.value.is_empty() {
            &self.value
        } else {
            &self.mpn
        }
    }
}

/// BOM-backed Value + MPN index per designator (`_PartIdentityIndex`).
pub(crate) struct PartIdentityIndex<'a> {
    mpn_field: Option<String>,
    rows: HashMap<&'a str, &'a Map<String, Value>>,
}

impl<'a> PartIdentityIndex<'a> {
    pub(crate) fn new(bom: Option<&'a Value>) -> Self {
        let bom_map = bom.and_then(Value::as_object);
        let mpn_field = bom_map
            .and_then(|b| b.get("fields"))
            .and_then(Value::as_array)
            .and_then(|fields| {
                fields.iter().find_map(|field| {
                    let s = text(Some(field));
                    is_mpn_field(&s).then_some(s)
                })
            });
        let changes_arr = bom_map
            .and_then(|b| b.get("changes"))
            .and_then(Value::as_array);
        let mut rows = HashMap::with_capacity(changes_arr.map_or(0, Vec::len));
        if let Some(changes) = changes_arr {
            for row in changes {
                if let Some(row_map) = row.as_object()
                    && let Some(reference) = row_map.get("ref").and_then(Value::as_str)
                {
                    rows.insert(reference, row_map);
                }
            }
        }
        Self { mpn_field, rows }
    }

    fn resolve(&self, reference: &str, side: &str) -> Option<PartSide> {
        let row = self.rows.get(reference)?;
        let side_key = if side == "old" { "old" } else { "new" };
        let fields = row.get(side_key).and_then(Value::as_object)?;
        let value = text(fields.get("Value")).trim().to_owned();
        let mpn = self
            .mpn_field
            .as_deref()
            .map(|f| text(fields.get(f)).trim().to_owned())
            .unwrap_or_default();
        if value.is_empty() && mpn.is_empty() {
            return None;
        }
        Some(PartSide { value, mpn })
    }
}

fn part_side_from_change(change: &Map<String, Value>, side: &str) -> Option<PartSide> {
    let fields = fields_map(change)?;
    let read = |matcher: fn(&str) -> bool| -> String {
        for (name, raw) in fields {
            if !matcher(name) {
                continue;
            }
            let picked = match field_sides(raw) {
                Some(sides) => {
                    if side == "old" {
                        sides.old
                    } else {
                        sides.new
                    }
                }
                None => raw.clone(),
            };
            if let Some(s) = picked.as_str() {
                let trimmed = s.trim();
                if !trimmed.is_empty() {
                    return trimmed.to_owned();
                }
            }
        }
        String::new()
    };
    let value = read(is_value_field);
    let mpn = read(is_mpn_field);
    if value.is_empty() && mpn.is_empty() {
        return None;
    }
    Some(PartSide { value, mpn })
}

/// Identity produced for a component or group bucket.
#[derive(Clone, Debug)]
pub(crate) struct GroupIdentity {
    pub(crate) bucket: String,
    pub(crate) id_identity: String,
    pub(crate) category: String,
    pub(crate) label: String,
    pub(crate) part_mpn: Option<String>,
}

pub(crate) fn component_identity(
    change: &Map<String, Value>,
    reference: &str,
    category: &str,
    parts: &PartIdentityIndex<'_>,
    fallback_id_identity: String,
) -> GroupIdentity {
    let side_for = |side: &str| {
        parts
            .resolve(reference, side)
            .or_else(|| part_side_from_change(change, side))
    };
    let change_kind = change.get("kind").and_then(Value::as_str);
    let before = if change_kind == Some("added") {
        None
    } else {
        side_for("old")
    };
    let after = if change_kind == Some("removed") {
        None
    } else {
        side_for("new")
    };
    if before.is_none() && after.is_none() {
        return GroupIdentity {
            bucket: format!("component:{reference}"),
            id_identity: fallback_id_identity,
            category: category.to_owned(),
            label: reference.to_owned(),
            part_mpn: None,
        };
    }
    let before_label = before.as_ref().map_or("", PartSide::label);
    let after_label = after.as_ref().map_or("", PartSide::label);
    let before_key = before.as_ref().map_or_else(String::new, PartSide::key);
    let after_key = after.as_ref().map_or_else(String::new, PartSide::key);
    let label = if before.is_some() && after.is_some() && before_key != after_key {
        format!("{before_label} → {after_label}")
    } else if !after_label.is_empty() {
        after_label.to_owned()
    } else {
        before_label.to_owned()
    };
    let before_mpn = before.as_ref().map_or("", |s| s.mpn.as_str());
    let after_mpn = after.as_ref().map_or("", |s| s.mpn.as_str());
    let mpn = if !after_mpn.is_empty() {
        Some(after_mpn.to_owned())
    } else if !before_mpn.is_empty() {
        Some(before_mpn.to_owned())
    } else {
        None
    };
    GroupIdentity {
        bucket: format!("part\u{0001}{before_key}\u{0001}{after_key}"),
        id_identity: format!("part>{before_label}~{before_mpn}>{after_label}~{after_mpn}"),
        category: category.to_owned(),
        label,
        part_mpn: mpn,
    }
}

#[derive(Default)]
struct NetEvidence {
    copper_new_to_olds: HashMap<String, HashSet<String>>,
    all_old_to_news: HashMap<String, HashSet<String>>,
    all_new_to_olds: HashMap<String, HashSet<String>>,
    old_nets: HashSet<String>,
    new_nets: HashSet<String>,
}

impl NetEvidence {
    fn record_change(&mut self, change: &Map<String, Value>) {
        if change.get("domain").and_then(Value::as_str) != Some("pcb") {
            return;
        }
        let is_copper = is_pcb_copper(&object_kind(change));
        let pair_keys: &[&str] = if is_copper {
            &["Net", "name"]
        } else {
            &["Net"]
        };
        if let Some((old_raw, new_raw)) = string_field_pair(change, pair_keys) {
            self.record_pair(old_raw.trim(), new_raw.trim(), is_copper);
            return;
        }
        let net = text(change.get("net"));
        let net = net.trim();
        if net.is_empty() {
            return;
        }
        match change.get("kind").and_then(Value::as_str) {
            Some("removed") => {
                self.old_nets.insert(net.to_owned());
            }
            Some("added") => {
                self.new_nets.insert(net.to_owned());
            }
            _ => {
                self.old_nets.insert(net.to_owned());
                self.new_nets.insert(net.to_owned());
            }
        }
    }

    fn record_pair(&mut self, old_name: &str, new_name: &str, is_copper: bool) {
        if !old_name.is_empty() {
            self.old_nets.insert(old_name.to_owned());
        }
        if !new_name.is_empty() {
            self.new_nets.insert(new_name.to_owned());
        }
        if old_name.is_empty() || new_name.is_empty() || old_name == new_name {
            return;
        }
        self.all_old_to_news
            .entry(old_name.to_owned())
            .or_default()
            .insert(new_name.to_owned());
        self.all_new_to_olds
            .entry(new_name.to_owned())
            .or_default()
            .insert(old_name.to_owned());
        if is_copper {
            self.copper_new_to_olds
                .entry(new_name.to_owned())
                .or_default()
                .insert(old_name.to_owned());
        }
    }
}

pub(crate) fn build_net_aliases(
    changes: &[Cow<'_, Map<String, Value>>],
) -> HashMap<String, String> {
    let mut evidence = NetEvidence::default();
    for change in changes {
        evidence.record_change(change.as_ref());
    }

    let mut aliases = HashMap::new();
    for (new_name, copper_olds) in evidence.copper_new_to_olds {
        if copper_olds.len() != 1 {
            continue;
        }
        let Some(old_name) = copper_olds.into_iter().next() else {
            continue;
        };
        if evidence
            .all_new_to_olds
            .get(&new_name)
            .is_none_or(|s| s.len() != 1)
            || evidence
                .all_old_to_news
                .get(&old_name)
                .is_none_or(|s| s.len() != 1)
            || evidence.old_nets.contains(&new_name)
            || evidence.new_nets.contains(&old_name)
        {
            continue;
        }
        aliases.insert(new_name, old_name);
    }
    aliases
}

pub(crate) fn canonical_net_name(
    change: &Map<String, Value>,
    aliases: &HashMap<String, String>,
) -> Option<String> {
    let own = match string_field_pair(change, &["Net", "name"]) {
        Some((old, _)) => old.trim().to_owned(),
        None => text(change.get("net")).trim().to_owned(),
    };
    if own.is_empty() {
        return None;
    }
    Some(aliases.get(&own).cloned().unwrap_or(own))
}

pub(crate) fn build_derived_net_renames(
    changes: &[Cow<'_, Map<String, Value>>],
) -> HashMap<String, (String, String)> {
    let mut renames = HashMap::new();
    for change in changes {
        let change = change.as_ref();
        let Some(derived) = change.get("derivedFrom").and_then(Value::as_object) else {
            continue;
        };
        if derived.get("kind").and_then(Value::as_str) != Some("net-rename") {
            continue;
        }
        let old_name = text(derived.get("old")).trim().to_owned();
        let new_name = text(derived.get("new")).trim().to_owned();
        if old_name.is_empty() || new_name.is_empty() || old_name == new_name {
            continue;
        }
        renames.insert(old_name.clone(), (old_name, new_name));
    }
    renames
}
