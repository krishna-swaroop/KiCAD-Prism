//! The pin graph a trace walks: connector pins joined by their occurrence's nets, mate
//! rows and harness wires. Built from the live system or from a release's frozen view.

use super::{Hop, Member, Via};
use crate::text::connected;
use std::collections::{HashMap, HashSet, VecDeque};

/// A pin of the graph and what a hop on it shows.
pub(super) struct PinAt {
    pub key: String,
    pub member: Member,
    /// On a package's port: its inner net joins its other ports.
    pub package: bool,
    pub path: Vec<String>,
}

#[derive(Default)]
pub(super) struct Graph {
    pub pins: Vec<PinAt>,
    index: HashMap<String, usize>,
    /// `occ#net` to the pins on it.
    local: HashMap<String, Vec<usize>>,
    links: HashMap<String, Vec<(String, Via)>>,
}

impl Graph {
    pub fn pin(&mut self, at: PinAt) {
        let i = self.pins.len();
        if let Some(n) = local_node(&at.member) {
            self.local.entry(n).or_default().push(i);
        }
        self.index.insert(at.key.clone(), i);
        self.pins.push(at);
    }

    /// A mate row or wire, both ways.
    pub fn link(&mut self, a: String, b: String, via: &Via) {
        self.links
            .entry(a.clone())
            .or_default()
            .push((b.clone(), via.clone()));
        self.links.entry(b).or_default().push((a, via.clone()));
    }

    /// A wire between two ends: a pin's key, or a splice's or backshell's (a vertex of its
    /// own that is never a hop); none when open, unbound or missing its pin.
    pub fn wire(&mut self, a: Option<String>, b: Option<String>, via: &Via) {
        if let (Some(a), Some(b)) = (a, b) {
            self.link(a, b, via);
        }
    }

    /// Links in key order, so a walk is the same every time.
    pub fn sort(&mut self) {
        for list in self.links.values_mut() {
            list.sort_by(|x, y| x.0.cmp(&y.0));
        }
    }

    /// Breadth first from `start`: each pin once, nearest first. The start hop comes from
    /// `from` (an index the caller adds `base` to) by `how`; every index is offset by `base`.
    pub fn walk(&self, start: &str, how: Via, from: Option<usize>, base: usize) -> Vec<Hop> {
        let mut hops: Vec<Hop> = Vec::new();
        let mut seen: HashSet<String> = HashSet::new();
        let mut queue: VecDeque<(String, Option<usize>, Via)> = VecDeque::new();
        queue.push_back((start.to_owned(), from, how));
        while let Some((key, from, how)) = queue.pop_front() {
            if !seen.insert(key.clone()) {
                continue;
            }
            let Some(&i) = self.index.get(&key) else {
                // A splice: on to its other wires, keeping the hop it came from.
                for (next, v) in self.links.get(&key).into_iter().flatten() {
                    queue.push_back((next.clone(), from, v.clone()));
                }
                continue;
            };
            let at = &self.pins[i];
            let me = base + hops.len();
            hops.push(Hop {
                pin: at.member.clone(),
                via: how,
                from,
                path: at.path.clone(),
                within: Vec::new(),
            });
            let kind = if at.package { "package" } else { "net" };
            let group = local_node(&at.member).and_then(|n| self.local.get(&n));
            for &j in group.into_iter().flatten() {
                let v = Via {
                    kind,
                    id: None,
                    label: at.member.net.clone(),
                    detail: None,
                };
                queue.push_back((self.pins[j].key.clone(), Some(me), v));
            }
            for (next, v) in self.links.get(&key).into_iter().flatten() {
                queue.push_back((next.clone(), Some(me), v.clone()));
            }
        }
        hops
    }
}

fn local_node(m: &Member) -> Option<String> {
    let net = m.net.as_deref().filter(|n| connected(Some(n)))?;
    Some(format!("{}#{net}", m.occ))
}
