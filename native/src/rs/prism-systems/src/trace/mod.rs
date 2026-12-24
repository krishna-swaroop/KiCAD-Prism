//! Following a net through a system: from one board's net, across mates and links, to every
//! board it reaches, packages included.
//!
//! A trace is a tree of segments. A segment is one net on one board, with every connector
//! and active part on it; the crossing that reached it says which mate or link, and from
//! which pin to which. It never joins nets by name, and it stops at a series part unless
//! asked to go on through it.

mod graph;
mod search;
mod wires;

pub use graph::{ConnectionRef, Level, Within};
pub use search::{Found, Hit, search};
pub use wires::HarnessRef;

use crate::derive::derive_for_trace;
use crate::document::{Document, Source};
use crate::names::{self, Rail};
use crate::sources::{self, Sources};
use crate::text::{natural, short};
use graph::Graph;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap, HashSet, VecDeque};

/// Where a trace starts: a net of the board at `at`, a pin of a connector or part there, or a wire.
#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq, Eq)]
pub struct Start {
    /// The board's occurrence ids from the system down, joined by `/`.
    pub at: String,
    #[serde(default)]
    pub net: Option<String>,
    #[serde(default)]
    pub conn: Option<String>,
    #[serde(default)]
    pub pin: Option<String>,
    /// A wire or patch connector pin instead, as `harness/wire` or `patch/pin`; `at` is then the
    /// package it is in, empty for the system itself.
    #[serde(default)]
    pub item: Option<String>,
}

/// The pin on the other side of a connection.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Far {
    pub segment: usize,
    pub conn: String,
    pub number: String,
    pub connection: ConnectionRef,
}

/// Why a connector pin goes no further.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Stop {
    /// `unconnected`: nothing is on the connector; `unmapped`: something is, but not on this
    /// pin; `exported`: it is a port of this system; `restricted`, `pending`, `failed` or
    /// `missing`: the far side cannot be read. In a harness, `unwired`: no wire is on this pin;
    /// `loose`: its wire ends in no connector; `part`: it stops at a resistor or diode.
    pub reason: &'static str,
    /// The far connector, the port's name, or the loose end or part in the harness.
    pub at: Option<String>,
}

/// A connector pin on a segment: what it meets, or why it stops.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ConnectorPin {
    pub conn: String,
    pub number: String,
    pub name: Option<String>,
    #[serde(rename = "type")]
    pub kind: Option<String>,
    /// The schematic's net, when the copper has the pin on another.
    pub schematic_net: Option<String>,
    pub to: Vec<Far>,
    pub stop: Option<Stop>,
}

/// A chip, test point or other active part on a segment.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct ActivePart {
    #[serde(rename = "ref")]
    pub reference: String,
    pub value: Option<String>,
    pub mpn: Option<String>,
    pub dnp: bool,
    /// Its pins on the net.
    pub pins: Vec<PartPin>,
}

#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct PartPin {
    pub number: String,
    pub name: Option<String>,
    #[serde(rename = "type")]
    pub kind: Option<String>,
}

/// A two-pin part between this net and another, on the same board or in a harness.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Series {
    /// What `through` takes to go on: the board's `at` or the harness's id, then the reference.
    pub id: String,
    #[serde(rename = "ref")]
    pub reference: String,
    pub value: Option<String>,
    pub dnp: bool,
    /// The net on its other side; empty when nothing there has one.
    pub net: String,
    /// The harness it is in; null for a part of the board.
    pub harness: Option<String>,
    /// The segment on its other side, when the trace went through it.
    pub segment: Option<usize>,
}

/// How a segment was reached.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Reached {
    /// The segment before it.
    pub segment: usize,
    /// The mate or link crossed; null through a series part.
    pub connection: Option<ConnectionRef>,
    /// The series part gone through.
    pub part: Option<String>,
    pub a: PinRef,
    pub b: PinRef,
    /// How many pins of the two segments the connection joins.
    pub pins: usize,
}

/// A pin of a named connector or part.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct PinRef {
    pub conn: String,
    pub number: String,
}

/// One net on one board or device.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Segment {
    pub at: String,
    pub name: String,
    pub kind: String,
    pub source: Source,
    /// The packages it is in, outermost first.
    pub within: Vec<Within>,
    pub net: Option<String>,
    pub from: Option<Reached>,
    pub pins: Vec<ConnectorPin>,
    pub parts: Vec<ActivePart>,
    pub series: Vec<Series>,
}

/// Everything a net reaches, nearest first.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Trace {
    /// `pending` while a board's design data is being prepared: the trace may be partial.
    pub status: &'static str,
    /// The net's names along the way, each once.
    pub names: Vec<String>,
    pub segments: Vec<Segment>,
}

/// The graph of `document`. `packages`: each revision the reader may open, by `systemId@revision`.
fn graph(
    document: &Document,
    sources: &Sources,
    packages: &BTreeMap<String, Level>,
    through: &HashSet<&str>,
    items: bool,
) -> Graph {
    let interfaces = sources::interfaces(document, sources);
    let view = derive_for_trace(document, &interfaces, sources);
    Graph::new(&Level::from(&view), sources, packages, through, items)
}

/// Trace from `start`, going on through the series parts in `through` (their [`Series::id`]).
/// None when the system has no such net or pin that the reader may see.
pub fn trace(
    document: &Document,
    sources: &Sources,
    packages: &BTreeMap<String, Level>,
    start: &Start,
    through: &[String],
) -> Option<Trace> {
    let through: HashSet<&str> = through.iter().map(String::as_str).collect();
    let graph = graph(document, sources, packages, &through, start.item.is_some());
    let first = match (&start.conn, &start.pin, &start.net) {
        _ if start.item.is_some() => graph
            .items
            .iter()
            .find(|i| i.path == start.at && Some(&i.item.id) == start.item.as_ref())
            .map(|i| graph.units[i.at.0].pins[i.at.1].segment),
        (Some(conn), Some(pin), _) => graph.segment_of_pin(&start.at, conn, pin),
        (_, _, Some(net)) => graph.segment_of_net(&start.at, net),
        _ => None,
    }?;

    let mut order = vec![first];
    let mut place: HashMap<usize, usize> = HashMap::from([(first, 0)]);
    let mut reached: Vec<Option<Reached>> = vec![None];
    let mut queue = VecDeque::from([first]);
    while let Some(segment) = queue.pop_front() {
        for (next, how) in neighbours(&graph, segment, &through, &place) {
            if place.contains_key(&next) {
                continue;
            }
            place.insert(next, order.len());
            order.push(next);
            reached.push(Some(how));
            queue.push_back(next);
        }
    }

    let segments: Vec<Segment> = order
        .iter()
        .zip(reached)
        .map(|(&segment, from)| shown(&graph, segment, from, &through, &place))
        .collect();
    let mut names: Vec<String> = Vec::new();
    // Nets first: they are what a design calls it, and a pin's name is what its maker does.
    order.sort_by_key(|&s| graph.segments[s].net.is_none());
    for name in order.iter().flat_map(|&s| graph.called(s)) {
        if !names.contains(&name) {
            names.push(name);
        }
    }
    Some(Trace {
        status: if graph.pending { "pending" } else { "ready" },
        names,
        segments,
    })
}

/// A segment's pins in reading order: by reference, then number.
fn ordered(graph: &Graph, segment: usize) -> Vec<usize> {
    let s = &graph.segments[segment];
    let unit = &graph.units[s.unit];
    let mut pins = s.pins.clone();
    pins.sort_by(|&x, &y| {
        let (p, q) = (&unit.pins[x], &unit.pins[y]);
        natural(&unit.parts[p.part].reference, &unit.parts[q.part].reference)
            .then_with(|| natural(&p.number, &q.number))
    });
    pins
}

fn add_all(list: &mut Vec<String>, more: &[String]) {
    for item in more {
        if !list.contains(item) {
            list.push(item.clone());
        }
    }
}

/// The segments one crossing away, each once, in pin order.
fn neighbours(
    graph: &Graph,
    segment: usize,
    through: &HashSet<&str>,
    place: &HashMap<usize, usize>,
) -> Vec<(usize, Reached)> {
    let u = graph.segments[segment].unit;
    let unit = &graph.units[u];
    let me = place[&segment];
    let mut found: Vec<(usize, Reached)> = Vec::new();
    for p in ordered(graph, segment) {
        let pin = &unit.pins[p];
        let reference = &unit.parts[pin.part].reference;
        for crossing in graph.crossings(u, p) {
            let far = &graph.units[crossing.unit];
            let far_pin = &far.pins[crossing.pin];
            let same = |(next, how): &&mut (usize, Reached)| {
                let joined = how.connection.as_ref();
                *next == far_pin.segment
                    && joined.is_some_and(|c| {
                        c.id == crossing.connection.id && c.path == crossing.connection.path
                    })
            };
            if let Some((_, how)) = found.iter_mut().find(same) {
                how.pins += 1;
                if let Some(sum) = how.connection.as_mut() {
                    add_all(&mut sum.patches, &crossing.connection.patches);
                    for more in &crossing.connection.harnesses {
                        match sum.harnesses.iter_mut().find(|h| h.id == more.id) {
                            Some(own) => {
                                add_all(&mut own.wires, &more.wires);
                                add_all(&mut own.parts, &more.parts);
                            }
                            None => sum.harnesses.push(more.clone()),
                        }
                    }
                }
                continue;
            }
            found.push((
                far_pin.segment,
                Reached {
                    segment: me,
                    connection: Some(crossing.connection.clone()),
                    part: None,
                    a: PinRef {
                        conn: reference.clone(),
                        number: pin.number.clone(),
                    },
                    b: PinRef {
                        conn: far.parts[far_pin.part].reference.clone(),
                        number: far_pin.number.clone(),
                    },
                    pins: 1,
                },
            ));
        }
        if let Some((id, other)) = series(graph, u, p)
            && through.contains(id.as_str())
        {
            let end = |number: &str| PinRef {
                conn: reference.clone(),
                number: number.to_owned(),
            };
            found.push((
                unit.pins[other].segment,
                Reached {
                    segment: me,
                    connection: None,
                    part: Some(reference.clone()),
                    a: end(&pin.number),
                    b: end(&unit.pins[other].number),
                    pins: 1,
                },
            ));
        }
    }
    found
}

/// A reference's letters: `FB12` → `FB`.
fn letters(reference: &str) -> &str {
    reference.trim_end_matches(|c: char| !c.is_ascii_alphabetic())
}

/// Parts a signal passes: resistors, ferrites, inductors, coupling capacitors, fuses, links.
const SERIES: [&str; 7] = ["R", "L", "FB", "C", "F", "JP", "NT"];
/// Parts not worth naming on a net they only hang off.
const PASSIVE: [&str; 5] = ["R", "L", "FB", "C", "RN"];

/// When `pin` is on a two-pin series part between two signals: its id and its other pin.
/// A part to a supply or ground is a pull-up or a filter, not a way on.
fn series(graph: &Graph, unit: usize, pin: usize) -> Option<(String, usize)> {
    let at = &graph.units[unit];
    let part = &at.parts[at.pins[pin].part];
    if part.connector || part.pins.len() != 2 || !SERIES.contains(&letters(&part.reference)) {
        return None;
    }
    let other = *part.pins.iter().find(|p| **p != pin)?;
    let rail = |p: usize| names::rail(short(at.pins[p].net.as_deref().unwrap_or("")));
    let supply = |p: usize| at.pins[p].power || rail(p) == Some(Rail::Ground);
    // From a supply to anything else, a resistor or capacitor is a pull-up or a filter. What carries the supply on,
    // as a fuse, a ferrite or a shunt does, is a way on.
    let pulled = rail(pin).is_some() != rail(other).is_some()
        && match letters(&part.reference) {
            "R" => !part.value.as_deref().is_some_and(carries),
            "C" => true,
            _ => false,
        };
    let apart = at.pins[other].net.is_some()
        && at.pins[pin].net.is_some()
        && at.pins[other].segment != at.pins[pin].segment;
    (apart && !pulled && !supply(pin) && !supply(other))
        .then(|| (format!("{}/{}", at.id, part.reference), other))
}

/// Whether a resistor of this value is a link or a shunt: `0R`, `0`, `30m`, `0R01`, `0.05`.
fn carries(value: &str) -> bool {
    let value = value.trim();
    let end = value
        .find(|c: char| !c.is_ascii_digit() && c != '.')
        .unwrap_or(value.len());
    let Ok(ohms) = value[..end].parse::<f64>() else {
        return false;
    };
    match value[end..].chars().next() {
        Some('m') => true,
        Some('k' | 'K' | 'M') => ohms == 0.0,
        _ => ohms < 1.0,
    }
}

fn shown(
    graph: &Graph,
    segment: usize,
    from: Option<Reached>,
    through: &HashSet<&str>,
    place: &HashMap<usize, usize>,
) -> Segment {
    let u = graph.segments[segment].unit;
    let unit = &graph.units[u];
    let (mut pins, mut between) = (Vec::new(), Vec::new());
    let mut parts: Vec<ActivePart> = Vec::new();
    for p in ordered(graph, segment) {
        let pin = &unit.pins[p];
        let part = &unit.parts[pin.part];
        if part.connector {
            pins.push(connector_pin(graph, u, p, place));
            for (part, far) in graph.harness_parts(u, p) {
                if between.iter().any(|s: &Series| s.id == part.id) {
                    continue;
                }
                let far = far.map(|(unit, pin)| &graph.units[unit].pins[pin]);
                between.push(Series {
                    segment: through
                        .contains(part.id.as_str())
                        .then(|| place.get(&far?.segment).copied())
                        .flatten(),
                    id: part.id.clone(),
                    reference: part.reference.clone(),
                    value: part.value.clone(),
                    dnp: false,
                    net: far.and_then(|p| p.net.clone()).unwrap_or_default(),
                    harness: Some(part.harness.clone()),
                });
            }
        } else if let Some((id, other)) = series(graph, u, p) {
            let other = &unit.pins[other];
            between.push(Series {
                segment: through
                    .contains(id.as_str())
                    .then(|| place.get(&other.segment).copied())
                    .flatten(),
                id,
                reference: part.reference.clone(),
                value: part.value.clone(),
                dnp: part.dnp,
                net: other.net.clone().unwrap_or_default(),
                harness: None,
            });
        } else if !PASSIVE.contains(&letters(&part.reference)) {
            // Pins come sorted by reference, so a part's are together.
            if parts.last().is_none_or(|p| p.reference != part.reference) {
                parts.push(ActivePart {
                    reference: part.reference.clone(),
                    value: part.value.clone(),
                    mpn: part.mpn.clone(),
                    dnp: part.dnp,
                    pins: Vec::new(),
                });
            }
            if let Some(on) = parts.last_mut() {
                on.pins.push(PartPin {
                    number: pin.number.clone(),
                    name: pin.name.clone(),
                    kind: pin.kind.clone(),
                });
            }
        }
    }
    Segment {
        at: unit.id.clone(),
        name: unit.name.clone(),
        kind: unit.kind.clone(),
        source: unit.source.clone(),
        within: unit.within.clone(),
        net: graph.segments[segment].net.clone(),
        from,
        pins,
        parts,
        series: between,
    }
}

fn connector_pin(graph: &Graph, u: usize, p: usize, place: &HashMap<usize, usize>) -> ConnectorPin {
    let unit = &graph.units[u];
    let pin = &unit.pins[p];
    let conn = &unit.parts[pin.part].reference;
    let to: Vec<Far> = graph
        .crossings(u, p)
        .iter()
        .filter_map(|c| {
            let far = &graph.units[c.unit];
            let far_pin = &far.pins[c.pin];
            Some(Far {
                segment: *place.get(&far_pin.segment)?,
                conn: far.parts[far_pin.part].reference.clone(),
                number: far_pin.number.clone(),
                connection: c.connection.clone(),
            })
        })
        .collect();
    ConnectorPin {
        conn: conn.clone(),
        number: pin.number.clone(),
        name: pin.name.clone(),
        kind: pin.kind.clone(),
        schematic_net: pin.schematic_net.clone(),
        stop: to.is_empty().then(|| stop(graph, u, p, conn)),
        to,
    }
}

fn stop(graph: &Graph, u: usize, p: usize, conn: &str) -> Stop {
    let uses = graph.uses(u, conn);
    if let Some((reason, at)) = graph.dead_end(u, p) {
        return Stop {
            reason,
            at: at.clone(),
        };
    }
    let mut by_mapping = uses.iter().filter(|x| !x.wired);
    if let Some((why, used)) = by_mapping.find_map(|x| Some((x.closed?, x))) {
        return Stop {
            reason: why,
            at: Some(used.far.clone()),
        };
    }
    if let Some(port) = graph.exported(u, p) {
        return Stop {
            reason: "exported",
            at: Some(port.to_owned()),
        };
    }
    Stop {
        reason: if uses.is_empty() {
            "unconnected"
        } else if uses.iter().any(|x| x.wired) {
            "unwired"
        } else {
            "unmapped"
        },
        at: uses.first().map(|x| x.far.clone()),
    }
}
