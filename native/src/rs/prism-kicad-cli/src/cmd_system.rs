//! `system` (cli-spec.md §5.12): System Builder engine calls.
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
use prism_systems::request::{
    BoardCache, REQUEST_SCHEMA, RunError, run as engine, run_raw_with_shared_cache,
};
use prism_systems::sources::CachedBoard;
use prism_systems::step::Step;
use prism_systems::tall::tall_parts;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json, value::RawValue};
use std::io::{self, BufRead, Write};
use std::path::Path;
use std::sync::{Arc, Mutex, RwLock, mpsc};

const BOARD_CACHE_CAPACITY: usize = 64;
const BOARD_CACHE_MAX_BYTES: usize = 512 * 1024 * 1024;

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
#[serde(rename_all = "camelCase")]
struct ServeFrame {
    kind: String,
    #[serde(default)]
    req_id: Option<Value>,
    #[serde(default)]
    key: Option<String>,
    #[serde(default)]
    system_interface_path: Option<String>,
    #[serde(default)]
    occurrences_path: Option<String>,
    #[serde(default)]
    system_interface: Option<SystemInterface>,
    #[serde(default)]
    occurrences: Option<Occurrences>,
    #[serde(default)]
    path: Option<String>,
    #[serde(default)]
    request: Option<Box<RawValue>>,
}

#[derive(Serialize)]
struct RunReplyOk<'a> {
    ok: bool,
    #[serde(rename = "reqId", skip_serializing_if = "Option::is_none")]
    req_id: Option<&'a Value>,
    document: &'a Value,
}

fn read_json_file<T: serde::de::DeserializeOwned>(path: &str, label: &str) -> Result<T, String> {
    let bytes =
        std::fs::read(path).map_err(|e| format!("could not read {label} at {path}: {e}"))?;
    serde_json::from_slice(&bytes).map_err(|e| format!("could not parse {label} at {path}: {e}"))
}

fn with_req_id(mut reply: Value, req_id: Option<&Value>) -> Value {
    if let (Some(id), Some(obj)) = (req_id, reply.as_object_mut()) {
        obj.insert("reqId".to_owned(), id.clone());
    }
    reply
}

fn handle_put_board(
    cache: &RwLock<BoardCache>,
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
            let cached = CachedBoard::new(system_interface, &occurrences);
            let mpns = cache
                .write()
                .unwrap_or_else(|e| e.into_inner())
                .put(key.clone(), cached);
            json!({ "ok": true, "key": key, "mpns": mpns })
        }
        (Err(message), _) | (_, Err(message)) => {
            json!({ "ok": false, "code": "board-load-failed", "message": message })
        }
    }
}

fn panic_message(payload: Box<dyn std::any::Any + Send>) -> String {
    if let Some(msg) = payload.downcast_ref::<&str>() {
        (*msg).to_owned()
    } else if let Some(msg) = payload.downcast_ref::<String>() {
        msg.clone()
    } else {
        "engine worker panicked".to_owned()
    }
}

fn write_run_reply_with<W, F>(
    out: &Mutex<io::BufWriter<W>>,
    req_id: Option<&Value>,
    run: F,
) -> io::Result<()>
where
    W: io::Write,
    F: FnOnce() -> Result<Value, RunError>,
{
    let mut buf = Vec::with_capacity(4096);
    match std::panic::catch_unwind(std::panic::AssertUnwindSafe(run)) {
        Ok(Ok(document)) => {
            let reply = RunReplyOk {
                ok: true,
                req_id,
                document: &document,
            };
            let _ = serde_json::to_writer(&mut buf, &reply);
        }
        Ok(Err(RunError::CacheMiss(missing))) => {
            let reply = with_req_id(
                json!({ "ok": false, "code": "cache-miss", "missing": missing }),
                req_id,
            );
            let _ = serde_json::to_writer(&mut buf, &reply);
        }
        Ok(Err(RunError::Input(error))) => {
            let reply = with_req_id(
                json!({
                    "ok": false,
                    "code": "input-invalid",
                    "field": error.field,
                    "message": error.message
                }),
                req_id,
            );
            let _ = serde_json::to_writer(&mut buf, &reply);
        }
        Err(payload) => {
            let reply = with_req_id(
                json!({
                    "ok": false,
                    "code": "internal-error",
                    "message": format!("engine panicked: {}", panic_message(payload))
                }),
                req_id,
            );
            let _ = serde_json::to_writer(&mut buf, &reply);
        }
    }
    buf.push(b'\n');
    let mut guard = out.lock().unwrap_or_else(|e| e.into_inner());
    guard.write_all(&buf)?;
    guard.flush()
}

fn write_run_reply(
    out: &Mutex<io::BufWriter<io::Stdout>>,
    raw: &str,
    req_id: Option<&Value>,
    cache: &RwLock<BoardCache>,
) -> io::Result<()> {
    write_run_reply_with(out, req_id, || run_raw_with_shared_cache(raw, cache))
}

fn write_value_reply(out: &Mutex<io::BufWriter<io::Stdout>>, reply: &Value) -> io::Result<()> {
    let mut buf = Vec::with_capacity(256);
    let _ = serde_json::to_writer(&mut buf, reply);
    buf.push(b'\n');
    let mut guard = out.lock().unwrap_or_else(|e| e.into_inner());
    guard.write_all(&buf)?;
    guard.flush()
}

struct RunJob {
    req_id: Value,
    request: Box<RawValue>,
}

fn serve_workers() -> usize {
    std::thread::available_parallelism()
        .map(|n| n.get().clamp(2, 4))
        .unwrap_or(2)
}

fn spawn_workers(
    rx: Arc<Mutex<mpsc::Receiver<RunJob>>>,
    cache: Arc<RwLock<BoardCache>>,
    out: Arc<Mutex<io::BufWriter<io::Stdout>>>,
) -> Vec<std::thread::JoinHandle<()>> {
    (0..serve_workers())
        .map(|_| {
            let rx = Arc::clone(&rx);
            let cache = Arc::clone(&cache);
            let out = Arc::clone(&out);
            std::thread::spawn(move || {
                loop {
                    // Its own statement: a guard in the loop's condition is held while the job runs, and
                    // the other threads wait.
                    let job = rx.lock().unwrap_or_else(|e| e.into_inner()).recv();
                    let Ok(job) = job else { break };
                    if write_run_reply(&out, job.request.get(), Some(&job.req_id), &cache).is_err()
                    {
                        break;
                    }
                }
            })
        })
        .collect()
}

fn handle_run_frame(
    request: Option<Box<RawValue>>,
    req_id: Option<Value>,
    tx: &mpsc::Sender<RunJob>,
    cache: &RwLock<BoardCache>,
    out: &Mutex<io::BufWriter<io::Stdout>>,
) -> io::Result<()> {
    let Some(request) = request else {
        let reply = with_req_id(
            json!({
                "ok": false,
                "code": "input-invalid",
                "message": "run requires request"
            }),
            req_id.as_ref(),
        );
        return write_value_reply(out, &reply);
    };
    match req_id {
        Some(id) => tx
            .send(RunJob {
                req_id: id,
                request,
            })
            .map_err(|_| io::Error::new(io::ErrorKind::BrokenPipe, "worker pool closed")),
        None => write_run_reply(out, request.get(), None, cache),
    }
}

fn dispatch_frame(
    trimmed: &str,
    tx: &mpsc::Sender<RunJob>,
    cache: &RwLock<BoardCache>,
    out: &Mutex<io::BufWriter<io::Stdout>>,
) -> io::Result<()> {
    let frame: ServeFrame = match serde_json::from_str(trimmed) {
        Ok(frame) => frame,
        Err(error) => {
            let reply = json!({
                "ok": false,
                "code": "input-invalid",
                "message": format!("serve command is not valid JSON: {error}")
            });
            return write_value_reply(out, &reply);
        }
    };
    let req_id = frame.req_id;
    match frame.kind.as_str() {
        "put-board" => {
            let reply = match frame.key {
                Some(key) => handle_put_board(
                    cache,
                    key,
                    frame.system_interface_path,
                    frame.occurrences_path,
                    frame.system_interface,
                    frame.occurrences,
                ),
                None => json!({
                    "ok": false,
                    "code": "input-invalid",
                    "message": "put-board requires key"
                }),
            };
            write_value_reply(out, &with_req_id(reply, req_id.as_ref()))
        }
        "tall-parts" => {
            let path = frame.path.unwrap_or_default();
            let found = std::fs::File::open(&path)
                .map_err(|e| format!("could not read {path}: {e}"))
                .and_then(|file| tall_parts(io::BufReader::new(file)));
            let reply = match found {
                Ok(parts) => json!({ "ok": true, "parts": parts }),
                Err(message) => {
                    json!({ "ok": false, "code": "board-load-failed", "message": message })
                }
            };
            write_value_reply(out, &with_req_id(reply, req_id.as_ref()))
        }
        "run" => handle_run_frame(frame.request, req_id, tx, cache, out),
        other => {
            let reply = json!({
                "ok": false,
                "code": "input-invalid",
                "message": format!("unknown serve command kind: {other}")
            });
            write_value_reply(out, &with_req_id(reply, req_id.as_ref()))
        }
    }
}

/// `system --serve`: read newline-delimited commands from stdin and emit one JSON line per reply.
/// Commands carrying `reqId` execute concurrently on a small thread pool sharing one board cache.
pub fn serve() -> u8 {
    let stdin = io::stdin();
    let mut reader = io::BufReader::new(stdin.lock());
    let out = Arc::new(Mutex::new(io::BufWriter::new(io::stdout())));
    let cache = Arc::new(RwLock::new(BoardCache::with_limits(
        BOARD_CACHE_CAPACITY,
        BOARD_CACHE_MAX_BYTES,
    )));
    let (tx, rx) = mpsc::channel::<RunJob>();
    let workers = spawn_workers(
        Arc::new(Mutex::new(rx)),
        Arc::clone(&cache),
        Arc::clone(&out),
    );
    let mut line = String::new();
    let mut status = 0u8;
    loop {
        line.clear();
        match reader.read_line(&mut line) {
            Ok(0) => break,
            Ok(_) => {}
            Err(_) => {
                status = 6;
                break;
            }
        }
        let trimmed = line.trim();
        if !trimmed.is_empty() && dispatch_frame(trimmed, &tx, &cache, &out).is_err() {
            status = 6;
            break;
        }
    }
    drop(tx);
    for worker in workers {
        let _ = worker.join();
    }
    status
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn worker_panic_returns_immediate_error_and_keeps_writer_usable() {
        let out = Mutex::new(io::BufWriter::new(Vec::<u8>::new()));
        let req_1 = json!(1);
        write_run_reply_with(&out, Some(&req_1), || panic!("boom")).unwrap();
        let req_2 = json!(2);
        write_run_reply_with(&out, Some(&req_2), || {
            Ok(json!({ "result": { "ok": true } }))
        })
        .unwrap();
        let bytes = out.into_inner().unwrap().into_inner().unwrap();
        let text = String::from_utf8(bytes).unwrap();
        let lines: Vec<Value> = text
            .lines()
            .map(|l| serde_json::from_str(l).unwrap())
            .collect();
        assert_eq!(lines.len(), 2);
        assert_eq!(lines[0]["ok"], false);
        assert_eq!(lines[0]["reqId"], 1);
        assert_eq!(lines[0]["code"], "internal-error");
        assert!(lines[0]["message"].as_str().unwrap().contains("boom"));
        assert_eq!(lines[1]["ok"], true);
        assert_eq!(lines[1]["reqId"], 2);
    }
}
