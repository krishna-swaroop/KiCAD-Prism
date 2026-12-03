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
