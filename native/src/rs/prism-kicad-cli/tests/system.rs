//! `system` (cli-spec.md §5.11): one System Builder engine call per request.

mod support;

use serde_json::{Value, json};
use support::{repo, run, s, scratch};

const EXAMPLES: &str = "native/contracts/prism/examples";

fn example(name: &str) -> Value {
    let path = repo().join(EXAMPLES).join(name);
    serde_json::from_slice(&std::fs::read(path).unwrap()).unwrap()
}

fn request_file(label: &str, request: &Value) -> std::path::PathBuf {
    let path = scratch(label).join("engine.json");
    std::fs::write(&path, serde_json::to_vec(request).unwrap()).unwrap();
    path
}

#[test]
fn the_example_request_gives_the_example_result() {
    let path = repo()
        .join(EXAMPLES)
        .join("SystemEngineRequestA0.example.json");
    let first = run(&["system", "--request", s(&path)]);
    assert_eq!(first.code, 0, "{:?}", first.diagnostics);
    assert_eq!(first.document, example("SystemEngineResultA0.example.json"));
    let second = run(&["system", "--request", s(&path)]);
    assert_eq!(first.stdout, second.stdout, "idempotent");
}

#[test]
fn a_refused_batch_is_a_result() {
    let mut request = example("SystemEngineRequestA0.example.json");
    let document = request["operation"]["document"].clone();
    request["operation"] = json!({
        "kind": "apply",
        "document": document,
        "ops": r#"[{"op": "rename-occurrence", "id": "absent", "name": "X"}]"#,
        "actor": "tester",
        "now": "2026-12-03T00:00:00Z",
    });
    let path = request_file("system-refused", &request);
    let refused = run(&["system", "--request", s(&path)]);
    assert_eq!(refused.code, 0);
    assert_eq!(refused.document["result"]["kind"], "refused");
    assert_eq!(refused.document["result"]["refusal"]["index"], 0);
}

#[test]
fn bad_requests_exit_three() {
    let mut request = example("SystemEngineRequestA0.example.json");
    request["operation"]["document"] = json!("{not json");
    let path = request_file("system-bad-document", &request);
    let bad = run(&["system", "--request", s(&path)]);
    assert_eq!(bad.code, 3);
    assert_eq!(bad.code_field(), "input-invalid");

    request["operation"]["surprise"] = json!(true);
    let path = request_file("system-unknown-field", &request);
    let unknown = run(&["system", "--request", s(&path)]);
    assert_eq!(unknown.code, 3);
    assert_eq!(unknown.code_field(), "input-invalid");
}
