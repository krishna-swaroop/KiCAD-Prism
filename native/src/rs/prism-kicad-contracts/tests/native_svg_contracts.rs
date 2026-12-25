use prism_kicad_contracts::{
    decode_native_svg_render_request_a0, decode_native_svg_render_result_a0,
};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};

#[test]
fn native_svg_envelopes_are_strict() {
    let request = svg_request_value();
    decode_native_svg_render_request_a0(&encode(&request)).expect("strict SVG request");
    let result = svg_result_value();
    decode_native_svg_render_result_a0(&encode(&result)).expect("strict SVG result");

    assert_rejected(
        request.clone(),
        "/document/kind",
        json!("symbol"),
        true,
        decode_native_svg_render_request_a0,
    );
    assert_rejected(
        request.clone(),
        "/document/value/document_id",
        json!(""),
        true,
        decode_native_svg_render_request_a0,
    );
    assert_rejected(
        request.clone(),
        "/document/value/total_operations",
        json!(0),
        true,
        decode_native_svg_render_request_a0,
    );
    assert_rejected(
        request.clone(),
        "/limits/max_points",
        json!("01"),
        true,
        decode_native_svg_render_request_a0,
    );
    assert_rejected(
        request.clone(),
        "/limits/max_points",
        json!("18446744073709551616"),
        true,
        decode_native_svg_render_request_a0,
    );
    assert_rejected(
        request,
        "/viewport/width_nm",
        json!(9_007_199_254_740_992_u64),
        true,
        decode_native_svg_render_request_a0,
    );
    assert_rejected(
        result.clone(),
        "/document_id",
        json!(""),
        true,
        decode_native_svg_render_result_a0,
    );
    assert_rejected(
        result.clone(),
        "/svg_utf8",
        json!(""),
        true,
        decode_native_svg_render_result_a0,
    );
    assert_rejected(
        result.clone(),
        "/svg_bytes",
        json!("0"),
        true,
        decode_native_svg_render_result_a0,
    );
    assert_rejected(
        result,
        "/svg_sha256",
        json!("0000000000000000000000000000000000000000000000000000000000000000"),
        true,
        decode_native_svg_render_result_a0,
    );
}

fn svg_request_value() -> Value {
    let vectors: Value = serde_json::from_str(include_str!(
        "../../../../tests/parity/footprint_plotter_a0_vectors.json"
    ))
    .expect("footprint vectors");
    json!({
        "type": "kicad_monkey.native.svg.request",
        "version": "a0",
        "profile": "plotter-base-a0",
        "document": {"kind": "footprint", "value": vectors["vectors"][0]["expected"]},
        "viewport": {"min_x_nm": 0, "min_y_nm": -2000000, "width_nm": 2000000, "height_nm": 3000000},
        "limits": {
            "max_records": 1,
            "max_operations": 1,
            "max_points": "10",
            "max_text_bytes": "100",
            "max_image_encoded_bytes": "100",
            "max_block_depth": 1,
            "max_svg_elements": "10",
            "max_render_work": "100000",
            "max_svg_bytes": "100000",
            "max_result_bytes": "200000"
        }
    })
}

fn svg_result_value() -> Value {
    let svg = "<svg/>\n";
    let digest = Sha256::digest(svg.as_bytes());
    let hash = digest
        .iter()
        .map(|byte| format!("{byte:02x}"))
        .collect::<String>();
    json!({
        "type": "kicad_monkey.native.svg.result",
        "version": "a0",
        "engine_version": "0.1.0",
        "profile": "plotter-base-a0",
        "source_kind": "MOD",
        "document_id": "fixture",
        "svg_utf8": svg,
        "svg_bytes": svg.len().to_string(),
        "svg_sha256": hash
    })
}

fn encode(value: &Value) -> Vec<u8> {
    serde_json::to_vec(value).expect("JSON encoding")
}

fn assert_rejected<T, E>(
    mut value: Value,
    pointer: &str,
    replacement: Value,
    replace: bool,
    decode: fn(&[u8]) -> Result<T, E>,
) {
    if replace {
        *value.pointer_mut(pointer).expect("mutation path") = replacement;
    } else {
        let (parent, field) = pointer.rsplit_once('/').expect("object mutation path");
        value
            .pointer_mut(parent)
            .expect("mutation parent")
            .as_object_mut()
            .expect("mutation object")
            .insert(field.to_owned(), replacement);
    }
    assert!(
        decode(&encode(&value)).is_err(),
        "mutation accepted at {pointer}"
    );
}
