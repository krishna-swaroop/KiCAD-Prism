//! Collecting findings with stable keys (`code:subject`), so an acceptance survives recomputation
//! while reopening automatically if the underlying failing set changes.

use crate::document::AcceptedFinding;
use crate::out::{Acceptance, Counts, Finding, ImportAction, Severity};
use sha2::{Digest, Sha256};
use std::collections::{HashMap, HashSet};

pub(crate) struct Findings<'a> {
    items: Vec<Finding>,
    keys: HashSet<String>,
    accepted: HashMap<&'a str, &'a AcceptedFinding>,
}

/// Deterministic 16-hex-char SHA-256 digest of a finding's identity and failing payload.
pub(crate) fn digest(key: &str, items: &[String], payload: &[String]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(key.as_bytes());
    hasher.update(b"\0");
    for item in items {
        hasher.update(item.as_bytes());
        hasher.update(b"\x1f");
    }
    hasher.update(b"\0");
    let mut sorted = payload.to_vec();
    sorted.sort();
    for entry in sorted {
        hasher.update(entry.as_bytes());
        hasher.update(b"\x1f");
    }
    let bytes = hasher.finalize();
    bytes[..8].iter().map(|b| format!("{b:02x}")).collect()
}

impl<'a> Findings<'a> {
    pub(crate) fn new(accepted: &'a [AcceptedFinding]) -> Self {
        Self {
            items: Vec::new(),
            keys: HashSet::new(),
            accepted: accepted.iter().map(|f| (f.key.as_str(), f)).collect(),
        }
    }

    /// Whether someone accepted the finding with this key (and matching payload when fingerprinted).
    pub(crate) fn is_accepted_payload(&self, key: &str, payload: &[String]) -> bool {
        let Some(entry) = self.accepted.get(key) else {
            return false;
        };
        entry
            .fingerprint
            .as_deref()
            .is_none_or(|fp| fp == digest(key, &[], payload))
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

    /// Add a grouped finding whose fingerprint covers the complete failing payload (not just the
    /// truncated `EXAMPLES` shown in `message`).
    pub(crate) fn add_grouped<I, S>(
        &mut self,
        (code, severity): (&'static str, Severity),
        subject: &str,
        message: String,
        items: I,
        payload: &[String],
    ) where
        I: IntoIterator<Item = S>,
        S: Into<String>,
    {
        self.push(
            (code, severity),
            subject,
            message,
            items,
            None,
            Some(payload),
        );
    }

    /// [`Self::add`], with the action that resolves the finding.
    pub(crate) fn add_with<I, S>(
        &mut self,
        (code, severity): (&'static str, Severity),
        subject: &str,
        message: String,
        items: I,
        action: Option<ImportAction>,
    ) where
        I: IntoIterator<Item = S>,
        S: Into<String>,
    {
        self.push((code, severity), subject, message, items, action, None);
    }

    fn push<I, S>(
        &mut self,
        (code, severity): (&'static str, Severity),
        subject: &str,
        message: String,
        items: I,
        action: Option<ImportAction>,
        payload: Option<&[String]>,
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
        let fingerprint = match payload {
            Some(entries) => digest(&key, &items, entries),
            None => digest(&key, &items, std::slice::from_ref(&message)),
        };
        let accepted = self.accepted.get(key.as_str()).and_then(|f| {
            let valid = f
                .fingerprint
                .as_deref()
                .is_none_or(|stored| stored == fingerprint);
            valid.then(|| Acceptance {
                note: f.note.clone(),
                by: f.by.clone(),
                at: f.at.clone(),
            })
        });
        self.items.push(Finding {
            key,
            code,
            severity,
            message,
            items,
            action,
            accepted,
            fingerprint: Some(fingerprint),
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
