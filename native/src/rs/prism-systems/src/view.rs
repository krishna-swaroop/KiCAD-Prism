//! Narrowing a view and comparing two views.

use crate::out::{Counts, Finding, Severity, View};
use crate::text::casefold;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet, HashSet};

/// What to keep of a view. Every field is optional.
#[derive(Clone, Debug, Default, Deserialize)]
pub struct Filter {
    /// Only this occurrence and what touches it.
    #[serde(default)]
    pub occurrence: Option<String>,
    /// Only this connection, its nets and findings.
    #[serde(default)]
    pub connection: Option<String>,
    /// Only this harness, its links, nets and findings.
    #[serde(default)]
    pub harness: Option<String>,
    /// Only the system net with this id, name or label (names ignore case).
    #[serde(default)]
    pub net: Option<String>,
    /// Only findings of this severity or worse.
    #[serde(default)]
    pub severity: Option<String>,
}

/// The view narrowed by `filter`.
pub fn filtered(mut view: View, filter: &Filter) -> View {
    if let Some(occ) = filter.occurrence.as_deref().filter(|o| !o.is_empty()) {
        view.occurrences.retain(|o| o.id == occ);
        view.connections
            .retain(|c| c.a.occ == occ || c.b.occ == occ);
        view.nets.retain(|n| {
            n.nets.iter().any(|x| x.occ == occ)
                || n.pins.iter().any(|p| p.split('/').next() == Some(occ))
        });
        view.exports.retain(|e| e.end.occ == occ);
        view.places.retain(|p| p.id == occ);
        view.harnesses
            .retain(|h| h.ends.iter().any(|e| e.item.occ.as_deref() == Some(occ)));
        view.subport_suggestions.retain(|s| s.occ == occ);
        view.suggestions
            .retain(|s| s.a.occ == occ || s.b.occ == occ);
        view.findings.retain(|f| f.items.iter().any(|i| i == occ));
    }
    if let Some(cid) = filter.connection.as_deref().filter(|c| !c.is_empty()) {
        view.connections.retain(|c| c.id == cid);
        view.harnesses
            .retain(|h| h.links.iter().any(|l| l.link == cid));
        let ids: HashSet<String> = view
            .connections
            .iter()
            .flat_map(|c| c.pins.iter().map(|r| r.net.clone()))
            .collect();
        view.nets.retain(|n| ids.contains(&n.id));
        view.findings.retain(|f| f.items.iter().any(|i| i == cid));
    }
    if let Some(id) = filter.harness.as_deref().filter(|h| !h.is_empty()) {
        view.harnesses.retain(|h| h.id == id);
        view.connections
            .retain(|c| c.harnesses.iter().any(|h| h == id));
        view.patches
            .retain(|p| p.harnesses.iter().flatten().any(|h| h == id));
        let wires = view.harnesses.iter().flat_map(|h| &h.wires);
        let ids: HashSet<String> = wires.filter_map(|w| w.net.clone()).collect();
        view.nets.retain(|n| ids.contains(&n.id));
        view.findings.retain(|f| f.items.iter().any(|i| i == id));
    }
    if let Some(net) = filter.net.as_deref().filter(|n| !n.is_empty()) {
        let wanted = casefold(net);
        view.nets.retain(|n| {
            n.id == net
                || n.name.as_deref().is_some_and(|x| casefold(x) == wanted)
                || casefold(&n.label) == wanted
        });
    }
    if let Some(worst) = filter.severity.as_deref().and_then(Severity::parse) {
        view.findings.retain(|f| f.severity <= worst);
    }
    view
}

/// Findings raised (whole) and cleared (keys).
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct FindingsDelta {
    pub raised: Vec<Finding>,
    pub cleared: Vec<String>,
}

/// A connection whose status changed; `None` where it does not exist.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct StatusChange {
    pub id: String,
    pub before: Option<&'static str>,
    pub after: Option<&'static str>,
}

/// A before and after pair.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Pair<T> {
    pub before: T,
    pub after: T,
}

/// What a batch or a change does to the view.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Delta {
    pub findings: FindingsDelta,
    pub connections: Vec<StatusChange>,
    pub nets: Pair<usize>,
    pub counts: Pair<Counts>,
    pub status: &'static str,
}

/// Whether a finding stands for something else than it did, or is no longer accepted.
fn reopened(was: &Finding, now: &Finding) -> bool {
    was.fingerprint != now.fingerprint || (was.accepted.is_some() && now.accepted.is_none())
}

/// `after` compared with `before`; `status` is the after side's.
pub fn delta(before: &View, after: &View, status: &'static str) -> Delta {
    let old: BTreeMap<&str, &Finding> = before
        .findings
        .iter()
        .map(|f| (f.key.as_str(), f))
        .collect();
    let new: BTreeMap<&str, &Finding> =
        after.findings.iter().map(|f| (f.key.as_str(), f)).collect();
    let was: BTreeMap<&str, &'static str> = before
        .connections
        .iter()
        .map(|c| (c.id.as_str(), c.status))
        .collect();
    let now: BTreeMap<&str, &'static str> = after
        .connections
        .iter()
        .map(|c| (c.id.as_str(), c.status))
        .collect();
    let ids: BTreeSet<&str> = was.keys().chain(now.keys()).copied().collect();
    Delta {
        findings: FindingsDelta {
            raised: new
                .iter()
                .filter(|(k, f)| old.get(*k).is_none_or(|was| reopened(was, f)))
                .map(|(_, f)| (*f).clone())
                .collect(),
            cleared: old
                .keys()
                .filter(|k| !new.contains_key(*k))
                .map(|k| (*k).to_owned())
                .collect(),
        },
        connections: ids
            .into_iter()
            .filter(|id| was.get(id) != now.get(id))
            .map(|id| StatusChange {
                id: id.to_owned(),
                before: was.get(id).copied(),
                after: now.get(id).copied(),
            })
            .collect(),
        nets: Pair {
            before: before.nets.len(),
            after: after.nets.len(),
        },
        counts: Pair {
            before: before.counts,
            after: after.counts,
        },
        status,
    }
}
