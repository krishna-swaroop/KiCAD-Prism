//! Narrowing a view, comparing two views (D25), and tracing one pin through a system.

use crate::derive::{derive, nets::net_nodes, node};
use crate::document::Document;
use crate::out::{Counts, Finding, Severity, View};
use crate::sources::{self, Sources};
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
        view.subport_suggestions.retain(|s| s.occ == occ);
        view.suggestions
            .retain(|s| s.a.occ == occ || s.b.occ == occ);
        view.findings.retain(|f| f.items.iter().any(|i| i == occ));
    }
    if let Some(cid) = filter.connection.as_deref().filter(|c| !c.is_empty()) {
        view.connections.retain(|c| c.id == cid);
        let ids: HashSet<String> = view
            .connections
            .iter()
            .flat_map(|c| c.pins.iter().map(|r| r.net.clone()))
            .collect();
        view.nets.retain(|n| ids.contains(&n.id));
        view.findings.retain(|f| f.items.iter().any(|i| i == cid));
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

/// What a batch or a change does to the view (D25).
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Delta {
    pub findings: FindingsDelta,
    pub connections: Vec<StatusChange>,
    pub nets: Pair<usize>,
    pub counts: Pair<Counts>,
    pub status: &'static str,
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
                .filter(|(k, _)| !old.contains_key(*k))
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

/// The system net a traced pin belongs to.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct TraceNet {
    pub id: String,
    pub name: Option<String>,
    pub label: String,
}

/// One connector pin joined to the traced pin.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Member {
    pub occ: String,
    pub occurrence: String,
    pub conn: String,
    pub number: String,
    pub name: Option<String>,
    #[serde(rename = "type")]
    pub kind: Option<String>,
    pub net: Option<String>,
}

/// Every connector pin joined to one pin.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Trace {
    pub net: Option<TraceNet>,
    pub members: Vec<Member>,
}

/// Every connector pin joined to `pin` (`occ/conn/number`) through local nets and mates,
/// or None when the system has no such pin.
pub fn trace(document: &Document, sources: &Sources, pin: &str) -> Option<Trace> {
    let (occ_id, rest) = pin.split_once('/').unwrap_or((pin, ""));
    let (conn_name, number) = rest.rsplit_once('/').unwrap_or(("", rest));
    let interfaces = sources::interfaces(document, sources);
    let start = interfaces.get(occ_id)?.connector(conn_name)?.pin(number)?;
    if occ_id.is_empty() || conn_name.is_empty() {
        return None;
    }
    let view = derive(document, &interfaces, &sources.catalog, &BTreeMap::new());
    let start = node(occ_id, conn_name, start);
    let net = view.nets.iter().find(|n| net_nodes(n).contains(&start));
    let nodes: HashSet<String> = net.map_or_else(
        || HashSet::from([start.clone()]),
        |n| net_nodes(n).into_iter().collect(),
    );
    let mut members = Vec::new();
    for (oid, interface) in &interfaces {
        let name = document
            .occurrence(oid)
            .map_or(oid.as_str(), |o| o.name.as_str());
        for c in &interface.connectors {
            for p in c
                .pins
                .iter()
                .filter(|p| nodes.contains(&node(oid, &c.name, p)))
            {
                members.push(Member {
                    occ: oid.clone(),
                    occurrence: name.to_owned(),
                    conn: c.name.clone(),
                    number: p.number.clone(),
                    name: p.name.clone(),
                    kind: p.kind.clone(),
                    net: p.net.clone(),
                });
            }
        }
    }
    let net = net.map(|n| TraceNet {
        id: n.id.clone(),
        name: n.name.clone(),
        label: n.label.clone(),
    });
    Some(Trace { net, members })
}
