//! Emergent corridor bundling & EMC co-routing checks across shared 3D pathways.
//!
//! Any harness bundle whose routed or suggested polyline passes within `CORRIDOR_TOLERANCE_MM`
//! of a pathway segment is grouped into that corridor, producing a combined packed OD estimate
//! and raising `harness.emc-corouting` warnings when incompatible EMC classes share a trunk.

use std::collections::{BTreeMap, BTreeSet};

use crate::document::Pathway;
use crate::out::{ConnectionOut, CorridorOut, HarnessOut, Severity};
use crate::pose::{Vec3, dist, dot, sub};

use super::findings::Findings;

/// Maximum distance (mm) from a pathway segment for a bundle to belong to that corridor.
const CORRIDOR_TOLERANCE_MM: f64 = 8.0;
/// Fallback bundle diameter (mm) when a bundle has no packed section yet.
const DEFAULT_BUNDLE_OD_MM: f64 = 3.0;
/// Multi-bundle conduit packing factor (IPC/aerospace standard fill overhead).
const PACK_FACTOR: f64 = 1.15;

fn point_to_segment_dist(p: Vec3, a: Vec3, b: Vec3) -> f64 {
    let ab = sub(b, a);
    let len2 = dot(ab, ab);
    if len2 <= 1e-12 {
        return dist(p, a);
    }
    let t = (dot(sub(p, a), ab) / len2).clamp(0.0, 1.0);
    let proj = [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t];
    dist(p, proj)
}

fn polyline_uses_pathway(bundle_pts: &[Vec3], pathway_pts: &[Vec3]) -> bool {
    if bundle_pts.len() < 2 || pathway_pts.len() < 2 {
        return false;
    }
    // Check interior waypoints and segment midpoints so even 2-point bundles crossing a trunk match.
    let mut near_samples = 0usize;
    for w in bundle_pts.windows(2) {
        let mid = [
            (w[0][0] + w[1][0]) * 0.5,
            (w[0][1] + w[1][1]) * 0.5,
            (w[0][2] + w[1][2]) * 0.5,
        ];
        let hit = pathway_pts
            .windows(2)
            .any(|pw| point_to_segment_dist(mid, pw[0], pw[1]) <= CORRIDOR_TOLERANCE_MM);
        if hit {
            near_samples += 1;
        }
    }
    let vertex_hits = bundle_pts
        .iter()
        .skip(1)
        .take(bundle_pts.len().saturating_sub(2))
        .filter(|&&pt| {
            pathway_pts
                .windows(2)
                .any(|pw| point_to_segment_dist(pt, pw[0], pw[1]) <= CORRIDOR_TOLERANCE_MM)
        })
        .count();
    near_samples > 0 || vertex_hits > 0
}

fn harness_emc_map(connections: &[ConnectionOut]) -> BTreeMap<&str, BTreeSet<String>> {
    let mut map: BTreeMap<&str, BTreeSet<String>> = BTreeMap::new();
    for conn in connections.iter().filter(|c| c.kind == "logical") {
        let Some(emc) = conn
            .requirements
            .as_ref()
            .and_then(|r| r.emc_class.as_deref())
            .filter(|s| !s.is_empty())
        else {
            continue;
        };
        let Some(alloc) = conn.allocation.as_ref() else {
            continue;
        };
        for hid in &alloc.harness_ids {
            map.entry(hid.as_str()).or_default().insert(emc.to_owned());
        }
    }
    map
}

fn emc_conflict(classes: &BTreeSet<String>) -> Option<String> {
    if classes.len() < 2 {
        return None;
    }
    let has = |needle: &str| classes.iter().any(|c| c.eq_ignore_ascii_case(needle));
    if has("Pyro") {
        return Some(
            "Pyro circuits must not share a routing corridor with other EMC classes".to_owned(),
        );
    }
    if has("Power") && has("RF") {
        return Some(
            "Power and RF bundles share this corridor (segregate or add braided shielding)"
                .to_owned(),
        );
    }
    if has("Power") && has("Analog") {
        return Some("Power and sensitive Analog bundles share this corridor".to_owned());
    }
    None
}

fn bundle_polyline(bundle: &crate::out::BundleOut) -> Vec<Vec3> {
    let Some(pts) = bundle.points_mm.as_ref() else {
        return Vec::new();
    };
    if let Some(sugg) = bundle.suggested_mm.as_ref()
        && pts.len() >= 2
    {
        let mut full = Vec::with_capacity(sugg.len() + 2);
        full.push(pts[0]);
        full.extend_from_slice(sugg);
        full.push(*pts.last().unwrap());
        return full;
    }
    pts.clone()
}

fn round1(v: f64) -> f64 {
    (v * 10.0).round() / 10.0
}

fn corridor_for_pathway(
    pathway: &Pathway,
    harnesses: &[HarnessOut],
    emc_by_harness: &BTreeMap<&str, BTreeSet<String>>,
    findings: &mut Findings<'_>,
) -> CorridorOut {
    let p_pts: Vec<Vec3> = pathway.points.iter().map(|p| p.xyz()).collect();
    let mut bundle_ids = Vec::new();
    let mut od_sq_sum = 0.0_f64;
    let mut emc_classes = BTreeSet::new();
    for h in harnesses {
        let mut harness_matched = false;
        for b in &h.bundles {
            if !polyline_uses_pathway(&bundle_polyline(b), &p_pts) {
                continue;
            }
            harness_matched = true;
            bundle_ids.push(format!("{}/{}", h.id, b.id));
            let od = b
                .section
                .as_ref()
                .map(|s| s.packed_mm)
                .filter(|d| *d > 0.0)
                .unwrap_or(DEFAULT_BUNDLE_OD_MM);
            od_sq_sum += od * od;
        }
        if harness_matched && let Some(classes) = emc_by_harness.get(h.id.as_str()) {
            emc_classes.extend(classes.iter().cloned());
        }
    }
    let combined_od_mm = match bundle_ids.len() {
        0 => 0.0,
        1 => round1(od_sq_sum.sqrt()),
        _ => round1(PACK_FACTOR * od_sq_sum.sqrt()),
    };
    let conflict = emc_conflict(&emc_classes);
    if let Some(reason) = conflict.as_ref() {
        let mut items = vec![pathway.id.clone()];
        items.extend(bundle_ids.iter().cloned());
        findings.add(
            "harness.emc-corouting",
            Severity::Warning,
            &pathway.id,
            format!("Corridor {}: {reason}", pathway.name),
            items,
        );
    }
    CorridorOut {
        pathway_id: pathway.id.clone(),
        name: pathway.name.clone(),
        bundle_ids,
        combined_od_mm,
        emc_classes: emc_classes.into_iter().collect(),
        emc_conflict: conflict,
    }
}

/// Derive emergent shared corridors along authored pathways and emit EMC co-routing warnings.
pub(crate) fn derive_corridors(
    pathways: &[Pathway],
    harnesses: &[HarnessOut],
    connections: &[ConnectionOut],
    findings: &mut Findings<'_>,
) -> Vec<CorridorOut> {
    if pathways.is_empty() {
        return Vec::new();
    }
    let emc_by_harness = harness_emc_map(connections);
    pathways
        .iter()
        .map(|p| corridor_for_pathway(p, harnesses, &emc_by_harness, findings))
        .collect()
}
