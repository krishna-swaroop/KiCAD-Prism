//! Revisions and nesting: what a revision freezes, what
//! blocks one, and the cycle guard on the ops that place or move a package.

mod common;

use common::{case, document};
use prism_systems::changes;
use prism_systems::ops::{self, Nesting};
use prism_systems::request;
use prism_systems::revision::revision;
use serde_json::{Value, json};

fn reasons(made: &prism_systems::revision::Revision) -> Vec<&str> {
    made.blockers.iter().map(|b| b.reason).collect()
}

#[test]
fn a_revision_lists_every_system_its_packages_contain() {
    let (doc, mut sources, _) = case("package");
    sources.revisions.get_mut("sys_in@1").unwrap().contains = vec!["sys_deep".to_owned()];
    let made = revision(&document(&doc), &sources, "sys_top");
    assert_eq!(made.contains, ["sys_deep", "sys_in"]);
    assert!(made.blockers.is_empty(), "{:?}", made.blockers);
    assert_eq!(made.view.status, "ready");
}

#[test]
fn a_package_that_contains_the_system_blocks_its_revision() {
    let (doc, mut sources, _) = case("package");
    sources.revisions.get_mut("sys_in@1").unwrap().contains = vec!["sys_top".to_owned()];
    let made = revision(&document(&doc), &sources, "sys_top");
    assert_eq!(reasons(&made), ["cycle"]);
    assert_eq!(
        reasons(&revision(&document(&doc), &sources, "sys_in")),
        ["cycle"]
    );
}

#[test]
fn open_errors_and_pending_sources_block_a_revision() {
    let (doc, sources, _) = case("package-missing");
    let made = revision(&document(&doc), &sources, "sys_top");
    assert_eq!(reasons(&made), ["errors"]);
    assert_eq!(made.blockers[0].detail, "1 unaccepted error");
    let (doc, sources, _) = case("pending");
    assert_eq!(
        reasons(&revision(&document(&doc), &sources, "sys_top"))[0],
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
                        "source": {"systemId": system, "revision": number}}),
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
    assert_eq!(deep.detail, "revision 2 of sys_mid contains this system");
    assert!(place(&doc, "sys_mid", 1, Some(&nest)).is_ok());
    assert!(place(&doc, "sys_top", 1, None).is_ok());
}

#[test]
fn moving_a_package_to_a_revision_that_contains_the_system_is_refused() {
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
    assert_eq!(pkg["source"]["revision"], 2);
}

#[test]
fn the_request_carries_revisions_and_nesting() {
    let (doc, _, _) = case("package");
    let text = doc.to_string();
    let refused = request::run(json!({"schema": request::REQUEST_SCHEMA, "operation": {
        "kind": "apply", "document": text, "actor": "ana", "now": "2026-12-03T00:00:00Z",
        "ops": json!([{"op": "add-occurrence", "id": "p9", "kind": "package", "name": "P9",
                       "source": {"systemId": "sys_top", "revision": 1}}]).to_string(),
        "nesting": {"system": "sys_top"}}}))
    .unwrap();
    let refused = json!(refused);
    assert_eq!(refused["result"]["kind"], "refused");
    assert_eq!(refused["result"]["refusal"]["reason"], "cycle");
    let made = request::run(json!({"schema": request::REQUEST_SCHEMA, "operation": {
        "kind": "revision", "document": text, "systemId": "sys_top",
        "sources": {"revisions": {"sys_in@1": {"exports": [], "contains": ["sys_deep"]}}}}}))
    .unwrap();
    let made = json!(made);
    let result = &made["result"];
    assert_eq!(result["kind"], "revision");
    assert_eq!(result["contains"], json!(["sys_deep", "sys_in"]));
    assert!(result["view"]["findings"].is_array());
}

/// A package whose two ports have these `(pin, net, group)` pins, linked pin 1 to pin 1
/// of a second package with one port per link.
fn linked(ports: [&[(&str, &str, Option<u32>)]; 2]) -> Value {
    let port = |name: &str, board: &str, pins: &[(&str, &str, Option<u32>)]| {
        let pins: Vec<Value> = pins
            .iter()
            .map(|(n, net, group)| match group {
                Some(g) => json!({"number": n, "name": null, "type": null, "net": net, "group": g}),
                None => json!({"number": n, "name": null, "type": null, "net": net}),
            })
            .collect();
        json!({"id": name, "name": name, "end": {"occ": board, "conn": "J1"}, "pins": pins,
               "connector": null, "path": [board]})
    };
    let occ = |id: &str| json!({"id": id, "kind": "package", "name": id, "source": {"systemId": format!("sys_{id}"), "revision": 1}});
    let link = |id: &str, conn: &str| {
        json!({"id": id, "kind": "link", "a": {"occ": "p", "conn": conn}, "b": {"occ": "q", "conn": conn},
               "mapping": {"kind": "pin-map", "pinMap": {"1": "1"}}})
    };
    let (mut doc, _, _) = case("package");
    doc["occurrences"] = json!([occ("p"), occ("q")]);
    doc["connections"] = json!([link("l1", "X1"), link("l2", "X2")]);
    doc["exports"] = json!([{"id": "e1", "name": "E1", "end": {"occ": "p", "conn": "X1"}},
                            {"id": "e2", "name": "E2", "end": {"occ": "p", "conn": "X2"}}]);
    doc["subports"] = json!([]);
    doc["acceptedFindings"] = json!([]);
    let answer = request::run(json!({"schema": request::REQUEST_SCHEMA, "operation": {
        "kind": "view", "document": doc.to_string(), "sources": {"revisions": {
            "sys_p@1": {"exports": [port("X1", "a", ports[0]), port("X2", "b", ports[1])]},
            "sys_q@1": {"exports": [port("X1", "c", &[("1", "S1", Some(0))]),
                                    port("X2", "d", &[("1", "S2", Some(1))])]}}}}}))
    .unwrap();
    json!(answer)["result"]["view"].clone()
}

fn row_nets(view: &Value) -> [&Value; 2] {
    [0, 1].map(|i| &view["connections"][i]["pins"][0]["net"])
}

#[test]
fn a_net_joined_inside_a_package_is_one_net_outside_it() {
    let view = linked([&[("1", "GND", Some(0))], &[("1", "GND_3", Some(0))]]);
    let [a, b] = row_nets(&view);
    assert_eq!(a, b);
    let groups = [0, 1].map(|i| &view["exports"][i]["pins"][0]["group"]);
    assert_eq!(groups[0], groups[1]);
}

#[test]
fn boards_in_a_package_that_reuse_a_net_name_stay_apart() {
    let view = linked([&[("1", "/CLK", Some(0))], &[("1", "/CLK", Some(1))]]);
    let [a, b] = row_nets(&view);
    assert_ne!(a, b);
    assert_eq!(view["connections"][0]["pins"][0]["a"]["net"], "/CLK");
    let groups = [0, 1].map(|i| &view["exports"][i]["pins"][0]["group"]);
    assert_ne!(groups[0], groups[1]);
}

#[test]
fn a_package_whose_connector_now_faces_another_way_says_so() {
    let (mut doc, _, _) = case("package");
    doc["occurrences"] = json!([{"id": "p", "kind": "package", "name": "p", "source": {"systemId": "sys_p", "revision": 1}}]);
    for part in ["connections", "exports", "subports", "acceptedFindings"] {
        doc[part] = json!([]);
    }
    let port = |normal: [f64; 3]| {
        json!({"exports": [{"id": "X1", "name": "X1", "end": {"occ": "a", "conn": "J1"}, "path": ["a"],
            "pins": [{"number": "1", "name": null, "type": null, "net": "S1"}],
            "connector": {"at": {"pointMm": [1.0, 2.0, 3.0], "normal": normal, "source": "body"}}}]})
    };
    let moved = |to: [f64; 3]| {
        let sources = serde_json::from_value(json!({"latestRevisions": {"sys_p": 2},
            "revisions": {"sys_p@1": port([0.0, 0.0, 1.0]), "sys_p@2": port(to)}}))
        .unwrap();
        let review = json!(changes::review(&document(&doc), &sources, None));
        review[0]["interface"]["connectorsChanged"].clone()
    };
    assert_eq!(moved([0.0, 0.0, 1.0]), json!([]));
    assert_eq!(moved([1.0, 0.0, 0.0])[0]["datumMoved"], true);
}
