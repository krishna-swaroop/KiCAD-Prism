use super::text::{
    casefold, coordinate, js_f64, locale_compare, natural_key_cmp, position_text, values_equivalent,
};
use super::{
    Domain, REVIEW_GROUPS_VERSION, REVIEW_SIDECAR_SCHEMA, build_review_document, review_groups,
    with_references,
};
use serde_json::{Value, json};
use std::cmp::Ordering;
use std::path::PathBuf;

fn fixture_dir() -> PathBuf {
    // CARGO_MANIFEST_DIR is `<repo>/native/src/rs/prism-projections`.
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../../../fixtures/review-groups")
}

#[test]
fn shared_fixture_matches_expected_json_for_both_domains() {
    let dir = fixture_dir();
    let input_text = std::fs::read_to_string(dir.join("input.json")).expect("read input.json");
    let expected_text =
        std::fs::read_to_string(dir.join("expected.json")).expect("read expected.json");
    let input: Value = serde_json::from_str(&input_text).expect("parse input.json");
    let expected: Value = serde_json::from_str(&expected_text).expect("parse expected.json");

    let actual_sch = serde_json::to_value(review_groups(&input, Domain::Sch)).expect("serialize");
    let actual_pcb = serde_json::to_value(review_groups(&input, Domain::Pcb)).expect("serialize");

    assert_eq!(
        actual_sch, expected["sch"],
        "schematic review groups differ"
    );
    assert_eq!(actual_pcb, expected["pcb"], "pcb review groups differ");
}

#[test]
fn empty_and_malformed_inputs_do_not_panic() {
    let empty = json!({});
    assert!(review_groups(&empty, Domain::Sch).is_empty());
    assert!(review_groups(&empty, Domain::Pcb).is_empty());

    let doc = build_review_document(&empty);
    assert_eq!(doc.schema, REVIEW_SIDECAR_SCHEMA);
    assert!(doc.sch.is_empty());
    assert!(doc.pcb.is_empty());

    let malformed = json!({
        "schematic": {
            "changes": [
                null,
                "not-an-object",
                {"id": "bare-1", "domain": "schematic", "kind": "added"}
            ]
        },
        "pcb": {
            "changes": [
                {"id": "pcb-bare", "domain": "pcb", "kind": "changed", "fields": "bad", "reasons": null}
            ]
        },
        "bom": null
    });
    let sch = review_groups(&malformed, Domain::Sch);
    assert_eq!(sch.len(), 1);
    assert_eq!(sch[0].change_ids, vec!["bare-1"]);

    let pcb = review_groups(&malformed, Domain::Pcb);
    assert_eq!(pcb.len(), 1);
    assert_eq!(pcb[0].change_ids, vec!["pcb-bare"]);
}

#[test]
fn references_extraction_deduplicates_and_uses_natural_sort() {
    let input = json!({
        "schematic": {
            "changes": [
                {
                    "id": "c-r10",
                    "domain": "schematic",
                    "kind": "changed",
                    "category": "components",
                    "objectKind": "symbol",
                    "reference": "R10",
                    "fields": {"Value": {"old": "1k", "new": "10k"}}
                },
                {
                    "id": "c-r2-unit-a",
                    "domain": "schematic",
                    "kind": "changed",
                    "category": "components",
                    "objectKind": "symbol",
                    "reference": "R2",
                    "fields": {"Value": {"old": "1k", "new": "10k"}}
                },
                {
                    "id": "c-r2-unit-b",
                    "domain": "schematic",
                    "kind": "changed",
                    "category": "components",
                    "objectKind": "symbol",
                    "reference": "R2",
                    "fields": {"Value": {"old": "1k", "new": "10k"}}
                },
                {
                    "id": "c-r1",
                    "domain": "schematic",
                    "kind": "changed",
                    "category": "components",
                    "objectKind": "symbol",
                    "reference": "R1",
                    "fields": {"Value": {"old": "1k", "new": "10k"}}
                }
            ]
        },
        "pcb": {"changes": []}
    });

    let groups = with_references(review_groups(&input, Domain::Sch), &input, Domain::Sch);
    assert_eq!(groups.len(), 1);
    assert_eq!(groups[0].references, vec!["R1", "R2", "R10"]);
    assert_eq!(
        groups[0].change_ids,
        vec!["c-r1", "c-r10", "c-r2-unit-a", "c-r2-unit-b"]
    );
}

#[test]
fn derived_net_rename_groups_pcb_copper_as_secondary() {
    let input = json!({
        "schematic": {
            "changes": [
                {
                    "id": "sch-net-1",
                    "domain": "schematic",
                    "kind": "changed",
                    "category": "nets",
                    "objectKind": "net",
                    "net": "/SYS_3V3",
                    "reasons": ["net-renamed"],
                    "fields": {"name": {"old": "/OLD_3V3", "new": "/SYS_3V3"}}
                }
            ]
        },
        "pcb": {
            "changes": [
                {
                    "id": "pcb-trk-1",
                    "domain": "pcb",
                    "kind": "changed",
                    "category": "nets",
                    "objectKind": "track",
                    "net": "/SYS_3V3",
                    "reasons": ["net-changed"],
                    "fields": {"Net": {"old": "/OLD_3V3", "new": "/SYS_3V3"}}
                }
            ]
        }
    });

    let doc = build_review_document(&input);
    assert_eq!(doc.pcb.len(), 1);
    assert_eq!(doc.pcb[0].id, "pcb:nets:net-rename:/OLD_3V3 /SYS_3V3");
    assert_eq!(doc.pcb[0].title, "/SYS_3V3");
    assert_eq!(
        doc.pcb[0].summary,
        "Renamed from /OLD_3V3 · 1 board object follow the schematic"
    );
    assert_eq!(doc.pcb[0].impact, "documentation");
    assert_eq!(doc.pcb[0].section, "layout");
    assert!(doc.pcb[0].references.is_empty());
}

#[test]
fn collation_natural_sort_and_coordinate_formatting_edge_cases() {
    assert_eq!(locale_compare("/Power/3V3", "#PWR01"), Ordering::Less);
    assert_eq!(locale_compare("#PWR01", "bus"), Ordering::Less);
    assert_eq!(locale_compare("abc", "ABC"), Ordering::Less);

    assert_eq!(natural_key_cmp("R2", "R10"), Ordering::Less);
    assert_eq!(natural_key_cmp("A1", "10A"), Ordering::Less);

    assert_eq!(js_f64(-0.0), "0");
    assert_eq!(js_f64(10.0), "10");
    assert_eq!(coordinate(-0.001), "0");
    // IEEE-754 parity with Python `_coordinate`: 1.005 * 100 = 100.49999999999999 -> "1",
    // while 1.125 (exact binary64 9/8) * 100 = 112.5 -> "1.13".
    assert_eq!(coordinate(1.005), "1");
    assert_eq!(coordinate(1.125), "1.13");
    assert_eq!(coordinate(-1.125), "-1.13");
}

#[test]
fn sub_100nm_float_formatting_matches_python() {
    assert_eq!(js_f64(1e-6), "1e-06");
    assert_eq!(js_f64(-1e-6), "-1e-06");
    assert_eq!(js_f64(5e-5), "5e-05");
    assert_eq!(js_f64(9.9999e-5), "9.9999e-05");
    assert_eq!(js_f64(1e-4), "0.0001");
    assert_eq!(js_f64(1e-10), "1e-10");

    let pt1 = json!({"xNm": 1, "yNm": 50});
    assert_eq!(position_text(Some(&pt1)), Some("1e-06, 5e-05".to_owned()));
}

#[test]
fn unicode_casefold_and_collation_match_python_for_kicad_symbols() {
    assert_eq!(casefold("10µF"), "10μf");
    assert_eq!(casefold("10K"), "10k");
    assert_eq!(casefold("100Ω"), "100ω");

    // Kelvin sign U+212A folds to ASCII 'k', so it sorts with 'k' (not after ASCII).
    assert_eq!(locale_compare("10k", "10K"), Ordering::Less);
    assert_eq!(locale_compare("10K", "10m"), Ordering::Less);
    // Natural sort treats µ (U+00B5) and μ (U+03BC) identically, and Ω == ω.
    assert_eq!(natural_key_cmp("C2µ", "C10μ"), Ordering::Less);
    assert_eq!(natural_key_cmp("R2Ω", "R10ω"), Ordering::Less);
}

#[test]
fn values_equivalent_canonicalizes_json_numbers_under_arbitrary_precision() {
    let a: Value = serde_json::from_str("1.00").unwrap();
    let b: Value = serde_json::from_str("1.0").unwrap();
    assert!(values_equivalent(&a, &b));

    let obj_a: Value = serde_json::from_str(r#"{"w": 0.50, "n": " 10k "}"#).unwrap();
    let obj_b: Value = serde_json::from_str(r#"{"n": "10k", "w": 0.5}"#).unwrap();
    assert!(values_equivalent(&obj_a, &obj_b));
}

#[test]
fn with_references_handles_numeric_change_ids() {
    let input = json!({
        "schematic": {
            "changes": [
                {
                    "id": 42,
                    "domain": "schematic",
                    "kind": "added",
                    "category": "components",
                    "objectKind": "symbol",
                    "reference": "U5"
                }
            ]
        },
        "pcb": {"changes": []}
    });
    let doc = build_review_document(&input);
    assert_eq!(doc.sch.len(), 1);
    assert_eq!(doc.sch[0].change_ids, vec!["42"]);
    assert_eq!(doc.sch[0].references, vec!["U5"]);
}

#[test]
fn groups_version_matches_the_shared_fixture_and_is_in_the_sidecar() {
    let pinned = std::fs::read_to_string(fixture_dir().join("groups-version.txt"))
        .expect("read groups-version.txt");
    assert_eq!(
        pinned
            .trim()
            .parse::<u32>()
            .expect("groups-version.txt is a number"),
        REVIEW_GROUPS_VERSION,
        "REVIEW_GROUPS_VERSION, groups-version.txt and the Python constant move together"
    );
    let document = build_review_document(&json!({}));
    assert_eq!(document.groups_version, REVIEW_GROUPS_VERSION);
    let value = serde_json::to_value(&document).expect("serialize");
    assert_eq!(value["groupsVersion"], json!(REVIEW_GROUPS_VERSION));
}

#[test]
fn reassigned_copper_does_not_alias_unrelated_added_or_removed_objects() {
    let input = json!({
        "schematic": {"changes": []},
        "pcb": {
            "changes": [
                {
                    "id": "trk-reassigned",
                    "domain": "pcb",
                    "kind": "changed",
                    "category": "nets",
                    "objectKind": "track",
                    "net": "VCC",
                    "reasons": ["net-changed"],
                    "fields": {"Net": {"old": "GND", "new": "VCC"}}
                },
                {
                    "id": "trk-vcc-removed",
                    "domain": "pcb",
                    "kind": "removed",
                    "category": "nets",
                    "objectKind": "track",
                    "net": "VCC",
                    "reasons": ["object-removed"]
                },
                {
                    "id": "trk-vcc-added",
                    "domain": "pcb",
                    "kind": "added",
                    "category": "nets",
                    "objectKind": "track",
                    "net": "VCC",
                    "reasons": ["object-added"]
                },
                {
                    "id": "trk-gnd-added",
                    "domain": "pcb",
                    "kind": "added",
                    "category": "nets",
                    "objectKind": "track",
                    "net": "GND",
                    "reasons": ["object-added"]
                }
            ]
        }
    });

    let groups = review_groups(&input, Domain::Pcb);
    let vcc = groups
        .iter()
        .find(|g| g.id == "pcb:nets:net:VCC")
        .expect("VCC routing group should remain separate");
    assert_eq!(vcc.title, "VCC routing");
    assert_eq!(vcc.change_ids, vec!["trk-vcc-added", "trk-vcc-removed"]);

    let gnd = groups
        .iter()
        .find(|g| g.id == "pcb:nets:net:GND")
        .expect("GND group should exist");
    assert_eq!(gnd.change_ids, vec!["trk-gnd-added", "trk-reassigned"]);
}
