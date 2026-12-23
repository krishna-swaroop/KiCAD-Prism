//! Following a net from board to board: names that change, forks, loops, series parts,
//! packages, boards the reader may not see, and finding a net in the first place.

use prism_systems::document::Document;
use prism_systems::sources::Sources;
use prism_systems::trace::{Level, Segment, Start, Trace, search, trace};
use serde_json::{Value, json};
use std::collections::BTreeMap;

/// A board from `(reference, [(pin, net)])`; a reference starting with J is a connector.
fn board(parts: &[(&str, &[(&str, &str)])]) -> Value {
    let components: Vec<Value> = parts
        .iter()
        .map(|(reference, pins)| {
            let lib = if reference.starts_with('J') {
                "Connector:C"
            } else {
                "Device:X"
            };
            let pins: Vec<Value> = pins
                .iter()
                .map(|(pad, net)| {
                    let nets = if net.is_empty() {
                        json!([])
                    } else {
                        json!([net])
                    };
                    json!({ "pad": pad, "nets": nets, "pinNames": [format!("P{pad}")],
                            "powerNet": net.starts_with('+') })
                })
                .collect();
            json!({ "reference": reference, "portKey": format!("/{reference}"), "libId": lib,
                    "value": "", "pins": pins })
        })
        .collect();
    json!({ "status": "ready", "systemInterface": { "components": components },
            "occurrences": { "symbols": [] } })
}

fn place(id: &str) -> Value {
    json!({ "id": id, "name": id.to_uppercase(), "kind": "board",
            "source": { "projectId": id, "commit": "c1" } })
}

fn package(id: &str, system: &str) -> Value {
    json!({ "id": id, "name": id.to_uppercase(), "kind": "package",
            "source": { "systemId": system, "revision": 1 } })
}

fn mate(id: &str, a: [&str; 2], b: [&str; 2], pins: &Value) -> Value {
    json!({ "id": id, "kind": "mate", "a": { "occ": a[0], "conn": a[1] }, "b": { "occ": b[0], "conn": b[1] },
            "mapping": { "kind": "pin-map", "pinMap": pins } })
}

struct System {
    document: Document,
    sources: Sources,
    packages: BTreeMap<String, Level>,
}

fn system(occurrences: &[Value], connections: &[Value], boards: &[(&str, Value)]) -> System {
    let pool: serde_json::Map<String, Value> = boards
        .iter()
        .map(|(id, b)| (format!("{id}@c1"), b.clone()))
        .collect();
    System {
        document: serde_json::from_value(
            json!({ "occurrences": occurrences, "connections": connections }),
        )
        .expect("the document reads"),
        sources: serde_json::from_value(json!({ "boards": pool })).expect("the sources read"),
        packages: BTreeMap::new(),
    }
}

impl System {
    fn net(&self, at: &str, net: &str, through: &[&str]) -> Trace {
        let start = Start {
            at: at.into(),
            net: Some(net.into()),
            ..Start::default()
        };
        self.from(&start, through).expect("the net is there")
    }

    fn from(&self, start: &Start, through: &[&str]) -> Option<Trace> {
        let through: Vec<String> = through.iter().map(|t| (*t).to_owned()).collect();
        trace(
            &self.document,
            &self.sources,
            &self.packages,
            start,
            &through,
        )
    }

    fn find(&self, query: &str) -> Vec<(String, Vec<String>, usize)> {
        search(&self.document, &self.sources, &self.packages, query, 50)
            .nets
            .into_iter()
            .map(|h| (h.label, h.board, h.boards))
            .collect()
    }

    /// Export `end` as `port` and freeze the system as revision 1 of `id`, placed as a package in `outer`.
    fn nest(self, id: &str, port: &str, end: [&str; 2], outer: &mut System) {
        let mut document = json!(self.document);
        document["exports"] =
            json!([{ "id": "x1", "name": port, "end": { "occ": end[0], "conn": end[1] } }]);
        let document: Document = serde_json::from_value(document).unwrap();
        let view = json!(prism_systems::view(&document, &self.sources));
        let revision = json!({ "exports": view["exports"], "contains": [] });
        outer
            .sources
            .revisions
            .insert(format!("{id}@1"), serde_json::from_value(revision).unwrap());
        outer
            .packages
            .insert(format!("{id}@1"), serde_json::from_value(view).unwrap());
        outer.sources.boards.extend(self.sources.boards);
    }
}

fn stops(segment: &Segment) -> Vec<(String, &str, Option<&str>)> {
    segment
        .pins
        .iter()
        .filter_map(|p| {
            let stop = p.stop.as_ref()?;
            Some((
                format!("{} {}", p.conn, p.number),
                stop.reason,
                stop.at.as_deref(),
            ))
        })
        .collect()
}

fn ats(trace: &Trace) -> Vec<&str> {
    trace.segments.iter().map(|s| s.at.as_str()).collect()
}

/// `a` forks to `b` and `c`, which are also joined to each other.
fn ring() -> System {
    system(
        &[place("a"), place("b"), place("c")],
        &[
            mate("m1", ["a", "J1"], ["b", "J1"], &json!({"1": "1", "2": "2"})),
            mate("m2", ["a", "J2"], ["c", "J1"], &json!({"1": "1"})),
            mate("m3", ["b", "J2"], ["c", "J2"], &json!({"1": "1"})),
        ],
        &[
            (
                "a",
                board(&[
                    ("J1", &[("1", "/TX"), ("2", "/TX"), ("3", "/TX")]),
                    ("J2", &[("1", "/TX")]),
                    ("J3", &[("1", "/TX")]),
                    ("U1", &[("7", "/TX")]),
                    ("R1", &[("1", "/TX"), ("2", "GND")]),
                ]),
            ),
            (
                "b",
                board(&[
                    ("J1", &[("1", "/RX_B"), ("2", "/RX_B")]),
                    ("J2", &[("1", "/RX_B")]),
                ]),
            ),
            (
                "c",
                board(&[
                    ("J1", &[("1", "/RX_C")]),
                    ("J2", &[("1", "/RX_C")]),
                    ("J9", &[("1", "/TX")]),
                ]),
            ),
        ],
    )
}

#[test]
fn a_trace_is_a_tree_with_each_hop_under_its_own_name() {
    let found = ring().net("a", "/TX", &[]);
    assert_eq!(ats(&found), ["a", "b", "c"]);
    assert_eq!(found.names, ["TX", "RX_B", "RX_C"]);
    let from: Vec<_> = found
        .segments
        .iter()
        .filter_map(|s| s.from.as_ref())
        .map(|f| {
            (
                f.segment,
                f.connection.as_ref().unwrap().id.as_str(),
                f.a.conn.as_str(),
                f.b.number.as_str(),
                f.pins,
            )
        })
        .collect();
    // Two pins of m1 carry the net; c is reached from a, not a second time round the loop.
    assert_eq!(from, [(0, "m1", "J1", "1", 2), (0, "m2", "J2", "1", 1)]);
    let loops = &found.segments[1].pins[2].to[0];
    assert_eq!((loops.segment, loops.connection.id.as_str()), (2, "m3"));
}

#[test]
fn a_pin_that_goes_nowhere_says_why() {
    let found = ring().net("a", "/TX", &[]);
    assert_eq!(
        stops(&found.segments[0]),
        [
            ("J1 3".to_owned(), "unmapped", Some("B J1")),
            ("J3 1".to_owned(), "unconnected", None)
        ]
    );
    let chips: Vec<_> = found.segments[0]
        .parts
        .iter()
        .map(|p| (p.reference.as_str(), p.pins[0].number.as_str()))
        .collect();
    // The pull-down is no way on, and not worth naming.
    assert_eq!(chips, [("U1", "7")]);
    assert!(found.segments[0].series.is_empty());
}

#[test]
fn a_shared_name_joins_nothing() {
    let s = ring();
    let found = s.net("c", "/TX", &[]);
    assert_eq!(ats(&found), ["c"]);
    assert_eq!(
        s.find("tx"),
        [
            ("TX".to_owned(), vec!["A".to_owned()], 3),
            ("TX".to_owned(), vec!["C".to_owned()], 1)
        ]
    );
}

#[test]
fn a_net_is_found_by_any_of_its_names_or_a_pin() {
    let s = ring();
    assert_eq!(
        s.find("RX_C"),
        [("RX_C".to_owned(), vec!["C".to_owned()], 3)]
    );
    for query in ["b J1.2", "B J1 2", "b j1/2"] {
        assert_eq!(
            s.find(query),
            [("J1 2".to_owned(), vec!["B".to_owned()], 3)],
            "{query}"
        );
    }
    assert!(s.find("J1").is_empty() && s.find("  ").is_empty());
    let pin = Start {
        at: "b".into(),
        conn: Some("J1".into()),
        pin: Some("2".into()),
        ..Start::default()
    };
    assert_eq!(s.from(&pin, &[]).unwrap().segments.len(), 3);
    let none = Start {
        at: "b".into(),
        net: Some("/NOPE".into()),
        ..Start::default()
    };
    assert!(s.from(&none, &[]).is_none());
}

#[test]
fn a_series_part_is_offered_and_never_crossed_unasked() {
    let s = system(
        &[place("a"), place("b")],
        &[mate("m1", ["a", "J1"], ["b", "J1"], &json!({"1": "1"}))],
        &[
            (
                "a",
                board(&[
                    ("U1", &[("1", "/SIG_R")]),
                    ("R5", &[("1", "/SIG_R"), ("2", "/SIG")]),
                    ("J1", &[("1", "/SIG")]),
                    ("R6", &[("1", "/SIG"), ("2", "+3V3")]),
                    ("R7", &[("1", "/SIG"), ("2", "3V3")]),
                ]),
            ),
            ("b", board(&[("J1", &[("1", "/IN")])])),
        ],
    );
    let found = s.net("a", "/SIG_R", &[]);
    assert_eq!(found.segments.len(), 1);
    let part = &found.segments[0].series[0];
    assert_eq!(
        (part.id.as_str(), part.net.as_str(), part.segment),
        ("a/R5", "/SIG", None)
    );
    let on = s.net("a", "/SIG_R", &["a/R5"]);
    assert_eq!(on.names, ["SIG_R", "SIG", "IN"]);
    assert_eq!(on.segments[0].series[0].segment, Some(1));
    let from = on.segments[1].from.as_ref().unwrap();
    assert_eq!(
        (from.part.as_deref(), from.connection.is_none()),
        (Some("R5"), true)
    );
    // The pull-up is not a way on.
    assert_eq!(on.segments[1].series.len(), 1);
}

#[test]
fn a_supply_goes_on_through_what_carries_it_and_not_through_a_pull_up() {
    let mut a = board(&[
        ("J1", &[("1", "5V_IN")]),
        ("F1", &[("1", "5V_IN"), ("2", "Net-(F1-Pad2)")]),
        ("FB1", &[("1", "5V_IN"), ("2", "/PLL")]),
        ("R1", &[("1", "5V_IN"), ("2", "/OUT")]),
        ("R2", &[("1", "5V_IN"), ("2", "/LOAD")]),
        ("R3", &[("1", "5V_IN"), ("2", "/PG")]),
        ("C1", &[("1", "5V_IN"), ("2", "/SS")]),
    ]);
    for (at, value) in [(3, "30m_0.5W"), (4, "0R"), (5, "10K_0603")] {
        a["systemInterface"]["components"][at]["value"] = json!(value);
    }
    let found = system(&[place("a")], &[], &[("a", a)]).net("a", "5V_IN", &[]);
    let on: Vec<&str> = found.segments[0]
        .series
        .iter()
        .map(|s| s.reference.as_str())
        .collect();
    assert_eq!(on, ["F1", "FB1", "R1", "R2"]);
}

#[test]
fn the_copper_decides_the_net_and_the_schematic_is_shown() {
    let mut a = board(&[("J1", &[("1", "/A")]), ("U1", &[("1", "/B")])]);
    a["systemInterface"]["components"][0]["pins"][0]["pcbNets"] = json!(["/B"]);
    let s = system(&[place("a")], &[], &[("a", a)]);
    let found = s.net("a", "/B", &[]);
    assert_eq!(
        found.segments[0].pins[0].schematic_net.as_deref(),
        Some("/A")
    );
    assert_eq!(found.segments[0].parts.len(), 1);
}

/// `top` mates board `t` to a package whose port is `i`'s J1; inside, `i` is mated to `h`.
fn nested() -> System {
    let inner = system(
        &[place("i"), place("h")],
        &[mate("m1", ["i", "J2"], ["h", "J1"], &json!({"1": "1"}))],
        &[
            (
                "i",
                board(&[("J1", &[("1", "/IN")]), ("J2", &[("1", "/IN")])]),
            ),
            (
                "h",
                board(&[("J1", &[("1", "/SECRET")]), ("U1", &[("1", "/SECRET")])]),
            ),
        ],
    );
    let mut top = system(
        &[place("t"), package("p", "sys_in")],
        &[mate("m1", ["t", "J1"], ["p", "PORT"], &json!({"1": "1"}))],
        &[("t", board(&[("J1", &[("1", "/OUT")])]))],
    );
    inner.nest("sys_in", "PORT", ["i", "J1"], &mut top);
    top
}

#[test]
fn a_trace_goes_on_inside_a_package() {
    let top = nested();
    let found = top.net("t", "/OUT", &[]);
    assert_eq!(ats(&found), ["t", "p/i", "p/h"]);
    assert_eq!(found.names, ["OUT", "IN", "SECRET"]);
    let within = &found.segments[2].within[0];
    assert_eq!((within.name.as_str(), within.revision), ("P", Some(1)));
    // m1 inside the package is not m1 of the system.
    let paths: Vec<_> = found.segments[1..]
        .iter()
        .map(|s| {
            s.from
                .as_ref()
                .unwrap()
                .connection
                .as_ref()
                .unwrap()
                .path
                .as_str()
        })
        .collect();
    assert_eq!(paths, ["", "p"]);
    // From inside, and from the package's port, it is the same net.
    assert_eq!(ats(&top.net("p/h", "/SECRET", &[])), ["p/h", "p/i", "t"]);
    let port = Start {
        at: "p".into(),
        conn: Some("PORT".into()),
        pin: Some("1".into()),
        ..Start::default()
    };
    assert_eq!(ats(&top.from(&port, &[]).unwrap()), ["p/i", "t", "p/h"]);
    assert_eq!(
        top.find("secret"),
        [("SECRET".to_owned(), vec!["P".to_owned(), "H".to_owned()], 3)]
    );
}

#[test]
fn a_board_the_reader_may_not_see_stays_closed_at_any_depth() {
    for (hide, stop) in [("restricted", "restricted"), ("absent", "restricted")] {
        let mut top = nested();
        if hide == "absent" {
            top.sources.boards.remove("h@c1");
        } else {
            let closed = json!({ "status": "restricted" });
            top.sources
                .boards
                .insert("h@c1".into(), serde_json::from_value(closed).unwrap());
        }
        let found = top.net("t", "/OUT", &[]);
        assert_eq!(ats(&found), ["t", "p/i"]);
        assert_eq!(
            stops(&found.segments[1]),
            [("J2 1".to_owned(), stop, Some("H J1"))]
        );
        assert!(!json!(found).to_string().contains("SECRET"));
        assert!(top.find("secret").is_empty());
        let inside = Start {
            at: "p/h".into(),
            net: Some("/SECRET".into()),
            ..Start::default()
        };
        assert!(top.from(&inside, &[]).is_none());
    }
    let mut top = nested();
    top.packages.clear();
    let found = top.net("t", "/OUT", &[]);
    assert_eq!(
        stops(&found.segments[0]),
        [("J1 1".to_owned(), "restricted", Some("P PORT"))]
    );
}

#[test]
fn an_exported_pin_says_it_goes_on_in_the_parent() {
    let mut s = ring();
    let mut document = json!(s.document);
    document["exports"] =
        json!([{ "id": "x1", "name": "OUT", "end": { "occ": "a", "conn": "J3" } }]);
    s.document = serde_json::from_value(document).unwrap();
    let found = s.net("a", "/TX", &[]);
    assert_eq!(
        stops(&found.segments[0])[1],
        ("J3 1".to_owned(), "exported", Some("OUT"))
    );
}

#[test]
fn a_board_still_being_prepared_leaves_the_trace_pending() {
    let mut top = nested();
    let pending = json!({ "status": "pending" });
    top.sources
        .boards
        .insert("h@c1".into(), serde_json::from_value(pending).unwrap());
    let found = top.net("t", "/OUT", &[]);
    // Its revision froze its connectors, so the trace still reaches it, without its chips.
    assert_eq!((found.status, ats(&found).len()), ("pending", 3));
    assert!(found.segments[2].parts.is_empty());
}

#[test]
fn a_part_with_many_pins_on_the_net_is_listed_once() {
    let chip: &[(&str, &str)] = &[("10", "GND"), ("2", "GND"), ("3", "/TX")];
    let boards = [("a", board(&[("J1", &[("1", "GND")]), ("U1", chip)]))];
    let found = system(&[place("a")], &[], &boards).net("a", "GND", &[]);
    let [part] = &found.segments[0].parts[..] else {
        panic!("one part");
    };
    let on: Vec<_> = part.pins.iter().map(|p| p.number.as_str()).collect();
    assert_eq!((part.reference.as_str(), on), ("U1", vec!["2", "10"]));
}

#[test]
fn a_sheets_name_is_matched_only_in_a_path() {
    let boards = [("a", board(&[("J1", &[("1", "/IO GND/VBUS")])]))];
    let s = system(&[place("a")], &[], &boards);
    assert!(s.find("GND").is_empty());
    assert_eq!(s.find("gnd/vbus").len(), 1);
}
