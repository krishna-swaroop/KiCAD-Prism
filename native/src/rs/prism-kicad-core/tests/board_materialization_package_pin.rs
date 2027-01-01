//! The version of the `kicad-prism-geometry` Python package moves with what
//! it returns (ADR amendment G).
//!
//! Users of the package see neither this repository nor its generator id, so
//! the package's version is how they learn that a document changed. This test
//! is here, not in the package, to run with every change to the materializer.
//! After an intended change, raise `version` in the package's `Cargo.toml` and
//! regenerate the pin with `PRISM_GEOMETRY_BLESS=1`.

use prism_kicad_contracts::generated::materialization_request::MaterialProduct;
use prism_kicad_core::board_materialization::{materialize_project, whole_board_request};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};

const BOARDS: [&str; 4] = [
    "fixtures/release-studio/cynthion/cynthion.kicad_pcb",
    "fixtures/release-studio/usb-pd/USB-PD-Trigger-Board.kicad_pcb",
    "native/src/rs/kicad-prism-geometry/tests/boards/kicad8.kicad_pcb",
    "native/src/rs/kicad-prism-geometry/tests/boards/kicad10.kicad_pcb",
];
const PACKAGE: &str = "native/src/rs/kicad-prism-geometry";
const CONTRACT: &str = "native/contracts/generated/schema/MaterializationDocumentA1.json";

fn repo(path: &str) -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../../..")
        .join(path)
}

fn read(path: &str) -> String {
    std::fs::read_to_string(repo(path)).unwrap_or_else(|error| panic!("{path}: {error}"))
}

fn digest(value: &Value) -> String {
    Sha256::digest(value.to_string().as_bytes())
        .iter()
        .map(|byte| format!("{byte:02x}"))
        .collect()
}

/// Fractions to nine decimals: the last bits of a sine differ by platform.
fn round_fractions(value: &mut Value) {
    match value {
        Value::Number(number) if !number.is_i64() && !number.is_u64() => {
            let text = format!("{:.9}", number.as_f64().expect("finite"));
            *value = Value::String(text.replace("-0.000000000", "0.000000000"));
        }
        Value::Array(items) => items.iter_mut().for_each(round_fractions),
        Value::Object(fields) => fields.values_mut().for_each(round_fractions),
        _ => {}
    }
}

/// A contract without its prose, which may change freely.
fn drop_descriptions(value: &mut Value) {
    match value {
        Value::Array(items) => items.iter_mut().for_each(drop_descriptions),
        Value::Object(fields) => {
            if fields.get("description").is_some_and(Value::is_string) {
                fields.shift_remove("description");
            }
            fields.values_mut().for_each(drop_descriptions);
        }
        _ => {}
    }
}

fn board_digest(path: &str) -> String {
    let products = vec![
        MaterialProduct::Components,
        MaterialProduct::Copper,
        MaterialProduct::Dielectric,
        MaterialProduct::Holes,
        MaterialProduct::Paste,
        MaterialProduct::Silkscreen,
        MaterialProduct::SolderMask,
    ];
    let request = whole_board_request(products, 1_000_000_000, 1 << 30, u32::MAX);
    let document = materialize_project(&read(path), None, &request).expect(path);
    let mut document = serde_json::to_value(&document).expect("serialize");
    // Not content: the workspace's version and the identity of the input.
    let fields = document.as_object_mut().expect("object");
    fields.shift_remove("producer");
    fields.shift_remove("source");
    round_fractions(&mut document);
    digest(&document)
}

#[test]
fn the_package_version_moves_with_the_document() {
    let manifest = read(&format!("{PACKAGE}/Cargo.toml"));
    let version = manifest
        .lines()
        .find_map(|line| line.strip_prefix("version = \""))
        .and_then(|rest| rest.strip_suffix('"'))
        .expect("the package has a version");
    let mut contract: Value = serde_json::from_str(&read(CONTRACT)).expect("contract");
    drop_descriptions(&mut contract);
    let boards: serde_json::Map<String, Value> = BOARDS
        .iter()
        .map(|path| ((*path).to_owned(), board_digest(path).into()))
        .collect();
    let content = json!({"contract": digest(&contract), "boards": boards});

    let pin_path = format!("{PACKAGE}/document-pin.json");
    let pin: Value = std::fs::read_to_string(repo(&pin_path))
        .ok()
        .and_then(|text| serde_json::from_str(&text).ok())
        .unwrap_or_default();
    assert!(
        pin["version"] != version || pin["content"] == content,
        "what kicad-prism-geometry returns changed: raise its version in {PACKAGE}/Cargo.toml, \
         then run this test with PRISM_GEOMETRY_BLESS=1\npinned: {}\nnow: {content}",
        pin["content"]
    );
    let current = json!({"version": version, "content": content});
    if std::env::var_os("PRISM_GEOMETRY_BLESS").is_some() {
        let text = serde_json::to_string_pretty(&current).expect("serialize");
        std::fs::write(repo(&pin_path), text + "\n").expect("write the pin");
        return;
    }
    assert_eq!(
        pin["version"], version,
        "the package's version changed: run this test with PRISM_GEOMETRY_BLESS=1"
    );
}
