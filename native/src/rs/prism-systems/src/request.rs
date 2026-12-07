//! `prism.system_engine.request.a0` in, `prism.system_engine.result.a0` out (cli-spec.md §5.11).

use crate::document::Document;
use crate::sources::Sources;
use crate::view::{self, Filter};
use crate::{changes, ops, release};
use serde::Deserialize;
use serde_json::{Value, json};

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
    Trace {
        document: String,
        sources: Sources,
        pin: String,
        /// The frozen views of the releases packages pin, at any depth (`systemId@release`),
        /// so the trace goes on inside them.
        #[serde(default)]
        frozen: std::collections::BTreeMap<String, crate::trace::FrozenView>,
        #[serde(default)]
        depth: crate::trace::TraceDepth,
        #[serde(default, rename = "bridgePassives")]
        bridge_passives: bool,
    },
    Changes {
        document: String,
        sources: Sources,
        #[serde(default)]
        occurrence: Option<String>,
    },
    Release {
        document: String,
        sources: Sources,
        #[serde(rename = "systemId")]
        system_id: String,
    },
}

#[derive(Deserialize)]
struct Request {
    operation: Operation,
}

fn document(text: &str, field: &'static str) -> Result<Document, InputError> {
    let mut doc: Document = serde_json::from_str(text).map_err(|e| InputError {
        field,
        message: format!("not a prism.system.v4 document: {e}"),
    })?;
    for h in &mut doc.harnesses {
        h.upgrade();
    }
    Ok(doc)
}

/// Run one request, already valid against its schema.
pub fn run(request: Value) -> Result<Value, InputError> {
    let request: Request = serde_json::from_value(request).map_err(|e| InputError {
        field: "operation",
        message: e.to_string(),
    })?;
    let result = match request.operation {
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
        } => {
            let after = crate::view(&document(&doc, "document")?, &sources);
            let delta = match baseline {
                Some(text) => Some(view::delta(
                    &crate::view(&document(&text, "baseline")?, &sources),
                    &after,
                    after.status,
                )),
                None => None,
            };
            let mut result = json!({ "kind": "view", "view": view::filtered(after, &filter.unwrap_or_default()) });
            if let Some(delta) = delta {
                result["delta"] = json!(delta);
            }
            result
        }
        Operation::Trace {
            document: doc,
            sources,
            pin,
            frozen,
            depth,
            bridge_passives,
        } => {
            let opts = crate::trace::TraceOptions {
                depth,
                bridge_passives,
            };
            let parsed = document(&doc, "document")?;
            match crate::trace::trace_with_options(&parsed, &sources, &pin, &frozen, opts) {
                Some(trace) => json!({ "kind": "trace", "trace": trace }),
                None => json!({ "kind": "trace" }),
            }
        }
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
        Operation::Release {
            document: doc,
            sources,
            system_id,
        } => {
            let made = release::release(&document(&doc, "document")?, &sources, &system_id);
            json!({ "kind": "release", "view": made.view, "contains": made.contains,
                    "scene": made.scene, "blockers": made.blockers })
        }
    };
    Ok(json!({ "schema": RESULT_SCHEMA, "result": result }))
}
