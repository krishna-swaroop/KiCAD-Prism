//! Harnesses: editing one, the nets its wires join, what they are made of, what is wrong
//! with them, and tracing a net wire by wire.

use prism_systems::document::Document;
use prism_systems::ops::{Refusal, apply_checked};
use prism_systems::out::View;
use prism_systems::sources::Sources;
use prism_systems::trace::{Start, Trace, trace};
use serde_json::{Value, json};
use std::collections::BTreeMap;

/// A board from `(connector, [(pin, net)])`. The net `NC` marks a pin kept unconnected.
fn board(connectors: &[(&str, &[(&str, &str)])]) -> Value {
    let components: Vec<Value> = connectors
        .iter()
        .map(|(reference, pins)| {
            let pins: Vec<Value> = pins
                .iter()
                .map(|(pad, net)| {
                    let kept = *net == "NC";
                    let nets = if kept { json!([]) } else { json!([net]) };
                    let name = if kept { "NC".to_owned() } else { format!("P{pad}") };
                    json!({ "pad": pad, "nets": nets, "pinNames": [name] })
                })
                .collect();
            json!({ "reference": reference, "portKey": format!("/{reference}"),
                    "libId": "Connector:C", "value": "", "mpn": format!("{reference}-MPN"), "pins": pins })
        })
        .collect();
    json!({ "status": "ready", "systemInterface": { "components": components },
            "occurrences": { "symbols": [] } })
}

fn part(mpn: &str, harness: Value) -> (String, Value) {
    let part = json!({ "componentId": mpn, "mpn": mpn, "connector": harness["role"].is_null(), "harness": harness });
    (mpn.to_lowercase(), part)
}

fn contact(mpn: &str, thin: &str, thick: &str) -> (String, Value) {
    part(
        mpn,
        json!({ "role": "contact", "contactFamily": "F", "gaugeMinAwg": thin, "gaugeMaxAwg": thick }),
    )
}

/// A part bought with wires whose pinout nobody has written down yet.
fn undrawn(mpn: &str, role: &str) -> (String, Value) {
    let (key, mut found) = part(mpn, json!({ "role": role }));
    found["mount"] = json!("cable");
    (key, found)
}

/// A part bought with wires, 28 AWG and 300 mm: a pre-wired connector, or a cable whose pins go
/// straight through.
fn bought(mpn: &str, colors: &[&str], cable: bool) -> (String, Value) {
    let wires: Vec<Value> = colors
        .iter()
        .enumerate()
        .map(|(i, color)| {
            let pin = (i + 1).to_string();
            let mut wire = json!({ "pin": pin, "color": color, "awg": 28 });
            if cable {
                wire["to"] = json!(pin);
            }
            wire
        })
        .collect();
    let (key, mut found) = part(mpn, json!({ "role": "housing", "odMm": 1.2 }));
    found["pinout"] = json!({ "lengthMm": 300, "wires": wires });
    (key, found)
}

/// Boards A and B, joined by link `l1` with its four pins mapped, and C on `l2`.
fn sources() -> Sources {
    let four = |tag: &str| {
        let nets = [("1", "+12V"), ("2", "GND"), ("3", "CAN_H"), ("4", "CAN_L")];
        nets.map(|(pin, net)| (pin, format!("{net}{tag}")))
    };
    let (a, b) = (four(""), four("_B"));
    let pins = |list: &[(&'static str, String)]| -> Vec<(String, String)> {
        list.iter()
            .map(|(p, n)| ((*p).to_owned(), n.clone()))
            .collect()
    };
    let (a, b) = (pins(&a), pins(&b));
    let refs = |list: &'_ [(String, String)]| -> Vec<(String, String)> { list.to_vec() };
    let make = |conn: &str, list: Vec<(String, String)>| {
        let mut list: Vec<(&str, &str)> =
            list.iter().map(|(p, n)| (p.as_str(), n.as_str())).collect();
        list.push(("5", "NC"));
        board(&[(conn, &list)])
    };
    let parts: serde_json::Map<String, Value> = [
        part("JA-MPN", json!(null)),
        part("HSG", json!({ "role": "housing", "contactFamily": "F" })),
        contact("THIN", "30", "26"),
        contact("THICK", "24", "20"),
        part("WIRE", json!({ "role": "wire", "odMm": 1.0 })),
        part(
            "PIN",
            json!({ "role": "contact", "contactFamily": "F", "gaugeMinAwg": "30", "gaugeMaxAwg": "20",
                    "stripMm": 4.0, "insertionMm": 4.5 }),
        ),
        part(
            "SMALL",
            json!({ "role": "seal", "diameterMinMm": 0.5, "diameterMaxMm": 1.5 }),
        ),
        part(
            "BIG",
            json!({ "role": "seal", "diameterMinMm": 4.0, "diameterMaxMm": 6.0 }),
        ),
        part("SHELL", json!({ "role": "backshell", "entryMm": 12.0 })),
        part(
            "RATED",
            json!({ "role": "wire", "odMm": 1.0, "voltageV": 10.0, "bendRadiusMm": 12.0 }),
        ),
        part(
            "WALLED",
            json!({ "role": "sleeve", "diameterMaxMm": 9.0, "wallMm": 1.0 }),
        ),
        part(
            "SLEEVE",
            json!({ "role": "sleeve", "diameterMinMm": 3.0, "diameterMaxMm": 6.0 }),
        ),
        part(
            "SHRINK",
            json!({ "role": "heat-shrink", "diameterMaxMm": 9.0, "shrinkRatio": 2.0 }),
        ),
        bought("PIGTAIL", &["black", "red", "white", "green"], false),
        bought("CABLE", &["black", "red", "white", "green"], true),
        part("PLAIN", json!(null)),
        undrawn("UNDRAWN", "pre-wired-connector"),
        undrawn("LEAD", "ready-made-cable"),
    ]
    .into_iter()
    .collect();
    serde_json::from_value(json!({
        "boards": { "a@c0ffee1": make("JA", refs(&a)), "b@c0ffee1": make("JB", refs(&b)),
                    "c@c0ffee1": board(&[("JC", &[("1", "+12V_C")])]) },
        "catalog": { "parts": parts,
                     "pairs": { "JA-MPN|HSG": {}, "HSG|JA-MPN": {}, "JA-MPN|UNDRAWN": {}, "JA-MPN|LEAD": {} } } }))
    .expect("the sources read")
}

fn apply(doc: &Value, batch: &Value) -> Result<Value, Refusal> {
    let doc: Document = serde_json::from_value(doc.clone()).expect("the document reads");
    let ops = batch.as_array().expect("a batch");
    apply_checked(&doc, ops, "me", "now", None, Some(&sources())).map(|d| json!(d))
}

fn done(doc: &Value, batch: &Value) -> Value {
    apply(doc, batch).unwrap_or_else(|r| panic!("{}: {}", r.reason, r.detail))
}

fn refused(doc: &Value, batch: &Value) -> (String, String) {
    let refusal = apply(doc, batch).expect_err("the batch is refused");
    (refusal.reason.to_string(), refusal.detail)
}

fn view(doc: &Value) -> View {
    let doc: Document = serde_json::from_value(doc.clone()).expect("the document reads");
    prism_systems::view(&doc, &sources())
}

fn codes(view: &View) -> Vec<&str> {
    let harness = view
        .findings
        .iter()
        .filter(|f| f.code.starts_with("harness."));
    harness.map(|f| f.code).collect()
}

fn base() -> Value {
    let place = |id: &str| {
        json!({ "op": "add-occurrence", "id": id, "kind": "board", "name": id.to_uppercase(),
                "source": { "projectId": id, "commit": "c0ffee1" } })
    };
    done(
        &json!(Document::empty()),
        &json!([place("a"), place("b"), place("c"),
            { "op": "connect", "id": "l1", "kind": "link", "a": { "occ": "a", "conn": "JA" }, "b": { "occ": "b", "conn": "JB" } },
            { "op": "set-mapping", "id": "l1", "mapping": { "1": "1", "2": "2", "3": "3", "4": "4" } },
            { "op": "connect", "id": "l2", "kind": "link", "a": { "occ": "a", "conn": "JA" }, "b": { "occ": "c", "conn": "JC" } },
            { "op": "add-harness", "id": "h1", "name": "Main", "links": ["l1"] }]),
    )
}

fn add(list: &str, items: &Value) -> Value {
    json!({ "op": "add-harness-items", "harness": "h1", "list": list, "items": items })
}

fn set(list: &str, ids: &Value, set: &Value) -> Value {
    json!({ "op": "set-harness-items", "harness": "h1", "list": list, "ids": ids, "set": set })
}

fn cav(at: &str, cavity: &str) -> Value {
    json!({ "at": at, "cavity": cavity })
}

/// The harness with a wire for each mapped pin; C1 is on A, C2 on B.
fn wired() -> Value {
    let wires: Vec<Value> = (1..=4)
        .map(|n| json!({ "a": cav("c1", &n.to_string()), "b": cav("c2", &n.to_string()) }))
        .collect();
    done(&base(), &json!([add("wires", &json!(wires))]))
}

fn follow(doc: &Value, net: &str, through: &[&str]) -> Trace {
    let start = Start {
        at: "a".into(),
        net: Some(net.into()),
        ..Start::default()
    };
    let through: Vec<String> = through.iter().map(|t| (*t).to_owned()).collect();
    let doc: Document = serde_json::from_value(doc.clone()).expect("the document reads");
    trace(&doc, &sources(), &BTreeMap::new(), &start, &through).expect("the net is there")
}

fn reached(trace: &Trace) -> Vec<&str> {
    trace.segments.iter().map(|s| s.at.as_str()).collect()
}

#[test]
fn a_link_in_a_harness_joins_what_its_wires_join() {
    let before = view(&base());
    // Mapped, in a harness, and nothing wired: no net crosses.
    assert!(before.nets.iter().all(|n| n.nets.len() < 2));
    let h = &before.harnesses[0];
    assert_eq!(
        h.ends
            .iter()
            .map(|e| e.designator.as_str())
            .collect::<Vec<_>>(),
        ["C1", "C2"]
    );
    assert_eq!(h.proposed.len(), 4);
    assert!(h.proposed.iter().all(|p| p.basis == "link"));
    assert!(codes(&before).contains(&"harness.link-unwired"));

    let after = view(&wired());
    let can = after
        .nets
        .iter()
        .find(|n| n.nets.iter().any(|x| x.net == "CAN_H"));
    assert_eq!(can.expect("the net is there").nets.len(), 2);
    assert!(after.harnesses[0].proposed.is_empty());
    assert!(!codes(&after).contains(&"harness.link-unwired"));
    // The link says these pins belong together, so their different names are its concern.
    assert!(!codes(&after).contains(&"harness.net-name-differs"));
    let wire = &after.harnesses[0].wires[2];
    assert_eq!(
        (wire.designator.as_str(), wire.signal.as_deref()),
        ("W3", Some("CAN_H"))
    );
}

#[test]
fn a_taken_or_reserved_pin_refuses_a_wire_and_says_why() {
    let doc = wired();
    let on = |cavity: &str, more: Value| {
        let mut wire = json!({ "a": cav("c1", cavity), "b": { "at": "c2", "land": "open" } });
        wire.as_object_mut()
            .unwrap()
            .extend(more.as_object().unwrap().clone());
        json!([add("wires", &json!([wire]))])
    };
    let (reason, detail) = refused(&doc, &on("1", json!({})));
    assert_eq!(reason, "cavity-taken");
    assert!(detail.contains("W1"), "{detail}");
    done(&doc, &on("1", json!({ "shared": true })));

    assert_eq!(refused(&doc, &on("5", json!({}))).0, "reserved-pin");
    let noted = view(&done(&doc, &on("5", json!({ "note": "test point" }))));
    let found = noted
        .findings
        .iter()
        .find(|f| f.code == "harness.reserved-pin");
    assert_eq!(json!(found.expect("it is still shown").severity), "info");
}

#[test]
fn removed_items_come_back_and_their_numbers_are_never_reused() {
    let doc = wired();
    let remove =
        json!([{ "op": "remove-harness-items", "harness": "h1", "list": "wires", "ids": ["w4"] }]);
    let without = done(&doc, &remove);
    let wire = json!({ "a": cav("c1", "4"), "b": cav("c2", "4") });
    let next = done(&without, &json!([add("wires", &json!([wire]))]));
    assert_eq!(next["harnesses"][0]["wires"][3]["id"], "w5");

    let mut old = wire;
    old["id"] = json!("w4");
    assert_eq!(
        refused(&without, &json!([add("wires", &json!([old]))])).0,
        "id-retired"
    );
    let mut back = add("wires", &json!([old]));
    back["restore"] = json!(true);
    assert_eq!(
        done(&without, &json!([back]))["harnesses"],
        doc["harnesses"]
    );

    let content = doc["harnesses"][0].clone();
    let gone = done(&doc, &json!([{ "op": "remove-harness", "id": "h1" }]));
    let again = json!([{ "op": "add-harness", "id": "h1", "restore": true, "name": "Main",
                         "links": ["l1"], "content": content }]);
    assert_eq!(done(&gone, &again)["harnesses"], doc["harnesses"]);
}

#[test]
fn a_harness_put_back_empty_goes_on_counting() {
    let gone = done(&wired(), &json!([{ "op": "remove-harness", "id": "h1" }]));
    let back = json!([{ "op": "add-harness", "id": "h1", "restore": true, "name": "Main", "links": ["l1"] }]);
    let back = done(&gone, &back);
    assert_eq!(back["harnesses"][0]["ends"][0]["id"], "c3");
    let wire = json!([{ "a": cav("c3", "1"), "b": cav("c4", "1") }]);
    let wired = done(&back, &json!([add("wires", &wire)]));
    assert_eq!(wired["harnesses"][0]["wires"][0]["id"], "w5");
}

#[test]
fn a_connector_has_one_end_in_a_harness() {
    let mut content = wired()["harnesses"][0].clone();
    let mut twin = content["ends"][0].clone();
    twin["id"] = json!("c9");
    content["ends"].as_array_mut().unwrap().push(twin);
    let gone = done(&wired(), &json!([{ "op": "remove-harness", "id": "h1" }]));
    let again = json!([{ "op": "add-harness", "id": "h1", "restore": true, "name": "Main",
                         "links": ["l1"], "content": content }]);
    assert_eq!(refused(&gone, &again).0, "id-taken");
}

#[test]
fn a_harness_keeps_what_its_wires_use() {
    let doc = wired();
    let reason = |op: Value| refused(&doc, &json!([op])).0;
    assert_eq!(reason(json!({ "op": "disconnect", "id": "l1" })), "in-use");
    assert_eq!(
        reason(json!({ "op": "set-harness", "id": "h1", "links": [] })),
        "in-use"
    );
    assert_eq!(
        reason(json!({ "op": "add-harness", "id": "h2", "name": "Other", "links": ["l1"] })),
        "in-use"
    );
    let bundles = json!([{ "a": "c1", "b": "c2" }, { "a": "c2", "b": "c1" }]);
    assert_eq!(reason(add("bundles", &bundles)), "loop");
    // A second link brings the end it needs, and shares the one on JA.
    let more = done(
        &doc,
        &json!([{ "op": "set-harness", "id": "h1", "links": ["l1", "l2"] }]),
    );
    assert_eq!(more["harnesses"][0]["ends"].as_array().unwrap().len(), 3);
}

#[test]
fn every_wire_on_a_pin_moves_in_one_step() {
    let doc = done(
        &wired(),
        &json!([
        { "op": "remove-harness-items", "harness": "h1", "list": "wires", "ids": ["w4"] },
        add("wires", &json!([{ "a": cav("c1", "3"), "b": { "at": "c2", "land": "open" }, "shared": true }])),
        { "op": "move-wires", "harness": "h1", "from": cav("c1", "3"), "to": cav("c1", "4") }]),
    );
    let at: Vec<&Value> = doc["harnesses"][0]["wires"]
        .as_array()
        .unwrap()
        .iter()
        .filter(|w| w["a"]["cavity"] == "4")
        .map(|w| &w["id"])
        .collect();
    assert_eq!(at, ["w3", "w5"]);
    // Straight across, 4 to 3 is not what the link asks for.
    assert!(codes(&view(&doc)).contains(&"harness.net-name-differs"));
}

#[test]
fn contacts_follow_the_wire_size_and_the_finding_brings_its_fix() {
    let ends = json!(["c1", "c2"]);
    let doc = done(
        &wired(),
        &json!([
        { "op": "set-harness", "id": "h1", "defaults": { "awg": 28 } },
        set("ends", &ends, &json!({ "part": "HSG", "contacts": ["THIN", "THICK"] })),
        set("wires", &json!(["w1", "w2"]), &json!({ "awg": 22 })),
        set("ends", &json!(["c1"]), &json!({ "cavities": { "4": { "contact": "THICK" } } }))]),
    );
    let found = view(&doc);
    let fitted: Vec<Option<&str>> = found.harnesses[0].ends[0]
        .pins
        .iter()
        .map(|p| p.contact.as_deref())
        .collect();
    assert_eq!(
        fitted,
        [
            Some("THICK"),
            Some("THICK"),
            Some("THIN"),
            Some("THICK"),
            None
        ]
    );
    let wrong = found
        .findings
        .iter()
        .find(|f| f.code == "harness.contact-gauge")
        .expect("28 AWG in THICK");
    assert_eq!(wrong.items, ["h1", "h1/c1", "h1/w4"]);

    let fix = json!(wrong.action)["ops"].clone();
    let fixed = view(&done(&doc, &fix));
    assert!(!codes(&fixed).contains(&"harness.contact-gauge"));
    assert_eq!(
        fixed.harnesses[0].ends[0].pins[3].contact.as_deref(),
        Some("THIN")
    );

    // Nothing fits: no contact is chosen, and the finding offers the family's one that does.
    let bare = done(
        &doc,
        &json!([set(
            "ends",
            &ends,
            &json!({ "contacts": ["THIN"], "cavities": null })
        )]),
    );
    let bare = view(&bare);
    assert_eq!(bare.harnesses[0].ends[1].pins[0].contact, None);
    let offers = bare
        .findings
        .iter()
        .filter(|f| f.code == "harness.contact-gauge");
    assert!(offers.clone().count() == 2 && offers.into_iter().all(|f| f.action.is_some()));
}

#[test]
fn lengths_and_the_parts_list_count_what_is_known() {
    let doc = done(
        &wired(),
        &json!([
        { "op": "set-harness", "id": "h1", "defaults": { "awg": 26, "part": "WIRE", "endAllowanceMm": 10, "bendRatio": 10 } },
        add("nodes", &json!([{ "kind": "branch" }])),
        add("bundles", &json!([{ "a": "c1", "b": "bp1", "lengthMm": 200, "coverings": [{ "kind": "braid", "part": "BR" }] },
                               { "a": "bp1", "b": "c2" }])),
        set("wires", &json!(["w1"]), &json!({ "lengthMm": 500 }))]),
    );
    let open = view(&doc);
    let h = &open.harnesses[0];
    assert_eq!(h.wires[0].cut_mm, Some(500.0));
    assert_eq!((h.wires[1].cut_mm, h.wires[1].length_basis), (None, None));
    assert_eq!(h.wires[1].route, ["b1", "b2"]);
    // Four wires of 1 mm: 1.2 × √4.
    assert_eq!(
        (h.bundles[0].diameter_mm, h.bundles[0].min_bend_mm),
        (Some(2.4), Some(24.0))
    );
    let line = |v: &View, kind: &str| {
        v.harnesses[0]
            .bom
            .iter()
            .find(|l| l.kind == kind)
            .cloned()
            .unwrap()
    };
    let wire = line(&open, "wire");
    assert_eq!(
        (wire.quantity, wire.length_mm, wire.unknown_lengths),
        (4, Some(500.0), 3)
    );
    assert_eq!(line(&open, "braid").length_mm, Some(200.0));

    let closed = view(&done(
        &doc,
        &json!([set("bundles", &json!(["b2"]), &json!({ "lengthMm": 100 }))]),
    ));
    assert_eq!(closed.harnesses[0].wires[1].cut_mm, Some(320.0));
    assert_eq!(line(&closed, "wire").length_mm, Some(500.0 + 3.0 * 320.0));
}

#[test]
fn cables_twists_and_shields_say_what_is_left_undone() {
    let doc = wired();
    assert!(codes(&view(&doc)).contains(&"harness.pair-untwisted"));
    let doc = done(
        &doc,
        &json!([
            add(
                "cables",
                &json!([{ "kind": "cable", "shielded": true, "part": "CAB" }])
            ),
            set(
                "wires",
                &json!(["w3"]),
                &json!({ "cable": "cb1", "core": "1" })
            ),
            set(
                "wires",
                &json!(["w4"]),
                &json!({ "cable": "cb1", "core": "2" })
            )
        ]),
    );
    let found = view(&doc);
    assert!(!codes(&found).contains(&"harness.pair-untwisted"));
    assert!(codes(&found).contains(&"harness.shield-open"));
    let shield = json!({ "a": { "at": "c1", "land": "backshell" }, "b": { "at": "c2", "land": "open" },
                         "cable": "cb1", "core": "S" });
    let doc = done(&doc, &json!([add("wires", &json!([shield]))]));
    let found = view(&doc);
    assert!(!codes(&found).contains(&"harness.shield-open"));
    let cable = found.harnesses[0]
        .bom
        .iter()
        .find(|l| l.kind == "cable")
        .unwrap();
    assert_eq!(cable.description.as_deref(), Some("2 cores, shielded"));
    let gone = json!([{ "op": "remove-harness-items", "harness": "h1", "list": "cables", "ids": ["cb1"] }]);
    assert_eq!(refused(&doc, &gone).0, "in-use");
}

#[test]
fn a_trace_names_the_wire_and_a_splice_reaches_every_leg() {
    let doc = done(
        &wired(),
        &json!([
        { "op": "set-harness", "id": "h1", "links": ["l1", "l2"] },
        { "op": "remove-harness-items", "harness": "h1", "list": "wires", "ids": ["w1"] },
        add("nodes", &json!([{ "kind": "splice" }])),
        add("wires", &json!([{ "a": cav("c1", "1"), "b": { "at": "s1" } },
                             { "a": { "at": "s1" }, "b": cav("c2", "1") },
                             { "a": { "at": "s1" }, "b": cav("c3", "1") }]))]),
    );
    let power = follow(&doc, "+12V", &[]);
    assert_eq!(reached(&power), ["a", "b", "c"]);
    let from = power.segments[2]
        .from
        .as_ref()
        .unwrap()
        .connection
        .as_ref()
        .unwrap();
    assert_eq!(from.id, "l2");
    assert_eq!(from.harnesses[0].wires, ["W5", "W7"]);
    let net = view(&doc)
        .nets
        .into_iter()
        .find(|n| n.nets.iter().any(|x| x.net == "+12V"))
        .unwrap();
    assert_eq!(net.nets.len(), 3);
    assert!(net.pins.iter().all(|p| !p.contains('~')), "{:?}", net.pins);
    // From B the net also goes on to C, which no link joins to it.
    let to_c = &power.segments[1].pins[0].to;
    assert!(
        to_c.iter()
            .any(|f| f.connection.kind == "harness" && f.connection.id == "h1")
    );
}

#[test]
fn a_part_in_the_harness_stops_a_trace_until_asked_past() {
    let doc = done(
        &wired(),
        &json!([
        { "op": "remove-harness-items", "harness": "h1", "list": "wires", "ids": ["w1", "w2"] },
        add("nodes", &json!([{ "kind": "resistor", "value": "120R" }])),
        add("wires", &json!([{ "a": cav("c1", "1"), "b": cav("r1", "1") },
                             { "a": cav("r1", "2"), "b": cav("c2", "1") },
                             { "a": cav("c1", "2"), "b": { "at": "c2", "land": "open" } }]))]),
    );
    assert!(
        view(&doc)
            .nets
            .iter()
            .all(|n| !(n.nets.iter().any(|x| x.net == "+12V") && n.nets.len() > 1))
    );
    let short = follow(&doc, "+12V", &[]);
    assert_eq!(reached(&short), ["a"]);
    let part = &short.segments[0].series[0];
    assert_eq!(
        (part.id.as_str(), part.reference.as_str(), part.net.as_str()),
        ("h1/r1", "R1", "+12V_B")
    );
    assert_eq!(part.harness.as_deref(), Some("Main"));
    assert_eq!(
        short.segments[0].pins[0].stop.as_ref().unwrap().reason,
        "part"
    );

    let long = follow(&doc, "+12V", &["h1/r1"]);
    assert_eq!(reached(&long), ["a", "b"]);
    assert_eq!(long.segments[0].series[0].segment, Some(1));
    let crossed = long.segments[1]
        .from
        .as_ref()
        .unwrap()
        .connection
        .as_ref()
        .unwrap();
    assert_eq!(crossed.harnesses[0].parts, ["R1"]);

    let stop = |net: &str| {
        follow(&doc, net, &[]).segments[0].pins[0]
            .stop
            .clone()
            .unwrap()
            .reason
    };
    assert_eq!(stop("GND"), "loose");
    let unwired = done(
        &doc,
        &json!([{ "op": "remove-harness-items", "harness": "h1", "list": "wires", "ids": ["w3"] }]),
    );
    assert_eq!(
        follow(&unwired, "CAN_H", &[]).segments[0].pins[0]
            .stop
            .as_ref()
            .unwrap()
            .reason,
        "unwired"
    );
}

/// `l1` goes through PC1, a 6-pin patch connector: H1 brings it from A, H2 takes it on to B.
/// CAN_H is on PC1 pin 1 and CAN_L on pin 2, each side with a shielded cable.
fn patched() -> Value {
    let shell = |end: &str| json!({ "at": end, "land": "backshell" });
    let side = |harness: &str, from: [&str; 2], to: [&str; 2]| {
        let on = |list: &str, items: Value| json!({ "op": "add-harness-items", "harness": harness, "list": list, "items": items });
        [
            on("cables", json!([{ "kind": "cable" }])),
            on(
                "wires",
                json!([
                    { "a": cav("c1", from[0]), "b": cav("c2", to[0]), "cable": "cb1", "core": "1" },
                    { "a": cav("c1", from[1]), "b": cav("c2", to[1]), "cable": "cb1", "core": "2" },
                    { "a": shell("c1"), "b": shell("c2"), "cable": "cb1", "core": "S" },
                ]),
            ),
        ]
    };
    let mut ops = vec![
        json!({ "op": "add-patch", "id": "pc1", "name": "PC1", "pinCount": 6, "mounting": "panel" }),
        json!({ "op": "set-through", "id": "l1", "through": [{ "patch": "pc1" }] }),
        json!({ "op": "set-patch-pins", "id": "pc1", "pins": { "1": [{ "link": "l1", "pin": "3" }], "2": [{ "link": "l1", "pin": "4" }] } }),
        json!({ "op": "set-harness", "id": "h1", "links": [{ "link": "l1", "to": "pc1" }] }),
        json!({ "op": "add-harness", "id": "h2", "name": "Deck", "links": [{ "link": "l1", "from": "pc1" }] }),
    ];
    // H1's end on B went with the link's far half; its patch end took the next number.
    ops.extend(side("h2", ["1", "2"], ["3", "4"]));
    let [cable, wires] = side("h1", ["3", "4"], ["1", "2"]);
    let wires = serde_json::from_str(&wires.to_string().replace("\"c2\"", "\"c3\"")).unwrap();
    ops.extend([cable, wires]);
    done(&base(), &json!(ops))
}

#[test]
fn a_link_through_a_patch_connector_is_wired_only_end_to_end() {
    let doc = patched();
    let found = view(&doc);
    let link = &found.connections[0];
    assert_eq!(link.harnesses, ["h1", "h2"]);
    assert_eq!(link.wired, 2);
    // Pins 1 and 2 of the link are on no pin of PC1, so they would go straight to B.
    assert_eq!(link.stretches.len(), 3);
    let by = |from: Option<&str>, to: Option<&str>| {
        let same = |s: &&prism_systems::out::StretchOut| {
            s.from.as_deref() == from && s.to.as_deref() == to
        };
        let s = link.stretches.iter().find(same).expect("the stretch");
        (s.harness.clone(), s.pins, s.wired)
    };
    assert_eq!(by(None, Some("pc1")), (Some("h1".into()), 2, 2));
    assert_eq!(by(Some("pc1"), None), (Some("h2".into()), 2, 2));
    assert_eq!(by(None, None), (None, 2, 0));
    let codes: Vec<&str> = found.findings.iter().map(|f| f.code).collect();
    assert!(codes.contains(&"patch.no-pin"));
    assert!(!codes.contains(&"patch.bypassed"));
    assert!(!codes.contains(&"harness.link-unwired"));

    let half = done(
        &doc,
        &json!([{ "op": "remove-harness-items", "harness": "h2", "list": "wires", "ids": ["w1"] }]),
    );
    let found = view(&half);
    assert_eq!(found.connections[0].wired, 1);
    let proposed = &found.harnesses[1].proposed;
    assert_eq!(proposed.len(), 1);
    assert_eq!(
        (
            proposed[0].a.cavity.as_deref(),
            proposed[0].b.cavity.as_deref(),
            proposed[0].signal.as_deref()
        ),
        (Some("1"), Some("3"), Some("CAN_H"))
    );
    assert!(found.harnesses[0].proposed.is_empty());
}

#[test]
fn a_patch_connector_shows_its_pinout_and_joins_its_halves() {
    let found = view(&patched());
    let patch = &found.patches[0];
    assert_eq!(patch.harnesses, [["h1"], ["h2"]]);
    let pin = &patch.pins[0];
    assert_eq!(pin.net.as_deref(), Some("CAN_H"));
    assert_eq!(
        (pin.a.as_slice(), pin.b.as_slice()),
        (&["h1/w1".to_owned()][..], &["h2/w1".to_owned()][..])
    );
    assert_eq!(patch.pins.len(), 6);
    let shield = |h: usize| found.harnesses[h].wires[2].net.clone();
    assert_eq!(shield(0), shield(1));

    let trace = follow(&patched(), "CAN_H", &[]);
    assert_eq!(reached(&trace), ["a", "b"]);
    let crossed = trace.segments[1]
        .from
        .as_ref()
        .unwrap()
        .connection
        .as_ref()
        .unwrap();
    assert_eq!(crossed.id, "l1");
    assert_eq!(crossed.patches, ["PC1 1"]);
    let names: Vec<_> = crossed
        .harnesses
        .iter()
        .map(|h| (h.id.as_str(), h.wires.clone()))
        .collect();
    assert_eq!(
        names,
        [("h1", vec!["W1".to_owned()]), ("h2", vec!["W1".to_owned()])]
    );
    // With the far harness gone the trace says where it stops.
    let cut = done(&patched(), &json!([{ "op": "remove-harness", "id": "h2" }]));
    let stop = follow(&cut, "CAN_H", &[]).segments[0].pins[0]
        .stop
        .clone()
        .unwrap();
    assert_eq!((stop.reason, stop.at.as_deref()), ("loose", Some("PC1")));
}

#[test]
fn moving_a_patch_pin_moves_the_wires_of_both_harnesses() {
    let doc = done(
        &patched(),
        &json!([{ "op": "move-patch-pins", "id": "pc1", "moves": { "1": "2", "2": "5" } }]),
    );
    let found = view(&doc);
    assert_eq!(found.connections[0].wired, 2);
    assert_eq!(found.patches[0].pins[1].net.as_deref(), Some("CAN_H"));
    assert_eq!(found.patches[0].pins[4].b, ["h2/w2"]);
    let onto = json!([{ "op": "move-patch-pins", "id": "pc1", "moves": { "1": "2" } }]);
    assert_eq!(refused(&patched(), &onto).0, "cavity-taken");
    let cut = |mm: f64| json!({ "harness": "h1", "other": "h2", "items": ["c2"], "lengths": { "b1": mm } });
    let put = |mm: f64| json!([{ "op": "set-patch", "id": "pc1", "set": { "cut": cut(mm) } }]);
    assert_eq!(done(&doc, &put(0.0))["patches"][0]["cut"], cut(0.0));
    assert_eq!(refused(&doc, &put(-1.0)).0, "invalid");
    let small = json!([{ "op": "set-patch", "id": "pc1", "set": { "pinCount": 1 } }]);
    assert_eq!(refused(&patched(), &small).0, "in-use");
}

#[test]
fn a_patch_connector_in_use_stays() {
    let doc = patched();
    for op in [
        json!({ "op": "remove-patch", "id": "pc1" }),
        json!({ "op": "set-through", "id": "l1", "through": [] }),
        json!({ "op": "set-through", "id": "l1", "through": [{ "patch": "pc1", "half": "b" }] }),
        json!({ "op": "disconnect", "id": "l1" }),
        json!({ "op": "add-harness", "id": "h3", "name": "Third", "links": [{ "link": "l1", "from": "pc1" }] }),
    ] {
        assert_eq!(refused(&doc, &json!([op])).0, "in-use", "{op}");
    }
    let gone = done(
        &doc,
        &json!([{ "op": "remove-harness", "id": "h1" }, { "op": "remove-harness", "id": "h2" },
                { "op": "set-through", "id": "l1", "through": [] }, { "op": "remove-patch", "id": "pc1" }]),
    );
    assert!(gone.get("patches").is_none());
}

#[test]
fn a_wire_on_the_wrong_patch_pin_is_an_error() {
    let doc = done(
        &patched(),
        &json!([{ "op": "add-harness-items", "harness": "h1", "list": "wires",
                  "items": [{ "a": cav("c1", "2"), "b": { "at": "c3", "cavity": "2" }, "shared": true }] }]),
    );
    let found = view(&doc);
    let wrong = found
        .findings
        .iter()
        .find(|f| f.code == "harness.patch-mismatch")
        .expect("the finding");
    assert!(wrong.message.contains("CAN_L"), "{}", wrong.message);
    assert!(!codes(&view(&patched())).contains(&"harness.patch-mismatch"));
    let both = done(
        &patched(),
        &json!([{ "op": "set-patch-pins", "id": "pc1", "pins": { "2": [{ "link": "l1", "pin": "4" }, { "link": "l1", "pin": "2" }] } }]),
    );
    assert!(
        view(&both)
            .findings
            .iter()
            .any(|f| f.code == "patch.pin-conflict")
    );
}

#[test]
fn savers_and_feed_throughs_are_parts_of_the_system() {
    let doc = done(
        &patched(),
        &json!([{ "op": "set-savers", "items": { "a/JA": { "part": "SAVE" }, "b/JB": { "part": "SAVE" }, "pc1": {} } },
                { "op": "set-patch", "id": "pc1", "set": { "kind": "feed-through", "part": "FEED" } }]),
    );
    let found = view(&doc);
    let lines: Vec<_> = found
        .bom
        .iter()
        .filter(|l| l.uses.iter().all(|u| u.harness.is_none()))
        .map(|l| (l.kind.as_str(), l.mpn.as_deref(), l.quantity))
        .collect();
    assert_eq!(
        lines,
        [
            ("feed-through", Some("FEED"), 1),
            ("connector-saver", Some("SAVE"), 2),
            ("connector-saver", None, 1)
        ]
    );
    let ids = |i: usize| -> Vec<&str> {
        let own = found.bom.iter().filter(|l| l.kind == "connector-saver");
        let items = own.flat_map(|l| &l.uses[0].items);
        items.map(|x| x.id.as_str()).skip(i).collect()
    };
    assert_eq!(ids(0), ["a/JA", "b/JB", "pc1"]);
    assert!(found.findings.iter().any(|f| f.code == "saver.no-part"));
    assert_eq!(found.connections[0].wired, 2);
}

#[test]
fn only_a_link_is_for_testing() {
    let doc = done(
        &base(),
        &json!([{ "op": "set-link", "id": "l2", "testOnly": true }]),
    );
    assert!(view(&doc).connections[1].test_only);
    assert!(!view(&doc).connections[0].test_only);
}

#[test]
fn harnesses_that_share_a_connector_buy_its_housing_once() {
    let doc = done(
        &wired(),
        &json!([
        { "op": "remove-harness-items", "harness": "h1", "list": "wires", "ids": ["w1"] },
        { "op": "add-harness", "id": "h2", "name": "Second", "links": ["l2"] },
        set("ends", &json!(["c1"]), &json!({ "part": "HSG" })),
        { "op": "set-harness-items", "harness": "h2", "list": "ends", "ids": ["c1"], "set": { "part": "HSG" } },
        { "op": "add-harness-items", "harness": "h2", "list": "wires", "items": [{ "a": cav("c1", "1"), "b": cav("c2", "1") }] }]),
    );
    let found = view(&doc);
    let housings = |i: usize| -> usize {
        let lines = found.harnesses[i].bom.iter();
        lines
            .filter(|l| l.kind == "housing" && l.mpn.as_deref() == Some("HSG"))
            .map(|l| l.quantity)
            .sum()
    };
    assert_eq!((housings(0), housings(1)), (1, 0));
    let of = |kind: &str, mpn: Option<&str>| {
        let same =
            |l: &&prism_systems::derive::SystemBomLine| l.kind == kind && l.mpn.as_deref() == mpn;
        found.bom.iter().find(same).unwrap()
    };
    assert_eq!(
        (
            of("housing", Some("HSG")).quantity,
            of("housing", Some("HSG")).uses.len()
        ),
        (1, 1)
    );
    // Both harnesses have wires with no contact chosen: one line, with what each takes.
    let open = of("contact", None);
    let each: Vec<_> = open
        .uses
        .iter()
        .map(|u| (u.harness.as_deref(), u.quantity))
        .collect();
    assert_eq!(each[1], (Some("h2"), 2));
    assert_eq!(open.quantity, each.iter().map(|(_, n)| n).sum::<usize>());
    assert!(!codes(&found).contains(&"harness.cavity-overlap"));
    let clash = done(
        &doc,
        &json!([{ "op": "move-wires", "harness": "h2", "from": cav("c1", "1"), "to": cav("c1", "2") }]),
    );
    assert!(codes(&view(&clash)).contains(&"harness.cavity-overlap"));
    // A test harness goes on when the flight one is off: it may use the same pins, and has its own housing.
    let testing = done(
        &clash,
        &json!([{ "op": "set-link", "id": "l2", "testOnly": true }]),
    );
    let found = view(&testing);
    assert!(!codes(&found).contains(&"harness.cavity-overlap"));
    let own = |i: usize| {
        found.harnesses[i]
            .bom
            .iter()
            .any(|l| l.kind == "housing" && l.mpn.as_deref() == Some("HSG"))
    };
    assert!(own(0) && own(1));
}

#[test]
fn an_end_comes_back_with_its_link_under_its_own_id() {
    let both = done(
        &base(),
        &json!([
            { "op": "set-harness", "id": "h1", "links": ["l1", "l2"] },
            set("ends", &json!(["c3"]), &json!({ "part": "HOUSING" })),
            { "op": "set-layout", "items": { "h1/c1": { "lx": 1.0 }, "h1/c3": { "lx": 9.0 } } },
        ]),
    );
    let one = done(
        &both,
        &json!([{ "op": "set-harness", "id": "h1", "links": ["l1"] }]),
    );
    // Its place in the layout goes with it; the others keep theirs.
    assert_eq!(one["layout"], json!({ "h1/c1": { "lx": 1.0 } }));
    let end = both["harnesses"][0]["ends"][2].clone();
    assert_eq!(end["id"], "c3");
    let back = done(
        &one,
        &json!([{ "op": "set-harness", "id": "h1", "links": ["l1", "l2"], "ends": [end] }]),
    );
    assert_eq!(back["harnesses"], both["harnesses"]);
}

#[test]
fn a_measured_length_says_so_until_another_is_typed() {
    let doc = done(
        &wired(),
        &json!([
            add("bundles", &json!([{ "a": "c1", "b": "c2" }])),
            set(
                "bundles",
                &json!(["b1"]),
                &json!({ "lengthMm": 220.5, "measured": { "tool": "solidcraft", "design": "Sat" } })
            )
        ]),
    );
    let measured = |doc: &Value| doc["harnesses"][0]["bundles"][0]["measured"]["design"].clone();
    assert_eq!(measured(&doc), "Sat");
    assert_eq!(view(&doc).harnesses[0].wires[0].cut_mm, Some(220.5));
    let same = done(
        &doc,
        &json!([set(
            "bundles",
            &json!(["b1"]),
            &json!({ "lengthMm": 220.5, "label": "Trunk" })
        )]),
    );
    assert_eq!(measured(&same), "Sat");
    let typed = done(
        &doc,
        &json!([set("bundles", &json!(["b1"]), &json!({ "lengthMm": 200 }))]),
    );
    assert_eq!(measured(&typed), Value::Null);
}

#[test]
fn a_removed_wire_goes_back_to_its_row() {
    let doc = wired();
    let first = doc["harnesses"][0]["wires"][0].clone();
    let remove =
        json!({ "op": "remove-harness-items", "harness": "h1", "list": "wires", "ids": ["w1"] });
    let without = done(&doc, &json!([remove]));
    let mut back = add("wires", &json!([first]));
    back["restore"] = json!(true);
    assert_eq!(
        done(&without, &json!([back]))["harnesses"],
        doc["harnesses"]
    );
}

#[test]
fn a_part_the_catalog_does_not_have_is_reported_on_its_end() {
    let parts = |contact: &str| {
        let set = set(
            "ends",
            &json!(["c1"]),
            &json!({ "part": "HSG", "contacts": [contact] }),
        );
        view(&done(&wired(), &json!([set])))
    };
    assert!(!codes(&parts("THIN")).contains(&"harness.part-unresolved"));
    let typo = parts("TH");
    let found = typo
        .findings
        .iter()
        .find(|f| f.code == "harness.part-unresolved")
        .expect("it is reported");
    assert!(found.message.starts_with("TH is not in the catalog"));
    assert_eq!(json!(found.items), json!(["h1", "h1/c1"]));
}

#[test]
fn a_wire_between_pins_with_no_net_carries_none() {
    let wire = json!([{ "a": cav("c1", "5"), "b": cav("c2", "5"), "note": "Spare" }]);
    let after = view(&done(&base(), &json!([add("wires", &wire)])));
    assert_eq!(after.harnesses[0].wires[0].signal, None);
}

/// Each net's points, as `c1 2` or `c1 shell`, and its wires.
fn checked(doc: &Value) -> Vec<(Vec<String>, String)> {
    let found = view(doc);
    let nets = &found.harnesses[0].continuity.nets;
    nets.iter()
        .map(|net| {
            let points = net.points.iter().map(|p| {
                let place = p.cavity.as_deref().or(p.wire.as_deref());
                format!("{} {}", p.at, place.unwrap_or("shell"))
            });
            (points.collect(), net.wires.join(" "))
        })
        .collect()
}

#[test]
fn a_tester_finds_each_net_joined_through_splices_and_shells() {
    let doc = done(
        &wired(),
        &json!([
            add("ends", &json!([{ "kind": "lead" }])),
            add("nodes", &json!([{ "kind": "splice" }])),
            { "op": "remove-harness-items", "harness": "h1", "list": "wires", "ids": ["w1", "w2"] },
            add("cables", &json!([{ "kind": "cable", "shielded": true }])),
            add("wires", &json!([
                { "a": { "at": "c2", "land": "backshell" }, "b": { "at": "c1", "land": "backshell" }, "cable": "cb1", "core": "S" },
                { "a": { "at": "s1" }, "b": cav("c2", "1") },
                { "a": { "at": "s1" }, "b": cav("c1", "1") },
                { "a": { "at": "s1" }, "b": { "at": "t1" } },
                { "a": cav("c1", "2"), "b": { "at": "c2", "land": "open" } }
            ]))
        ]),
    );
    let net = |points: &[&str], wires: &str| {
        let points = points.iter().map(|p| (*p).to_owned()).collect();
        (points, wires.to_owned())
    };
    assert_eq!(
        checked(&doc),
        [
            net(&["c1 1", "c2 1", "t1 w8"], "w6 w7 w8"),
            net(&["c1 2"], "w9"),
            net(&["c1 3", "c2 3"], "w3"),
            net(&["c1 4", "c2 4"], "w4"),
            net(&["c1 shell", "c2 shell"], "w5"),
        ]
    );
}

#[test]
fn a_tester_reads_a_part_between_the_nets_on_its_sides() {
    let doc = done(
        &wired(),
        &json!([
            { "op": "remove-harness-items", "harness": "h1", "list": "wires", "ids": ["w1", "w2"] },
            add("nodes", &json!([{ "kind": "resistor", "value": "120R" }, { "kind": "diode" }])),
            add("wires", &json!([
                { "a": cav("c1", "1"), "b": cav("r1", "1") },
                { "a": cav("r1", "2"), "b": cav("d1", "a") }
            ]))
        ]),
    );
    let found = view(&doc);
    let checks = &found.harnesses[0].continuity;
    assert_eq!(checks.parts[0].id, "r1");
    // What is between the parts is a net no probe reaches.
    assert_eq!(checks.parts[0].nets, [Some(0), Some(3)]);
    assert_eq!(checks.parts[1].nets, [Some(3), None]);
    assert!(checks.nets[3].points.is_empty());
}

#[test]
fn the_halves_of_a_patch_connector_are_apart_until_plugged_in() {
    let found = view(&patched());
    for harness in &found.harnesses {
        for net in &harness.continuity.nets {
            assert_eq!(net.points.len(), 2, "{:?}", net);
        }
    }
}

#[test]
fn the_wires_of_a_link_without_a_mapping_say_which_pins_it_joins() {
    let doc = done(
        &base(),
        &json!([{ "op": "set-mapping", "id": "l1", "mapping": null }]),
    );
    let bare = view(&doc);
    let link = bare
        .connections
        .iter()
        .find(|c| c.id == "l1")
        .expect("the link");
    assert_eq!((link.status, link.basis, link.wired), ("unmapped", None, 0));

    let wire = json!([{ "id": "w1", "a": { "at": "c1", "cavity": "1" }, "b": { "at": "c2", "cavity": "3" } }]);
    let wired = view(&done(&doc, &json!([add("wires", &wire)])));
    let link = wired
        .connections
        .iter()
        .find(|c| c.id == "l1")
        .expect("the link");
    let pins: Vec<_> = link
        .pins
        .iter()
        .map(|p| (p.a.number.as_str(), p.b.number.as_str()))
        .collect();
    assert_eq!(pins, [("1", "3")]);
    assert_eq!((link.basis, link.wired), (Some("wires"), 1));
    assert_eq!((link.stretches[0].pins, link.stretches[0].wired), (1, 1));
    let free = |side: &str, pin: &str| {
        link.unpaired
            .iter()
            .any(|u| u.side == side && u.pin.number == pin)
    };
    assert!(!free("a", "1") && !free("b", "3") && free("b", "1"));
}

#[test]
fn a_wire_is_the_gauge_its_part_is_made_in_until_someone_types_one() {
    let part = json!({ "componentId": "THIN-WIRE", "mpn": "THIN-WIRE",
                       "harness": { "role": "wire", "gaugeMinAwg": "26", "gaugeMaxAwg": "26" } });
    let mut found = sources();
    let read = serde_json::from_value(part).expect("the part reads");
    found.catalog.parts.insert("thin-wire".into(), read);
    let gauges = |awg: Value| {
        let doc = done(
            &wired(),
            &json!([
                { "op": "set-harness", "id": "h1", "defaults": { "awg": 22 } },
                set("wires", &json!(["w1"]), &json!({ "part": "THIN-WIRE", "awg": awg }))
            ]),
        );
        let doc: Document = serde_json::from_value(doc).expect("the document reads");
        let wires = &prism_systems::view(&doc, &found).harnesses[0].wires;
        [wires[0].gauge, wires[1].gauge]
    };
    assert_eq!(gauges(Value::Null), [Some(26), Some(22)]);
    assert_eq!(gauges(json!(24)), [Some(24), Some(22)]);
}

#[test]
fn a_wire_sized_in_mm2_is_checked_against_contacts_sized_in_awg() {
    let sized = |mm2: f64| {
        done(
            &wired(),
            &json!([
                { "op": "set-harness", "id": "h1", "defaults": { "awg": null, "mm2": mm2 } },
                set("ends", &json!(["c1"]), &json!({ "contacts": ["THICK"] }))
            ]),
        )
    };
    let wires = view(&sized(0.5)).harnesses[0].wires.clone();
    assert_eq!((wires[0].gauge, wires[0].size_mm2), (None, Some(0.5)));
    assert!(said(&sized(0.5), "harness.no-gauge").is_empty());
    assert!(said(&sized(0.5), "harness.contact-gauge").is_empty());
    let wrong = said(&sized(0.08), "harness.contact-gauge");
    assert!(wrong[0].ends_with("takes 0.08 mm²"), "{wrong:?}");
    let bom = &view(&sized(0.5)).harnesses[0].bom;
    let wire = bom.iter().find(|b| b.kind == "wire").expect("the wires");
    assert_eq!(wire.description.as_deref(), Some("0.5 mm²"));
}

#[test]
fn a_wire_is_sized_in_awg_or_mm2_and_never_both() {
    let doc = done(
        &wired(),
        &json!([set("wires", &json!(["w1"]), &json!({ "awg": 22 }))]),
    );
    let both = refused(
        &doc,
        &json!([set("wires", &json!(["w1"]), &json!({ "mm2": 0.5 }))]),
    );
    assert_eq!(both.0, "invalid");
    done(
        &doc,
        &json!([set(
            "wires",
            &json!(["w1"]),
            &json!({ "awg": null, "mm2": 0.5 })
        )]),
    );
}

#[test]
fn a_part_no_catalog_has_is_reported_once_for_all_that_name_it() {
    let doc = done(
        &wired(),
        &json!([
            set("wires", &json!(["w1", "w2"]), &json!({ "part": "TYPO" })),
            set(
                "ends",
                &json!(["c1"]),
                &json!({ "cavities": { "1": { "contact": "LOST" } } })
            )
        ]),
    );
    let found: Vec<String> = view(&doc)
        .findings
        .into_iter()
        .filter(|f| f.code == "harness.part-unresolved")
        .map(|f| f.message)
        .collect();
    assert_eq!(
        found,
        [
            "LOST is not in the catalog: A JA",
            "TYPO is not in the catalog: W1, W2"
        ]
    );
}

#[test]
fn a_mounting_pad_gets_no_plug_and_no_wire_of_its_own() {
    let mut found = sources();
    for (project, conn) in [("a", "JA"), ("b", "JB")] {
        let pins = [("1", "+12V"), ("2", "GND"), ("MP", "GND")];
        let read = serde_json::from_value(board(&[(conn, &pins)])).expect("the board reads");
        found.boards.insert(format!("{project}@c0ffee1"), read);
    }
    let doc = done(
        &base(),
        &json!([
            { "op": "set-mapping", "id": "l1", "mapping": "by-number" },
            set("ends", &json!(["c1"]), &json!({ "plug": "PLUG" }))
        ]),
    );
    let doc: Document = serde_json::from_value(doc).expect("the document reads");
    let view = prism_systems::view(&doc, &found);
    let harness = &view.harnesses[0];
    let plugs = harness.ends[0]
        .pins
        .iter()
        .map(|p| (p.number.as_str(), p.plug.is_some()));
    assert_eq!(
        plugs.collect::<Vec<_>>(),
        [("1", true), ("2", true), ("MP", false)]
    );
    assert!(
        harness
            .proposed
            .iter()
            .all(|w| w.a.cavity.as_deref() != Some("MP"))
    );
}

#[test]
fn two_units_signals_on_one_patch_pin_are_an_error_unless_they_are_one() {
    let unit = |id: &str, name: &str| {
        json!({ "op": "add-occurrence", "id": id, "name": id, "kind": "device",
                "connectors": [{ "name": "J1", "pinCount": 1, "pins": [{ "number": "1", "name": name }] }] })
    };
    let link = |id: &str, a: &str, b: &str| {
        json!({ "op": "connect", "id": id, "kind": "link",
                "a": { "occ": a, "conn": "J1" }, "b": { "occ": b, "conn": "J1" } })
    };
    let map = |id: &str| json!({ "op": "set-mapping", "id": id, "mapping": { "1": "1" } });
    let conflicts = |second: &str| {
        let doc = done(
            &json!(Document::empty()),
            &json!([unit("u1", "TX"), unit("u2", "RX"), unit("u3", second), unit("u4", second),
                    link("l1", "u1", "u2"), link("l2", "u3", "u4"), map("l1"), map("l2"),
                    { "op": "add-patch", "id": "pc1", "name": "PC1", "pinCount": 2 },
                    { "op": "set-through", "id": "l1", "through": [{ "patch": "pc1" }] },
                    { "op": "set-through", "id": "l2", "through": [{ "patch": "pc1" }] },
                    { "op": "set-patch-pins", "id": "pc1",
                      "pins": { "1": [{ "link": "l1", "pin": "1" }, { "link": "l2", "pin": "1" }] } }]),
        );
        let found = view(&doc).findings;
        found.iter().any(|f| f.code == "patch.pin-conflict")
    };
    assert!(conflicts("CANH"));
    assert!(!conflicts("TX"));
}

#[test]
fn an_end_that_comes_back_takes_its_place_in_the_order() {
    let ids = |doc: &Value| -> Vec<String> {
        let ends = doc["harnesses"][0]["ends"].as_array().unwrap().clone();
        ends.iter()
            .map(|e| e["id"].as_str().unwrap().into())
            .collect()
    };
    let links = |l: Value, ends: Value| json!([{ "op": "set-harness", "id": "h1", "links": l, "ends": ends }]);
    let all = done(&base(), &links(json!(["l1", "l2"]), json!([])));
    assert_eq!(ids(&all), ["c1", "c2", "c3"]);
    let without = done(&all, &links(json!(["l2"]), json!([])));
    assert_eq!(ids(&without), ["c1", "c3"]);
    let end = all["harnesses"][0]["ends"][1].clone();
    let back = done(&without, &links(json!(["l1", "l2"]), json!([end])));
    assert_eq!(ids(&back), ["c1", "c2", "c3"]);
}

#[test]
fn a_finding_that_now_stands_for_more_is_listed_as_changed() {
    let doc = wired();
    let with = |ids: Value| {
        let gone =
            json!({ "op": "remove-harness-items", "harness": "h1", "list": "wires", "ids": ids });
        view(&done(&doc, &json!([gone])))
    };
    let (one, two) = (with(json!(["w1"])), with(json!(["w1", "w2"])));
    let codes = |before: &View, after: &View| -> Vec<&str> {
        let delta = prism_systems::view::delta(before, after, "ready");
        delta.findings.raised.iter().map(|f| f.code).collect()
    };
    assert!(codes(&one, &two).contains(&"harness.link-unwired"));
    assert!(!codes(&two, &two).contains(&"harness.link-unwired"));
}

/// The findings of one code, as their messages.
fn said(doc: &Value, code: &str) -> Vec<String> {
    let found = view(doc).findings;
    let own = found.iter().filter(|f| f.code == code);
    own.map(|f| f.message.clone()).collect()
}

#[test]
fn a_covering_must_go_over_the_bundle() {
    let run = done(
        &wired(),
        &json!([add(
            "bundles",
            &json!([{ "a": "c1", "b": "c2", "lengthMm": 100 }])
        )]),
    );
    let covered = |od: f64, parts: &[&str]| {
        let coverings: Vec<Value> = parts
            .iter()
            .map(|p| json!({ "kind": "sleeve", "part": p }))
            .collect();
        let doc = done(
            &run,
            &json!([{ "op": "set-harness", "id": "h1", "defaults": { "odMm": od } },
                    set("bundles", &json!(["b1"]), &json!({ "coverings": coverings }))]),
        );
        said(&doc, "harness.covering-size")
    };
    // Four wires of 2 mm come to 4.8 mm.
    assert!(covered(2.0, &["SLEEVE", "SHRINK"]).is_empty());
    assert_eq!(
        covered(3.0, &["SLEEVE"]),
        ["B1: SLEEVE fits up to 6.0 mm, the bundle is 7.2 mm"]
    );
    // 2:1 from 9 mm grips nothing under 4.5 mm.
    assert_eq!(
        covered(1.0, &["SHRINK"]),
        ["B1: SHRINK fits 4.5 mm and up, the bundle is 2.4 mm"]
    );
    // Over another covering it may still grip: how thick that is is not known.
    assert!(covered(1.5, &["SLEEVE", "SHRINK"]).is_empty());
    // With a known wall, the next one goes over both.
    assert_eq!(
        covered(2.0, &["WALLED", "SLEEVE"]),
        ["B1: SLEEVE fits up to 6.0 mm, the bundle is 6.8 mm"]
    );
    assert_eq!(
        covered(1.0, &["WALLED", "SHRINK"]),
        ["B1: SHRINK fits 4.5 mm and up, the bundle is 4.4 mm"]
    );
    // A part with no sizes is not guessed at.
    assert!(covered(3.0, &["WIRE"]).is_empty());
}

#[test]
fn a_cut_adds_what_each_end_takes_and_the_nearest_length_typed_wins() {
    let doc = done(
        &wired(),
        &json!([
            { "op": "set-harness", "id": "h1", "defaults": { "awg": 24, "endAllowanceMm": 10 } },
            add("bundles", &json!([{ "a": "c1", "b": "c2", "lengthMm": 350 }])),
            set("ends", &json!(["c1", "c2"]), &json!({ "contacts": ["PIN"] })),
            set("ends", &json!(["c1"]), &json!({ "accessories": [{ "kind": "backshell", "part": "SHELL" }] }))
        ]),
    );
    let wire = |doc: &Value| view(doc).harnesses[0].wires[0].clone();
    let w = wire(&doc);
    assert_eq!((w.lengths.bundles_mm, w.cut_mm), (Some(350.0), Some(391.0)));
    // So does any other fitting the catalog gives an entry length.
    let relief = json!({ "accessories": [{ "kind": "strain relief", "part": "SHELL" }] });
    let other = done(&doc, &json!([set("ends", &json!(["c1"]), &relief)]));
    assert_eq!(wire(&other).cut_mm, Some(391.0));
    // The strip is printed and not added.
    let strip = w.lengths.a.strip.expect("a strip");
    assert_eq!((strip.mm, strip.from.as_deref()), (Some(4.0), Some("PIN")));
    assert!(w.lengths.b.entry.is_none());

    let own = |lengths: Value| json!({ "b": { "at": "c2", "cavity": "1", "lengths": lengths } });
    let typed = done(
        &doc,
        &json!([
            set(
                "ends",
                &json!(["c2"]),
                &json!({ "lengths": { "extraMm": 0, "insertionMm": 6 } })
            ),
            set("wires", &json!(["w1"]), &own(json!({ "extraMm": 15 })))
        ]),
    );
    // 350 + (4.5 + 12 + 10) + (6 + 15)
    assert_eq!(wire(&typed).cut_mm, Some(397.5));
    let end = &view(&typed).harnesses[0].ends[1];
    assert_eq!(
        end.wire_lengths.extra.as_ref().and_then(|t| t.mm),
        Some(0.0)
    );

    // What it takes there does not go with it.
    let to = json!({ "at": "c2", "cavity": "3" });
    let moved = done(
        &typed,
        &json!([{ "op": "set-harness-items", "harness": "h1", "list": "wires", "ids": ["w3"],
                  "set": { "b": { "at": "c2", "cavity": "4" }, "shared": true } },
                { "op": "move-wires", "harness": "h1", "from": cav("c2", "1"), "to": to }]),
    );
    assert_eq!(wire(&moved).cut_mm, Some(382.5));
}

/// `h1` on C with the housing or finish of `first`, and `h3` beside it on the same connector.
fn sharing(first: &Value, second: &Value) -> Value {
    let end = |fields: &Value| {
        let mut end = json!({ "id": "c1", "kind": "connector", "occ": "a", "conn": "JA" });
        for (key, value) in fields.as_object().expect("fields") {
            end[key] = value.clone();
        }
        end
    };
    let mut doc = wired();
    let mut own = doc["harnesses"][0].clone();
    for (key, value) in end(first).as_object().expect("fields") {
        own["ends"][0][key] = value.clone();
    }
    own["wires"] = json!([own["wires"][0]]);
    let mut other = own.clone();
    other["id"] = json!("h3");
    other["name"] = json!("Beside");
    other["ends"][0] = end(second);
    let wire = &mut other["wires"][0];
    (wire["a"]["cavity"], wire["b"]["cavity"]) = (json!("2"), json!("2"));
    other["bundles"] = json!([{ "id": "b1", "a": "c1", "b": "c2", "lengthMm": 50.0 }]);
    doc["harnesses"] = json!([own, other]);
    doc["harnessNumbers"]["h3"] = json!({ "b": 1, "c": 2, "w": 9 });
    doc
}

#[test]
fn a_wire_goes_through_the_backshell_another_harness_brings() {
    let shell = json!([{ "kind": "backshell", "part": "SHELL" }]);
    let doc = sharing(&json!({ "part": "HSG", "accessories": shell }), &json!({}));
    let beside = &view(&doc).harnesses[1];
    assert_eq!(beside.ends[0].housing_in.as_deref(), Some("h1"));
    assert_eq!(beside.wires[0].cut_mm, Some(62.0));

    // The other brings a housing and no backshell: this one's is used, and bought once.
    let mut doc = sharing(
        &json!({ "part": "HSG" }),
        &json!({ "accessories": [{ "kind": "backshell", "part": "SHELL" }, { "kind": "boot", "part": "SLEEVE" }] }),
    );
    doc["harnesses"][0]["bundles"] = doc["harnesses"][1]["bundles"].clone();
    let found = view(&doc);
    let bought = |h: usize| -> Vec<&str> {
        let lines = found.harnesses[h].bom.iter();
        let own = lines.filter(|l| l.items.contains(&"C1".to_owned()));
        own.map(|l| l.kind.as_str())
            .filter(|k| ["housing", "backshell", "boot"].contains(k))
            .collect()
    };
    assert_eq!(found.harnesses[1].wires[0].cut_mm, Some(62.0));
    assert_eq!(found.harnesses[0].wires[0].cut_mm, Some(62.0));
    assert_eq!((bought(0), bought(1)), (vec!["housing"], vec!["backshell"]));

    // A third that lists it too goes through the same one.
    let mut three = doc.clone();
    let mut last = three["harnesses"][1].clone();
    (last["id"], last["name"]) = (json!("h4"), json!("Third"));
    let wire = &mut last["wires"][0];
    (wire["a"]["cavity"], wire["b"]["cavity"]) = (json!("3"), json!("3"));
    three["harnesses"]
        .as_array_mut()
        .expect("a list")
        .push(last);
    three["harnessNumbers"]["h4"] = json!({ "b": 1, "c": 2, "w": 9 });
    let found = view(&three);
    let shells = found.harnesses.iter().map(|h| {
        let lines = h.bom.iter().filter(|l| l.kind == "backshell");
        lines.count()
    });
    assert_eq!(shells.collect::<Vec<_>>(), [0, 1, 0]);
    assert!(
        found
            .harnesses
            .iter()
            .all(|h| h.wires[0].cut_mm == Some(62.0))
    );
}

#[test]
fn a_shield_beside_a_wire_hides_no_size_that_is_wrong() {
    let doc = |awg: i32| {
        done(
            &base(),
            &json!([
                set(
                    "ends",
                    &json!(["c1"]),
                    &json!({ "part": "HSG", "contacts": ["THIN", "THICK"] })
                ),
                add("ends", &json!([{ "kind": "terminal", "part": "THICK" }])),
                add("cables", &json!([{ "kind": "cable", "shielded": true }])),
                add(
                    "wires",
                    &json!([
                    { "a": cav("c1", "2"), "b": { "at": "t1" }, "awg": awg, "shared": true },
                    { "a": cav("c1", "2"), "b": { "at": "t1" }, "cable": "cb1", "core": "S", "shared": true }])
                )
            ]),
        )
    };
    assert_eq!(
        said(&doc(10), "harness.terminal-gauge"),
        ["T1: THICK does not take 10 AWG"]
    );
    assert_eq!(said(&doc(10), "harness.contact-gauge").len(), 1);
    // How much thicker the shield makes it is not known.
    assert!(said(&doc(28), "harness.terminal-gauge").is_empty());
    assert!(said(&doc(28), "harness.contact-gauge").is_empty());
}

#[test]
fn a_finish_brings_no_housing_for_others_and_lists_its_own_parts() {
    let kinds = |doc: &Value| -> Vec<String> {
        let bom = view(doc).harnesses[1].bom.clone();
        let own = bom
            .into_iter()
            .filter(|l| l.items.contains(&"C1".to_owned()));
        own.map(|l| l.kind).collect()
    };
    let housed = sharing(&json!({ "finish": "ring" }), &json!({}));
    assert_eq!(view(&housed).harnesses[1].ends[0].housing_in, None);
    assert!(kinds(&housed).contains(&"housing".to_owned()));
    let shell = json!([{ "kind": "backshell", "part": "SHELL" }]);
    let both = sharing(
        &json!({ "finish": "ring" }),
        &json!({ "finish": "ferrule", "accessories": shell }),
    );
    assert!(kinds(&both).contains(&"backshell".to_owned()));
    let mixed = sharing(
        &json!({ "part": "HSG" }),
        &json!({ "finish": "ferrule", "accessories": shell }),
    );
    assert!(kinds(&mixed).contains(&"backshell".to_owned()));
    assert!(!kinds(&mixed).contains(&"housing".to_owned()));
}

#[test]
fn a_pin_with_a_finish_of_its_own_is_offered_no_contact_of_the_connector() {
    let doc = done(
        &wired(),
        &json!([
            { "op": "set-harness", "id": "h1", "defaults": { "awg": 22 } },
            set("ends", &json!(["c1"]), &json!({ "part": "HSG", "contacts": ["THICK"],
                "cavities": { "1": { "finish": "ferrule", "contact": "THIN" } } }))
        ]),
    );
    let found = view(&doc).findings;
    let own = found.iter().find(|f| f.code == "harness.contact-gauge");
    let own = own.expect("THIN takes no 22 AWG");
    assert!(
        own.message.contains("no terminal chosen for pin 1"),
        "{}",
        own.message
    );
    assert!(own.action.is_none());
}

#[test]
fn a_shield_has_no_size_nobody_gave_it_and_a_resistor_no_insertion_depth() {
    let doc = done(
        &base(),
        &json!([
            { "op": "set-harness", "id": "h1", "defaults": { "awg": 28 } },
            add("ends", &json!([{ "kind": "terminal", "part": "THICK" }])),
            add("cables", &json!([{ "kind": "cable", "shielded": true }])),
            add("nodes", &json!([{ "id": "r1", "kind": "resistor", "part": "SLEEVE" }])),
            add("bundles", &json!([{ "a": "c1", "b": "r1", "lengthMm": 10 }])),
            add("wires", &json!([
                { "a": { "at": "c1", "land": "backshell" }, "b": { "at": "t1" }, "cable": "cb1", "core": "S" },
                { "a": cav("c1", "1"), "b": cav("r1", "1") }]))
        ]),
    );
    assert!(said(&doc, "harness.terminal-gauge").is_empty());
    assert!(
        view(&doc).harnesses[0].wires[1]
            .lengths
            .b
            .insertion
            .is_none()
    );
}

#[test]
fn a_typed_length_shows_what_it_replaced_and_one_note_covers_every_spelling() {
    let doc = done(
        &wired(),
        &json!([
            { "op": "set-harness", "id": "h1", "defaults": { "awg": 24 } },
            add("bundles", &json!([{ "a": "c1", "b": "c2", "lengthMm": 100 }])),
            set("ends", &json!(["c1"]), &json!({ "contacts": ["PIN"], "lengths": { "insertionMm": 9 },
                "accessories": [{ "kind": "backshell", "part": "hsg" }] })),
            set("ends", &json!(["c2"]), &json!({ "accessories": [{ "kind": "backshell", "part": "HSG" }] })),
            set("wires", &json!(["w1"]), &json!({ "a": { "at": "c1", "cavity": "1", "lengths": { "insertionMm": 7 } } }))
        ]),
    );
    let harness = &view(&doc).harnesses[0];
    let term = |w: usize| {
        harness.wires[w]
            .lengths
            .a
            .insertion
            .clone()
            .expect("a depth")
    };
    assert_eq!((term(0).mm, term(0).given), (Some(7.0), Some(9.0)));
    assert_eq!((term(1).mm, term(1).given), (Some(9.0), Some(4.5)));
    assert_eq!(said(&doc, "harness.length-unlisted").len(), 1);
}

#[test]
fn a_voltage_on_a_devices_pin_counts() {
    let unit = |id: &str, name: &str| {
        json!({ "op": "add-occurrence", "id": id, "name": id, "kind": "device",
                "connectors": [{ "name": "J1", "pinCount": 1, "pins": [{ "number": "1", "name": name }] }] })
    };
    let doc = done(
        &json!(Document::empty()),
        &json!([unit("psu", "+24V"), unit("load", "IN"),
            { "op": "connect", "id": "l1", "kind": "link", "a": { "occ": "psu", "conn": "J1" }, "b": { "occ": "load", "conn": "J1" } },
            { "op": "add-harness", "id": "h1", "name": "Power", "links": ["l1"], "content": {
                "defaults": { "part": "RATED" }, "wires": [{ "id": "w1", "a": cav("c1", "1"), "b": cav("c2", "1") }] } }]),
    );
    assert_eq!(
        said(&doc, "harness.wire-voltage"),
        ["W1: RATED is rated for 10 V, the net is at 24 V"]
    );
}

#[test]
fn a_finish_takes_the_place_of_a_housing() {
    let finish = |finish: &str, more: Value| {
        let mut fields = json!({ "finish": finish });
        for (key, value) in more.as_object().expect("fields") {
            fields[key] = value.clone();
        }
        done(
            &wired(),
            &json!([
                { "op": "set-harness", "id": "h1", "defaults": { "awg": 22, "endAllowanceMm": 10 } },
                add("bundles", &json!([{ "a": "c1", "b": "c2", "lengthMm": 100 }])),
                set("ends", &json!(["c2"]), &json!({ "part": "HSG", "contacts": ["PIN"] })),
                set("ends", &json!(["c1"]), &fields)
            ]),
        )
    };
    let bought = |doc: &Value| -> Vec<(String, Option<String>, usize)> {
        let bom = view(doc).harnesses[0].bom.clone();
        bom.into_iter()
            .filter(|l| l.items.contains(&"C1".to_owned()))
            .map(|l| (l.kind, l.mpn, l.quantity))
            .collect()
    };
    let without = finish("ring", json!({}));
    let wires = view(&without).harnesses[0].wires.len();
    assert!(said(&without, "harness.no-housing").is_empty());
    assert!(said(&without, "harness.no-contact").is_empty());
    assert_eq!(said(&without, "harness.no-terminal").len(), 1);
    assert_eq!(
        bought(&without),
        [("ring terminal".to_owned(), None, wires)]
    );

    let ring = finish("ring", json!({ "contacts": ["PIN"] }));
    assert!(said(&ring, "harness.no-terminal").is_empty());
    let ring = view(&ring);
    assert_eq!(ring.harnesses[0].wires[0].cut_mm, Some(129.0));
    assert!(ring.harnesses[0].ends[0].proposed_parts.is_empty());

    // Solder needs no part, and a pin may differ from the rest.
    let solder = finish("solder", json!({}));
    assert!(bought(&solder).is_empty() && said(&solder, "harness.no-terminal").is_empty());
    assert!(
        view(&solder).harnesses[0].wires[0]
            .lengths
            .a
            .insertion
            .is_none()
    );
    let mixed = finish(
        "ring",
        json!({ "contacts": ["PIN"], "cavities": { "1": { "finish": "solder" } } }),
    );
    assert!(said(&mixed, "harness.no-terminal").is_empty());
    assert!(view(&mixed).harnesses[0].ends[0].pins[0].contact.is_none());
    let bare = finish(
        "solder",
        json!({ "cavities": { "1": { "finish": "ferrule" } } }),
    );
    assert_eq!(bought(&bare), [("ferrule".to_owned(), None, 1)]);
    assert_eq!(said(&bare, "harness.no-terminal").len(), 1);

    let both = json!([set(
        "ends",
        &json!(["c1"]),
        &json!({ "finish": "ring", "part": "HSG" })
    )]);
    assert_eq!(refused(&wired(), &both).0, "invalid");
}

#[test]
fn a_length_the_catalog_lacks_counts_as_nothing_and_is_named() {
    let doc = done(
        &wired(),
        &json!([
            add(
                "bundles",
                &json!([{ "a": "c1", "b": "c2", "lengthMm": 100 }])
            ),
            set(
                "ends",
                &json!(["c1"]),
                &json!({ "contacts": ["THICK"],
                "accessories": [{ "kind": "backshell", "part": "HSG" }, { "kind": "boot", "part": "SLEEVE" }] })
            ),
            set("wires", &json!(["w1"]), &json!({ "awg": 22 }))
        ]),
    );
    let w = view(&doc).harnesses[0].wires[0].clone();
    assert_eq!(w.cut_mm, Some(100.0));
    assert_eq!(
        w.lengths.a.insertion.and_then(|t| t.missing).as_deref(),
        Some("THICK")
    );
    assert_eq!(
        w.lengths.a.entry.and_then(|t| t.missing).as_deref(),
        Some("HSG")
    );
    let said = said(&doc, "harness.length-unlisted");
    assert_eq!(said.len(), 2);
    assert!(
        said[0].starts_with("HSG has no entry length in the catalog"),
        "{said:?}"
    );
    // No contact is chosen there, which is said elsewhere.
    assert_eq!(w.lengths.b.insertion.and_then(|t| t.missing), None);
}

#[test]
fn a_bundle_is_as_wide_as_what_covers_all_of_it_and_bends_as_its_wires_may() {
    let size = |covering: Value, bend: Value| {
        let doc = done(
            &wired(),
            &json!([
                { "op": "set-harness", "id": "h1", "defaults": { "part": "RATED", "bendRatio": bend } },
                add("bundles", &json!([{ "a": "c1", "b": "c2", "lengthMm": 100, "coverings": [covering] }]))
            ]),
        );
        let bundle = view(&doc).harnesses[0].bundles[0].clone();
        (bundle.diameter_mm, bundle.min_bend_mm)
    };
    let whole = json!({ "kind": "sleeve", "part": "WALLED" });
    let piece = json!({ "kind": "sleeve", "part": "WALLED", "lengthMm": 20 });
    assert_eq!(size(whole.clone(), Value::Null), (Some(4.4), Some(12.0)));
    assert_eq!(size(piece, Value::Null), (Some(2.4), Some(12.0)));
    assert_eq!(size(whole, json!(10)), (Some(4.4), Some(44.0)));
}

#[test]
fn a_net_above_its_wires_rating_is_reported_once_per_part() {
    let doc = |part: &str| {
        done(
            &wired(),
            &json!([{ "op": "set-harness", "id": "h1", "defaults": { "part": part } }]),
        )
    };
    assert_eq!(
        said(&doc("RATED"), "harness.wire-voltage"),
        ["W1: RATED is rated for 10 V, the net is at 12 V"]
    );
    assert!(said(&doc("WIRE"), "harness.wire-voltage").is_empty());
}

#[test]
fn terminals_and_splices_must_take_their_wires() {
    let doc = done(
        &base(),
        &json!([
            add("ends", &json!([{ "kind": "terminal", "part": "THICK" }])),
            add("nodes", &json!([{ "kind": "splice", "part": "THICK" }])),
            add(
                "wires",
                &json!([
                { "a": cav("c1", "1"), "b": { "at": "t1" } },
                { "a": cav("c1", "2"), "b": { "at": "s1" } },
                { "a": { "at": "s1" }, "b": cav("c2", "2") }])
            )
        ]),
    );
    let sized = |one: i32, left: i32, right: i32| {
        let doc = done(
            &doc,
            &json!([
                set("wires", &json!(["w1"]), &json!({ "awg": one })),
                set("wires", &json!(["w2"]), &json!({ "awg": left })),
                set("wires", &json!(["w3"]), &json!({ "awg": right }))
            ]),
        );
        said(&doc, "harness.terminal-gauge")
    };
    assert!(sized(22, 20, 20).is_empty());
    assert_eq!(
        sized(28, 16, 20),
        [
            "S1: THICK does not take W2, 16 AWG",
            "T1: THICK does not take 28 AWG"
        ]
    );
    assert_eq!(sized(22, 30, 30), ["S1: THICK is too large for its wires"]);
}

#[test]
fn a_harness_has_a_part_number_of_its_own() {
    let set = |fields: Value| {
        let mut op = json!({ "op": "set-harness", "id": "h1" });
        for (key, value) in fields.as_object().expect("fields") {
            op[key] = value.clone();
        }
        json!([op])
    };
    let numbered = done(
        &wired(),
        &set(json!({ "partNumber": " CBL-100 ", "partRevision": "B" })),
    );
    let seen = |doc: &Value| {
        let harness = view(doc).harnesses.swap_remove(0);
        (harness.part_number, harness.part_revision)
    };
    assert_eq!(
        seen(&numbered),
        (Some("CBL-100".to_owned()), Some("B".to_owned()))
    );
    let cleared = done(&numbered, &set(json!({ "partRevision": null })));
    assert_eq!(seen(&cleared), (Some("CBL-100".to_owned()), None));
    // The revision is of the number, and goes with it.
    let gone = done(&numbered, &set(json!({ "partNumber": null })));
    assert_eq!(seen(&gone), (None, None));
    assert!(apply(&gone, &set(json!({ "partRevision": "B" }))).is_err());
    for bad in [
        json!({ "partNumber": "" }),
        json!({ "partNumber": 7 }),
        json!({ "partRevision": "x".repeat(41) }),
    ] {
        assert!(apply(&numbered, &set(bad)).is_err());
    }
}

#[test]
fn the_part_sets_of_what_an_end_mates_are_offered_until_it_has_parts() {
    let kit = json!({ "name": "Shielded", "default": true, "housing": "HSG", "contacts": ["PIN"], "backshell": "SHELL" });
    let mut sources = sources();
    let mated = sources.catalog.parts.get_mut("ja-mpn").expect("the part");
    mated.part_sets = vec![serde_json::from_value(kit.clone()).expect("a set")];
    let offered = |doc: &Value| {
        let doc: Document = serde_json::from_value(doc.clone()).expect("the document reads");
        let harness = prism_systems::view(&doc, &sources).harnesses.swap_remove(0);
        json!(harness.ends)[0]["proposedSets"].clone()
    };
    assert_eq!(offered(&wired()), json!([kit]));
    for given in [
        json!({ "part": "HSG" }),
        json!({ "contacts": ["PIN"] }),
        json!({ "finish": "ring" }),
    ] {
        let chosen = done(&wired(), &json!([set("ends", &json!(["c1"]), &given)]));
        assert!(offered(&chosen).is_null(), "{given}");
    }
}

#[test]
fn a_fuse_joins_a_link_s_pins_and_parts_two_nets() {
    let through = |kind: &str| {
        done(
            &wired(),
            &json!([
                add("nodes", &json!([{ "kind": kind }])),
                set(
                    "wires",
                    &json!(["w1"]),
                    &json!({ "b": cav(if kind == "fuse" { "f1" } else { "r1" }, "1") })
                ),
                add(
                    "wires",
                    &json!([{ "a": cav(if kind == "fuse" { "f1" } else { "r1" }, "2"), "b": cav("c2", "1") }])
                )
            ]),
        )
    };
    assert_eq!(said(&through("resistor"), "harness.link-unwired").len(), 1);
    let fused = through("fuse");
    assert!(said(&fused, "harness.link-unwired").is_empty());
    let harness = &view(&fused).harnesses[0];
    let wire = |id: &str| {
        harness
            .wires
            .iter()
            .find(|w| w.item.id == id)
            .expect("it is there")
    };
    assert_ne!(wire("w1").net, wire("w5").net);
    assert_eq!(harness.continuity.parts.len(), 1);
}

#[test]
fn a_fuse_hides_no_voltage_and_no_ground() {
    // +12V on C1-1, through two fuses to a ground pin of C2.
    let doc = done(
        &base(),
        &json!([
            { "op": "set-harness", "id": "h1", "defaults": { "part": "RATED" } },
            add("nodes", &json!([{ "kind": "fuse" }, { "kind": "fuse" }])),
            add(
                "wires",
                &json!([{ "a": cav("c1", "1"), "b": cav("f1", "1") }, { "a": cav("f1", "2"), "b": cav("f2", "1") },
                        { "a": cav("f2", "2"), "b": cav("c2", "2") }])
            )
        ]),
    );
    assert_eq!(
        said(&doc, "harness.wire-voltage"),
        ["W1, W2, W3: RATED is rated for 10 V, the net is at 12 V"]
    );
    assert_eq!(said(&doc, "electrical.ground").len(), 1);
}

#[test]
fn only_a_fuse_has_a_fuse() {
    let nodes = |kind: &str| json!([add("nodes", &json!([{ "kind": kind, "fuse": "FUSE" }]))]);
    assert_eq!(refused(&base(), &nodes("resistor")).0, "invalid");
    assert!(refused(&base(), &nodes("relay")).1.ends_with("diode, fuse"));
}

#[test]
fn fuses_and_other_parts_are_bought_and_change_nothing_else() {
    let bare = done(
        &wired(),
        &json!([add(
            "bundles",
            &json!([{ "a": "c1", "b": "c2", "lengthMm": 50 }])
        )]),
    );
    let doc = done(
        &bare,
        &json!([
            add(
                "nodes",
                &json!([{ "kind": "fuse", "part": "HOLDER", "fuse": "FUSE", "value": "3 A" }, { "kind": "fuse" }])
            ),
            set(
                "bundles",
                &json!(["b1"]),
                &json!({ "parts": [{ "part": "CLIP", "quantity": 3 }, { "part": "FERRITE" }] })
            ),
            set(
                "ends",
                &json!(["c1"]),
                &json!({ "parts": [{ "part": "CLIP" }, {}] })
            )
        ]),
    );
    let found = view(&doc);
    let lines: Vec<(&str, Option<&str>, usize)> = found.harnesses[0]
        .bom
        .iter()
        .filter(|l| ["fuse", "fuse holder", "other"].contains(&l.kind.as_str()))
        .map(|l| (l.kind.as_str(), l.mpn.as_deref(), l.quantity))
        .collect();
    let mut sorted = lines.clone();
    sorted.sort_unstable();
    assert_eq!(
        sorted,
        [
            ("fuse", None, 1),
            ("fuse", Some("FUSE"), 1),
            ("fuse holder", Some("HOLDER"), 1),
            ("other", None, 1),
            ("other", Some("CLIP"), 4),
            ("other", Some("FERRITE"), 1)
        ]
    );
    let unlisted = said(&doc, "harness.part-unresolved").join(" ");
    for mpn in ["HOLDER", "FUSE", "CLIP", "FERRITE"] {
        assert!(unlisted.contains(mpn), "{mpn} in {unlisted}");
    }
    let (was, now) = (view(&bare), view(&doc));
    assert_eq!(was.harnesses[0].wires, now.harnesses[0].wires);
    assert_eq!(
        was.harnesses[0].bundles[0].diameter_mm,
        now.harnesses[0].bundles[0].diameter_mm
    );
    let (reason, _) = refused(
        &bare,
        &json!([set(
            "bundles",
            &json!(["b1"]),
            &json!({ "parts": [{ "part": "CLIP", "quantity": 0 }] })
        )]),
    );
    assert_eq!(reason, "invalid");
}

/// The parts list as `kind MPN, description ×quantity`.
fn bom(doc: &Value) -> Vec<String> {
    let found = view(doc);
    let lines = found.harnesses[0].bom.iter();
    lines
        .map(|l| {
            let (mpn, description) = (l.mpn.as_deref(), l.description.as_deref());
            let (mpn, description) = (mpn.unwrap_or("?"), description.unwrap_or("-"));
            format!("{} {mpn}, {description} ×{}", l.kind, l.quantity)
        })
        .collect()
}

/// C1 pre-wired with PIGTAIL; its wires 1 and 2 go through splices to C2, 250 mm away.
fn pigtail() -> Value {
    done(
        &base(),
        &json!([
            set(
                "ends",
                &json!(["c1"]),
                &json!({ "finish": "prewired", "part": "PIGTAIL" })
            ),
            set(
                "ends",
                &json!(["c2"]),
                &json!({ "part": "HSG", "contacts": ["PIN"] })
            ),
            add(
                "nodes",
                &json!([{ "kind": "splice" }, { "kind": "splice" }])
            ),
            add(
                "bundles",
                &json!([{ "a": "c1", "b": "s1", "lengthMm": 200 }, { "a": "s1", "b": "s2", "lengthMm": 50 },
                                   { "a": "s2", "b": "c2", "lengthMm": 100 }])
            ),
            add(
                "wires",
                &json!([
                { "a": cav("c1", "1"), "b": { "at": "s1" }, "color": "Black" }, { "a": { "at": "s2" }, "b": cav("c1", "2"), "color": "red" },
                { "a": { "at": "s1" }, "b": cav("c2", "1"), "awg": 24 }, { "a": { "at": "s2" }, "b": cav("c2", "2"), "awg": 24 }])
            )
        ]),
    )
}

#[test]
fn a_pre_wired_connector_is_bought_with_its_wires() {
    let doc = pigtail();
    let found = view(&doc);
    let harness = &found.harnesses[0];
    let (end, wire) = (&harness.ends[0], &harness.wires[0]);
    assert!(end.pins.iter().all(|p| p.contact.is_none()));
    assert_eq!(end.pinout.as_ref().map(|p| p.wires.len()), Some(4));
    assert_eq!((wire.gauge, wire.cut_mm), (Some(28), Some(200.0)));
    assert_eq!(wire.comes_with.as_deref(), Some("c1"));
    assert!(wire.lengths.a.strip.is_none() && wire.lengths.a.insertion.is_none());
    assert_eq!(harness.wires[2].comes_with, None);
    let lines = bom(&doc);
    assert!(
        lines.contains(&"pre-wired connector PIGTAIL, 4 × 28 AWG, 300 mm ×1".to_owned()),
        "{lines:?}"
    );
    assert!(lines.contains(&"wire ?, 24 AWG ×2".to_owned()), "{lines:?}");
    assert_eq!(
        lines
            .iter()
            .filter(|l| l.starts_with("wire") || l.starts_with("housing"))
            .count(),
        2
    );
    let about = codes(&found);
    let bought =
        |c: &&&str| c.contains("bought") || c.contains("pinout") || **c == "harness.no-housing";
    assert!(!about.iter().any(|c| bought(&c)), "{about:?}");
}

#[test]
fn a_pre_wired_connector_says_what_is_unlike_its_part() {
    let doc = done(
        &pigtail(),
        &json!([
            set(
                "wires",
                &json!(["w1"]),
                &json!({ "color": "blue", "awg": 22 })
            ),
            set("bundles", &json!(["b1"]), &json!({ "lengthMm": 290 })),
            add(
                "wires",
                &json!([{ "a": cav("c1", "5"), "b": cav("c2", "5"), "note": "spare" }])
            ),
        ]),
    );
    assert_eq!(
        said(&doc, "harness.pinout-mismatch"),
        ["C1: PIGTAIL has no wire for W5"]
    );
    assert_eq!(
        said(&doc, "harness.bought-short"),
        ["C1: PIGTAIL is 300 mm long, too short for W2, W5: 444.5 mm"]
    );
    let look = said(&doc, "harness.pinout-look");
    assert_eq!(
        look,
        ["C1: PIGTAIL has another color, size or length for W1"]
    );
    let found = view(&doc);
    let action = found
        .findings
        .iter()
        .find(|f| f.code == "harness.pinout-look");
    let action = json!(action.expect("it is found").action)["ops"].clone();
    let fixed = done(&doc, &action);
    assert!(said(&fixed, "harness.pinout-look").is_empty());
    assert_eq!(view(&fixed).harnesses[0].wires[0].gauge, Some(28));

    let bare = done(
        &doc,
        &json!([set("ends", &json!(["c1"]), &json!({ "part": null }))]),
    );
    assert_eq!(
        said(&bare, "harness.no-bought-part"),
        ["Main: no part chosen for C1"]
    );
    let plain = done(
        &doc,
        &json!([set("ends", &json!(["c1"]), &json!({ "part": "PLAIN" }))]),
    );
    assert_eq!(said(&plain, "harness.pinout-missing").len(), 1);
    let cable = done(
        &doc,
        &json!([set("ends", &json!(["c1"]), &json!({ "part": "CABLE" }))]),
    );
    assert_eq!(
        said(&cable, "harness.pinout-mismatch"),
        ["C1: CABLE is a ready-made cable with a connector at both ends"]
    );
    let both = done(
        &doc,
        &json!([set(
            "ends",
            &json!(["c2"]),
            &json!({ "finish": "prewired", "part": "PIGTAIL", "contacts": null })
        )]),
    );
    assert_eq!(
        said(&both, "harness.bought-unjoined"),
        ["Main: a pre-wired connector brings its own wire, so a splice has to join W5"]
    );
    for wrong in [
        json!({ "cavities": { "1": { "finish": "solder" } } }),
        json!({ "plug": "PLUG" }),
    ] {
        assert_eq!(
            refused(&doc, &json!([set("ends", &json!(["c1"]), &wrong)])).0,
            "invalid"
        );
    }
}

/// Every wire a core of the ready-made CABLE, in a 250 mm bundle.
fn ready_made() -> Value {
    let cores = (1..=4).map(|n| {
        set(
            "wires",
            &json!([format!("w{n}")]),
            &json!({ "cable": "cb1", "core": n.to_string() }),
        )
    });
    let mut ops = vec![
        add(
            "cables",
            &json!([{ "kind": "cable", "part": "CABLE", "bought": true, "shielded": true }]),
        ),
        add(
            "bundles",
            &json!([{ "a": "c1", "b": "c2", "lengthMm": 250 }]),
        ),
    ];
    ops.extend(cores);
    done(&wired(), &json!(ops))
}

#[test]
fn a_ready_made_cable_brings_its_connectors() {
    let doc = ready_made();
    let found = view(&doc);
    let harness = &found.harnesses[0];
    assert!(
        harness
            .ends
            .iter()
            .all(|e| e.comes_with.as_deref() == Some("cb1"))
    );
    let wire = &harness.wires[0];
    assert_eq!(
        (wire.cut_mm, wire.length_basis),
        (Some(300.0), Some("bought"))
    );
    assert_eq!(harness.cables[0].cut_mm, Some(300.0));
    assert_eq!(bom(&doc), ["ready-made cable CABLE, 300 mm ×1"]);
    assert_eq!(codes(&found), ["harness.pinout-look"]);

    // Written from its other end, a crossed pinout matches the same.
    let turned = done(
        &doc,
        &json!([set(
            "wires",
            &json!(["w1"]),
            &json!({ "a": cav("c2", "1"), "b": cav("c1", "1") })
        )]),
    );
    assert!(said(&turned, "harness.pinout-mismatch").is_empty());
}

#[test]
fn a_ready_made_cable_says_where_it_does_not_suit() {
    let doc = done(
        &ready_made(),
        &json!([
            set("bundles", &json!(["b1"]), &json!({ "lengthMm": 320 })),
            set(
                "wires",
                &json!(["w4"]),
                &json!({ "cable": null, "core": null })
            ),
            set(
                "wires",
                &json!(["w3"]),
                &json!({ "b": cav("c2", "5"), "note": "spare" })
            ),
        ]),
    );
    assert_eq!(
        said(&doc, "harness.pinout-mismatch"),
        ["CB1: CABLE has no wire for W3, and also joins pin 3 to 3, 4 to 4"]
    );
    assert_eq!(
        said(&doc, "harness.bought-short"),
        ["CB1: CABLE is 300 mm long, too short for W1, W2, W3: 320 mm"]
    );
    assert_eq!(
        said(&doc, "harness.bought-other-wire"),
        [
            "C1 comes ready-made with CB1, which has no place for W4",
            "C2 comes ready-made with CB1, which has no place for W4"
        ]
    );
    let twist = json!([add("cables", &json!([{ "kind": "twist", "bought": true }]))]);
    assert_eq!(refused(&doc, &twist).0, "invalid");
}

#[test]
fn only_one_connector_goes_on_a_board_s() {
    let pigtail = json!({ "finish": "prewired", "part": "PIGTAIL" });
    let said_of = |second: &Value| said(&sharing(&pigtail, second), "harness.connector-crowded");
    let twice = said_of(&pigtail);
    assert_eq!(twice.len(), 1, "{twice:?}");
    assert!(
        twice[0].ends_with("takes one of PIGTAIL (Main), PIGTAIL (Beside)"),
        "{twice:?}"
    );
    assert_eq!(said_of(&json!({ "part": "HSG" })).len(), 1);
    assert!(said_of(&json!({ "finish": "solder" })).is_empty());
    let housed = sharing(&json!({ "part": "HSG" }), &json!({}));
    assert!(said(&housed, "harness.connector-crowded").is_empty());
}

#[test]
fn a_ready_made_cable_takes_the_place_of_what_was_chosen_before() {
    let doc = done(
        &ready_made(),
        &json!([
            set(
                "ends",
                &json!(["c1"]),
                &json!({ "part": "HALF", "contacts": ["OTHER"] })
            ),
            set(
                "wires",
                &json!(["w1", "w2", "w3", "w4"]),
                &json!({ "part": "REEL", "lengthMm": 900 })
            ),
        ]),
    );
    assert!(said(&doc, "harness.part-unresolved").is_empty());
    assert_eq!(view(&doc).harnesses[0].wires[0].cut_mm, Some(300.0));
    // The typed length counts for nothing, which the fix puts right with the colors.
    let found = view(&doc);
    let look = found
        .findings
        .iter()
        .find(|f| f.code == "harness.pinout-look");
    let fixed = done(&doc, &json!(look.expect("it is found").action)["ops"]);
    assert!(said(&fixed, "harness.pinout-look").is_empty());
    assert_eq!(view(&fixed).harnesses[0].wires[0].item.length_mm, None);
}

#[test]
fn a_crossed_pinout_is_read_the_way_its_colors_agree() {
    let crossed = json!({ "wires": [{ "pin": "1", "to": "2", "color": "red" }, { "pin": "2", "to": "1", "color": "blue" }] });
    let mut sources = sources();
    let cable = sources.catalog.parts.get_mut("cable").expect("the part");
    cable.pinout = Some(serde_json::from_value(crossed).expect("a pinout"));
    for (near, far) in [("c1", "c2"), ("c2", "c1")] {
        let core = |a: &str, b: &str, n: &str, color: &str| json!({ "a": cav(near, a), "b": cav(far, b), "cable": "cb1", "core": n, "color": color });
        let doc = done(
            &base(),
            &json!([
                add(
                    "cables",
                    &json!([{ "kind": "cable", "part": "CABLE", "bought": true }])
                ),
                add(
                    "wires",
                    &json!([
                        core(
                            if near == "c1" { "1" } else { "2" },
                            if near == "c1" { "2" } else { "1" },
                            "1",
                            "red"
                        ),
                        core(
                            if near == "c1" { "2" } else { "1" },
                            if near == "c1" { "1" } else { "2" },
                            "2",
                            "blue"
                        )
                    ])
                )
            ]),
        );
        let doc: Document = serde_json::from_value(doc).expect("the document reads");
        let found = prism_systems::view(&doc, &sources);
        assert!(
            !codes(&found).iter().any(|c| c.contains("pinout")),
            "{near}: {:?}",
            codes(&found)
        );
    }
}

#[test]
fn a_core_takes_no_pin_from_a_pre_wired_connectors_own_wire() {
    let doc = done(
        &base(),
        &json!([
            set(
                "ends",
                &json!(["c1"]),
                &json!({ "finish": "prewired", "part": "PIGTAIL" })
            ),
            add("cables", &json!([{ "kind": "cable" }])),
            add(
                "wires",
                &json!([{ "a": cav("c1", "1"), "b": cav("c2", "1"), "cable": "cb1", "core": "1" },
                                 { "a": cav("c1", "1"), "b": cav("c2", "2"), "shared": true, "color": "black" }])
            )
        ]),
    );
    assert!(said(&doc, "harness.pinout-mismatch").is_empty());
    assert_eq!(
        view(&doc).harnesses[0].wires[1].comes_with.as_deref(),
        Some("c1")
    );
    assert_eq!(said(&doc, "harness.bought-unjoined").len(), 1);
}

#[test]
fn a_typed_length_counts_while_the_catalog_has_none() {
    let mut sources = sources();
    let cable = sources.catalog.parts.get_mut("cable").expect("the part");
    for color in &mut cable.pinout.as_mut().expect("its wires").wires {
        color.color = None;
    }
    cable.pinout.as_mut().expect("its wires").length_mm = None;
    let typed = json!([set("wires", &json!(["w1"]), &json!({ "lengthMm": 900 }))]);
    let doc = serde_json::from_value(done(&ready_made(), &typed)).expect("the document reads");
    let found = prism_systems::view(&doc, &sources);
    assert!(!codes(&found).contains(&"harness.pinout-look"));
    assert_eq!(found.harnesses[0].wires[0].cut_mm, Some(900.0));
}

#[test]
fn a_bought_part_is_offered_by_its_role_before_it_has_a_pinout() {
    let offered = |fields: Value| -> Vec<String> {
        let doc = done(&wired(), &json!([set("ends", &json!(["c1"]), &fields)]));
        let end = &view(&doc).harnesses[0].ends[0];
        end.proposed_parts.iter().map(|p| p.mpn.clone()).collect()
    };
    assert_eq!(offered(json!({ "finish": "prewired" })), ["UNDRAWN"]);
    assert_eq!(offered(json!({ "label": "P1" })), ["HSG"]);
}

#[test]
fn a_harness_carries_notes_and_pictures_for_the_workshop() {
    let set = |fields: Value| {
        let mut op = json!({ "op": "set-harness", "id": "h1" });
        for (key, value) in fields.as_object().expect("fields") {
            op[key] = value.clone();
        }
        json!([op])
    };
    let given = json!({
        "notes": [{ "text": "Tie every 50 mm.", "at": ["c1", "b99"] }, { "text": "Bake it." }],
        "pictures": [{ "file": "a.png", "caption": "Latch side up", "at": ["c2"] }],
    });
    let noted = done(&wired(), &set(given));
    let seen = view(&noted).harnesses.swap_remove(0);
    // One that is gone, or never was, is not listed.
    assert_eq!(seen.notes[0].at, ["c1"]);
    assert_eq!(
        (seen.notes.len(), seen.pictures[0].file.as_str()),
        (2, "a.png")
    );
    // A new harness does not take along what it has not got: its next splice may be that one.
    let text = json!([{ "text": "Crimp it.", "at": ["s1", "s1"] }]);
    let added = done(
        &noted,
        &json!([
            { "op": "remove-harness", "id": "h1" },
            { "op": "add-harness", "id": "h2", "name": "Main", "links": [], "content": { "notes": text } },
        ]),
    );
    assert_eq!(
        added["harnesses"][0]["notes"],
        json!([{ "text": "Crimp it." }])
    );
    let twice = done(&noted, &set(json!({ "notes": text })));
    assert_eq!(twice["harnesses"][0]["notes"][0]["at"], json!(["s1"]));
    let cleared = done(&noted, &set(json!({ "notes": [] })));
    let seen = view(&cleared).harnesses.swap_remove(0);
    assert_eq!((seen.notes.len(), seen.pictures.len()), (0, 1));
    for bad in [
        json!({ "notes": [{ "text": " " }] }),
        json!({ "notes": [{ "text": "x".repeat(2001) }] }),
        json!({ "notes": [{ "note": "x" }] }),
        json!({ "notes": vec![json!({ "text": "x" }); 101] }),
        json!({ "pictures": [{ "caption": "No file" }] }),
    ] {
        assert!(apply(&noted, &set(bad)).is_err());
    }
}

#[test]
fn a_seal_or_contact_chosen_for_one_pin_is_checked_like_any_other() {
    let doc = done(
        &wired(),
        &json!([
            set(
                "wires",
                &json!(["w1", "w2", "w3"]),
                &json!({ "part": "WIRE", "awg": 24 })
            ),
            set(
                "ends",
                &json!(["c1"]),
                &json!({ "cavities": {
                "1": { "seal": "BIG" }, "2": { "seal": "SMALL" },
                "3": { "seal": "NOBODY KNOWS", "contact": "NOR THIS" } } })
            )
        ]),
    );
    let view = view(&doc);
    let seals: Vec<&str> = view
        .findings
        .iter()
        .filter(|f| f.code == "harness.seal-size")
        .map(|f| f.message.as_str())
        .collect();
    assert_eq!(seals.len(), 1, "{seals:?}");
    assert!(seals[0].ends_with("on pin 1"), "{seals:?}");
    let pins = json!(view.harnesses[0].ends[0].pins);
    assert_eq!(pins[1]["unchecked"], Value::Null);
    assert_eq!(pins[2]["unchecked"], json!(["contact", "seal"]));
}

#[test]
fn a_wire_on_a_wrong_pin_at_both_ends_is_two_findings() {
    let wire = json!([{ "a": cav("c1", "99"), "b": cav("c2", "99") }]);
    let doc = done(&base(), &json!([add("wires", &wire)]));
    let view = view(&doc);
    let wrong: Vec<&str> = view
        .findings
        .iter()
        .filter(|f| f.code == "harness.pin-missing")
        .map(|f| f.key.as_str())
        .collect();
    assert_eq!(wrong.len(), 2, "{wrong:?}");
    assert_ne!(wrong[0], wrong[1]);
}
