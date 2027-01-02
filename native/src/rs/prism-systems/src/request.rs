//! `prism.system_engine.request.a0` in, `prism.system_engine.result.a0` out (cli-spec.md §5.12).

use crate::document::Document;
use crate::out::View;
use crate::sources::{CachedBoard, Sources};
use crate::view::{self, Filter};
use crate::{assembly, cad, changes, ops, revision, trace};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::{BTreeMap, BTreeSet, HashMap};
use std::sync::{Arc, RwLock};

/// The request's schema id.
pub const REQUEST_SCHEMA: &str = "prism.system_engine.request.a0";
/// The result's schema id.
pub const RESULT_SCHEMA: &str = "prism.system_engine.result.a0";

/// A request the engine cannot read: a document or op batch that is not what it says.
#[derive(Debug, PartialEq, Eq)]
pub struct InputError {
    /// Which field.
    pub field: &'static str,
    /// What is wrong.
    pub message: String,
}

/// Error from running a request against a persistent [`BoardCache`].
#[derive(Debug, PartialEq, Eq)]
pub enum RunError {
    Input(InputError),
    /// One or more `cached: true` board keys are absent from the worker cache.
    CacheMiss(Vec<String>),
}

impl From<InputError> for RunError {
    fn from(error: InputError) -> Self {
        Self::Input(error)
    }
}

struct CacheSlot {
    key: String,
    board: Arc<CachedBoard>,
    bytes: usize,
    prev: Option<usize>,
    next: Option<usize>,
}

/// Bounded O(1) LRU cache of parsed board projections for `prism-kicad system --serve`.
pub struct BoardCache {
    capacity: usize,
    max_bytes: usize,
    total_bytes: usize,
    entries: HashMap<String, usize>,
    slots: Vec<Option<CacheSlot>>,
    free: Vec<usize>,
    head: Option<usize>,
    tail: Option<usize>,
}

impl std::fmt::Debug for BoardCache {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("BoardCache")
            .field("capacity", &self.capacity)
            .field("max_bytes", &self.max_bytes)
            .field("total_bytes", &self.total_bytes)
            .field("len", &self.entries.len())
            .finish()
    }
}

impl BoardCache {
    pub fn new(capacity: usize) -> Self {
        Self::with_limits(capacity, usize::MAX)
    }

    pub fn with_limits(capacity: usize, max_bytes: usize) -> Self {
        Self {
            capacity: capacity.max(1),
            max_bytes: max_bytes.max(1),
            total_bytes: 0,
            entries: HashMap::new(),
            slots: Vec::new(),
            free: Vec::new(),
            head: None,
            tail: None,
        }
    }

    /// Store a parsed board under `key` and return its sorted unique non-empty MPNs.
    pub fn put(&mut self, key: String, board: CachedBoard) -> Vec<String> {
        let mut mpns: BTreeSet<String> = BTreeSet::new();
        for component in &board.system_interface().components {
            if let Some(mpn) = component.mpn.as_deref().filter(|m| !m.is_empty()) {
                mpns.insert(mpn.to_owned());
            }
        }
        let bytes = board.approx_bytes();
        let board = Arc::new(board);
        if let Some(&idx) = self.entries.get(&key) {
            if let Some(slot) = self.slots[idx].as_mut() {
                self.total_bytes = self.total_bytes.saturating_sub(slot.bytes);
                slot.board = board;
                slot.bytes = bytes;
                self.total_bytes += bytes;
            }
            self.move_to_tail(idx);
        } else {
            let slot = CacheSlot {
                key: key.clone(),
                board,
                bytes,
                prev: self.tail,
                next: None,
            };
            let idx = match self.free.pop() {
                Some(free_idx) => {
                    self.slots[free_idx] = Some(slot);
                    free_idx
                }
                None => {
                    self.slots.push(Some(slot));
                    self.slots.len() - 1
                }
            };
            if let Some(tail) = self.tail {
                if let Some(tail_slot) = self.slots[tail].as_mut() {
                    tail_slot.next = Some(idx);
                }
            } else {
                self.head = Some(idx);
            }
            self.tail = Some(idx);
            self.entries.insert(key, idx);
            self.total_bytes += bytes;
        }
        mpns.into_iter().collect()
    }

    /// Drop the boards used longest ago. Only once a request is done: it may name more than there
    /// is room for, and needs them all at once.
    fn trim(&mut self) {
        while self.entries.len() > self.capacity
            || (self.entries.len() > 1 && self.total_bytes > self.max_bytes)
        {
            let Some(idx) = self.head else {
                break;
            };
            self.unlink(idx);
            if let Some(slot) = self.slots[idx].take() {
                self.entries.remove(&slot.key);
                self.total_bytes = self.total_bytes.saturating_sub(slot.bytes);
                self.free.push(idx);
            }
        }
    }

    /// Look up a cached board, promoting it to most-recently-used.
    pub fn get(&mut self, key: &str) -> Option<Arc<CachedBoard>> {
        let &idx = self.entries.get(key)?;
        self.move_to_tail(idx);
        self.slots[idx].as_ref().map(|s| Arc::clone(&s.board))
    }

    fn unlink(&mut self, idx: usize) {
        let (prev, next) = match self.slots[idx].as_ref() {
            Some(s) => (s.prev, s.next),
            None => return,
        };
        match prev {
            Some(p) => {
                if let Some(ps) = self.slots[p].as_mut() {
                    ps.next = next;
                }
            }
            None => self.head = next,
        }
        match next {
            Some(n) => {
                if let Some(ns) = self.slots[n].as_mut() {
                    ns.prev = prev;
                }
            }
            None => self.tail = prev,
        }
        if let Some(s) = self.slots[idx].as_mut() {
            s.prev = None;
            s.next = None;
        }
    }

    fn move_to_tail(&mut self, idx: usize) {
        if self.tail == Some(idx) {
            return;
        }
        self.unlink(idx);
        if let Some(s) = self.slots[idx].as_mut() {
            s.prev = self.tail;
            s.next = None;
        }
        if let Some(tail) = self.tail {
            if let Some(tail_slot) = self.slots[tail].as_mut() {
                tail_slot.next = Some(idx);
            }
        } else {
            self.head = Some(idx);
        }
        self.tail = Some(idx);
    }
}

fn hydrate_sources(sources: &mut Sources, cache: &mut BoardCache) -> Result<(), Vec<String>> {
    let mut missing = Vec::new();
    for (key, board) in &mut sources.boards {
        if !board.cached || board.cached_data.is_some() {
            continue;
        }
        match cache.get(key) {
            Some(data) => board.cached_data = Some(data),
            None => missing.push(key.clone()),
        }
    }
    if missing.is_empty() {
        Ok(())
    } else {
        Err(missing)
    }
}

fn hydrate_operation(operation: &mut Operation, cache: &mut BoardCache) -> Result<(), Vec<String>> {
    match operation {
        Operation::Apply {
            sources: Some(sources),
            ..
        }
        | Operation::View { sources, .. }
        | Operation::Changes { sources, .. }
        | Operation::Revision { sources, .. }
        | Operation::Trace { sources, .. }
        | Operation::Nets { sources, .. } => hydrate_sources(sources, cache),
        Operation::Apply { sources: None, .. }
        | Operation::Cad { .. }
        | Operation::Assembly { .. } => Ok(()),
    }
}

#[derive(Deserialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
enum Operation {
    Apply {
        document: String,
        ops: String,
        actor: String,
        now: String,
        #[serde(default)]
        nesting: Option<ops::Nesting>,
        #[serde(default)]
        sources: Option<Sources>,
    },
    View {
        document: String,
        #[serde(default)]
        baseline: Option<String>,
        sources: Sources,
        #[serde(default)]
        filter: Option<Filter>,
    },
    Changes {
        document: String,
        sources: Sources,
        #[serde(default)]
        occurrence: Option<String>,
    },
    Revision {
        document: String,
        sources: Sources,
        #[serde(rename = "systemId")]
        system_id: String,
    },
    Trace {
        document: String,
        sources: Sources,
        #[serde(default)]
        packages: BTreeMap<String, String>,
        start: trace::Start,
        #[serde(default)]
        through: Vec<String>,
    },
    Nets {
        document: String,
        sources: Sources,
        #[serde(default)]
        packages: BTreeMap<String, String>,
        query: String,
        limit: usize,
    },
    Assembly {
        document: String,
        placements: String,
    },
    Cad {
        document: String,
        harness: String,
        link: String,
    },
}

#[derive(Deserialize)]
struct Request {
    operation: Operation,
}

fn document(text: &str, field: &'static str) -> Result<Document, InputError> {
    let doc: Document = serde_json::from_str(text).map_err(|e| InputError {
        field,
        message: format!("not a prism.system.v5 document: {e}"),
    })?;
    Ok(doc)
}

/// The frozen views of the revisions a trace may enter, from their JSON texts.
fn levels(
    packages: &BTreeMap<String, String>,
) -> Result<BTreeMap<String, trace::Level>, InputError> {
    packages
        .iter()
        .map(|(key, text)| {
            let level = serde_json::from_str(text).map_err(|e| InputError {
                field: "packages",
                message: format!("{key} is not a system view: {e}"),
            })?;
            Ok((key.clone(), level))
        })
        .collect()
}

/// The answer to one request. It is written as it is: a big system's view takes as long to turn
/// into a [`Value`] as to derive.
#[derive(Debug, Serialize)]
pub struct Answer {
    schema: &'static str,
    result: Found,
}

impl Answer {
    /// The view, where that is all the answer is.
    pub fn view(&self) -> Option<&View> {
        match &self.result {
            Found::View { view, delta: None } => Some(view),
            _ => None,
        }
    }
}

#[derive(Debug, Serialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
enum Found {
    Applied {
        document: String,
    },
    Refused {
        refusal: ops::Refusal,
    },
    View {
        view: Box<View>,
        #[serde(skip_serializing_if = "Option::is_none")]
        delta: Option<view::Delta>,
    },
    Changes {
        changes: Vec<changes::Change>,
    },
    Revision(Box<revision::Revision>),
    Trace {
        trace: Option<trace::Trace>,
    },
    Nets(trace::Found),
    Assembly(assembly::Review),
    Cad(cad::Compared),
}

/// Run one request, already valid against its schema.
pub fn run(request: Value) -> Result<Answer, InputError> {
    let request: Request = serde_json::from_value(request).map_err(|e| InputError {
        field: "operation",
        message: e.to_string(),
    })?;
    execute(request.operation)
}

/// Run one raw JSON request directly against a shared [`BoardCache`], holding the write lock
/// only while hydrating board `Arc`s and trimming the cache so requests execute in parallel.
/// Parses via [`Value`] first because `Operation` uses `#[serde(tag = "kind")]` and the
/// workspace enables `serde_json`'s `arbitrary_precision` feature, which breaks direct
/// `from_str` buffering of `f64` fields inside internally tagged enums.
pub fn run_raw_with_shared_cache(
    raw: &str,
    cache: &RwLock<BoardCache>,
) -> Result<Answer, RunError> {
    let value: Value = serde_json::from_str(raw).map_err(|e| InputError {
        field: "operation",
        message: e.to_string(),
    })?;
    let mut request: Request = serde_json::from_value(value).map_err(|e| InputError {
        field: "operation",
        message: e.to_string(),
    })?;
    {
        let mut guard = cache.write().unwrap_or_else(|e| e.into_inner());
        hydrate_operation(&mut request.operation, &mut guard).map_err(RunError::CacheMiss)?;
        guard.trim();
    }
    Ok(execute(request.operation)?)
}

fn compared(doc: &Document, harness: &str, link: &str) -> Result<Found, InputError> {
    let own = doc
        .harnesses
        .iter()
        .find(|h| h.id == harness)
        .ok_or_else(|| InputError {
            field: "harness",
            message: format!("no harness {harness}"),
        })?;
    let link: cad::Link = serde_json::from_str(link).map_err(|e| InputError {
        field: "link",
        message: format!("not a CAD link: {e}"),
    })?;
    Ok(Found::Cad(cad::compare(own, &link)))
}

fn viewed(
    doc: &str,
    baseline: Option<&str>,
    sources: &Sources,
    filter: Option<Filter>,
) -> Result<Found, InputError> {
    let after = crate::view(&document(doc, "document")?, sources);
    let delta = match baseline {
        Some(text) => Some(view::delta(
            &crate::view(&document(text, "baseline")?, sources),
            &after,
            after.status,
        )),
        None => None,
    };
    let view = Box::new(view::filtered(after, &filter.unwrap_or_default()));
    Ok(Found::View { view, delta })
}

fn reviewed(doc: &Document, placements: &str) -> Result<Found, InputError> {
    let listed: Vec<assembly::Listed> =
        serde_json::from_str(placements).map_err(|e| InputError {
            field: "placements",
            message: format!("not an assembly's placements: {e}"),
        })?;
    Ok(Found::Assembly(assembly::review(doc, &listed)))
}

fn execute(operation: Operation) -> Result<Answer, InputError> {
    let result = match operation {
        Operation::Apply {
            document: doc,
            ops: batch,
            actor,
            now,
            nesting,
            sources,
        } => {
            let doc = document(&doc, "document")?;
            let batch: Vec<Value> = serde_json::from_str(&batch).map_err(|e| InputError {
                field: "ops",
                message: format!("not a JSON array: {e}"),
            })?;
            match ops::apply_checked(
                &doc,
                &batch,
                &actor,
                &now,
                nesting.as_ref(),
                sources.as_ref(),
            ) {
                Ok(applied) => Found::Applied {
                    document: serde_json::to_string(&applied).unwrap_or_default(),
                },
                Err(refusal) => Found::Refused { refusal },
            }
        }
        Operation::View {
            document: doc,
            baseline,
            sources,
            filter,
        } => viewed(&doc, baseline.as_deref(), &sources, filter)?,
        Operation::Changes {
            document: doc,
            sources,
            occurrence,
        } => {
            let doc = document(&doc, "document")?;
            let changes = changes::review(&doc, &sources, occurrence.as_deref());
            Found::Changes { changes }
        }
        Operation::Revision {
            document: doc,
            sources,
            system_id,
        } => {
            let doc = document(&doc, "document")?;
            Found::Revision(Box::new(revision::revision(&doc, &sources, &system_id)))
        }
        Operation::Trace {
            document: doc,
            sources,
            packages,
            start,
            through,
        } => {
            let doc = document(&doc, "document")?;
            let trace = trace::trace(&doc, &sources, &levels(&packages)?, &start, &through);
            Found::Trace { trace }
        }
        Operation::Nets {
            document: doc,
            sources,
            packages,
            query,
            limit,
        } => {
            let doc = document(&doc, "document")?;
            let packages = levels(&packages)?;
            Found::Nets(trace::search(&doc, &sources, &packages, &query, limit))
        }
        Operation::Assembly {
            document: doc,
            placements,
        } => reviewed(&document(&doc, "document")?, &placements)?,
        Operation::Cad {
            document: doc,
            harness,
            link,
        } => compared(&document(&doc, "document")?, &harness, &link)?,
    };
    Ok(Answer {
        schema: RESULT_SCHEMA,
        result,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::board::{Occurrences, SystemInterface};
    use serde_json::json;

    fn empty_board() -> CachedBoard {
        CachedBoard::new(
            serde_json::from_value::<SystemInterface>(json!({ "components": [] })).unwrap(),
            &serde_json::from_value::<Occurrences>(json!({ "symbols": [] })).unwrap(),
        )
    }

    #[test]
    fn board_cache_evicts_lru_and_respects_byte_limit() {
        let mut cache = BoardCache::new(2);
        cache.put("a".into(), empty_board());
        cache.put("b".into(), empty_board());
        assert!(cache.get("a").is_some());
        cache.put("c".into(), empty_board());
        cache.trim();
        assert!(cache.get("b").is_none());
        assert!(cache.get("a").is_some());
        assert!(cache.get("c").is_some());

        let mut capped = BoardCache::with_limits(10, 1);
        capped.put("x".into(), empty_board());
        capped.put("y".into(), empty_board());
        capped.trim();
        assert!(capped.get("x").is_none());
        assert!(capped.get("y").is_some());
    }

    #[test]
    fn run_raw_with_shared_cache_handles_floats_inside_tagged_operation() {
        let cache = RwLock::new(BoardCache::new(4));
        let raw = json!({
            "schema": REQUEST_SCHEMA,
            "operation": {
                "kind": "view",
                "document": r#"{"schema":"prism.system.v5","occurrences":[],"connections":[],"exports":[],"harnesses":[],"patches":[],"bodies":[],"acceptedFindings":[],"dismissedSuggestions":[],"dismissedSubportSuggestions":[],"subports":[],"savers":{},"assemblyParts":{},"layout":{},"poses":{}}"#,
                "sources": {
                    "boards": {},
                    "revisions": {
                        "sys_x@1": {
                            "restricted": false,
                            "exports": [],
                            "contains": [],
                            "places": [{ "translationMm": [58.4, -18.1482, 5.0205], "rotation": [0.0, 0.0, 0.0, 1.0] }]
                        }
                    },
                    "catalog": { "parts": {}, "devices": {}, "pairs": {} },
                    "tips": {},
                    "latestRevisions": {}
                }
            }
        })
        .to_string();
        let out = run_raw_with_shared_cache(&raw, &cache).expect("view with floats succeeds");
        assert_eq!(json!(out)["result"]["kind"], "view");
    }
}
