//! `prism.system_engine.request.a0` in, `prism.system_engine.result.a0` out (cli-spec.md §5.11).

use crate::document::Document;
use crate::sources::{CachedBoard, Sources};
use crate::view::{self, Filter};
use crate::{assembly, cad, changes, ops, revision, trace};
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::{BTreeMap, BTreeSet, HashMap, VecDeque};
use std::sync::Arc;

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

/// Bounded LRU cache of parsed board projections for `prism-kicad system --serve`.
#[derive(Debug)]
pub struct BoardCache {
    capacity: usize,
    entries: HashMap<String, Arc<CachedBoard>>,
    order: VecDeque<String>,
}

impl BoardCache {
    pub fn new(capacity: usize) -> Self {
        Self {
            capacity: capacity.max(1),
            entries: HashMap::new(),
            order: VecDeque::new(),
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
        self.touch(&key);
        self.entries.insert(key, Arc::new(board));
        mpns.into_iter().collect()
    }

    /// Drop the boards used longest ago. Only once a request is done: it may name more than there
    /// is room for, and needs them all at once.
    fn trim(&mut self) {
        while self.entries.len() > self.capacity {
            let Some(oldest) = self.order.pop_front() else {
                break;
            };
            self.entries.remove(&oldest);
        }
    }

    /// Look up a cached board, promoting it to most-recently-used.
    pub fn get(&mut self, key: &str) -> Option<Arc<CachedBoard>> {
        let board = self.entries.get(key).cloned()?;
        self.touch(key);
        Some(board)
    }

    fn touch(&mut self, key: &str) {
        if let Some(pos) = self.order.iter().position(|k| k == key) {
            self.order.remove(pos);
        }
        self.order.push_back(key.to_owned());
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

/// Run one request, already valid against its schema.
pub fn run(request: Value) -> Result<Value, InputError> {
    let request: Request = serde_json::from_value(request).map_err(|e| InputError {
        field: "operation",
        message: e.to_string(),
    })?;
    execute(request.operation)
}

/// Run one request against a persistent [`BoardCache`], hydrating any `cached: true` boards.
pub fn run_with_cache(request: Value, cache: &mut BoardCache) -> Result<Value, RunError> {
    let mut request: Request = serde_json::from_value(request).map_err(|e| InputError {
        field: "operation",
        message: e.to_string(),
    })?;
    hydrate_operation(&mut request.operation, cache).map_err(RunError::CacheMiss)?;
    cache.trim();
    Ok(execute(request.operation)?)
}

fn compared(doc: &Document, harness: &str, link: &str) -> Result<Value, InputError> {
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
    let found = cad::compare(own, &link);
    Ok(
        json!({ "kind": "cad", "bundles": found.bundles, "unmatched": found.unmatched, "shape": found.shape }),
    )
}

fn viewed(
    doc: &str,
    baseline: Option<&str>,
    sources: &Sources,
    filter: Option<Filter>,
) -> Result<Value, InputError> {
    let after = crate::view(&document(doc, "document")?, sources);
    let delta = match baseline {
        Some(text) => Some(view::delta(
            &crate::view(&document(text, "baseline")?, sources),
            &after,
            after.status,
        )),
        None => None,
    };
    let view = view::filtered(after, &filter.unwrap_or_default());
    let mut result = json!({ "kind": "view", "view": view });
    if let Some(delta) = delta {
        result["delta"] = json!(delta);
    }
    Ok(result)
}

fn reviewed(doc: &Document, placements: &str) -> Result<Value, InputError> {
    let listed: Vec<assembly::Listed> =
        serde_json::from_str(placements).map_err(|e| InputError {
            field: "placements",
            message: format!("not an assembly's placements: {e}"),
        })?;
    let found = assembly::review(doc, &listed);
    Ok(json!({ "kind": "assembly", "parts": found.parts, "added": found.added }))
}

fn execute(operation: Operation) -> Result<Value, InputError> {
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
                Ok(applied) => {
                    json!({ "kind": "applied", "document": serde_json::to_string(&applied).unwrap_or_default() })
                }
                Err(refusal) => json!({ "kind": "refused", "refusal": refusal }),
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
            let found = changes::review(
                &document(&doc, "document")?,
                &sources,
                occurrence.as_deref(),
            );
            json!({ "kind": "changes", "changes": found })
        }
        Operation::Revision {
            document: doc,
            sources,
            system_id,
        } => {
            let made = revision::revision(&document(&doc, "document")?, &sources, &system_id);
            json!({ "kind": "revision", "view": made.view, "contains": made.contains,
                    "blockers": made.blockers })
        }
        Operation::Trace {
            document: doc,
            sources,
            packages,
            start,
            through,
        } => {
            let doc = document(&doc, "document")?;
            let found = trace::trace(&doc, &sources, &levels(&packages)?, &start, &through);
            json!({ "kind": "trace", "trace": found })
        }
        Operation::Nets {
            document: doc,
            sources,
            packages,
            query,
            limit,
        } => {
            let doc = document(&doc, "document")?;
            let found = trace::search(&doc, &sources, &levels(&packages)?, &query, limit);
            json!({ "kind": "nets", "status": found.status, "nets": found.nets, "total": found.total })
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
    Ok(json!({ "schema": RESULT_SCHEMA, "result": result }))
}
