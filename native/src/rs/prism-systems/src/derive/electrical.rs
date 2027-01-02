//! What the boards' own names and symbols say goes wrong on a net that crosses them: a supply on
//! ground, an enable that is active-low on one board only, two outputs together.
//!
//! Each check speaks only where the boards' data is plain, and stays quiet otherwise: a name can
//! follow any convention, and a symbol's pin types are only as good as whoever drew it.

use super::HarnessOut;
use super::findings::Findings;
use super::nets::{Union, net_nodes};
use super::{Context, node, pin_key};
use crate::board::{Component, ComponentPin};
use crate::names::{Rail, about, active_low, control, leg, rail};
use crate::out::{Net, Severity};
use crate::sources::{Sources, Status, board_key};
use crate::text::{connected, py_str, short};
use std::collections::{BTreeMap, BTreeSet, HashMap, HashSet};

/// The highest supply a logic input is commonly tied to.
const LOGIC_VOLTS: f64 = 5.5;

/// A component pin on a net, on the board `occ`.
struct On<'a> {
    occ: &'a str,
    component: &'a Component,
    pin: &'a ComponentPin,
    /// The symbol's pin type, or "" when the symbol's types cannot be believed.
    kind: &'a str,
}

impl On<'_> {
    fn label(&self, cx: &Context<'_>) -> String {
        let (reference, pad) = (py_str(&self.component.reference), py_str(&self.pin.pad));
        format!("{} {reference}.{pad}", cx.name(self.occ))
    }
}

/// The boards' parts on the nets asked for, and every net name each occurrence has.
struct Parts<'a> {
    on: HashMap<(&'a str, &'a str), Vec<On<'a>>>,
    names: HashMap<&'a str, HashSet<&'a str>>,
    /// `(occ, net)` → connector names touching that net, plus sets of connected/exported connectors.
    conns_on_net: HashMap<(&'a str, &'a str), Vec<&'a str>>,
    connected_conns: HashSet<(&'a str, &'a str)>,
    exported_conns: HashSet<(&'a str, &'a str)>,
}

/// One occurrence's name for a system net.
pub(super) struct Named<'a> {
    occ: &'a str,
    pub(super) name: &'a str,
    pub(super) rail: Option<Rail>,
}

fn net_of(pin: &ComponentPin) -> Option<&str> {
    let first = pin.nets.as_ref()?.first()?.as_str();
    connected(Some(first)).then_some(first)
}

/// A symbol that calls one of its ground pins an output had its types filled in by a tool.
fn believable(component: &Component) -> bool {
    !component.pins.iter().any(|p| {
        kind(p) == "output" && net_of(p).is_some_and(|n| rail(short(n)) == Some(Rail::Ground))
    })
}

fn kind(pin: &ComponentPin) -> &str {
    let first = pin.pin_types.as_ref().and_then(|t| t.first());
    first.map_or("", String::as_str)
}

impl<'a> Parts<'a> {
    fn read(cx: &Context<'a>, sources: &'a Sources, nets: &'a [Live]) -> Self {
        let wanted: HashSet<(&str, &str)> = nets
            .iter()
            .flat_map(|n| &n.net.nets)
            .map(|l| (l.occ.as_str(), l.net.as_str()))
            .collect();
        let connected_conns: HashSet<(&str, &str)> = cx
            .document
            .connections
            .iter()
            .flat_map(|x| {
                [
                    (x.a.occ.as_str(), x.a.conn.as_str()),
                    (x.b.occ.as_str(), x.b.conn.as_str()),
                ]
            })
            .collect();
        let exported_conns: HashSet<(&str, &str)> = cx
            .document
            .exports
            .iter()
            .map(|e| (e.end.occ.as_str(), e.end.conn.as_str()))
            .collect();
        let mut found = Self {
            on: HashMap::new(),
            names: HashMap::new(),
            conns_on_net: HashMap::new(),
            connected_conns,
            exported_conns,
        };
        for occ in &cx.document.occurrences {
            let names = found.names.entry(occ.id.as_str()).or_default();
            for connector in cx
                .interface(&occ.id)
                .into_iter()
                .flat_map(|i| &i.connectors)
            {
                for pin in &connector.pins {
                    if let Some(net) = pin.net.as_deref() {
                        let list = found
                            .conns_on_net
                            .entry((occ.id.as_str(), net))
                            .or_default();
                        if list.last() != Some(&connector.name.as_str()) {
                            list.push(connector.name.as_str());
                        }
                    }
                    if let Some(own) = called(pin) {
                        names.insert(own);
                    }
                }
            }
            let board = sources.boards.get(&board_key(&occ.source));
            let Some(interface) = board
                .filter(|b| b.status == Status::Ready && cx.ready(&occ.id))
                .and_then(|b| b.interface())
            else {
                continue;
            };
            for component in &interface.components {
                let trusted = believable(component);
                for pin in &component.pins {
                    let Some(net) = net_of(pin) else { continue };
                    names.insert(short(net));
                    let at = (occ.id.as_str(), net);
                    if !component.dnp && wanted.contains(&at) {
                        found.on.entry(at).or_default().push(On {
                            occ: &occ.id,
                            component,
                            pin,
                            kind: if trusted { kind(pin) } else { "" },
                        });
                    }
                }
            }
        }
        found
    }
}

fn called(pin: &crate::connector::Pin) -> Option<&str> {
    match pin.net.as_deref().filter(|n| connected(Some(n))) {
        Some(net) => Some(short(net)),
        None => pin.own_name(),
    }
}

/// What each occurrence calls the net, once per name, leaving out the names KiCad makes up.
pub(super) fn names<'a>(cx: &Context<'a>, net: &'a Net) -> Vec<Named<'a>> {
    let nets = net.nets.iter().map(|l| (l.occ.as_str(), short(&l.net)));
    let pins = net.pins.iter().filter_map(|key| {
        let (occ, rest) = key.split_once('/')?;
        let (conn, number) = rest.rsplit_once('/')?;
        let pin = cx.connector(occ, conn)?.pin(number)?;
        Some((occ, called(pin)?))
    });
    let mut seen = HashSet::new();
    nets.chain(pins)
        .filter(|(_, name)| !name.starts_with("Net-("))
        .filter(|at| seen.insert(*at))
        .map(|(occ, name)| Named {
            occ,
            name,
            rail: rail(name),
        })
        .collect()
}

/// `EN on A and B`, for each name once, the first few of them.
fn spoken(cx: &Context<'_>, names: &[&Named<'_>]) -> String {
    let mut by_name: BTreeMap<&str, Vec<String>> = BTreeMap::new();
    for named in names {
        by_name
            .entry(named.name)
            .or_default()
            .push(cx.name(named.occ));
    }
    let each: Vec<String> = by_name
        .into_iter()
        .map(|(name, on)| format!("{name} on {}", on.join(" and ")))
        .collect();
    super::listed(&each)
}

/// Nets that fuses join, as one under the first one's id: while the fuses hold they are. With it
/// the ids of them all.
pub(super) struct Live {
    net: Net,
    joined: Vec<String>,
}

pub(super) fn across_fuses(nets: &[Net], fused: &mut Union) -> Vec<Live> {
    let mut at: HashMap<String, usize> = HashMap::new();
    let mut live: Vec<Live> = Vec::with_capacity(nets.len());
    for net in nets {
        let root = net_nodes(net).first().map(|node| fused.find(node));
        if let Some(&first) = root.as_ref().and_then(|root| at.get(root)) {
            let Live { net: whole, joined } = &mut live[first];
            whole.nets.extend(net.nets.iter().cloned());
            whole.pins.extend(net.pins.iter().cloned());
            joined.push(net.id.clone());
        } else {
            at.extend(root.map(|root| (root, live.len())));
            live.push(Live {
                net: net.clone(),
                joined: vec![net.id.clone()],
            });
        }
    }
    live
}

/// Raise what the names and symbols on each net that joins two occurrences say is wrong.
pub(super) fn check<'a>(
    cx: &Context<'a>,
    sources: &'a Sources,
    nets: &'a [Live],
    harnesses: &[HarnessOut],
    findings: &mut Findings<'_>,
) {
    let at_a_part = at_a_part(cx, harnesses);
    let parts = Parts::read(cx, sources, nets);
    for Live { net, joined } in nets {
        let occs: BTreeSet<&str> = net
            .nets
            .iter()
            .map(|l| l.occ.as_str())
            .chain(net.pins.iter().filter_map(|p| Some(p.split_once('/')?.0)))
            .collect();
        if occs.len() < 2 {
            continue;
        }
        let check = Check {
            cx,
            parts: &parts,
            net,
            occs: &occs,
            at_a_part: joined.iter().any(|id| at_a_part.contains(id.as_str())),
        };
        let names = names(cx, net);
        check.levels(&names, findings);
        check.supplied(&names, findings);
        check.active(&names, findings);
        check.legs(&names, findings);
        check.drivers(&names, findings);
    }
}

/// One net's checks.
struct Check<'c, 'a> {
    cx: &'c Context<'a>,
    parts: &'c Parts<'a>,
    net: &'a Net,
    occs: &'c BTreeSet<&'a str>,
    /// It meets a resistor, diode or fuse inside a harness.
    at_a_part: bool,
}

/// The ids of the nets that meet a resistor, diode or fuse inside a harness.
fn at_a_part<'h>(cx: &Context<'_>, harnesses: &'h [HarnessOut]) -> HashSet<&'h str> {
    let mut found = HashSet::new();
    for (harness, out) in cx.document.harnesses.iter().zip(harnesses) {
        let parts: HashSet<&str> = harness
            .nodes
            .iter()
            .filter(|n| !n.kind.sides().is_empty())
            .map(|n| n.id.as_str())
            .collect();
        let meets = out.wires.iter().filter(|w| {
            let ends = [&w.item.a, &w.item.b];
            ends.iter().any(|e| parts.contains(e.at.as_str()))
        });
        found.extend(meets.filter_map(|w| w.net.as_deref()));
    }
    found
}

impl Check<'_, '_> {
    /// A connector pin on the net comes with the occurrences, so the page can open its trace.
    fn raise(
        &self,
        code: &'static str,
        message: String,
        payload: &[String],
        findings: &mut Findings<'_>,
    ) {
        let mut items: Vec<String> = self.occs.iter().map(|o| (*o).to_owned()).collect();
        items.extend(self.pin());
        let subject = self.net.id.trim_start_matches("net:");
        findings.add_grouped((code, Severity::Warning), subject, message, items, payload);
    }

    /// `occ/conn/pin` of the first connector pin on the net.
    fn pin(&self) -> Option<String> {
        if let Some(pin) = self.net.pins.first() {
            return Some(pin.clone());
        }
        self.net.nets.iter().find_map(|l| {
            let on = format!("{}#{}", l.occ, l.net);
            let connectors = &self.cx.interface(&l.occ)?.connectors;
            connectors.iter().find_map(|c| {
                let pin = c.pins.iter().find(|p| node(&l.occ, &c.name, p) == on)?;
                Some(pin_key(&l.occ, &c.name, &pin.number))
            })
        })
    }

    /// A ground joined to something that is not one, or supplies of two voltages.
    fn levels(&self, names: &[Named<'_>], findings: &mut Findings<'_>) {
        let (ground, live): (Vec<&Named<'_>>, Vec<&Named<'_>>) =
            names.iter().partition(|n| n.rail == Some(Rail::Ground));
        let payload: Vec<String> = names
            .iter()
            .map(|n| format!("{}#{}", n.occ, n.name))
            .collect();
        if !ground.is_empty() && !live.is_empty() {
            let text = format!(
                "Ground meets another net: {}; {}",
                spoken(self.cx, &ground),
                spoken(self.cx, &live)
            );
            self.raise("electrical.ground", text, &payload, findings);
            return;
        }
        let mut volts: Vec<f64> = Vec::new();
        let supplies: Vec<&Named<'_>> = live
            .into_iter()
            .filter(|n| match n.rail {
                Some(Rail::Volts(v)) => {
                    volts.push(v);
                    true
                }
                _ => false,
            })
            .collect();
        volts.sort_by(f64::total_cmp);
        // 3V3 and 3V0 are two supplies; 3V3 and 3V30 are one.
        if let (Some(low), Some(high)) = (volts.first(), volts.last())
            && high - low > 0.05
        {
            let text = format!("Different voltages joined: {}", spoken(self.cx, &supplies));
            self.raise("electrical.voltage", text, &payload, findings);
        }
    }

    /// A stated supply joined to a board's net that is at a signal pin and is not called a supply.
    fn supplied(&self, names: &[Named<'_>], findings: &mut Findings<'_>) {
        let mut supply: Vec<&Named<'_>> = Vec::new();
        let mut volts = 0.0_f64;
        for named in names {
            match named.rail {
                Some(Rail::Ground) => return,
                Some(Rail::Volts(v)) => {
                    volts = volts.max(v.abs());
                    supply.push(named);
                }
                None => {}
            }
        }
        if supply.is_empty() {
            return;
        }
        let on = self.net.nets.iter().filter_map(|l| {
            let at = (l.occ.as_str(), l.net.as_str());
            rail(short(at.1))
                .is_none()
                .then(|| self.parts.on.get(&at))?
        });
        let signals: Vec<&On<'_>> = on
            .flatten()
            .filter(|p| !self.is_connector(p))
            // An input is often tied to a logic supply on purpose.
            .filter(|p| match p.kind {
                "output" | "bidirectional" | "tri_state" => true,
                "input" => volts > LOGIC_VOLTS,
                _ => false,
            })
            .collect();
        if signals.is_empty() {
            self.shorted(names, &supply, volts, findings);
        } else {
            let (labels, text) = self.listing(&signals);
            let text = format!("Supply on a signal: {}; {text}", spoken(self.cx, &supply));
            self.raise("electrical.supply-on-signal", text, &labels, findings);
        }
    }

    /// A board's own supply joined, through another board, to another of its nets that has a name.
    fn shorted(
        &self,
        names: &[Named<'_>],
        supply: &[&Named<'_>],
        volts: f64,
        findings: &mut Findings<'_>,
    ) {
        // Boards strap each other's pins to a logic supply on purpose.
        if volts <= LOGIC_VOLTS {
            return;
        }
        let powered = |occ: &str, name: &str| {
            let nets = self.net.nets.iter().filter(|l| l.occ == occ);
            nets.filter(|l| short(&l.net) == name)
                .filter_map(|l| self.parts.on.get(&(l.occ.as_str(), l.net.as_str())))
                .flatten()
                .any(|p| p.kind.starts_with("power"))
        };
        let other: Vec<&Named<'_>> = names
            .iter()
            .filter(|n| supply.iter().any(|s| s.occ == n.occ))
            // A sense line goes to the supply it is about.
            .filter(|n| n.rail.is_none() && !about(n.name) && !powered(n.occ, n.name))
            .collect();
        if !other.is_empty() {
            let (supply, other) = (spoken(self.cx, supply), spoken(self.cx, &other));
            let text = format!("Supply on a signal: {supply}; {other}");
            let payload = [text.clone()];
            self.raise("electrical.supply-on-signal", text, &payload, findings);
        }
    }

    /// The same control, active-low by name on one board and not on another.
    fn active(&self, names: &[Named<'_>], findings: &mut Findings<'_>) {
        let empty = HashSet::new();
        let read: Vec<(&Named<'_>, &'static str, bool)> = names
            .iter()
            .filter_map(|n| {
                let around = self.parts.names.get(n.occ).unwrap_or(&empty);
                Some((n, control(n.name)?, active_low(n.name, around)))
            })
            .collect();
        for word in read.iter().map(|r| r.1).collect::<BTreeSet<_>>() {
            let side = |low: bool| -> Vec<&Named<'_>> {
                let same = read.iter().filter(|r| r.1 == word && r.2 == low);
                same.map(|r| r.0).collect()
            };
            let (low, high) = (side(true), side(false));
            if low.is_empty() || high.is_empty() {
                continue;
            }
            let text = format!(
                "Named active-low on one side only: {}; not {}",
                spoken(self.cx, &low),
                spoken(self.cx, &high)
            );
            let payload: Vec<String> = low
                .iter()
                .map(|n| format!("low {}#{}", n.occ, n.name))
                .chain(high.iter().map(|n| format!("high {}#{}", n.occ, n.name)))
                .collect();
            self.raise("electrical.active-level", text, &payload, findings);
            return;
        }
    }

    /// One leg of a pair on this board, the other leg of a pair on that one.
    fn legs(&self, names: &[Named<'_>], findings: &mut Findings<'_>) {
        let empty = HashSet::new();
        let (plus, minus): (Vec<_>, Vec<_>) = names
            .iter()
            .filter_map(|n| {
                let around = self.parts.names.get(n.occ).unwrap_or(&empty);
                Some((n, leg(n.name, around)?))
            })
            .partition(|(_, plus)| *plus);
        if plus.is_empty() || minus.is_empty() {
            return;
        }
        let only = |side: &[(&'_ Named<'_>, bool)]| -> String {
            let side: Vec<&Named<'_>> = side.iter().map(|s| s.0).collect();
            spoken(self.cx, &side)
        };
        let text = format!("Pair swapped: {}; {}", only(&plus), only(&minus));
        let payload = [text.clone()];
        self.raise("electrical.pair-swapped", text, &payload, findings);
    }

    /// Outputs that fight, an open drain nothing pulls up, and inputs nothing drives.
    fn drivers(&self, names: &[Named<'_>], findings: &mut Findings<'_>) {
        if names.iter().any(|n| n.rail == Some(Rail::Ground)) {
            return;
        }
        let on: Vec<&On<'_>> = self
            .net
            .nets
            .iter()
            .filter_map(|l| self.parts.on.get(&(l.occ.as_str(), l.net.as_str())))
            .flatten()
            .filter(|p| !self.is_connector(p))
            .collect();
        let of = |kinds: &[&str]| -> Vec<&On<'_>> {
            let some = on.iter().filter(|p| kinds.contains(&p.kind));
            some.copied().collect()
        };
        let drives = of(&["output", "power_out"]);
        // On one net of one board they are together because its schematic says so.
        let from: BTreeSet<_> = drives.iter().map(|p| (p.occ, net_of(p.pin))).collect();
        if from.len() > 1 {
            let (labels, text) = self.listing(&drives);
            let text = format!("{}: outputs joined: {text}", self.net.label);
            self.raise("electrical.outputs-joined", text, &labels, findings);
        }
        // Anything else on the net, or beyond it, may drive it or pull it up.
        let known = on.iter().all(|p| {
            shunt(p)
                || p.component.pins.len() == 1
                || matches!(p.kind, "input" | "open_collector" | "open_emitter")
        });
        if !drives.is_empty() || !known || self.goes_on() {
            return;
        }
        let open = of(&["open_collector"]);
        let pulled = on.iter().any(|p| pull_up(p));
        if !open.is_empty() && !pulled {
            let (labels, text) = self.listing(&open);
            let text = format!("{}: open drain with no pull-up: {text}", self.net.label);
            self.raise("electrical.no-pull-up", text, &labels, findings);
        }
        let inputs = of(&["input"]);
        let supplied = names.iter().any(|n| matches!(n.rail, Some(Rail::Volts(_))));
        let held = supplied || on.iter().any(|p| resistor(p) && shunt(p));
        if of(&["open_collector", "open_emitter"]).is_empty() && !inputs.is_empty() && !held {
            let (labels, text) = self.listing(&inputs);
            let text = format!("{}: nothing drives {text}", self.net.label);
            self.raise("electrical.undriven", text, &labels, findings);
        }
    }

    fn listing(&self, pins: &[&On<'_>]) -> (Vec<String>, String) {
        let labels: Vec<String> = pins.iter().map(|p| p.label(self.cx)).collect();
        let text = super::listed(&labels);
        (labels, text)
    }

    fn is_connector(&self, on: &On<'_>) -> bool {
        match &on.component.reference {
            serde_json::Value::String(s) => self.cx.connector(on.occ, s).is_some(),
            other => self.cx.connector(on.occ, &py_str(other)).is_some(),
        }
    }

    /// The net also leaves by a device or package, whose insides are not here, by a connector
    /// nothing is plugged into, by an export, or through a part inside a harness.
    fn goes_on(&self) -> bool {
        let document = self.cx.document;
        let elsewhere = self.occs.iter().any(|occ| {
            let kind = document.occurrence(occ).map(|o| o.kind);
            kind != Some(crate::document::Kind::Board) || !self.cx.ready(occ)
        });
        elsewhere
            || self.at_a_part
            || self.net.nets.iter().any(|l| {
                self.parts
                    .conns_on_net
                    .get(&(l.occ.as_str(), l.net.as_str()))
                    .into_iter()
                    .flatten()
                    .any(|conn| {
                        let key = (l.occ.as_str(), *conn);
                        !self.parts.connected_conns.contains(&key)
                            || self.parts.exported_conns.contains(&key)
                    })
            })
    }
}

fn resistor(on: &On<'_>) -> bool {
    let reference = py_str(&on.component.reference);
    let mut chars = reference.chars();
    chars.next() == Some('R') && chars.next().is_some_and(|c| c.is_ascii_digit())
}

/// The other pin of a two-pin part.
fn far<'a>(on: &On<'a>) -> Option<&'a ComponentPin> {
    let pins = &on.component.pins;
    (pins.len() == 2).then(|| pins.iter().find(|p| p.pad != on.pin.pad))?
}

/// A two-pin part from the net to a supply or ground: it carries no signal on.
fn shunt(on: &On<'_>) -> bool {
    far(on).is_some_and(|p| p.power_net || net_of(p).is_some_and(|n| rail(short(n)).is_some()))
}

fn pull_up(on: &On<'_>) -> bool {
    let grounded =
        |p: &ComponentPin| net_of(p).is_some_and(|n| rail(short(n)) == Some(Rail::Ground));
    resistor(on) && shunt(on) && !far(on).is_some_and(grounded)
}
