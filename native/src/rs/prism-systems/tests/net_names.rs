//! P1-18: pins whose nets have different names make one finding per mate, so one acceptance covers them all.

mod common;

use common::{case, document};
use serde_json::{Value, json};

fn net_name_findings(
    doc: &Value,
    sources: &prism_systems::sources::Sources,
) -> (Vec<Value>, Value) {
    let view = json!(prism_systems::view(&document(doc), sources));
    let found = view["findings"]
        .as_array()
        .unwrap()
        .iter()
        .filter(|f| f["code"] == "mate.net-name-differs")
        .cloned()
        .collect();
    (found, view["counts"].clone())
}

#[test]
fn a_mate_with_many_renamed_pins_is_one_finding() {
    let (doc, sources, _) = case("opposite");
    let (found, counts) = net_name_findings(&doc, &sources);
    assert_eq!(found.len(), 1, "{found:#?}");
    let finding = &found[0];
    assert_eq!(finding["key"], "mate.net-name-differs:m1");
    assert_eq!(finding["severity"], "warning");
    assert_eq!(finding["items"], json!(["m1"]));
    let message = finding["message"].as_str().unwrap();
    assert!(
        message.starts_with("m1: 120 pins join nets with different names: "),
        "{message}"
    );
    assert_eq!(message.matches(" ↔ ").count(), 3, "{message}");
    assert!(message.ends_with("; 117 more"), "{message}");
    assert_eq!(counts["warning"], 1);
}

#[test]
fn accepting_the_mate_finding_covers_every_pin() {
    let (mut doc, sources, _) = case("opposite");
    doc["acceptedFindings"] = json!([{ "key": "mate.net-name-differs:m1", "note": "renamed on purpose",
                                       "by": "ana", "at": "2026-12-04T00:00:00Z" }]);
    let (found, counts) = net_name_findings(&doc, &sources);
    assert_eq!(found[0]["accepted"]["note"], "renamed on purpose");
    assert_eq!(counts["warning"], 0);
    assert_eq!(counts["accepted"], 1);
}

#[test]
fn no_recorded_case_has_a_per_pin_key_for_a_grouped_finding() {
    let record = common::record();
    let boards = record["boards"].as_object().unwrap().clone();
    let mut seen = 0;
    for case in record["cases"].as_array().unwrap() {
        if case["kind"] != "view" {
            continue;
        }
        let sources = common::sources(case, &boards);
        let view = json!(prism_systems::view(&document(&case["document"]), &sources));
        for finding in view["findings"].as_array().unwrap() {
            let key = finding["key"].as_str().unwrap();
            for code in ["mate.net-name-differs", "mate.one-side-unconnected"] {
                if let Some(subject) = key.strip_prefix(&format!("{code}:")) {
                    seen += 1;
                    assert!(!subject.contains(':'), "{key}");
                }
            }
        }
    }
    assert!(seen > 0);
}

#[test]
fn an_accepted_renamed_pin_leaves_the_grouped_finding() {
    let (mut doc, sources, _) = case("opposite");
    let view = json!(prism_systems::view(&document(&doc), &sources));
    let a = &view["connections"][0]["pins"][0]["a"];
    let key = format!(
        "mate.pin-renamed:m1/{}/{}",
        view["connections"][0]["a"]["conn"].as_str().unwrap(),
        a["number"].as_str().unwrap()
    );
    doc["acceptedFindings"] =
        json!([{ "key": key, "note": "same signal", "by": "ana", "at": "2026-12-07T00:00:00Z" }]);
    let (found, _) = net_name_findings(&doc, &sources);
    let message = found[0]["message"].as_str().unwrap();
    assert!(
        message.starts_with("m1: 119 pins join nets with different names: "),
        "{message}"
    );
}
