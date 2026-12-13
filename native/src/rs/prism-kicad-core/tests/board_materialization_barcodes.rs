//! KiCad 10 barcodes become copper, silkscreen and mask material placed the
//! way `PCB_BARCODE::AssembleBarcode` places them.

use prism_kicad_contracts::generated::materialization_request::MaterializationRequestA0;
use prism_kicad_contracts::materialization_contract::validate_materialization_document;
use prism_kicad_core::board_materialization::materialize_board;
use serde_json::{Value, json};

const BOARD: &str = r#"(kicad_pcb
  (version 20260206)
  (generator "pcbnew")
  (generator_version "10.0")
  (general (thickness 1.6))
  (layers (0 "F.Cu" signal) (2 "B.Cu" signal) (5 "F.SilkS" user "F.Silkscreen")
    (7 "B.SilkS" user "B.Silkscreen") (1 "F.Mask" user) (3 "B.Mask" user) (25 "Edge.Cuts" user))
  (net 0 "")
  (gr_rect (start 0 0) (end 100 80) (stroke (width 0.1) (type solid)) (fill no) (layer "Edge.Cuts")
    (uuid "edge"))
  (barcode (at 20 20 0) (layer "F.Cu") (size 12 12) (text "acode") (text_height 1.5) (type qr)
    (ecc_level M) (hide yes) (knockout no) (uuid "qr-copper"))
  (barcode (at 60 20 0) (layer "F.SilkS") (size 10 10) (text "boxed") (text_height 1.5)
    (type datamatrix) (hide no) (knockout yes) (margins 1 2) (uuid "dm-knockout"))
  (barcode (at 20 50 0) (layer "B.Cu") (size 30 8) (text "BACK") (text_height 1.5) (type code39)
    (hide yes) (knockout no) (uuid "c39-back"))
  (barcode (at 60 50 0) (layer "F.Mask") (size 30 8) (text "Mask128") (text_height 1.5)
    (type code128) (hide yes) (knockout no) (uuid "c128-mask"))
  (footprint "Demo:Tag" (layer "F.Cu") (at 80 60 0)
    (property "Reference" "TAG1" (at 0 -8 0) (layer "F.Fab") (uuid "tag-ref")
      (effects (font (size 1 1) (thickness 0.15))))
    (barcode (at 80 60 0) (layer "F.Cu") (size 8 8) (text "in a footprint") (text_height 1.5)
      (type qr) (ecc_level L) (hide yes) (knockout no) (uuid "qr-footprint")))
)
"#;

fn materialize() -> Value {
    let request: MaterializationRequestA0 = serde_json::from_value(json!({
        "type": "kicad_monkey.materialization.request",
        "version": "a0",
        "products": ["copper", "silkscreen", "solder_mask"],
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

/// Operations bound to `uid`, with their binding entries.
fn bound<'a>(document: &'a Value, uid: &str) -> Vec<(&'a Value, &'a Value)> {
    let binding = document["binding"].as_array().expect("binding");
    document["operations"]
        .as_array()
        .expect("operations")
        .iter()
        .filter_map(|op| {
            binding
                .iter()
                .find(|entry| entry["operation_index"] == op["index"] && entry["source_uid"] == uid)
                .map(|entry| (op, entry))
        })
        .collect()
}

/// Union of the operations' board-frame bounds, in nanometres.
fn extent(ops: &[(&Value, &Value)]) -> [i64; 4] {
    let mut out = [i64::MAX, i64::MAX, i64::MIN, i64::MIN];
    for (op, _) in ops {
        let b = &op["bounds"];
        out[0] = out[0].min(b["min_x_nm"].as_i64().expect("min x"));
        out[1] = out[1].min(b["min_y_nm"].as_i64().expect("min y"));
        out[2] = out[2].max(b["max_x_nm"].as_i64().expect("max x"));
        out[3] = out[3].max(b["max_y_nm"].as_i64().expect("max y"));
    }
    out
}

#[test]
fn a_qr_code_fills_its_size_on_its_copper_layer_as_unconnected_copper() {
    let document = materialize();
    let ops = bound(&document, "qr-copper");
    assert!(!ops.is_empty());
    for (op, entry) in &ops {
        assert_eq!(op["slice_key"], "copper.front");
        assert_eq!(op["action"], "add");
        assert_eq!(entry["source_kind"], "board_graphic");
        assert!(op.get("net_key").is_none_or(|net| net == ""));
    }
    // 12 mm square centred on (20, 20); the caption is hidden.
    assert_eq!(
        extent(&ops),
        [14_000_000, 14_000_000, 26_000_000, 26_000_000]
    );
}

#[test]
fn a_knockout_is_its_grown_box_with_the_symbol_and_caption_cut_from_it_alone() {
    let document = materialize();
    let ops = bound(&document, "dm-knockout");
    let adds: Vec<_> = ops.iter().filter(|(op, _)| op["action"] == "add").collect();
    let cuts: Vec<_> = ops
        .iter()
        .filter(|(op, _)| op["action"] == "subtract")
        .collect();
    assert_eq!(adds.len(), 1, "one knockout box");
    assert!(!cuts.is_empty());
    for (op, _) in &ops {
        assert_eq!(op["slice_key"], "silkscreen.front");
        assert_eq!(op["group_key"], "dm-knockout");
    }
    // 10 mm symbol: margins max(1 mm, 1 mm) on x and max(2 mm, 1 mm) on y;
    // the caption below the symbol pushes the box's bottom further down.
    let [min_x, min_y, max_x, max_y] = extent(&[*adds[0]]);
    assert_eq!((min_x, min_y, max_x), (54_000_000, 13_000_000, 66_000_000));
    assert!(max_y > 27_000_000, "caption below the symbol: {max_y}");
}

#[test]
fn back_layer_barcodes_are_mirrored_and_mask_barcodes_open_the_mask() {
    let document = materialize();
    let back = bound(&document, "c39-back");
    assert!(!back.is_empty());
    for (op, _) in &back {
        assert_eq!(op["slice_key"], "copper.back");
        assert_eq!(op["affine"]["m11"], -1.0);
    }
    assert_eq!(
        extent(&back),
        [5_000_000, 46_000_000, 35_000_000, 54_000_000]
    );
    let mask = bound(&document, "c128-mask");
    assert!(!mask.is_empty());
    for (op, _) in &mask {
        assert_eq!(op["slice_key"], "mask.front");
        assert_eq!(op["action"], "subtract");
    }
}

#[test]
fn footprint_barcodes_are_read_and_bound_to_their_footprint() {
    let document = materialize();
    let ops = bound(&document, "qr-footprint");
    assert!(!ops.is_empty());
    for (_, entry) in &ops {
        assert_eq!(entry["source_kind"], "footprint_graphic");
        assert_eq!(entry["refdes"], "TAG1");
    }
    assert_eq!(
        extent(&ops),
        [76_000_000, 56_000_000, 84_000_000, 64_000_000]
    );
}
