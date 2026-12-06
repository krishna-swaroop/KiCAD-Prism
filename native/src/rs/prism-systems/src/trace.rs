//! Tracing one pin through a system: every connector pin on its system net, and the hops
//! that reach each one from the start, nearest first (a board's net, a package's inner net,
//! a mate's pin row, a harness wire).

use crate::derive::{derive, nets::net_nodes, node, pin_key};
use crate::document::{Document, Kind};
use crate::out::{HarnessOut, View};
use crate::sources::{self, Interfaces, Sources};
use crate::text::connected;
use serde::Serialize;
use std::collections::{BTreeMap, HashMap, HashSet, VecDeque};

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
/// `harness/wire` and the harness name and wire designator as label.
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
}

/// Every connector pin joined to one pin, and the hops that reach them.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Trace {
    pub net: Option<TraceNet>,
    pub members: Vec<Member>,
    pub hops: Vec<Hop>,
}

/// Every connector pin joined to `pin` (`occ/conn/number`) through local nets, mates and
/// harness wires, or None when the system has no such pin.
pub fn trace(document: &Document, sources: &Sources, pin: &str) -> Option<Trace> {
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
    let pins = Pins::new(document, &interfaces, &nodes);
    let hops = Graph::new(&pins, &view).walk(&pin_key(occ_id, conn_name, number));
    let net = net.map(|n| TraceNet {
        id: n.id.clone(),
        name: n.name.clone(),
        label: n.label.clone(),
    });
    let members = pins.list.iter().map(|p| p.member.clone()).collect();
    Some(Trace { net, members, hops })
}

struct PinAt {
    key: String,
    member: Member,
    package: bool,
    path: Vec<String>,
}

/// The traced net's connector pins, in interface order, and the local groups they share.
struct Pins {
    list: Vec<PinAt>,
    index: HashMap<String, usize>,
    /// `occ#net` to the pins on it.
    local: HashMap<String, Vec<usize>>,
}

impl Pins {
    fn new(document: &Document, interfaces: &Interfaces, nodes: &HashSet<String>) -> Self {
        let mut pins = Self {
            list: Vec::new(),
            index: HashMap::new(),
            local: HashMap::new(),
        };
        for (oid, interface) in interfaces {
            let occ = document.occurrence(oid);
            let name = occ.map_or(oid.as_str(), |o| o.name.as_str());
            let package = occ.is_some_and(|o| o.kind == Kind::Package);
            for c in &interface.connectors {
                for p in c.pins.iter() {
                    let at = node(oid, &c.name, p);
                    if !nodes.contains(&at) {
                        continue;
                    }
                    let i = pins.list.len();
                    if connected(p.net.as_deref()) {
                        pins.local.entry(at).or_default().push(i);
                    }
                    let key = pin_key(oid, &c.name, &p.number);
                    pins.index.insert(key.clone(), i);
                    pins.list.push(PinAt {
                        key,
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
        pins
    }
}

/// The pins' links: mate rows and harness wires, both ways; a splice or backshell is a
/// vertex of its own that is never a hop.
struct Graph<'p> {
    pins: &'p Pins,
    links: HashMap<String, Vec<(String, Via)>>,
}

impl<'p> Graph<'p> {
    fn new(pins: &'p Pins, view: &View) -> Self {
        let mut graph = Self {
            pins,
            links: HashMap::new(),
        };
        for c in &view.connections {
            for row in &c.pins {
                let a = pin_key(&c.a.occ, &c.a.conn, &row.a.number);
                let b = pin_key(&c.b.occ, &c.b.conn, &row.b.number);
                graph.link(a, b, || Via {
                    kind: "mate",
                    id: Some(c.id.clone()),
                    label: None,
                });
            }
        }
        for h in &view.harnesses {
            graph.wires(h);
        }
        for list in graph.links.values_mut() {
            list.sort_by(|x, y| x.0.cmp(&y.0));
        }
        graph
    }

    fn wires(&mut self, h: &HarnessOut) {
        for w in &h.wires {
            let (Some(a), Some(b)) = (vertex(h, &w.a), vertex(h, &w.b)) else {
                continue;
            };
            let designator = h.designators.get(&w.id).unwrap_or(&w.id);
            self.link(a, b, || Via {
                kind: "wire",
                id: Some(format!("{}/{}", h.id, w.id)),
                label: Some(format!("{} {designator}", h.name)),
            });
        }
    }

    fn link(&mut self, a: String, b: String, via: impl Fn() -> Via) {
        let touches = |k: &str| self.pins.index.contains_key(k) || k.starts_with('~');
        if !touches(&a) || !touches(&b) {
            return;
        }
        self.links
            .entry(a.clone())
            .or_default()
            .push((b.clone(), via()));
        self.links.entry(b).or_default().push((a, via()));
    }

    /// Breadth first from `start`: each pin once, nearest first.
    fn walk(&self, start: &str) -> Vec<Hop> {
        let mut hops: Vec<Hop> = Vec::new();
        let mut seen: HashSet<String> = HashSet::new();
        // A queued vertex, the hop it came from, and how.
        let mut queue: VecDeque<(String, Option<usize>, Via)> = VecDeque::new();
        queue.push_back((start.to_owned(), None, via("start", None)));
        while let Some((key, from, how)) = queue.pop_front() {
            if !seen.insert(key.clone()) {
                continue;
            }
            let Some(&i) = self.pins.index.get(&key) else {
                // A splice: pass through to its other wires, keeping the hop it came from.
                for (next, v) in self.links.get(&key).into_iter().flatten() {
                    queue.push_back((next.clone(), from, v.clone()));
                }
                continue;
            };
            let at = &self.pins.list[i];
            let me = hops.len();
            hops.push(Hop {
                pin: at.member.clone(),
                via: how,
                from,
                path: at.path.clone(),
            });
            let local = node_of(at);
            let kind = if at.package { "package" } else { "net" };
            for &j in local
                .and_then(|n| self.pins.local.get(&n))
                .into_iter()
                .flatten()
            {
                let label = at.member.net.clone();
                queue.push_back((self.pins.list[j].key.clone(), Some(me), via(kind, label)));
            }
            for (next, v) in self.links.get(&key).into_iter().flatten() {
                queue.push_back((next.clone(), Some(me), v.clone()));
            }
        }
        hops
    }
}

fn via(kind: &'static str, label: Option<String>) -> Via {
    Via {
        kind,
        id: None,
        label,
    }
}

fn node_of(at: &PinAt) -> Option<String> {
    let net = at.member.net.as_deref().filter(|n| connected(Some(n)))?;
    Some(format!("{}#{net}", at.member.occ))
}

/// A wire end's vertex: its pin, or the splice or backshell it lands on; none when open,
/// unbound or missing its pin.
fn vertex(h: &HarnessOut, end: &crate::out::WireEndOut) -> Option<String> {
    use crate::harness::Termination;
    match end.termination {
        Some(Termination::Open) => None,
        Some(Termination::Backshell) => Some(format!("~{}/{}:backshell", h.id, end.end)),
        None if h
            .nodes
            .iter()
            .any(|n| n.id == end.end && n.kind == "splice") =>
        {
            Some(format!("~{}/{}", h.id, end.end))
        }
        None => Some(pin_key(&end.occ, &end.conn, &end.pin.as_ref()?.number)),
    }
}
