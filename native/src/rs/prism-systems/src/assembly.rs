//! The mechanical team's CAD assembly: which of its parts are things of this system, and what a
//! newer file does to them.
//!
//! The file has no marks of its own, so the document keeps them: a use for each part name, and
//! for each thing taken from it, the part's path and where that part was. Nothing here changes
//! the document: taking a new place is an edit.

use crate::document::Document;
use crate::pose::Pose;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap, HashSet};

/// Places closer than this are the same, mm.
const SAME_MM: f64 = 0.01;
/// Turns closer than this are the same, as `1 - |q·r|`.
const SAME_TURN: f64 = 1e-9;

/// What the parts of one name are taken as.
#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Use {
    Section,
    Board,
    Device,
    Patch,
    /// Only a 3D model.
    Model,
}

#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Assembly {
    /// The stored file's key.
    pub file: String,
    pub name: String,
    /// Part name → its use. A name without one was left out.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub marks: BTreeMap<String, Use>,
}

/// The part something was taken from.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Part {
    pub path: String,
    /// Where the part was when its place was last taken.
    pub at: At,
    /// The stored model of its shape; a body has its own.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub model: Option<String>,
}

/// A [`Pose`] that refuses unknown fields.
#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct At {
    pub translation_mm: [f64; 3],
    pub rotation: [f64; 4],
}

impl At {
    pub fn pose(self) -> Pose {
        Pose {
            translation_mm: self.translation_mm,
            rotation: self.rotation,
        }
    }
}

impl From<Pose> for At {
    fn from(p: Pose) -> Self {
        Self {
            translation_mm: p.translation_mm,
            rotation: p.rotation,
        }
    }
}

/// A part of the file, as [`crate::step`] lists it.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Listed {
    pub path: String,
    pub name: String,
    pub anchor: At,
}

#[derive(Clone, Copy, Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum State {
    Same,
    /// The same path, in another place.
    Moved,
    /// Another path, in the same place.
    Renamed,
    /// One of several alike that have all moved: someone says which.
    Unclear,
    Gone,
}

#[derive(Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Reviewed {
    pub id: String,
    pub state: State,
    /// Its path in this file; none when unclear or gone.
    pub path: Option<String>,
    /// Where the part is now.
    pub at: Option<At>,
    /// Where that puts the thing: moved as its part moved. None for a section.
    pub pose: Option<At>,
    /// The paths it may be, when unclear.
    pub candidates: Vec<String>,
}

#[derive(Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Review {
    /// One per thing taken from the assembly, by id.
    pub parts: Vec<Reviewed>,
    /// Paths of parts whose name has a use, that nothing is taken from.
    pub added: Vec<String>,
}

fn near(a: &At, b: &At) -> bool {
    let turn: f64 = a.rotation.iter().zip(b.rotation).map(|(p, q)| p * q).sum();
    let far = a.translation_mm.iter().zip(b.translation_mm);
    far.into_iter().all(|(p, q)| (p - q).abs() <= SAME_MM) && 1.0 - turn.abs() <= SAME_TURN
}

/// A path without its last sibling number: what several alike share.
fn alike(path: &str) -> &str {
    match path.rsplit_once('[') {
        Some((head, tail))
            if tail
                .strip_suffix(']')
                .is_some_and(|n| n.bytes().all(|b| b.is_ascii_digit())) =>
        {
            head
        }
        _ => path,
    }
}

fn leaf(path: &str) -> &str {
    alike(path.rsplit('/').next().unwrap_or(path))
}

/// The one way `things` can all have moved by the same amount onto parts of `free`; none when
/// there is no such way, or more than one.
fn together<'a>(
    things: &[(&'a str, &Part)],
    free: &[&'a Listed],
) -> Option<Vec<(&'a str, &'a Listed)>> {
    let (_, first) = things.first().filter(|_| things.len() > 1)?;
    // By where they are along X, as a file can hold thousands of one screw.
    let x = |l: &Listed| l.anchor.translation_mm[0];
    let mut along: Vec<(usize, &Listed)> = free.iter().copied().enumerate().collect();
    along.sort_by(|(_, a), (_, b)| x(a).total_cmp(&x(b)));
    let mut ways = free.iter().filter_map(|start| {
        let by = start.anchor.pose().then(&first.at.pose().inverse());
        let mut way: Vec<(&str, &Listed)> = Vec::with_capacity(things.len());
        let mut taken: Vec<usize> = Vec::with_capacity(things.len());
        for (id, part) in things {
            let there = At::from(by.then(&part.at.pose()));
            let least = there.translation_mm[0] - 2.0 * SAME_MM;
            let from = along.partition_point(|(_, l)| x(l) < least);
            let (n, l) = along[from..]
                .iter()
                .take_while(|(_, l)| x(l) <= least + 4.0 * SAME_MM)
                .filter(|(n, l)| near(&l.anchor, &there) && !taken.contains(n))
                .min_by_key(|(n, _)| *n)?;
            taken.push(*n);
            way.push((id, l));
        }
        Some(way)
    });
    let only = ways.next()?;
    ways.next().is_none().then_some(only)
}

/// The file's parts, and which of them the things taken from an earlier file have become.
struct Matching<'a> {
    document: &'a Document,
    listed: &'a [Listed],
    by_path: HashMap<&'a str, &'a Listed>,
    groups: HashMap<&'a str, Vec<&'a Listed>>,
    found: BTreeMap<&'a str, (State, Option<&'a Listed>)>,
    taken: HashSet<&'a str>,
}

impl<'a> Matching<'a> {
    fn new(document: &'a Document, listed: &'a [Listed]) -> Self {
        let mut groups: HashMap<&str, Vec<&Listed>> = HashMap::new();
        for l in listed {
            groups.entry(alike(&l.path)).or_default().push(l);
        }
        Self {
            document,
            listed,
            by_path: listed.iter().map(|l| (l.path.as_str(), l)).collect(),
            groups,
            found: BTreeMap::new(),
            taken: HashSet::new(),
        }
    }

    fn take(&mut self, id: &'a str, state: State, l: &'a Listed) {
        self.taken.insert(&l.path);
        self.found.insert(id, (state, Some(l)));
    }

    /// The parts called and held as `path` is that nothing has become yet.
    fn free(&self, path: &str) -> Vec<&'a Listed> {
        let kin = self.groups.get(alike(path)).into_iter().flatten().copied();
        kin.filter(|l| !self.taken.contains(l.path.as_str()))
            .collect()
    }

    fn left(&self) -> Vec<(&'a str, &'a Part)> {
        let parts = self.document.assembly_parts.iter();
        parts
            .filter(|(id, _)| !self.found.contains_key(id.as_str()))
            .map(|(id, part)| (id.as_str(), part))
            .collect()
    }

    /// What has not moved comes first: a file may number several alike differently.
    fn still(&mut self) {
        for (id, part) in self.left() {
            let own = self.by_path.get(part.path.as_str()).copied();
            let own = own.filter(|l| !self.taken.contains(l.path.as_str()));
            let here = own
                .into_iter()
                .chain(self.free(&part.path))
                .find(|l| near(&l.anchor, &part.at));
            if let Some(l) = here {
                self.take(id, State::Same, l);
            }
        }
    }

    /// Several alike that moved together, as with the deck that holds them, kept their arrangement.
    fn carried(&mut self) {
        let mut lost: BTreeMap<&str, Vec<(&str, &Part)>> = BTreeMap::new();
        for (id, part) in self.left() {
            lost.entry(alike(&part.path)).or_default().push((id, part));
        }
        for (stem, things) in &lost {
            for (id, l) in together(things, &self.free(stem)).unwrap_or_default() {
                self.take(id, State::Moved, l);
            }
        }
    }

    /// Alone of its kind it has moved; of several, nobody can tell which it is.
    fn moved(&mut self) {
        let left = self.left();
        let mut wanting: HashMap<&str, usize> = HashMap::new();
        for (_, part) in &left {
            *wanting.entry(alike(&part.path)).or_default() += 1;
        }
        let mut now = Vec::new();
        for (id, part) in left {
            match (
                self.free(&part.path)[..].as_ref(),
                wanting[alike(&part.path)],
            ) {
                ([], _) => {}
                ([only], 1) => now.push((id, State::Moved, Some(*only))),
                _ => now.push((id, State::Unclear, None)),
            }
        }
        for (id, state, l) in now {
            self.taken.extend(l.map(|l| l.path.as_str()));
            self.found.insert(id, (state, l));
        }
    }

    /// Under another name, but where it was. An assembly is where its first part is, so one place
    /// can be a part and what holds it: the outermost is the whole.
    fn renamed(&mut self) {
        for (id, part) in self.left() {
            let there: Vec<&Listed> = self
                .listed
                .iter()
                .filter(|l| near(&l.anchor, &part.at) && !self.taken.contains(l.path.as_str()))
                .collect();
            let mut named = there.iter().filter(|l| leaf(&l.path) == leaf(&part.path));
            let outer = there.iter().min_by_key(|l| l.path.matches('/').count());
            let whole = outer.filter(|o| {
                let inside = format!("{}/", o.path);
                let mut all = there.iter();
                all.all(|l| l.path == o.path || l.path.starts_with(&inside))
            });
            let one = named.next().filter(|_| named.next().is_none()).or(whole);
            match one {
                Some(l) => self.take(id, State::Renamed, l),
                None => {
                    self.found.insert(id, (State::Gone, None));
                }
            }
        }
    }

    fn reviewed(&self, id: &str, state: State, l: Option<&Listed>) -> Reviewed {
        let part = &self.document.assembly_parts[id];
        let pose = l.zip(self.document.poses.get(id)).and_then(|(l, own)| {
            let by = l.anchor.pose().then(&part.at.pose().inverse());
            by.then(&own.pose).canonical(f64::MAX).map(At::from)
        });
        let candidates = match state {
            State::Unclear => self.free(&part.path),
            _ => Vec::new(),
        };
        Reviewed {
            id: id.to_owned(),
            state,
            path: l.map(|l| l.path.clone()),
            at: l.map(|l| l.anchor),
            pose,
            candidates: candidates.iter().map(|l| l.path.clone()).collect(),
        }
    }

    /// The parts whose name has a use, that nothing has become and nothing that has become one holds.
    fn added(&self, parts: &[Reviewed]) -> Vec<String> {
        let Some(assembly) = &self.document.assembly else {
            return Vec::new();
        };
        let used: HashSet<&str> = parts
            .iter()
            .flat_map(|p| p.path.iter().chain(&p.candidates))
            .map(String::as_str)
            .collect();
        let a_whole = |path: &str| {
            let part = self.by_path.get(path);
            part.is_some_and(|l| assembly.marks.get(&l.name) != Some(&Use::Section))
        };
        let marked = |path: &str| {
            let part = self.by_path.get(path);
            part.is_some_and(|l| assembly.marks.contains_key(&l.name))
        };
        let within = |path: &str| {
            let mut holders = path.match_indices('/').map(|(i, _)| &path[..i]);
            holders.any(|h| a_whole(h) && (used.contains(h) || marked(h)))
        };
        let free = self.listed.iter().filter(|l| {
            assembly.marks.contains_key(&l.name)
                && !used.contains(l.path.as_str())
                && !within(&l.path)
        });
        free.map(|l| l.path.clone()).collect()
    }
}

/// What the file's parts mean for the things taken from an earlier one.
pub fn review(document: &Document, listed: &[Listed]) -> Review {
    let mut m = Matching::new(document, listed);
    m.still();
    m.carried();
    m.moved();
    m.renamed();
    let parts: Vec<Reviewed> = m
        .found
        .iter()
        .map(|(id, (state, l))| m.reviewed(id, *state, *l))
        .collect();
    let added = m.added(&parts);
    Review { parts, added }
}
