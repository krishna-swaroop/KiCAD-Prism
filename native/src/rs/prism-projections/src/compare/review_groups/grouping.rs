//! Identity bucketing, collision disambiguation, and queue ordering ported
//! from `review_groups.py` (`comparison-review-groups.ts`).

use super::deltas::property_deltas;
use super::facts::{
    category_order, change_position, fields_map, is_pcb_component_child, is_pcb_copper,
    is_same_page_layout_only, is_schematic_wiring, object_kind, page_for_str, reference_for,
    semantic_category, side_map, union_layers,
};
use super::noise::{
    GroupIdentity, PartIdentityIndex, build_derived_net_renames, build_net_aliases,
    canonical_net_name, component_identity,
};
use super::text::{coordinate, format_value, locale_compare, non_empty_str, point_mm, text};
use serde_json::{Map, Value};
use std::borrow::Cow;
use std::cmp::Ordering;
use std::collections::{HashMap, HashSet};

/// Context shared across one domain's grouping pass.
pub(crate) struct GroupingContext<'a> {
    pub(crate) parts: PartIdentityIndex<'a>,
    pub(crate) net_aliases: HashMap<String, String>,
    pub(crate) derived_net_renames: HashMap<String, (String, String)>,
}

impl<'a> GroupingContext<'a> {
    pub(crate) fn new(changes: &[Cow<'_, Map<String, Value>>], bom: Option<&'a Value>) -> Self {
        Self {
            parts: PartIdentityIndex::new(bom),
            net_aliases: build_net_aliases(changes),
            derived_net_renames: build_derived_net_renames(changes),
        }
    }
}

/// Internal grouped review row prior to queue projection.
#[derive(Clone, Debug)]
pub(crate) struct InternalGroup<'a> {
    pub(crate) id: String,
    pub(crate) category: String,
    pub(crate) kind: String,
    pub(crate) label: String,
    pub(crate) classification: String,
    pub(crate) changes: Vec<Cow<'a, Map<String, Value>>>,
    pub(crate) part_mpn: Option<String>,
}

fn net_rename_identity(old_name: &str, new_name: &str) -> GroupIdentity {
    let key = format!("net-rename:{old_name} {new_name}");
    GroupIdentity {
        bucket: key.clone(),
        id_identity: key,
        category: "nets".to_owned(),
        label: new_name.to_owned(),
        part_mpn: None,
    }
}

fn exact_identity(change: &Map<String, Value>) -> String {
    if let Some(val) = change.get("semanticId").filter(|v| !v.is_null()) {
        return text(Some(val));
    }
    if let Some(reference) = reference_for(change) {
        return reference;
    }
    if let Some(val) = change.get("net").filter(|v| !v.is_null()) {
        return text(Some(val));
    }
    if let Some(val) = change.get("id").filter(|v| !v.is_null()) {
        return text(Some(val));
    }
    String::new()
}

fn rule_identity(
    change: &Map<String, Value>,
    kind: &str,
    category: &str,
    exact: String,
) -> GroupIdentity {
    let grouped = match kind {
        "drc-exclusion" => Some(("drc-exclusions", "DRC exclusions")),
        "erc-exclusion" => Some(("erc-exclusions", "ERC exclusions")),
        "erc-pin-rule" => Some(("erc-pin-compatibility", "ERC pin compatibility")),
        "net-class-assignment" => Some(("net-class-assignments", "Net class assignments")),
        _ => None,
    };
    if let Some((bucket, label)) = grouped {
        return GroupIdentity {
            bucket: bucket.to_owned(),
            id_identity: bucket.to_owned(),
            category: category.to_owned(),
            label: label.to_owned(),
            part_mpn: None,
        };
    }
    let label = text(change.get("label"));
    GroupIdentity {
        bucket: format!("rule:{kind}:{label}"),
        id_identity: exact,
        category: category.to_owned(),
        label,
        part_mpn: None,
    }
}

fn schematic_identity(
    change: &Map<String, Value>,
    kind: &str,
    page: &str,
    category: &str,
    exact: &str,
    parts: &PartIdentityIndex<'_>,
) -> Option<GroupIdentity> {
    if let Some(net) = non_empty_str(change.get("net"))
        && category == "nets"
        && !matches!(kind, "no-connect" | "sheet-pin")
    {
        let key = format!("net:{net}");
        return Some(GroupIdentity {
            bucket: key.clone(),
            id_identity: key,
            category: "nets".to_owned(),
            label: net.to_owned(),
            part_mpn: None,
        });
    }
    if category != "nets"
        && let Some(reference) = non_empty_str(change.get("reference"))
        && (kind == "symbol" || matches!(category, "components" | "symbols"))
    {
        return Some(component_identity(
            change,
            reference,
            category,
            parts,
            exact.to_owned(),
        ));
    }
    let change_kind = change.get("kind").and_then(Value::as_str);
    if is_schematic_wiring(kind)
        && non_empty_str(change.get("net")).is_none()
        && matches!(change_kind, Some("added" | "removed"))
    {
        let key = format!("wiring:{page}");
        return Some(GroupIdentity {
            bucket: key.clone(),
            id_identity: key,
            category: "nets".to_owned(),
            label: "Wiring changes".to_owned(),
            part_mpn: None,
        });
    }
    if kind == "no-connect" && change_kind != Some("changed") {
        let key = format!("no-connect:{page}");
        return Some(GroupIdentity {
            bucket: key.clone(),
            id_identity: key,
            category: "nets".to_owned(),
            label: "No-connect markers".to_owned(),
            part_mpn: None,
        });
    }
    if kind == "sheet-pin" {
        let key = format!("sheet-pins:{page}");
        return Some(GroupIdentity {
            bucket: key.clone(),
            id_identity: key,
            category: "sheets".to_owned(),
            label: "Hierarchical sheet pins".to_owned(),
            part_mpn: None,
        });
    }
    None
}

fn pcb_copper_identity(change: &Map<String, Value>, ctx: &GroupingContext<'_>) -> GroupIdentity {
    let canonical = canonical_net_name(change, &ctx.net_aliases);
    let current = text(change.get("net")).trim().to_owned();
    let owned_rename = canonical
        .as_deref()
        .and_then(|c| ctx.derived_net_renames.get(c))
        .or_else(|| {
            if current.is_empty() {
                None
            } else {
                ctx.derived_net_renames.get(&current)
            }
        });
    if let Some((old, new)) = owned_rename {
        return net_rename_identity(old, new);
    }
    let net = canonical.as_deref().unwrap_or("Unconnected copper");
    let label = match canonical.as_deref() {
        Some(c) if !current.is_empty() && current != c => format!("{c} → {current} routing"),
        Some(c) => format!("{c} routing"),
        None => net.to_owned(),
    };
    GroupIdentity {
        bucket: format!("copper:{net}"),
        id_identity: format!("net:{net}"),
        category: "nets".to_owned(),
        label,
        part_mpn: None,
    }
}

fn pcb_graphics_identity(change: &Map<String, Value>, kind: &str, category: &str) -> GroupIdentity {
    let layers = union_layers(change);
    let layer = if layers.is_empty() {
        "Documentation".to_owned()
    } else {
        layers.join(", ")
    };
    let folded_layer = layer.to_lowercase();
    if folded_layer.contains("edge.cuts") {
        return GroupIdentity {
            bucket: "board-outline".to_owned(),
            id_identity: "board-outline".to_owned(),
            category: category.to_owned(),
            label: "Board outline".to_owned(),
            part_mpn: None,
        };
    }
    let has_text = fields_map(change).is_some_and(|f| f.keys().any(|k| k.to_lowercase() == "text"));
    if (folded_layer.contains(".fab") || matches!(folded_layer.as_str(), "f.fab" | "b.fab"))
        && has_text
    {
        return GroupIdentity {
            bucket: "fabrication-notes".to_owned(),
            id_identity: "fabrication-notes".to_owned(),
            category: category.to_owned(),
            label: "Fabrication notes".to_owned(),
            part_mpn: None,
        };
    }
    let readable_kind = kind.replace(['-', '_'], " ");
    let key = format!("graphics:{layer}:{kind}");
    GroupIdentity {
        bucket: key.clone(),
        id_identity: key,
        category: category.to_owned(),
        label: format!("{layer} {readable_kind}"),
        part_mpn: None,
    }
}

fn pcb_identity(
    change: &Map<String, Value>,
    kind: &str,
    category: &str,
    exact: &str,
    ctx: &GroupingContext<'_>,
) -> Option<GroupIdentity> {
    if let Some(reference) = reference_for(change) {
        if kind == "footprint" || category == "components" {
            return Some(component_identity(
                change,
                &reference,
                "components",
                &ctx.parts,
                exact.to_owned(),
            ));
        }
        if is_pcb_component_child(kind) {
            return Some(component_identity(
                change,
                &reference,
                category,
                &ctx.parts,
                format!("component:{reference}"),
            ));
        }
    }
    if category == "zones" {
        let joined = union_layers(change).join(", ");
        let layer = if !joined.is_empty() {
            Some(joined)
        } else {
            non_empty_str(side_map(change, "head").and_then(|s| s.get("layer")))
                .or_else(|| non_empty_str(side_map(change, "base").and_then(|s| s.get("layer"))))
                .map(str::to_owned)
        };
        let net_trimmed = text(change.get("net")).trim().to_owned();
        let zone_name = if net_trimmed.is_empty() {
            "Unconnected"
        } else {
            net_trimmed.as_str()
        };
        let label = match layer {
            Some(l) => format!("{zone_name} zone · {l}"),
            None => format!("{zone_name} zone"),
        };
        return Some(GroupIdentity {
            bucket: format!("zone:{exact}"),
            id_identity: exact.to_owned(),
            category: category.to_owned(),
            label,
            part_mpn: None,
        });
    }
    if is_pcb_copper(kind) {
        return Some(pcb_copper_identity(change, ctx));
    }
    if category == "graphics" {
        return Some(pcb_graphics_identity(change, kind, category));
    }
    None
}

fn identity_for(change: &Map<String, Value>, ctx: &GroupingContext<'_>) -> GroupIdentity {
    let kind = object_kind(change);
    let page = page_for_str(change);
    let category = semantic_category(change);
    let exact = exact_identity(change);

    if category == "rules" {
        return rule_identity(change, &kind, &category, exact);
    }
    if let Some(derived) = change.get("derivedFrom").and_then(Value::as_object)
        && derived.get("kind").and_then(Value::as_str) == Some("net-rename")
    {
        return net_rename_identity(&text(derived.get("old")), &text(derived.get("new")));
    }
    if is_same_page_layout_only(change) {
        let key = format!("layout:{page}");
        return GroupIdentity {
            bucket: key.clone(),
            id_identity: key,
            category: "graphics".to_owned(),
            label: "Layout-only changes".to_owned(),
            part_mpn: None,
        };
    }

    let domain = change.get("domain").and_then(Value::as_str);
    if domain == Some("schematic")
        && let Some(id) = schematic_identity(change, &kind, page, &category, &exact, &ctx.parts)
    {
        return id;
    }
    if domain == Some("pcb")
        && let Some(id) = pcb_identity(change, &kind, &category, &exact, ctx)
    {
        return id;
    }

    let label = reference_for(change)
        .or_else(|| {
            change
                .get("net")
                .filter(|v| !v.is_null())
                .map(|v| text(Some(v)))
        })
        .or_else(|| {
            change
                .get("label")
                .filter(|v| !v.is_null())
                .map(|v| text(Some(v)))
        })
        .unwrap_or_default();
    GroupIdentity {
        bucket: format!("exact:{exact}"),
        id_identity: exact,
        category,
        label,
        part_mpn: None,
    }
}

fn merged_kind(changes: &[Cow<'_, Map<String, Value>>]) -> String {
    let mut unique: HashSet<&str> = HashSet::new();
    for change in changes {
        if let Some(k) = change.get("kind").and_then(Value::as_str) {
            unique.insert(k);
        }
    }
    if unique.len() == 1 {
        unique.into_iter().next().unwrap_or("changed").to_owned()
    } else {
        "changed".to_owned()
    }
}

fn collision_key(group: &InternalGroup<'_>) -> String {
    format!("{}:{}", group.kind, group.label)
}

fn count_collisions(groups: &[InternalGroup<'_>]) -> HashMap<String, usize> {
    let mut counts = HashMap::new();
    for group in groups {
        *counts.entry(collision_key(group)).or_insert(0) += 1;
    }
    counts
}

fn is_scalar_or_null(value: &Value) -> bool {
    matches!(
        value,
        Value::Null | Value::String(_) | Value::Number(_) | Value::Bool(_)
    )
}

fn disambiguate_labels(groups: &mut [InternalGroup<'_>]) {
    let mpn_counts = count_collisions(groups);
    for group in groups.iter_mut() {
        let Some(mpn) = group.part_mpn.as_deref() else {
            continue;
        };
        if mpn_counts.get(&collision_key(group)).copied().unwrap_or(0) >= 2 {
            group.label = format!("{} ({mpn})", group.label);
        }
    }

    let qualified_counts = count_collisions(groups);
    for group in groups.iter_mut() {
        if qualified_counts
            .get(&collision_key(group))
            .copied()
            .unwrap_or(0)
            < 2
        {
            continue;
        }
        let deltas = property_deltas(&group.changes);
        let picked = if group.kind == "changed" {
            deltas
                .iter()
                .find(|d| {
                    matches!(
                        d.label.to_lowercase().as_str(),
                        "position" | "priority" | "layer" | "net"
                    )
                })
                .or_else(|| {
                    deltas.iter().find(|d| {
                        is_scalar_or_null(&d.old_value)
                            && is_scalar_or_null(&d.new_value)
                            && !text(Some(&d.old_value)).contains("${")
                            && !text(Some(&d.new_value)).contains("${")
                    })
                })
        } else {
            None
        };
        if let Some(delta) = picked {
            group.label = format!(
                "{} · {} {}→{}",
                group.label,
                delta.verb,
                format_value(&delta.old_value),
                format_value(&delta.new_value),
            );
            continue;
        }
        if let Some(first) = group.changes.first()
            && let Some(point) = change_position(first)
        {
            let (x, y) = point_mm(point);
            group.label = format!("{} · at {}, {}", group.label, coordinate(x), coordinate(y),);
        }
    }

    let mut remaining: HashMap<String, Vec<usize>> = HashMap::new();
    for (idx, group) in groups.iter().enumerate() {
        remaining.entry(collision_key(group)).or_default().push(idx);
    }
    for indices in remaining.values() {
        if indices.len() < 2 {
            continue;
        }
        for (pos, &idx) in indices.iter().enumerate() {
            groups[idx].label = format!("{} · item {}", groups[idx].label, pos + 1);
        }
    }
}

fn compare_groups(left: &InternalGroup<'_>, right: &InternalGroup<'_>) -> Ordering {
    if left.classification != right.classification {
        return if left.classification == "primary" {
            Ordering::Less
        } else {
            Ordering::Greater
        };
    }
    let cat_cmp = category_order(&left.category).cmp(&category_order(&right.category));
    if cat_cmp != Ordering::Equal {
        return cat_cmp;
    }
    locale_compare(&left.label, &right.label)
}

/// Group prepared changes into ordered review rows, matching `group_changes`.
pub(crate) fn group_changes<'a>(
    changes: Vec<Cow<'a, Map<String, Value>>>,
    ctx: &GroupingContext<'_>,
) -> Vec<InternalGroup<'a>> {
    let mut bucket_index: HashMap<String, usize> = HashMap::new();
    let mut groups: Vec<InternalGroup<'a>> = Vec::new();

    for change in changes {
        let identity = identity_for(&change, ctx);
        let domain = text(change.get("domain"));
        let key = format!("{domain}:{}:{}", identity.category, identity.bucket);
        if let Some(&idx) = bucket_index.get(&key) {
            if change.get("classification").and_then(Value::as_str) != Some("secondary") {
                groups[idx].classification = "primary".to_owned();
            }
            groups[idx].changes.push(change);
            continue;
        }
        let group_id = format!("{domain}:{}:{}", identity.category, identity.id_identity);
        let classification = change
            .get("classification")
            .and_then(Value::as_str)
            .unwrap_or("primary")
            .to_owned();
        let kind = text(change.get("kind"));
        bucket_index.insert(key, groups.len());
        groups.push(InternalGroup {
            id: group_id,
            category: identity.category,
            kind,
            label: identity.label,
            classification,
            changes: vec![change],
            part_mpn: identity.part_mpn,
        });
    }

    for group in &mut groups {
        group.kind = merged_kind(&group.changes);
    }

    disambiguate_labels(&mut groups);
    groups.sort_by(compare_groups);
    groups
}
