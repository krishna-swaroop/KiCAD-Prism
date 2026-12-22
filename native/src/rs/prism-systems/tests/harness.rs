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
    ]
    .into_iter()
    .collect();
    serde_json::from_value(json!({
        "boards": { "a@c0ffee1": make("JA", refs(&a)), "b@c0ffee1": make("JB", refs(&b)),
                    "c@c0ffee1": board(&[("JC", &[("1", "+12V_C")])]) },
        "catalog": { "parts": parts,
                     "pairs": { "JA-MPN|HSG": {}, "HSG|JA-MPN": {} } } }))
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
    assert_eq!(from.harness.as_ref().unwrap().wires, ["W5", "W7"]);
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
    assert_eq!(crossed.harness.as_ref().unwrap().parts, ["R1"]);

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

#[test]
fn an_inline_pair_makes_two_assemblies_and_one_net() {
    let halves = json!([{ "id": "c3", "kind": "inline", "mate": "c4", "ways": 2 },
                        { "id": "c4", "kind": "inline", "mate": "c3", "ways": 2 }]);
    let doc = done(
        &base(),
        &json!([
            add("ends", &halves),
            add(
                "wires",
                &json!([{ "a": cav("c1", "3"), "b": cav("c3", "1") },
                             { "a": cav("c4", "1"), "b": cav("c2", "3") }])
            )
        ]),
    );
    let pieces = view(&doc).harnesses[0].assemblies.clone();
    let ends: Vec<_> = pieces.iter().map(|p| p.ends.clone()).collect();
    assert_eq!(ends, [["c1", "c3"], ["c2", "c4"]]);
    let found = follow(&doc, "CAN_H", &[]);
    assert_eq!(reached(&found), ["a", "b"]);
    let wide = json!([add(
        "wires",
        &json!([{ "a": cav("c1", "4"), "b": cav("c3", "3") }])
    )]);
    assert_eq!(refused(&doc, &wide).0, "invalid");
}

/// Two shielded cables that meet at a patch connector, with a bundle on each side.
fn patched() -> Value {
    let halves = json!([{ "id": "c3", "kind": "inline", "mate": "c4", "ways": 1, "piece": "Radio side", "part": "PLUG" },
                        { "id": "c4", "kind": "inline", "mate": "c3", "ways": 1, "part": "SOCKET" }]);
    let shell = |end: &str| json!({ "at": end, "land": "backshell" });
    done(
        &base(),
        &json!([
            add("ends", &halves),
            add("cables", &json!([{ "kind": "cable" }, { "kind": "cable" }])),
            add(
                "wires",
                &json!([
                    { "a": cav("c1", "3"), "b": cav("c3", "1"), "cable": "cb1", "core": "1" },
                    { "a": shell("c1"), "b": shell("c3"), "cable": "cb1", "core": "S" },
                    { "a": cav("c4", "1"), "b": cav("c2", "3"), "cable": "cb2", "core": "1" },
                    { "a": shell("c4"), "b": shell("c2"), "cable": "cb2", "core": "S" },
                ])
            ),
            add(
                "bundles",
                &json!([{ "a": "c1", "b": "c3", "lengthMm": 100 }, { "a": "c4", "b": "c2", "lengthMm": 300 }])
            ),
        ]),
    )
}

#[test]
fn each_piece_has_a_name_and_buys_its_own_parts() {
    let doc = patched();
    let found = view(&doc);
    let h = &found.harnesses[0];
    let names: Vec<&str> = h.assemblies.iter().map(|p| p.name.as_str()).collect();
    assert_eq!(names, ["Radio side", "Piece 2"]);
    let has = |i: usize, mpn: &str| {
        let mut lines = h.assemblies[i].bom.iter();
        lines.any(|l| l.mpn.as_deref() == Some(mpn))
    };
    assert_eq!(
        [
            has(0, "PLUG"),
            has(0, "SOCKET"),
            has(1, "PLUG"),
            has(1, "SOCKET")
        ],
        [true, false, false, true]
    );
    let pieces = h.assemblies.iter().flat_map(|p| &p.bom);
    let pieces: usize = pieces.map(|l| l.quantity).sum();
    assert_eq!(pieces, h.bom.iter().map(|l| l.quantity).sum::<usize>());
}

#[test]
fn a_shield_goes_on_through_the_shells_of_a_mated_pair() {
    let doc = patched();
    let shields: Vec<_> = view(&doc).harnesses[0]
        .wires
        .iter()
        .filter(|w| w.item.is_shield())
        .map(|w| w.net.clone())
        .collect();
    assert_eq!(shields.len(), 2);
    assert_eq!(shields[0], shields[1]);
    assert!(!codes(&view(&doc)).contains(&"harness.patch-bypassed"));
}

#[test]
fn a_wire_past_a_patch_connector_keeps_its_sides_together() {
    let doc = done(
        &patched(),
        &json!([add(
            "wires",
            &json!([{ "a": cav("c1", "4"), "b": cav("c2", "4") }])
        )]),
    );
    let found = view(&doc);
    assert_eq!(found.harnesses[0].assemblies.len(), 1);
    assert!(codes(&found).contains(&"harness.patch-bypassed"));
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
    assert!(!codes(&found).contains(&"harness.cavity-overlap"));
    let clash = done(
        &doc,
        &json!([{ "op": "move-wires", "harness": "h2", "from": cav("c1", "1"), "to": cav("c1", "2") }]),
    );
    assert!(codes(&view(&clash)).contains(&"harness.cavity-overlap"));
}

#[test]
fn an_end_comes_back_with_its_link_under_its_own_id() {
    let both = done(
        &base(),
        &json!([
            { "op": "set-harness", "id": "h1", "links": ["l1", "l2"] },
            set("ends", &json!(["c3"]), &json!({ "part": "HOUSING" })),
        ]),
    );
    let one = done(
        &both,
        &json!([{ "op": "set-harness", "id": "h1", "links": ["l1"] }]),
    );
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
