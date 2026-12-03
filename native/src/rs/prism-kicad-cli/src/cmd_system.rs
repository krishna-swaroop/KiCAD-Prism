//! `system` (cli-spec.md §5.11): one System Builder engine call.
//!
//! The request file validates against `prism.system_engine.request.a0`
//! before any work (exit 3, `input-invalid`); `prism-systems` answers it with
//! one `prism.system_engine.result.a0` document. A refused op batch is a
//! result, not a failure: exit 0.

use crate::args::Args;
use crate::inputs;
use prism_bundle::{Failure, LimitName, Outcome, schema};
use prism_systems::request::{REQUEST_SCHEMA, run as engine};
use serde_json::Value;
use std::path::Path;

/// `system --request`.
pub fn run(args: &Args) -> Outcome<(Value, u8)> {
    let path = Path::new(args.option("request").unwrap_or_default());
    let bytes = inputs::read(path, "request", LimitName::MaxMemberBytes, &args.limits)?;
    prism_bundle::reader::json_bounds(&bytes, &args.limits, false, "--request").map_err(
        |mut failure| {
            failure.argument = Some("request");
            failure.finding.location = None;
            failure
        },
    )?;
    let value: Value = serde_json::from_slice(&bytes).map_err(|error| {
        Failure::input("input-invalid", format!("--request is not JSON: {error}"))
            .argument("request")
    })?;
    schema::validate(REQUEST_SCHEMA, &value).map_err(|violation| {
        Failure::input(
            "input-invalid",
            format!("--request breaks {REQUEST_SCHEMA}: {}", violation.message),
        )
        .argument("request")
    })?;
    let result = engine(value).map_err(|error| {
        Failure::input(
            "input-invalid",
            format!("--request {}: {}", error.field, error.message),
        )
        .argument("request")
    })?;
    Ok((result, 0))
}
