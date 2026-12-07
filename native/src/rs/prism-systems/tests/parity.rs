//! The Rust engine against the Python engine it replaces (P1-17).
//!
//! `tests/parity/python-engine.json.zz` holds every case the Python engine's
//! tests ran (views, filters, deltas, traces, change reviews and op batches),
//! with what Python answered; `tests/parity/capture.py` made it. Each case must
//! give the same JSON, numbers equal within 1e-9.

mod common;

use common::{document, record, sources};
use prism_systems::view::{self, Filter};
use prism_systems::{changes, ops};
use serde_json::{Map, Value, json};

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

/// The record predates P1-16 (D35), which added `mapping` to connections and `action` to
/// findings, and regrouped `conn.part-unresolved` per MPN, and P1-18, which regrouped
/// `mate.net-name-differs` and `mate.one-side-unconnected` per mate (`tests/net_names.rs`). The new fields are dropped when
/// null; where either side has a regrouped finding, those findings and the counts they feed
/// are left out of both sides. Everything else must still match the record.
const REGROUPED: [&str; 3] = [
    "conn.part-unresolved",
    "mate.net-name-differs",
    "mate.one-side-unconnected",
];

/// Findings introduced after the Python parity snapshot was frozen (e.g. board safety checks
/// that flag synthetic test fixtures where schematic `nets` were edited without `pcbNets`).
const POST_PARITY_FINDINGS: [&str; 5] = [
    "board.pcb-net-mismatch",
    "board.pin-net-ambiguous",
    "conn.dnp-used",
    "erc.",
    "power.",
];

fn is_regrouped(text: &str) -> bool {
    REGROUPED.iter().any(|code| text.starts_with(code))
}

fn is_post_parity_finding(value: &Value) -> bool {
    value
        .get("code")
        .and_then(Value::as_str)
        .or_else(|| value.as_str())
        .is_some_and(|code| POST_PARITY_FINDINGS.iter().any(|p| code.starts_with(p)))
}

/// Whether a member stays: not a null `action`/`mapping`, not `unpaired` (P1-08) or
/// `subportSuggestions` (P1-15) or `suggestions` (P1-14) or an export's `path` (F20), and,
/// when regrouped, not counts.
fn kept_member(key: &str, value: &Value, regrouped: bool) -> bool {
    let new_null = (["action", "mapping"].contains(&key) && value.is_null())
        || [
            "unpaired",
            "subportSuggestions",
            "suggestions",
            "path",
            "fingerprint",
        ]
        .contains(&key);
    let counts =
        key == "counts" || (["before", "after"].contains(&key) && value.get("info").is_some());
    !new_null && !(regrouped && counts)
}

/// Whether an item stays: when regrouped, not a regrouped finding or key; never a post-parity finding.
fn kept_item(value: &Value, regrouped: bool) -> bool {
    if is_post_parity_finding(value) {
        return false;
    }
    let found = value
        .get("code")
        .and_then(Value::as_str)
        .or_else(|| value.as_str())
        .is_some_and(is_regrouped);
    !(regrouped && found)
}

fn before_p1_16(value: &Value, regrouped: bool) -> Value {
    match value {
        Value::Object(map) => Value::Object(
            map.iter()
                .filter(|(k, v)| kept_member(k, v, regrouped))
                .map(|(k, v)| (k.clone(), before_p1_16(v, regrouped)))
                .collect(),
        ),
        Value::Array(items) => Value::Array(
            items
                .iter()
                .filter(|v| kept_item(v, regrouped))
                .map(|v| before_p1_16(v, regrouped))
                .collect(),
        ),
        other => other.clone(),
    }
}

fn has_regrouped(value: &Value) -> bool {
    let text = value.to_string();
    REGROUPED.iter().any(|code| text.contains(code))
}

fn check(name: &str, actual: &Value, expected: &Value, failures: &mut Vec<String>) {
    check_with(name, actual, expected, false, failures);
}

/// [`check`]; `regrouped` also holds when a filter hid the regrouped findings that the counts include.
fn check_with(
    name: &str,
    actual: &Value,
    expected: &Value,
    regrouped: bool,
    failures: &mut Vec<String>,
) {
    let regrouped = regrouped || has_regrouped(actual) || has_regrouped(expected);
    let (actual, expected) = (
        &before_p1_16(actual, regrouped),
        &before_p1_16(expected, regrouped),
    );
    if let Some(found) = diff("$", actual, expected) {
        failures.push(format!("{name}: {found}"));
    }
}

/// The view without what phase 3 added after the record was made: the `placement`
/// block, the exports' `bodyDatum` (P3-02b) and the `place.*` findings, taken out of
/// the counts too.
fn before_phase3(mut view: Value) -> Value {
    let Some(object) = view.as_object_mut() else {
        return view;
    };
    object.remove("placement");
    for export in object
        .get_mut("exports")
        .and_then(Value::as_array_mut)
        .into_iter()
        .flatten()
    {
        if let Some(c) = export.get_mut("connector").and_then(Value::as_object_mut) {
            c.remove("bodyDatum");
        }
    }
    let mut removed: Vec<(String, bool)> = Vec::new();
    if let Some(findings) = object.get_mut("findings").and_then(Value::as_array_mut) {
        findings.retain(|f| {
            let place = f["code"].as_str().is_some_and(|c| c.starts_with("place."));
            if place {
                let severity = f["severity"].as_str().unwrap_or("").to_owned();
                removed.push((severity, !f["accepted"].is_null()));
            }
            !place
        });
    }
    if let Some(counts) = object.get_mut("counts").and_then(Value::as_object_mut) {
        for (severity, accepted) in removed {
            let key = if accepted {
                "accepted".to_owned()
            } else {
                severity
            };
            if let Some(n) = counts.get(&key).and_then(Value::as_i64) {
                counts.insert(key, json!(n - 1));
            }
        }
    }
    view
}

/// [`before_phase3`] on the engine's own view, for deltas.
fn strip_phase3(mut view: prism_systems::out::View) -> prism_systems::out::View {
    use prism_systems::out::Severity;
    view.placement = None;
    for export in &mut view.exports {
        if let Some(c) = export.connector.as_mut() {
            c.body_datum = None;
        }
    }
    for f in view
        .findings
        .iter()
        .filter(|f| f.code.starts_with("place."))
    {
        match (f.accepted.is_some(), f.severity) {
            (true, _) => view.counts.accepted -= 1,
            (false, Severity::Error) => view.counts.error -= 1,
            (false, Severity::Warning) => view.counts.warning -= 1,
            (false, Severity::Info) => view.counts.info -= 1,
        }
    }
    view.findings.retain(|f| !f.code.starts_with("place."));
    view
}

fn run_view(case: &Value, boards: &Map<String, Value>, failures: &mut Vec<String>) {
    let name = case["name"].as_str().unwrap_or("?");
    let sources = sources(case, boards);
    let after = strip_phase3(prism_systems::view(&document(&case["document"]), &sources));
    if let Some(baseline) = case.get("baseline") {
        let before = strip_phase3(prism_systems::view(&document(baseline), &sources));
        let delta = view::delta(&before, &after, after.status);
        check(name, &json!(delta), &case["expectedDelta"], failures);
    }
    let filter: Filter = serde_json::from_value(case.get("filter").cloned().unwrap_or(Value::Null))
        .unwrap_or_default();
    let unfiltered = has_regrouped(&json!(after));
    check_with(
        name,
        &before_phase3(json!(view::filtered(after, &filter))),
        &case["expected"],
        unfiltered,
        failures,
    );
}

fn run_trace(case: &Value, boards: &Map<String, Value>, failures: &mut Vec<String>) {
    let found = view::trace(
        &document(&case["document"]),
        &sources(case, boards),
        case["pin"].as_str().unwrap_or(""),
    );
    let mut found = json!(found);
    if let Some(object) = found.as_object_mut() {
        object.remove("hops"); // added after the record (reach order and links)
    }
    check(
        case["name"].as_str().unwrap_or("?"),
        &found,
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
        &before_phase3(json!(prism_systems::view(&doc, &sources))),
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

/// Cases whose recorded answer a later work package changed on purpose. `not-a-connector`
/// (P1-16, `tests/uncatalogued.rs`): a mate names a component that is not detected as a
/// connector; D35 makes a named end a connector, so `mate.end-missing` is gone. `ops-47`
/// (P1-14, `tests/suggestions.rs`): `accept-suggestions` was refused until P1-14. `ops-48`
/// (P1-15, `tests/subports.rs`): `accept-subport-suggestion` was refused until P1-15.
/// `ops-54` (HB-1, `tests/harness_ports.rs`): `connect` kind `harness` is gone (D-H2), so
/// its refusal names the harness block instead.
const SUPERSEDED: [&str; 4] = ["not-a-connector", "ops-47", "ops-48", "ops-54"];

#[test]
fn every_python_case_gives_the_same_answer() {
    let record = record();
    let boards = record["boards"].as_object().expect("boards");
    let mut failures = Vec::new();
    let cases = record["cases"].as_array().expect("cases");
    for case in cases {
        if SUPERSEDED.contains(&case["name"].as_str().unwrap_or("")) {
            continue;
        }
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
