//! Where the harnesses' wires lead from each cavity: other cavities, a loose end, or a part in
//! a harness that the trace stops at. A patch connector is passed: it joins what is on its
//! two halves.

use super::graph::{ConnectionRef, LevelConnection, LevelEnd};
use crate::derive::{EndOut, HarnessOut, NodeOut, WireOut, point};
use crate::harness::{EndKind, Land, NodeKind, WireEnd, designator};
use crate::out::PatchOut;
use crate::patch::Stretch;
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};

#[derive(Clone, Debug, Deserialize)]
pub(super) struct LevelHarness {
    pub id: String,
    name: String,
    #[serde(default)]
    links: Vec<LevelStretch>,
    #[serde(default)]
    ends: Vec<HarnessEnd>,
    #[serde(default)]
    nodes: Vec<HarnessNode>,
    #[serde(default)]
    wires: Vec<HarnessWire>,
}

#[derive(Clone, Debug, Deserialize)]
struct LevelStretch {
    link: String,
}

/// A patch connector, as its name.
#[derive(Clone, Debug, Deserialize)]
pub(super) struct LevelPatch {
    id: String,
    name: String,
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
    patch: Option<String>,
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
    #[serde(default)]
    label: Option<String>,
    #[serde(default)]
    markers: Vec<String>,
    a: WireEnd,
    b: WireEnd,
}

impl From<HarnessOut> for LevelHarness {
    fn from(harness: HarnessOut) -> Self {
        let stretch = |stretch: Stretch| LevelStretch { link: stretch.link };
        let end = |EndOut { item, .. }: EndOut| HarnessEnd {
            id: item.id,
            kind: item.kind,
            label: item.label,
            occ: item.occ,
            conn: item.conn,
            patch: item.patch,
        };
        let node = |NodeOut { item, .. }: NodeOut| HarnessNode {
            id: item.id,
            kind: item.kind,
            value: item.value,
        };
        let wire = |WireOut { item, .. }: WireOut| HarnessWire {
            id: item.id,
            label: item.label,
            markers: item.markers,
            a: item.a,
            b: item.b,
        };
        Self {
            id: harness.id,
            name: harness.name,
            links: harness.links.into_iter().map(stretch).collect(),
            ends: harness.ends.into_iter().map(end).collect(),
            nodes: harness.nodes.into_iter().map(node).collect(),
            wires: harness.wires.into_iter().map(wire).collect(),
        }
    }
}

impl From<PatchOut> for LevelPatch {
    fn from(patch: PatchOut) -> Self {
        Self {
            id: patch.id,
            name: patch.name,
        }
    }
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

/// A wire, or a pin of a patch connector: something a person at the bench reads a number off.
pub(super) struct Item {
    /// `harness/wire`, or `patch/pin`.
    pub id: String,
    /// `H1-W7`, or `PC1 12`.
    pub label: String,
    /// What else it answers to, whole: its number alone, or what is written on it.
    pub also: Vec<String>,
    /// The harness's name.
    pub harness: Option<String>,
    /// The first cavity its net comes to.
    pub place: Place,
}

/// What a walk along the wires met: each point with what was crossed on the way to it.
struct Met {
    point: String,
    harnesses: Vec<HarnessRef>,
    patches: Vec<String>,
}

/// `crossed` with one more wire or part of `harness`.
fn onward(
    crossed: &[HarnessRef],
    harness: &LevelHarness,
    add: impl Fn(&mut HarnessRef),
) -> Vec<HarnessRef> {
    let mut crossed = crossed.to_vec();
    let at = crossed
        .iter()
        .position(|h| h.id == harness.id)
        .unwrap_or_else(|| {
            crossed.push(HarnessRef {
                id: harness.id.clone(),
                name: harness.name.clone(),
                wires: Vec::new(),
                parts: Vec::new(),
            });
            crossed.len() - 1
        });
    add(&mut crossed[at]);
    crossed
}

/// A wire on a point: the harness it is in, its id, and the point at its other end.
type Run<'a> = (&'a LevelHarness, &'a str, String);

/// The wires of every harness of one system.
pub(super) struct Wiring<'a> {
    harnesses: &'a [LevelHarness],
    patches: &'a [LevelPatch],
    path: &'a str,
    runs: HashMap<String, Vec<Run<'a>>>,
    places: HashMap<String, Place>,
    loose: HashMap<String, String>,
    /// The two points of each wire, by harness and wire.
    ends: HashMap<(&'a str, &'a str), [String; 2]>,
}

impl<'a> Wiring<'a> {
    pub fn new(harnesses: &'a [LevelHarness], patches: &'a [LevelPatch], path: &'a str) -> Self {
        let mut wiring = Self {
            harnesses,
            patches,
            path,
            runs: HashMap::new(),
            places: HashMap::new(),
            loose: HashMap::new(),
            ends: HashMap::new(),
        };
        for harness in harnesses {
            let end = |id: &str| harness.ends.iter().find(|e| e.id == id);
            for wire in &harness.wires {
                let points = [("a", &wire.a), ("b", &wire.b)].map(|(side, at)| {
                    let kind = end(&at.at).map(|e| (e.kind, e.patch.as_deref()));
                    let found = point(&harness.id, kind, &wire.id, side, at);
                    if let Some(e) = end(&at.at) {
                        let place = e.occ.clone().zip(e.conn.clone()).zip(at.cavity.clone());
                        if let Some(((occ, conn), cavity)) = place {
                            wiring.places.insert(found.clone(), (occ, conn, cavity));
                        } else if e.kind != EndKind::Patch || at.land == Some(Land::Open) {
                            let name = e.label.clone().unwrap_or_else(|| designator(&e.id));
                            wiring.loose.insert(found.clone(), name);
                        }
                    }
                    found
                });
                let key = (harness.id.as_str(), wire.id.as_str());
                wiring.ends.insert(key, points.clone());
                let [a, b] = points;
                let run = |to: &str| (harness, wire.id.as_str(), to.to_owned());
                wiring.runs.entry(a.clone()).or_default().push(run(&b));
                wiring.runs.entry(b).or_default().push(run(&a));
            }
        }
        wiring
    }

    /// The patch connector a point is on.
    fn patch(&self, point: &str) -> Option<&'a LevelPatch> {
        let (at, _) = point.split_once('/')?;
        self.patches.iter().find(|p| p.id == at)
    }

    /// `PC1 12`, for a point on a patch connector.
    fn patch_pin(&self, point: &str) -> Option<String> {
        let (_, pin) = point.split_once('/')?;
        let pin = pin.trim_start_matches('/');
        Some(format!("{} {pin}", self.patch(point)?.name))
    }

    /// Every wire and wired patch connector pin whose net comes to a connector.
    pub fn items(&self) -> Vec<Item> {
        let mut starts: Vec<(&String, &Place)> = self.places.iter().collect();
        starts.sort();
        let mut near: HashMap<String, &Place> = HashMap::new();
        for (start, place) in starts {
            for met in self.walk(start, &HashSet::new()) {
                if !self.places.contains_key(&met.point) || met.point == *start {
                    near.entry(met.point).or_insert(place);
                }
            }
        }
        let mut items: Vec<Item> = Vec::new();
        for harness in self.harnesses {
            for wire in &harness.wires {
                let Some(place) = self.ends[&(harness.id.as_str(), wire.id.as_str())]
                    .iter()
                    .find_map(|p| near.get(p))
                else {
                    continue;
                };
                let code = designator(&wire.id);
                let also = [code.clone(), format!("{} {code}", harness.name)];
                let written = wire.label.iter().chain(&wire.markers).cloned();
                items.push(Item {
                    id: format!("{}/{}", harness.id, wire.id),
                    label: format!("{}-{code}", designator(&harness.id)),
                    also: also.into_iter().chain(written).collect(),
                    harness: Some(harness.name.clone()),
                    place: (*place).clone(),
                });
            }
        }
        let mut points: Vec<&String> = self.runs.keys().collect();
        points.sort();
        for point in points {
            if let (Some(label), Some(place)) = (self.patch_pin(point), near.get(point)) {
                items.push(Item {
                    id: point.clone(),
                    label,
                    also: Vec::new(),
                    harness: None,
                    place: (*place).clone(),
                });
            }
        }
        items
    }

    /// The part a point is a side of, its harness, its id for `through`, and the point on its
    /// other side.
    fn across(&self, point: &str) -> Option<(&'a LevelHarness, &'a HarnessNode, String, String)> {
        let (inside, rest) = point.split_once('/')?;
        let (at, side) = rest.split_once('/')?;
        let harness = self.harnesses.iter().find(|h| h.id == inside)?;
        let node = harness.nodes.iter().find(|n| n.id == at)?;
        let other = node.kind.sides().iter().find(|s| **s != side)?;
        let within = if self.path.is_empty() {
            String::new()
        } else {
            format!("{}/", self.path)
        };
        Some((
            harness,
            node,
            format!("{within}{inside}/{at}"),
            format!("{inside}/{at}/{other}"),
        ))
    }

    /// Walk from `start` along the wires, stopping at cavities, and at parts not in `through`.
    fn walk(&self, start: &str, through: &HashSet<&str>) -> Vec<Met> {
        let mut seen: HashSet<String> = HashSet::from([start.to_owned()]);
        let mut met = vec![Met {
            point: start.to_owned(),
            harnesses: Vec::new(),
            patches: Vec::new(),
        }];
        let mut at = 0;
        while at < met.len() {
            let (here, crossed, patches) = (
                met[at].point.clone(),
                met[at].harnesses.clone(),
                met[at].patches.clone(),
            );
            at += 1;
            if at > 1 && self.places.contains_key(&here) {
                continue;
            }
            for (harness, wire, next) in self.runs.get(&here).into_iter().flatten() {
                if seen.insert(next.clone()) {
                    let mut patches = patches.clone();
                    patches.extend(self.patch_pin(next));
                    met.push(Met {
                        point: next.clone(),
                        harnesses: onward(&crossed, harness, |h| h.wires.push(designator(wire))),
                        patches,
                    });
                }
            }
            if let Some((harness, node, id, other)) = self.across(&here)
                && through.contains(id.as_str())
                && seen.insert(other.clone())
            {
                met.push(Met {
                    point: other,
                    harnesses: onward(&crossed, harness, |h| h.parts.push(designator(&node.id))),
                    patches,
                });
            }
        }
        met
    }

    /// The link that joins two connectors along these harnesses, or the first harness itself
    /// where none does, such as two boards that meet only at a splice.
    fn reference(
        &self,
        links: &[LevelConnection],
        a: &Place,
        b: &Place,
        met: &Met,
    ) -> ConnectionRef {
        let on = |end: &LevelEnd, place: &Place| end.occ == place.0 && end.conn == place.1;
        let carried = |id: &str| {
            let crossed = |h: &&LevelHarness| met.harnesses.iter().any(|m| m.id == h.id);
            let mut harnesses = self.harnesses.iter().filter(crossed);
            harnesses.any(|h| h.links.iter().any(|s| s.link == id))
        };
        let link = links.iter().find(|l| {
            ((on(&l.a, a) && on(&l.b, b)) || (on(&l.a, b) && on(&l.b, a))) && carried(&l.id)
        });
        let first = met.harnesses.first().map(|h| h.id.clone());
        ConnectionRef {
            id: link.map_or_else(|| first.unwrap_or_default(), |l| l.id.clone()),
            kind: link.map_or("harness", |l| l.kind.as_str()).to_owned(),
            path: self.path.to_owned(),
            harnesses: met.harnesses.clone(),
            patches: met.patches.clone(),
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
                        // Another harness's wire on the same pin leads back here.
                        if far != place {
                            let reference = self.reference(links, place, far, met);
                            lead.cavities.push((far.clone(), reference));
                        }
                    } else if let Some(name) = self.loose.get(&met.point) {
                        lead.loose.push(name.clone());
                    } else if let Some((harness, node, id, other)) = self.across(&met.point) {
                        // The side a trace comes out of is not a second meeting of the part.
                        let last = met.harnesses.last().and_then(|h| h.parts.last());
                        if last == Some(&designator(&node.id)) {
                            continue;
                        }
                        let beyond = self.walk(&other, through);
                        lead.parts.push(HarnessPart {
                            id,
                            reference: designator(&node.id),
                            value: node.value.clone(),
                            harness: harness.name.clone(),
                            far: beyond
                                .iter()
                                .find_map(|m| self.places.get(&m.point).filter(|p| *p != place))
                                .cloned(),
                        });
                    } else if let Some(patch) = self.patch(&met.point)
                        && self.runs.get(&met.point).is_none_or(|r| r.len() < 2)
                    {
                        // Nothing is wired on its other half.
                        lead.loose.push(patch.name.clone());
                    }
                }
                (place.clone(), lead)
            })
            .collect()
    }
}
