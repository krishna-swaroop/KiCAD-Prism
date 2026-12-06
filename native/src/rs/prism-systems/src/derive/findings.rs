//! Collecting findings with stable keys (`code:subject`), so an acceptance survives recomputation.

use crate::document::AcceptedFinding;
use crate::out::{Acceptance, Action, Counts, Finding, Severity};
use std::collections::{HashMap, HashSet};

pub(crate) struct Findings<'a> {
    items: Vec<Finding>,
    keys: HashSet<String>,
    accepted: HashMap<&'a str, &'a AcceptedFinding>,
}

impl<'a> Findings<'a> {
    pub(crate) fn new(accepted: &'a [AcceptedFinding]) -> Self {
        Self {
            items: Vec::new(),
            keys: HashSet::new(),
            accepted: accepted.iter().map(|f| (f.key.as_str(), f)).collect(),
        }
    }

    /// Whether someone accepted the finding with this key.
    pub(crate) fn is_accepted(&self, key: &str) -> bool {
        self.accepted.contains_key(key)
    }

    /// Add a finding unless one with the same key is already there.
    pub(crate) fn add<I, S>(
        &mut self,
        code: &'static str,
        severity: Severity,
        subject: &str,
        message: String,
        items: I,
    ) where
        I: IntoIterator<Item = S>,
        S: Into<String>,
    {
        self.add_with((code, severity), subject, message, items, None);
    }

    /// [`Self::add`], with the action that resolves the finding.
    pub(crate) fn add_with<I, S>(
        &mut self,
        (code, severity): (&'static str, Severity),
        subject: &str,
        message: String,
        items: I,
        action: Option<Action>,
    ) where
        I: IntoIterator<Item = S>,
        S: Into<String>,
    {
        let key = format!("{code}:{subject}");
        if !self.keys.insert(key.clone()) {
            return;
        }
        let mut items: Vec<String> = items.into_iter().map(Into::into).collect();
        items.sort();
        items.dedup();
        let accepted = self.accepted.get(key.as_str()).map(|f| Acceptance {
            note: f.note.clone(),
            by: f.by.clone(),
            at: f.at.clone(),
        });
        self.items.push(Finding {
            key,
            code,
            severity,
            message,
            items,
            action,
            accepted,
        });
    }

    /// The findings, worst first then by key, and their counts.
    pub(crate) fn finish(mut self) -> (Vec<Finding>, Counts) {
        self.items
            .sort_by(|a, b| a.severity.cmp(&b.severity).then_with(|| a.key.cmp(&b.key)));
        let mut counts = Counts::default();
        for finding in &self.items {
            match (&finding.accepted, finding.severity) {
                (Some(_), _) => counts.accepted += 1,
                (None, Severity::Error) => counts.error += 1,
                (None, Severity::Warning) => counts.warning += 1,
                (None, Severity::Info) => counts.info += 1,
            }
        }
        (self.items, counts)
    }
}
