//! System nets: each occurrence's local nets joined through mapped mate pins.

use crate::out::{ConnectionOut, HarnessOut, LocalNet, Net};
use crate::text::{casefold, short};
use std::collections::{BTreeMap, HashMap};

/// A harness splice's union-find node, `~harness/node`: it sorts after every pin and local
/// net, so it never names a net, and it is not a pin.
pub(crate) const SPLICE: char = '~';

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

    pub(crate) fn union(&mut self, a: &str, b: &str) {
        let (ra, rb) = (self.find(a), self.find(b));
        if ra != rb {
            let (low, high) = if ra < rb { (ra, rb) } else { (rb, ra) };
            self.parent.insert(high, low);
        }
    }
}

/// The system nets, sorted by label then id; each connection row's and harness wire's node
/// becomes its net's id.
pub(crate) fn nets(
    union: &Union,
    connections: &mut [ConnectionOut],
    harnesses: &mut [HarnessOut],
) -> Vec<Net> {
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
    for wire in harnesses.iter_mut().flat_map(|h| h.wires.iter_mut()) {
        if let Some(node) = wire.net.as_mut() {
            let root = union.find(node);
            *node = ids[&root].clone();
        }
    }
    nets.sort_by(|a, b| {
        casefold(&a.label)
            .cmp(&casefold(&b.label))
            .then_with(|| a.id.cmp(&b.id))
    });
    nets
}

fn net(id: String, nodes: &[String]) -> Net {
    let local: Vec<LocalNet> = nodes
        .iter()
        .filter_map(|n| n.split_once('#'))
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
            .filter(|n| !n.contains('#') && !n.starts_with(SPLICE))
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
