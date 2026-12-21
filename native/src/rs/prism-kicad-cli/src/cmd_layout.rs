//! `layout <query> --bundle <path.prism>` (cli-spec.md §5.11): one layout
//! review query or copper picture, answered by `prism-layout`.

use crate::args::Args;
use crate::output::{Diagnostic, Severity, Stderr};
use crate::process;
use prism_bundle::{Failure, Outcome, temp};
use prism_layout::{Cache, Command, ErrorKind, LayoutError};
use serde_json::{Value, json};
use std::io::{IsTerminal, Read, Write};
use std::path::Path;

const MAX_REQUEST_BYTES: u64 = 16 * 1024 * 1024;

/// Run `query`; return the process exit code.
pub fn run(args: &Args, query: Command, stderr: &Stderr) -> Outcome<u8> {
    let request = read_request(args.option("request").map(Path::new))?;
    let bundle = Path::new(args.option("bundle").unwrap_or_default());
    if !bundle.is_file() {
        return Err(
            Failure::input("input-not-found", "--bundle is not an existing file")
                .argument("bundle"),
        );
    }
    let (svg_out, png_out) = (args.option("svg-out"), args.option("png-out"));
    if svg_out.is_some() && png_out.is_some() {
        return Err(Failure::usage(
            "option-conflict",
            "--svg-out and --png-out exclude each other",
        ));
    }
    let build = build_stamp();
    let cache = args.option("cache-dir").map(|dir| Cache {
        dir: Path::new(dir),
        build: build.as_bytes(),
    });
    let answer = prism_layout::answer_bundle(bundle, query, &request, png_out.is_some(), cache)
        .map_err(failure)?;
    let mut document = answer.document;
    if let Some(path) = svg_out {
        move_svg(&mut document, path)?;
    }
    if let Some((path, png)) = png_out.zip(answer.png) {
        write_picture("--png-out", path, &png)?;
        document["png_path"] = json!(path);
    }
    write_stdout(&document, stderr)
}

/// What tells this executable from another build of it: its version, size and
/// modification time. Reading its bytes would cost more than most queries.
fn build_stamp() -> String {
    let file = std::env::current_exe().and_then(std::fs::metadata);
    let (size, modified) = file.map_or((0, None), |m| (m.len(), m.modified().ok()));
    let modified = modified.and_then(|m| m.duration_since(std::time::UNIX_EPOCH).ok());
    format!("{}/{size}/{modified:?}", env!("CARGO_PKG_VERSION"))
}

fn failure(error: LayoutError) -> Failure {
    let argument = match error.kind {
        ErrorKind::Request => "request",
        ErrorKind::Bundle => "bundle",
        ErrorKind::Internal => return Failure::internal(error.message),
    };
    Failure::input(error.code, error.message).argument(argument)
}

fn unreadable() -> Failure {
    Failure::input("input-read-failed", "the request could not be read").argument("request")
}

/// The request from its file, or from stdin; no bytes at all are `{}`.
fn read_request(path: Option<&Path>) -> Outcome<Value> {
    let mut bytes = Vec::new();
    if let Some(path) = path {
        let file = std::fs::File::open(path).map_err(|_| {
            Failure::input("input-not-found", "--request is not a readable file")
                .argument("request")
        })?;
        file.take(MAX_REQUEST_BYTES + 1)
            .read_to_end(&mut bytes)
            .map_err(|_| unreadable())?;
    } else if !std::io::stdin().is_terminal() {
        std::io::stdin()
            .lock()
            .take(MAX_REQUEST_BYTES + 1)
            .read_to_end(&mut bytes)
            .map_err(|_| unreadable())?;
    }
    if bytes.len() as u64 > MAX_REQUEST_BYTES {
        return Err(
            Failure::input("input-invalid", "the request is larger than 16 MiB")
                .argument("request"),
        );
    }
    if bytes.iter().all(u8::is_ascii_whitespace) {
        return Ok(json!({}));
    }
    serde_json::from_slice(&bytes).map_err(|error| {
        Failure::input("input-invalid", format!("the request is not JSON: {error}"))
            .argument("request")
    })
}

/// Write the picture to `path` and leave `svg_path` in its place.
fn move_svg(answer: &mut Value, path: &str) -> Outcome<()> {
    let fields = answer
        .as_object_mut()
        .ok_or_else(|| Failure::internal("the layout answer is not an object"))?;
    let svg = fields.remove("svg");
    let svg = svg
        .as_ref()
        .and_then(Value::as_str)
        .ok_or_else(|| Failure::internal("the layout answer has no svg"))?;
    write_picture("--svg-out", path, svg.as_bytes())?;
    fields.insert("svg_path".to_owned(), json!(path));
    Ok(())
}

fn write_picture(option: &str, path: &str, bytes: &[u8]) -> Outcome<()> {
    write_atomic(Path::new(path), bytes).map_err(|error| {
        Failure::output(
            "output-write-failed",
            format!("{option} could not be written: {error}"),
        )
    })
}

fn write_atomic(path: &Path, bytes: &[u8]) -> std::io::Result<()> {
    let name = path
        .file_name()
        .ok_or(std::io::ErrorKind::InvalidInput)?
        .to_string_lossy();
    let temporary = path.with_file_name(format!(".{name}.prism-kicad-{}.tmp", std::process::id()));
    temp::register(temporary.clone());
    let written =
        std::fs::write(&temporary, bytes).and_then(|()| std::fs::rename(&temporary, path));
    if written.is_err() {
        let _ = std::fs::remove_file(&temporary);
    }
    temp::unregister(&temporary);
    written
}

fn write_stdout(answer: &Value, stderr: &Stderr) -> Outcome<u8> {
    let mut bytes = serde_json::to_vec(answer)
        .map_err(|error| Failure::internal(format!("the answer did not serialize: {error}")))?;
    bytes.push(b'\n');
    if !process::take_stdout() {
        return Ok(0);
    }
    let mut out = std::io::stdout().lock();
    if out.write_all(&bytes).and_then(|()| out.flush()).is_ok() {
        return Ok(0);
    }
    stderr.emit(&Diagnostic {
        severity: Severity::Error,
        code: "stdout-write-failed",
        message: "stdout could not be written",
        stage: None,
        argument: None,
        location: None,
        limit: None,
    });
    Ok(6)
}
