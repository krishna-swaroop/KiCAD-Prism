//! What each cavity takes: a contact and a seal that fit its wires, or a plug.

use super::out::{EndOut, EndPin};
use super::{Shared, Work, is_reserved};
use crate::connector::{Connector, takes_cavity};
use crate::harness::{EndKind, HarnessEnd, Wire, designator};
use crate::out::PartRef;
use crate::sources::{HarnessFacts, Part};

/// A conductor's diameter, mm.
fn conductor_mm(awg: f64) -> f64 {
    0.127 * 92f64.powf((36.0 - awg) / 39.0)
}

/// The gauge whose area is that of all the wires together; None while one is unknown.
pub(super) fn combined_awg(work: &Work<'_>, wires: &[&Wire]) -> Option<f64> {
    let area: Option<f64> = wires
        .iter()
        .map(|w| work.awg(w).map(|g| conductor_mm(f64::from(g)).powi(2)))
        .sum();
    let across = area.filter(|a| *a > 0.0)?.sqrt();
    Some(36.0 - 39.0 * (across / 0.127).ln() / 92f64.ln())
}

/// `22`, or `2/0` for the sizes above 1/0.
fn gauge(text: &str) -> Option<f64> {
    let text = text.trim();
    match text.strip_suffix("/0") {
        Some(zeros) => Some(1.0 - zeros.parse::<f64>().ok()?),
        None => text.parse().ok(),
    }
}

/// The one gauge a wire part is made in, when the catalog gives it.
pub(super) fn only_gauge(facts: Option<&HarnessFacts>) -> Option<i32> {
    let facts = facts?;
    let one = |text: &Option<String>| text.as_deref().and_then(gauge);
    let (x, y) = (one(&facts.gauge_min_awg), one(&facts.gauge_max_awg));
    let only = x.or(y).filter(|g| y.is_none_or(|y| y == *g))?;
    #[expect(clippy::cast_possible_truncation, reason = "a gauge is a small number")]
    (only.fract() == 0.0).then_some(only as i32)
}

/// The thickest and the thinnest gauge a part takes: the lower number first.
pub(super) fn gauge_range(facts: Option<&HarnessFacts>) -> Option<(f64, f64)> {
    let facts = facts?;
    let one = |text: &Option<String>| text.as_deref().and_then(gauge);
    let (x, y) = match (one(&facts.gauge_min_awg), one(&facts.gauge_max_awg)) {
        (None, None) => return None,
        (x, y) => (x.or(y)?, y.or(x)?),
    };
    Some((x.min(y), x.max(y)))
}

/// Whether a contact takes this gauge; None when its range is not known.
pub(super) fn takes_gauge(facts: Option<&HarnessFacts>, awg: f64) -> Option<bool> {
    let (thick, thin) = gauge_range(facts)?;
    // Two wires together rarely make a whole gauge.
    Some((thick - 0.5..=thin + 0.5).contains(&awg))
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
    if let Some(own) = end.cavities.get(cavity).and_then(|c| c.contact.clone()) {
        return Some(Choice {
            mpn: own,
            checked: true,
        });
    }
    let awg = combined_awg(work, wires);
    choose(&end.contacts, |mpn| {
        takes_gauge(work.cx.catalog.facts(mpn), awg?)
    })
}

pub(super) fn seal(
    work: &Work<'_>,
    end: &HarnessEnd,
    cavity: &str,
    wires: &[&Wire],
) -> Option<Choice> {
    if let Some(own) = end.cavities.get(cavity).and_then(|c| c.seal.clone()) {
        return Some(Choice {
            mpn: own,
            checked: true,
        });
    }
    let mm = match wires {
        [one] => work.diameter(one),
        _ => None,
    };
    choose(&end.seals, |mpn| {
        takes_diameter(work.cx.catalog.facts(mpn), mm?)
    })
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
    let mut by_cavity: std::collections::HashMap<&str, Vec<&Wire>> =
        std::collections::HashMap::new();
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
    let place = end.place();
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
            let contact = fitted.then(|| contact(work, end, &number, wires)).flatten();
            let seal = fitted.then(|| seal(work, end, &number, wires)).flatten();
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
                    .filter(|_| !fitted && !used && owns && takes_cavity(&number)),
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
            .and_then(|p| shared.brought_by(p, &work.harness.id))
            .map(str::to_owned),
        at: None,
        assembly,
        pins,
        proposed_parts: offer.parts,
        proposed_contacts: offer.contacts,
        proposed_backshell: offer.backshell,
        item: end.clone(),
    }
}

/// The parts to choose from where an end has none yet.
#[derive(Default)]
struct Offer {
    parts: Vec<PartRef>,
    contacts: Vec<PartRef>,
    backshell: Option<PartRef>,
}

impl Offer {
    fn of(work: &Work<'_>, end: &HarnessEnd, connector: Option<&Connector>) -> Self {
        let Some(connector) = connector else {
            return Self::default();
        };
        let named = |mpns: &[String]| mpns.iter().map(|m| part_ref(work, m)).collect::<Vec<_>>();
        let mut offer = Self::default();
        match &end.part {
            None => {
                offer.parts = named(&connector.mating);
                let paired = work.cx.part(connector).map(|p| housings(work, p));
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

/// The cable-side parts the catalog pairs with a connector's part.
fn housings(work: &Work<'_>, part: &Part) -> Vec<PartRef> {
    let catalog = work.cx.catalog;
    let cable_side = |p: &&Part| {
        let housing = p.harness.as_ref().is_some_and(|h| h.role == "housing");
        housing || p.mount.as_deref() == Some("cable")
    };
    let parts = catalog.parts.values().filter(cable_side);
    parts
        .filter(|p| catalog.pair(part, p).is_some())
        .map(catalog_ref)
        .collect()
}
