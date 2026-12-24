//! Finding a net by any name it goes by, by a pin on it, or by a wire that carries it.

use super::graph::{Graph, ItemOn, Level};
use super::{Start, graph};
use crate::document::Document;
use crate::sources::Sources;
use crate::text::{casefold, natural, short, spelt};
use serde::Serialize;
use std::collections::{BTreeMap, HashMap, HashSet, VecDeque};

/// One net of the system, however many boards it is on.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Hit {
    /// What matched, for `trace`.
    pub start: Start,
    /// What matched, in words: the net's name, or the pin's.
    pub label: String,
    /// The board it matched on, or the wire's harness, after the packages it is in.
    pub board: Vec<String>,
    /// Every other name the net goes by.
    pub names: Vec<String>,
    /// The boards it reaches, that one included; devices are not counted.
    pub boards: usize,
    /// The connector pins on it.
    pub pins: usize,
}

/// The best matches and how many there are.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Found {
    /// `pending` while a board's design data is being prepared.
    pub status: &'static str,
    pub nets: Vec<Hit>,
    pub total: usize,
}

/// Lower is better: the whole name, its beginning, anywhere in it.
fn rank(text: &str, query: &str) -> Option<u8> {
    let text = casefold(text);
    match text.find(query)? {
        0 if text.len() == query.len() => Some(0),
        0 => Some(1),
        _ => Some(2),
    }
}

/// `J1.4`, `J1-4`, `J1/4` and `BOARD J1 4` all read as words.
fn words(text: &str) -> String {
    let split = |c: char| c.is_whitespace() || matches!(c, '.' | '-' | '/' | ':');
    let kept: Vec<&str> = text.split(split).filter(|w| !w.is_empty()).collect();
    casefold(&kept.join(" "))
}

struct Match {
    rank: u8,
    label: String,
    start: Start,
}

/// How a segment matches, if it does: by its net's name, a connector pin's place or its name.
fn matches(graph: &Graph, segment: usize, query: &str, asked: &str) -> Option<Match> {
    let s = &graph.segments[segment];
    let unit = &graph.units[s.unit];
    let mut best: Option<Match> = None;
    let mut offer = |rank: u8, label: String, start: Start| {
        if best.as_ref().is_none_or(|b| rank < b.rank) {
            best = Some(Match { rank, label, start });
        }
    };
    if let Some(net) = &s.net
        // A sheet's name is only meant when the path is given: it is not the net's.
        && let Some(r) = rank(&spelt(short(net)), query)
            .or_else(|| query.contains('/').then(|| rank(net, query)).flatten())
    {
        let start = Start {
            at: unit.id.clone(),
            net: Some(net.clone()),
            ..Start::default()
        };
        offer(r, spelt(short(net)).into_owned(), start);
    }
    for &p in &s.pins {
        let pin = &unit.pins[p];
        let part = &unit.parts[pin.part];
        let start = || Start {
            at: unit.id.clone(),
            net: s.net.clone(),
            conn: Some(part.reference.clone()),
            pin: Some(pin.number.clone()),
            item: None,
        };
        let is_asked = || {
            let place = words(&format!("{} {}", part.reference, pin.number));
            place == asked || format!("{} {place}", words(&unit.name)) == asked
        };
        // A pin is only meant when its number is given: a bare reference would list them all.
        if asked.contains(' ') && is_asked() {
            offer(0, format!("{} {}", part.reference, pin.number), start());
        }
        if part.connector
            && let Some(name) = &pin.name
            && let Some(r) = rank(name, query)
        {
            let label = format!("{} {} {name}", part.reference, pin.number);
            offer(r + 3, label, start());
        }
    }
    best
}

/// Whether a wire or patch connector pin is what was asked for. Only its whole number counts:
/// `W1` is not `W12`.
fn is_called(on: &ItemOn, query: &str, asked: &str) -> bool {
    let item = &on.item;
    words(&item.label) == asked
        || item
            .also
            .iter()
            .any(|name| casefold(name) == query || words(name) == asked)
}

/// The system's nets whose name on any board, or whose pin or wire, matches `query`: best match first,
/// then the ones on most boards. Nets that share a name but no connection are apart.
pub fn search(
    document: &Document,
    sources: &Sources,
    packages: &BTreeMap<String, Level>,
    query: &str,
    limit: usize,
) -> Found {
    let graph = graph(document, sources, packages, &HashSet::new(), true);
    let status = if graph.pending { "pending" } else { "ready" };
    let folded = casefold(query.trim());
    let mut hits: Vec<(u8, Hit)> = Vec::new();
    if !folded.is_empty() {
        let asked = words(query);
        let net_of = joined(&graph);
        let mut best: HashMap<usize, (usize, Match)> = HashMap::new();
        for (segment, net) in net_of.iter().enumerate() {
            let Some(found) = matches(&graph, segment, &folded, &asked) else {
                continue;
            };
            let known = best.get(net);
            if known.is_none_or(|(_, m)| found.rank < m.rank) {
                best.insert(*net, (segment, found));
            }
        }
        let named: Vec<&ItemOn> = graph
            .items
            .iter()
            .filter(|i| is_called(i, &folded, &asked))
            .collect();
        let segment_of = |i: &ItemOn| graph.units[i.at.0].pins[i.at.1].segment;
        let wanted: HashSet<usize> = named.iter().map(|i| net_of[segment_of(i)]).collect();
        let mut members: HashMap<usize, Vec<usize>> = HashMap::new();
        for (segment, net) in net_of.iter().enumerate() {
            if best.contains_key(net) || wanted.contains(net) {
                members.entry(*net).or_default().push(segment);
            }
        }
        for on in named {
            let start = Start {
                at: on.path.clone(),
                item: Some(on.item.id.clone()),
                ..Start::default()
            };
            let found = Match {
                rank: 0,
                label: on.item.label.clone(),
                start,
            };
            let segment = segment_of(on);
            let mut hit = hit(&graph, segment, found, &members[&net_of[segment]]);
            let within = on.within.iter().map(|w| w.name.clone());
            hit.board = within.chain(on.item.harness.clone()).collect();
            hits.push((0, hit));
        }
        for (net, (segment, found)) in best {
            hits.push((found.rank, hit(&graph, segment, found, &members[&net])));
        }
    }
    hits.sort_by(|(r, a), (s, b)| {
        r.cmp(s)
            .then_with(|| b.boards.cmp(&a.boards))
            .then_with(|| natural(&a.label, &b.label))
            .then_with(|| a.start.at.cmp(&b.start.at))
            .then_with(|| a.start.net.cmp(&b.start.net))
            .then_with(|| a.start.item.cmp(&b.start.item))
    });
    let total = hits.len();
    Found {
        status,
        nets: hits.into_iter().take(limit).map(|(_, h)| h).collect(),
        total,
    }
}

/// Each segment's net: the lowest segment it is joined to.
fn joined(graph: &Graph) -> Vec<usize> {
    let mut net_of = vec![usize::MAX; graph.segments.len()];
    for first in 0..net_of.len() {
        if net_of[first] != usize::MAX {
            continue;
        }
        net_of[first] = first;
        let mut queue = VecDeque::from([first]);
        while let Some(at) = queue.pop_front() {
            let segment = &graph.segments[at];
            for crossing in segment
                .pins
                .iter()
                .flat_map(|p| graph.crossings(segment.unit, *p))
            {
                let next = graph.units[crossing.unit].pins[crossing.pin].segment;
                if net_of[next] == usize::MAX {
                    net_of[next] = first;
                    queue.push_back(next);
                }
            }
        }
    }
    net_of
}

fn hit(graph: &Graph, segment: usize, found: Match, members: &[usize]) -> Hit {
    let unit = &graph.units[graph.segments[segment].unit];
    let mut names: Vec<String> = Vec::new();
    let mut seen_names: HashSet<String> = HashSet::new();
    let mut boards: HashSet<usize> = HashSet::new();
    let mut pins = 0;
    for &m in members {
        let s = &graph.segments[m];
        for name in graph.called(m) {
            if name != found.label
                && !found.label.ends_with(&format!(" {name}"))
                && seen_names.insert(name.clone())
            {
                names.push(name);
            }
        }
        let on = &graph.units[s.unit];
        if on.kind == "board" {
            boards.insert(s.unit);
        }
        pins += s
            .pins
            .iter()
            .filter(|p| on.parts[on.pins[**p].part].connector)
            .count();
    }
    names.sort_by(|a, b| natural(a, b));
    Hit {
        start: found.start,
        label: found.label,
        board: unit
            .within
            .iter()
            .map(|w| w.name.clone())
            .chain([unit.name.clone()])
            .collect(),
        names,
        boards: boards.len(),
        pins,
    }
}
