//! `system` (cli-spec.md §5.12): one System Builder engine call per request.

use crate::support::{repo, run, s, scratch};
use serde_json::{Value, json};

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
fn the_example_request_is_answered_the_same_every_time() {
    let path = repo()
        .join(EXAMPLES)
        .join("SystemEngineRequestA0.example.json");
    let first = run(&["system", "--request", s(&path)]);
    assert_eq!(first.code, 0, "{:?}", first.diagnostics);
    assert_eq!(first.document["result"]["kind"], "view");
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

#[test]
fn a_revision_is_a_result() {
    let mut request = example("SystemEngineRequestA0.example.json");
    let operation = request["operation"].clone();
    request["operation"] = json!({
        "kind": "revision",
        "document": operation["document"],
        "sources": operation["sources"],
        "systemId": "sys_top",
    });
    let path = request_file("system-revision", &request);
    let made = run(&["system", "--request", s(&path)]);
    assert_eq!(made.code, 0, "{:?}", made.diagnostics);
    assert_eq!(made.document["result"]["kind"], "revision");
    assert!(made.document["result"]["blockers"].is_array());

    let mut cycle = example("SystemEngineRequestA0.example.json");
    cycle["operation"] = json!({
        "kind": "apply",
        "document": operation["document"],
        "ops": r#"[{"op": "add-occurrence", "id": "p9", "kind": "package", "name": "P9", "source": {"systemId": "sys_top", "revision": 1}}]"#,
        "actor": "tester",
        "now": "2026-12-03T00:00:00Z",
        "nesting": {"system": "sys_top", "containing": []},
    });
    let path = request_file("system-cycle", &cycle);
    let refused = run(&["system", "--request", s(&path)]);
    assert_eq!(refused.code, 0, "{:?}", refused.diagnostics);
    assert_eq!(refused.document["result"]["refusal"]["reason"], "cycle");
}

#[test]
fn a_trace_and_a_net_search_are_results() {
    let mut request = example("SystemEngineRequestA0.example.json");
    let operation = request["operation"].clone();
    let mut ask = |label: &str, kind: &str, extra: Value| {
        let mut asked = json!({ "kind": kind, "document": operation["document"],
                                "sources": operation["sources"], "packages": {} });
        asked
            .as_object_mut()
            .unwrap()
            .extend(extra.as_object().unwrap().clone());
        request["operation"] = asked;
        let path = request_file(label, &request);
        let answer = run(&["system", "--request", s(&path)]);
        assert_eq!(answer.code, 0, "{:?}", answer.diagnostics);
        answer.document["result"].clone()
    };
    let found = ask("system-nets", "nets", json!({ "query": "cc1", "limit": 5 }));
    let start = found["nets"][0]["start"].clone();
    assert!(start["net"].is_string(), "{found}");
    let trace = ask("system-trace", "trace", json!({ "start": start }));
    let segments = trace["trace"]["segments"].as_array().unwrap();
    assert_eq!(segments.len(), 2, "both boards of the mate");
    assert_eq!(segments[1]["from"]["connection"]["id"], "c1");
    let none = json!({ "start": { "at": "power", "net": "no such net" } });
    assert!(ask("system-no-trace", "trace", none)["trace"].is_null());
}

fn check_raw_view([head, line]: &[String; 2], view: &Value) {
    let head: Value = serde_json::from_str(head).unwrap();
    assert_eq!((&head["ok"], &head["reqId"]), (&json!(true), &json!(7)));
    assert!(head.get("document").is_none());
    assert_eq!(head["status"], view["status"]);
    assert_eq!(head["bytes"], json!(line.len() - 1));
    assert_eq!(&serde_json::from_str::<Value>(line).unwrap(), view);
}

#[test]
fn serve_caches_boards_by_path_and_answers_as_a_request_file_does() {
    use std::io::{BufRead, BufReader, Write};
    use std::process::{Command, Stdio};

    let mut req = example("SystemEngineRequestA0.example.json");
    let path = request_file("system-serve-request", &req);
    let expected = run(&["system", "--request", s(&path)]).document;
    let dir = scratch("system-serve-boards");
    let boards = req["operation"]["sources"]["boards"]
        .as_object_mut()
        .unwrap();
    let (board_key, board_val) = boards.iter().next().unwrap();
    let board_key = board_key.clone();
    let si_path = dir.join("system-interface.json");
    let occ_path = dir.join("occurrences.json");
    std::fs::write(
        &si_path,
        serde_json::to_vec(&board_val["systemInterface"]).unwrap(),
    )
    .unwrap();
    std::fs::write(
        &occ_path,
        serde_json::to_vec(&board_val["occurrences"]).unwrap(),
    )
    .unwrap();
    boards.insert(
        board_key.clone(),
        json!({ "status": "ready", "cached": true }),
    );

    let mut child = Command::new(env!("CARGO_BIN_EXE_prism-kicad"))
        .args(["system", "--serve"])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .unwrap();
    let mut stdin = child.stdin.take().unwrap();
    let mut stdout = BufReader::new(child.stdout.take().unwrap());
    let mut next = || {
        let mut line = String::new();
        stdout.read_line(&mut line).unwrap();
        line
    };
    let mut send = |msg: Value| -> [String; 2] {
        writeln!(stdin, "{}", serde_json::to_string(&msg).unwrap()).unwrap();
        stdin.flush().unwrap();
        let raw = msg["rawView"] == true;
        [next(), if raw { next() } else { String::new() }]
    };
    let mut ask = |msg: Value| -> Value { serde_json::from_str(&send(msg)[0]).unwrap() };

    // 1. Before caching, run reports cache-miss with the missing board key.
    let miss = ask(json!({ "kind": "run", "request": req }));
    assert_eq!(miss["ok"], false);
    assert_eq!(miss["code"], "cache-miss");
    assert_eq!(miss["missing"], json!([board_key]));

    // 2. put-board loads from disk, caches it, and returns extracted MPNs.
    let put = ask(json!({
        "kind": "put-board",
        "key": board_key,
        "systemInterfacePath": s(&si_path),
        "occurrencesPath": s(&occ_path),
    }));
    assert_eq!(put["ok"], true);
    assert!(
        put["mpns"]
            .as_array()
            .unwrap()
            .iter()
            .any(|m| m == "USB4056-03-A")
    );

    // 3. Subsequent runs reuse the cached board and match --request byte-for-byte.
    let hit1 = ask(json!({ "kind": "run", "request": req }));
    assert_eq!(hit1["ok"], true);
    assert_eq!(hit1["document"], expected);

    let hit2 = ask(json!({ "kind": "run", "request": req }));
    assert_eq!(hit2["ok"], true);
    assert_eq!(hit2["document"], expected);

    // 4. A raw view is the same view on a line of its own, after one that says how long it is.
    let raw = json!({ "kind": "run", "reqId": 7, "rawView": true, "request": req });
    check_raw_view(&send(raw), &expected["result"]["view"]);

    drop(stdin);
    assert!(child.wait().unwrap().success());
}

#[test]
fn serve_reads_the_tall_parts_of_a_model() {
    use std::io::Write;
    use std::process::{Command, Stdio};
    let model = scratch("tall-parts").join("components.glb");
    let json = json!({
        "scenes": [{ "nodes": [0] }],
        "nodes": [{ "children": [1] }, { "name": "J1", "mesh": 0 }],
        "meshes": [{ "primitives": [{ "attributes": { "POSITION": 0 } }] }],
        "accessors": [{ "min": [0, 0, 0], "max": [0.01, 0.02, 0.03] }],
    })
    .to_string();
    let mut file = b"glTF\x02\0\0\0\0\0\0\0".to_vec();
    file.extend(u32::try_from(json.len()).unwrap().to_le_bytes());
    file.extend(b"JSON");
    file.extend(json.as_bytes());
    std::fs::write(&model, file).unwrap();
    let ask = |path: &std::path::Path| -> Value {
        let mut child = Command::new(env!("CARGO_BIN_EXE_prism-kicad"))
            .args(["system", "--serve"])
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .spawn()
            .unwrap();
        let request = json!({ "kind": "tall-parts", "path": path, "reqId": 7 });
        writeln!(child.stdin.take().unwrap(), "{request}").unwrap();
        serde_json::from_slice(&child.wait_with_output().unwrap().stdout).unwrap()
    };
    let bounds = json!({ "minMm": [0.0, -30.0, 0.0], "maxMm": [10.0, 0.0, 20.0] });
    assert_eq!(
        ask(&model),
        json!({ "ok": true, "reqId": 7, "parts": [{ "name": "J1", "boundsMm": bounds }] })
    );
    assert_eq!(
        ask(&model.with_extension("none"))["code"],
        "board-load-failed"
    );
}
