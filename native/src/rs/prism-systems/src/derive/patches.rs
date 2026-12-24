//! Patch connectors as the view shows them: what is on each pin and which harnesses plug in,
//! how far each link is wired, and the parts that belong to no one harness.

use super::findings::Findings;
use super::harness::{BomItem, BomUse, SystemBomLine, point_at};
use super::mates::intent;
use super::nets::Union;
use super::{Context, listed};
use crate::connector::Pin;
use crate::document::Connection;
use crate::harness::Harness;
use crate::names::same_name;
use crate::out::{ConnectionOut, PatchOut, PatchPinOut, Severity, StretchOut};
use crate::patch::{Half, Patch, PatchKind, PatchPin, Stretch};
use crate::text::{connected, short, spelt, token};
use std::collections::{BTreeSet, HashMap};

/// What a link pin joins, by what `of` says of a pin: its `a` side's, then its `b` side's.
fn sides(
    cx: &Context<'_>,
    links: &HashMap<&str, &Connection>,
    on: &PatchPin,
    of: impl Fn(&Pin) -> Option<String>,
) -> [Option<String>; 2] {
    let link = links.get(on.link.as_str()).copied();
    let Some((a, b, mapping)) = link.and_then(|l| intent(cx, l)) else {
        return [None, None];
    };
    let far = mapping.iter().find(|(x, _)| *x == on.pin);
    [a.pin(&on.pin), far.and_then(|(_, y)| b.pin(y))].map(|pin| of(pin?))
}

/// The names of the nets a link pin joins.
fn nets(
    cx: &Context<'_>,
    links: &HashMap<&str, &Connection>,
    on: &PatchPin,
) -> [Option<String>; 2] {
    sides(cx, links, on, |pin| {
        let net = pin.net.as_deref().filter(|n| connected(Some(n)))?;
        Some(spelt(short(net)).into_owned())
    })
}

/// What a patch pin carries: a net, or else what a unit calls its own pin.
pub(super) fn signal(cx: &Context<'_>, patch: &Patch, pin: &str) -> Option<String> {
    let links: HashMap<&str, &Connection> = cx
        .document
        .connections
        .iter()
        .map(|c| (c.id.as_str(), c))
        .collect();
    signal_indexed(cx, &links, patch, pin)
}

fn signal_indexed(
    cx: &Context<'_>,
    links: &HashMap<&str, &Connection>,
    patch: &Patch,
    pin: &str,
) -> Option<String> {
    let on = patch.pins.get(pin)?;
    let own = |p: &PatchPin| sides(cx, links, p, |pin| pin.own_name().map(str::to_owned));
    let first = |of: &dyn Fn(&PatchPin) -> [Option<String>; 2]| {
        on.iter().find_map(|p| of(p).into_iter().flatten().next())
    };
    first(&|p| nets(cx, links, p)).or_else(|| first(&own))
}

/// Where `pin` of `link` is at one end of a stretch, in the harness that carries it.
fn at(
    cx: &Context<'_>,
    harness: &Harness,
    link: &Connection,
    stretch: &Stretch,
    (a, b): (&str, &str),
) -> Option<[String; 2]> {
    let [from, to] = link.stops(stretch)?;
    let find = |stop, patch: &Option<String>, own: &str| {
        let end = harness
            .ends
            .iter()
            .find(|e| e.stop().as_ref() == Some(&stop))?;
        let cavity = match patch {
            Some(id) => cx.document.patch(id)?.pin_of(&link.id, a)?,
            None => own,
        };
        Some(point_at(harness, &end.id, cavity))
    };
    Some([find(from, &stretch.from, a)?, find(to, &stretch.to, b)?])
}

/// Say on every link which harness carries each stretch, and how many of its pins are wired.
/// `wiring` holds what the wires of all the harnesses join.
pub(super) fn progress(cx: &Context<'_>, wiring: &mut Union, connections: &mut [ConnectionOut]) {
    let by_id: HashMap<&str, &Connection> = cx
        .document
        .connections
        .iter()
        .map(|c| (c.id.as_str(), c))
        .collect();
    let mut stretches_by_link: HashMap<&str, Vec<&Stretch>> = HashMap::new();
    for stretch in cx.document.harnesses.iter().flat_map(|h| &h.links) {
        stretches_by_link
            .entry(stretch.link.as_str())
            .or_default()
            .push(stretch);
    }
    for entry in connections.iter_mut().filter(|c| c.kind == "link") {
        let Some(&link) = by_id.get(entry.id.as_str()) else {
            continue;
        };
        let mut found: Vec<StretchOut> = Vec::new();
        let blank = |stretch: Stretch| StretchOut {
            harness: cx.document.harness_of(&stretch).map(|h| h.id.clone()),
            from: stretch.from,
            to: stretch.to,
            pins: 0,
            wired: 0,
        };
        if entry.basis == Some("wires") {
            entry.wired = entry.pins.len();
            entry.stretches = link.way(cx.document, None).into_iter().map(blank).collect();
            for stretch in &mut entry.stretches {
                (stretch.pins, stretch.wired) = (entry.wired, entry.wired);
            }
            continue;
        }
        let pairs = intent(cx, link).map(|(_, _, m)| m).unwrap_or_default();
        if pairs.is_empty() {
            found.extend(link.way(cx.document, None).into_iter().map(blank));
        }
        for (a, b) in &pairs {
            let mut ends: Option<[String; 2]> = None;
            let mut whole = true;
            for stretch in link.way(cx.document, Some(a)) {
                let same = |s: &StretchOut| s.from == stretch.from && s.to == stretch.to;
                let row = found.iter().position(same).unwrap_or_else(|| {
                    found.push(blank(stretch.clone()));
                    found.len() - 1
                });
                let points = cx
                    .document
                    .harness_of(&stretch)
                    .and_then(|h| at(cx, h, link, &stretch, (a, b)));
                let joined = points.as_ref().is_some_and(|[x, y]| wiring.same(x, y));
                found[row].pins += 1;
                found[row].wired += usize::from(joined);
                whole &= joined;
                if let Some([x, y]) = points {
                    ends = Some([ends.map_or(x, |[first, _]| first), y]);
                }
            }
            entry.wired += usize::from(whole && ends.is_some());
        }
        if let Some(extras) = stretches_by_link.get(link.id.as_str()) {
            for stretch in extras {
                let same = |s: &StretchOut| s.from == stretch.from && s.to == stretch.to;
                if !found.iter().any(same) {
                    found.push(blank((*stretch).clone()));
                }
            }
        }
        entry.stretches = found;
    }
}

/// Every patch connector, and what is wrong with it.
pub(super) fn patches(cx: &Context<'_>, findings: &mut Findings<'_>) -> Vec<PatchOut> {
    let doc = cx.document;
    let links: HashMap<&str, &Connection> =
        doc.connections.iter().map(|c| (c.id.as_str(), c)).collect();
    doc.patches
        .iter()
        .map(|patch| {
            conflicts(cx, &links, patch, findings);
            unassigned(cx, patch, findings);
            if patch.kind == PatchKind::FeedThrough && patch.part.is_none() {
                findings.add(
                    "patch.no-part",
                    Severity::Warning,
                    &patch.id,
                    format!("{}: no part chosen for the feed-through", patch.name),
                    [patch.id.as_str()],
                );
            }
            let on_half = |half: Half| {
                let plugged = doc.harnesses.iter().filter_map(move |h| {
                    let here = |e: &&crate::harness::HarnessEnd| {
                        e.patch.as_deref() == Some(patch.id.as_str()) && e.half == Some(half)
                    };
                    Some((h, h.ends.iter().find(here)?))
                });
                plugged.collect::<Vec<_>>()
            };
            let halves = [on_half(Half::A), on_half(Half::B)];
            for (h, _) in &halves[0] {
                if halves[1].iter().any(|(other, _)| other.id == h.id) {
                    findings.add(
                        "patch.bypassed",
                        Severity::Warning,
                        &format!("{}/{}", patch.id, h.id),
                        format!("{} is on both halves of {}", h.name, patch.name),
                        [patch.id.as_str(), h.id.as_str()],
                    );
                }
            }
            let index_half = |half: usize| {
                let mut map: HashMap<&str, Vec<String>> = HashMap::new();
                for (h, e) in &halves[half] {
                    for w in &h.wires {
                        for x in w.ends() {
                            if x.at == e.id
                                && let Some(pin) = x.cavity.as_deref()
                            {
                                map.entry(pin)
                                    .or_default()
                                    .push(format!("{}/{}", h.id, w.id));
                            }
                        }
                    }
                }
                map
            };
            let [mut wires_a, mut wires_b] = [index_half(0), index_half(1)];
            PatchOut {
                id: patch.id.clone(),
                name: patch.name.clone(),
                kind: patch.kind,
                mounting: patch.mounting,
                pin_count: patch.pin_count,
                part: patch.part.clone(),
                harnesses: [0, 1].map(|i| halves[i].iter().map(|(h, _)| h.id.clone()).collect()),
                pins: (1..=patch.pin_count)
                    .map(|n| {
                        let number = n.to_string();
                        PatchPinOut {
                            on: patch.pins.get(&number).cloned().unwrap_or_default(),
                            net: signal_indexed(cx, &links, patch, &number),
                            a: wires_a.remove(number.as_str()).unwrap_or_default(),
                            b: wires_b.remove(number.as_str()).unwrap_or_default(),
                            number,
                        }
                    })
                    .collect(),
            }
        })
        .collect()
}

/// What the units of each link on a patch pin call their own pins.
fn own_names(
    cx: &Context<'_>,
    links: &HashMap<&str, &Connection>,
    on: &[PatchPin],
) -> Vec<BTreeSet<String>> {
    let own = |p| sides(cx, links, p, |pin| pin.own_name().map(str::to_owned));
    let sets = on.iter().map(|p| own(p).into_iter().flatten().collect());
    sets.filter(|s: &BTreeSet<_>| !s.is_empty()).collect()
}

/// Pins with nets on them that do not meet: no name in common.
fn conflicts(
    cx: &Context<'_>,
    links: &HashMap<&str, &Connection>,
    patch: &Patch,
    findings: &mut Findings<'_>,
) {
    let mut wrong = Vec::new();
    for (pin, on) in patch.pins.iter().filter(|(_, on)| on.len() > 1) {
        let sets = on.iter().map(|p| {
            let names = nets(cx, links, p).into_iter().flatten();
            names.collect::<BTreeSet<_>>()
        });
        let sets: Vec<_> = sets.filter(|s| !s.is_empty()).collect();
        // Between units, what they call their own pins is all there is to go by.
        let units = sets.is_empty();
        let sets = if units {
            own_names(cx, links, on)
        } else {
            sets
        };
        let meet = |x: &BTreeSet<String>, y: &BTreeSet<String>| {
            !x.is_disjoint(y) || (units && x.iter().any(|n| y.iter().any(|m| same_name(n, m))))
        };
        let apart = |s: &BTreeSet<String>| sets.first().is_some_and(|f| !meet(f, s));
        if sets.iter().any(apart) {
            let all: BTreeSet<&str> = sets.iter().flatten().map(String::as_str).collect();
            let all: Vec<&str> = all.into_iter().collect();
            wrong.push(format!("{pin} ({})", all.join(", ")));
        }
    }
    if !wrong.is_empty() {
        findings.add_grouped(
            ("patch.pin-conflict", Severity::Error),
            &patch.id,
            format!("{}: different nets on pin {}", patch.name, listed(&wrong)),
            [patch.id.as_str()],
            &wrong,
        );
    }
}

/// Links that go through it with pins on none of its pins, and no harness taking them past it.
fn unassigned(cx: &Context<'_>, patch: &Patch, findings: &mut Findings<'_>) {
    let through = |c: &&Connection| c.through.iter().any(|t| t.patch == patch.id);
    for link in cx.document.connections.iter().filter(through) {
        let pairs = intent(cx, link).map(|(_, _, m)| m).unwrap_or_default();
        let lost: Vec<String> = pairs
            .into_iter()
            .map(|(a, _)| a)
            .filter(|a| patch.pin_of(&link.id, a).is_none())
            .filter(|a| {
                let way = link.way(cx.document, Some(a));
                way.iter().any(|s| cx.document.harness_of(s).is_none())
            })
            .collect();
        if !lost.is_empty() {
            findings.add_grouped(
                ("patch.no-pin", Severity::Warning),
                &format!("{}/{}", patch.id, link.id),
                format!(
                    "{}: {} of {}'s pins have no pin on it: {}",
                    patch.name,
                    lost.len(),
                    link.id.to_uppercase(),
                    listed(&lost)
                ),
                [patch.id.as_str(), link.id.as_str()],
                &lost,
            );
        }
    }
}

/// The parts no harness brings: feed-throughs and connector savers.
pub(super) fn parts(cx: &Context<'_>, findings: &mut Findings<'_>) -> Vec<SystemBomLine> {
    let mut lines: Vec<SystemBomLine> = Vec::new();
    let mut add = |kind: &str, mpn: Option<&str>, id: &str, name: String| {
        let item = BomItem {
            id: id.to_owned(),
            name,
        };
        let same = |l: &&mut SystemBomLine| l.kind == kind && l.mpn.as_deref() == mpn;
        if let Some(line) = lines.iter_mut().find(same) {
            line.quantity += 1;
            line.uses[0].quantity += 1;
            line.uses[0].items.push(item);
            return;
        }
        let part = mpn.and_then(|m| cx.catalog.by_mpn(m));
        lines.push(SystemBomLine {
            kind: kind.to_owned(),
            mpn: mpn.map(str::to_owned),
            manufacturer: part.and_then(|p| p.manufacturer.clone()),
            description: None,
            quantity: 1,
            length_mm: None,
            unknown_lengths: 0,
            uses: vec![BomUse {
                harness: None,
                quantity: 1,
                length_mm: None,
                unknown_lengths: 0,
                items: vec![item],
            }],
        });
    };
    let through = |p: &&Patch| p.kind == PatchKind::FeedThrough;
    for patch in cx.document.patches.iter().filter(through) {
        add(
            "feed-through",
            patch.part.as_deref(),
            &patch.id,
            patch.name.clone(),
        );
    }
    for (key, saver) in &cx.document.savers {
        let name = place_name(cx, key.split_once('/').unwrap_or((key, "")));
        if saver.part.is_none() {
            let items = [key.split('/').next().unwrap_or(key)];
            findings.add(
                "saver.no-part",
                Severity::Warning,
                &token(key),
                format!("{name}: no part chosen for the connector saver"),
                items,
            );
        }
        add("connector-saver", saver.part.as_deref(), key, name);
    }
    lines
}

/// `RADIO J4`, or a patch connector's name.
pub(super) fn place_name(cx: &Context<'_>, (at, conn): (&str, &str)) -> String {
    match cx.document.patch(at) {
        Some(patch) => patch.name.clone(),
        None => format!("{} {conn}", cx.name(at)),
    }
}
