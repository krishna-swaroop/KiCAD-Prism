//! Legacy boards (issue #1403) carry footprints and pads whose UUID is nil or
//! repeats another object's, usually from copied footprints. KiCad tolerates
//! that; the materialization contract keys every pad and footprint record
//! once. Such an object falls back to `pad@<byte offset>` or
//! `footprint@<byte offset>` everywhere its UID is formed, and the first
//! object in file order keeps the UUID.

use prism_kicad_contracts::generated::materialization_document::MaterializationDocumentA1;
use prism_kicad_contracts::generated::materialization_request::MaterializationRequestA0;
use prism_kicad_contracts::materialization_contract::validate_materialization_document;
use prism_kicad_core::board_materialization::materialize_board;
use serde_json::json;
use std::collections::BTreeSet;

const SHARED_FOOTPRINT: &str = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const SHARED_PAD: &str = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const NIL: &str = "00000000-0000-0000-0000-000000000000";

/// One footprint with a pad that sets its own clearance and zone connection
/// (so a pad rule is emitted), its own clearance (a footprint rule), and a
/// closed courtyard.
fn footprint(name: &str, x: i32, footprint_uuid: Option<&str>, pad_uuid: Option<&str>) -> String {
    let uuid =
        |value: Option<&str>| value.map_or(String::new(), |value| format!("(uuid \"{value}\")"));
    format!(
        r#"  (footprint "Demo:{name}"
    (layer "F.Cu") (at {x} 10) {fp}
    (clearance 0.3)
    (fp_rect (start -2 -2) (end 2 2) (stroke (width 0.05) (type solid)) (fill none) (layer "F.CrtYd"))
    (pad "1" smd rect (at 0 0) (size 1 1) (layers "F.Cu" "F.Mask" "F.Paste")
      (clearance 0.2) (zone_connect 2) {pad}))
"#,
        fp = uuid(footprint_uuid),
        pad = uuid(pad_uuid),
    )
}

fn board(footprints: &[String]) -> String {
    format!(
        r#"(kicad_pcb
  (version 20241229)
  (generator pcbnew)
  (general (thickness 1.6))
  (layers (0 "F.Cu" signal) (31 "B.Cu" signal) (35 "F.Paste" user) (37 "F.SilkS" user)
    (39 "F.Mask" user) (44 "Edge.Cuts" user) (47 "F.CrtYd" user))
  (net 0 "")
  (gr_rect (start 0 0) (end 80 60) (stroke (width 0.05) (type solid)) (layer "Edge.Cuts"))
{}
)
"#,
        footprints.concat()
    )
}

fn materialize(source: &str) -> MaterializationDocumentA1 {
    let request: MaterializationRequestA0 = serde_json::from_value(json!({
        "type": "kicad_monkey.materialization.request",
        "version": "a0",
        "products": ["components", "copper", "holes", "paste", "solder_mask"],
        "slice_keys": [],
        "tile_size_nm": 10_000_000,
        "max_source_bytes": "1048576",
        "max_operations": 1_000_000,
        "max_points": 10_000_000
    }))
    .expect("request decodes");
    let document = materialize_board(source, &request).expect("materializes");
    validate_materialization_document(&document).expect("valid a1");
    document
}

/// Byte offsets of every `(<kind> ` node in `source`.
fn offsets(source: &str, kind: &str) -> Vec<usize> {
    source
        .match_indices(&format!("({kind} "))
        .map(|(offset, _)| offset)
        .collect()
}

struct Uids {
    pad_rules: Vec<String>,
    footprint_rules: Vec<String>,
    footprint_pads: Vec<String>,
    footprints_with_pads: Vec<String>,
    courtyards: Vec<String>,
    components: Vec<String>,
    bound: BTreeSet<String>,
}

fn uids(document: &MaterializationDocumentA1) -> Uids {
    let facts = document.design_facts.as_ref().expect("design facts");
    Uids {
        pad_rules: facts
            .pad_rules
            .iter()
            .map(|r| r.source_uid.clone())
            .collect(),
        footprint_rules: facts
            .footprint_rules
            .iter()
            .map(|r| r.source_uid.clone())
            .collect(),
        footprint_pads: facts
            .footprint_pads
            .iter()
            .flat_map(|f| f.pads.iter().map(|p| p.source_uid.clone()))
            .collect(),
        footprints_with_pads: facts
            .footprint_pads
            .iter()
            .map(|f| f.source_uid.clone())
            .collect(),
        courtyards: facts
            .courtyards
            .iter()
            .map(|c| c.source_uid.clone())
            .collect(),
        components: document
            .components
            .iter()
            .map(|c| c.source_uid.clone())
            .collect(),
        bound: document
            .binding
            .iter()
            .map(|entry| entry.source_uid.clone())
            .collect(),
    }
}

fn assert_unique(label: &str, values: &[String]) {
    let distinct: BTreeSet<&String> = values.iter().collect();
    assert_eq!(distinct.len(), values.len(), "{label} repeat: {values:?}");
}

#[test]
fn repeated_footprint_and_pad_uuids_materialize_with_unique_uids() {
    let source = board(&[
        footprint("A", 10, Some(SHARED_FOOTPRINT), Some(SHARED_PAD)),
        footprint("B", 30, Some(SHARED_FOOTPRINT), Some(SHARED_PAD)),
        footprint("C", 50, Some(SHARED_FOOTPRINT), Some(SHARED_PAD)),
    ]);
    let document = materialize(&source);
    let found = uids(&document);
    let (footprints, pads) = (offsets(&source, "footprint"), offsets(&source, "pad"));
    // The first of each keeps its UUID; the rest use their byte offset.
    let expected_footprints = [
        SHARED_FOOTPRINT.to_owned(),
        format!("footprint@{}", footprints[1]),
        format!("footprint@{}", footprints[2]),
    ];
    let expected_pads = [
        SHARED_PAD.to_owned(),
        format!("pad@{}", pads[1]),
        format!("pad@{}", pads[2]),
    ];
    assert_eq!(found.pad_rules, expected_pads);
    assert_eq!(found.footprint_rules, expected_footprints);
    assert_eq!(found.footprint_pads, expected_pads);
    assert_eq!(found.footprints_with_pads, expected_footprints);
    assert_eq!(found.components, expected_footprints);
    for uid in expected_footprints.iter().chain(&expected_pads) {
        assert!(
            found.courtyards.contains(uid)
                || found.bound.contains(uid)
                || !uid.starts_with("footprint"),
            "{uid} is not used consistently"
        );
    }
    // Geometry is bound to the same pad UIDs as the rules.
    for uid in &expected_pads {
        assert!(found.bound.contains(uid), "no operation bound to {uid}");
    }
    assert_unique("courtyards", &found.courtyards);
    assert_eq!(
        found.courtyards.iter().cloned().collect::<BTreeSet<_>>(),
        expected_footprints.iter().cloned().collect()
    );
}

#[test]
fn nil_and_missing_uuids_fall_back_to_the_offset() {
    let source = board(&[
        footprint("A", 10, Some(NIL), Some(NIL)),
        footprint("B", 30, Some(NIL), Some(NIL)),
        footprint("C", 50, None, None),
    ]);
    let document = materialize(&source);
    let found = uids(&document);
    let (footprints, pads) = (offsets(&source, "footprint"), offsets(&source, "pad"));
    let expected_footprints: Vec<String> = footprints
        .iter()
        .map(|at| format!("footprint@{at}"))
        .collect();
    let expected_pads: Vec<String> = pads.iter().map(|at| format!("pad@{at}")).collect();
    assert_eq!(found.pad_rules, expected_pads);
    assert_eq!(found.footprint_rules, expected_footprints);
    assert_eq!(found.footprint_pads, expected_pads);
    assert_eq!(found.components, expected_footprints);
}

#[test]
fn a_pad_and_a_footprint_sharing_a_uuid_stay_distinct() {
    let source = board(&[
        footprint("A", 10, Some(SHARED_FOOTPRINT), Some(SHARED_FOOTPRINT)),
        footprint(
            "B",
            30,
            Some("cccccccc-cccc-4ccc-8ccc-cccccccccccc"),
            Some(SHARED_FOOTPRINT),
        ),
    ]);
    let found = uids(&materialize(&source));
    let pads = offsets(&source, "pad");
    assert_eq!(
        found.pad_rules,
        [format!("pad@{}", pads[0]), format!("pad@{}", pads[1])]
    );
    assert_eq!(found.footprint_rules[0], SHARED_FOOTPRINT);
}

#[test]
fn unique_uuids_are_kept_and_uids_are_stable() {
    let source = board(&[
        footprint("A", 10, Some(SHARED_FOOTPRINT), Some(SHARED_PAD)),
        footprint(
            "B",
            30,
            Some("cccccccc-cccc-4ccc-8ccc-cccccccccccc"),
            Some("dddddddd-dddd-4ddd-8ddd-dddddddddddd"),
        ),
    ]);
    let first = materialize(&source);
    assert_eq!(
        uids(&first).pad_rules,
        [SHARED_PAD, "dddddddd-dddd-4ddd-8ddd-dddddddddddd"]
    );
    let again = materialize(&source);
    assert_eq!(
        serde_json::to_string(&first).expect("serialize"),
        serde_json::to_string(&again).expect("serialize")
    );
}
