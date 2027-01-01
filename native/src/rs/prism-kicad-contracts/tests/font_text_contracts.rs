use prism_kicad_contracts::generated::outline_vector::OutlineVectorA0;
use prism_kicad_contracts::generated::shaping_record::ShapingRecordA0;
use prism_kicad_contracts::{
    FiniteFloat, PositiveU32, StableTextId, validate_outline_vector_contract,
    validate_shaping_record_contract,
};

fn vectors() -> serde_json::Value {
    serde_json::from_str(include_str!(concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../../../tests/parity/font_text_a0_vectors.json"
    )))
    .expect("font/text vectors")
}

#[test]
fn generated_font_text_roots_are_strict_and_round_trip() {
    let vectors = vectors();
    let shaping: ShapingRecordA0 =
        serde_json::from_value(vectors["shaping_record"].clone()).expect("shaping record");
    let shaping_index: ShapingRecordA0 =
        serde_json::from_value(vectors["shaping_index_record"].clone())
            .expect("shaping index record");
    let outline: OutlineVectorA0 =
        serde_json::from_value(vectors["outline_vector"].clone()).expect("outline vector");
    assert_eq!(shaping.glyphs.len(), 1);
    assert_eq!(shaping_index.input.text.chars().count(), 4);
    assert_eq!(shaping_index.input.text.len(), 6);
    assert_eq!(shaping_index.input.features[0].start, 1);
    assert_eq!(shaping_index.input.features[0].end, 5);
    assert_eq!(
        shaping_index
            .glyphs
            .iter()
            .map(|glyph| glyph.cluster)
            .collect::<Vec<_>>(),
        [0, 1, 5]
    );
    assert_eq!(outline.commands.len(), 5);
    validate_shaping_record_contract(&shaping).expect("valid shaping record");
    validate_shaping_record_contract(&shaping_index).expect("valid UTF-8 index record");
    validate_outline_vector_contract(&outline).expect("valid outline vector");
    assert_eq!(
        serde_json::to_value(shaping).unwrap(),
        vectors["shaping_record"]
    );
    let encoded_outline = serde_json::to_value(outline).unwrap();
    assert_eq!(
        encoded_outline["case_id"],
        vectors["outline_vector"]["case_id"]
    );
    assert_eq!(
        encoded_outline["commands"],
        vectors["outline_vector"]["commands"]
    );
    assert_eq!(
        encoded_outline["coordinate_comparison"]["absolute_tolerance"]
            .as_f64()
            .unwrap(),
        0.000_001
    );
}

#[test]
fn generated_scalar_invariants_reject_invalid_values() {
    let vectors = vectors();
    let mut negative_tolerance = vectors["outline_vector"].clone();
    negative_tolerance["coordinate_comparison"]["absolute_tolerance"] = (-0.001).into();
    assert!(serde_json::from_value::<OutlineVectorA0>(negative_tolerance).is_err());

    let mut zero_units = vectors["outline_vector"].clone();
    zero_units["units_per_em"] = 0.into();
    assert!(serde_json::from_value::<OutlineVectorA0>(zero_units).is_err());

    let mut invalid_id = vectors["shaping_record"].clone();
    invalid_id["case_id"] = "".into();
    assert!(serde_json::from_value::<ShapingRecordA0>(invalid_id).is_err());

    assert!(FiniteFloat::try_from(f64::INFINITY).is_err());
    assert!(PositiveU32::try_from(0).is_err());
    assert!("bad id".parse::<StableTextId>().is_err());

    let mut extra = vectors["shaping_record"].clone();
    extra["buffers"] = serde_json::json!(["embedded bytes are forbidden"]);
    assert!(serde_json::from_value::<ShapingRecordA0>(extra).is_err());
}

#[test]
fn shaping_indices_require_utf8_code_point_boundaries() {
    let vectors = vectors();
    let valid: ShapingRecordA0 =
        serde_json::from_value(vectors["shaping_index_record"].clone()).unwrap();
    validate_shaping_record_contract(&valid).expect("durable UTF-8 byte-offset vector");

    let mut inside_multibyte_scalar = vectors["shaping_index_record"].clone();
    inside_multibyte_scalar["input"]["features"][0]["start"] = 2.into();
    let invalid: ShapingRecordA0 = serde_json::from_value(inside_multibyte_scalar).unwrap();
    assert_eq!(
        validate_shaping_record_contract(&invalid).unwrap_err().code,
        "invalid_text_index"
    );

    let mut inside_combining_scalar = vectors["shaping_index_record"].clone();
    inside_combining_scalar["glyphs"][2]["cluster"] = 4.into();
    let invalid: ShapingRecordA0 = serde_json::from_value(inside_combining_scalar).unwrap();
    assert_eq!(
        validate_shaping_record_contract(&invalid).unwrap_err().code,
        "invalid_text_index"
    );

    let mut terminal_cluster = vectors["shaping_index_record"].clone();
    terminal_cluster["glyphs"][2]["cluster"] = 6.into();
    let invalid: ShapingRecordA0 = serde_json::from_value(terminal_cluster).unwrap();
    assert_eq!(
        validate_shaping_record_contract(&invalid).unwrap_err().code,
        "invalid_text_index"
    );

    let mut empty_text_glyph = vectors["shaping_record"].clone();
    empty_text_glyph["input"]["text"] = "".into();
    empty_text_glyph["input"]["features"] = serde_json::json!([]);
    empty_text_glyph["glyphs"][0]["cluster"] = 0.into();
    let invalid: ShapingRecordA0 = serde_json::from_value(empty_text_glyph).unwrap();
    assert_eq!(
        validate_shaping_record_contract(&invalid).unwrap_err().code,
        "invalid_text_index"
    );

    let mut duplicate_feature = vectors["shaping_index_record"].clone();
    let repeated = duplicate_feature["input"]["features"][0].clone();
    duplicate_feature["input"]["features"]
        .as_array_mut()
        .unwrap()
        .push(repeated);
    let invalid: ShapingRecordA0 = serde_json::from_value(duplicate_feature).unwrap();
    let error = validate_shaping_record_contract(&invalid).unwrap_err();
    assert_eq!(error.code, "duplicate_feature_tag");
    assert_eq!(error.path, "$.input.features[1].tag");
}

#[test]
fn text_safe_integer_vectors_match_generated_rust_boundaries() {
    let vectors = vectors();
    for case in vectors["safe_integer_cases"]
        .as_array()
        .expect("safe integer cases")
    {
        let root = case["root"].as_str().expect("root");
        let mut candidate = vectors[root].clone();
        *candidate
            .pointer_mut(case["pointer"].as_str().expect("pointer"))
            .expect("registered pointer") = case["value"].clone();
        let valid = match root {
            "shaping_record" => serde_json::from_value::<ShapingRecordA0>(candidate).is_ok(),
            "outline_vector" => serde_json::from_value::<OutlineVectorA0>(candidate).is_ok(),
            _ => panic!("unknown root"),
        };
        assert_eq!(valid, case["valid"].as_bool().unwrap(), "{}", case["id"]);
    }

    for case in vectors["scale_integer_cases"].as_array().unwrap() {
        let mut candidate = vectors["shaping_record"].clone();
        candidate["input"]["scale_x"] = case["value"].clone();
        assert_eq!(
            serde_json::from_value::<ShapingRecordA0>(candidate).is_ok(),
            case["valid"].as_bool().unwrap(),
            "{}",
            case["id"]
        );
    }
}
