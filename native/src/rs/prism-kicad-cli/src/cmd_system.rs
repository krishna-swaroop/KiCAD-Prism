//! `system` (cli-spec.md §5.11): System Builder engine calls.
//!
//! - `--request <file>`: one call; validates against `prism.system_engine.request.a0`
//!   before any work (exit 3, `input-invalid`) and prints one
//!   `prism.system_engine.result.a0` document.
//! - `--step <file>`: the parts of a STEP assembly; with `--request <paths.json>` and
//!   `--output <dir>`, those parts as `0.step`, `1.step`… in the list's order.
//! - `--board <file>`: a KiCad board with only its outline, holes and thickness.
//! - `--serve`: persistent JSON-lines worker over stdin/stdout with an in-memory
//!   LRU board cache so callers never re-serialize multi-megabyte board JSON per call.

use crate::args::Args;
use crate::inputs;
use prism_bundle::{Failure, LimitName, Outcome, schema};
use prism_kicad_core::{bare_board::bare_board, sexpr::utf8_text};
use prism_systems::board::{Occurrences, SystemInterface};
use prism_systems::request::{BoardCache, REQUEST_SCHEMA, RunError, run as engine, run_with_cache};
use prism_systems::sources::CachedBoard;
use prism_systems::step::Step;
use serde::Deserialize;
use serde_json::{Value, json};
use std::io::{self, BufRead, Write};
use std::path::Path;

const BOARD_CACHE_CAPACITY: usize = 64;

/// `system --board`: a KiCad board cut down to its bare laminate, for a CAD tool.
pub fn board(args: &Args, file: &str) -> Outcome<Value> {
    let bytes = inputs::read(
        Path::new(file),
        "board",
        LimitName::MaxMemoryBytes,
        &args.limits,
    )?;
    let bare = utf8_text(&bytes).and_then(bare_board).map_err(|why| {
        Failure::input("input-invalid", format!("--board cannot be read: {why}")).argument("board")
    })?;
    Ok(json!({ "board": bare }))
}

/// `system --step`: the parts of a STEP assembly, or the listed ones as a file each. One line of
/// JSON, like a `--serve` reply.
pub fn step(args: &Args, file: &str) -> Outcome<Value> {
    let bytes = inputs::read(
        Path::new(file),
        "step",
        LimitName::MaxMemoryBytes,
        &args.limits,
    )?;
    let read = Step::read(&bytes).map_err(|why| {
        Failure::input("input-invalid", format!("--step cannot be read: {}", why.0))
            .argument("step")
    })?;
    let (Some(request), Some(output)) = (args.option("request"), args.option("output")) else {
        let tree = serde_json::to_value(read.tree());
        return tree.map_err(|e| Failure::internal(e.to_string()));
    };
    let listed = inputs::read(
        Path::new(request),
        "request",
        LimitName::MaxMemberBytes,
        &args.limits,
    )?;
    let paths: Vec<String> = serde_json::from_slice(&listed).map_err(|error| {
        Failure::input(
            "input-invalid",
            format!("--request is not a list of paths: {error}"),
        )
        .argument("request")
    })?;
    let failed = |error: io::Error| {
        Failure::input(
            "output-failed",
            format!("--output cannot be written: {error}"),
        )
        .argument("output")
    };
    let mut written = Vec::new();
    for (i, path) in paths.iter().enumerate() {
        let name = Path::new(output).join(format!("{i}.step"));
        let mut out = io::BufWriter::new(std::fs::File::create_new(&name).map_err(failed)?);
        let found = read
            .extract(path, &mut out)
            .and_then(|f| out.flush().map(|()| f));
        written.push(found.map_err(failed)?);
    }
    Ok(json!({ "written": written }))
}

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

#[derive(Deserialize)]
#[serde(tag = "kind", rename_all = "kebab-case")]
enum ServeCommand {
    #[serde(rename_all = "camelCase")]
    PutBoard {
        key: String,
        #[serde(default)]
        system_interface_path: Option<String>,
        #[serde(default)]
        occurrences_path: Option<String>,
        #[serde(default)]
        system_interface: Option<SystemInterface>,
        #[serde(default)]
        occurrences: Option<Occurrences>,
    },
    Run {
        request: Value,
    },
}

fn read_json_file<T: serde::de::DeserializeOwned>(path: &str, label: &str) -> Result<T, String> {
    let bytes =
        std::fs::read(path).map_err(|e| format!("could not read {label} at {path}: {e}"))?;
    serde_json::from_slice(&bytes).map_err(|e| format!("could not parse {label} at {path}: {e}"))
}

fn handle_put_board(
    cache: &mut BoardCache,
    key: String,
    si_path: Option<String>,
    occ_path: Option<String>,
    si_inline: Option<SystemInterface>,
    occ_inline: Option<Occurrences>,
) -> Value {
    let si = match (si_inline, si_path) {
        (Some(v), _) => Ok(v),
        (None, Some(path)) => read_json_file(&path, "systemInterface"),
        (None, None) => Err("put-board requires systemInterfacePath or systemInterface".to_owned()),
    };
    let occ = match (occ_inline, occ_path) {
        (Some(v), _) => Ok(v),
        (None, Some(path)) => read_json_file(&path, "occurrences"),
        (None, None) => Err("put-board requires occurrencesPath or occurrences".to_owned()),
    };
    match (si, occ) {
        (Ok(system_interface), Ok(occurrences)) => {
            let mpns = cache.put(
                key.clone(),
                CachedBoard::new(system_interface, &occurrences),
            );
            json!({ "ok": true, "key": key, "mpns": mpns })
        }
        (Err(message), _) | (_, Err(message)) => {
            json!({ "ok": false, "code": "board-load-failed", "message": message })
        }
    }
}

fn handle_line(line: &str, cache: &mut BoardCache) -> Value {
    let command: ServeCommand = match serde_json::from_str(line) {
        Ok(cmd) => cmd,
        Err(error) => {
            return json!({
                "ok": false,
                "code": "input-invalid",
                "message": format!("serve command is not valid JSON: {error}")
            });
        }
    };
    match command {
        ServeCommand::PutBoard {
            key,
            system_interface_path,
            occurrences_path,
            system_interface,
            occurrences,
        } => handle_put_board(
            cache,
            key,
            system_interface_path,
            occurrences_path,
            system_interface,
            occurrences,
        ),
        ServeCommand::Run { request } => match run_with_cache(request, cache) {
            Ok(document) => json!({ "ok": true, "document": document }),
            Err(RunError::CacheMiss(missing)) => {
                json!({ "ok": false, "code": "cache-miss", "missing": missing })
            }
            Err(RunError::Input(error)) => {
                json!({
                    "ok": false,
                    "code": "input-invalid",
                    "field": error.field,
                    "message": error.message
                })
            }
        },
    }
}

/// `system --serve`: read newline-delimited commands from stdin and emit one JSON line per reply.
pub fn serve() -> u8 {
    let stdin = io::stdin();
    let stdout = io::stdout();
    let mut reader = io::BufReader::new(stdin.lock());
    let mut out = io::BufWriter::new(stdout.lock());
    let mut cache = BoardCache::new(BOARD_CACHE_CAPACITY);
    let mut line = String::new();
    loop {
        line.clear();
        match reader.read_line(&mut line) {
            Ok(0) => return 0,
            Ok(_) => {}
            Err(_) => return 6,
        }
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        let reply = handle_line(trimmed, &mut cache);
        if serde_json::to_writer(&mut out, &reply).is_err()
            || out.write_all(b"\n").is_err()
            || out.flush().is_err()
        {
            return 6;
        }
    }
}
