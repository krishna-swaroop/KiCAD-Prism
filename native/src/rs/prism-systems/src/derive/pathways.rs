//! Routing along pathways (R4, the CAD path-network pattern): the guides an author places
//! along the structure, shared by every harness.
//!
//! **Network.** Each pathway's points are vertices and its runs are edges; points of different
//! pathways within `JOIN_MM` of each other are one vertex, so pathways that meet join.
//!
//! **Route.** Each exit-leg end hops onto the network at the nearest point it can reach in a
//! clear straight line (a vertex, or the nearest point of a run); the route follows the network
//! between the two by the shortest way. The network itself is the author's and is
//! not checked against bodies. With no clear hop on or off, the caller falls back to the
//! free-space search.

use super::clearance::{Aabb, clear};
use crate::document::Pathway;
use crate::pose::Vec3;

/// Points of different pathways this close are one vertex, mm.
const JOIN_MM: f64 = 0.5;

/// The pathway network: vertices and the runs between them.
#[derive(Default)]
pub(crate) struct Network {
    points: Vec<Vec3>,
    runs: Vec<(usize, usize)>,
}

fn dist(a: Vec3, b: Vec3) -> f64 {
    ((a[0] - b[0]).powi(2) + (a[1] - b[1]).powi(2) + (a[2] - b[2]).powi(2)).sqrt()
}

/// The parameter in [0, 1] of the point of run `a`–`b` nearest `p`.
fn along(a: Vec3, b: Vec3, p: Vec3) -> f64 {
    let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    let len2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
    if len2 == 0.0 {
        return 0.0;
    }
    let t = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / len2;
    t.clamp(0.0, 1.0)
}

fn at(a: Vec3, b: Vec3, t: f64) -> Vec3 {
    [0, 1, 2].map(|i| a[i] + (b[i] - a[i]) * t)
}

impl Network {
    pub(crate) fn new(pathways: &[Pathway]) -> Self {
        let mut net = Self::default();
        for pathway in pathways {
            let ids: Vec<usize> = pathway.points.iter().map(|p| net.vertex(p.xyz())).collect();
            for w in ids.windows(2) {
                if w[0] != w[1] {
                    net.runs.push((w[0], w[1]));
                }
            }
        }
        net
    }

    fn vertex(&mut self, p: Vec3) -> usize {
        if let Some(i) = self.points.iter().position(|q| dist(*q, p) <= JOIN_MM) {
            return i;
        }
        self.points.push(p);
        self.points.len() - 1
    }

    /// The route from `la` to `lb` along the network (module comment), both ends included;
    /// None with no network, or no clear hop on or off.
    pub(crate) fn through(&self, obstacles: &[Aabb], la: Vec3, lb: Vec3) -> Option<Vec<Vec3>> {
        if self.runs.is_empty() {
            return None;
        }
        let mut graph = Graph::new(self.points.clone());
        let (start, goal) = (graph.add(la), graph.add(lb));
        // Each run: its ends plus the hop points on it, in order along it.
        let mut on_run: Vec<Vec<(f64, usize)>> = self
            .runs
            .iter()
            .map(|&(i, j)| vec![(0.0, i), (1.0, j)])
            .collect();
        for (from, end) in [(start, la), (goal, lb)] {
            let (r, t) = self.entry(obstacles, end)?;
            let hop = match r {
                Hop::Vertex(v) => v,
                Hop::Run(r) => {
                    let (i, j) = self.runs[r];
                    let hop = graph.add(at(self.points[i], self.points[j], t));
                    on_run[r].push((t, hop));
                    hop
                }
            };
            graph.link(from, hop);
        }
        for stops in &mut on_run {
            stops.sort_by(|a, b| a.0.total_cmp(&b.0));
            for w in stops.windows(2) {
                graph.link(w[0].1, w[1].1);
            }
        }
        let path = graph.shortest(start, goal)?;
        Some(simplified(&path))
    }
}

/// Where a leg joins the network.
#[derive(Clone, Copy)]
enum Hop {
    Vertex(usize),
    Run(usize),
}

impl Network {
    /// The nearest point of the network `end` reaches in a clear straight line, with its
    /// parameter along the run; None when none is clear.
    fn entry(&self, obstacles: &[Aabb], end: Vec3) -> Option<(Hop, f64)> {
        let vertices = (0..self.points.len()).map(|v| (Hop::Vertex(v), 0.0, self.points[v]));
        let runs = self.runs.iter().enumerate().filter_map(|(r, &(i, j))| {
            let t = along(self.points[i], self.points[j], end);
            (t > 0.0 && t < 1.0).then(|| (Hop::Run(r), t, at(self.points[i], self.points[j], t)))
        });
        vertices
            .chain(runs)
            .filter(|&(_, _, p)| clear(obstacles, end, p))
            .min_by(|a, b| dist(end, a.2).total_cmp(&dist(end, b.2)))
            .map(|(hop, t, _)| (hop, t))
    }
}

/// An undirected graph over points, edges weighted by length.
struct Graph {
    points: Vec<Vec3>,
    links: Vec<Vec<usize>>,
}

impl Graph {
    fn new(points: Vec<Vec3>) -> Self {
        let links = vec![Vec::new(); points.len()];
        Self { points, links }
    }

    fn add(&mut self, p: Vec3) -> usize {
        self.points.push(p);
        self.links.push(Vec::new());
        self.points.len() - 1
    }

    fn link(&mut self, a: usize, b: usize) {
        self.links[a].push(b);
        self.links[b].push(a);
    }

    /// Dijkstra's shortest path's points, `from` to `to`.
    fn shortest(&self, from: usize, to: usize) -> Option<Vec<Vec3>> {
        let n = self.points.len();
        let (mut cost, mut prev, mut done) =
            (vec![f64::INFINITY; n], vec![usize::MAX; n], vec![false; n]);
        cost[from] = 0.0;
        loop {
            let u = (0..n)
                .filter(|&i| !done[i] && cost[i].is_finite())
                .min_by(|&a, &b| cost[a].total_cmp(&cost[b]))?;
            if u == to {
                break;
            }
            done[u] = true;
            for &v in &self.links[u] {
                let c = cost[u] + dist(self.points[u], self.points[v]);
                if c < cost[v] {
                    cost[v] = c;
                    prev[v] = u;
                }
            }
        }
        let mut out = vec![self.points[to]];
        let mut at = to;
        while at != from {
            at = prev[at];
            out.push(self.points[at]);
        }
        out.reverse();
        Some(out)
    }
}

/// The path without repeated points or points in the middle of a straight run.
fn simplified(path: &[Vec3]) -> Vec<Vec3> {
    let mut out: Vec<Vec3> = Vec::new();
    for &p in path {
        if out.last().is_some_and(|&q| dist(p, q) < 1e-9) {
            continue;
        }
        if out.len() >= 2 {
            let (a, b) = (out[out.len() - 2], out[out.len() - 1]);
            if (dist(a, b) + dist(b, p) - dist(a, p)).abs() < 1e-9 {
                out.pop();
            }
        }
        out.push(p);
    }
    out
}
