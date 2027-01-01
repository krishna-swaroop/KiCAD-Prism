//! What a wire's cut length is made of besides its bundles: how far it goes into its contact,
//! terminal or splice, the way through its backshell, and some to spare. Each comes from the wire's
//! end, else the connector's, else the catalog or the harness. One the catalog does not have counts
//! as nothing and is said to be missing.

use super::Work;
use super::out::{Basis, EndOut, Lengths, Term, WireLengths};
use crate::harness::{EndKind, Finish, Fitting, NodeKind, OwnLengths, Wire, WireEnd};
use crate::sources::HarnessFacts;

type Fact = fn(&HarnessFacts) -> Option<f64>;
type Own = fn(&OwnLengths) -> Option<f64>;

/// What `part` says, which may be that it does not know.
fn of_part(work: &Work<'_>, part: &str, fact: Fact) -> Term {
    let mm = work.cx.catalog.facts(part).and_then(fact);
    Term {
        mm,
        basis: Some(Basis::Part),
        from: Some(part.to_owned()),
        given: None,
        missing: mm.is_none().then(|| part.to_owned()),
    }
}

/// The way through what is fitted to an end. Only a backshell is known to have one.
fn entry(work: &Work<'_>, fitted: &[Fitting]) -> Option<Term> {
    let mut found: Option<Term> = None;
    for fitting in fitted {
        let Some(part) = &fitting.part else { continue };
        let own = of_part(work, part, |f| f.entry_mm);
        if own.mm.is_none() && fitting.kind != "backshell" {
            continue;
        }
        found = Some(match found {
            None => own,
            Some(had) => Term {
                mm: had.mm.zip(own.mm).map(|(p, q)| p + q).or(had.mm).or(own.mm),
                basis: had.basis,
                given: None,
                from: had.from.zip(own.from).map(|(p, q)| format!("{p}, {q}")),
                missing: had.missing.or(own.missing),
            },
        });
    }
    found
}

/// The first of the lengths someone typed, else `given`.
fn chosen(own: &[(Basis, Option<&OwnLengths>)], read: Own, given: Option<Term>) -> Option<Term> {
    let mut typed = own
        .iter()
        .filter_map(|(basis, lengths)| Some((*basis, lengths.and_then(read)?)));
    let Some((basis, mm)) = typed.next() else {
        return given;
    };
    Some(Term {
        mm: Some(mm),
        basis: Some(basis),
        given: typed.next().map(|(_, mm)| mm).or(given.and_then(|t| t.mm)),
        ..Term::default()
    })
}

/// Where a wire finishes, and what takes its conductor there.
struct Place<'a> {
    fitted: &'a [Fitting],
    /// Whether something takes the conductor, and its part once chosen.
    grip: Option<Option<&'a str>>,
    /// Whether the conductor is bared.
    bared: bool,
}

fn resolve(work: &Work<'_>, own: &[(Basis, Option<&OwnLengths>)], place: &Place<'_>) -> Lengths {
    let of = |fact: Fact| match place.grip {
        Some(Some(part)) => Some(of_part(work, part, fact)),
        // Nothing chosen yet, which is said elsewhere.
        Some(None) => Some(Term::default()),
        None => None,
    };
    let strip = of(|f| f.strip_mm).or_else(|| place.bared.then(Term::default));
    let extra = work.harness.defaults.end_allowance_mm.map(|mm| Term {
        mm: Some(mm),
        basis: Some(Basis::Harness),
        ..Term::default()
    });
    Lengths {
        strip: chosen(own, |l| l.strip_mm, strip),
        insertion: chosen(own, |l| l.insertion_mm, of(|f| f.insertion_mm)),
        entry: chosen(own, |l| l.entry_mm, entry(work, place.fitted)),
        extra: chosen(own, |l| l.extra_mm, Some(extra.unwrap_or_default())),
    }
}

/// One end of a wire. `ends` have their contacts.
fn at(work: &Work<'_>, ends: &[EndOut], on: &WireEnd) -> Lengths {
    let end = ends.iter().find(|e| e.item.id == on.at);
    let place = match end {
        Some(out) => {
            let finish = on.cavity.as_deref().and_then(|c| out.item.finish_at(c));
            if finish == Some(Finish::Prewired) {
                // It comes out of its connector: only what is fitted over it takes any of it.
                return Lengths {
                    entry: entry(work, &out.fitted),
                    ..Lengths::default()
                };
            }
            let soldered = finish == Some(Finish::Solder);
            let grip = match out.item.kind {
                _ if soldered => None,
                EndKind::Connector | EndKind::Patch => on.cavity.as_deref().map(|cavity| {
                    let pin = out.pins.iter().find(|p| p.number == cavity);
                    pin.and_then(|p| p.contact.as_deref())
                }),
                EndKind::Terminal => Some(out.item.part.as_deref()),
                EndKind::Lead => None,
            };
            Place {
                fitted: &out.fitted,
                grip,
                bared: soldered || out.item.kind == EndKind::Lead,
            }
        }
        None => Place {
            fitted: &[],
            // A resistor or a diode has leads of its own.
            grip: work
                .harness
                .node(&on.at)
                .filter(|n| n.kind == NodeKind::Splice)
                .map(|n| n.part.as_deref()),
            bared: true,
        },
    };
    let own = [
        (Basis::Wire, on.lengths.as_ref()),
        (Basis::End, end.and_then(|e| e.item.lengths.as_ref())),
    ];
    resolve(work, &own, &place)
}

/// Both ends of a wire, and the bundles between them.
pub(super) fn of_wire(
    work: &Work<'_>,
    ends: &[EndOut],
    wire: &Wire,
    bundles_mm: Option<f64>,
) -> WireLengths {
    if work.bought.from(wire).is_some_and(|f| f.whole) {
        return WireLengths {
            bundles_mm,
            ..WireLengths::default()
        };
    }
    WireLengths {
        bundles_mm,
        a: at(work, ends, &wire.a),
        b: at(work, ends, &wire.b),
    }
}

/// What the wires at an end take unless they say otherwise.
pub(super) fn of_end(work: &Work<'_>, end: &EndOut) -> Lengths {
    let item = &end.item;
    if end.comes_with.is_some() {
        return Lengths::default();
    }
    if item.prewired() {
        return Lengths {
            entry: entry(work, &end.fitted),
            ..Lengths::default()
        };
    }
    let cavities = matches!(item.kind, EndKind::Connector | EndKind::Patch);
    let mut contacts: Vec<&str> = end
        .pins
        .iter()
        .filter(|p| item.chooses(&p.number))
        .filter_map(|p| p.contact.as_deref())
        .collect();
    if contacts.is_empty() {
        contacts = item.contacts.iter().map(String::as_str).collect();
    }
    contacts.sort_unstable();
    contacts.dedup();
    let soldered = item.finish == Some(Finish::Solder);
    let grip = match item.kind {
        _ if soldered => None,
        EndKind::Terminal => Some(item.part.as_deref()),
        // Different contacts have lengths of their own.
        _ if cavities => Some(match contacts[..] {
            [one] => Some(one),
            _ => None,
        }),
        _ => None,
    };
    let place = Place {
        fitted: &end.fitted,
        grip,
        bared: soldered || item.kind == EndKind::Lead,
    };
    let mut found = resolve(work, &[(Basis::End, item.lengths.as_ref())], &place);
    if contacts.len() > 1 {
        for term in [&mut found.strip, &mut found.insertion] {
            if let Some(term) = term.as_mut().filter(|t| t.basis.is_none()) {
                term.basis = Some(Basis::Part);
            }
        }
    }
    found
}

impl Lengths {
    /// What this end adds to the cut. The strip is part of the insertion.
    pub(super) fn added(&self) -> f64 {
        let terms = [&self.insertion, &self.entry, &self.extra];
        terms.into_iter().flatten().filter_map(|t| t.mm).sum()
    }
}
