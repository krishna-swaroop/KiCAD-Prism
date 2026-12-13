//! A pad whose `(drill …)` holds only an `(offset …)`: KiCad moves the pad
//! shape by the offset and drills nothing.

use prism_kicad_contracts::generated::materialization_request::MaterializationRequestA0;
use prism_kicad_contracts::materialization_contract::validate_materialization_document;
use prism_kicad_core::board_materialization::materialize_board;
use serde_json::{Value, json};

const BOARD: &str = r#"(kicad_pcb
  (version 20241229)
  (generator pcbnew)
  (general (thickness 1.6))
  (layers (0 "F.Cu" signal) (31 "B.Cu" signal) (35 "F.Paste" user) (39 "F.Mask" user)
    (44 "Edge.Cuts" user))
  (net 0 "")
  (gr_rect (start 0 0) (end 80 60) (stroke (width 0.05) (type solid)) (layer "Edge.Cuts"))
  (footprint "Demo:Flat"
    (layer "F.Cu")
    (at 30 40)
    (pad "1" smd rect (at 2 0) (size 1 1) (drill (offset 1 0.5))
      (layers "F.Cu" "F.Mask" "F.Paste") (uuid pad-flat)))
  (footprint "Demo:Turned"
    (layer "F.Cu")
    (at 50 40 90)
    (pad "1" smd rect (at 2 0 90) (size 1 1) (drill (offset 1 0.5))
      (layers "F.Cu" "F.Mask" "F.Paste") (uuid pad-turned)))
)
"#;

fn materialize() -> Value {
    let request: MaterializationRequestA0 = serde_json::from_value(json!({
        "type": "kicad_monkey.materialization.request",
        "version": "a0",
        "products": ["copper", "holes", "paste", "solder_mask"],
        "slice_keys": [],
        "tile_size_nm": 10_000_000,
        "max_source_bytes": "1048576",
        "max_operations": 1_000_000,
        "max_points": 10_000_000
    }))
    .expect("request decodes");
    let document = materialize_board(BOARD, &request).expect("materializes");
    validate_materialization_document(&document).expect("valid");
    serde_json::to_value(&document).expect("serialize")
}

/// The board-frame centre of every operation on `slice` bound to `uid`.
fn centres(document: &Value, slice: Option<&str>, uid: &str) -> Vec<(i64, i64)> {
    let binding = document["binding"].as_array().expect("binding");
    document["operations"]
        .as_array()
        .expect("operations")
        .iter()
        .filter(|op| slice.is_none_or(|slice| op["slice_key"] == slice))
        .filter(|op| {
            binding
                .iter()
                .any(|entry| entry["operation_index"] == op["index"] && entry["source_uid"] == uid)
        })
        .map(|op| {
            let affine = &op["affine"];
            (
                affine["tx_nm"].as_i64().expect("tx"),
                affine["ty_nm"].as_i64().expect("ty"),
            )
        })
        .collect()
}

#[test]
fn an_offset_only_drill_moves_the_pad_shape_and_drills_nothing() {
    let document = materialize();
    // (30, 40) + pad (2, 0) + offset (1, 0.5).
    let flat = (33_000_000, 40_500_000);
    // Footprint and pad turned 90°: the pad lands at (50, 38) and the offset
    // turns with the pad to (0.5, -1).
    let turned = (50_500_000, 37_000_000);
    for (uid, centre) in [("pad-flat", flat), ("pad-turned", turned)] {
        for slice in ["copper.front", "mask.front", "paste.front"] {
            assert_eq!(
                centres(&document, Some(slice), uid),
                vec![centre],
                "{uid} on {slice}"
            );
        }
    }
    let holes: Vec<&Value> = document["operations"]
        .as_array()
        .expect("operations")
        .iter()
        .filter(|op| op["kind"] == "hole")
        .collect();
    assert!(holes.is_empty(), "no hole for a size-less drill: {holes:?}");
}
