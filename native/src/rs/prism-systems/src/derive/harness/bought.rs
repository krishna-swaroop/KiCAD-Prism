//! Connectors and cables bought with their wires in them. Such a wire follows the pinout the
//! catalog has for its part: its color, its size and how long it can be.

use super::checks::whole;
use super::out::{EndOut, WireOut};
use super::size::Size;
use super::{Findings, Work};
use crate::derive::{Context, listed};
use crate::harness::{Cable, Finish, Harness, HarnessEnd, Wire, WireEnd, designator};
use crate::out::{Action, EditAction, Severity};
use crate::sources::{Pinout, PinoutWire};
use serde_json::json;
use std::collections::{HashMap, HashSet};

/// The part a wire is bought with.
#[derive(Clone, Copy)]
pub(super) struct From<'a> {
    /// The connector's end or the cable.
    pub id: &'a str,
    pub part: Option<&'a str>,
    pub pinout: Option<&'a Pinout>,
    /// The wire of the pinout it is; None while it matches none.
    pub is: Option<&'a PinoutWire>,
    /// Both its ends are made, so nobody cuts it.
    pub whole: bool,
}

/// What a harness has of them.
#[derive(Default)]
pub(super) struct Bought<'a> {
    wires: HashMap<&'a str, From<'a>>,
}

fn pinout<'a>(cx: &Context<'a>, part: Option<&str>) -> Option<&'a Pinout> {
    cx.catalog.by_mpn(part?)?.pinout.as_ref()
}

fn pins(wire: &Wire) -> Option<(&str, &str)> {
    wire.a.cavity.as_deref().zip(wire.b.cavity.as_deref())
}

/// A cable's cores, without its shield.
fn cores<'a>(h: &'a Harness, cable: &str) -> Vec<&'a Wire> {
    let inside = |w: &&Wire| w.cable.as_deref() == Some(cable) && !w.is_shield();
    h.wires.iter().filter(inside).collect()
}

/// The wire of a cable's pinout each of its cores is. The pinout may be written from either
/// end: the way round that more cores agree with counts.
fn matched<'a>(
    h: &'a Harness,
    cable: &str,
    pinout: &'a Pinout,
) -> Vec<(&'a Wire, Option<&'a PinoutWire>)> {
    let cores = cores(h, cable);
    let Some(first) = cores.first().map(|w| w.a.at.as_str()) else {
        return Vec::new();
    };
    let way = |turned: bool| {
        let mut taken = HashSet::new();
        let each = cores.iter().map(|&core| {
            let on = pins(core).map(|(a, b)| {
                if (core.a.at == first) == turned {
                    (b, a)
                } else {
                    (a, b)
                }
            });
            let found = pinout.wires.iter().position(|w| {
                on.is_some_and(|(pin, to)| w.pin == pin && w.to.as_deref() == Some(to))
            });
            (core, found.filter(|at| taken.insert(*at)))
        });
        each.map(|(core, at)| (core, at.map(|at| &pinout.wires[at])))
            .collect::<Vec<_>>()
    };
    // A crossed pair agrees either way round, and then its colors tell.
    let agree = |each: &[(&Wire, Option<&PinoutWire>)]| {
        let found = each.iter().filter_map(|(w, p)| Some((w, (*p)?)));
        let alike = found.clone().filter(|(w, p)| p.colors(w)).count();
        (found.count(), alike)
    };
    let (straight, turned) = (way(false), way(true));
    if agree(&turned) > agree(&straight) {
        turned
    } else {
        straight
    }
}

/// The wire of a pre-wired connector's pinout each wire on it is. A pin has one wire.
fn on_end<'a>(
    h: &'a Harness,
    end: &'a HarnessEnd,
    pinout: Option<&'a Pinout>,
) -> Vec<(&'a Wire, Option<&'a PinoutWire>)> {
    let mut taken = HashSet::new();
    let here = |w: &'a Wire| {
        // A core belongs to its cable, which is a finding of its own.
        if w.cable.is_some() {
            return None;
        }
        let on = w.ends().into_iter().find(|e| e.at == end.id)?;
        let cavity = on.cavity.as_deref()?;
        let found = pinout.and_then(|p| p.wires.iter().find(|w| w.pin == cavity));
        Some((w, found.filter(|_| taken.insert(cavity))))
    };
    h.wires.iter().filter_map(here).collect()
}

impl<'a> Bought<'a> {
    pub fn of(cx: &Context<'a>, h: &'a Harness) -> Self {
        let mut wires = HashMap::new();
        for cable in h.cables.iter().filter(|c| c.bought) {
            let part = cable.part.as_deref();
            let pinout = pinout(cx, part);
            let from = From {
                id: &cable.id,
                part,
                pinout,
                is: None,
                whole: true,
            };
            let inside = h.wires.iter();
            for wire in inside.filter(|w| w.cable.as_deref() == Some(cable.id.as_str())) {
                wires.insert(wire.id.as_str(), from);
            }
            for (wire, is) in pinout
                .map(|p| matched(h, &cable.id, p))
                .into_iter()
                .flatten()
            {
                wires.insert(&wire.id, From { is, ..from });
            }
        }
        for end in h.ends.iter().filter(|e| e.prewired()) {
            let part = end.part.as_deref();
            let pinout = pinout(cx, part);
            for (wire, is) in on_end(h, end, pinout) {
                wires.entry(wire.id.as_str()).or_insert(From {
                    id: &end.id,
                    part,
                    pinout,
                    is,
                    whole: false,
                });
            }
        }
        Self { wires }
    }

    pub fn from(&self, wire: &Wire) -> Option<&From<'a>> {
        self.wires.get(wire.id.as_str())
    }
}

impl From<'_> {
    pub fn size(&self) -> Option<Size> {
        self.is.and_then(PinoutWire::size)
    }

    pub fn length_mm(&self) -> Option<f64> {
        self.pinout.and_then(|p| p.length_mm)
    }
}

impl PinoutWire {
    fn size(&self) -> Option<Size> {
        Size::typed(self.awg, self.mm2)
    }

    /// Whether a wire has its colors; one the catalog has no color for takes any.
    fn colors(&self, wire: &Wire) -> bool {
        let plain = |c: &Option<String>| c.as_deref().map(|c| c.trim().to_lowercase());
        self.color.is_none()
            || plain(&wire.color) == plain(&self.color)
                && plain(&wire.stripe) == plain(&self.stripe)
    }
}

impl Pinout {
    /// `4 × 28 AWG, 300 mm`.
    pub(super) fn described(&self) -> Option<String> {
        let mut sizes: Vec<(Option<String>, usize)> = Vec::new();
        for wire in &self.wires {
            let size = wire.size().map(|s| s.to_string());
            match sizes.iter_mut().find(|(s, _)| *s == size) {
                Some((_, count)) => *count += 1,
                None => sizes.push((size, 1)),
            }
        }
        let counted = sizes.into_iter().map(|(size, count)| match size {
            Some(size) => format!("{count} × {size}"),
            None if count == 1 => "1 wire".to_owned(),
            None => format!("{count} wires"),
        });
        let words: Vec<String> = counted.chain(self.length()).collect();
        (!words.is_empty()).then(|| words.join(", "))
    }

    /// `500 mm`.
    pub(super) fn length(&self) -> Option<String> {
        self.length_mm.map(|mm| format!("{mm} mm"))
    }
}

/// A connector or cable bought with its wires, as its findings see it.
struct Item<'a> {
    id: &'a str,
    part: Option<&'a str>,
    wires: Vec<&'a Wire>,
    pinout: Option<&'a Pinout>,
    cable: bool,
}

pub(super) fn check(
    work: &Work<'_>,
    ends: &[EndOut],
    wires: &[WireOut],
    findings: &mut Findings<'_>,
) {
    let h = work.harness;
    let cables = h.cables.iter().filter(|c| c.bought).map(|c| Item {
        id: &c.id,
        part: c.part.as_deref(),
        wires: cores(h, &c.id),
        pinout: pinout(work.cx, c.part.as_deref()),
        cable: true,
    });
    let connectors = h
        .ends
        .iter()
        .filter(|e| e.prewired() && h.cable_at(&e.id).is_none());
    let connectors = connectors.map(|e| Item {
        id: &e.id,
        part: e.part.as_deref(),
        wires: on_end(h, e, None).into_iter().map(|(w, _)| w).collect(),
        pinout: pinout(work.cx, e.part.as_deref()),
        cable: false,
    });
    let mut unchosen = Vec::new();
    for item in connectors.chain(cables) {
        let Some(part) = item.part else {
            unchosen.push(designator(item.id));
            continue;
        };
        let Some(pinout) = item.pinout else {
            // That the catalog has no such part is said elsewhere.
            if work.cx.catalog.by_mpn(part).is_some() {
                item.say(
                    work,
                    ("harness.pinout-missing", Severity::Warning),
                    format!("{part} has no pinout in the catalog, so nothing checks its wires"),
                    &[],
                    None,
                    findings,
                );
            }
            continue;
        };
        unlike(work, &item, pinout, findings);
        looks(work, &item, findings);
        short(work, &item, pinout, wires, findings);
    }
    let code = ("harness.no-bought-part", Severity::Warning);
    whole(work, code, "no part chosen for", &unchosen, findings);
    strangers(work, ends, findings);
    unjoined(work, findings);
}

impl Item<'_> {
    fn say(
        &self,
        work: &Work<'_>,
        code: (&'static str, Severity),
        detail: String,
        on: &[&Wire],
        action: Option<Action>,
        findings: &mut Findings<'_>,
    ) {
        let h = &work.harness.id;
        let at = format!("{h}/{}", self.id);
        let wires = on.iter().map(|w| format!("{h}/{}", w.id));
        findings.add_with(
            code,
            &at,
            format!("{}: {detail}", designator(self.id)),
            [h.clone(), at.clone()].into_iter().chain(wires),
            action,
        );
    }
}

fn named(wires: &[&Wire]) -> String {
    listed(&wires.iter().map(|w| designator(&w.id)).collect::<Vec<_>>())
}

/// Wires the part does not have, and for a cable also those it joins and the harness does not.
fn unlike(work: &Work<'_>, item: &Item<'_>, pinout: &Pinout, findings: &mut Findings<'_>) {
    let part = item.part.unwrap_or_default();
    let code = ("harness.pinout-mismatch", Severity::Warning);
    if pinout.is_cable() != item.cable {
        let detail = if item.cable {
            format!("{part} has a connector at one end only")
        } else {
            format!("{part} is a ready-made cable with a connector at both ends")
        };
        item.say(work, code, detail, &[], None, findings);
        return;
    }
    let is = |w: &Wire| work.bought.from(w).and_then(|f| f.is);
    let wrong: Vec<&Wire> = item
        .wires
        .iter()
        .copied()
        .filter(|w| is(w).is_none())
        .collect();
    let mut said = Vec::new();
    if !wrong.is_empty() {
        said.push(format!("has no wire for {}", named(&wrong)));
    }
    if item.cable {
        let used: Vec<&PinoutWire> = item.wires.iter().filter_map(|w| is(w)).collect();
        let extra = pinout.wires.iter().filter(|w| !used.contains(w));
        let extra: Vec<String> = extra
            .map(|w| format!("{} to {}", w.pin, w.to.as_deref().unwrap_or("nothing")))
            .collect();
        if !extra.is_empty() {
            said.push(format!("also joins pin {}", listed(&extra)));
        }
    }
    if !said.is_empty() {
        let detail = format!("{part} {}", said.join(", and "));
        item.say(work, code, detail, &wrong, None, findings);
    }
}

/// Wires given other colors, sizes or lengths than the part's, with the fix.
fn looks(work: &Work<'_>, item: &Item<'_>, findings: &mut Findings<'_>) {
    let mut ops = Vec::new();
    let mut unlike = Vec::new();
    for &wire in &item.wires {
        let Some(given) = work.bought.from(wire).and_then(|f| f.is) else {
            continue;
        };
        let colored = given.colors(wire);
        let typed = Size::typed(wire.awg, wire.mm2);
        let sized = typed.is_none() || given.size().is_none_or(|s| typed == Some(s));
        // A ready-made cable is as long as the catalog says, whatever was typed for its cores.
        let fixed = item.cable && item.pinout.is_some_and(|p| p.length_mm.is_some());
        let long = !fixed || wire.length_mm.is_none();
        if colored && sized && long {
            continue;
        }
        let mut set = json!({});
        if !colored {
            set["color"] = json!(given.color);
            set["stripe"] = json!(given.stripe);
        }
        if !sized {
            set["awg"] = json!(null);
            set["mm2"] = json!(null);
        }
        if !long {
            set["lengthMm"] = json!(null);
        }
        ops.push(
            json!({ "op": "set-harness-items", "harness": work.harness.id,
                         "list": "wires", "ids": [wire.id], "set": set }),
        );
        unlike.push(wire);
    }
    if unlike.is_empty() {
        return;
    }
    let part = item.part.unwrap_or_default();
    let detail = format!(
        "{part} has another color, size or length for {}",
        named(&unlike)
    );
    let action = Action::Edit(EditAction {
        kind: "edit",
        label: "Use the part's".to_owned(),
        ops,
    });
    let code = ("harness.pinout-look", Severity::Warning);
    item.say(work, code, detail, &unlike, Some(action), findings);
}

/// Wires that have further to go than the part is long.
fn short(
    work: &Work<'_>,
    item: &Item<'_>,
    pinout: &Pinout,
    wires: &[WireOut],
    findings: &mut Findings<'_>,
) {
    let Some(most) = pinout.length_mm else {
        return;
    };
    let needs = |w: &Wire| {
        let out = wires.iter().find(|o| o.item.id == w.id)?;
        if item.cable {
            out.lengths.bundles_mm
        } else {
            out.cut_mm
        }
    };
    let long = item.wires.iter().copied();
    let long: Vec<(&Wire, f64)> = long
        .filter(|w| work.bought.from(w).is_some_and(|f| f.id == item.id))
        .filter_map(|w| Some((w, needs(w).filter(|mm| *mm > most)?)))
        .collect();
    let Some(longest) = long.iter().map(|(_, mm)| *mm).reduce(f64::max) else {
        return;
    };
    let over: Vec<&Wire> = long.into_iter().map(|(w, _)| w).collect();
    let part = item.part.unwrap_or_default();
    let detail = format!(
        "{part} is {most} mm long, too short for {}: {longest} mm",
        named(&over)
    );
    let code = ("harness.bought-short", Severity::Warning);
    item.say(work, code, detail, &over, None, findings);
}

/// Wires on a connector that a ready-made cable already brings.
fn strangers(work: &Work<'_>, ends: &[EndOut], findings: &mut Findings<'_>) {
    let h = work.harness;
    for end in ends {
        let Some(cable) = &end.comes_with else {
            continue;
        };
        let on = |e: &&WireEnd| e.at == end.item.id && e.cavity.is_some();
        let other = |w: &&Wire| w.cable.as_ref() != Some(cable) && w.ends().iter().any(on);
        let others: Vec<&Wire> = h.wires.iter().filter(other).collect();
        if others.is_empty() {
            continue;
        }
        let at = format!("{}/{}", h.id, end.item.id);
        let wires = others.iter().map(|w| format!("{}/{}", h.id, w.id));
        findings.add(
            "harness.bought-other-wire",
            Severity::Warning,
            &at,
            format!(
                "{} comes ready-made with {}, which has no place for {}",
                end.designator,
                designator(cable),
                named(&others)
            ),
            [h.id.clone(), at.clone()].into_iter().chain(wires),
        );
    }
}

/// Wires that two bought parts both bring, where a splice has to join them.
fn unjoined(work: &Work<'_>, findings: &mut Findings<'_>) {
    let h = work.harness;
    let prewired =
        |e: &&WireEnd| e.cavity.is_some() && h.end(&e.at).is_some_and(HarnessEnd::prewired);
    let twice = |w: &&Wire| {
        let brought = w.ends().into_iter().filter(prewired).count();
        brought + usize::from(w.cable.is_some()) > 1
    };
    let both: Vec<&Wire> = h.wires.iter().filter(twice).collect();
    if both.is_empty() {
        return;
    }
    let wires = both.iter().map(|w| format!("{}/{}", h.id, w.id));
    findings.add(
        "harness.bought-unjoined",
        Severity::Warning,
        &h.id,
        format!(
            "{}: a pre-wired connector brings its own wire, so a splice has to join {}",
            h.name,
            named(&both)
        ),
        std::iter::once(h.id.clone()).chain(wires),
    );
}

impl HarnessEnd {
    /// Whether its connector is bought with wires in it.
    pub(crate) fn prewired(&self) -> bool {
        self.finish == Some(Finish::Prewired)
    }
}

impl Harness {
    /// The ready-made cable whose connector an end is.
    pub(crate) fn cable_at(&self, end: &str) -> Option<&Cable> {
        self.cables.iter().filter(|c| c.bought).find(|c| {
            let inside = self
                .wires
                .iter()
                .filter(|w| w.cable.as_ref() == Some(&c.id));
            let mut on = inside.flat_map(Wire::ends);
            on.any(|e| e.at == end && e.cavity.is_some()) && self.end(end).is_some()
        })
    }

    /// Whether an end takes a housing of its own.
    pub(crate) fn housed(&self, end: &HarnessEnd) -> bool {
        end.finish.is_none() && self.cable_at(&end.id).is_none()
    }
}
