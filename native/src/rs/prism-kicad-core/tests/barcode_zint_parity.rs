//! Bit-for-bit parity with zint 2.15.0 barcode module matrices.
//!
//! The fixture was produced by `tests/fixtures/barcode/zprobe.c`, linked
//! against zint 2.15.0 as vendored by KiCad, using the same call KiCad makes.

use std::collections::BTreeMap;
use std::fs;
use std::path::Path;

use prism_kicad_core::{BarcodeEcc, BarcodeKind, encode_barcode};
use serde_json::Value;

struct Case {
    name: &'static str,
    kind: BarcodeKind,
    ecc: BarcodeEcc,
    text: String,
    expected: Expected,
}

enum Expected {
    Error,
    Symbol {
        width: usize,
        rows: usize,
        modules: Vec<Vec<bool>>,
    },
}

#[derive(Default)]
struct Report {
    checked: BTreeMap<&'static str, usize>,
    failures: BTreeMap<&'static str, usize>,
    examples: Vec<String>,
    skipped: usize,
}

impl Report {
    fn fail(&mut self, case: &Case, detail: String) {
        *self.failures.entry(case.name).or_default() += 1;
        if self.examples.len() < 8 {
            self.examples.push(format!(
                "[{} {} {:?}] {detail}",
                case.name,
                case.ecc_name(),
                truncate(&case.text, 40)
            ));
        }
    }

    fn summary(&self) -> String {
        let mut message = String::new();
        for (name, count) in &self.checked {
            message.push_str(&format!(
                "{name}: {} checked, {} mismatched\n",
                count,
                self.failures.get(name).copied().unwrap_or(0)
            ));
        }
        message.push_str("first mismatches:\n");
        for example in &self.examples {
            message.push_str(example);
            message.push('\n');
        }
        message
    }
}

impl Case {
    fn ecc_name(&self) -> &'static str {
        match self.ecc {
            BarcodeEcc::L => "L",
            BarcodeEcc::M => "M",
            BarcodeEcc::Q => "Q",
            BarcodeEcc::H => "H",
        }
    }
}

fn decode_case(value: &Value) -> Option<Case> {
    let (name, kind) = match value.get("kind")?.as_str()? {
        "qr" => ("qr", BarcodeKind::QrCode),
        "microqr" => ("microqr", BarcodeKind::MicroQrCode),
        "datamatrix" => ("datamatrix", BarcodeKind::DataMatrix),
        "code39" => ("code39", BarcodeKind::Code39),
        "code128" => ("code128", BarcodeKind::Code128),
        _ => return None,
    };
    let ecc = match value.get("ecc").and_then(Value::as_str) {
        Some("M") => BarcodeEcc::M,
        Some("Q") => BarcodeEcc::Q,
        Some("H") => BarcodeEcc::H,
        _ => BarcodeEcc::L,
    };
    let text = value.get("text")?.as_str()?.to_owned();
    let expected = if value.get("error").and_then(Value::as_bool) == Some(true) {
        Expected::Error
    } else {
        let width = usize::try_from(value.get("width")?.as_u64()?).ok()?;
        let rows = usize::try_from(value.get("rows")?.as_u64()?).ok()?;
        let modules = value
            .get("modules")?
            .as_array()?
            .iter()
            .map(|row| parse_row(row.as_str().unwrap_or(""), width))
            .collect();
        Expected::Symbol {
            width,
            rows,
            modules,
        }
    };
    Some(Case {
        name,
        kind,
        ecc,
        text,
        expected,
    })
}

/// Decodes one fixture hex row (MSB first) into `width` booleans.
fn parse_row(hex: &str, width: usize) -> Vec<bool> {
    let mut bits = Vec::with_capacity(hex.len() * 4);
    for character in hex.chars() {
        let digit = character.to_digit(16).unwrap_or(0);
        for shift in (0..4).rev() {
            bits.push((digit >> shift) & 1 == 1);
        }
    }
    bits.truncate(width);
    bits
}

fn truncate(text: &str, limit: usize) -> String {
    if text.chars().count() <= limit {
        return text.to_owned();
    }
    let prefix: String = text.chars().take(limit).collect();
    format!("{prefix}…")
}

fn check_case(case: &Case, report: &mut Report) {
    *report.checked.entry(case.name).or_default() += 1;
    let encoded = encode_barcode(case.kind, case.ecc, &case.text);
    match (&case.expected, encoded) {
        (Expected::Error, Err(_)) => {}
        (Expected::Error, Ok(symbol)) => report.fail(
            case,
            format!(
                "expected an error, got {}x{}",
                symbol.width(),
                symbol.rows()
            ),
        ),
        (Expected::Symbol { .. }, Err(error)) => {
            report.fail(case, format!("unexpected error: {error}"));
        }
        (
            Expected::Symbol {
                width,
                rows,
                modules,
            },
            Ok(symbol),
        ) => {
            if symbol.width() != *width || symbol.rows() != *rows {
                report.fail(
                    case,
                    format!(
                        "size {}x{} does not match {}x{}",
                        symbol.width(),
                        symbol.rows(),
                        width,
                        rows
                    ),
                );
                return;
            }
            if let Some((row, col)) = first_difference(&symbol, modules) {
                report.fail(case, format!("module differs at row {row}, column {col}"));
            }
        }
    }
}

fn first_difference(
    symbol: &prism_kicad_core::BarcodeSymbol,
    modules: &[Vec<bool>],
) -> Option<(usize, usize)> {
    for (row, expected_row) in modules.iter().enumerate() {
        for (col, expected) in expected_row.iter().enumerate() {
            if symbol.is_dark(row, col) != *expected {
                return Some((row, col));
            }
        }
    }
    None
}

#[test]
fn all_kinds_match_zint_2_15_0() {
    let path = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("tests/fixtures/barcode/zint-2.15.0-modules.jsonl");
    let contents = fs::read_to_string(&path).expect("barcode fixture is readable");
    let mut report = Report::default();
    for line in contents.lines().filter(|line| !line.trim().is_empty()) {
        let value: Value = serde_json::from_str(line).expect("fixture line is JSON");
        match decode_case(&value) {
            Some(case) => check_case(&case, &mut report),
            None => report.skipped += 1,
        }
    }
    println!(
        "checked {} cases; skipped {} unknown cases",
        report.checked.values().sum::<usize>(),
        report.skipped
    );
    assert_eq!(report.skipped, 0, "fixture contains unknown barcode kinds");
    assert!(
        report.failures.is_empty(),
        "zint parity mismatches:\n{}",
        report.summary()
    );
}
