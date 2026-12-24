//! Connectors the catalog does not know: one `conn.part-unresolved` per MPN.
//!
//! During migration a team's boards carry connectors the Library Manager has not
//! filed yet. They still mate, export and trace; this pass says which parts are
//! missing, once per MPN over every connector that has it, and offers the
//! catalog's project import of the first board component that has it.

use super::Context;
use super::findings::Findings;
use crate::connector::{Connector, Owner};
use crate::document::{Document, Kind};
use crate::out::{Action, ImportAction, Selection, Severity};
use crate::sources::Status;
use crate::text::{natural, token};
use std::collections::{BTreeMap, BTreeSet};

/// `(occurrence, connector)` → the connections, sub-ports and exports that use it.
type Used<'a> = BTreeMap<(String, String), BTreeSet<&'a str>>;

fn used(document: &Document) -> Used<'_> {
    let mut used = Used::new();
    for c in &document.connections {
        for end in [&c.a, &c.b] {
            used.entry((end.occ.clone(), end.conn.clone()))
                .or_default()
                .insert(&c.id);
        }
    }
    for s in &document.subports {
        used.entry((s.occ.clone(), s.conn.clone()))
            .or_default()
            .insert(&s.id);
    }
    for e in &document.exports {
        used.entry((e.end.occ.clone(), e.end.conn.clone()))
            .or_default()
            .insert(&e.id);
    }
    used
}

/// A warning when the system uses one of the connectors, else info. A board's
/// connectors all count; a device's or a package's only when used.
pub(crate) fn unresolved(cx: &Context<'_>, findings: &mut Findings<'_>) {
    let used = used(cx.document);
    let mut groups: BTreeMap<String, Vec<(&str, &Connector)>> = BTreeMap::new();
    for (occ, interface) in cx.interfaces {
        if cx.document.occurrence(occ).is_none() || interface.status != Status::Ready {
            continue;
        }
        for conn in &interface.connectors {
            let in_use = used.contains_key(&(occ.clone(), conn.name.clone()));
            if cx.part(conn).is_some() || (conn.owner != Owner::Board && !in_use) {
                continue;
            }
            let mpn = conn.mpn.as_deref().unwrap_or("").trim();
            let group = if mpn.is_empty() {
                if in_use {
                    format!("{occ}/{}", token(&conn.name))
                } else {
                    // Nothing is on them yet: one line a board, not one each.
                    occ.clone()
                }
            } else {
                format!("mpn:{}", token(&mpn.to_lowercase()))
            };
            groups.entry(group).or_default().push((occ, conn));
        }
    }
    for (subject, mut members) in groups {
        members.sort_by(|x, y| x.0.cmp(y.0).then_with(|| natural(&x.1.name, &y.1.name)));
        report(cx, &used, &subject, &members, findings);
    }
}

fn report(
    cx: &Context<'_>,
    used: &Used<'_>,
    subject: &str,
    members: &[(&str, &Connector)],
    findings: &mut Findings<'_>,
) {
    let uses = |member: &(&str, &Connector)| uses(used, member);
    let severity = if members.iter().any(|m| uses(m).is_some()) {
        Severity::Warning
    } else {
        Severity::Info
    };
    let items: Vec<String> = members
        .iter()
        .flat_map(|(occ, conn)| [(*occ).to_owned(), super::place_id(occ, conn)])
        .chain(
            members
                .iter()
                .filter_map(uses)
                .flatten()
                .map(|id| (*id).to_owned()),
        )
        .collect();
    let place = members
        .iter()
        .map(|(occ, conn)| format!("{} {}", cx.name(occ), conn.name))
        .collect::<Vec<_>>()
        .join(", ");
    let mpn = members[0].1.mpn.as_deref().unwrap_or("").trim();
    let code = ("conn.part-unresolved", severity);
    if mpn.is_empty() {
        let message = match members {
            [_] => format!("{place} has no MPN"),
            [(occ, _), ..] => {
                let names: Vec<String> = members.iter().map(|(_, c)| c.name.clone()).collect();
                format!("{}: {} have no MPN", cx.name(occ), super::listed(&names))
            }
            [] => return,
        };
        findings.add_with(code, subject, message, items, None);
        return;
    }
    let message = format!("{mpn} is not in the catalog: {place}");
    findings.add_with(
        code,
        subject,
        message,
        items,
        import(cx, members).map(Action::Import),
    );
}

fn uses<'u>(used: &'u Used<'u>, (occ, conn): &(&str, &Connector)) -> Option<&'u BTreeSet<&'u str>> {
    used.get(&((*occ).to_owned(), conn.name.clone()))
}

/// The catalog import of the first board component with the part, at the pinned commit.
fn import(cx: &Context<'_>, members: &[(&str, &Connector)]) -> Option<ImportAction> {
    members.iter().find_map(|(occ, conn)| {
        let occurrence = cx.document.occurrence(occ)?;
        if conn.owner != Owner::Board || occurrence.kind != Kind::Board {
            return None;
        }
        Some(ImportAction {
            kind: "catalog-import",
            scope: "component",
            project_id: occurrence.source.project_id.clone()?,
            source_revision: occurrence.source.commit.clone()?,
            selection: Selection {
                reference: conn.name.clone(),
            },
        })
    })
}
