//! Stack-through connectors: one part with a socket above its board and the same pins below it, so
//! a board plugs into each side and every pin goes straight through.
//!
//! Nothing in a footprint tells one from an ordinary header, so nobody guesses: the catalog's
//! mount says so, or the symbol's `Prism.Connector`, or the system marks the connector.

use super::Context;
use crate::connector::Connector;
use crate::document::{Connection, End, Face, Faces};
use std::collections::HashMap;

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
        conn.mount
            .clone()
            .filter(|m| !m.is_empty())
            .or_else(|| self.part(conn).and_then(|p| p.mount.clone()))
    }

    pub(crate) fn stacks(&self, end: &End) -> bool {
        self.connector(&end.occ, &end.conn)
            .and_then(|c| self.mount(&end.occ, c))
            .is_some_and(|m| m == STACK_THROUGH)
    }
}

/// The sides each mate takes, by its id. A side nobody chose is the free one; a mate whose side
/// is taken already has none. Only stack-through connectors have sides.
pub(crate) fn faces<'a>(cx: &Context<'a>) -> HashMap<&'a str, Faces> {
    let mates = || cx.document.connections.iter().filter(|c| c.kind == "mate");
    let mut taken: HashMap<At<'_>, Vec<Face>> = HashMap::new();
    let mut found = HashMap::new();
    let mut open = Vec::new();
    for mate in mates() {
        let stacks = [cx.stacks(&mate.a), cx.stacks(&mate.b)];
        if stacks == [false, false] {
            continue;
        }
        let said = mate.faces.unwrap_or_default();
        let own = Faces {
            a: said.a.filter(|_| stacks[0]),
            b: said.b.filter(|_| stacks[1]),
        };
        for (end, face) in [(&mate.a, own.a), (&mate.b, own.b)] {
            taken.entry(at(end)).or_default().extend(face);
        }
        if (stacks[0] && own.a.is_none()) || (stacks[1] && own.b.is_none()) {
            open.push((mate, stacks, own));
        }
        found.insert(mate.id.as_str(), own);
    }
    for (mate, stacks, own) in open {
        let free = |end: &End, face: Face| !taken.get(&at(end)).is_some_and(|t| t.contains(&face));
        let Some(chosen) = choose(cx, mate, stacks, own, free) else {
            continue;
        };
        for (end, was, now) in [(&mate.a, own.a, chosen.a), (&mate.b, own.b, chosen.b)] {
            if was.is_none() {
                taken.entry(at(end)).or_default().extend(now);
            }
        }
        found.insert(mate.id.as_str(), chosen);
    }
    found
}

/// The first way two connectors go together that keeps what is said and takes only free sides. The
/// second board goes on top of the first; an ordinary connector says itself which side it opens to.
fn choose(
    cx: &Context<'_>,
    mate: &Connection,
    stacks: [bool; 2],
    said: Faces,
    free: impl Fn(&End, Face) -> bool,
) -> Option<Faces> {
    let opens_down = |end: &End| {
        let connector = cx.connector(&end.occ, &end.conn)?;
        Some(connector.board.as_ref()?.bottom)
    };
    let b_above = match stacks {
        [true, false] => opens_down(&mate.b).unwrap_or(true),
        [false, true] => !opens_down(&mate.a).unwrap_or(false),
        _ => true,
    };
    [b_above, !b_above].into_iter().find_map(|above| {
        let side = |end: &End, stacks: bool, said: Option<Face>, face: Face| match said {
            _ if !stacks => Some(None),
            Some(own) => (own == face).then_some(Some(own)),
            None => free(end, face).then_some(Some(face)),
        };
        let face = if above { Face::Top } else { Face::Bottom };
        Some(Faces {
            a: side(&mate.a, stacks[0], said.a, face)?,
            b: side(&mate.b, stacks[1], said.b, face.other())?,
        })
    })
}
