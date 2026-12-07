//! A release's frozen view, read for tracing inside a package: just the pins, mates,
//! harness wires and exports it stores.

use super::graph::{Graph, PinAt};
use super::{Member, Via};
use crate::derive::pin_key;
use crate::document::Source;
use crate::harness::Termination;
use serde::Deserialize;
use std::collections::BTreeMap;

#[derive(Debug, Default, Deserialize)]
pub struct FrozenView {
    #[serde(default)]
    occurrences: Vec<FrozenOccurrence>,
    #[serde(default)]
    connections: Vec<FrozenConnection>,
    #[serde(default)]
    harnesses: Vec<FrozenHarness>,
    #[serde(default)]
    exports: Vec<FrozenExport>,
}

#[derive(Debug, Deserialize)]
struct FrozenOccurrence {
    id: String,
    name: String,
    kind: String,
    #[serde(default)]
    source: Source,
    #[serde(default)]
    connectors: Vec<FrozenConnector>,
}

#[derive(Debug, Deserialize)]
struct FrozenConnector {
    name: String,
    #[serde(default)]
    pins: Vec<FrozenPin>,
}

#[derive(Debug, Deserialize)]
struct FrozenPin {
    number: String,
    #[serde(default)]
    name: Option<String>,
    #[serde(default, rename = "type")]
    kind: Option<String>,
    #[serde(default)]
    net: Option<String>,
}

#[derive(Debug, Deserialize)]
struct FrozenEnd {
    occ: String,
    conn: String,
}

#[derive(Debug, Deserialize)]
struct FrozenRow {
    a: FrozenPin,
    b: FrozenPin,
}

#[derive(Debug, Deserialize)]
struct FrozenConnection {
    id: String,
    a: FrozenEnd,
    b: FrozenEnd,
    #[serde(default)]
    pins: Vec<FrozenRow>,
}

#[derive(Debug, Deserialize)]
struct FrozenHarness {
    id: String,
    name: String,
    #[serde(default)]
    designators: BTreeMap<String, String>,
    #[serde(default)]
    nodes: Vec<FrozenNode>,
    #[serde(default)]
    wires: Vec<FrozenWire>,
}

#[derive(Debug, Deserialize)]
struct FrozenNode {
    id: String,
    kind: String,
}

#[derive(Debug, Deserialize)]
struct FrozenWire {
    id: String,
    a: FrozenWireEnd,
    b: FrozenWireEnd,
}

#[derive(Debug, Deserialize)]
struct FrozenWireEnd {
    end: String,
    #[serde(default)]
    occ: String,
    #[serde(default)]
    conn: String,
    #[serde(default)]
    termination: Option<Termination>,
    #[serde(default)]
    pin: Option<FrozenPin>,
}

#[derive(Debug, Deserialize)]
struct FrozenExport {
    name: String,
    end: FrozenEnd,
}

/// A wire end's vertex: its pin, or the splice or backshell it lands on; none when open,
/// unbound or missing its pin. Shared by the live and the frozen view.
pub(super) fn wire_vertex(
    harness: &str,
    end: &str,
    occ: &str,
    conn: &str,
    termination: Option<Termination>,
    splice: bool,
    pin: Option<&str>,
) -> Option<String> {
    match termination {
        Some(Termination::Open) => None,
        Some(Termination::Backshell) => Some(format!("~{harness}/{end}:backshell")),
        None if splice => Some(format!("~{harness}/{end}")),
        None if occ.is_empty() => None,
        None => Some(pin_key(occ, conn, pin?)),
    }
}

impl FrozenView {
    /// The view's pin graph.
    pub(super) fn graph(&self) -> Graph {
        let mut graph = Graph::default();
        for o in &self.occurrences {
            for c in &o.connectors {
                for p in &c.pins {
                    graph.pin(PinAt {
                        key: pin_key(&o.id, &c.name, &p.number),
                        member: Member {
                            occ: o.id.clone(),
                            occurrence: o.name.clone(),
                            conn: c.name.clone(),
                            number: p.number.clone(),
                            name: p.name.clone(),
                            kind: p.kind.clone(),
                            net: p.net.clone(),
                            role: None,
                            mpn: None,
                            dnp: None,
                        },
                        package: o.kind == "package",
                        path: Vec::new(),
                    });
                }
            }
        }
        for c in &self.connections {
            let via = Via {
                kind: "mate",
                id: Some(c.id.clone()),
                label: None,
                detail: None,
            };
            for row in &c.pins {
                let a = pin_key(&c.a.occ, &c.a.conn, &row.a.number);
                let b = pin_key(&c.b.occ, &c.b.conn, &row.b.number);
                graph.link(a, b, &via);
            }
        }
        for h in &self.harnesses {
            let vertex = |e: &FrozenWireEnd| {
                let splice = h.nodes.iter().any(|n| n.id == e.end && n.kind == "splice");
                let pin = e.pin.as_ref().map(|p| p.number.as_str());
                wire_vertex(&h.id, &e.end, &e.occ, &e.conn, e.termination, splice, pin)
            };
            for w in &h.wires {
                let designator = h.designators.get(&w.id).unwrap_or(&w.id);
                let via = Via {
                    kind: "wire",
                    id: Some(format!("{}/{}", h.id, w.id)),
                    label: Some(format!("{} {designator}", h.name)),
                    detail: None,
                };
                graph.wire(vertex(&w.a), vertex(&w.b), &via);
            }
        }
        graph.sort();
        graph
    }

    /// The inner pin a port's pin comes from: its export's end with the same pin number.
    pub(super) fn port_pin(&self, port: &str, number: &str) -> Option<String> {
        let x = self.exports.iter().find(|x| x.name == port)?;
        Some(pin_key(&x.end.occ, &x.end.conn, number))
    }

    /// A package occurrence's pinned release, `systemId@release`.
    pub(super) fn package_release(&self, occ: &str) -> Option<String> {
        let o = self
            .occurrences
            .iter()
            .find(|o| o.id == occ && o.kind == "package")?;
        release_key(&o.source)
    }
}

pub(super) fn release_key(source: &Source) -> Option<String> {
    Some(format!(
        "{}@{}",
        source.system_id.as_deref()?,
        source.release?
    ))
}
