//! What is wrong with a harness, each finding on the thing it is about.

use super::clear::{Solid, through};
use super::out::{EndOut, HarnessOut, ProposedWire, RunSource, WireOut};
use super::parts::{combined, on_cavity, seals};
use super::ratings;
use super::size::{Size, takes};
use super::{Findings, Shared, Work, bought, is_reserved, name_pairs, point_at};
use crate::connector::{Pin, takes_cavity};
use crate::derive::nets::Union;
use crate::derive::patches::place_name;
use crate::derive::{Context, listed};
use crate::harness::{
    CableKind, EndKind, Finish, Fitting, Harness, HarnessEnd, NodeKind, Wire, WireEnd, designator,
};
use crate::names;
use crate::out::{Action, EditAction, Severity};
use crate::patch::{Stop, Stretch};
use crate::text::{connected, short, token};
use serde_json::json;
use std::collections::{BTreeMap, BTreeSet, HashSet};

/// Two harnesses with a wire in one cavity of a connector.
pub(super) fn overlaps(cx: &Context<'_>, shared: &Shared<'_>, findings: &mut Findings<'_>) {
    type Overlap<'a> = (Vec<String>, HashSet<&'a str>);
    let mut found: BTreeMap<(&str, &str), Overlap<'_>> = BTreeMap::new();
    for ((occ, conn, cavity), users) in shared.cavities.iter().filter(|(_, u)| u.len() > 1) {
        let entry = found.entry((occ, conn)).or_default();
        entry.0.push((*cavity).to_owned());
        entry.1.extend(users);
    }
    for ((occ, conn), (cavities, users)) in found {
        findings.add_grouped(
            ("harness.cavity-overlap", Severity::Error),
            &format!("{occ}/{}", token(conn)),
            format!(
                "{}: two harnesses have a wire on pin {}",
                place_name(cx, (occ, conn)),
                listed(&cavities)
            ),
            users.into_iter().chain([occ]),
            &cavities,
        );
    }
}

/// Connectors that several harnesses bring a part for, where one is bought with wires in it: only
/// one fits. Housings alone are shared, and bought once.
pub(super) fn crowded(cx: &Context<'_>, shared: &Shared<'_>, findings: &mut Findings<'_>) {
    type Brought<'a> = (bool, Vec<(&'a Harness, String)>);
    let mut at: BTreeMap<(&str, &str), Brought<'_>> = BTreeMap::new();
    for harness in &cx.document.harnesses {
        if shared.testing.contains(harness.id.as_str()) {
            continue;
        }
        for end in &harness.ends {
            let Some(place) = end.place() else { continue };
            let cable = harness.cable_at(&end.id);
            let bought = end.prewired() || cable.is_some();
            if !bought && end.finish.is_some() {
                continue;
            }
            let part = cable.map_or(&end.part, |c| &c.part).clone();
            let entry = at.entry(place).or_default();
            entry.0 |= bought;
            entry
                .1
                .push((harness, part.unwrap_or_else(|| "a connector".to_owned())));
        }
    }
    let crowded = at
        .into_iter()
        .filter(|(_, (bought, all))| *bought && all.len() > 1);
    for (place, (_, all)) in crowded {
        let said: Vec<String> = all
            .iter()
            .map(|(h, p)| format!("{p} ({})", h.name))
            .collect();
        findings.add_grouped(
            ("harness.connector-crowded", Severity::Warning),
            &format!("{}/{}", place.0, token(place.1)),
            format!("{} takes one of {}", place_name(cx, place), listed(&said)),
            all.iter().map(|(h, _)| h.id.as_str()).chain([place.0]),
            &said,
        );
    }
}

/// The wires the harness's links ask for and do not have, and the pins they could join.
/// `wiring` holds what the wires already join.
pub(super) fn links(
    work: &Work<'_>,
    wiring: &mut Union,
    findings: &mut Findings<'_>,
) -> Vec<ProposedWire> {
    let h = work.harness;
    let mut taken: HashSet<(String, String)> = h
        .wires
        .iter()
        .flat_map(Wire::ends)
        .filter_map(|e| Some((e.at.clone(), e.cavity.clone()?)))
        .collect();
    let mut proposed = Vec::new();
    for stretch in &h.links {
        let Some(link) = work
            .cx
            .document
            .connections
            .iter()
            .find(|c| c.id == stretch.link)
        else {
            continue;
        };
        let at = |stop: &Stop| {
            let here = |e: &&HarnessEnd| e.stop().as_ref() == Some(stop);
            h.ends.iter().find(here).map(|e| e.id.clone())
        };
        let Some((a, b)) = link
            .stops(stretch)
            .and_then(|[from, to]| at(&from).zip(at(&to)))
        else {
            continue;
        };
        let Some(intent) = work.cx.intent(&link.id) else {
            continue;
        };
        let (ca, cb, mapping) = (&intent.a, &intent.b, &intent.mapping);
        // The cavity a link pin has at each end of the stretch.
        let on = |patch: &Option<String>, pin: &str, own: &str| match patch {
            None => Some(own.to_owned()),
            Some(id) => work.cx.pin_of(id, &link.id, pin).map(str::to_owned),
        };
        let carries = |p: &str, q: &str| carried(ca.pin(p), cb.pin(q));
        // `x` and `y` are cavities here; `signal` is what they carry.
        let mut offer = |x: &str, y: &str, basis: &'static str, signal: Option<String>| {
            let (kx, ky) = ((a.clone(), x.to_owned()), (b.clone(), y.to_owned()));
            if taken.contains(&kx) || taken.contains(&ky) {
                return;
            }
            let end = |at: &str, cavity: &str| WireEnd {
                at: at.to_owned(),
                cavity: Some(cavity.to_owned()),
                land: None,
                lengths: None,
            };
            proposed.push(ProposedWire {
                a: end(&a, x),
                b: end(&b, y),
                link: link.id.clone(),
                basis,
                signal,
            });
            taken.insert(kx);
            taken.insert(ky);
        };
        let mut open: Vec<String> = Vec::new();
        for (p, q) in mapping {
            if ca.pin(p).is_none()
                || cb.pin(q).is_none()
                || [ca.pin(p), cb.pin(q)]
                    .into_iter()
                    .flatten()
                    .any(is_reserved)
                || !work.cx.way(link, p).contains(stretch)
            {
                continue;
            }
            let Some((x, y)) = on(&stretch.from, p, p).zip(on(&stretch.to, p, q)) else {
                continue;
            };
            if wiring.find(&point_at(h, &a, &x)) != wiring.find(&point_at(h, &b, &y)) {
                open.push(format!("{x} to {y}"));
                offer(&x, &y, "link", carries(p, q));
            }
        }
        if !open.is_empty() {
            unwired(h, stretch, &open, findings);
        }
        // What the link's author mapped is what they want; only an unmapped link is guessed at.
        if mapping.is_empty() && stretch.from.is_none() && stretch.to.is_none() {
            for (x, y) in name_pairs(ca, cb) {
                offer(&x, &y, "name", carries(&x, &y));
            }
            for pin in ca.pins.iter().filter(|p| takes_cavity(&p.number)) {
                let used = |p: &Pin| connected(p.net.as_deref()) && !is_reserved(p);
                let other = cb.pin(&pin.number).filter(|p| used(p) && used(pin));
                if other.is_some_and(|p| !same_direction(pin, p)) {
                    let n = &pin.number;
                    offer(n, n, "number", carries(n, n));
                }
            }
        }
    }
    proposed
}

/// What a wire between two pins carries: a net of either, or what a unit calls its pin.
fn carried(p: Option<&Pin>, q: Option<&Pin>) -> Option<String> {
    let pins = [p, q].into_iter().flatten();
    let net = |pin: &Pin| {
        let net = pin.net.as_deref().filter(|n| connected(Some(n)))?;
        Some(short(net).to_owned())
    };
    pins.clone()
        .find_map(net)
        .or_else(|| pins.clone().find_map(|p| p.own_name().map(str::to_owned)))
}

/// Says which joined pins of `stretch` have no wire here.
fn unwired(h: &Harness, stretch: &Stretch, open: &[String], findings: &mut Findings<'_>) {
    let mut subject = format!("{}/{}", h.id, stretch.link);
    if stretch.from.is_some() || stretch.to.is_some() {
        let [from, to] = [&stretch.from, &stretch.to].map(|s| s.as_deref().unwrap_or(""));
        subject = format!("{subject}/{from}>{to}");
    }
    findings.add_grouped(
        ("harness.link-unwired", Severity::Warning),
        &subject,
        format!(
            "{}: {} of {}'s joined pins have no wire: {}",
            h.name,
            open.len(),
            designator(&stretch.link),
            listed(open)
        ),
        [h.id.as_str(), stretch.link.as_str()],
        open,
    );
}

/// Both pins send, or both receive: a wire between them would be a mistake.
fn same_direction(a: &Pin, b: &Pin) -> bool {
    let way = |p: &Pin| {
        crate::derive::mates::direction(p.net.as_deref().map_or("", short))
            .or_else(|| crate::derive::mates::direction(p.name.as_deref().unwrap_or("")))
    };
    way(a).is_some() && way(a) == way(b)
}

pub(super) fn harness(
    work: &Work<'_>,
    ends: &[EndOut],
    wires: &[WireOut],
    findings: &mut Findings<'_>,
) {
    for end in &work.harness.ends {
        cavities(work, end, findings);
    }
    contacts(work, ends, findings);
    uncatalogued(work, findings);
    missing_parts(work, ends, wires, findings);
    crossed(work, findings);
    names(work, findings);
    pairs(work, wires, findings);
    shields(work, findings);
    dangling(work, findings);
    bought::check(work, ends, wires, findings);
    if !work.harness.bundles.is_empty() {
        let lost: Vec<String> = wires
            .iter()
            .filter(|w| w.route.is_empty() && w.item.a.at != w.item.b.at)
            .map(|w| w.designator.clone())
            .collect();
        whole(
            work,
            ("harness.no-route", Severity::Warning),
            "no bundle carries",
            &lost,
            findings,
        );
    }
}

/// One finding for the whole harness over a list of its items.
pub(super) fn whole(
    work: &Work<'_>,
    code: (&'static str, Severity),
    what: &str,
    items: &[String],
    findings: &mut Findings<'_>,
) {
    if items.is_empty() {
        return;
    }
    let h = work.harness;
    findings.add_grouped(
        code,
        &h.id,
        format!("{}: {what} {}", h.name, listed(items)),
        std::iter::once(h.id.clone()).chain(
            items
                .iter()
                .map(|i| format!("{}/{}", h.id, i.to_lowercase())),
        ),
        items,
    );
}

/// Bundles that run through a board or its tall parts, as CAD has them or as they are estimated.
/// Each board is said once, and the parts on it once. What is `unplaced` only stands where there
/// was room, so nothing is said of it, nor of an estimate between such ends.
pub(in crate::derive) fn check_runs(
    h: &HarnessOut,
    solids: &[Solid],
    unplaced: &HashSet<&str>,
    findings: &mut Findings<'_>,
) {
    let loose = h.ends.iter().any(|e| {
        let on = e.item.occ.as_deref().or(e.item.patch.as_deref());
        on.is_some_and(|id| unplaced.contains(id))
    });
    for bundle in &h.bundles {
        let Some(run) = &bundle.run else { continue };
        if loose && run.source == RunSource::Estimated {
            continue;
        }
        ratings::bend(h, bundle, run, findings);
        let mut hit = through(&run.points, solids);
        hit.retain(|s| !unplaced.contains(s.occ.as_str()));
        let one = |x: &&Solid, y: &&Solid| {
            (&x.occ, &x.board, x.part.is_some()) == (&y.occ, &y.board, y.part.is_some())
        };
        for on in hit.chunk_by(one) {
            let (occ, board) = (&on[0].occ, &on[0].board);
            let parts: Vec<String> = on.iter().filter_map(|s| s.part.clone()).collect();
            let (code, what) = if parts.is_empty() {
                ("harness.through-board", board.clone())
            } else {
                (
                    "harness.through-part",
                    format!("{} on {board}", listed(&parts)),
                )
            };
            findings.add(
                code,
                Severity::Warning,
                &format!("{}/{}/{occ}/{}", h.id, bundle.item.id, token(board)),
                format!("{} passes through {what}", bundle.designator),
                [
                    h.id.clone(),
                    format!("{}/{}", h.id, bundle.item.id),
                    occ.clone(),
                ],
            );
        }
    }
}

/// Wires on cavities the connector does not have, that no link gives the harness, or that
/// the board keeps unconnected.
fn cavities(work: &Work<'_>, end: &HarnessEnd, findings: &mut Findings<'_>) {
    let h = work.harness;
    let Some((occ, conn)) = end.occ.as_deref().zip(end.conn.as_deref()) else {
        return;
    };
    if !work.cx.ready(occ) {
        return;
    }
    // A connector that is gone is the link's finding; its wires stay.
    let Some(connector) = work.connector(end) else {
        return;
    };
    let given = given_pins(work, occ, conn);
    let name = work.end_name(end);
    for wire in &h.wires {
        for at in wire.ends() {
            let Some(cavity) = at.cavity.as_deref().filter(|_| at.at == end.id) else {
                continue;
            };
            let subject = format!("{}/{}/{}:{}", h.id, end.id, wire.id, token(cavity));
            let items = [
                h.id.clone(),
                format!("{}/{}", h.id, wire.id),
                format!("{}/{}", h.id, end.id),
            ];
            let w = designator(&wire.id);
            let Some(pin) = connector.pin(cavity) else {
                findings.add(
                    "harness.pin-missing",
                    Severity::Error,
                    &subject,
                    format!("{w}: {name} no longer has pin {cavity}"),
                    items,
                );
                continue;
            };
            if given.as_ref().is_some_and(|g| !g.contains(&cavity)) {
                findings.add(
                    "harness.cavity-outside",
                    Severity::Error,
                    &subject,
                    format!(
                        "{w}: {name} pin {cavity} is outside the sub-ports {} carries",
                        h.name
                    ),
                    items.clone(),
                );
            }
            if is_reserved(pin) {
                let severity = if wire.note.is_some() {
                    Severity::Info
                } else {
                    Severity::Error
                };
                findings.add(
                    "harness.reserved-pin",
                    severity,
                    &subject,
                    format!("{w}: {name} pin {cavity} is marked do not connect"),
                    items,
                );
            }
        }
    }
}

/// The pins the harness's links give it on a connector; None when one gives all of them.
fn given_pins<'a>(work: &Work<'a>, occ: &str, conn: &str) -> Option<Vec<&'a str>> {
    let doc = work.cx.document;
    let links = doc
        .connections
        .iter()
        .filter(|c| work.harness.links.iter().any(|s| s.link == c.id));
    let mut pins = Vec::new();
    for end in links
        .flat_map(|c| [&c.a, &c.b])
        .filter(|e| e.occ == occ && e.conn == conn)
    {
        let id = end.subport.as_deref()?;
        let subport = doc.subports.iter().find(|s| s.id == id)?;
        pins.extend(subport.pins.iter().map(String::as_str));
    }
    Some(pins)
}

/// The parts of the coverings on a bundle or a node.
fn covers<'a>(id: &'a String, of: &'a [Fitting]) -> impl Iterator<Item = (&'a String, &'a String)> {
    of.iter().filter_map(move |c| Some((id, c.part.as_ref()?)))
}

/// Parts named in the harness that the catalog does not have, such as half a part number: once per
/// end, and once for all the wires, cables, bundles and nodes that name one.
fn uncatalogued(work: &Work<'_>, findings: &mut Findings<'_>) {
    let h = work.harness;
    let lost = |mpn: &&String| work.cx.catalog.by_mpn(mpn).is_none();
    for end in &h.ends {
        let fitted = end.accessories.iter().filter_map(|a| a.part.as_ref());
        let others = end.parts.iter().filter_map(|p| p.part.as_ref());
        let own = end.cavities.values().flat_map(|c| [&c.contact, &c.seal]);
        let held = end.part.iter().chain(&end.contacts).chain(&end.seals);
        let held = held.chain(&end.plug).chain(own.flatten());
        // A ready-made cable takes the place of what was chosen before it.
        let made = h.cable_at(&end.id).is_some();
        let named = held.filter(|_| !made).chain(fitted).chain(others);
        for mpn in named.filter(lost).collect::<BTreeSet<_>>() {
            let at = format!("{}/{}", h.id, end.id);
            findings.add(
                "harness.part-unresolved",
                Severity::Warning,
                &format!("{at}:{}", token(&mpn.to_lowercase())),
                format!("{mpn} is not in the catalog: {}", work.end_name(end)),
                [h.id.clone(), at.clone()],
            );
        }
    }
    let wires = h
        .wires
        .iter()
        .filter(|w| work.bought.from(w).is_none())
        .filter_map(|w| Some((&w.id, w.part.as_ref()?)));
    let cables = h
        .cables
        .iter()
        .filter_map(|c| Some((&c.id, c.part.as_ref()?)));
    let nodes = h
        .nodes
        .iter()
        .flat_map(|n| [(&n.id, &n.part), (&n.id, &n.fuse)])
        .filter_map(|(id, part)| Some((id, part.as_ref()?)));
    let others = h.bundles.iter().flat_map(|b| {
        b.parts
            .iter()
            .filter_map(|p| Some((&b.id, p.part.as_ref()?)))
    });
    let on_nodes = h.nodes.iter().flat_map(|n| covers(&n.id, &n.coverings));
    let on_bundles = h.bundles.iter().flat_map(|b| covers(&b.id, &b.coverings));
    let mut elsewhere: BTreeMap<&String, Vec<&String>> = BTreeMap::new();
    for (id, mpn) in wires
        .chain(cables)
        .chain(nodes)
        .chain(on_nodes)
        .chain(on_bundles)
        .chain(others)
    {
        if lost(&mpn) {
            elsewhere.entry(mpn).or_default().push(id);
        }
    }
    if let Some(mpn) = h.defaults.part.as_ref().filter(lost) {
        elsewhere.entry(mpn).or_default();
    }
    for (mpn, ids) in elsewhere {
        let names: Vec<String> = ids.iter().map(|id| designator(id)).collect();
        let at = if names.is_empty() {
            h.name.clone()
        } else {
            listed(&names)
        };
        let items = ids.iter().map(|id| format!("{}/{id}", h.id));
        findings.add(
            "harness.part-unresolved",
            Severity::Warning,
            &format!("{}:{}", h.id, token(&mpn.to_lowercase())),
            format!("{mpn} is not in the catalog: {at}"),
            std::iter::once(h.id.clone()).chain(items),
        );
    }
}

/// Contacts that do not take their wire, once per end and size, with the fix when the
/// catalog has a contact of the same family that does.
fn contacts(work: &Work<'_>, ends: &[EndOut], findings: &mut Findings<'_>) {
    let h = work.harness;
    let catalog = work.cx.catalog;
    for end in ends.iter().filter(|e| e.comes_with.is_none()) {
        let item = &end.item;
        // By size, and apart from those the connector's contacts are not for.
        type Wrong<'a> = (Size, Vec<String>, Vec<&'a Wire>);
        let mut wrong: BTreeMap<(bool, String), Wrong<'_>> = BTreeMap::new();
        for pin in end.pins.iter().filter(|p| !p.wires.is_empty()) {
            let wires = on_cavity(work, &item.id, &pin.number);
            let Some(load) = combined(work, &wires) else {
                continue;
            };
            let fits = match &pin.contact {
                Some(mpn) => load.taken_by(catalog.facts(mpn)) != Some(false),
                None => item.contacts.is_empty() || !item.chooses(&pin.number),
            };
            if !fits {
                let entry = wrong
                    .entry((!item.chooses(&pin.number), load.size.token()))
                    .or_insert((load.size, Vec::new(), Vec::new()));
                entry.1.push(pin.number.clone());
                entry.2.extend(wires);
            }
        }
        for ((apart, token), (size, cavities, wires)) in wrong {
            let family = |mpn: &str| {
                catalog
                    .facts(mpn)?
                    .contact_family
                    .as_deref()
                    .map(str::to_lowercase)
            };
            let wanted = item
                .part
                .as_deref()
                .and_then(family)
                .or_else(|| item.contacts.iter().find_map(|c| family(c)));
            // The fix is a contact for the connector, which is none for a pin with a finish of its own.
            let better = wanted.filter(|_| !apart).and_then(|wanted| {
                let fits = |p: &&crate::sources::Part| {
                    p.harness.as_ref().is_some_and(|f| f.role == "contact")
                        && family(&p.mpn).as_ref() == Some(&wanted)
                        && takes(p.harness.as_ref(), size) == Some(true)
                };
                catalog.parts.values().find(fits)
            });
            let action = better.map(|part| {
                let mut choices = item.contacts.clone();
                if !choices.contains(&part.mpn) {
                    choices.push(part.mpn.clone());
                }
                let mut own = item.cavities.clone();
                for cavity in own.iter_mut().filter(|(n, _)| cavities.contains(n)) {
                    cavity.1.contact = None;
                }
                Action::Edit(EditAction {
                    kind: "edit",
                    label: format!("Use {}", part.mpn),
                    ops: vec![json!({ "op": "set-harness-items", "harness": h.id, "list": "ends",
                                      "ids": [item.id], "set": { "contacts": choices, "cavities": own } })],
                })
            });
            let items = wires.iter().map(|w| format!("{}/{}", h.id, w.id));
            let items = items.chain([h.id.clone(), format!("{}/{}", h.id, item.id)]);
            findings.add_with(
                ("harness.contact-gauge", Severity::Error),
                &format!(
                    "{}/{}:{token}{}",
                    h.id,
                    item.id,
                    if apart { ":own" } else { "" }
                ),
                format!(
                    "{}: no {} chosen for pin {} takes {size}",
                    work.end_name(item),
                    if apart || item.finish.is_some() {
                        "terminal"
                    } else {
                        "contact"
                    },
                    listed(&cavities)
                ),
                items,
                action,
            );
        }
        unsealed(work, end, findings);
    }
}

/// Wired cavities of a sealed housing that no seal fits.
fn unsealed(work: &Work<'_>, end: &EndOut, findings: &mut Findings<'_>) {
    let (h, item) = (work.harness, &end.item);
    let unsealed: Vec<String> = end
        .pins
        .iter()
        .filter(|p| !p.wires.is_empty() && item.finish_at(&p.number).is_none())
        .filter(|p| match &p.seal {
            Some(own) => seals(work, own, &on_cavity(work, &item.id, &p.number)) == Some(false),
            None => !item.seals.is_empty(),
        })
        .map(|p| p.number.clone())
        .collect();
    if !unsealed.is_empty() {
        findings.add_grouped(
            ("harness.seal-size", Severity::Warning),
            &format!("{}/{}", h.id, item.id),
            format!(
                "{}: no seal chosen fits the wire on pin {}",
                work.end_name(item),
                listed(&unsealed)
            ),
            [h.id.clone(), format!("{}/{}", h.id, item.id)],
            &unsealed,
        );
    }
}

/// Wires from a pin to a patch connector pin that carries something else.
fn crossed(work: &Work<'_>, findings: &mut Findings<'_>) {
    let h = work.harness;
    let doc = work.cx.document;
    for wire in &h.wires {
        for (near, far) in [(&wire.a, &wire.b), (&wire.b, &wire.a)] {
            let (Some(e), Some(patch)) =
                (h.end(&near.at), h.end(&far.at).and_then(|e| work.patch(e)))
            else {
                continue;
            };
            let (Some(pin), Some(cavity)) = (work.pin(near), far.cavity.as_deref()) else {
                continue;
            };
            let Some(on) = patch.pins.get(cavity) else {
                continue;
            };
            // The pins the links on it have on this connector, or a net of the same name.
            let here = |end: &crate::document::End| {
                Some(end.occ.as_str()) == e.occ.as_deref()
                    && Some(end.conn.as_str()) == e.conn.as_deref()
            };
            let own = pin.net.as_deref().filter(|n| connected(Some(n)));
            let meant = on.iter().any(|p| {
                let Some(link) = doc.connections.iter().find(|c| c.id == p.link) else {
                    return true;
                };
                let Some(intent) = work.cx.intent(&link.id) else {
                    return true;
                };
                let far = intent.far(&p.pin);
                let near = Some(p.pin.as_str());
                let sides = [(&link.a, &intent.a, near), (&link.b, &intent.b, far)];
                sides.into_iter().any(|(end, c, n)| {
                    here(end)
                        && n.is_some_and(|n| {
                            n == pin.number
                                || own.is_some() && c.pin(n).and_then(|q| q.net.as_deref()) == own
                        })
                })
            });
            if !meant {
                let carries = crate::derive::patches::signal(work.cx, patch, cavity);
                findings.add(
                    "harness.patch-mismatch",
                    Severity::Error,
                    &format!("{}/{}", h.id, wire.id),
                    format!(
                        "{}: {} pin {} is on {} pin {cavity}, which carries {}",
                        designator(&wire.id),
                        work.end_name(e),
                        pin.number,
                        patch.name,
                        carries.as_deref().unwrap_or("something else")
                    ),
                    [
                        h.id.clone(),
                        format!("{}/{}", h.id, wire.id),
                        patch.id.clone(),
                    ],
                );
            }
        }
    }
}

fn missing_parts(work: &Work<'_>, ends: &[EndOut], wires: &[WireOut], findings: &mut Findings<'_>) {
    let names = |wanted: &dyn Fn(&&EndOut) -> bool| -> Vec<String> {
        ends.iter()
            .filter(wanted)
            .map(|e| e.designator.clone())
            .collect()
    };
    let housed = |e: &&EndOut| matches!(e.item.kind, EndKind::Connector | EndKind::Patch);
    let housed = |e: &&EndOut| housed(e) && e.comes_with.is_none();
    let bare = names(&|e| housed(e) && e.item.finish.is_none() && e.item.part.is_none());
    whole(
        work,
        ("harness.no-housing", Severity::Warning),
        "no housing chosen for",
        &bare,
        findings,
    );
    // Whether a wired cavity has nothing on its wire, in a housing or with a finish.
    let without = |e: &EndOut, in_housing: bool| {
        e.pins.iter().any(|p| {
            let finish = e.item.finish_at(&p.number);
            let chosen = e.item.chooses(&p.number) && !e.item.contacts.is_empty();
            !p.wires.is_empty()
                && p.contact.is_none()
                && !chosen
                && finish.is_none_or(Finish::gripped)
                && finish.is_none() == in_housing
        })
    };
    let untipped = names(&|e| housed(e) && without(e, false));
    whole(
        work,
        ("harness.no-terminal", Severity::Warning),
        "no terminal chosen for",
        &untipped,
        findings,
    );
    let open = names(&|e| housed(e) && without(e, true));
    whole(
        work,
        ("harness.no-contact", Severity::Warning),
        "no contact chosen for",
        &open,
        findings,
    );
    // Part → the lengths it has none of, and the wires that would take one.
    let mut unlisted: BTreeMap<String, (&str, Vec<&str>, Vec<String>)> = BTreeMap::new();
    for wire in wires.iter().filter(|w| w.length_basis == Some("bundles")) {
        for lengths in [&wire.lengths.a, &wire.lengths.b] {
            let terms = [
                ("insertion depth", &lengths.insertion),
                ("entry length", &lengths.entry),
            ];
            for (what, term) in terms {
                if let Some(mpn) = term.as_ref().and_then(|t| t.missing.as_deref()) {
                    // However it is spelt: the catalog looks it up the same way.
                    let key = token(&mpn.to_lowercase());
                    let (_, lacks, on) =
                        unlisted.entry(key).or_insert((mpn, Vec::new(), Vec::new()));
                    if !lacks.contains(&what) {
                        lacks.push(what);
                    }
                    if on.last() != Some(&wire.designator) {
                        on.push(wire.designator.clone());
                    }
                }
            }
        }
    }
    let h = &work.harness.id;
    for (key, (mpn, lacks, on)) in unlisted {
        findings.add_grouped(
            ("harness.length-unlisted", Severity::Info),
            &format!("{h}:{key}"),
            format!(
                "{mpn} has no {} in the catalog, so the cut may be short: {}",
                lacks.join(" or "),
                listed(&on)
            ),
            std::iter::once(h.clone())
                .chain(on.iter().map(|w| format!("{h}/{}", w.to_lowercase()))),
            &on,
        );
    }
    let sizeless: Vec<String> = wires
        .iter()
        .filter(|w| w.size().is_none() && !w.item.is_shield())
        .map(|w| w.designator.clone())
        .collect();
    whole(
        work,
        ("harness.no-gauge", Severity::Warning),
        "no size given for",
        &sizeless,
        findings,
    );
}

/// Wires straight from one net to another of a different name, unless the link's mapping
/// joins those pins, in which case the link says so.
fn names(work: &Work<'_>, findings: &mut Findings<'_>) {
    let h = work.harness;
    let mut meant: HashSet<[(String, String, String); 2]> = HashSet::new();
    for link in work
        .cx
        .document
        .connections
        .iter()
        .filter(|c| h.links.iter().any(|s| s.link == c.id))
    {
        for (x, y) in work.cx.intent(&link.id).map_or(&[][..], |i| &i.mapping) {
            let end = |e: &crate::document::End, pin: &str| {
                (e.occ.clone(), e.conn.clone(), pin.to_owned())
            };
            let mut key = [end(&link.a, x), end(&link.b, y)];
            key.sort();
            meant.insert(key);
        }
    }
    let mut found = Vec::new();
    for wire in &h.wires {
        let on = |end: &WireEnd| {
            let e = h.end(&end.at)?;
            let net = work
                .pin(end)?
                .net
                .as_deref()
                .filter(|n| connected(Some(n)))?;
            Some((
                (e.occ.clone()?, e.conn.clone()?, end.cavity.clone()?),
                short(net).to_owned(),
            ))
        };
        let (Some((a, net_a)), Some((b, net_b))) = (on(&wire.a), on(&wire.b)) else {
            continue;
        };
        let mut key = [a, b];
        key.sort();
        if !names::same_name(&net_a, &net_b) && !meant.contains(&key) {
            found.push(format!("{} {net_a} ↔ {net_b}", designator(&wire.id)));
        }
    }
    if !found.is_empty() {
        findings.add_grouped(
            ("harness.net-name-differs", Severity::Warning),
            &h.id,
            format!(
                "{}: wires join nets with different names: {}",
                h.name,
                listed(&found)
            ),
            [h.id.as_str()],
            &found,
        );
    }
}

fn pairs(work: &Work<'_>, wires: &[WireOut], findings: &mut Findings<'_>) {
    let mut halves: BTreeMap<(&str, [&str; 2]), [Option<&WireOut>; 2]> = BTreeMap::new();
    let signals: HashSet<&str> = wires.iter().filter_map(|w| w.signal.as_deref()).collect();
    for wire in wires {
        let signal = wire.signal.as_deref();
        let Some((signal, plus)) = signal.and_then(|s| Some((s, names::leg(s, &signals)?))) else {
            continue;
        };
        // The two legs differ in their last character, a plain one.
        let stem = &signal[..signal.len() - 1];
        let mut run = [wire.item.a.at.as_str(), wire.item.b.at.as_str()];
        run.sort_unstable();
        halves.entry((stem, run)).or_default()[usize::from(plus)].get_or_insert(wire);
    }
    let loose: Vec<String> = halves
        .into_values()
        .filter_map(|[n, p]| Some((p?, n?)))
        .filter(|(p, n)| {
            let together = |x: &Option<String>, y: &Option<String>| x.is_some() && x == y;
            !together(&p.item.twist, &n.item.twist) && !together(&p.item.cable, &n.item.cable)
        })
        .map(|(p, n)| format!("{} with {}", p.designator, n.designator))
        .collect();
    if !loose.is_empty() {
        let h = work.harness;
        findings.add_grouped(
            ("harness.pair-untwisted", Severity::Warning),
            &h.id,
            format!(
                "{}: differential pairs that are not twisted: {}",
                h.name,
                listed(&loose)
            ),
            [h.id.as_str()],
            &loose,
        );
    }
}

fn shields(work: &Work<'_>, findings: &mut Findings<'_>) {
    let h = work.harness;
    let ended = |id: &str| {
        h.wires
            .iter()
            .any(|w| w.is_shield() && w.cable.as_deref() == Some(id))
    };
    let open: Vec<String> = h
        .cables
        .iter()
        .filter(|c| c.kind == CableKind::Cable && c.shielded && !c.bought && !ended(&c.id))
        .map(|c| designator(&c.id))
        .collect();
    whole(
        work,
        ("harness.shield-open", Severity::Warning),
        "nothing says where the shield ends on",
        &open,
        findings,
    );
}

/// Splices, resistors and diodes with too few wires to do anything.
fn dangling(work: &Work<'_>, findings: &mut Findings<'_>) {
    let h = work.harness;
    let on = |id: &str, side: Option<&str>| {
        let here = |e: &&WireEnd| e.at == id && e.cavity.as_deref() == side;
        h.wires.iter().flat_map(Wire::ends).filter(here).count()
    };
    let idle: Vec<String> = h
        .nodes
        .iter()
        .filter(|n| match n.kind {
            NodeKind::Branch => false,
            NodeKind::Splice => on(&n.id, None) < 2,
            _ => n.kind.sides().iter().any(|side| on(&n.id, Some(side)) == 0),
        })
        .map(|n| designator(&n.id))
        .collect();
    whole(
        work,
        ("harness.part-unwired", Severity::Warning),
        "too few wires on",
        &idle,
        findings,
    );
}
