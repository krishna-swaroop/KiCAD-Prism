//! The harness BOM (D39): parts per assembly, wire by type, gauge and colour, and jacketed
//! cables (F7) by length.

use super::super::Context;
use crate::harness::{Harness, HarnessEnd};
use crate::out::{BomLine, BundleOut, HarnessEndOut, HarnessNodeOut, WireOut};
use std::collections::BTreeMap;

/// One BOM line's identity and amount.
struct Item {
    assembly: Option<String>,
    kind: &'static str,
    mpn: Option<String>,
    quantity: f64,
    unit: &'static str,
    awg: Option<u32>,
    colour: Option<String>,
    reference: String,
    known: bool,
}

impl Item {
    fn part(
        assembly: Option<String>,
        kind: &'static str,
        mpn: Option<String>,
        quantity: f64,
        reference: &str,
    ) -> Self {
        Self {
            assembly,
            kind,
            mpn,
            quantity,
            unit: "pcs",
            awg: None,
            colour: None,
            reference: reference.to_owned(),
            known: true,
        }
    }
}

fn tally(lines: &mut Vec<BomLine>, item: Item) {
    let same = |l: &&mut BomLine| {
        l.assembly == item.assembly
            && l.kind == item.kind
            && l.mpn == item.mpn
            && l.awg == item.awg
            && l.colour == item.colour
    };
    let unknown = usize::from(!item.known);
    if let Some(line) = lines.iter_mut().find(same) {
        line.quantity += item.quantity;
        line.refs.push(item.reference);
        line.unknown_length += unknown;
        return;
    }
    lines.push(BomLine {
        assembly: item.assembly,
        kind: item.kind,
        mpn: item.mpn,
        quantity: item.quantity,
        unit: item.unit,
        awg: item.awg,
        colour: item.colour,
        refs: vec![item.reference],
        unknown_length: unknown,
    });
}

/// Parts per assembly: a housing and the accessories per end, a contact per wired cavity
/// (its own part, else the end's), patch halves (the plug on the first side), wire by type,
/// gauge and colour in millimetres, and coverings by bundle length.
pub(super) fn bom(
    cx: &Context<'_>,
    h: &Harness,
    ends: &[HarnessEndOut],
    nodes: &[HarnessNodeOut],
    bundles: &[BundleOut],
    wires: &[WireOut],
) -> Vec<BomLine> {
    let mut lines = Vec::new();
    for end in ends {
        if let Some(source) = h.end(&end.id) {
            end_lines(source, end, &mut lines);
        }
    }
    for n in nodes.iter().filter(|n| n.kind == "splice") {
        let assembly = n.assemblies.first().cloned();
        tally(
            &mut lines,
            Item::part(assembly, "splice", n.mpn.clone(), 1.0, &n.id),
        );
    }
    for n in nodes.iter().filter(|n| n.kind == "patch") {
        let side = |i: usize| n.assemblies.get(i).cloned();
        let contact_for = |housing: Option<&str>| -> Option<String> {
            let family = cx
                .catalog
                .by_mpn(housing?)?
                .harness
                .as_ref()?
                .contact_family
                .as_deref()?;
            cx.catalog
                .contacts
                .get(&family.trim().to_lowercase())
                .and_then(|list| list.first())
                .cloned()
        };
        tally(
            &mut lines,
            Item::part(side(0), "patch-plug", n.plug.clone(), 1.0, &n.id),
        );
        tally(
            &mut lines,
            Item::part(
                side(1),
                "patch-receptacle",
                n.receptacle.clone(),
                1.0,
                &n.id,
            ),
        );
        if n.used > 0 {
            let qty = n.used as f64;
            tally(
                &mut lines,
                Item::part(
                    side(0),
                    "patch-contact",
                    contact_for(n.plug.as_deref()),
                    qty,
                    &n.id,
                ),
            );
            tally(
                &mut lines,
                Item::part(
                    side(1),
                    "patch-contact",
                    contact_for(n.receptacle.as_deref()),
                    qty,
                    &n.id,
                ),
            );
        }
    }
    let jacketed = |w: &WireOut| w.cable.as_ref().is_some_and(|c| c.jacket);
    for w in wires.iter().filter(|w| !jacketed(w)) {
        let colour = w.colour.as_ref().map(|c| match &c.stripe {
            Some(s) => format!("{}/{s}", c.base),
            None => c.base.clone(),
        });
        for s in &w.segments {
            tally(
                &mut lines,
                Item {
                    assembly: s.assembly.clone(),
                    kind: "wire",
                    mpn: w.wire_type.clone(),
                    quantity: s.length_mm.unwrap_or(0.0),
                    unit: "mm",
                    awg: w.awg,
                    colour: colour.clone(),
                    reference: s.id.clone(),
                    known: s.length_mm.is_some(),
                },
            );
        }
    }
    cable_lines(h, wires, &mut lines);
    covering_lines(bundles, &mut lines);
    lines
}

/// A jacketed cable per assembly, as long as its longest core there; its cores are not
/// counted as wire.
fn cable_lines(h: &Harness, wires: &[WireOut], lines: &mut Vec<BomLine>) {
    for cable in h.cables.iter().filter(|c| c.jacket) {
        let mut runs: BTreeMap<Option<String>, Option<f64>> = BTreeMap::new();
        for s in wires
            .iter()
            .filter(|w| w.cable.as_ref().is_some_and(|c| c.id == cable.id))
            .flat_map(|w| &w.segments)
        {
            let run = runs.entry(s.assembly.clone()).or_default();
            *run = match (*run, s.length_mm) {
                (Some(a), Some(b)) => Some(a.max(b)),
                (a, b) => a.or(b),
            };
        }
        for (assembly, length) in runs {
            tally(
                lines,
                Item {
                    assembly,
                    kind: "cable",
                    mpn: cable.mpn.clone(),
                    quantity: length.unwrap_or(0.0),
                    unit: "mm",
                    awg: None,
                    colour: None,
                    reference: cable.id.clone(),
                    known: length.is_some(),
                },
            );
        }
    }
}

/// An end's housing, a contact per wired cavity, and its accessories.
fn end_lines(source: &HarnessEnd, end: &HarnessEndOut, lines: &mut Vec<BomLine>) {
    let part = |kind, mpn: Option<&String>, qty| {
        Item::part(Some(end.assembly.clone()), kind, mpn.cloned(), qty, &end.id)
    };
    if source.housing.is_some() {
        tally(lines, part("housing", source.housing.as_ref(), 1.0));
    }
    for cavity in end.cavities.iter().filter(|c| c.wire.is_some()) {
        if let Some(contact) = source.contact_of(&cavity.pin.number) {
            tally(lines, part("contact", Some(contact), 1.0));
        }
    }
    for a in end.accessories.iter().filter(|a| a.qty > 0) {
        tally(lines, part(a.kind, Some(&a.mpn), f64::from(a.qty)));
    }
}

/// A covering per bundle, as long as the bundle.
fn covering_lines(bundles: &[BundleOut], lines: &mut Vec<BomLine>) {
    for b in bundles {
        let Some(covering) = &b.covering else {
            continue;
        };
        let length = b.used_mm;
        tally(
            lines,
            Item {
                assembly: b.assembly.clone(),
                kind: "covering",
                mpn: covering.mpn.clone(),
                quantity: length.unwrap_or(0.0),
                unit: "mm",
                awg: None,
                colour: None,
                reference: b.id.clone(),
                known: length.is_some(),
            },
        );
    }
}
