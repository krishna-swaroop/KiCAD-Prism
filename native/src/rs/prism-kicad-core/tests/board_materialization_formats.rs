//! Boards read as older KiCad versions wrote them. Prism upgrades its sources
//! first; users of `kicad-prism-geometry` do not (ADR amendment G).

use prism_kicad_contracts::generated::materialization_request::MaterializationRequestA0;
use prism_kicad_core::board_materialization::materialize_board;
use serde_json::{Value, json};
use std::path::Path;

fn materialize(fixture: &str, version: &str) -> Value {
    let path = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../../../fixtures/release-studio")
        .join(fixture);
    let source = std::fs::read_to_string(&path).expect("fixture");
    assert!(
        source.contains(&format!("(version {version})")),
        "{fixture}"
    );
    let request: MaterializationRequestA0 = serde_json::from_value(json!({
        "type": "kicad_monkey.materialization.request",
        "version": "a0",
        "products": ["copper", "holes", "dielectric", "silkscreen"],
        "tile_size_nm": 1_000_000_000,
        "max_source_bytes": "1073741824",
        "max_operations": 1_000_000,
        "max_points": 100_000_000
    }))
    .expect("request decodes");
    let document = materialize_board(&source, &request).expect("materializes");
    serde_json::to_value(&document).expect("serialize")
}

fn count(document: &Value, source_kind: &str) -> usize {
    let binding = document["binding"].as_array().expect("binding");
    binding
        .iter()
        .filter(|entry| entry["source_kind"] == source_kind)
        .count()
}

fn has_diagnostic(document: &Value, code: &str) -> bool {
    let diagnostics = document["diagnostics"].as_array().expect("diagnostics");
    diagnostics.iter().any(|entry| entry["code"] == code)
}

#[test]
fn a_kicad_7_board_keeps_all_its_text() {
    let document = materialize("cynthion/cynthion.kicad_pcb", "20221018");
    assert!(!has_diagnostic(&document, "text_not_plotted"));
    assert!(count(&document, "board_text") > 0);
}

#[test]
fn a_kicad_9_board_keeps_all_its_text() {
    let document = materialize("usb-pd/USB-PD-Trigger-Board.kicad_pcb", "20241229");
    assert!(!has_diagnostic(&document, "text_not_plotted"));
    assert!(count(&document, "footprint_text") > 0);
}
