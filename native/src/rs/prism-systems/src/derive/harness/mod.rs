//! Harnesses: which pins their wires join, what each cavity takes, how long each wire is,
//! what to buy, and the findings.

mod bom;
mod bought;
mod checks;
mod clear;
mod continuity;
mod fit;
mod lengths;
mod out;
mod parts;
mod ratings;
mod runs;
mod section;
mod size;

pub(crate) use bom::system as system_bom;
pub use out::{
    BomItem, BomLine, BomUse, BundleOut, CableOut, Continuity, EndOut, EndPin, HarnessOut,
    NetCheck, NodeOut, PartCheck, ProposedWire, SystemBomLine, TestPoint, WireOut,
};

pub(super) use checks::check_runs;
pub(super) use clear::Solid;
pub(super) use runs::run;
pub(super) use section::Packings;

use super::findings::Findings;
use super::mates::name_pairs;
use super::nets::{Union, net_nodes};
use super::{Context, is_reserved, node};
use crate::connector::{Connector, Pin};
use crate::harness::{
    EndKind, Fitting, Harness, HarnessEnd, Land, NodeKind, Note, Picture, Wire, WireEnd, designator,
};
use crate::out::Net;
use crate::patch::Patch;
use crate::sources::HarnessFacts;
use crate::text::{connected, short, spelt};
use bought::Bought;
use size::Size;
use std::collections::{BTreeMap, HashMap, HashSet};

/// Marks a point that is on no board, so that no net shows it.
pub(super) const VIRTUAL: char = '~';

/// Where a wire's end is among all the harnesses: a cavity, a splice, a side of a part, or a
/// pin of a patch connector, which is one point for both halves. Two wire ends at one point
/// touch. `kind` is the harness end's kind and patch connector, or None at a node.
pub(crate) fn point(
    harness: &str,
    kind: Option<(EndKind, Option<&str>)>,
    wire: &str,
    side: &str,
    end: &WireEnd,
) -> String {
    let at = match (end.land, kind) {
        (Some(Land::Open), _) | (_, Some((EndKind::Lead, _))) => {
            return format!("{harness}/{wire}/{side}");
        }
        (_, Some((_, Some(patch)))) => patch.to_owned(),
        _ => format!("{harness}/{}", end.at),
    };
    if end.land == Some(Land::Backshell) {
        return format!("{at}//shell");
    }
    match &end.cavity {
        Some(cavity) => format!("{at}/{cavity}"),
        None => at,
    }
}

/// The point a cavity of a harness's end is.
pub(super) fn point_at(harness: &Harness, end: &str, cavity: &str) -> String {
    match harness.end(end).and_then(|e| e.patch.as_deref()) {
        Some(patch) => format!("{patch}/{cavity}"),
        None => format!("{}/{end}/{cavity}", harness.id),
    }
}

/// The two points a wire joins.
fn points(harness: &Harness, wire: &Wire) -> [String; 2] {
    [("a", &wire.a), ("b", &wire.b)].map(|(side, end)| {
        let kind = harness.end(&end.at).map(|e| (e.kind, e.patch.as_deref()));
        point(&harness.id, kind, &wire.id, side, end)
    })
}

/// What the wires of all the harnesses join, point by point.
pub(super) fn wiring(cx: &Context<'_>) -> Union {
    let mut union = Union::default();
    for harness in &cx.document.harnesses {
        for wire in &harness.wires {
            let [a, b] = points(harness, wire);
            union.union(&a, &b);
        }
        // A link's pins are joined through a fuse, though its sides are two nets.
        for fuse in harness.nodes.iter().filter(|n| n.kind == NodeKind::Fuse) {
            let sides = NodeKind::Fuse.sides();
            let [a, b] = [0, 1].map(|i| format!("{}/{}/{}", harness.id, fuse.id, sides[i]));
            union.union(&a, &b);
        }
    }
    union
}

/// One harness while it is worked out.
pub(super) struct Work<'a> {
    pub cx: &'a Context<'a>,
    pub harness: &'a Harness,
    bought: Bought<'a>,
}

impl<'a> Work<'a> {
    fn new(cx: &'a Context<'a>, harness: &'a Harness) -> Self {
        let bought = Bought::of(cx, harness);
        Self {
            cx,
            harness,
            bought,
        }
    }

    /// The board or device connector an end mates, when it can be read.
    pub fn connector(&self, end: &HarnessEnd) -> Option<&'a Connector> {
        self.cx.connector(end.occ.as_deref()?, end.conn.as_deref()?)
    }

    /// The patch connector an end mates a half of.
    pub fn patch(&self, end: &HarnessEnd) -> Option<&'a Patch> {
        self.cx.document.patch(end.patch.as_deref()?)
    }

    pub fn pin(&self, end: &WireEnd) -> Option<&'a Pin> {
        self.connector(self.harness.end(&end.at)?)?
            .pin(end.cavity.as_deref()?)
    }

    /// The end as a reader knows it: `RADIO J4`, its label, or its designator.
    pub fn end_name(&self, end: &HarnessEnd) -> String {
        match (&end.occ, &end.conn) {
            (Some(occ), Some(conn)) => format!("{} {conn}", self.cx.name(occ)),
            _ => match self.patch(end) {
                Some(patch) => patch.name.clone(),
                None => end.label.clone().unwrap_or_else(|| designator(&end.id)),
            },
        }
    }

    /// The system's nodes for a wire's ends: the pin's, or a point only this harness has.
    fn system_nodes(&self, wire: &Wire) -> [String; 2] {
        let [a, b] = points(self.harness, wire);
        [(&wire.a, a), (&wire.b, b)].map(|(end, point)| {
            let real = self.harness.end(&end.at).and_then(|e| {
                let pin = self.pin(end)?;
                Some(node(e.occ.as_deref()?, e.conn.as_deref()?, pin))
            });
            real.unwrap_or_else(|| format!("{VIRTUAL}{point}"))
        })
    }

    /// What a cable's part says of its cores; its shield is no core.
    fn core_size(&self, wire: &Wire) -> Option<Size> {
        let id = wire.cable.as_ref().filter(|_| !wire.is_shield())?;
        let cable = self.harness.cables.iter().find(|c| c.id == *id)?;
        size::only(self.cx.catalog.facts(cable.part.as_deref()?))
    }

    /// Its conductor: typed, else what its part is made in, else the harness's.
    pub fn size(&self, wire: &Wire) -> Option<Size> {
        let defaults = &self.harness.defaults;
        let typed = Size::typed(wire.awg, wire.mm2);
        if wire.is_shield() {
            // A braid is no wire of the harness's size.
            return typed;
        }
        typed
            .or_else(|| self.bought.from(wire)?.size())
            .or_else(|| size::only(self.cx.catalog.facts(self.cut_from(wire)?)))
            .or_else(|| self.core_size(wire))
            .or_else(|| Size::typed(defaults.awg, defaults.mm2))
    }

    /// None for one that is bought in a connector or cable.
    pub fn cut_from<'b>(&'b self, wire: &'b Wire) -> Option<&'b str> {
        if self.bought.from(wire).is_some() {
            return None;
        }
        wire.part.as_deref().or_else(|| {
            self.harness
                .defaults
                .part
                .as_deref()
                .filter(|_| wire.cable.is_none())
        })
    }

    /// The part whose insulation it is in: its cable's for a core, else its own. Its shield has none.
    fn rated<'b>(&'b self, wire: &'b Wire) -> Option<(&'b str, &'b HarnessFacts)> {
        if wire.is_shield() {
            return None;
        }
        let cable = wire.cable.as_deref().and_then(|id| self.harness.cable(id));
        let mpn = cable
            .and_then(|c| c.part.as_deref())
            .or_else(|| self.bought.from(wire)?.part)
            .or_else(|| self.cut_from(wire))?;
        Some((mpn, self.cx.catalog.facts(mpn)?))
    }

    /// Over its insulation: typed, else its part's, else the harness's.
    pub fn diameter(&self, wire: &Wire) -> Option<f64> {
        let of = |mpn: &str| self.cx.catalog.facts(mpn)?.od_mm;
        wire.od_mm
            .or_else(|| self.cut_from(wire).and_then(of))
            .or_else(|| {
                self.bought
                    .from(wire)
                    .filter(|f| !f.whole)?
                    .part
                    .and_then(of)
            })
            .or(self.harness.defaults.od_mm)
    }
}

/// Join the nets the harnesses' wires connect.
pub(super) fn join(cx: &Context<'_>, union: &mut Union) {
    for harness in &cx.document.harnesses {
        let work = Work::new(cx, harness);
        for wire in &harness.wires {
            let [a, b] = work.system_nodes(wire);
            union.union(&a, &b);
        }
    }
}

/// What is at one potential while every fuse holds: `union` with the sides of each joined.
pub(super) fn through_fuses(cx: &Context<'_>, union: &Union) -> Union {
    let mut fused = union.clone();
    for harness in &cx.document.harnesses {
        for fuse in harness.nodes.iter().filter(|n| n.kind == NodeKind::Fuse) {
            let sides = NodeKind::Fuse.sides();
            let side = |i: usize| format!("{VIRTUAL}{}/{}/{}", harness.id, fuse.id, sides[i]);
            fused.union(&side(0), &side(1));
        }
    }
    fused
}

/// Which harness ends share a connector or a patch half, and which of them brings its housing.
/// Both are named as [`HarnessEnd::place`] does.
pub(super) struct Shared<'a> {
    /// `(occ, conn, cavity)` → the harnesses with a wire on it, in document order. A harness only for
    /// testing is not one: it is unplugged before the others go on.
    pub cavities: BTreeMap<(&'a str, &'a str, &'a str), Vec<&'a str>>,
    /// `(occ, conn)` → the harness that brings the housing, its fittings and its plugs.
    owner: HashMap<(&'a str, &'a str), &'a str>,
    /// `(occ, conn)` → the harness that brings the backshell, and its end there: the one with the
    /// housing, or the first that has one while that has none.
    shells: HashMap<(&'a str, &'a str), (&'a str, &'a HarnessEnd)>,
    /// The harnesses only for testing. Each brings its own housings.
    testing: HashSet<&'a str>,
}

/// What a wire goes through behind a housing. A connector has one, whoever shares it.
#[expect(clippy::trivially_copy_pass_by_ref, reason = "a filter passes it so")]
fn is_shell(fitting: &&Fitting) -> bool {
    fitting.kind == "backshell"
}

impl<'a> Shared<'a> {
    /// The end whose backshell is on an end's connector; None for an end that shares nothing.
    fn shell_end(&self, harness: &Harness, end: &HarnessEnd) -> Option<&'a HarnessEnd> {
        if !harness.housed(end) || self.testing.contains(harness.id.as_str()) {
            return None;
        }
        self.shells.get(&end.place()?).map(|(_, end)| *end)
    }

    /// Whether `harness` buys this fitting of one of its ends.
    pub fn brings(&self, harness: &Harness, end: &HarnessEnd, fitting: &Fitting) -> bool {
        let Some(place) = end.place().filter(|_| harness.housed(end)) else {
            return true;
        };
        if is_shell(&fitting) && !self.testing.contains(harness.id.as_str()) {
            return self
                .shells
                .get(&place)
                .is_some_and(|(id, _)| *id == harness.id);
        }
        self.owns(place, &harness.id)
    }

    /// Whether `harness` brings the housing at `place`, with its fittings and its plugs.
    pub fn owns(&self, place: (&str, &str), harness: &str) -> bool {
        self.testing.contains(harness) || self.owner.get(&place) == Some(&harness)
    }

    /// The other harness that brings the housing at `place`.
    fn brought_by(&self, place: (&str, &str), harness: &str) -> Option<&str> {
        let owner = self.owner.get(&place).copied();
        owner.filter(|_| !self.owns(place, harness))
    }
}

/// Whether every link the harness carries is only for testing.
fn for_testing(cx: &Context<'_>, harness: &Harness) -> bool {
    let testing = |id: &str| {
        let mut links = cx.document.connections.iter();
        links.any(|c| c.id == id && c.test_only)
    };
    !harness.links.is_empty() && harness.links.iter().all(|s| testing(&s.link))
}

fn shared<'a>(cx: &Context<'a>) -> Shared<'a> {
    let mut found = Shared {
        cavities: BTreeMap::new(),
        owner: HashMap::new(),
        shells: HashMap::new(),
        testing: HashSet::new(),
    };
    let mut with_part: HashSet<(&str, &str)> = HashSet::new();
    for harness in &cx.document.harnesses {
        if for_testing(cx, harness) {
            found.testing.insert(&harness.id);
            continue;
        }
        for end in &harness.ends {
            let Some((occ, conn)) = end.place() else {
                continue;
            };
            // One that finishes without a housing brings none, nor one a cable comes with.
            if harness.housed(end) {
                if end.part.is_some() && with_part.insert((occ, conn)) {
                    found.owner.insert((occ, conn), &harness.id);
                }
                found.owner.entry((occ, conn)).or_insert(&harness.id);
            }
            for wire_end in harness.wires.iter().flat_map(Wire::ends) {
                if let (true, Some(cavity)) = (wire_end.at == end.id, &wire_end.cavity) {
                    let users = found.cavities.entry((occ, conn, cavity)).or_default();
                    if !users.contains(&harness.id.as_str()) {
                        users.push(&harness.id);
                    }
                }
            }
        }
    }
    for harness in &cx.document.harnesses {
        let ends = harness.ends.iter().filter(|e| harness.housed(e));
        let with_shell = ends.filter(|e| e.accessories.iter().any(|f| is_shell(&f)));
        for end in with_shell.filter(|_| !found.testing.contains(harness.id.as_str())) {
            let Some(place) = end.place() else { continue };
            if found.owns(place, &harness.id) {
                found.shells.insert(place, (&harness.id, end));
            }
            found.shells.entry(place).or_insert((&harness.id, end));
        }
    }
    found
}

/// Every harness, once the system's nets are known. The unions are of the nets, and of
/// [`through_fuses`].
pub(super) fn harnesses(
    cx: &Context<'_>,
    (union, fused): (&mut Union, &mut Union),
    wiring: &mut Union,
    nets: &[Net],
    findings: &mut Findings<'_>,
) -> Vec<HarnessOut> {
    if cx.document.harnesses.is_empty() {
        return Vec::new();
    }
    let ids: HashMap<String, &Net> = nets
        .iter()
        .filter_map(|n| Some((union.find(net_nodes(n).first()?), n)))
        .collect();
    let volts = ratings::volts(cx, nets, fused);
    let shared = shared(cx);
    checks::overlaps(cx, &shared, findings);
    checks::crowded(cx, &shared, findings);
    cx.document
        .harnesses
        .iter()
        .map(|harness| {
            one(
                &Work::new(cx, harness),
                (union, fused),
                wiring,
                (&ids, &volts),
                &shared,
                findings,
            )
        })
        .collect()
}

fn one(
    work: &Work<'_>,
    (union, fused): (&mut Union, &mut Union),
    wiring: &mut Union,
    (nets, volts): (&HashMap<String, &Net>, &HashMap<String, f64>),
    shared: &Shared<'_>,
    findings: &mut Findings<'_>,
) -> HarnessOut {
    let h = work.harness;
    let assembly = assemblies(h);
    let routes = Routes::new(h);
    let ends: Vec<EndOut> = h
        .ends
        .iter()
        .map(|end| {
            let mut out = parts::end_out(work, end, assembly[end.id.as_str()], shared);
            out.fitted = fitted(h, end, shared);
            out.wire_lengths = lengths::of_end(work, &out);
            out
        })
        .collect();
    let wires: Vec<WireOut> = h
        .wires
        .iter()
        .map(|wire| {
            let net = nets.get(&union.find(&work.system_nodes(wire)[0]));
            wire_out(
                work,
                wire,
                net.copied(),
                &routes,
                &ends,
                assembly[wire.a.at.as_str()],
            )
        })
        .collect();
    let mut by_bundle: HashMap<&str, Vec<&WireOut>> = HashMap::new();
    let mut by_cable: HashMap<&str, Vec<&WireOut>> = HashMap::new();
    let mut cable_counts: HashMap<&str, usize> = HashMap::new();
    for w in &wires {
        for b in &w.route {
            by_bundle.entry(b.as_str()).or_default().push(w);
        }
        if let Some(c) = w.item.cable.as_deref() {
            *cable_counts.entry(c).or_default() += 1;
            by_cable.entry(c).or_default().push(w);
        }
        if let Some(t) = w.item.twist.as_deref()
            && w.item.cable.as_deref() != Some(t)
        {
            by_cable.entry(t).or_default().push(w);
        }
    }
    let bundles: Vec<BundleOut> = h
        .bundles
        .iter()
        .map(|b| {
            let inside = by_bundle.get(b.id.as_str()).map_or(&[][..], Vec::as_slice);
            bundle_out(work, b, inside, &cable_counts)
        })
        .collect();
    let proposed = checks::links(work, wiring, findings);
    checks::harness(work, &ends, &wires, findings);
    fit::check(work, &bundles, findings);
    let carried = |w: &Wire| volts.get(&fused.find(&work.system_nodes(w)[0])).copied();
    ratings::voltages(work, &wires, carried, findings);
    let bom = bom::bom(work, &ends, &wires, shared);
    let continuity = continuity::continuity(h, &ends);
    let (notes, pictures) = papers(h);
    HarnessOut {
        id: h.id.clone(),
        name: h.name.clone(),
        part_number: h.part_number.clone(),
        part_revision: h.part_revision.clone(),
        links: h.links.clone(),
        defaults: h.defaults.clone(),
        nodes: h
            .nodes
            .iter()
            .map(|n| NodeOut {
                designator: designator(&n.id),
                assembly: assembly[n.id.as_str()],
                item: n.clone(),
            })
            .collect(),
        cables: h
            .cables
            .iter()
            .map(|c| {
                let inside = by_cable.get(c.id.as_str()).map_or(&[][..], Vec::as_slice);
                cable_out(work.cx, c, inside)
            })
            .collect(),
        ends,
        bundles,
        wires,
        proposed,
        bom,
        continuity,
        notes,
        pictures,
    }
}

/// The notes and pictures, each about what the harness still has.
fn papers(h: &Harness) -> (Vec<Note>, Vec<Picture>) {
    let here: HashSet<&str> = h.ids().map(|(id, _)| id).collect();
    let still = |at: &[String]| -> Vec<String> {
        at.iter()
            .filter(|id| here.contains(id.as_str()))
            .cloned()
            .collect()
    };
    let notes = h.notes.iter().map(|n| Note {
        at: still(&n.at),
        text: n.text.clone(),
    });
    let pictures = h.pictures.iter().map(|p| Picture {
        at: still(&p.at),
        ..p.clone()
    });
    (notes.collect(), pictures.collect())
}

/// What the wires go through at an end: its own fittings, and the backshell whichever harness brings it.
fn fitted(harness: &Harness, end: &HarnessEnd, shared: &Shared<'_>) -> Vec<Fitting> {
    let on = shared.shell_end(harness, end).unwrap_or(end);
    let own = end.accessories.iter().filter(|f| !is_shell(f));
    let shell = on.accessories.iter().filter(is_shell);
    shell.chain(own).cloned().collect()
}

/// The ends and nodes something is on.
fn held(h: &Harness) -> HashSet<&str> {
    let wires = h.wires.iter().flat_map(|w| [&w.a.at, &w.b.at]);
    let bundles = h.bundles.iter().flat_map(|b| [&b.a, &b.b]);
    wires.chain(bundles).map(String::as_str).collect()
}

/// Item id → which of the harness's parts it is in, from 1 in the ends' order, those nothing is
/// on last. Wires and bundles hold one together, so a finished harness has one.
fn assemblies(h: &Harness) -> HashMap<&str, usize> {
    let mut union = Union::default();
    let runs = h.wires.iter().map(|w| (&w.a.at, &w.b.at));
    for (a, b) in runs.chain(h.bundles.iter().map(|b| (&b.a, &b.b))) {
        union.union(a, b);
    }
    let mut numbers: HashMap<usize, usize> = HashMap::new();
    let held = held(h);
    let ends = h.ends.iter().map(|e| e.id.as_str());
    let ids = ends.chain(h.nodes.iter().map(|n| n.id.as_str()));
    let (wired, bare): (Vec<&str>, Vec<&str>) = ids.partition(|id| held.contains(id));
    wired
        .into_iter()
        .chain(bare)
        .map(|id| {
            let next = numbers.len() + 1;
            (id, *numbers.entry(union.find_id(id)).or_insert(next))
        })
        .collect()
}

/// The bundles as a graph. They never loop, so there is at most one way between two points.
struct Routes<'a> {
    from: HashMap<&'a str, Vec<(&'a str, usize)>>,
    harness: &'a Harness,
}

impl<'a> Routes<'a> {
    fn new(harness: &'a Harness) -> Self {
        let mut from: HashMap<&str, Vec<(&str, usize)>> = HashMap::new();
        for (i, b) in harness.bundles.iter().enumerate() {
            from.entry(&b.a).or_default().push((&b.b, i));
            from.entry(&b.b).or_default().push((&b.a, i));
        }
        Self { from, harness }
    }

    fn between(&self, a: &'a str, b: &'a str) -> Option<Vec<usize>> {
        let mut before: HashMap<&str, (&str, usize)> = HashMap::new();
        let mut stack = vec![a];
        while let Some(at) = stack.pop() {
            if at == b {
                let mut route = Vec::new();
                let mut at = b;
                while at != a {
                    let (previous, bundle) = before[at];
                    route.push(bundle);
                    at = previous;
                }
                route.reverse();
                return Some(route);
            }
            for &(next, bundle) in self.from.get(at).into_iter().flatten() {
                if next != a && !before.contains_key(next) {
                    before.insert(next, (at, bundle));
                    stack.push(next);
                }
            }
        }
        None
    }
}

fn wire_out(
    work: &Work<'_>,
    wire: &Wire,
    net: Option<&Net>,
    routes: &Routes<'_>,
    ends: &[EndOut],
    assembly: usize,
) -> WireOut {
    let route = routes.between(&wire.a.at, &wire.b.at).unwrap_or_default();
    let run: Option<f64> = route
        .iter()
        .map(|&i| routes.harness.bundles[i].length_mm)
        .sum();
    let run = run.filter(|_| !route.is_empty());
    let lengths = lengths::of_wire(work, ends, wire, run.map(rounded));
    let routed = run.map(|mm| rounded(mm + lengths.a.added() + lengths.b.added()));
    let own = |end: &WireEnd| {
        let net = work.pin(end)?.net.as_deref();
        net.filter(|n| connected(Some(n)))
            .map(|n| spelt(short(n)).into_owned())
    };
    // Without a net: what a patch pin carries, so that a signal keeps its name from harness to
    // harness, or else what a bought-in unit calls its pin.
    let through = |end: &WireEnd| {
        let patch = work.patch(work.harness.end(&end.at)?)?;
        crate::derive::patches::signal(work.cx, patch, end.cavity.as_deref()?)
    };
    let named = |end: &WireEnd| work.pin(end)?.own_name().map(str::to_owned);
    let size = work.size(wire);
    let bought = work.bought.from(wire);
    let made = bought.filter(|f| f.whole).and_then(bought::From::length_mm);
    WireOut {
        designator: designator(&wire.id),
        signal: own(&wire.a)
            .or_else(|| own(&wire.b))
            // A net no board names is labelled by a pin, which says nothing here.
            .or_else(|| net.filter(|n| !n.nets.is_empty()).map(|n| n.label.clone()))
            .or_else(|| through(&wire.a))
            .or_else(|| through(&wire.b))
            .or_else(|| named(&wire.a))
            .or_else(|| named(&wire.b)),
        net: net.map(|n| n.id.clone()),
        gauge: size.and_then(Size::gauge),
        size_mm2: size.and_then(Size::mm2),
        cut_from: work.cut_from(wire).map(str::to_owned),
        diameter_mm: work.diameter(wire),
        cut_mm: made.or(wire.length_mm).or(routed),
        comes_with: bought.map(|f| f.id.to_owned()),
        lengths,
        length_basis: match (made, wire.length_mm, routed) {
            (Some(_), ..) => Some("bought"),
            (_, Some(_), _) => Some("typed"),
            (.., Some(_)) => Some("bundles"),
            (None, None, None) => None,
        },
        route: route
            .iter()
            .map(|&i| routes.harness.bundles[i].id.clone())
            .collect(),
        assembly,
        item: wire.clone(),
    }
}

/// How much wider than its wires' area a bundle comes out.
const PACKING: f64 = 1.2;

fn bundle_out(
    work: &Work<'_>,
    bundle: &crate::harness::Bundle,
    inside: &[&WireOut],
    cable_counts: &HashMap<&str, usize>,
) -> BundleOut {
    let mut here_counts: HashMap<&str, usize> = HashMap::new();
    for wire in inside {
        if let Some(id) = wire.item.cable.as_deref() {
            *here_counts.entry(id).or_default() += 1;
        }
    }
    let (mut sizes, mut whole): (Vec<Option<f64>>, HashSet<&str>) = (Vec::new(), HashSet::new());
    for wire in inside {
        // A cable with a known diameter counts once, in its jacket, while all of it is here.
        let jacket = wire.item.cable.as_deref().and_then(|id| {
            let size = jacket_mm(work.cx, work.harness.cable(id)?)?;
            let all = cable_counts.get(id).copied().unwrap_or(0);
            let here = here_counts.get(id).copied().unwrap_or(0);
            (all == here).then_some((id, size))
        });
        match jacket {
            Some((id, size)) => {
                if whole.insert(id) {
                    sizes.push(Some(size));
                }
            }
            // A braid adds little to what it covers, and is rarely given a diameter.
            None if wire.item.is_shield() => {}
            None => sizes.push(wire.diameter_mm),
        }
    }
    let known: Option<Vec<f64>> = sizes.into_iter().collect();
    let diameter = known.filter(|s| !s.is_empty()).map(|mut sizes| {
        sizes.sort_by(|a, b| b.total_cmp(a));
        let area: f64 = sizes.iter().map(|d| d * d).sum();
        if sizes.len() == 1 {
            sizes[0]
        } else {
            (PACKING * area.sqrt()).max(sizes[0] + sizes[1])
        }
    });
    let whole = bundle.coverings.iter().filter(|c| c.length_mm.is_none());
    let walls: f64 = whole.filter_map(|c| fit::wall(work, c)).sum();
    let over = diameter.map(|d| d + 2.0 * walls);
    let ratio = work.harness.defaults.bend_ratio;
    let asked = inside
        .iter()
        .filter_map(|w| work.rated(&w.item)?.1.bend_radius_mm);
    let bend = asked.chain(over.zip(ratio).map(|(d, r)| d * r));
    BundleOut {
        designator: designator(&bundle.id),
        wires: inside.iter().map(|w| w.item.id.clone()).collect(),
        diameter_mm: over.map(rounded),
        bare_mm: diameter,
        min_bend_mm: bend.reduce(f64::max).map(rounded),
        run: None,
        item: bundle.clone(),
    }
}

fn rounded(mm: f64) -> f64 {
    (mm * 1000.0).round() / 1000.0
}

/// A cable's diameter over its jacket: its own, or its part's.
fn jacket_mm(cx: &Context<'_>, cable: &crate::harness::Cable) -> Option<f64> {
    let of = |mpn: &str| cx.catalog.facts(mpn)?.od_mm;
    cable.od_mm.or_else(|| cable.part.as_deref().and_then(of))
}

fn cable_out(cx: &Context<'_>, cable: &crate::harness::Cable, inside: &[&WireOut]) -> CableOut {
    let lengths: Option<Vec<f64>> = inside.iter().map(|w| w.cut_mm).collect();
    CableOut {
        designator: designator(&cable.id),
        wires: inside.iter().map(|w| w.item.id.clone()).collect(),
        pinout: cable
            .part
            .as_deref()
            .filter(|_| cable.bought)
            .and_then(|p| cx.catalog.by_mpn(p)?.pinout.clone()),
        cut_mm: lengths.and_then(|l| l.into_iter().reduce(f64::max)),
        jacket_mm: jacket_mm(cx, cable),
        item: cable.clone(),
    }
}
