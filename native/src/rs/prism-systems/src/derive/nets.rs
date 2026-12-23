//! System nets: each occurrence's local nets joined through mapped mate pins.

use super::{Context, node};
use crate::out::{ConnectionOut, LocalNet, Net};
use crate::text::{casefold, short};
use std::collections::{BTreeMap, HashMap};

/// Union-find over nodes (`occ#net` or `occ/conn/pin`); a set's root is its smallest node.
#[derive(Default)]
pub(crate) struct Union {
    parent: HashMap<String, String>,
}

impl Union {
    pub(crate) fn find(&mut self, item: &str) -> String {
        let mut current = self
            .parent
            .entry(item.to_owned())
            .or_insert_with(|| item.to_owned())
            .clone();
        let mut path = vec![item.to_owned()];
        while self.parent.get(&current).is_some_and(|p| *p != current) {
            path.push(current.clone());
            current = self.parent[&current].clone();
        }
        for node in path {
            self.parent.insert(node, current.clone());
        }
        current
    }

    fn contains(&self, item: &str) -> bool {
        self.parent.contains_key(item)
    }

    pub(crate) fn union(&mut self, a: &str, b: &str) {
        let (ra, rb) = (self.find(a), self.find(b));
        if ra != rb {
            let (low, high) = if ra < rb { (ra, rb) } else { (rb, ra) };
            self.parent.insert(high, low);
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
    let mut union = Union {
        parent: union.parent.clone(),
    };
    let nodes: Vec<String> = union.parent.keys().cloned().collect();
    let mut groups: BTreeMap<String, Vec<String>> = BTreeMap::new();
    for node in nodes {
        let root = union.find(&node);
        groups.entry(root).or_default().push(node);
    }
    let mut ids: HashMap<String, String> = HashMap::new();
    let mut nets = Vec::with_capacity(groups.len());
    for (root, mut nodes) in groups {
        // A point inside a harness joins nets and is on none.
        nodes.retain(|n| !n.starts_with(super::harness::VIRTUAL));
        if nodes.is_empty() {
            continue;
        }
        nodes.sort();
        let id = format!("net:{}", nodes[0]);
        ids.insert(root, id.clone());
        nets.push(net(id, &nodes));
    }
    for entry in connections.iter_mut() {
        for row in &mut entry.pins {
            let root = union.find(&row.net);
            row.net = ids[&root].clone();
        }
    }
    nets.sort_by_cached_key(|n| (casefold(&n.label), n.id.clone()));
    nets
}

/// A node's occurrence and its net there; a pin with no net has none, whatever its name holds.
fn local_net(node: &str) -> Option<(&str, &str)> {
    node.split_once('#').filter(|(occ, _)| !occ.contains('/'))
}

fn net(id: String, nodes: &[String]) -> Net {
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
    let name = (names.len() == 1).then(|| names[0].to_owned());
    let label = match names.len() {
        0 => nodes[0].clone(),
        1 => names[0].to_owned(),
        _ => names.join(" / "),
    };
    Net {
        id,
        name,
        label,
        nets: local,
        pins: nodes
            .iter()
            .filter(|n| local_net(n).is_none())
            .cloned()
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
