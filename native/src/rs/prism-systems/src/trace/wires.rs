//! Where a harness's wires lead from each of its cavities: other cavities, a loose end, or a
//! part in the harness that the trace stops at.

use super::graph::{ConnectionRef, LevelConnection, LevelEnd};
use crate::derive::point;
use crate::harness::{EndKind, Land, NodeKind, WireEnd, designator};
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};

#[derive(Clone, Debug, Deserialize)]
pub(super) struct LevelHarness {
    pub id: String,
    name: String,
    #[serde(default)]
    links: Vec<String>,
    #[serde(default)]
    ends: Vec<HarnessEnd>,
    #[serde(default)]
    nodes: Vec<HarnessNode>,
    #[serde(default)]
    wires: Vec<HarnessWire>,
}

#[derive(Clone, Debug, Deserialize)]
struct HarnessEnd {
    id: String,
    #[serde(default)]
    kind: EndKind,
    #[serde(default)]
    label: Option<String>,
    #[serde(default)]
    occ: Option<String>,
    #[serde(default)]
    conn: Option<String>,
    #[serde(default)]
    mate: Option<String>,
}

#[derive(Clone, Debug, Deserialize)]
struct HarnessNode {
    id: String,
    kind: NodeKind,
    #[serde(default)]
    value: Option<String>,
}

#[derive(Clone, Debug, Deserialize)]
struct HarnessWire {
    id: String,
    a: WireEnd,
    b: WireEnd,
}

/// The harness a net crosses, and what it crosses there.
#[derive(Clone, Debug, Serialize, PartialEq, Eq)]
pub struct HarnessRef {
    pub id: String,
    pub name: String,
    /// The wires' designators, in the order met.
    pub wires: Vec<String>,
    /// The resistors and diodes gone through.
    pub parts: Vec<String>,
}

/// A cavity of a harness end, as `(occurrence, connector, cavity)`.
pub(super) type Place = (String, String, String);

/// A resistor or diode on a wire.
#[derive(Clone)]
pub(super) struct HarnessPart {
    /// What `through` takes to go on.
    pub id: String,
    pub reference: String,
    pub value: Option<String>,
    /// The harness's name.
    pub harness: String,
    /// The first cavity on its other side.
    pub far: Option<Place>,
}

/// Everything one cavity's wires lead to.
#[derive(Default)]
pub(super) struct Lead {
    pub cavities: Vec<(Place, ConnectionRef)>,
    pub parts: Vec<HarnessPart>,
    /// Terminals, leads and landings, by the names a reader knows.
    pub loose: Vec<String>,
}

/// What a walk along the wires met: each point with the wires and parts on the way to it.
struct Met {
    point: String,
    wires: Vec<String>,
    parts: Vec<String>,
}

pub(super) struct Wiring<'a> {
    harness: &'a LevelHarness,
    path: &'a str,
    /// Point → each wire on it, and the point at that wire's other end.
    runs: HashMap<String, Vec<(&'a str, String)>>,
    places: HashMap<String, Place>,
    loose: HashMap<String, String>,
}

impl<'a> Wiring<'a> {
    pub fn new(harness: &'a LevelHarness, path: &'a str) -> Self {
        let mut wiring = Self {
            harness,
            path,
            runs: HashMap::new(),
            places: HashMap::new(),
            loose: HashMap::new(),
        };
        let end = |id: &str| harness.ends.iter().find(|e| e.id == id);
        for wire in &harness.wires {
            let points = [("a", &wire.a), ("b", &wire.b)].map(|(side, at)| {
                let kind = end(&at.at).map(|e| (e.kind, e.mate.as_deref()));
                let found = point(kind, &wire.id, side, at);
                if let Some(e) = end(&at.at) {
                    let place = e.occ.clone().zip(e.conn.clone()).zip(at.cavity.clone());
                    if let Some(((occ, conn), cavity)) = place {
                        wiring.places.insert(found.clone(), (occ, conn, cavity));
                    } else if e.kind != EndKind::Inline || at.land == Some(Land::Open) {
                        let name = e.label.clone().unwrap_or_else(|| designator(&e.id));
                        wiring.loose.insert(found.clone(), name);
                    }
                }
                found
            });
            let [a, b] = points;
            let run = |to: &str| (wire.id.as_str(), to.to_owned());
            wiring.runs.entry(a.clone()).or_default().push(run(&b));
            wiring.runs.entry(b).or_default().push(run(&a));
        }
        wiring
    }

    /// The part's id for `through`, and the point on its other side.
    fn across(&self, point: &str) -> Option<(&'a HarnessNode, String, String)> {
        let (at, side) = point.split_once('/')?;
        let node = self.harness.nodes.iter().find(|n| n.id == at)?;
        let other = node.kind.sides().iter().find(|s| **s != side)?;
        let within = if self.path.is_empty() {
            String::new()
        } else {
            format!("{}/", self.path)
        };
        let id = format!("{within}{}/{at}", self.harness.id);
        Some((node, id, format!("{at}/{other}")))
    }

    /// Walk from `start` along the wires, stopping at cavities, and at parts not in `through`.
    fn walk(&self, start: &str, through: &HashSet<&str>) -> Vec<Met> {
        let mut seen: HashSet<String> = HashSet::from([start.to_owned()]);
        let mut met = vec![Met {
            point: start.to_owned(),
            wires: Vec::new(),
            parts: Vec::new(),
        }];
        let mut at = 0;
        while at < met.len() {
            let (here, wires, parts) = (
                met[at].point.clone(),
                met[at].wires.clone(),
                met[at].parts.clone(),
            );
            at += 1;
            if at > 1 && self.places.contains_key(&here) {
                continue;
            }
            for (wire, next) in self.runs.get(&here).into_iter().flatten() {
                if seen.insert(next.clone()) {
                    let mut wires = wires.clone();
                    wires.push(designator(wire));
                    met.push(Met {
                        point: next.clone(),
                        wires,
                        parts: parts.clone(),
                    });
                }
            }
            if let Some((node, id, other)) = self.across(&here)
                && through.contains(id.as_str())
                && seen.insert(other.clone())
            {
                let mut parts = parts.clone();
                parts.push(designator(&node.id));
                met.push(Met {
                    point: other,
                    wires: wires.clone(),
                    parts,
                });
            }
        }
        met
    }

    /// The link that joins two connectors in this harness, or the harness itself where none
    /// does, such as two boards that meet only at a splice.
    fn reference(
        &self,
        links: &[LevelConnection],
        a: &Place,
        b: &Place,
        met: &Met,
    ) -> ConnectionRef {
        let on = |end: &LevelEnd, place: &Place| end.occ == place.0 && end.conn == place.1;
        let link = links.iter().find(|l| {
            self.harness.links.contains(&l.id)
                && ((on(&l.a, a) && on(&l.b, b)) || (on(&l.a, b) && on(&l.b, a)))
        });
        ConnectionRef {
            id: link.map_or(&self.harness.id, |l| &l.id).clone(),
            kind: link.map_or("harness", |l| l.kind.as_str()).to_owned(),
            path: self.path.to_owned(),
            harness: Some(HarnessRef {
                id: self.harness.id.clone(),
                name: self.harness.name.clone(),
                wires: met.wires.clone(),
                parts: met.parts.clone(),
            }),
        }
    }

    /// Each wired cavity with what its wires lead to.
    pub fn leads(&self, links: &[LevelConnection], through: &HashSet<&str>) -> Vec<(Place, Lead)> {
        let mut starts: Vec<(&String, &Place)> = self.places.iter().collect();
        starts.sort();
        starts
            .into_iter()
            .map(|(start, place)| {
                let mut lead = Lead::default();
                for met in self.walk(start, through).iter().skip(1) {
                    if let Some(far) = self.places.get(&met.point) {
                        let reference = self.reference(links, place, far, met);
                        lead.cavities.push((far.clone(), reference));
                    } else if let Some(name) = self.loose.get(&met.point) {
                        lead.loose.push(name.clone());
                    } else if let Some((node, id, other)) = self.across(&met.point) {
                        // The side a trace comes out of is not a second meeting of the part.
                        if met.parts.last() == Some(&designator(&node.id)) {
                            continue;
                        }
                        let beyond = self.walk(&other, through);
                        lead.parts.push(HarnessPart {
                            id,
                            reference: designator(&node.id),
                            value: node.value.clone(),
                            harness: self.harness.name.clone(),
                            far: beyond
                                .iter()
                                .find_map(|m| self.places.get(&m.point).filter(|p| *p != place))
                                .cloned(),
                        });
                    }
                }
                (place.clone(), lead)
            })
            .collect()
    }
}
