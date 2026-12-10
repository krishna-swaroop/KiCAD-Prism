//! Consolidated wasm-bindgen integration tests for `prism-kicad-wasm`.

use prism_kicad_wasm::{
    edit_symbol_library_boolean, plot_footprint_ir, read_symbol_library,
};
use serde_json::Value;
use wasm_bindgen_test::wasm_bindgen_test;

#[wasm_bindgen_test]
fn wasm_custom_geometry_point_limit_fails_without_partial_output() {
    let source = br#"(footprint "Custom"
      (pad "1" smd custom (at 0 0) (size 1 1) (layers "F.Cu")
        (primitives
          (gr_poly (pts (xy 0 0) (xy 1 0) (xy 0 1)) (fill yes)))))"#;
    let request = br#"{"type":"kicad_monkey.footprint_plot.request","version":"a0","max_source_bytes":"4096","max_output_bytes":"4096","max_depth":32,"max_metadata_forms":32,"max_text_carriers":32,"max_text_bytes":"4096","max_operations":8,"max_points":2}"#;
    let output = plot_footprint_ir(source, request).expect("structured point-limit result");
    let metadata: Value =
        serde_json::from_slice(&output.result_json()).expect("result metadata JSON");
    assert_eq!(metadata["diagnostics"][0]["code"], "resource_limit");
    assert!(
        metadata["diagnostics"][0]["message"]
            .as_str()
            .expect("message")
            .contains("max_points")
    );
    assert_eq!(metadata["total_operations"], 0);
    assert!(output.take_output_bytes().is_empty());
}

#[wasm_bindgen_test]
fn wasm_symbol_library_read_and_semantic_write_are_byte_oriented() {
    let source: &[u8] = br#"(kicad_symbol_lib
  (symbol "Base" (in_bom yes) (on_board no)
    (symbol "Base_1_1" (pin input line (at 0 0 0))))
  (symbol "Derived" (extends "Base") (future_extension "keep")))"#;
    let read_request: &[u8] = br#"{"type":"kicad_monkey.symbol_library_read.request","version":"a0","max_source_bytes":"4096","max_depth":32,"max_symbols":10,"max_metadata_forms":20,"max_subsymbols":10,"max_pins":10}"#;
    let edit_request: &[u8] = br#"{"type":"kicad_monkey.symbol_library_edit.request","version":"a0","symbol_name":"Derived","field":"in_bom","value":false,"max_source_bytes":"4096","max_output_bytes":"4096","max_depth":32,"max_symbols":10,"max_metadata_forms":20,"max_subsymbols":10,"max_pins":10}"#;

    let result: Value = serde_json::from_slice(
        &read_symbol_library(source, read_request).expect("WASM symbol read"),
    )
    .expect("result JSON");
    assert_eq!(result["diagnostics"], serde_json::json!([]));
    assert_eq!(result["symbols"][0]["pin_count"], 1);
    assert_eq!(result["symbols"][1]["extends"], "Base");

    let output =
        edit_symbol_library_boolean(source, edit_request).expect("WASM symbol edit operation");
    let metadata: Value =
        serde_json::from_slice(&output.result_json()).expect("edit metadata JSON");
    let edited = String::from_utf8(output.take_output_bytes()).expect("edited UTF-8");
    assert_eq!(metadata["changed"], true);
    assert!(edited.contains("(in_bom no)"));
    assert!(edited.contains("(future_extension \"keep\")"));

    let second = edit_symbol_library_boolean(edited.as_bytes(), edit_request)
        .expect("stable WASM second write");
    let second_metadata: Value =
        serde_json::from_slice(&second.result_json()).expect("second metadata JSON");
    assert_eq!(second_metadata["changed"], false);
    assert_eq!(second.take_output_bytes(), edited.as_bytes());
}

#[cfg(feature = "materialize")]
#[wasm_bindgen_test]
fn a_board_materializes_packs_opens_and_lowers_in_wasm() {
    use prism_kicad_wasm::materialization::{AnalyticPack, lower, materialize_board_pack};

    const BOARD: &str = r#"(kicad_pcb
  (version 20241229)
  (generator pcbnew)
  (general (thickness 1.6))
  (layers (0 "F.Cu" signal) (31 "B.Cu" signal) (44 "Edge.Cuts" user))
  (net 0 "")
  (net 1 "GND")
  (gr_rect (start 0 0) (end 20 10) (stroke (width 0.1) (type solid)) (layer "Edge.Cuts"))
  (segment (start 2 2) (end 12 2) (width 0.5) (layer "F.Cu") (net 1) (uuid t1))
  (via (at 15 5) (size 0.8) (drill 0.4) (layers "F.Cu" "B.Cu") (net 1) (uuid v1))
)
"#;
    const REQUEST: &str = r#"{"type":"kicad_monkey.materialization.request","version":"a0",
  "products":["copper","holes"],"tile_size_nm":10000000,"max_source_bytes":"1048576",
  "max_operations":1000,"max_points":10000}"#;

    let bytes = materialize_board_pack(BOARD, None, REQUEST).unwrap_or_default();
    assert!(bytes.starts_with(b"KMMATPK\0"));
    let pack = AnalyticPack::open(bytes).unwrap_or_else(|error| panic!("{error}"));
    let front = pack
        .lower("copper.front", 1_000.0)
        .unwrap_or_else(|error| panic!("{error}"));
    assert_eq!(front.shapes.len(), 3 * lower::SHAPE_WORDS);
    assert_eq!(front.subtract_shapes, 1);
    assert!(pack.header_without_binding().binding.is_empty());
}
