//! System nets: each occurrence's local nets joined through mapped mate pins.

use super::{Context, node};
use crate::out::{ConnectionOut, LocalNet, Net};
use crate::text::{casefold, short, spelt};
use std::collections::{BTreeMap, HashMap};

/// Union-find over nodes (`occ#net` or `occ/conn/pin`); a set's root is its smallest node.
#[derive(Clone, Default)]
pub(crate) struct Union {
    index: HashMap<String, usize>,
    nodes: Vec<String>,
    parent: Vec<usize>,
}

impl Union {
    fn intern(&mut self, item: &str) -> usize {
        if let Some(&id) = self.index.get(item) {
            return id;
        }
        let id = self.nodes.len();
        self.nodes.push(item.to_owned());
        self.parent.push(id);
        self.index.insert(item.to_owned(), id);
        id
    }

    pub(crate) fn find_root_id(&mut self, mut id: usize) -> usize {
        let mut root = id;
        while self.parent[root] != root {
            root = self.parent[root];
        }
        while self.parent[id] != root {
            let next = self.parent[id];
            self.parent[id] = root;
            id = next;
        }
        root
    }

    pub(crate) fn find_id(&mut self, item: &str) -> usize {
        let id = self.intern(item);
        self.find_root_id(id)
    }

    pub(crate) fn same(&mut self, a: &str, b: &str) -> bool {
        let (ra, rb) = (self.find_id(a), self.find_id(b));
        ra == rb
    }

    pub(crate) fn find(&mut self, item: &str) -> String {
        let root = self.find_id(item);
        self.nodes[root].clone()
    }

    fn contains(&self, item: &str) -> bool {
        self.index.contains_key(item)
    }

    pub(crate) fn union(&mut self, a: &str, b: &str) {
        let (ra, rb) = (self.find_id(a), self.find_id(b));
        if ra != rb {
            let (low, high) = if self.nodes[ra] < self.nodes[rb] {
                (ra, rb)
            } else {
                (rb, ra)
            };
            self.parent[high] = low;
        }
    }
}

/// Join the port pins that share a net inside their package, and a device's joined pins. Without `all`, only the
/// nodes a connection already uses, so an unconnected one adds no system net.
pub(crate) fn join_inside(cx: &Context<'_>, union: &mut Union, all: bool) {
    for occ in &cx.document.occurrences {
        let mut first: HashMap<u32, String> = HashMap::new();
        for conn in cx
            .interface(&occ.id)
            .into_iter()
            .flat_map(|i| &i.connectors)
        {
            for pin in &conn.pins {
                let Some(group) = pin.group else { continue };
                let node = node(&occ.id, &conn.name, pin);
                if !all && !union.contains(&node) {
                    continue;
                }
                match first.get(&group) {
                    Some(seen) => union.union(seen, &node),
                    None => {
                        first.insert(group, node);
                    }
                }
            }
        }
    }
}

/// The system nets, sorted by label then id; each connection row's node becomes its net's id.
pub(crate) fn nets(union: &Union, connections: &mut [ConnectionOut]) -> Vec<Net> {
    let mut parent = union.parent.clone();
    let find_root = |parent: &mut [usize], mut id: usize| {
        let mut root = id;
        while parent[root] != root {
            root = parent[root];
        }
        while parent[id] != root {
            let next = parent[id];
            parent[id] = root;
            id = next;
        }
        root
    };
    let mut groups: BTreeMap<usize, Vec<&str>> = BTreeMap::new();
    for (id, node) in union.nodes.iter().enumerate() {
        let root = find_root(&mut parent, id);
        groups.entry(root).or_default().push(node.as_str());
    }
    let mut ids: HashMap<usize, String> = HashMap::with_capacity(groups.len());
    let mut nets = Vec::with_capacity(groups.len());
    for (root, mut nodes) in groups {
        // A point inside a harness joins nets and is on none.
        nodes.retain(|n| !n.starts_with(super::harness::VIRTUAL));
        if nodes.is_empty() {
            continue;
        }
        nodes.sort_unstable();
        let id = format!("net:{}", nodes[0]);
        ids.insert(root, id.clone());
        nets.push(net(id, &nodes));
    }
    for entry in connections.iter_mut() {
        for row in &mut entry.pins {
            if let Some(&idx) = union.index.get(&row.net) {
                let root = find_root(&mut parent, idx);
                row.net = ids[&root].clone();
            }
        }
    }
    nets.sort_by_cached_key(|n| (casefold(&n.label), n.id.clone()));
    nets
}

/// A node's occurrence and its net there; a pin with no net has none, whatever its name holds.
fn local_net(node: &str) -> Option<(&str, &str)> {
    node.split_once('#').filter(|(occ, _)| !occ.contains('/'))
}

fn net(id: String, nodes: &[&str]) -> Net {
    let local: Vec<LocalNet> = nodes
        .iter()
        .filter_map(|n| local_net(n))
        .map(|(occ, net)| LocalNet {
            occ: occ.to_owned(),
            net: net.to_owned(),
        })
        .collect();
    let mut names: Vec<&str> = local.iter().map(|n| short(&n.net)).collect();
    names.sort_unstable();
    names.dedup();
    let name = (names.len() == 1).then(|| spelt(names[0]).into_owned());
    let label = match names.len() {
        0 => nodes[0].to_owned(),
        1 => spelt(names[0]).into_owned(),
        _ => spelt(&names.join(" / ")).into_owned(),
    };
    Net {
        id,
        name,
        label,
        nets: local,
        pins: nodes
            .iter()
            .filter(|n| local_net(n).is_none())
            .map(|n| (*n).to_owned())
            .collect(),
    }
}

/// The union-find nodes of a system net: its local nets and its net-less pins.
pub fn net_nodes(net: &Net) -> Vec<String> {
    net.nets
        .iter()
        .map(|n| format!("{}#{}", n.occ, n.net))
        .chain(net.pins.iter().cloned())
        .collect()
}
