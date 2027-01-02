//! What each cavity takes: a contact and a seal that fit its wires, or a plug.

use super::out::{EndOut, EndPin, Lengths};
use super::size::{Range, Size};
use super::{Shared, Work, is_reserved};
use crate::connector::{Connector, takes_cavity};
use crate::harness::{EndKind, HarnessEnd, Wire, designator};
use crate::out::PartRef;
use crate::sources::{HarnessFacts, Part, PartSet};
use std::collections::HashMap;

/// Wires in one barrel.
#[derive(Clone, Copy)]
pub(super) struct Load {
    /// Of those with a size, together.
    pub size: Size,
    /// A shield whose size nobody gave is in there too.
    pub more: bool,
}

impl Load {
    /// Whether a part takes them; None when that is not known.
    pub fn taken_by(self, facts: Option<&HarnessFacts>) -> Option<bool> {
        let range = Range::of(facts)?;
        if self.more {
            return range.too_thick(self.size).then_some(false);
        }
        Some(range.takes(self.size))
    }
}

/// The wires together; None while one that is no shield has no size, or when none has one.
pub(super) fn combined(work: &Work<'_>, wires: &[&Wire]) -> Option<Load> {
    let (bare, sized): (Vec<&Wire>, Vec<&Wire>) = wires
        .iter()
        .partition(|w| w.is_shield() && work.size(w).is_none());
    Some(Load {
        size: Size::together(sized.iter().map(|w| work.size(w)))?,
        more: !bare.is_empty(),
    })
}

fn takes_diameter(facts: Option<&HarnessFacts>, mm: f64) -> Option<bool> {
    let facts = facts?;
    if facts.diameter_min_mm.is_none() && facts.diameter_max_mm.is_none() {
        return None;
    }
    Some(
        facts.diameter_min_mm.is_none_or(|least| mm >= least)
            && facts.diameter_max_mm.is_none_or(|most| mm <= most),
    )
}

/// What a cavity takes, and whether it is known to fit. The author's own choice stands.
pub(super) struct Choice {
    pub mpn: String,
    pub checked: bool,
}

/// The first of `choices` that fits; else the first that might, its range being unknown.
fn choose(choices: &[String], fits: impl Fn(&str) -> Option<bool>) -> Option<Choice> {
    let with = |wanted: Option<bool>| {
        let mpn = choices.iter().find(|c| fits(c) == wanted)?.clone();
        Some(Choice {
            mpn,
            checked: wanted.is_some(),
        })
    };
    with(Some(true)).or_else(|| with(None))
}

/// The contact a cavity takes for its wires.
pub(super) fn contact(
    work: &Work<'_>,
    end: &HarnessEnd,
    cavity: &str,
    wires: &[&Wire],
) -> Option<Choice> {
    if end.finish_at(cavity).is_some_and(|f| !f.gripped()) {
        return None;
    }
    let load = combined(work, wires);
    let fits = |mpn: &str| load?.taken_by(work.cx.catalog.facts(mpn));
    if let Some(own) = end.cavities.get(cavity).and_then(|c| c.contact.clone()) {
        let checked = fits(&own).is_some();
        return Some(Choice { mpn: own, checked });
    }
    if !end.chooses(cavity) {
        return None;
    }
    choose(&end.contacts, fits)
}

pub(super) fn seal(
    work: &Work<'_>,
    end: &HarnessEnd,
    cavity: &str,
    wires: &[&Wire],
) -> Option<Choice> {
    if end.finish_at(cavity).is_some() {
        return None;
    }
    let fits = |mpn: &str| seals(work, mpn, wires);
    if let Some(own) = end.cavities.get(cavity).and_then(|c| c.seal.clone()) {
        let checked = fits(&own).is_some();
        return Some(Choice { mpn: own, checked });
    }
    choose(&end.seals, fits)
}

/// Whether the seal `mpn` fits what is on its cavity; None when that is not known.
pub(super) fn seals(work: &Work<'_>, mpn: &str, wires: &[&Wire]) -> Option<bool> {
    let [one] = wires else { return None };
    takes_diameter(work.cx.catalog.facts(mpn), work.diameter(one)?)
}

/// The wires on a cavity, in the harness's order.
pub(super) fn on_cavity<'a>(work: &Work<'a>, end: &str, cavity: &str) -> Vec<&'a Wire> {
    let here = |w: &&Wire| {
        w.ends()
            .iter()
            .any(|e| e.at == end && e.cavity.as_deref() == Some(cavity))
    };
    work.harness.wires.iter().filter(here).collect()
}

/// Cavity → the wires on it, in the harness's order.
fn by_cavity<'a>(work: &Work<'a>, end: &HarnessEnd) -> HashMap<&'a str, Vec<&'a Wire>> {
    let mut by_cavity: HashMap<&str, Vec<&Wire>> = HashMap::new();
    for wire in &work.harness.wires {
        if wire.ends().iter().any(|e| e.at == end.id) {
            for e in wire.ends() {
                if e.at == end.id
                    && let Some(cavity) = e.cavity.as_deref()
                {
                    let list = by_cavity.entry(cavity).or_default();
                    if list.last().is_none_or(|prev| prev.id != wire.id) {
                        list.push(wire);
                    }
                }
            }
        }
    }
    by_cavity
}

pub(super) fn end_out(
    work: &Work<'_>,
    end: &HarnessEnd,
    assembly: usize,
    shared: &Shared<'_>,
) -> EndOut {
    let connector = work.connector(end);
    let mut numbers: Vec<String> = Vec::new();
    let known = connector
        .into_iter()
        .flat_map(|c| c.pins.iter().map(|p| p.number.clone()));
    let patch = work.patch(end);
    let counted = (1..=patch.map_or(0, |p| p.pin_count)).map(|n| n.to_string());
    // A wire on a cavity the connector no longer has still shows where it was put.
    let wired = work.harness.wires.iter().flat_map(Wire::ends);
    let wired = wired
        .filter(|e| e.at == end.id)
        .filter_map(|e| e.cavity.clone());
    let mut seen = std::collections::HashSet::new();
    for number in known.chain(counted).chain(wired) {
        if seen.insert(number.clone()) {
            numbers.push(number);
        }
    }
    let by_cavity = by_cavity(work, end);
    let place = end.place();
    let cable = work.harness.cable_at(&end.id);
    let loose = cable.is_none();
    let owns = place.is_none_or(|p| shared.owns(p, &work.harness.id));
    let pins = numbers
        .into_iter()
        .map(|number| {
            let pin = connector.and_then(|c| c.pin(&number));
            let wires = by_cavity
                .get(number.as_str())
                .map_or(&[][..], Vec::as_slice);
            let used = place.is_some_and(|(occ, conn)| {
                shared.cavities.contains_key(&(occ, conn, number.as_str()))
            });
            let fitted = !wires.is_empty();
            let contact = (fitted && loose)
                .then(|| contact(work, end, &number, wires))
                .flatten();
            let seal = (fitted && loose)
                .then(|| seal(work, end, &number, wires))
                .flatten();
            let doubtful = |what: &'static str, choice: &Option<Choice>| {
                choice.as_ref().filter(|c| !c.checked).map(|_| what)
            };
            EndPin {
                name: pin.and_then(|p| p.name.clone()),
                net: pin.and_then(|p| p.net.clone()).or_else(|| {
                    patch.and_then(|p| crate::derive::patches::signal(work.cx, p, &number))
                }),
                reserved: pin.is_some_and(is_reserved),
                unchecked: [doubtful("contact", &contact), doubtful("seal", &seal)]
                    .into_iter()
                    .flatten()
                    .collect(),
                contact: contact.map(|c| c.mpn),
                seal: seal.map(|c| c.mpn),
                plug: end
                    .plug
                    .clone()
                    .filter(|_| !fitted && !used && owns && loose && takes_cavity(&number)),
                wires: wires.iter().map(|w| w.id.clone()).collect(),
                number,
            }
        })
        .collect();
    let offer = Offer::of(work, end, connector);
    EndOut {
        designator: designator(&end.id),
        name: matches!(end.kind, EndKind::Connector | EndKind::Patch).then(|| work.end_name(end)),
        saver: place.and_then(|(at, conn)| {
            let savers = &work.cx.document.savers;
            let own = if patch.is_some() {
                savers.get(at)
            } else {
                savers.get(&format!("{at}/{conn}"))
            };
            own.cloned()
        }),
        housing_in: place
            .filter(|_| work.harness.housed(end))
            .and_then(|p| shared.brought_by(p, &work.harness.id))
            .map(str::to_owned),
        comes_with: cable.map(|c| c.id.clone()),
        pinout: end
            .part
            .as_deref()
            .filter(|_| end.prewired() && loose)
            .and_then(|p| work.cx.catalog.by_mpn(p)?.pinout.clone()),
        at: None,
        assembly,
        pins,
        proposed_parts: offer.parts,
        proposed_contacts: offer.contacts,
        proposed_backshell: offer.backshell,
        proposed_sets: offer.sets,
        fitted: Vec::new(),
        wire_lengths: Lengths::default(),
        item: end.clone(),
    }
}

/// The parts to choose from where an end has none yet.
#[derive(Default)]
struct Offer {
    parts: Vec<PartRef>,
    contacts: Vec<PartRef>,
    backshell: Option<PartRef>,
    sets: Vec<PartSet>,
}

impl Offer {
    fn of(work: &Work<'_>, end: &HarnessEnd, connector: Option<&Connector>) -> Self {
        if end.prewired() && end.part.is_none() {
            let parts = connector.and_then(|c| paired(work, work.cx.part(c)?, prewired));
            return Self {
                parts: parts.unwrap_or_default(),
                ..Self::default()
            };
        }
        // The maker's parts are for a housing that mates it.
        let Some(connector) = connector.filter(|_| work.harness.housed(end)) else {
            return Self::default();
        };
        let named = |mpns: &[String]| mpns.iter().map(|m| part_ref(work, m)).collect::<Vec<_>>();
        let mut offer = Self::default();
        if end.part.is_none() && end.contacts.is_empty() {
            let mated = work.cx.part(connector);
            offer.sets = mated.map(|p| p.part_sets.clone()).unwrap_or_default();
        }
        match &end.part {
            None => {
                offer.parts = named(&connector.mating);
                let paired = work
                    .cx
                    .part(connector)
                    .and_then(|p| paired(work, p, housing));
                for part in paired.into_iter().flatten() {
                    if !connector.mating.iter().any(|m| same(m, &part.mpn)) {
                        offer.parts.push(part);
                    }
                }
            }
            // The maker's contacts and backshell are for its own mating part.
            Some(part) if !connector.mating.iter().any(|m| same(m, part)) => return offer,
            Some(_) => {}
        }
        if end.contacts.is_empty() {
            offer.contacts = named(&connector.contacts);
        }
        if !end.accessories.iter().any(|a| a.kind == "backshell") {
            offer.backshell = connector.backshell.as_ref().map(|m| part_ref(work, m));
        }
        offer
    }
}

fn same(a: &str, b: &str) -> bool {
    a.trim().eq_ignore_ascii_case(b.trim())
}

/// A part by its MPN, with what the catalog knows of it.
fn part_ref(work: &Work<'_>, mpn: &str) -> PartRef {
    match work.cx.catalog.by_mpn(mpn) {
        Some(p) => catalog_ref(p),
        None => PartRef {
            component_id: None,
            mpn: mpn.to_owned(),
            name: None,
            manufacturer: None,
        },
    }
}

fn catalog_ref(p: &Part) -> PartRef {
    PartRef {
        component_id: Some(p.component_id.clone()),
        mpn: p.mpn.clone(),
        name: p.name.clone(),
        manufacturer: p.manufacturer.clone(),
    }
}

/// Whether a part is a housing, or any other cable-side part without wires of its own.
fn housing(part: &Part) -> bool {
    let role = part.harness.as_ref().map(|h| h.role.as_str());
    let bought = matches!(role, Some("pre-wired-connector" | "ready-made-cable"));
    let cable_side = role == Some("housing") || part.mount.as_deref() == Some("cable");
    part.pinout.is_none() && !bought && cable_side
}

/// Whether a part is a connector bought with its wires, which its pinout says over its role.
fn prewired(part: &Part) -> bool {
    let role = part.harness.as_ref().map(|h| h.role.as_str());
    let pinout = part.pinout.as_ref().map(|p| !p.is_cable());
    pinout.unwrap_or(role == Some("pre-wired-connector"))
}

/// The parts of a kind that the catalog pairs with a connector's part; None without one.
fn paired(work: &Work<'_>, part: &Part, kind: fn(&Part) -> bool) -> Option<Vec<PartRef>> {
    let catalog = work.cx.catalog;
    let parts = catalog.parts.values().filter(|p| kind(p));
    let paired = parts.filter(|p| catalog.pair(part, p).is_some());
    let found: Vec<PartRef> = paired.map(catalog_ref).collect();
    (!found.is_empty()).then_some(found)
}
