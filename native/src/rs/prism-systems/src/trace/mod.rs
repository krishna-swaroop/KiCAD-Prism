//! Tracing one pin or system net through a system: connector pins, and (at silicon depth)
//! active IC pins, PCB test points, and series passive bridges on its system net, nearest first.

mod graph;
mod inner;

pub use inner::FrozenView;

use crate::board::BoardPart;
use crate::derive::{derive, nets::net_nodes, node, pin_key};
use crate::document::{Document, Kind};
use crate::out::{HarnessOut, View, WireOut};
use crate::sources::{self, Interfaces, Sources};
use crate::text::connected;
use graph::{Graph, PinAt};
use inner::{release_key, wire_vertex};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashSet};

/// How deep a trace goes into nested packages.
const MAX_DEPTH: usize = 8;

/// How far a trace expands inside each board.
#[derive(Clone, Copy, Debug, Default, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum TraceDepth {
    #[default]
    Connector,
    Silicon,
}

/// Trace traversal options.
#[derive(Clone, Copy, Debug, Default)]
pub struct TraceOptions {
    pub depth: TraceDepth,
    pub bridge_passives: bool,
}

/// The system net a traced pin belongs to.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct TraceNet {
    pub id: String,
    pub name: Option<String>,
    pub label: String,
}

/// One connector or board-component pin joined to the traced pin.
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
    /// Component role (`connector`, `ic`, `test_point`, `passive`); present in silicon depth.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub role: Option<&'static str>,
    /// Component MPN when available (silicon depth).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub mpn: Option<String>,
    /// True when the component is marked DNP (silicon depth).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dnp: Option<bool>,
}

/// How a hop was reached: `start`; `net`, `package`, `mate`, `wire`, `port`, or `passive_bridge`.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Via {
    pub kind: &'static str,
    pub id: Option<String>,
    pub label: Option<String>,
    /// Extra physical/cable/passive context (e.g. AWG/colour/length/patch vias on a wire).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub detail: Option<String>,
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

/// Every connector (or silicon) pin joined to one pin, and the hops that reach them.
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
    trace_with_options(document, sources, pin, frozen, TraceOptions::default())
}

/// Trace from `pin` (`occ/ref/pin` or `net:<system_net_id>`) with configurable depth & passive bridging.
pub fn trace_with_options(
    document: &Document,
    sources: &Sources,
    pin: &str,
    frozen: &BTreeMap<String, FrozenView>,
    options: TraceOptions,
) -> Option<Trace> {
    let interfaces = sources::interfaces(document, sources);
    let view = derive(document, &interfaces, &sources.catalog, &BTreeMap::new());
    let (start_key, start_node) = resolve_start(pin, &interfaces, &view, options.depth)?;
    let net = view
        .nets
        .iter()
        .find(|n| net_nodes(n).contains(&start_node));
    let graph = live_graph(document, &interfaces, &view, options);
    let mut hops = graph.walk(&start_key, via("start", None), None, 0);
    let releases = |occ: &str| {
        let o = document
            .occurrence(occ)
            .filter(|o| o.kind == Kind::Package)?;
        release_key(&o.source)
    };
    let mut entered = HashSet::new();
    enter(&mut hops, 0, &releases, frozen, &mut entered, 0);
    let reached: HashSet<String> = hops
        .iter()
        .filter(|h| h.within.is_empty())
        .map(|h| pin_key(&h.pin.occ, &h.pin.conn, &h.pin.number))
        .collect();
    let members = collect_members(&graph, net, &start_node, &reached, options);
    let net = net.map(|n| TraceNet {
        id: n.id.clone(),
        name: n.name.clone(),
        label: n.label.clone(),
    });
    Some(Trace { net, members, hops })
}

fn resolve_start(
    target: &str,
    interfaces: &Interfaces,
    view: &View,
    depth: TraceDepth,
) -> Option<(String, String)> {
    if let Some(net_id) = target.strip_prefix("net:") {
        let net = view
            .nets
            .iter()
            .find(|n| n.id == target || n.id == net_id || n.label.eq_ignore_ascii_case(net_id))?;
        return first_pin_on_net(net, interfaces);
    }
    let (occ_id, rest) = target.split_once('/')?;
    let (ref_name, number) = rest.rsplit_once('/')?;
    if occ_id.is_empty() || ref_name.is_empty() {
        return None;
    }
    let iface = interfaces.get(occ_id)?;
    if let Some(pin) = iface.connector(ref_name).and_then(|c| c.pin(number)) {
        return Some((
            pin_key(occ_id, ref_name, number),
            node(occ_id, ref_name, pin),
        ));
    }
    if depth == TraceDepth::Silicon {
        let part = iface.parts.iter().find(|p| p.reference == ref_name)?;
        let pin = part.pins.iter().find(|p| p.number == number)?;
        return Some((
            pin_key(occ_id, ref_name, number),
            node(occ_id, ref_name, pin),
        ));
    }
    None
}

fn first_pin_on_net(net: &crate::out::Net, interfaces: &Interfaces) -> Option<(String, String)> {
    for local in &net.nets {
        let Some(iface) = interfaces.get(&local.occ) else {
            continue;
        };
        for c in &iface.connectors {
            if let Some(p) = c.pins.iter().find(|p| p.net.as_deref() == Some(&local.net)) {
                return Some((
                    pin_key(&local.occ, &c.name, &p.number),
                    node(&local.occ, &c.name, p),
                ));
            }
        }
    }
    for key in &net.pins {
        let Some((occ, rest)) = key.split_once('/') else {
            continue;
        };
        let Some((conn, num)) = rest.rsplit_once('/') else {
            continue;
        };
        let Some(p) = interfaces
            .get(occ)
            .and_then(|iface| iface.connector(conn))
            .and_then(|c| c.pin(num))
        else {
            continue;
        };
        return Some((pin_key(occ, conn, num), node(occ, conn, p)));
    }
    None
}

fn collect_members(
    graph: &Graph,
    net: Option<&crate::out::Net>,
    start_node: &str,
    reached: &HashSet<String>,
    options: TraceOptions,
) -> Vec<Member> {
    if options.depth == TraceDepth::Silicon {
        return graph
            .pins
            .iter()
            .filter(|p| reached.contains(&p.key))
            .map(|p| p.member.clone())
            .collect();
    }
    let nodes: HashSet<String> = net.map_or_else(
        || HashSet::from([start_node.to_owned()]),
        |n| net_nodes(n).into_iter().collect(),
    );
    graph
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
        .collect()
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
        detail: None,
    }
}

fn wire_detail(h: &HarnessOut, w: &WireOut) -> Option<String> {
    let mut bits = Vec::new();
    if let Some(c) = &w.cable {
        bits.push(format!("{}/{}", c.id, c.core));
    }
    if let Some(awg) = w.awg {
        bits.push(format!("{awg} AWG"));
    }
    if let Some(col) = &w.colour {
        match &col.stripe {
            Some(s) => bits.push(format!("{}/{s}", col.base)),
            None => bits.push(col.base.clone()),
        }
    }
    if let Some(len) = w.length_mm {
        bits.push(format!("{} mm", len.round() as i64));
    }
    if w.segments.len() > 1 {
        let vias: Vec<String> = w.segments[..w.segments.len() - 1]
            .iter()
            .map(|seg| {
                let name = h
                    .nodes
                    .iter()
                    .find(|n| n.id == seg.to.point)
                    .map_or(seg.to.point.as_str(), |n| n.name.as_str());
                format!("{name}:{}", seg.to.cavity)
            })
            .collect();
        bits.push(format!("via {}", vias.join(", ")));
    }
    (!bits.is_empty()).then(|| bits.join(" · "))
}

fn is_power_or_ground(pin: &crate::connector::Pin) -> bool {
    pin.power_net
        || pin
            .net
            .as_deref()
            .is_some_and(|n| crate::derive::erc::parse_voltage_v(n).is_some())
}

fn add_board_parts(
    oid: &str,
    name: &str,
    parts: &[BoardPart],
    bridge_passives: bool,
    graph: &mut Graph,
) {
    for part in parts {
        for p in &part.pins {
            graph.pin(PinAt {
                key: pin_key(oid, &part.reference, &p.number),
                member: Member {
                    occ: oid.to_owned(),
                    occurrence: name.to_owned(),
                    conn: part.reference.clone(),
                    number: p.number.clone(),
                    name: p.name.clone(),
                    kind: p.kind.clone(),
                    net: p.net.clone(),
                    role: Some(part.role.as_str()),
                    mpn: part.mpn.clone(),
                    dnp: part.dnp.then_some(true),
                },
                package: false,
                path: Vec::new(),
            });
        }
        if bridge_passives && part.is_series_bridgeable() {
            add_passive_bridge(oid, part, graph);
        }
    }
}

fn add_passive_bridge(oid: &str, part: &BoardPart, graph: &mut Graph) {
    let (p0, p1) = (&part.pins[0], &part.pins[1]);
    let (Some(n0), Some(n1)) = (p0.net.as_deref(), p1.net.as_deref()) else {
        return;
    };
    if !connected(Some(n0)) || !connected(Some(n1)) || n0 == n1 {
        return;
    }
    if is_power_or_ground(p0) || is_power_or_ground(p1) {
        return;
    }
    let val = part
        .value
        .as_deref()
        .filter(|v| !v.trim().is_empty())
        .map(|v| format!("{} ({v})", part.reference))
        .unwrap_or_else(|| part.reference.clone());
    let how = Via {
        kind: "passive_bridge",
        id: Some(format!("{oid}/{}", part.reference)),
        label: Some(val),
        detail: part.mpn.clone(),
    };
    graph.link(
        pin_key(oid, &part.reference, &p0.number),
        pin_key(oid, &part.reference, &p1.number),
        &how,
    );
}

/// The live system's pin graph: every occurrence's connector pins, mate rows, wires, and
/// (in silicon depth) board ICs, test points, and series passive bridges.
fn live_graph(
    document: &Document,
    interfaces: &Interfaces,
    view: &View,
    options: TraceOptions,
) -> Graph {
    let mut graph = Graph::default();
    let silicon = options.depth == TraceDepth::Silicon;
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
                        role: silicon.then_some("connector"),
                        mpn: silicon.then(|| c.mpn.clone()).flatten(),
                        dnp: (silicon && c.dnp).then_some(true),
                    },
                    package,
                    path: if package { c.path.clone() } else { Vec::new() },
                });
            }
        }
        if silicon {
            add_board_parts(
                oid,
                name,
                &interface.parts,
                options.bridge_passives,
                &mut graph,
            );
        }
    }
    add_mates_and_wires(view, silicon, &mut graph);
    graph.sort();
    graph
}

fn add_mates_and_wires(view: &View, include_detail: bool, graph: &mut Graph) {
    for c in &view.connections {
        let how = Via {
            kind: "mate",
            id: Some(c.id.clone()),
            label: None,
            detail: None,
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
                detail: include_detail.then(|| wire_detail(h, w)).flatten(),
            };
            graph.wire(vertex(&w.a), vertex(&w.b), &how);
        }
    }
}
