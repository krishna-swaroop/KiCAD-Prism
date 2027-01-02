//! Boards stacked through one connector: which connectors take two mates, the side each takes,
//! how their pins meet, and the order the boards stand in.

use prism_systems::document::Document;
use prism_systems::ops;
use prism_systems::out::View;
use prism_systems::sources::Sources;
use serde_json::{Value, json};

/// Two rows of three, so that the pads show which way up the board is.
const FIELD: [[f64; 2]; 6] = [
    [0.0, 0.0],
    [0.0, 2.0],
    [0.0, 4.0],
    [3.0, 0.0],
    [3.0, 2.0],
    [3.0, 4.0],
];

/// A board whose J1 says `field` in `Prism.Connector`, with pin n on net `<name>_<n>`.
fn board(name: &str, side: &str, field: Option<&str>, mpn: Option<&str>) -> Value {
    mirrored(name, side, field, mpn, false)
}

/// [`board`], with its pads mirrored in X when `over`, as a connector that meets another face to
/// face has them, or one on the underside.
fn mirrored(name: &str, side: &str, field: Option<&str>, mpn: Option<&str>, over: bool) -> Value {
    let x = if over { -1.0 } else { 1.0 };
    let pads: Vec<Value> = (1..)
        .zip(FIELD)
        .map(|(n, p)| json!({ "pad": n.to_string(), "positionMm": [10.0 + x * p[0], 10.0 + p[1]] }))
        .collect();
    let pins: Vec<Value> = (1..=6)
        .map(|n| json!({ "pad": n.to_string(), "nets": [format!("{name}_{n}")] }))
        .collect();
    let symbols =
        field.map(|f| json!([{ "kiidPath": "/j1", "properties": { "Prism.Connector": f } }]));
    json!({
        "status": "ready",
        "occurrences": { "symbols": symbols.unwrap_or_else(|| json!([])) },
        "systemInterface": {
            "boardThicknessMm": 1.6,
            "boardOutlineMm": { "minMm": [0.0, 0.0], "maxMm": [90.0, 96.0] },
            "components": [{
                "reference": "J1", "portKey": "/j1", "libId": "Connector:Conn_02x03", "mpn": mpn,
                "footprint": "Connector:X", "pins": pins,
                "geometry": { "positionMm": [10.0, 10.0], "rotationDeg": 0.0, "side": side, "pads": pads }
            }]
        }
    })
}

fn system(boards: &[(&str, Value)]) -> (Document, Sources) {
    let occurrences: Vec<Value> = boards
        .iter()
        .map(|(id, _)| {
            json!({ "id": id, "name": id, "kind": "board",
                    "source": { "projectId": id, "commit": "abcdef1", "follow": false } })
        })
        .collect();
    let pool: serde_json::Map<String, Value> = boards
        .iter()
        .map(|(id, b)| (format!("{id}@abcdef1"), b.clone()))
        .collect();
    let catalog = json!({ "parts": { "pc104": { "componentId": "cmp_pc104", "mpn": "PC104", "mount": "stack-through" } } });
    (
        serde_json::from_value(json!({ "occurrences": occurrences })).expect("a document"),
        serde_json::from_value(json!({ "boards": pool, "catalog": catalog })).expect("sources"),
    )
}

fn apply(doc: &Document, sources: &Sources, batch: Value) -> Result<Document, ops::Refusal> {
    let batch = batch.as_array().expect("a batch");
    ops::apply_checked(
        doc,
        batch,
        "ana",
        "2027-01-02T00:00:00Z",
        None,
        Some(sources),
    )
}

fn mate(id: &str, a: &str, b: &str) -> Value {
    json!({ "op": "connect", "id": id, "kind": "mate",
            "a": { "occ": a, "conn": "J1" }, "b": { "occ": b, "conn": "J1" } })
}

/// Three cards whose J1 is stack-through in KiCad.
fn cards() -> (Document, Sources) {
    let card = |name| board(name, "top", Some("Stack-through"), None);
    system(&[
        ("cpu", card("cpu")),
        ("relay", card("relay")),
        ("power", card("power")),
    ])
}

fn codes(view: &View) -> Vec<&str> {
    view.findings.iter().map(|f| f.code).collect()
}

fn height(view: &View, id: &str) -> f64 {
    let at = view
        .places
        .iter()
        .find(|p| p.id == id)
        .expect("it is placed");
    at.pose.translation_mm[2]
}

fn sides(view: &View, id: &str) -> Value {
    let mate = view
        .connections
        .iter()
        .find(|c| c.id == id)
        .expect("it is there");
    json!(mate.faces)
}

#[test]
fn a_stack_passes_every_pin_through_and_stands_in_order() {
    let (doc, sources) = cards();
    let doc = apply(
        &doc,
        &sources,
        json!([mate("m1", "cpu", "relay"), mate("m2", "relay", "power")]),
    )
    .unwrap();
    let view = prism_systems::view(&doc, &sources);
    assert_eq!(sides(&view, "m1"), json!({ "a": "top", "b": "bottom" }));
    assert_eq!(sides(&view, "m2"), json!({ "a": "top", "b": "bottom" }));
    assert!(
        !codes(&view).contains(&"mate.conn-reused"),
        "{:?}",
        codes(&view)
    );
    assert!(!codes(&view).contains(&"mate.unmapped-pins"));
    let m2 = view.connections.iter().find(|c| c.id == "m2").unwrap();
    assert_eq!((m2.basis, m2.pins.len()), (Some("by-number"), 6));
    // Pin 5 of the card at the bottom is on one net with pin 5 of the card at the top.
    let net = view
        .nets
        .iter()
        .find(|n| n.nets.iter().any(|l| l.net == "cpu_5"))
        .unwrap();
    let mut on: Vec<&str> = net.nets.iter().map(|l| l.net.as_str()).collect();
    on.sort_unstable();
    assert_eq!(on, ["cpu_5", "power_5", "relay_5"]);
    let (cpu, relay, power) = (
        height(&view, "cpu"),
        height(&view, "relay"),
        height(&view, "power"),
    );
    assert!(
        (relay - cpu - 11.6).abs() < 1e-6 && (power - relay - 11.6).abs() < 1e-6,
        "{cpu} {relay} {power}"
    );
}

#[test]
fn a_mate_drawn_from_the_top_card_down_takes_the_sides_that_are_left() {
    let (doc, sources) = cards();
    let doc = apply(
        &doc,
        &sources,
        json!([mate("m1", "cpu", "relay"), mate("m2", "power", "relay")]),
    )
    .unwrap();
    let view = prism_systems::view(&doc, &sources);
    assert_eq!(sides(&view, "m2"), json!({ "a": "bottom", "b": "top" }));
    assert!(height(&view, "power") > height(&view, "relay"));
    // Taking the lower mate out does not turn the upper one over.
    let doc = apply(&doc, &sources, json!([{ "op": "disconnect", "id": "m1" }])).unwrap();
    assert_eq!(
        sides(&prism_systems::view(&doc, &sources), "m2"),
        json!({ "a": "bottom", "b": "top" })
    );
}

#[test]
fn a_gap_sets_how_far_apart_two_boards_are() {
    let (doc, sources) = cards();
    let doc = apply(
        &doc,
        &sources,
        json!([mate("m1", "cpu", "relay"), { "op": "set-mate", "id": "m1", "gapMm": 15.24 }]),
    )
    .unwrap();
    let view = prism_systems::view(&doc, &sources);
    assert!((height(&view, "relay") - height(&view, "cpu") - 16.84).abs() < 1e-6);
    // Turned the other way, the relay card is below.
    let doc = apply(
        &doc,
        &sources,
        json!([{ "op": "set-mate", "id": "m1", "faces": { "a": "bottom", "b": "top" } }]),
    )
    .unwrap();
    let view = prism_systems::view(&doc, &sources);
    assert!((height(&view, "relay") - height(&view, "cpu") + 16.84).abs() < 1e-6);
    for (field, value) in [
        ("gapMm", json!(-1)),
        ("faces", json!({ "a": "top", "b": "top" })),
        ("faces", json!({ "a": "left" })),
    ] {
        assert!(
            apply(
                &doc,
                &sources,
                json!([{ "op": "set-mate", "id": "m1", field: value }])
            )
            .is_err(),
            "{field}"
        );
    }
}

#[test]
fn a_third_mate_and_two_on_one_side_are_errors() {
    let card = |name| board(name, "top", Some("stack"), None);
    let (doc, sources) = system(&[
        ("a", card("a")),
        ("b", card("b")),
        ("c", card("c")),
        ("d", card("d")),
    ]);
    let doc = apply(
        &doc,
        &sources,
        json!([mate("m1", "a", "b"), mate("m2", "b", "c")]),
    )
    .unwrap();
    let twice = apply(
        &doc,
        &sources,
        json!([{ "op": "set-mate", "id": "m2", "faces": { "a": "bottom", "b": "top" } }]),
    )
    .unwrap();
    let said = |doc: &Document| {
        let view = prism_systems::view(doc, &sources);
        view.findings
            .iter()
            .filter(|f| f.code == "mate.conn-reused")
            .map(|f| f.message.clone())
            .collect::<Vec<_>>()
    };
    assert_eq!(said(&twice), ["b J1 bottom is used by M1, M2"]);
    let third = apply(&doc, &sources, json!([mate("m3", "b", "d")])).unwrap();
    assert_eq!(said(&third), ["b J1 is used by M1, M2, M3"]);
}

#[test]
fn only_a_connector_someone_says_is_stack_through_takes_two() {
    // In the catalog, in the symbol, or marked in the system.
    let reused = |doc: &Document, sources: &Sources| {
        codes(&prism_systems::view(doc, sources)).contains(&"mate.conn-reused")
    };
    let mates = json!([mate("m1", "a", "b"), mate("m2", "b", "c")]);
    let three = |make: &dyn Fn(&str) -> Value| {
        system(&[("a", make("a")), ("b", make("b")), ("c", make("c"))])
    };

    let (doc, sources) = three(&|n| board(n, "top", None, Some("PC104")));
    assert!(!reused(
        &apply(&doc, &sources, mates.clone()).unwrap(),
        &sources
    ));

    let (doc, sources) = three(&|n| board(n, "top", Some("yes"), None));
    let plain = apply(&doc, &sources, mates).unwrap();
    assert!(reused(&plain, &sources));
    let marks = |on: bool| json!([{ "op": "set-stack-through", "items": { "a/J1": on, "b/J1": on, "c/J1": on } }]);
    let marked = apply(&plain, &sources, marks(true)).unwrap();
    let view = prism_systems::view(&marked, &sources);
    assert!(!reused(&marked, &sources));
    assert_eq!(
        view.occurrences[0].connectors[0].mount.as_deref(),
        Some("stack-through")
    );
    // The mates were there first, so nobody chose their sides.
    assert_eq!(
        (sides(&view, "m1"), sides(&view, "m2")),
        (
            json!({ "a": "top", "b": "bottom" }),
            json!({ "a": "top", "b": "bottom" })
        )
    );
    assert!(reused(
        &apply(&marked, &sources, marks(false)).unwrap(),
        &sources
    ));
    // A system without marks is stored as it always was.
    assert!(json!(plain).get("stackThrough").is_none());
    assert!(
        apply(
            &plain,
            &sources,
            json!([{ "op": "set-stack-through", "items": { "zz/J1": true } }])
        )
        .is_err()
    );
}

#[test]
fn a_card_on_an_ordinary_connector_takes_the_side_it_opens_to() {
    for (side, face, sign) in [("top", "bottom", 1.0), ("bottom", "top", -1.0)] {
        let (doc, sources) = system(&[
            ("card", board("card", "top", Some("stack"), None)),
            ("base", board("base", side, None, None)),
        ]);
        let mut join = mate("m1", "card", "base");
        join["mapping"] = json!("by-number");
        let view = prism_systems::view(&apply(&doc, &sources, json!([join])).unwrap(), &sources);
        assert_eq!(sides(&view, "m1"), json!({ "a": face }));
        assert!(
            sign * (height(&view, "card") - height(&view, "base")) > 0.0,
            "{side}"
        );
    }
}

#[test]
fn a_harness_can_take_the_side_no_board_is_on() {
    let card = |name| board(name, "top", Some("stack"), None);
    let (doc, sources) = system(&[
        ("cpu", card("cpu")),
        ("relay", card("relay")),
        ("power", card("power")),
        ("far", card("far")),
    ]);
    let link = |id: &str| {
        json!({ "op": "connect", "id": id, "kind": "link", "mapping": "by-number",
        "a": { "occ": "relay", "conn": "J1" }, "b": { "occ": "far", "conn": "J1" } })
    };
    let one = apply(
        &doc,
        &sources,
        json!([mate("m1", "cpu", "relay"), link("l1")]),
    )
    .unwrap();
    assert!(!codes(&prism_systems::view(&one, &sources)).contains(&"link.conn-mated"));
    let both = apply(&one, &sources, json!([mate("m2", "relay", "power")])).unwrap();
    assert!(codes(&prism_systems::view(&both, &sources)).contains(&"link.conn-mated"));
}

#[test]
fn a_package_offers_only_the_side_that_is_left() {
    let (doc, sources) = cards();
    let export = json!({ "op": "export", "id": "x1", "name": "Bus", "end": { "occ": "relay", "conn": "J1" } });
    let mount = |doc: &Document| {
        let view = prism_systems::view(doc, &sources);
        view.exports[0]
            .connector
            .as_ref()
            .and_then(|c| c.mount.clone())
    };
    let doc = apply(&doc, &sources, json!([export])).unwrap();
    assert_eq!(mount(&doc).as_deref(), Some("stack-through"));
    let doc = apply(&doc, &sources, json!([mate("m1", "cpu", "relay")])).unwrap();
    assert_eq!(mount(&doc).as_deref(), Some("board"));
}

#[test]
fn a_board_that_cannot_be_read_is_not_an_error_of_the_stack() {
    for status in ["restricted", "pending", "failed"] {
        for marked in [false, true] {
            let (doc, sources) = cards();
            let mut ops = json!([mate("m1", "cpu", "relay"), mate("m2", "relay", "power")]);
            if marked {
                let mark = json!({ "op": "set-stack-through", "items": { "relay/J1": true } });
                ops.as_array_mut().unwrap().push(mark);
            }
            let doc = apply(&doc, &sources, ops).unwrap();
            let mut pool = json!({});
            for id in ["cpu", "power"] {
                pool[format!("{id}@abcdef1")] = board(id, "top", Some("stack"), None);
            }
            pool["relay@abcdef1"] = json!({ "status": status });
            let partial: Sources = serde_json::from_value(json!({ "boards": pool })).unwrap();
            let view = prism_systems::view(&doc, &partial);
            assert!(
                !codes(&view).contains(&"mate.conn-reused"),
                "{status} {marked}"
            );
            assert_eq!(sides(&view, "m2"), json!({ "a": "top", "b": "bottom" }));
            // A mate added meanwhile keeps no side that was only guessed.
            let doc = apply(
                &doc,
                &partial,
                json!([{ "op": "disconnect", "id": "m2" }, mate("m3", "relay", "power")]),
            )
            .unwrap();
            let view = prism_systems::view(&doc, &sources);
            assert_eq!(sides(&view, "m3"), json!({ "a": "top", "b": "bottom" }));
        }
    }
}

#[test]
fn paired_stack_through_parts_still_go_straight_through() {
    let boards = [
        ("a", board("a", "top", None, Some("PC104"))),
        ("b", board("b", "top", None, Some("PC104B"))),
    ];
    let (doc, _) = system(&boards);
    let datum =
        json!({ "origin": [11.5, 8.0, 0.0], "normal": [0.0, 0.0, 1.0], "key": [0.0, 1.0, 0.0] });
    let part = |id: &str, mpn: &str| json!({ "componentId": id, "mpn": mpn, "mount": "stack-through", "datum": datum });
    let pool = json!({ "a@abcdef1": boards[0].1, "b@abcdef1": boards[1].1 });
    let with = |pin_map: Value| -> Sources {
        let pair = json!({ "matedGapMm": 15.24, "keyRelation": "aligned", "pinMap": pin_map });
        serde_json::from_value(json!({ "boards": pool, "catalog": {
            "parts": { "pc104": part("x", "PC104"), "pc104b": part("y", "PC104B") }, "pairs": { "x|y": pair } } })).unwrap()
    };
    let pins = |sources: &Sources| {
        let doc = apply(&doc, sources, json!([mate("m1", "a", "b")])).unwrap();
        let view = prism_systems::view(&doc, sources);
        let c = &view.connections[0];
        (
            c.basis,
            c.pins
                .iter()
                .map(|p| (p.a.number.clone(), p.b.number.clone()))
                .collect::<Vec<_>>(),
        )
    };
    let (basis, rows) = pins(&with(Value::Null));
    assert_eq!((basis, rows.len()), (Some("by-number"), 6));
    assert!(rows.iter().all(|(a, b)| a == b), "{rows:?}");
    // A pin map someone wrote is a better word than the number.
    let (basis, rows) = pins(&with(json!({ "1": "2", "2": "1" })));
    assert_eq!((basis, rows.len()), (Some("pin-map"), 2));
}

#[test]
fn a_turned_over_board_stays_on_the_side_its_connector_faces() {
    let card = || board("card", "top", Some("stack"), None);
    let over = || mirrored("mezz", "top", None, None, true);
    for (a, b) in [("card", "mezz"), ("mezz", "card")] {
        let (doc, sources) = system(&[("card", card()), ("mezz", over())]);
        let mut join = mate("m1", a, b);
        join["mapping"] = json!("by-number");
        let view = prism_systems::view(&apply(&doc, &sources, json!([join])).unwrap(), &sources);
        let side = if a == "card" { "a" } else { "b" };
        assert_eq!(sides(&view, "m1"), json!({ side: "top" }));
        let at = |id: &str| view.places.iter().find(|p| p.id == id).unwrap().pose;
        // In the card's own frame, the other board is above it.
        let there = at("card").inverse().then(&at("mezz"));
        assert!(there.translation_mm[2] > 0.0, "{a} {b}: {there:?}");
    }
}

#[test]
fn a_card_with_its_connector_underneath_keeps_its_place_in_the_stack() {
    let card = |name| board(name, "top", Some("stack"), None);
    let (doc, sources) = system(&[
        ("cpu", card("cpu")),
        (
            "relay",
            mirrored("relay", "bottom", Some("stack"), None, true),
        ),
        ("power", card("power")),
    ]);
    let doc = apply(
        &doc,
        &sources,
        json!([mate("m1", "cpu", "relay"), mate("m2", "relay", "power")]),
    )
    .unwrap();
    let view = prism_systems::view(&doc, &sources);
    assert!(
        view.places.iter().all(|p| p.source == "mate"),
        "{:?}",
        view.places
    );
    let at = |id: &str| view.places.iter().find(|p| p.id == id).unwrap().pose;
    let seen = |id: &str| at("cpu").inverse().then(&at(id)).translation_mm[2];
    assert!(
        (seen("relay") - 11.6).abs() < 1e-6 && (seen("power") - 23.2).abs() < 1e-6,
        "{} {}",
        seen("relay"),
        seen("power")
    );
}

#[test]
fn mates_made_before_the_mark_keep_their_sides_too() {
    let plain = |name| board(name, "top", None, None);
    let (doc, sources) = system(&[
        ("cpu", plain("cpu")),
        ("relay", plain("relay")),
        ("power", plain("power")),
    ]);
    let marks = json!({ "op": "set-stack-through", "items": { "cpu/J1": true, "relay/J1": true, "power/J1": true } });
    let doc = apply(
        &doc,
        &sources,
        json!([
            mate("m1", "cpu", "relay"),
            mate("m2", "power", "relay"),
            marks
        ]),
    )
    .unwrap();
    let doc = apply(&doc, &sources, json!([{ "op": "disconnect", "id": "m1" }])).unwrap();
    let view = prism_systems::view(&doc, &sources);
    assert_eq!(sides(&view, "m2"), json!({ "a": "bottom", "b": "top" }));
    assert!(height(&view, "power") > height(&view, "relay"));
}

#[test]
fn no_side_is_kept_that_rests_on_a_guess() {
    let card = |name| board(name, "top", Some("stack"), None);
    let (doc, sources) = system(&[
        ("card", card("card")),
        ("mezz", mirrored("mezz", "top", None, None, true)),
        ("two", card("two")),
        ("three", card("three")),
    ]);
    let by_number = json!({ "op": "set-mapping", "id": "m1", "mapping": "by-number" });
    // The pads of the mezzanine say which side it is on only once its pins are joined.
    let stack = json!([
        mate("m1", "card", "mezz"),
        mate("m2", "card", "two"),
        mate("m3", "two", "three")
    ]);
    let doc = apply(&doc, &sources, stack).unwrap();
    assert!(
        doc.connections.iter().all(|c| c.faces.is_none()),
        "{:?}",
        doc.connections
    );
    // One pin, or three in a row, fit either way up.
    for some in [json!({ "1": "1" }), json!({ "1": "1", "2": "2", "3": "3" })] {
        let part = json!({ "op": "set-mapping", "id": "m1", "mapping": some });
        let mark = json!({ "op": "set-stack-through", "items": { "two/J1": true } });
        let doc = apply(&doc, &sources, json!([part, mark])).unwrap();
        assert!(doc.connections.iter().all(|c| c.faces.is_none()), "{some}");
    }
    let doc = apply(&doc, &sources, json!([by_number])).unwrap();
    let view = prism_systems::view(&doc, &sources);
    assert_eq!(sides(&view, "m1"), json!({ "a": "top" }));
    assert_eq!(sides(&view, "m2"), json!({ "a": "bottom", "b": "top" }));
    let at = |id: &str| view.places.iter().find(|p| p.id == id).unwrap().pose;
    let seen = |id: &str| at("card").inverse().then(&at(id)).translation_mm[2];
    assert!(seen("mezz") > 0.0 && seen("two") < 0.0 && seen("three") < seen("two"));
    // Now they are known, the next edit keeps them.
    let doc = apply(
        &doc,
        &sources,
        json!([{ "op": "set-stack-through", "items": { "two/J1": true } }]),
    )
    .unwrap();
    assert!(doc.connections[1].faces.is_some() && doc.connections[2].faces.is_some());
}

#[test]
fn no_side_is_kept_beside_a_board_that_cannot_be_read() {
    let card = |name| board(name, "top", Some("stack"), None);
    let (doc, sources) = system(&[
        ("card", card("card")),
        ("base", board("base", "top", None, None)),
        ("two", card("two")),
    ]);
    let mut join = mate("m1", "card", "base");
    join["mapping"] = json!("by-number");
    let doc = apply(&doc, &sources, json!([join])).unwrap();
    let partial: Sources = serde_json::from_value(json!({ "boards": {
        "card@abcdef1": card("card"), "two@abcdef1": card("two"), "base@abcdef1": { "status": "restricted" } } })).unwrap();
    let doc = apply(&doc, &partial, json!([mate("m2", "card", "two")])).unwrap();
    let view = prism_systems::view(&doc, &sources);
    assert_eq!(
        (sides(&view, "m1"), sides(&view, "m2")),
        (
            json!({ "a": "bottom" }),
            json!({ "a": "top", "b": "bottom" })
        )
    );
}
