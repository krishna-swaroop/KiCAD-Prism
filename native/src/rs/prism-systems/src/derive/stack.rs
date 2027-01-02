//! Stack-through connectors: one part with a socket above its board and the same pins below it, so
//! a board plugs into each side and every pin goes straight through.
//!
//! Nothing in a footprint tells one from an ordinary header, so nobody guesses: the catalog's
//! mount says so, or the symbol's `Prism.Connector`, or the system marks the connector.

use super::Context;
use crate::connector::{Connector, Owner};
use crate::document::{Connection, End, Face, Faces};
use crate::out::ConnectionOut;
use std::collections::{HashMap, HashSet};

/// The mount of a stack-through connector.
pub(crate) const STACK_THROUGH: &str = "stack-through";

type At<'a> = (&'a str, &'a str);

fn at(end: &End) -> At<'_> {
    (end.occ.as_str(), end.conn.as_str())
}

impl Context<'_> {
    /// How a connector mounts: what the system marks it as, its own, else its part's.
    pub(crate) fn mount(&self, occ: &str, conn: &Connector) -> Option<String> {
        if self.document.marked_stack_through(occ, &conn.name) {
            return Some(STACK_THROUGH.to_owned());
        }
        let own = conn.mount.clone().filter(|m| !m.is_empty());
        own.or_else(|| {
            let part = self.part(conn).and_then(|p| p.mount.clone());
            // A package says itself whether both sides of a port are left.
            part.filter(|m| conn.owner != Owner::Package || m != STACK_THROUGH)
        })
    }

    pub(crate) fn stacks(&self, end: &End) -> bool {
        self.document.marked_stack_through(&end.occ, &end.conn)
            || self
                .connector(&end.occ, &end.conn)
                .and_then(|c| self.mount(&end.occ, c))
                .is_some_and(|m| m == STACK_THROUGH)
    }

    /// Whether the connector's board is on its underside.
    fn underneath(&self, end: &End) -> Option<bool> {
        let connector = self.connector(&end.occ, &end.conn)?;
        Some(connector.board.as_ref()?.bottom)
    }

    /// Whether the side `face` of a connector points up from its board.
    fn points_up(&self, end: &End, face: Face) -> bool {
        (face == Face::Top) != self.underneath(end).unwrap_or(false)
    }

    /// Whether `b`'s board is above `a`'s, in `a`'s frame, by the sides a mate takes. `flipped` when
    /// `b` is turned over.
    pub(crate) fn above(&self, c: &ConnectionOut, flipped: bool) -> Option<bool> {
        let faces = c.faces?;
        match (faces.a, faces.b) {
            (Some(face), _) => Some(self.points_up(&c.a, face)),
            (None, Some(face)) => Some(self.points_up(&c.b, face) == flipped),
            (None, None) => None,
        }
    }
}

/// The sides each mate takes, by its id. A side nobody chose is the free one; a mate whose side
/// is taken already has none. Only stack-through connectors have sides; of one that cannot be read
/// here, what is stored stands.
pub(crate) fn faces(cx: &Context<'_>, connections: &[ConnectionOut]) -> HashMap<String, Faces> {
    let mut taken: HashMap<At<'_>, Vec<Face>> = HashMap::new();
    let mut found = HashMap::new();
    let mut open = Vec::new();
    for mate in cx.document.connections.iter().filter(|c| c.kind == "mate") {
        let stacks = [cx.stacks(&mate.a), cx.stacks(&mate.b)];
        let said = mate.faces.unwrap_or_default();
        let own = Faces {
            a: said.a.filter(|_| stacks[0] || !cx.ready(&mate.a.occ)),
            b: said.b.filter(|_| stacks[1] || !cx.ready(&mate.b.occ)),
        };
        if stacks == [false, false] && own == Faces::default() {
            continue;
        }
        for (end, face) in [(&mate.a, own.a), (&mate.b, own.b)] {
            taken.entry(at(end)).or_default().extend(face);
        }
        if (stacks[0] && own.a.is_none()) || (stacks[1] && own.b.is_none()) {
            open.push((mate, stacks, own));
        }
        found.insert(mate.id.clone(), own);
    }
    // What the boards themselves say comes first, and a guess takes what is left.
    let outs: HashMap<&str, &ConnectionOut> =
        connections.iter().map(|c| (c.id.as_str(), c)).collect();
    let out = |mate: &Connection| outs.get(mate.id.as_str()).copied();
    open.sort_by_cached_key(|(mate, stacks, _)| match stacks {
        [true, true] => 1,
        _ if guessed(cx, mate, out(mate)) => 2,
        _ => 0,
    });
    for (mate, stacks, own) in open {
        let free = |end: &End, face: Face| !taken.get(&at(end)).is_some_and(|t| t.contains(&face));
        let ways = if stacks == [true, true] {
            // The second board goes on top of the first.
            [Face::Top, Face::Bottom].map(|a| (a, a.other()))
        } else {
            let flipped = out(mate).and_then(|c| super::place::turned_over(cx, c));
            natural(cx, mate, stacks, flipped.unwrap_or(false))
        };
        let chosen = ways.into_iter().find_map(|(a, b)| {
            let side = |end: &End, stacks: bool, said: Option<Face>, face: Face| match said {
                Some(own) => (own == face || !stacks).then_some(Some(own)),
                None if !stacks => Some(None),
                None => free(end, face).then_some(Some(face)),
            };
            Some(Faces {
                a: side(&mate.a, stacks[0], own.a, a)?,
                b: side(&mate.b, stacks[1], own.b, b)?,
            })
        });
        let Some(chosen) = chosen else { continue };
        for (end, was, now) in [(&mate.a, own.a, chosen.a), (&mate.b, own.b, chosen.b)] {
            if was.is_none() {
                taken.entry(at(end)).or_default().extend(now);
            }
        }
        found.insert(mate.id.clone(), chosen);
    }
    found
}

/// Whether the sides of a mate with an ordinary connector are still a guess: a board of it cannot be
/// read here, or the pads of the pins joined so far cannot show whether it is turned over.
fn guessed(cx: &Context<'_>, mate: &Connection, out: Option<&ConnectionOut>) -> bool {
    let ends = [&mate.a, &mate.b];
    let pads = ends.iter().all(|e| cx.underneath(e).is_some());
    ends.iter().any(|e| !cx.ready(&e.occ))
        || (pads && out.and_then(|c| super::place::turned_over(cx, c)).is_none())
}

/// The sides worth keeping, of the mates between two stack-through connectors that have none stored:
/// those that no guess had a part in.
pub(crate) fn settled(cx: &Context<'_>) -> HashMap<String, Faces> {
    let mates = || cx.document.connections.iter().filter(|c| c.kind == "mate");
    let stacks = |c: &Connection| [cx.stacks(&c.a), cx.stacks(&c.b)];
    let (mut open, others): (Vec<_>, Vec<_>) =
        mates().partition(|c| c.faces.is_none() && stacks(c) == [true, true]);
    if open.is_empty() {
        return HashMap::new();
    }
    // The pins joined say something only of a mate with an ordinary connector.
    let mut findings = super::findings::Findings::new(&[]);
    let mut union = super::nets::Union::default();
    let mixed: Vec<ConnectionOut> = mates()
        .filter(|c| stacks(c) != [true, true])
        .map(|c| super::mates::connection(cx, c, &mut findings, &mut union))
        .collect();
    let out: HashMap<&str, &ConnectionOut> = mixed.iter().map(|c| (c.id.as_str(), c)).collect();
    let ends = |c: &Connection| {
        [
            (c.a.occ.clone(), c.a.conn.clone()),
            (c.b.occ.clone(), c.b.conn.clone()),
        ]
    };
    let mut unsure: HashSet<(String, String)> = others
        .into_iter()
        .filter(|c| c.faces.is_none() && guessed(cx, c, out.get(c.id.as_str()).copied()))
        .flat_map(ends)
        .collect();
    // What depends on a guess is one.
    loop {
        let before = open.len();
        open.retain(|c| {
            let sure = [&c.a, &c.b].iter().all(|e| cx.ready(&e.occ))
                && !ends(c).iter().any(|e| unsure.contains(e));
            if !sure {
                unsure.extend(ends(c));
            }
            sure
        });
        if open.len() == before {
            break;
        }
    }
    let faces = faces(cx, &mixed);
    let sides = open
        .into_iter()
        .filter_map(|c| Some((c.id.clone(), *faces.get(&c.id)?)));
    sides.filter(|(_, f)| *f != Faces::default()).collect()
}

/// The sides of a mate with an ordinary connector at one end, likeliest first: that one opens out
/// of its side of its board, so it says where the other board is.
fn natural(
    cx: &Context<'_>,
    mate: &Connection,
    stacks: [bool; 2],
    flipped: bool,
) -> [(Face, Face); 2] {
    let b_above = if stacks[0] {
        cx.underneath(&mate.b).is_none_or(|under| under != flipped)
    } else {
        !cx.underneath(&mate.a).unwrap_or(false)
    };
    [b_above, !b_above].map(|above| {
        let facing = |end: &End, up: bool| {
            if cx.points_up(end, Face::Top) == up {
                Face::Top
            } else {
                Face::Bottom
            }
        };
        (facing(&mate.a, above), facing(&mate.b, above == flipped))
    })
}
