//! Shortest routed paths, and what one path is made of.

use super::graph::{EdgeKind, Graph, NodeKind};
use crate::board::Board;
use crate::geom::{Pt, round_mm, round_to};
use crate::query::delay::{self, Delay};
use crate::query::xy;
use serde_json::{Map, Value, json};
use std::cmp::Ordering;
use std::collections::BinaryHeap;

/// Cost of reaching a node: pours crossed first, then length, so a track is
/// followed wherever there is one.
#[derive(Clone, Copy, Debug, PartialEq)]
struct Cost(u32, f64);

struct Entry(Cost, usize);

impl PartialEq for Entry {
    fn eq(&self, other: &Self) -> bool {
        self.cmp(other) == Ordering::Equal
    }
}
impl Eq for Entry {}
impl PartialOrd for Entry {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}
impl Ord for Entry {
    fn cmp(&self, other: &Self) -> Ordering {
        // Reversed: `BinaryHeap` is a max-heap.
        compare(other.0, self.0).then(other.1.cmp(&self.1))
    }
}

fn compare(a: Cost, b: Cost) -> Ordering {
    a.0.cmp(&b.0).then(a.1.total_cmp(&b.1))
}

/// Shortest paths from a set of nodes.
#[derive(Debug)]
pub struct Search {
    reached: Vec<Option<Cost>>,
    /// The edge each node was reached by.
    by: Vec<Option<usize>>,
}

impl Search {
    /// Search `graph` from `sources`.
    #[must_use]
    pub fn from(graph: &Graph, sources: &[usize]) -> Self {
        let mut search = Self {
            reached: vec![None; graph.nodes.len()],
            by: vec![None; graph.nodes.len()],
        };
        let mut heap = BinaryHeap::new();
        for source in sources {
            search.reached[*source] = Some(Cost(0, 0.0));
            heap.push(Entry(Cost(0, 0.0), *source));
        }
        while let Some(Entry(cost, node)) = heap.pop() {
            if search.reached[node].is_some_and(|c| compare(c, cost) == Ordering::Less) {
                continue;
            }
            for &edge in &graph.at_node[node] {
                let next = graph.across(edge, node);
                let pour = u32::from(graph.nodes[next].kind == NodeKind::Pour);
                let through = Cost(cost.0 + pour, cost.1 + graph.edges[edge].length);
                let better = search.reached[next]
                    .is_none_or(|known| compare(through, known) == Ordering::Less);
                if better {
                    search.reached[next] = Some(through);
                    search.by[next] = Some(edge);
                    heap.push(Entry(through, next));
                }
            }
        }
        search
    }

    /// The nodes and edges from a source to `target`, or `None` when no
    /// copper reaches it.
    #[must_use]
    pub fn trace(&self, graph: &Graph, target: usize) -> Option<Trace> {
        self.reached[target]?;
        let mut trace = Trace {
            nodes: vec![target],
            edges: Vec::new(),
        };
        let mut node = target;
        while let Some(edge) = self.by[node] {
            node = graph.across(edge, node);
            trace.nodes.push(node);
            trace.edges.push(edge);
        }
        trace.nodes.reverse();
        trace.edges.reverse();
        Some(trace)
    }
}

/// One path through the graph; `edges[i]` joins `nodes[i]` and `nodes[i+1]`.
#[derive(Debug)]
pub struct Trace {
    pub nodes: Vec<usize>,
    pub edges: Vec<usize>,
}

/// One stretch of a path, in order.
#[derive(Debug)]
enum Step {
    Track {
        slice: usize,
        width: f64,
        length: f64,
        from: Pt,
        to: Pt,
    },
    Via {
        barrel: usize,
        from: usize,
        to: usize,
        length: f64,
    },
    Pour {
        slice: usize,
        from: Pt,
        to: Pt,
    },
}

/// What a path measures.
#[derive(Debug)]
pub struct Summary {
    steps: Vec<Step>,
    pub track_mm: f64,
    pub barrel_mm: f64,
    pub vias: usize,
    /// Straight-line span of the pours crossed; there is no routed length.
    pub pour_mm: f64,
    pub pours: usize,
}

impl Summary {
    /// Track, barrel and pour span together, for ranking.
    #[must_use]
    pub fn reach_mm(&self) -> f64 {
        self.track_mm + self.barrel_mm + self.pour_mm
    }

    fn push(&mut self, step: Step) {
        match (self.steps.last_mut(), &step) {
            (
                Some(Step::Track {
                    slice,
                    width,
                    length,
                    to,
                    ..
                }),
                Step::Track {
                    slice: next_slice,
                    width: next_width,
                    length: more,
                    to: end,
                    ..
                },
            ) if slice == next_slice && (*width - next_width).abs() < 1.0e-6 => {
                *length += more;
                *to = *end;
            }
            (
                Some(Step::Via {
                    barrel, to, length, ..
                }),
                Step::Via {
                    barrel: next,
                    to: end,
                    length: more,
                    ..
                },
            ) if barrel == next => {
                *length += more;
                *to = *end;
            }
            _ => self.steps.push(step),
        }
    }

    /// Measure `trace`.
    #[must_use]
    pub fn of(board: &Board, graph: &Graph, trace: &Trace) -> Self {
        let mut summary = Self {
            steps: Vec::new(),
            track_mm: 0.0,
            barrel_mm: 0.0,
            vias: 0,
            pour_mm: 0.0,
            pours: 0,
        };
        for (position, &index) in trace.edges.iter().enumerate() {
            let edge = &graph.edges[index];
            let from = graph.nodes[trace.nodes[position]];
            let to = graph.nodes[trace.nodes[position + 1]];
            match edge.kind {
                EdgeKind::Track(piece) => {
                    let piece = &board.pieces[piece as usize];
                    summary.push(Step::Track {
                        slice: piece.slice,
                        width: piece.shape.radius * 2.0,
                        length: edge.length,
                        from: from.at,
                        to: to.at,
                    });
                }
                EdgeKind::Barrel(barrel) => summary.push(Step::Via {
                    barrel,
                    from: from.slice,
                    to: to.slice,
                    length: edge.length,
                }),
                EdgeKind::Link => {}
            }
            if to.kind == NodeKind::Pour
                && let Some(after) = trace.nodes.get(position + 2)
            {
                summary.push(Step::Pour {
                    slice: to.slice,
                    from: from.at,
                    to: graph.nodes[*after].at,
                });
            }
        }
        summary.total();
        summary
    }

    fn total(&mut self) {
        for step in &self.steps {
            match step {
                Step::Track { length, .. } => self.track_mm += length,
                Step::Via { length, .. } => {
                    self.vias += 1;
                    self.barrel_mm += length;
                }
                Step::Pour { from, to, .. } => {
                    self.pours += 1;
                    self.pour_mm += from.dist(*to);
                }
            }
        }
    }

    fn per_layer(&self, board: &Board) -> Value {
        let mut lengths = vec![0.0; board.conductors.len()];
        for step in &self.steps {
            if let Step::Track { slice, length, .. } = step {
                lengths[*slice] += length;
            }
        }
        let mut out = Map::new();
        for (slice, length) in lengths.iter().enumerate().filter(|(_, l)| **l > 0.0) {
            out.insert(board.layer(slice).to_owned(), json!(round_mm(*length)));
        }
        Value::Object(out)
    }

    fn step_json(board: &Board, step: &Step) -> Value {
        match step {
            Step::Track {
                slice,
                width,
                length,
                from,
                to,
            } => json!({
                "type": "track", "layer": board.layer(*slice), "width_mm": round_mm(*width),
                "length_mm": round_mm(*length), "from": xy(*from), "to": xy(*to),
            }),
            Step::Via {
                barrel,
                from,
                to,
                length,
            } => json!({
                "type": "via", "at": xy(board.barrels[*barrel].center),
                "from_layer": board.layer(*from), "to_layer": board.layer(*to),
                "barrel_mm": round_mm(*length),
            }),
            Step::Pour { slice, from, to } => json!({
                "type": "pour", "layer": board.layer(*slice), "from": xy(*from), "to": xy(*to),
                "span_mm": round_mm(from.dist(*to)),
            }),
        }
    }

    /// The delay of the tracks and barrels, each source used, and the inputs.
    fn delay(&self, board: &Board, net: usize) -> (f64, String, Vec<Value>) {
        let mut total = 0.0;
        let mut sources: Vec<&str> = Vec::new();
        let mut inputs = Vec::new();
        for step in &self.steps {
            let (found, ps): (Delay, f64) = match step {
                Step::Track {
                    slice,
                    width,
                    length,
                    ..
                } => {
                    let found = delay::per_mm(board, net, *slice, *width);
                    let ps = found.ps * length;
                    (found, ps)
                }
                Step::Via {
                    barrel, from, to, ..
                } => {
                    let hole = &board.barrels[*barrel];
                    let found = delay::barrel(board, net, (*from, *to), (hole.first, hole.last));
                    let ps = found.ps;
                    (found, ps)
                }
                Step::Pour { .. } => continue,
            };
            total += ps;
            if !sources.contains(&found.source) {
                sources.push(found.source);
            }
            let row = match step {
                Step::Track { .. } => {
                    json!({"source": found.source, "ps_per_mm": round_to(found.ps, 4), "inputs": found.inputs})
                }
                _ => {
                    json!({"source": found.source, "via_ps": round_to(found.ps, 4), "inputs": found.inputs})
                }
            };
            if !inputs.contains(&row) {
                inputs.push(row);
            }
        }
        (total, sources.join("+"), inputs)
    }

    /// The path as output.
    #[must_use]
    pub fn json(&self, board: &Board, net: usize) -> Map<String, Value> {
        let (ps, source, inputs) = self.delay(board, net);
        let mut out = Map::new();
        let mut put = |key: &str, value: Value| {
            out.insert(key.to_owned(), value);
        };
        put("length_mm", json!(round_mm(self.track_mm)));
        put("per_layer_mm", self.per_layer(board));
        put("via_count", json!(self.vias));
        put("barrel_mm", json!(round_mm(self.barrel_mm)));
        put("viaPour", json!(self.pours > 0));
        if self.pours > 0 {
            put("pour_span_mm", json!(round_mm(self.pour_mm)));
        }
        if source.is_empty() {
            put("delayPs", Value::Null);
        } else {
            put("delayPs", json!(round_to(ps, 3)));
            put("delaySource", json!(source));
            put("delayInputs", json!(inputs));
        }
        if self.pours > 0 {
            put("delayExcludesPour", json!(true));
        }
        put(
            "segments",
            self.steps
                .iter()
                .map(|s| Self::step_json(board, s))
                .collect(),
        );
        out
    }
}
