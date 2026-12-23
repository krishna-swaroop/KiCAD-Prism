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
use crate::out::{ConnectionOut, PatchOut, PatchPinOut, Severity, StretchOut};
use crate::patch::{Half, Patch, PatchKind, PatchPin, Stretch};
use crate::text::{connected, short, token};
use std::collections::BTreeSet;

/// What a link pin joins, by what `of` says of a pin: its `a` side's, then its `b` side's.
fn sides(
    cx: &Context<'_>,
    on: &PatchPin,
    of: impl Fn(&Pin) -> Option<String>,
) -> [Option<String>; 2] {
    let link = cx.document.connections.iter().find(|c| c.id == on.link);
    let Some((a, b, mapping)) = link.and_then(|l| intent(cx, l)) else {
        return [None, None];
    };
    let far = mapping.iter().find(|(x, _)| *x == on.pin);
    [a.pin(&on.pin), far.and_then(|(_, y)| b.pin(y))].map(|pin| of(pin?))
}

/// The names of the nets a link pin joins.
fn nets(cx: &Context<'_>, on: &PatchPin) -> [Option<String>; 2] {
    sides(cx, on, |pin| {
        let net = pin.net.as_deref().filter(|n| connected(Some(n)))?;
        Some(short(net).to_owned())
    })
}

/// What a patch pin carries: a net, or else what a unit calls its own pin.
pub(super) fn signal(cx: &Context<'_>, patch: &Patch, pin: &str) -> Option<String> {
    let on = patch.pins.get(pin)?;
    let own = |p: &PatchPin| sides(cx, p, |pin| pin.own_name().map(str::to_owned));
    let first = |of: &dyn Fn(&PatchPin) -> [Option<String>; 2]| {
        on.iter().find_map(|p| of(p).into_iter().flatten().next())
    };
    first(&|p| nets(cx, p)).or_else(|| first(&own))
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
    for entry in connections.iter_mut().filter(|c| c.kind == "link") {
        let Some(link) = cx.document.connections.iter().find(|c| c.id == entry.id) else {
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
                let joined = points
                    .as_ref()
                    .is_some_and(|[x, y]| wiring.find(x) == wiring.find(y));
                found[row].pins += 1;
                found[row].wired += usize::from(joined);
                whole &= joined;
                if let Some([x, y]) = points {
                    ends = Some([ends.map_or(x, |[first, _]| first), y]);
                }
            }
            entry.wired += usize::from(whole && ends.is_some());
        }
        for stretch in cx.document.harnesses.iter().flat_map(|h| &h.links) {
            let same = |s: &StretchOut| s.from == stretch.from && s.to == stretch.to;
            if stretch.link == link.id && !found.iter().any(same) {
                found.push(blank(stretch.clone()));
            }
        }
        entry.stretches = found;
    }
}

/// Every patch connector, and what is wrong with it.
pub(super) fn patches(cx: &Context<'_>, findings: &mut Findings<'_>) -> Vec<PatchOut> {
    let doc = cx.document;
    doc.patches
        .iter()
        .map(|patch| {
            conflicts(cx, patch, findings);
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
            let wires = |half: usize, pin: &str| -> Vec<String> {
                let on = halves[half].iter().flat_map(|(h, e)| {
                    let here = |w: &&crate::harness::Wire| {
                        w.ends()
                            .iter()
                            .any(|x| x.at == e.id && x.cavity.as_deref() == Some(pin))
                    };
                    let wires = h.wires.iter().filter(here);
                    wires.map(|w| format!("{}/{}", h.id, w.id))
                });
                on.collect()
            };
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
                            net: signal(cx, patch, &number),
                            a: wires(0, &number),
                            b: wires(1, &number),
                            number,
                        }
                    })
                    .collect(),
            }
        })
        .collect()
}

/// Pins with nets on them that do not meet: no name in common.
fn conflicts(cx: &Context<'_>, patch: &Patch, findings: &mut Findings<'_>) {
    let mut wrong = Vec::new();
    for (pin, on) in patch.pins.iter().filter(|(_, on)| on.len() > 1) {
        let sets = on.iter().map(|p| {
            let names = nets(cx, p).into_iter().flatten();
            names.collect::<BTreeSet<_>>()
        });
        let sets: Vec<_> = sets.filter(|s| !s.is_empty()).collect();
        let apart = |s: &BTreeSet<String>| sets.first().is_some_and(|f| f.is_disjoint(s));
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
