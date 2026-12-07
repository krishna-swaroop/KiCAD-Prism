//! Harness derivation (PHASE2-DESIGN §4): each wire's pins, nets, signal, route, segments
//! and length; assemblies cut at patch connectors; the BOM; and the findings, at most one
//! per harness or per end, never one per pin.

use super::Context;
use super::findings::Findings;
use super::nets::Union;
use super::route::{self, Bodies, Lengths, Routed, lengths, source};
use crate::connector::{Connector, Pin};
use crate::harness::{AccessoryKind, Harness, HarnessEnd, NodeKind, Side, Wire, WireEnd, route};
use crate::out::{
    Action, AssemblyOut, BundleOut, CavityOut, HarnessEndOut, HarnessNodeOut, HarnessOut, OpAction,
    PartProposals, PinOut, SegmentOut, SegmentPoint, Severity, WireEndOut, WireOut,
};
use crate::pose::body_datum;
use crate::text::{connected, short};
use crate::wire_spec;
use serde_json::json;
use std::collections::{BTreeMap, HashMap};

mod bom;
mod cables;
mod checks;
mod designators;
mod parts;
pub(crate) mod section;
mod splices;
mod terminations;

use bom::bom;
use checks::{cable_parts, coverings, gauges, overlaps, subport_pins, untwisted};

/// Examples a grouped finding names before counting the rest.
const EXAMPLES: usize = 3;

/// Every harness of the document; wires join their pins' nodes in `union`.
pub(crate) fn harnesses(
    cx: &Context<'_>,
    findings: &mut Findings<'_>,
    union: &mut Union,
    bodies: &Bodies,
) -> Vec<HarnessOut> {
    overlaps(cx, findings);
    cx.document
        .harnesses
        .iter()
        .map(|h| harness(cx, h, findings, union, bodies))
        .collect()
}

/// The connector behind an end, when its source is ready and has it.
fn connector<'a>(cx: &Context<'a>, occ: &str, conn: &str) -> (Option<&'a Connector>, &'static str) {
    if !cx.ready(occ) {
        return (None, "unknown");
    }
    match cx.connector(occ, conn) {
        Some(c) => (Some(c), "ok"),
        None => (None, "missing"),
    }
}

fn pin<'a>(connector: Option<&'a Connector>, cavity: &str) -> Option<&'a Pin> {
    connector?.pin(cavity)
}

pub(crate) fn is_dnc(pin: &Pin) -> bool {
    pin.kind.as_deref() == Some("no_connect")
        || pin
            .name
            .as_deref()
            .is_some_and(|n| matches!(n.trim().to_uppercase().as_str(), "DNC" | "NC" | "N/C"))
}

/// A wire's signal: the nets' shared short name, else both, else the pin names.
pub(crate) fn signal(pa: Option<&Pin>, pb: Option<&Pin>) -> String {
    let net = |p: Option<&Pin>| {
        p.and_then(|p| p.net.as_deref())
            .filter(|n| connected(Some(n)))
            .map(|n| short(n).to_owned())
    };
    let pin_name = |p: Option<&Pin>| p.and_then(|p| p.name.clone()).filter(|n| !n.is_empty());
    match (net(pa), net(pb)) {
        (Some(x), Some(y)) if x == y => x,
        (Some(x), Some(y)) => format!("{x} / {y}"),
        (Some(x), None) | (None, Some(x)) => x,
        (None, None) => match (pin_name(pa), pin_name(pb)) {
            (Some(x), Some(y)) if x == y => x,
            (Some(x), Some(y)) => format!("{x} / {y}"),
            (Some(x), None) | (None, Some(x)) => x,
            (None, None) => String::new(),
        },
    }
}

/// `n` examples then "k more", joined.
pub(crate) fn listed(items: &[String]) -> String {
    let mut shown: Vec<String> = items.iter().take(EXAMPLES).cloned().collect();
    if items.len() > EXAMPLES {
        shown.push(format!("{} more", items.len() - EXAMPLES));
    }
    shown.join(", ")
}

/// Housings the catalog pairs with the end's connector part, then the device's own mating
/// parts; contacts of the chosen housing's family, else of the first proposed housing's (D40).
fn proposals(cx: &Context<'_>, end: &HarnessEnd, conn: Option<&Connector>) -> PartProposals {
    let mut housing: Vec<String> = conn
        .and_then(|c| cx.part(c))
        .map(|p| {
            cx.catalog
                .cable_partners(p)
                .into_iter()
                .map(|q| q.mpn.clone())
                .collect()
        })
        .unwrap_or_default();
    for mating in conn.map(|c| c.mating.clone()).unwrap_or_default() {
        if !housing.iter().any(|h| h.eq_ignore_ascii_case(&mating)) {
            housing.push(mating);
        }
    }
    let family = end
        .housing
        .as_deref()
        .or(housing.first().map(String::as_str))
        .and_then(|mpn| cx.catalog.by_mpn(mpn))
        .and_then(|p| p.harness.as_ref()?.contact_family.clone());
    let contact = family
        .and_then(|f| cx.catalog.contacts.get(&f.trim().to_lowercase()).cloned())
        .unwrap_or_default();
    PartProposals { housing, contact }
}

struct Assemblies {
    /// Point (end or node, patches excluded) → assembly id.
    of_point: HashMap<String, String>,
    /// Bundle → assembly id.
    of_bundle: HashMap<String, String>,
    list: Vec<AssemblyOut>,
}

/// Components of the bundle graph with patch nodes cut out (D39), numbered from 1 in the
/// order of their first end or node.
fn assemblies(h: &Harness) -> Assemblies {
    let patch = |id: &str| h.node(id).is_some_and(|n| n.kind == NodeKind::Patch);
    let mut union = Union::default();
    let points: Vec<&str> = h
        .ends
        .iter()
        .map(|e| e.id.as_str())
        .chain(
            h.nodes
                .iter()
                .filter(|n| n.kind != NodeKind::Patch)
                .map(|n| n.id.as_str()),
        )
        .collect();
    for p in &points {
        union.find(p);
    }
    for bundle in &h.bundles {
        if !patch(&bundle.a) && !patch(&bundle.b) {
            union.union(&bundle.a, &bundle.b);
        }
    }
    let mut ids: BTreeMap<String, String> = BTreeMap::new();
    let mut list: Vec<AssemblyOut> = Vec::new();
    let mut of_point = HashMap::new();
    for p in &points {
        let root = union.find(p);
        let id = ids
            .entry(root)
            .or_insert_with(|| {
                let n = list.len() + 1;
                list.push(AssemblyOut {
                    id: format!("{}.a{n}", h.id),
                    name: format!("Assembly {n}"),
                    ends: Vec::new(),
                    nodes: Vec::new(),
                    segments: Vec::new(),
                });
                format!("{}.a{n}", h.id)
            })
            .clone();
        let entry = list.iter_mut().find(|a| a.id == id).expect("listed");
        if h.end(p).is_some() {
            entry.ends.push((*p).to_owned());
        } else {
            entry.nodes.push((*p).to_owned());
        }
        of_point.insert((*p).to_owned(), id);
    }
    let of_bundle = h
        .bundles
        .iter()
        .filter_map(|b| {
            let side = if patch(&b.a) { &b.b } else { &b.a };
            of_point.get(side).map(|a| (b.id.clone(), a.clone()))
        })
        .collect();
    Assemblies {
        of_point,
        of_bundle,
        list,
    }
}

/// The points a route visits, from `from`.
fn visited(h: &Harness, from: &str, route: &[String]) -> Vec<String> {
    let mut at = from.to_owned();
    let mut points = vec![at.clone()];
    for id in route {
        if let Some(b) = h.bundles.iter().find(|b| &b.id == id) {
            at = if b.a == at { b.b.clone() } else { b.a.clone() };
            points.push(at.clone());
        }
    }
    points
}

/// The wire cut at the patches it passes through (whose cavities it names).
fn segments(pass: &Pass<'_, '_, '_>, wire: &Wire, route: &[String]) -> Vec<SegmentOut> {
    let (h, asm, lengths) = (pass.h, &pass.asm, &pass.lengths);
    let points = visited(h, &wire.a.end, route);
    let allowance = h.defaults.end_allowance_mm.unwrap_or(0.0);
    let mut cuts: Vec<(usize, String)> = Vec::new();
    for (i, p) in points
        .iter()
        .enumerate()
        .skip(1)
        .take(points.len().saturating_sub(2))
    {
        if let Some(via) = wire.via.iter().find(|v| &v.node == p) {
            cuts.push((i, via.cavity.clone()));
        }
    }
    let mut out = Vec::new();
    let mut start = (0usize, wire.a.cavity.clone());
    let ends = cuts
        .into_iter()
        .chain(std::iter::once((points.len() - 1, wire.b.cavity.clone())));
    let mut pieces: Vec<((usize, String), (usize, String))> = Vec::new();
    for end in ends {
        pieces.push((start.clone(), end.clone()));
        start = end;
    }
    let count = pieces.len();
    for (n, ((i, ci), (j, cj))) in pieces.into_iter().enumerate() {
        let bundles: Vec<String> = route[i..j].to_vec();
        let mut length = route::sum(lengths, &bundles);
        if let Some(l) = length.as_mut() {
            // Every physical wire segment terminates at both ends (outer connector,
            // splice, or patch half), so both ends take the termination allowance.
            *l += allowance * 2.0;
        }
        let assembly = bundles
            .first()
            .and_then(|b| asm.of_bundle.get(b))
            .or_else(|| asm.of_point.get(&points[i]))
            .cloned();
        out.push(SegmentOut {
            id: if count == 1 {
                wire.id.clone()
            } else {
                format!("{}.{}", wire.id, n + 1)
            },
            from: SegmentPoint {
                point: points[i].clone(),
                cavity: ci,
            },
            to: SegmentPoint {
                point: points[j].clone(),
                cavity: cj,
            },
            bundles,
            assembly,
            length_mm: length,
        });
    }
    out
}

fn wire_end(
    h: &Harness,
    end: &WireEnd,
    connectors: &HashMap<String, Option<&Connector>>,
) -> WireEndOut {
    let e = h.end(&end.end);
    WireEndOut {
        end: end.end.clone(),
        occ: e.and_then(|e| e.occ.clone()).unwrap_or_default(),
        conn: e.and_then(|e| e.conn.clone()).unwrap_or_default(),
        cavity: end.cavity.clone(),
        termination: end.termination,
        pin: pin(connectors.get(&end.end).copied().flatten(), &end.cavity).map(PinOut::from),
    }
}

/// What one harness derivation reads and collects.
struct Pass<'a, 'f, 'u> {
    cx: &'a Context<'a>,
    h: &'a Harness,
    findings: &'a mut Findings<'f>,
    union: &'u mut Union,
    connectors: HashMap<String, Option<&'a Connector>>,
    /// Per end bound to a sub-port, the pins its cavities may use.
    subpins: HashMap<String, &'a [String]>,
    asm: Assemblies,
    routed: HashMap<String, Routed>,
    lengths: Lengths,
    bodies: &'a Bodies,
}

impl Pass<'_, '_, '_> {
    fn add(&mut self, code: &'static str, severity: Severity, subject: &str, message: String) {
        let hid = self.h.id.as_str();
        self.findings.add(code, severity, subject, message, [hid]);
    }

    /// One harness-level finding listing `items`, when there are any.
    fn listed(
        &mut self,
        code: &'static str,
        severity: Severity,
        items: &[String],
        what: impl Fn(&str) -> String,
    ) {
        if !items.is_empty() {
            let message = format!("{}: {}", self.h.name, what(&listed(items)));
            let hid = self.h.id.clone();
            self.findings
                .add_grouped((code, severity), &hid, message, [hid.as_str()], items);
        }
    }

    fn ends(&mut self) -> Vec<HarnessEndOut> {
        let (cx, h) = (self.cx, self.h);
        let mut out = Vec::new();
        for (index, end) in h.ends.iter().enumerate() {
            let side = h.side(index);
            let Some((occ, conn_name)) = end.bound() else {
                self.connectors.insert(end.id.clone(), None);
                let message = format!("{}: {} is not bound to a connector", h.name, end.id);
                self.add(
                    "harness.end-unbound",
                    Severity::Warning,
                    &format!("{}/{}", h.id, end.id),
                    message,
                );
                out.push(self.end_out(end, side, None, "unbound", PartProposals::default()));
                continue;
            };
            if let Some(pins) = end.subport.as_deref().and_then(|s| subport_pins(cx, s)) {
                self.subpins.insert(end.id.clone(), pins);
            }
            let (conn, status) = connector(cx, occ, conn_name);
            self.connectors.insert(end.id.clone(), conn);
            if status == "missing" {
                let message = format!("{}: {} has no connector {conn_name}", h.name, cx.name(occ),);
                self.add(
                    "harness.end-missing",
                    Severity::Error,
                    &format!("{}/{}", h.id, end.id),
                    message,
                );
            }
            let proposals = proposals(cx, end, conn);
            self.part_findings(end, conn, &proposals);
            out.push(self.end_out(end, side, conn, status, proposals));
        }
        out
    }

    /// Per end: no housing or no contact, each with the catalog's proposal as its fix (D40),
    /// and a housing with fewer cavities than the connector has pins.
    fn part_findings(
        &mut self,
        end: &HarnessEnd,
        conn: Option<&Connector>,
        proposals: &PartProposals,
    ) {
        let h = self.h;
        let (occ, conn_name) = end.bound().unwrap_or_default();
        let label = format!("{} {conn_name}", self.cx.name(occ));
        let subject = format!("{}/{}", h.id, end.id);
        let fix = |housing: Option<&String>, contact: Option<&String>| {
            let mut op = json!({ "op": "set-harness-end-parts", "harness": h.id, "end": end.id });
            if let Some(x) = housing {
                op["housing"] = json!(x);
            }
            if let Some(x) = contact {
                op["contact"] = json!(x);
            }
            (housing.is_some() || contact.is_some()).then_some(Action::Op(OpAction {
                kind: "set-harness-end-parts",
                op,
            }))
        };
        let Some(housing) = end.housing.as_deref() else {
            if conn.is_some_and(Connector::is_lead_exit) {
                return;
            }
            let action = fix(proposals.housing.first(), proposals.contact.first());
            let message = format!("{}: no housing for {label}", h.name);
            self.findings.add_with(
                ("harness.housing-missing", Severity::Warning),
                &subject,
                message,
                [h.id.as_str()],
                action,
            );
            return;
        };
        if end.contact.is_none() {
            let action = fix(None, proposals.contact.first());
            let message = format!("{}: no contact for {label}", h.name);
            self.findings.add_with(
                ("harness.contact-missing", Severity::Warning),
                &subject,
                message,
                [h.id.as_str()],
                action,
            );
        }
        let cavities = self
            .cx
            .catalog
            .by_mpn(housing)
            .and_then(|p| p.harness.as_ref()?.cavities);
        if let (Some(cavities), Some(conn)) = (cavities, conn)
            && (cavities as usize) < conn.cavity_pins()
        {
            let message = format!(
                "{}: {housing} has {cavities} cavities and {label} has {} pins",
                h.name,
                conn.cavity_pins()
            );
            self.add(
                "harness.housing-cavities",
                Severity::Warning,
                &subject,
                message,
            );
        }
    }

    fn end_out(
        &self,
        end: &HarnessEnd,
        side: Side,
        conn: Option<&Connector>,
        status: &'static str,
        proposals: PartProposals,
    ) -> HarnessEndOut {
        let allowed = self.subpins.get(&end.id).copied();
        let part = conn.and_then(|c| self.cx.part(c));
        let wire_on = |cavity: &str| {
            self.h
                .wires
                .iter()
                .find(|w| {
                    [&w.a, &w.b]
                        .iter()
                        .any(|x| x.end == end.id && x.cavity == cavity)
                })
                .map(|w| w.id.clone())
        };
        let pad_at = end
            .bound()
            .and_then(|(occ, c)| self.bodies.pad_points(self.cx, occ, c));
        let cavities: Vec<CavityOut> = conn
            .map(|c| {
                c.pins
                    .iter()
                    .filter(|p| allowed.is_none_or(|a| a.contains(&p.number)))
                    .map(|p| {
                        let pads: Vec<[f64; 2]> = c
                            .pads
                            .iter()
                            .filter(|pad| pad.pin == p.number)
                            .map(|pad| [pad.x, pad.y])
                            .collect();
                        CavityOut {
                            pin: p.into(),
                            wire: wire_on(&p.number),
                            contact: end.contacts.get(&p.number).cloned(),
                            at_mm: pad_at.as_ref().zip(pads.first()).map(|(at, pad)| at(*pad)),
                            pads,
                        }
                    })
                    .collect()
            })
            .unwrap_or_default();
        let unwired = cavities.iter().filter(|c| c.wire.is_none()).count();
        HarnessEndOut {
            id: end.id.clone(),
            occ: end.occ.clone().unwrap_or_default(),
            occurrence: end
                .occ
                .as_deref()
                .map(|o| self.cx.name(o))
                .unwrap_or_default(),
            conn: end.conn.clone().unwrap_or_default(),
            subport: end.subport.clone(),
            path: conn.map(|c| c.path.clone()).unwrap_or_default(),
            side: side.name(),
            status,
            mpn: conn.and_then(|c| c.mpn.clone()).filter(|m| !m.is_empty()),
            mount: conn
                .and_then(|c| c.mount.clone().filter(|m| !m.is_empty()))
                .or_else(|| part.and_then(|p| p.mount.clone())),
            housing: end.housing.clone(),
            contact: end.contact.clone(),
            backshell: end
                .accessory(AccessoryKind::Backshell)
                .map(|a| a.mpn.clone()),
            accessories: parts::accessories(end, unwired),
            proposals,
            assembly: self.asm.of_point.get(&end.id).cloned().unwrap_or_default(),
            cavities,
            pose: end
                .bound()
                .and_then(|(occ, conn)| self.bodies.connector_pose(self.cx, occ, conn))
                .map(|pose| body_datum(&pose)),
        }
    }

    fn wires(&mut self) -> Vec<WireOut> {
        let mut tally = Tally::default();
        let wires = self
            .h
            .wires
            .iter()
            .map(|w| self.wire(w, &mut tally))
            .collect();
        let hid = self.h.id.clone();
        for (end, cavities) in &tally.unknown {
            let message = format!("{}: {end} has no pin {}", self.h.name, listed(cavities));
            self.findings.add_grouped(
                ("harness.cavity-unknown", Severity::Error),
                &format!("{hid}/{end}"),
                message,
                [hid.as_str()],
                cavities,
            );
        }
        for (end, cavities) in &tally.outside {
            let message = format!(
                "{}: {end} pin {} is outside its sub-port",
                self.h.name,
                listed(cavities)
            );
            self.findings.add_grouped(
                ("harness.cavity-outside-subport", Severity::Error),
                &format!("{hid}/{end}"),
                message,
                [hid.as_str()],
                cavities,
            );
        }
        for (end, cavities) in &tally.dnc {
            let message = format!(
                "{}: {end} pin {} is do-not-connect",
                self.h.name,
                listed(cavities)
            );
            self.findings.add_grouped(
                ("harness.dnc-wired", Severity::Error),
                &format!("{hid}/{end}"),
                message,
                [hid.as_str()],
                cavities,
            );
        }
        let renamed = tally.renamed.len();
        self.listed(
            "harness.net-name-differs",
            Severity::Warning,
            &tally.renamed,
            |l| format!("{renamed} wires join nets with different names: {l}"),
        );
        self.listed(
            "harness.route-missing",
            Severity::Warning,
            &tally.unrouted,
            |l| format!("no bundles join the ends of {l}"),
        );
        self.listed(
            "harness.via-missing",
            Severity::Error,
            &tally.bypassed,
            |l| format!("{l} pass a patch connector without a cavity"),
        );
        let ends = terminations::check(self.h);
        self.listed(
            "harness.wire-floating",
            Severity::Warning,
            &ends.floating,
            |l| format!("{l} float at both ends"),
        );
        self.listed("harness.wire-open", Severity::Info, &ends.loose, |l| {
            format!("{l} end open")
        });
        self.listed(
            "harness.backshell-missing",
            Severity::Warning,
            &ends.bare,
            |l| format!("{l} land on a backshell with no part"),
        );
        wires
    }

    fn wire(&mut self, wire: &Wire, tally: &mut Tally) -> WireOut {
        let h = self.h;
        let conn = |end: &str| self.connectors.get(end).copied().flatten();
        let (ca, cb) = (conn(&wire.a.end), conn(&wire.b.end));
        let (pa, pb) = (pin(ca, &wire.a.cavity), pin(cb, &wire.b.cavity));
        tally.pins([(&wire.a, ca, pa), (&wire.b, cb, pb)]);
        for end in [&wire.a, &wire.b]
            .into_iter()
            .filter(|e| e.termination.is_none())
        {
            if self
                .subpins
                .get(&end.end)
                .is_some_and(|pins| !pins.contains(&end.cavity))
            {
                tally
                    .outside
                    .entry(end.end.clone())
                    .or_default()
                    .push(end.cavity.clone());
            }
        }
        let net = self.join(wire, pa, pb, tally);
        let path = route(&h.bundles, &wire.a.end, &wire.b.end);
        let segments = match path.as_deref() {
            Some(r) => {
                let bypass = visited(h, &wire.a.end, r).iter().any(|p| {
                    h.node(p).is_some_and(|n| n.kind == NodeKind::Patch)
                        && !wire.via.iter().any(|v| &v.node == p)
                });
                if bypass {
                    tally.bypassed.push(wire.id.clone());
                }
                segments(self, wire, r)
            }
            None => {
                tally.unrouted.push(wire.id.clone());
                Vec::new()
            }
        };
        let length_mm = if segments.is_empty() {
            None
        } else {
            segments.iter().map(|s| s.length_mm).sum()
        };
        let awg = wire.awg.or(h.defaults.awg);
        let wire_type = wire
            .wire_type
            .clone()
            .or_else(|| h.defaults.wire_type.clone());
        let spec = match (&wire.spec, &h.defaults.spec) {
            (Some(own), Some(under)) => Some(own.over(under)),
            (own, under) => own.clone().or_else(|| under.clone()),
        };
        let fallback = spec.clone().unwrap_or_default();
        WireOut {
            id: wire.id.clone(),
            a: wire_end(h, &wire.a, &self.connectors),
            b: wire_end(h, &wire.b, &self.connectors),
            signal: wire.signal.clone().unwrap_or_else(|| signal(pa, pb)),
            signal_typed: wire.signal.is_some(),
            net,
            // A wire without its own gauge, type or spec takes the harness defaults.
            awg,
            colour: wire.colour.clone(),
            od_mm: section::part_od(self.cx, wire_type.as_deref())
                .or_else(|| wire_spec::od_mm(awg, &fallback)),
            conductor_mm: wire_spec::conductor_mm(awg, &fallback),
            wire_type,
            spec,
            cable: cables::wire_cable(h, wire),
            length_source: source(&self.lengths, path.as_deref()),
            route: path,
            segments,
            length_mm,
            current_a: wire.current_a,
        }
    }

    /// Join the wire's two pins in the system nets; its node, when both pins exist.
    fn join(
        &mut self,
        wire: &Wire,
        pa: Option<&Pin>,
        pb: Option<&Pin>,
        tally: &mut Tally,
    ) -> Option<String> {
        let h = self.h;
        let side = |end: &WireEnd, pin: Option<&Pin>| terminations::net_node(h, end, pin);
        if let Some((end, pin)) = terminations::open_far(wire, pa, pb) {
            let (node, _) = side(end, pin).filter(|(_, v)| !v)?;
            self.union.find(&node);
            return Some(node);
        }
        let ((na, sa), (nb, _)) = (side(&wire.a, pa)?, side(&wire.b, pb)?);
        self.union.union(&na, &nb);
        let (Some(pa), Some(pb)) = (pa, pb) else {
            return Some(if sa { nb } else { na });
        };
        let (xa, xb) = (pa.net.as_deref(), pb.net.as_deref());
        if connected(xa) && connected(xb) && short(xa.unwrap_or("")) != short(xb.unwrap_or("")) {
            tally
                .renamed
                .push(format!("{} {}", wire.id, signal(Some(pa), Some(pb))));
        }
        Some(na)
    }

    fn nodes(&mut self) -> Vec<HarnessNodeOut> {
        let h = self.h;
        let mut unset = Vec::new();
        let mut splices = splices::Splices::default();
        let out = h
            .nodes
            .iter()
            .map(|n| {
                let patch = n.kind == NodeKind::Patch;
                if patch && (n.plug.is_none() || n.receptacle.is_none()) {
                    unset.push(n.name.clone());
                }
                let meeting = h
                    .wires
                    .iter()
                    .filter(|w| w.a.end == n.id || w.b.end == n.id)
                    .count();
                if n.kind == NodeKind::Splice {
                    splices.check(n, meeting);
                }
                let assemblies = if patch {
                    let mut sides: Vec<String> = h
                        .bundles
                        .iter()
                        .filter(|b| b.a == n.id || b.b == n.id)
                        .filter_map(|b| self.asm.of_bundle.get(&b.id).cloned())
                        .collect();
                    sides.sort();
                    sides.dedup();
                    sides
                } else {
                    self.asm.of_point.get(&n.id).cloned().into_iter().collect()
                };
                HarnessNodeOut {
                    id: n.id.clone(),
                    kind: n.kind.name(),
                    name: n.name.clone(),
                    ways: n.ways,
                    plug: n.plug.clone(),
                    receptacle: n.receptacle.clone(),
                    mpn: n.mpn.clone(),
                    used: splices::used(h, n, meeting),
                    assemblies,
                }
            })
            .collect();
        self.listed("harness.patch-unset", Severity::Warning, &unset, |l| {
            format!("no plug or receptacle part for {l}")
        });
        self.listed(
            "harness.splice-unset",
            Severity::Warning,
            &splices.unset,
            |l| format!("no part for splice {l}"),
        );
        self.listed(
            "harness.splice-open",
            Severity::Warning,
            &splices.open,
            |l| format!("fewer than two wires meet at {l}"),
        );
        out
    }

    fn bundles(&mut self, wires: &[WireOut]) -> Vec<BundleOut> {
        let no_length: Vec<String> = self
            .h
            .bundles
            .iter()
            .filter(|b| !self.lengths.contains_key(&b.id))
            .map(|b| b.id.clone())
            .collect();
        self.listed("harness.length-missing", Severity::Info, &no_length, |l| {
            format!("no length on {l}")
        });
        self.h
            .bundles
            .iter()
            .map(|b| (b, section::members(self.cx, self.h, &b.id, wires)))
            .map(|(b, members)| BundleOut {
                id: b.id.clone(),
                a: b.a.clone(),
                b: b.b.clone(),
                length_mm: b.length_mm,
                routed_mm: self.routed.get(&b.id).and_then(|r| r.routed_mm),
                min_bend_mm: self.routed.get(&b.id).and_then(|r| r.min_bend_mm),
                points_mm: self.routed.get(&b.id).and_then(|r| r.points.clone()),
                suggested_mm: self.routed.get(&b.id).and_then(|r| r.suggested.clone()),
                length_source: self.lengths.get(&b.id).map_or("none", |l| l.1),
                used_mm: self.lengths.get(&b.id).map(|l| l.0),
                assembly: self.asm.of_bundle.get(&b.id).cloned(),
                covering: b.covering.as_ref().map(parts::covering),
                section: members
                    .map(section::pack)
                    .map(|s| section::with_lays(self.h, s)),
                wires: wires
                    .iter()
                    .filter(|w| w.route.as_ref().is_some_and(|r| r.contains(&b.id)))
                    .map(|w| w.id.clone())
                    .collect(),
            })
            .collect()
    }
}

/// What the wire pass collects for the grouped findings.
#[derive(Default)]
struct Tally {
    unknown: BTreeMap<String, Vec<String>>,
    outside: BTreeMap<String, Vec<String>>,
    dnc: BTreeMap<String, Vec<String>>,
    renamed: Vec<String>,
    unrouted: Vec<String>,
    bypassed: Vec<String>,
}

impl Tally {
    fn pins(&mut self, ends: [(&WireEnd, Option<&Connector>, Option<&Pin>); 2]) {
        for (end, conn, p) in ends.into_iter().filter(|(e, ..)| e.termination.is_none()) {
            if conn.is_some() && p.is_none() {
                self.unknown
                    .entry(end.end.clone())
                    .or_default()
                    .push(end.cavity.clone());
            }
            if p.is_some_and(is_dnc) {
                self.dnc
                    .entry(end.end.clone())
                    .or_default()
                    .push(end.cavity.clone());
            }
        }
    }
}

fn harness(
    cx: &Context<'_>,
    h: &Harness,
    findings: &mut Findings<'_>,
    union: &mut Union,
    bodies: &Bodies,
) -> HarnessOut {
    let routed = route::routed(cx, bodies, h);
    let lengths = lengths(h, &routed);
    let mut pass = Pass {
        cx,
        h,
        findings,
        union,
        connectors: HashMap::new(),
        subpins: HashMap::new(),
        asm: assemblies(h),
        routed,
        lengths,
        bodies,
    };
    let ends = pass.ends();
    let wires = pass.wires();
    untwisted(h, &wires, pass.findings);
    gauges(cx, h, &wires, pass.findings);
    let nodes = pass.nodes();
    let bundles = pass.bundles(&wires);
    coverings(cx, h, &bundles, pass.findings);
    route::checks(cx, bodies, h, &pass.routed, &bundles, pass.findings);
    let mut assemblies = std::mem::take(&mut pass.asm.list);
    for s in wires.iter().flat_map(|w| &w.segments) {
        if let Some(a) = assemblies
            .iter_mut()
            .find(|a| Some(&a.id) == s.assembly.as_ref())
        {
            a.segments.push(s.id.clone());
        }
    }
    let cables = cables::cables(h, &wires, pass.findings);
    cable_parts(cx, h, &cables, pass.findings);
    parts::plugs(h, &ends, pass.findings);
    let bom = bom(cx, h, &ends, &nodes, &bundles, &wires);
    HarnessOut {
        id: h.id.clone(),
        name: h.name.clone(),
        numbering: h.numbering.unwrap_or(crate::harness::Numbering::Static),
        designators: designators::designators(h, &cx.document.layout),
        ends,
        nodes,
        bundles,
        wires,
        assemblies,
        cables,
        bom,
    }
}

/// Suffix pairs that mark the two legs of a differential pair (D43), compared without case.
const PAIR_SUFFIXES: [(&str, &str); 5] = [
    ("_P", "_N"),
    ("+", "-"),
    ("_H", "_L"),
    ("-H", "-L"),
    ("_DP", "_DM"),
];

/// Stem and leg (0 positive, 1 negative) of a pair signal.
pub(crate) fn leg(signal: &str) -> Option<(String, usize)> {
    let upper = signal.to_uppercase();
    PAIR_SUFFIXES.iter().find_map(|(p, n)| {
        if let Some(stem) = upper.strip_suffix(p) {
            Some((stem.to_owned(), 0))
        } else {
            upper.strip_suffix(n).map(|stem| (stem.to_owned(), 1))
        }
    })
}

#[cfg(test)]
mod tests {
    use super::{leg, signal};
    use crate::connector::Pin;

    #[test]
    fn pair_legs() {
        assert_eq!(leg("ETH_TX_P"), Some(("ETH_TX".to_owned(), 0)));
        assert_eq!(leg("eth_tx_n"), Some(("ETH_TX".to_owned(), 1)));
        assert_eq!(leg("RS422 TX+"), Some(("RS422 TX".to_owned(), 0)));
        assert_eq!(leg("CAN-L"), Some(("CAN".to_owned(), 1)));
        assert_eq!(leg("CAN_H"), Some(("CAN".to_owned(), 0)));
        assert_eq!(leg("USB_DM"), Some(("USB".to_owned(), 1)));
        assert_eq!(leg("GND"), None);
    }

    #[test]
    fn signals_prefer_nets_then_pin_names() {
        let pin = |net: Option<&str>, name: &str| Pin {
            net: net.map(str::to_owned),
            name: Some(name.to_owned()),
            number: "1".to_owned(),
            kind: None,
            device: false,
            pcb_nets: None,
            net_ambiguous: false,
            power_net: false,
        };
        assert_eq!(
            signal(Some(&pin(Some("/P/CAN_H"), "1")), Some(&pin(None, "CAN-H"))),
            "CAN_H"
        );
        assert_eq!(
            signal(Some(&pin(None, "CAN-H")), Some(&pin(None, "CAN-H"))),
            "CAN-H"
        );
        assert_eq!(signal(None, None), "");
    }
}
