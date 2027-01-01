//! What to buy and cut for a harness.

use super::out::{BomItem, BomLine, BomUse, EndOut, HarnessOut, SystemBomLine, WireOut};
use super::{Shared, Work};
use crate::harness::{EndKind, Extra, Finish, Fitting, NodeKind, designator};
use crate::sources::Pinout;

struct Bom<'a> {
    work: &'a Work<'a>,
    lines: Vec<BomLine>,
}

/// How much of a line an item takes.
#[derive(Clone, Copy)]
enum Amount {
    Each,
    Many(usize),
    Cut(Option<f64>),
}

impl Bom<'_> {
    fn add(
        &mut self,
        kind: &str,
        mpn: Option<&str>,
        description: Option<String>,
        item: &str,
        amount: Amount,
    ) {
        let same = |l: &&mut BomLine| {
            l.kind == kind
                && l.mpn.as_deref() == mpn
                && l.description == description
                && l.length_mm.is_some() == matches!(amount, Amount::Cut(_))
        };
        let at = match self.lines.iter_mut().position(|l| same(&l)) {
            Some(at) => at,
            None => {
                let part = mpn.and_then(|m| self.work.cx.catalog.by_mpn(m));
                self.lines.push(BomLine {
                    kind: kind.to_owned(),
                    mpn: mpn.map(str::to_owned),
                    manufacturer: part.and_then(|p| p.manufacturer.clone()),
                    description,
                    quantity: 0,
                    length_mm: matches!(amount, Amount::Cut(_)).then_some(0.0),
                    unknown_lengths: 0,
                    items: Vec::new(),
                });
                self.lines.len() - 1
            }
        };
        let line = &mut self.lines[at];
        line.quantity += if let Amount::Many(n) = amount { n } else { 1 };
        match amount {
            Amount::Each | Amount::Many(_) => {}
            Amount::Cut(None) => line.unknown_lengths += 1,
            Amount::Cut(Some(mm)) => {
                line.length_mm = Some(line.length_mm.unwrap_or(0.0) + mm);
            }
        }
        let item = designator(item);
        if line.items.last() != Some(&item) {
            line.items.push(item);
        }
    }

    fn fitting(&mut self, fitting: &Fitting, item: &str, amount: Amount) {
        let amount = fitting.length_mm.map_or(amount, |mm| Amount::Cut(Some(mm)));
        self.add(&fitting.kind, fitting.part.as_deref(), None, item, amount);
    }

    fn others(&mut self, parts: &[Extra], item: &str) {
        for other in parts {
            let many = Amount::Many(other.quantity.unwrap_or(1) as usize);
            self.add("other", other.part.as_deref(), None, item, many);
        }
    }

    fn ends(&mut self, ends: &[EndOut], shared: &Shared<'_>) {
        let h = self.work.harness;
        for end in ends {
            let (id, item) = (end.item.id.as_str(), &end.item);
            let place = item.place();
            // Harnesses that share a connector share its housing: it is bought once.
            // Without a housing there is nothing to share.
            let owns = !h.housed(item) || place.is_none_or(|p| shared.owns(p, &h.id));
            let what = match item.kind {
                _ if end.comes_with.is_some() => None,
                EndKind::Connector if item.prewired() => {
                    let wires = end.pinout.as_ref().and_then(Pinout::described);
                    let part = item.part.as_deref();
                    self.add("pre-wired connector", part, wires, id, Amount::Each);
                    None
                }
                EndKind::Connector if item.finish.is_some() => None,
                EndKind::Connector | EndKind::Patch => Some("housing"),
                EndKind::Terminal => Some("terminal"),
                EndKind::Lead => None,
            };
            if let Some(what) = what.filter(|_| owns) {
                self.add(what, item.part.as_deref(), None, id, Amount::Each);
            }
            let own = item.accessories.iter();
            for fitting in own.filter(|f| shared.brings(h, item, f)) {
                self.fitting(fitting, id, Amount::Each);
            }
            self.others(&item.parts, id);
            for pin in &end.pins {
                let grip = match item.finish_at(&pin.number) {
                    None => Some("contact"),
                    Some(Finish::Ring) => Some("ring terminal"),
                    Some(Finish::Spade) => Some("spade terminal"),
                    Some(Finish::Ferrule) => Some("ferrule"),
                    Some(Finish::Solder | Finish::Prewired) => None,
                };
                // A wired cavity needs a contact, chosen or not.
                let grip = grip.filter(|_| {
                    matches!(item.kind, EndKind::Connector | EndKind::Patch)
                        && !pin.wires.is_empty()
                        && end.comes_with.is_none()
                });
                if let Some(grip) = grip {
                    self.add(grip, pin.contact.as_deref(), None, id, Amount::Each);
                }
                for (kind, mpn) in [("seal", &pin.seal), ("plug", &pin.plug)] {
                    if let Some(mpn) = mpn {
                        self.add(kind, Some(mpn), None, id, Amount::Each);
                    }
                }
            }
        }
    }

    fn inside(&mut self) {
        let h = self.work.harness;
        for node in &h.nodes {
            let what = match node.kind {
                NodeKind::Branch => None,
                NodeKind::Splice => Some("splice"),
                NodeKind::Resistor => Some("resistor"),
                NodeKind::Diode => Some("diode"),
                NodeKind::Fuse => {
                    // One with leads of its own has no holder.
                    if node.part.is_some() {
                        let holder = node.part.as_deref();
                        self.add("fuse holder", holder, None, &node.id, Amount::Each);
                    }
                    let fuse = node.fuse.as_deref();
                    self.add("fuse", fuse, node.value.clone(), &node.id, Amount::Each);
                    None
                }
            };
            if let Some(what) = what {
                self.add(
                    what,
                    node.part.as_deref(),
                    node.value.clone(),
                    &node.id,
                    Amount::Each,
                );
            }
            for covering in &node.coverings {
                self.fitting(covering, &node.id, Amount::Each);
            }
        }
        for bundle in &h.bundles {
            for covering in &bundle.coverings {
                self.fitting(covering, &bundle.id, Amount::Cut(bundle.length_mm));
            }
            self.others(&bundle.parts, &bundle.id);
        }
    }

    fn cut(&mut self, wires: &[WireOut]) {
        let h = self.work.harness;
        for wire in wires
            .iter()
            .filter(|w| w.item.cable.is_none() && w.comes_with.is_none())
        {
            let color = [&wire.item.color, &wire.item.stripe];
            let color: Vec<&str> = color.into_iter().flatten().map(String::as_str).collect();
            let size = wire.size().map(|size| size.to_string());
            let words: Vec<String> = size
                .into_iter()
                .chain((!color.is_empty()).then(|| color.join("/")))
                .collect();
            let description = (!words.is_empty()).then(|| words.join(" "));
            self.add(
                "wire",
                wire.cut_from.as_deref(),
                description,
                &wire.item.id,
                Amount::Cut(wire.cut_mm),
            );
        }
        for cable in h
            .cables
            .iter()
            .filter(|c| c.kind == crate::harness::CableKind::Cable)
        {
            let inside: Vec<&WireOut> = wires
                .iter()
                .filter(|w| {
                    w.item.cable.as_deref() == Some(cable.id.as_str())
                        || w.item.twist.as_deref() == Some(cable.id.as_str())
                })
                .collect();
            let made = super::cable_out(self.work.cx, cable, &inside);
            if cable.bought {
                let long = made.pinout.as_ref().and_then(Pinout::length);
                let part = cable.part.as_deref();
                self.add("ready-made cable", part, long, &cable.id, Amount::Each);
                continue;
            }
            let cores = made.wires.len()
                - usize::from(
                    h.wires
                        .iter()
                        .any(|w| w.is_shield() && made.wires.contains(&w.id)),
                );
            let description = format!(
                "{cores} cores{}",
                if cable.shielded { ", shielded" } else { "" }
            );
            self.add(
                "cable",
                cable.part.as_deref(),
                Some(description),
                &cable.id,
                Amount::Cut(made.cut_mm),
            );
        }
    }
}

pub(super) fn bom(
    work: &Work<'_>,
    ends: &[EndOut],
    wires: &[WireOut],
    shared: &Shared<'_>,
) -> Vec<BomLine> {
    let mut bom = Bom {
        work,
        lines: Vec::new(),
    };
    bom.ends(ends, shared);
    bom.inside();
    bom.cut(wires);
    bom.lines
}

/// The parts of every harness together, then `rest`, which no harness brings.
pub(crate) fn system(harnesses: &[HarnessOut], rest: Vec<SystemBomLine>) -> Vec<SystemBomLine> {
    let mut lines: Vec<SystemBomLine> = Vec::new();
    for h in harnesses {
        for line in &h.bom {
            let named = |name: &String| BomItem {
                id: name.to_lowercase(),
                name: name.clone(),
            };
            let taken = BomUse {
                harness: Some(h.id.clone()),
                quantity: line.quantity,
                length_mm: line.length_mm,
                unknown_lengths: line.unknown_lengths,
                items: line.items.iter().map(named).collect(),
            };
            let same = |l: &&mut SystemBomLine| {
                (&l.kind, &l.mpn, &l.description) == (&line.kind, &line.mpn, &line.description)
                    && l.length_mm.is_some() == line.length_mm.is_some()
            };
            if let Some(own) = lines.iter_mut().find(same) {
                own.quantity += line.quantity;
                own.unknown_lengths += line.unknown_lengths;
                own.length_mm = own.length_mm.zip(line.length_mm).map(|(p, q)| p + q);
                own.uses.push(taken);
            } else {
                lines.push(SystemBomLine {
                    kind: line.kind.clone(),
                    mpn: line.mpn.clone(),
                    manufacturer: line.manufacturer.clone(),
                    description: line.description.clone(),
                    quantity: line.quantity,
                    length_mm: line.length_mm,
                    unknown_lengths: line.unknown_lengths,
                    uses: vec![taken],
                });
            }
        }
    }
    lines.extend(rest);
    lines
}
