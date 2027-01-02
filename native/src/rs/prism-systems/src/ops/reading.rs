//! What a batch reads of its sources: kept from op to op, and read again only where an op has
//! changed what it depends on. A batch can hold hundreds of ops over dozens of boards.

use super::Batch;
use crate::connector::Connector;
use crate::document::Occurrence;
use crate::sources::{Interfaces, Sources, connector_mpns, interface_for};
use std::collections::HashMap;
use std::sync::Arc;

/// An occurrence as it was read, and the connectors the document named on it.
type Read = (Occurrence, Vec<String>);

#[derive(Default)]
pub(super) struct Reading {
    mpns: Option<Vec<String>>,
    interfaces: Interfaces,
    read: HashMap<String, Read>,
    /// Finding key → its fingerprint, while nothing that could change a finding has run.
    pub(super) findings: Option<HashMap<String, Option<String>>>,
}

impl Reading {
    fn refresh(&mut self, doc: &crate::document::Document, sources: &Sources, occ: &Occurrence) {
        let named = doc.named_ends(&occ.id);
        let same = |(was, names): &Read| was == occ && *names == named;
        if self.read.get(&occ.id).is_some_and(same) {
            return;
        }
        let mpns = self.mpns.get_or_insert_with(|| connector_mpns(sources));
        let found = interface_for(doc, occ, sources, mpns);
        self.interfaces.insert(occ.id.clone(), Arc::new(found));
        self.read.insert(occ.id.clone(), (occ.clone(), named));
    }
}

impl Batch<'_> {
    /// A connector as the document has it now; None when there is none, or nothing to read it from.
    pub(super) fn connector(&mut self, occ: &str, conn: &str) -> Option<&Connector> {
        let (doc, sources) = (&self.doc, self.sources?);
        self.reading.refresh(doc, sources, doc.occurrence(occ)?);
        self.reading.interfaces.get(occ)?.connector(conn)
    }

    /// Every occurrence's interface as the document has it now.
    pub(super) fn interfaces(&mut self, sources: &Sources) -> &Interfaces {
        for occ in &self.doc.occurrences {
            self.reading.refresh(&self.doc, sources, occ);
        }
        let Reading {
            read, interfaces, ..
        } = &mut self.reading;
        if read.len() > self.doc.occurrences.len() {
            read.retain(|id, _| self.doc.occurrence(id).is_some());
            interfaces.retain(|id, _| read.contains_key(id));
        }
        interfaces
    }

    /// The fingerprint of the finding `key`; None when there is no such finding.
    pub(super) fn fingerprint(&mut self, sources: &Sources, key: &str) -> Option<Option<String>> {
        let doc = &self.doc;
        let findings = self.reading.findings.get_or_insert_with(|| {
            let found = crate::view(doc, sources).findings;
            found.into_iter().map(|f| (f.key, f.fingerprint)).collect()
        });
        findings.get(key).cloned()
    }
}
