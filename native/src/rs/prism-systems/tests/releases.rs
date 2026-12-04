//! Releases and nesting (P1-07, PHASE1-DESIGN §8): what a release freezes, what
//! blocks one, and the cycle guard on the ops that place or move a package.

mod common;

use common::{case, document};
use prism_systems::ops::{self, Nesting};
use prism_systems::release::release;
use prism_systems::request;
use serde_json::{Value, json};

fn reasons(made: &prism_systems::release::Release) -> Vec<&str> {
    made.blockers.iter().map(|b| b.reason).collect()
}

#[test]
fn a_release_lists_every_system_its_packages_contain() {
    let (doc, mut sources, _) = case("package");
    sources.releases.get_mut("sys_in@1").unwrap().contains = vec!["sys_deep".to_owned()];
    let made = release(&document(&doc), &sources, "sys_top");
    assert_eq!(made.contains, ["sys_deep", "sys_in"]);
    assert!(made.blockers.is_empty(), "{:?}", made.blockers);
    assert_eq!(made.view.status, "ready");
}

#[test]
fn a_package_that_contains_the_system_blocks_its_release() {
    let (doc, mut sources, _) = case("package");
    sources.releases.get_mut("sys_in@1").unwrap().contains = vec!["sys_top".to_owned()];
    let made = release(&document(&doc), &sources, "sys_top");
    assert_eq!(reasons(&made), ["cycle"]);
    assert_eq!(
        reasons(&release(&document(&doc), &sources, "sys_in")),
        ["cycle"]
    );
}

#[test]
fn open_errors_and_pending_sources_block_a_release() {
    let (doc, sources, _) = case("package-missing");
    let made = release(&document(&doc), &sources, "sys_top");
    assert_eq!(reasons(&made), ["errors"]);
    assert_eq!(made.blockers[0].detail, "1 unaccepted error");
    let (doc, sources, _) = case("pending");
    assert_eq!(
        reasons(&release(&document(&doc), &sources, "sys_top"))[0],
        "pending"
    );
}

fn nesting() -> Nesting {
    Nesting {
        system: "sys_top".to_owned(),
        containing: vec!["sys_mid@2".to_owned()],
    }
}

fn place(
    doc: &Value,
    system: &str,
    number: i64,
    nest: Option<&Nesting>,
) -> Result<Value, ops::Refusal> {
    let batch = [
        json!({"op": "add-occurrence", "id": "p9", "kind": "package", "name": "P9",
                        "source": {"systemId": system, "release": number}}),
    ];
    ops::apply_nested(&document(doc), &batch, "ana", "2026-12-03T00:00:00Z", nest).map(|d| json!(d))
}

#[test]
fn placing_a_package_that_contains_the_system_is_refused() {
    let (doc, _, _) = case("package");
    let nest = nesting();
    let own = place(&doc, "sys_top", 1, Some(&nest)).unwrap_err();
    assert_eq!(
        (own.reason.as_str(), own.detail.as_str()),
        ("cycle", "a system cannot contain itself")
    );
    let deep = place(&doc, "sys_mid", 2, Some(&nest)).unwrap_err();
    assert_eq!(deep.reason, "cycle");
    assert_eq!(deep.detail, "release 2 of sys_mid contains this system");
    assert!(place(&doc, "sys_mid", 1, Some(&nest)).is_ok());
    assert!(place(&doc, "sys_top", 1, None).is_ok());
}

#[test]
fn moving_a_package_to_a_release_that_contains_the_system_is_refused() {
    let (doc, _, _) = case("package");
    let nest = Nesting {
        system: "sys_top".to_owned(),
        containing: vec!["sys_in@3".to_owned()],
    };
    let accept = |to: i64| {
        let batch = [json!({"op": "accept-change", "id": "pkg", "to": to})];
        ops::apply_nested(
            &document(&doc),
            &batch,
            "ana",
            "2026-12-03T00:00:00Z",
            Some(&nest),
        )
    };
    assert_eq!(accept(3).unwrap_err().reason, "cycle");
    let moved = json!(accept(2).unwrap());
    let pkg = moved["occurrences"]
        .as_array()
        .unwrap()
        .iter()
        .find(|o| o["id"] == "pkg")
        .unwrap();
    assert_eq!(pkg["source"]["release"], 2);
}

#[test]
fn the_request_carries_releases_and_nesting() {
    let (doc, _, _) = case("package");
    let text = doc.to_string();
    let refused = request::run(json!({"schema": request::REQUEST_SCHEMA, "operation": {
        "kind": "apply", "document": text, "actor": "ana", "now": "2026-12-03T00:00:00Z",
        "ops": json!([{"op": "add-occurrence", "id": "p9", "kind": "package", "name": "P9",
                       "source": {"systemId": "sys_top", "release": 1}}]).to_string(),
        "nesting": {"system": "sys_top"}}}))
    .unwrap();
    assert_eq!(refused["result"]["kind"], "refused");
    assert_eq!(refused["result"]["refusal"]["reason"], "cycle");
    let made = request::run(json!({"schema": request::REQUEST_SCHEMA, "operation": {
        "kind": "release", "document": text, "systemId": "sys_top",
        "sources": {"releases": {"sys_in@1": {"exports": [], "contains": ["sys_deep"]}}}}}))
    .unwrap();
    let result = &made["result"];
    assert_eq!(result["kind"], "release");
    assert_eq!(result["contains"], json!(["sys_deep", "sys_in"]));
    assert_eq!(result["scene"]["root"], "base");
    assert_eq!(result["scene"]["occurrences"][1]["kind"], "package");
    assert!(result["view"]["findings"].is_array());
}
