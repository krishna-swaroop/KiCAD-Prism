//! Tracing one pin through a system: every connector pin on its system net, and the hops
//! that reach each one from the start, nearest first (a board's net, a package's inner net,
//! a mate's pin row, a harness wire).

mod graph;
mod inner;

pub use inner::FrozenView;

use crate::derive::{derive, nets::net_nodes, node, pin_key};
use crate::document::{Document, Kind};
use crate::out::View;
use crate::sources::{self, Interfaces, Sources};
use graph::{Graph, PinAt};
use inner::{release_key, wire_vertex};
use serde::Serialize;
use std::collections::{BTreeMap, HashSet};

/// How deep a trace goes into nested packages.
const MAX_DEPTH: usize = 8;

/// The system net a traced pin belongs to.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct TraceNet {
    pub id: String,
    pub name: Option<String>,
    pub label: String,
}

/// One connector pin joined to the traced pin.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Member {
    pub occ: String,
    pub occurrence: String,
    pub conn: String,
    pub number: String,
    pub name: Option<String>,
    #[serde(rename = "type")]
    pub kind: Option<String>,
    pub net: Option<String>,
}

/// How a hop was reached: `start`; `net` (a board's or device's net), `package` (a
/// package's inner net) with the net as label; `mate` with the connection id; `wire` with
/// `harness/wire` and the harness name and wire designator as label; `port` (into a
/// package, from its port to the inner pin it exports) with the port's name as label.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Via {
    pub kind: &'static str,
    pub id: Option<String>,
    pub label: Option<String>,
}

/// A pin in reach order: the hop before it (`from`, an index into `hops`) and how.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Hop {
    #[serde(flatten)]
    pub pin: Member,
    pub via: Via,
    pub from: Option<usize>,
    /// For a package's port: the inner occurrences it comes from, outermost first.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub path: Vec<String>,
    /// Inside packages: the package occurrences' names, outermost first; empty on the
    /// system's own pins.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub within: Vec<String>,
}

/// Every connector pin joined to one pin, and the hops that reach them.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Trace {
    pub net: Option<TraceNet>,
    pub members: Vec<Member>,
    pub hops: Vec<Hop>,
}

/// Every connector pin joined to `pin` (`occ/conn/number`) through local nets, mates and
/// harness wires, or None when the system has no such pin. Packages are not entered.
pub fn trace(document: &Document, sources: &Sources, pin: &str) -> Option<Trace> {
    trace_within(document, sources, pin, &BTreeMap::new())
}

/// [`trace`], going on inside each package it reaches through `frozen`, the frozen views
/// of the releases packages pin (`systemId@release`, at any depth).
pub fn trace_within(
    document: &Document,
    sources: &Sources,
    pin: &str,
    frozen: &BTreeMap<String, FrozenView>,
) -> Option<Trace> {
    let (occ_id, rest) = pin.split_once('/').unwrap_or((pin, ""));
    let (conn_name, number) = rest.rsplit_once('/').unwrap_or(("", rest));
    let interfaces = sources::interfaces(document, sources);
    let start = interfaces.get(occ_id)?.connector(conn_name)?.pin(number)?;
    if occ_id.is_empty() || conn_name.is_empty() {
        return None;
    }
    let view = derive(document, &interfaces, &sources.catalog, &BTreeMap::new());
    let start_node = node(occ_id, conn_name, start);
    let net = view
        .nets
        .iter()
        .find(|n| net_nodes(n).contains(&start_node));
    let nodes: HashSet<String> = net.map_or_else(
        || HashSet::from([start_node.clone()]),
        |n| net_nodes(n).into_iter().collect(),
    );
    let graph = live_graph(document, &interfaces, &view);
    let start_key = pin_key(occ_id, conn_name, number);
    let mut hops = graph.walk(&start_key, via("start", None), None, 0);
    let releases = |occ: &str| {
        let o = document
            .occurrence(occ)
            .filter(|o| o.kind == Kind::Package)?;
        release_key(&o.source)
    };
    let mut entered = HashSet::new();
    enter(&mut hops, 0, &releases, frozen, &mut entered, 0);
    let members = graph
        .pins
        .iter()
        .filter(|p| {
            nodes.contains(&format!(
                "{}#{}",
                p.member.occ,
                p.member.net.as_deref().unwrap_or("")
            )) || nodes.contains(&p.key)
        })
        .map(|p| p.member.clone())
        .collect();
    let net = net.map(|n| TraceNet {
        id: n.id.clone(),
        name: n.name.clone(),
        label: n.label.clone(),
    });
    Some(Trace { net, members, hops })
}

/// Go on inside every package that `hops[first..]` reach at a port: from the inner pin the
/// port exports, once per package and inner pin, and on into the packages found there.
fn enter(
    hops: &mut Vec<Hop>,
    first: usize,
    releases: &dyn Fn(&str) -> Option<String>,
    frozen: &BTreeMap<String, FrozenView>,
    entered: &mut HashSet<String>,
    depth: usize,
) {
    if depth >= MAX_DEPTH {
        return;
    }
    let end = hops.len();
    for i in first..end {
        let Some(key) = releases(&hops[i].pin.occ) else {
            continue;
        };
        let Some(view) = frozen.get(&key) else {
            continue;
        };
        let hop = &hops[i];
        let Some(inner) = view.port_pin(&hop.pin.conn, &hop.pin.number) else {
            continue;
        };
        let mut within = hop.within.clone();
        within.push(hop.pin.occurrence.clone());
        let scope = format!("{}>{}", within.join(">"), inner);
        if !entered.insert(scope) {
            continue;
        }
        let how = via("port", Some(hop.pin.conn.clone()));
        let base = hops.len();
        let mut found = view.graph().walk(&inner, how, Some(i), base);
        for h in &mut found {
            h.within.clone_from(&within);
            let scope = format!(
                "{}>{}",
                within.join(">"),
                pin_key(&h.pin.occ, &h.pin.conn, &h.pin.number)
            );
            entered.insert(scope);
        }
        hops.extend(found);
        let inside = |occ: &str| view.package_release(occ);
        enter(hops, base, &inside, frozen, entered, depth + 1);
    }
}

fn via(kind: &'static str, label: Option<String>) -> Via {
    Via {
        kind,
        id: None,
        label,
    }
}

/// The live system's pin graph: every occurrence's connector pins, mate rows and wires.
fn live_graph(document: &Document, interfaces: &Interfaces, view: &View) -> Graph {
    let mut graph = Graph::default();
    for (oid, interface) in interfaces {
        let occ = document.occurrence(oid);
        let name = occ.map_or(oid.as_str(), |o| o.name.as_str());
        let package = occ.is_some_and(|o| o.kind == Kind::Package);
        for c in &interface.connectors {
            for p in &c.pins {
                graph.pin(PinAt {
                    key: pin_key(oid, &c.name, &p.number),
                    member: Member {
                        occ: oid.clone(),
                        occurrence: name.to_owned(),
                        conn: c.name.clone(),
                        number: p.number.clone(),
                        name: p.name.clone(),
                        kind: p.kind.clone(),
                        net: p.net.clone(),
                    },
                    package,
                    path: if package { c.path.clone() } else { Vec::new() },
                });
            }
        }
    }
    for c in &view.connections {
        let how = Via {
            kind: "mate",
            id: Some(c.id.clone()),
            label: None,
        };
        for row in &c.pins {
            let a = pin_key(&c.a.occ, &c.a.conn, &row.a.number);
            let b = pin_key(&c.b.occ, &c.b.conn, &row.b.number);
            graph.link(a, b, &how);
        }
    }
    for h in &view.harnesses {
        let vertex = |e: &crate::out::WireEndOut| {
            let splice = h.nodes.iter().any(|n| n.id == e.end && n.kind == "splice");
            let pin = e.pin.as_ref().map(|p| p.number.as_str());
            wire_vertex(&h.id, &e.end, &e.occ, &e.conn, e.termination, splice, pin)
        };
        for w in &h.wires {
            let designator = h.designators.get(&w.id).unwrap_or(&w.id);
            let how = Via {
                kind: "wire",
                id: Some(format!("{}/{}", h.id, w.id)),
                label: Some(format!("{} {designator}", h.name)),
            };
            graph.wire(vertex(&w.a), vertex(&w.b), &how);
        }
    }
    graph.sort();
    graph
}
