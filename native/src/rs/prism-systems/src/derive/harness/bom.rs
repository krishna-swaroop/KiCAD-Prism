//! What to buy and cut for a harness.

use super::out::{BomLine, EndOut, WireOut};
use super::{Shared, Work};
use crate::harness::{EndKind, Fitting, NodeKind, designator};

struct Bom<'a> {
    work: &'a Work<'a>,
    lines: Vec<BomLine>,
    /// Whether an end or node is among those counted.
    inside: &'a dyn Fn(&str) -> bool,
}

/// How much of a line an item takes.
#[derive(Clone, Copy)]
enum Amount {
    Each,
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
        line.quantity += 1;
        match amount {
            Amount::Each => {}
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

    fn ends(&mut self, ends: &[EndOut], shared: &Shared<'_>) {
        let h = self.work.harness;
        for end in ends.iter().filter(|e| (self.inside)(&e.item.id)) {
            let (id, item) = (end.item.id.as_str(), &end.item);
            let place = item.occ.as_deref().zip(item.conn.as_deref());
            // Harnesses that share a connector share its housing: it is bought once.
            let owns = place.is_none_or(|p| shared.owner.get(&p) == Some(&h.id.as_str()));
            let what = match item.kind {
                EndKind::Connector | EndKind::Inline => Some("housing"),
                EndKind::Terminal => Some("terminal"),
                EndKind::Lead => None,
            };
            if let Some(what) = what.filter(|_| owns) {
                self.add(what, item.part.as_deref(), None, id, Amount::Each);
            }
            for fitting in item.accessories.iter().filter(|_| owns) {
                self.fitting(fitting, id, Amount::Each);
            }
            for pin in &end.pins {
                for (kind, mpn) in [
                    ("contact", &pin.contact),
                    ("seal", &pin.seal),
                    ("plug", &pin.plug),
                ] {
                    if let Some(mpn) = mpn {
                        self.add(kind, Some(mpn), None, id, Amount::Each);
                    }
                }
            }
        }
    }

    fn inside(&mut self) {
        let h = self.work.harness;
        for node in h.nodes.iter().filter(|n| (self.inside)(&n.id)) {
            let what = match node.kind {
                NodeKind::Branch => None,
                NodeKind::Splice => Some("splice"),
                NodeKind::Resistor => Some("resistor"),
                NodeKind::Diode => Some("diode"),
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
        for bundle in h.bundles.iter().filter(|b| (self.inside)(&b.a)) {
            for covering in &bundle.coverings {
                self.fitting(covering, &bundle.id, Amount::Cut(bundle.length_mm));
            }
        }
    }

    fn cut(&mut self, wires: &[WireOut]) {
        let h = self.work.harness;
        let inside = self.inside;
        let here = |w: &WireOut| inside(&w.item.a.at);
        for wire in wires.iter().filter(|w| w.item.cable.is_none() && here(w)) {
            let color = [&wire.item.color, &wire.item.stripe];
            let color: Vec<&str> = color.into_iter().flatten().map(String::as_str).collect();
            let size = wire.gauge.map(|g| format!("{g} AWG"));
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
            let made = super::cable_out(cable, wires);
            // One whose cores are in several is bought for the first.
            let first = wires.iter().find(|w| made.wires.contains(&w.item.id));
            if !first.map_or_else(|| inside_all(h, inside), here) {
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

/// What nothing places counts for the whole harness only.
fn inside_all(h: &crate::harness::Harness, inside: &dyn Fn(&str) -> bool) -> bool {
    h.ends.iter().all(|e| inside(&e.id))
}

pub(super) fn bom(
    work: &Work<'_>,
    ends: &[EndOut],
    wires: &[WireOut],
    shared: &Shared<'_>,
    inside: &dyn Fn(&str) -> bool,
) -> Vec<BomLine> {
    let mut bom = Bom {
        work,
        lines: Vec::new(),
        inside,
    };
    bom.ends(ends, shared);
    bom.inside();
    bom.cut(wires);
    bom.lines
}
