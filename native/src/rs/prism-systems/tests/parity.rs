//! The Rust engine against the Python engine it replaces (P1-17).
//!
//! `tests/parity/python-engine.json.zz` holds every case the Python engine's
//! tests ran (views, filters, deltas, traces, change reviews and op batches),
//! with what Python answered; `tests/parity/capture.py` made it. Each case must
//! give the same JSON, numbers equal within 1e-9.

use prism_systems::document::Document;
use prism_systems::sources::Sources;
use prism_systems::view::{self, Filter};
use prism_systems::{changes, ops};
use serde_json::{Map, Value, json};

fn record() -> Value {
    let packed = include_bytes!("parity/python-engine.json.zz");
    let bytes = miniz_oxide::inflate::decompress_to_vec_zlib(packed).expect("the record inflates");
    serde_json::from_slice(&bytes).expect("the record is JSON")
}

/// The case's sources, with each ready board's two projections filled in from the record.
fn sources(case: &Value, boards: &Map<String, Value>) -> Sources {
    let mut pool = case["sources"].clone();
    for entry in pool["boards"]
        .as_object_mut()
        .into_iter()
        .flat_map(|b| b.values_mut())
    {
        if let Some(digest) = entry
            .get("board")
            .and_then(Value::as_str)
            .map(str::to_owned)
        {
            let board = &boards[&digest];
            entry["systemInterface"] = board[0].clone();
            entry["occurrences"] = board[1].clone();
        }
    }
    for device in pool["catalog"]["devices"]
        .as_object_mut()
        .into_iter()
        .flat_map(|d| d.values_mut())
    {
        let connectors = device.pointer("/interface/connectors").cloned();
        let is_device = device["isDevice"].as_bool().unwrap_or(false) && connectors.is_some();
        device["connectors"] = connectors.unwrap_or_else(|| json!([]));
        device["isDevice"] = json!(is_device);
    }
    serde_json::from_value(pool).expect("the sources read")
}

fn document(value: &Value) -> Document {
    serde_json::from_value(value.clone()).expect("the document reads")
}

/// The first difference between `actual` and `expected`, by JSON path.
fn diff(path: &str, actual: &Value, expected: &Value) -> Option<String> {
    match (actual, expected) {
        (Value::Number(a), Value::Number(e)) => {
            let (a, e) = (a.as_f64()?, e.as_f64()?);
            ((a - e).abs() > 1e-9 * e.abs().max(1.0)).then(|| format!("{path}: {a} != {e}"))
        }
        (Value::Array(a), Value::Array(e)) => {
            if a.len() != e.len() {
                return Some(format!("{path}: {} items != {}", a.len(), e.len()));
            }
            a.iter()
                .zip(e)
                .enumerate()
                .find_map(|(i, (x, y))| diff(&format!("{path}[{i}]"), x, y))
        }
        (Value::Object(a), Value::Object(e)) => {
            let mut keys: Vec<&String> = a.keys().chain(e.keys()).collect();
            keys.sort();
            keys.dedup();
            keys.into_iter().find_map(|k| match (a.get(k), e.get(k)) {
                (Some(x), Some(y)) => diff(&format!("{path}.{k}"), x, y),
                (x, y) => Some(format!("{path}.{k}: {x:?} != {y:?}")),
            })
        }
        _ => (actual != expected).then(|| format!("{path}: {actual} != {expected}")),
    }
}

fn check(name: &str, actual: &Value, expected: &Value, failures: &mut Vec<String>) {
    if let Some(found) = diff("$", actual, expected) {
        failures.push(format!("{name}: {found}"));
    }
}

fn run_view(case: &Value, boards: &Map<String, Value>, failures: &mut Vec<String>) {
    let name = case["name"].as_str().unwrap_or("?");
    let sources = sources(case, boards);
    let after = prism_systems::view(&document(&case["document"]), &sources);
    if let Some(baseline) = case.get("baseline") {
        let before = prism_systems::view(&document(baseline), &sources);
        let delta = view::delta(&before, &after, after.status);
        check(name, &json!(delta), &case["expectedDelta"], failures);
    }
    let filter: Filter = serde_json::from_value(case.get("filter").cloned().unwrap_or(Value::Null))
        .unwrap_or_default();
    check(
        name,
        &json!(view::filtered(after, &filter)),
        &case["expected"],
        failures,
    );
}

fn run_trace(case: &Value, boards: &Map<String, Value>, failures: &mut Vec<String>) {
    let found = view::trace(
        &document(&case["document"]),
        &sources(case, boards),
        case["pin"].as_str().unwrap_or(""),
    );
    check(
        case["name"].as_str().unwrap_or("?"),
        &json!(found),
        &case["expected"],
        failures,
    );
}

fn run_changes(case: &Value, boards: &Map<String, Value>, failures: &mut Vec<String>) {
    let name = case["name"].as_str().unwrap_or("?");
    let (doc, sources) = (document(&case["document"]), sources(case, boards));
    let review = changes::review(&doc, &sources, case["occurrence"].as_str());
    check(name, &json!(review), &case["expected"], failures);
    check(
        &format!("{name} view"),
        &json!(prism_systems::view(&doc, &sources)),
        &case["expectedView"],
        failures,
    );
}

fn run_apply(case: &Value, failures: &mut Vec<String>) {
    let ops: Vec<Value> = case["ops"].as_array().cloned().unwrap_or_default();
    let result = ops::apply(
        &document(&case["document"]),
        &ops,
        case["actor"].as_str().unwrap_or(""),
        case["now"].as_str().unwrap_or(""),
    );
    let actual = match result {
        Ok(doc) => json!({ "document": doc }),
        Err(refusal) => json!({ "refusal": refusal }),
    };
    let name = format!("{} {}", case["name"].as_str().unwrap_or("?"), case["ops"]);
    check(&name, &actual, &case["expected"], failures);
}

#[test]
fn every_python_case_gives_the_same_answer() {
    let record = record();
    let boards = record["boards"].as_object().expect("boards");
    let mut failures = Vec::new();
    let cases = record["cases"].as_array().expect("cases");
    for case in cases {
        match case["kind"].as_str() {
            Some("view") => run_view(case, boards, &mut failures),
            Some("trace") => run_trace(case, boards, &mut failures),
            Some("changes") => run_changes(case, boards, &mut failures),
            Some("apply") => run_apply(case, &mut failures),
            other => failures.push(format!("unknown case kind {other:?}")),
        }
    }
    assert!(cases.len() >= 80, "the record holds {} cases", cases.len());
    assert!(
        failures.is_empty(),
        "{} of {} cases differ:\n{}",
        failures.len(),
        cases.len(),
        failures.join("\n")
    );
}
