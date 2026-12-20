//! `fabrication compare` and `fabrication view`: Rust-accelerated Gerber RS-274X
//! and Excellon comparison, single-revision view model, and streaming SVG rendering.

use crate::args::{Args, Command};
use crate::output::{Diagnostic, Severity, Stderr};
use crate::process;
use prism_bundle::{Failure, Outcome, temp};
use prism_gerber::ViewError;
use std::io::{BufWriter, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};

static SERIAL: AtomicU64 = AtomicU64::new(0);

/// Run `fabrication compare` or `fabrication view`; return the process exit code.
pub fn run(args: &Args, stderr: &Stderr) -> Outcome<u8> {
    match args.command {
        Command::FabricationCompare => run_compare(args, stderr),
        Command::FabricationView => run_view(args, stderr),
        _ => Err(Failure::internal("not a fabrication command")),
    }
}

fn run_compare(args: &Args, stderr: &Stderr) -> Outcome<u8> {
    let base = Path::new(args.option("base").unwrap_or_default());
    let head = Path::new(args.option("head").unwrap_or_default());
    require_directory(base, "base")?;
    require_directory(head, "head")?;
    let render_dir = args.option("render-dir").map(Path::new);
    let result = prism_gerber::compare_directories(base, head, render_dir, args.threads as usize)
        .map_err(|message| Failure::output("output-write-failed", message))?;
    if let Some(output_path) = args.option("output") {
        write_json_atomic(Path::new(output_path), &result)?;
    }
    emit_json(&result, stderr)
}

fn run_view(args: &Args, stderr: &Stderr) -> Outcome<u8> {
    let dir = Path::new(args.option("in").unwrap_or_default());
    require_directory(dir, "in")?;
    let render_dir = args.option("render-dir").map(Path::new);
    let result = prism_gerber::view_directory(dir, render_dir, &args.layers, args.threads as usize)
        .map_err(|error| match error {
            ViewError::EmptyPackage => Failure::input(
                "no-fabrication-layers",
                "No Gerber or drill files in this package",
            )
            .argument("in"),
            ViewError::Io(message) => Failure::output("output-write-failed", message),
        })?;
    if let Some(output_path) = args.option("output") {
        write_json_atomic(Path::new(output_path), &result)?;
    }
    emit_json(&result, stderr)
}

fn require_directory(path: &Path, argument: &'static str) -> Outcome<()> {
    if path.is_dir() {
        Ok(())
    } else {
        Err(Failure::input(
            "input-not-found",
            format!(
                "--{argument} is not an existing directory: {}",
                path.display()
            ),
        )
        .argument(argument))
    }
}

fn write_json_atomic(path: &Path, document: &impl serde::Serialize) -> Outcome<()> {
    let name = path
        .file_name()
        .and_then(|n| n.to_str())
        .ok_or_else(|| output_failed("-o does not name a file"))?;
    let dir = match path.parent() {
        Some(parent) if !parent.as_os_str().is_empty() => parent.to_path_buf(),
        _ => PathBuf::from("."),
    };
    if !dir.is_dir() {
        return Err(output_failed("-o's directory does not exist"));
    }
    let serial = SERIAL.fetch_add(1, Ordering::Relaxed);
    let temp_path = dir.join(format!(
        ".{name}.prism-kicad-{}-{serial}.tmp",
        std::process::id()
    ));
    let file = std::fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&temp_path)
        .map_err(|error| output_failed(format!("the temp file could not be created: {error}")))?;
    temp::register(temp_path.clone());
    let mut writer = BufWriter::new(file);
    let written = serde_json::to_writer(&mut writer, document)
        .map_err(std::io::Error::other)
        .and_then(|()| writer.write_all(b"\n"))
        .and_then(|()| writer.into_inner().map_err(|error| error.into_error()))
        .and_then(|file| file.sync_all());
    if let Err(error) = written {
        let _ = std::fs::remove_file(&temp_path);
        temp::unregister(&temp_path);
        return Err(output_failed(format!(
            "the result could not be written: {error}"
        )));
    }
    if let Err(error) = std::fs::rename(&temp_path, path) {
        let _ = std::fs::remove_file(&temp_path);
        temp::unregister(&temp_path);
        return Err(output_failed(format!(
            "the result could not be renamed into place: {error}"
        )));
    }
    temp::unregister(&temp_path);
    Ok(())
}

fn output_failed(message: impl Into<String>) -> Failure {
    Failure::output("output-write-failed", message).argument("output")
}

fn emit_json(document: &impl serde::Serialize, stderr: &Stderr) -> Outcome<u8> {
    let mut bytes = serde_json::to_vec(document).map_err(|error| {
        Failure::internal(format!("fabrication result did not serialize: {error}"))
    })?;
    bytes.push(b'\n');
    if !process::take_stdout() {
        return Ok(0);
    }
    let mut out = std::io::stdout().lock();
    if out.write_all(&bytes).and_then(|()| out.flush()).is_ok() {
        Ok(0)
    } else {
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
}
