//! Complete analytic materialization of the board, its pack, and the
//! saved-versus-refilled zone-fill comparison. Moved from a1 (sim:
//! `src/prism-bundle/src/materialize.rs`); the operation bound now comes from
//! `max-materialization-operations` (cli-spec.md §7.2) and failures are the
//! content outcome `materialization-failed` (bundle-format.md §3.2).

use prism_kicad_contracts::generated::materialization_document::{
    BindingSourceKind, MaterialOperation, MaterializationDocumentA1, SurfaceMaterial,
    SurfaceOperation,
};
use prism_kicad_contracts::generated::materialization_request::MaterializationRequestA0;
use prism_kicad_core::board_materialization::{copper_zone_fill_operations, materialize_project};
use prism_kicad_materialization_pack::{PackLimits, PackReader, encode_pack};
use std::collections::{BTreeMap, HashSet};

/// How a failure caused by `max-materialization-operations` begins: the
/// core's `MaterializationError` code. Such a failure is a limit (exit 4),
/// never the recorded `materialization-failed`.
pub const OPERATION_LIMIT: &str = "too_many_operations";

/// Default tile edge: 10 mm, in nanometres.
pub const DEFAULT_TILE_SIZE_NM: i64 = 10_000_000;

/// Every product the materializer knows; a bundle always holds all of them.
const ALL_PRODUCTS: [&str; 7] = [
    "components",
    "copper",
    "dielectric",
    "holes",
    "paste",
    "silkscreen",
    "solder_mask",
];

fn request(
    products: &[&str],
    tile_size_nm: i64,
    max_operations: u32,
) -> Result<MaterializationRequestA0, String> {
    let value = serde_json::json!({
        "type": "kicad_monkey.materialization.request",
        "version": "a0",
        "products": products,
        "tile_size_nm": tile_size_nm,
        "max_source_bytes": "4294967296",
        "max_operations": max_operations,
        "max_points": u32::MAX,
    });
    serde_json::from_value(value).map_err(|error| error.to_string())
}

fn materialize(
    board: &str,
    project: &str,
    products: &[&str],
    tile_size_nm: i64,
    max_operations: u32,
) -> Result<MaterializationDocumentA1, String> {
    let request = request(products, tile_size_nm, max_operations)?;
    materialize_project(board, Some(project), &request).map_err(|error| error.to_string())
}

/// The complete materialization and its bundle member.
#[derive(Debug)]
pub struct Materialized {
    /// Header document as re-read from the pack: stack, nets, net classes,
    /// diff pairs, components, binding, and chunk directory; no operations.
    pub header: MaterializationDocumentA1,
    /// Canonical packed encoding (`materialization/board.kmpack`).
    pub pack: Vec<u8>,
    /// Number of operations.
    pub operation_count: usize,
}

/// Materialize every product of `board`, encode the pack, and re-open it
/// so the bundle carries exactly what readers will see.
pub fn materialize_complete(
    board: &str,
    project: &str,
    tile_size_nm: i64,
    max_operations: u32,
) -> Result<Materialized, String> {
    let (materialized, _) =
        materialize_and_compare(board, None, project, tile_size_nm, max_operations)?;
    Ok(materialized)
}

/// Materialize every product of `board`, optionally comparing its copper zone
/// fills against `saved` in parallel without re-materializing `board`.
pub fn materialize_and_compare(
    board: &str,
    saved: Option<&str>,
    project: &str,
    tile_size_nm: i64,
    max_operations: u32,
) -> Result<(Materialized, Option<FillComparison>), String> {
    let (document_result, saved_result) = std::thread::scope(|scope| {
        let saved_handle = saved.map(|saved_board| {
            scope.spawn(move || {
                let operations = copper_zone_fill_operations(saved_board, max_operations)
                    .map_err(|error| error.to_string())?;
                fill_signatures_from_surfaces(&operations)
            })
        });
        let document_result =
            materialize(board, project, &ALL_PRODUCTS, tile_size_nm, max_operations);
        let saved_result = saved_handle.map(|handle| {
            handle
                .join()
                .unwrap_or_else(|panic| std::panic::resume_unwind(panic))
        });
        (document_result, saved_result)
    });
    let document = document_result?;
    let operation_count = document.operations.len();
    let (pack_result, refilled_sigs) = std::thread::scope(|scope| {
        let sigs_handle = saved_result.is_some().then(|| {
            let doc = &document;
            scope.spawn(move || fill_signatures(doc))
        });
        let pack_result =
            encode_pack(&document).map_err(|error| format!("the pack does not encode: {error}"));
        let refilled_sigs = sigs_handle.map(|handle| {
            handle
                .join()
                .unwrap_or_else(|panic| std::panic::resume_unwind(panic))
        });
        (pack_result, refilled_sigs)
    });
    let pack = pack_result?;
    drop(document);
    let comparison = match (saved_result, refilled_sigs) {
        (Some(saved_sigs), Some(refilled_sigs)) => {
            Some(compare_signatures(&saved_sigs?, &refilled_sigs?))
        }
        _ => None,
    };
    let header = PackReader::open(&pack, PackLimits::default())
        .map_err(|error| format!("the pack does not re-open: {error}"))?
        .header()
        .clone();
    Ok((
        Materialized {
            header,
            pack,
            operation_count,
        },
        comparison,
    ))
}

/// How the saved fills compare with a fresh refill.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct FillComparison {
    /// Zone-fill operations materialized from the saved board.
    pub saved_operations: usize,
    /// Zone-fill operations materialized from the refilled board.
    pub refilled_operations: usize,
    /// Operations present in one and not the other (multiset difference).
    pub differing_operations: usize,
    /// Saved operations with no identical operation in the refill: the part
    /// of `differing_operations` a reader can relate to `saved_operations`.
    /// The `stale-saved-fills` warning should report this instead, but its
    /// text is part of the pinned bundle bytes, so the change waits for the
    /// next generator id.
    pub stale_saved_operations: usize,
}

impl FillComparison {
    /// True when the saved fills equal the refilled ones.
    #[must_use]
    pub fn matches(&self) -> bool {
        self.differing_operations == 0
    }
}

fn surface_signature(surface: &SurfaceOperation) -> Result<String, String> {
    serde_json::to_string(&(
        &surface.slice_key,
        &surface.net_key,
        &surface.action,
        &surface.affine,
        &surface.shape,
    ))
    .map_err(|error| error.to_string())
}

fn fill_signatures_from_surfaces(
    operations: &[SurfaceOperation],
) -> Result<BTreeMap<String, usize>, String> {
    let mut signatures = BTreeMap::new();
    for surface in operations {
        let key = surface_signature(surface)?;
        *signatures.entry(key).or_insert(0) += 1;
    }
    Ok(signatures)
}

/// Canonical text of each copper zone-fill operation, counted.
fn fill_signatures(
    document: &MaterializationDocumentA1,
) -> Result<BTreeMap<String, usize>, String> {
    let fills: HashSet<u32> = document
        .binding
        .iter()
        .filter(|entry| entry.source_kind == BindingSourceKind::ZoneFill)
        .map(|entry| entry.operation_index)
        .collect();
    let mut signatures = BTreeMap::new();
    for operation in &document.operations {
        if let MaterialOperation::SurfaceOperation(surface) = operation
            && surface.material == SurfaceMaterial::Copper
            && fills.contains(&surface.index)
        {
            let key = surface_signature(surface)?;
            *signatures.entry(key).or_insert(0) += 1;
        }
    }
    Ok(signatures)
}

/// Compare the copper zone fills of the saved and refilled boards, after
/// materialization, so file formatting and format upgrades do not count.
pub fn compare_fills(
    saved: &str,
    refilled: &str,
    _project: &str,
    max_operations: u32,
) -> Result<FillComparison, String> {
    let (saved_sigs, refilled_sigs) = std::thread::scope(|scope| {
        let saved_handle = scope.spawn(|| {
            let operations = copper_zone_fill_operations(saved, max_operations)
                .map_err(|error| error.to_string())?;
            fill_signatures_from_surfaces(&operations)
        });
        let refilled_sigs = copper_zone_fill_operations(refilled, max_operations)
            .map_err(|error| error.to_string())
            .and_then(|operations| fill_signatures_from_surfaces(&operations));
        let saved_sigs = saved_handle
            .join()
            .unwrap_or_else(|panic| std::panic::resume_unwind(panic));
        (saved_sigs, refilled_sigs)
    });
    Ok(compare_signatures(&saved_sigs?, &refilled_sigs?))
}

/// Count how two multisets of fill signatures differ.
fn compare_signatures(
    saved: &BTreeMap<String, usize>,
    refilled: &BTreeMap<String, usize>,
) -> FillComparison {
    let stale_saved = saved
        .iter()
        .map(|(key, count)| count.saturating_sub(refilled.get(key).copied().unwrap_or(0)))
        .sum();
    let differing = saved
        .iter()
        .map(|(key, count)| count.abs_diff(refilled.get(key).copied().unwrap_or(0)))
        .chain(
            refilled
                .iter()
                .filter(|(key, _)| !saved.contains_key(*key))
                .map(|(_, count)| *count),
        )
        .sum();
    FillComparison {
        saved_operations: saved.values().sum(),
        refilled_operations: refilled.values().sum(),
        differing_operations: differing,
        stale_saved_operations: stale_saved,
    }
}

#[cfg(test)]
mod fill_comparison_tests {
    use super::*;

    fn signatures(keys: &[&str]) -> BTreeMap<String, usize> {
        let mut map = BTreeMap::new();
        for key in keys {
            *map.entry((*key).to_owned()).or_insert(0) += 1;
        }
        map
    }

    #[test]
    fn stale_saved_counts_only_the_saved_side() {
        // 13 saved, 13 refilled, one shared: 12 stale on each side.
        let saved_keys: Vec<String> = (0..12).map(|i| format!("old{i}")).collect();
        let refilled_keys: Vec<String> = (0..12).map(|i| format!("new{i}")).collect();
        let mut saved: Vec<&str> = saved_keys.iter().map(String::as_str).collect();
        let mut refilled: Vec<&str> = refilled_keys.iter().map(String::as_str).collect();
        saved.push("same");
        refilled.push("same");

        let comparison = compare_signatures(&signatures(&saved), &signatures(&refilled));
        assert_eq!(comparison.saved_operations, 13);
        assert_eq!(comparison.refilled_operations, 13);
        assert_eq!(comparison.differing_operations, 24);
        assert_eq!(comparison.stale_saved_operations, 12);
        assert!(!comparison.matches());
    }

    #[test]
    fn duplicate_signatures_are_counted_as_a_multiset() {
        let comparison =
            compare_signatures(&signatures(&["a", "a", "b"]), &signatures(&["a", "b", "b"]));
        assert_eq!(comparison.differing_operations, 2);
        assert_eq!(comparison.stale_saved_operations, 1);
    }
}
