//! `placement`: Rust-accelerated KiCad embedded-file hashing, encoding,
//! footprint/symbol placement rewriting, and parallel DBL export materialization.
//!
//! Subcommands:
//! - `placement hash-mmh3 --in <file> [COMMON]`
//! - `placement embed-model --request <req.json> [-o <form.txt>] [COMMON]`
//! - `placement materialize-batch --request <manifest.json> [COMMON]`

use crate::args::{Args, Command};
use crate::inputs;
use crate::output::{Diagnostic, Severity, Stderr};
use crate::process;
use prism_bundle::{Failure, LimitName, Outcome, temp};
use prism_kicad_core::embedded_files::{
    DECODE_MAX_RAW_BYTES, DEFAULT_EMBED_MAX_COMPRESSED_BYTES, EMBED_MAX_RAW_MODEL_BYTES,
    EmbeddedFileError, EmbeddedFileErrorKind, FootprintModelInput, FootprintRewriteOptions,
    SymbolRewriteOptions, compress_model, embedded_file_form, embedded_file_form_len,
    embedded_model_name, kicad_mmh3_128, rewrite_footprint_payload, rewrite_symbol_payload,
    sha256_hex, with_symbol_library_version,
};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::HashSet;
use std::fmt::Write as _;
use std::io::{Read, Write};
use std::path::Path;
use std::sync::Mutex;
use std::sync::atomic::{AtomicU64, AtomicUsize, Ordering};

const MAX_MANIFEST_BYTES: u64 = 128 * 1024 * 1024;
const INLINE_MODEL_COPY_THRESHOLD: u64 = 4 * 1024 * 1024;

static TEMP_SERIAL: AtomicU64 = AtomicU64::new(0);

/// Dispatch any `placement` subcommand and write one compact JSON document to stdout.
pub fn run(args: &Args, stderr: &Stderr) -> Outcome<u8> {
    let payload = match args.command {
        Command::PlacementHashMmh3 => serde_json::to_vec(&run_hash_mmh3(args)?),
        Command::PlacementEmbedModel => serde_json::to_vec(&run_embed_model(args)?),
        Command::PlacementMaterializeBatch => serde_json::to_vec(&run_materialize_batch(args)?),
        _ => return Err(Failure::internal("not a placement command")),
    }
    .map_err(|error| Failure::internal(format!("placement result failed to serialize: {error}")))?;
    write_stdout_json(&payload, stderr)
}

fn write_stdout_json(bytes: &[u8], stderr: &Stderr) -> Outcome<u8> {
    if !process::take_stdout() {
        return Ok(0);
    }
    let mut out = std::io::stdout().lock();
    if out
        .write_all(bytes)
        .and_then(|()| out.write_all(b"\n"))
        .and_then(|()| out.flush())
        .is_ok()
    {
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

// --------------------------------------------------------------- hash-mmh3

#[derive(Serialize)]
struct HashMmh3Output {
    checksum: String,
    sha256: String,
    size_bytes: usize,
}

fn run_hash_mmh3(args: &Args) -> Outcome<HashMmh3Output> {
    let path = Path::new(args.option("in").unwrap_or_default());
    let bytes = read_bounded_file(path, "in", DECODE_MAX_RAW_BYTES as u64, args)?;
    Ok(HashMmh3Output {
        checksum: kicad_mmh3_128(&bytes),
        sha256: sha256_hex(&bytes),
        size_bytes: bytes.len(),
    })
}

// ------------------------------------------------------------- embed-model

#[derive(Deserialize)]
struct EmbedModelRequest {
    model_path: String,
    #[serde(default)]
    compressed_path: Option<String>,
    #[serde(default)]
    file_name: Option<String>,
    #[serde(default)]
    embedded_name: Option<String>,
    #[serde(default)]
    indent: Option<String>,
    #[serde(default)]
    unit: Option<String>,
    #[serde(default)]
    checksum: Option<String>,
    #[serde(default)]
    compress_only: bool,
    #[serde(default)]
    compressed_output_path: Option<String>,
    #[serde(default)]
    form_output_path: Option<String>,
    #[serde(default)]
    max_raw_bytes: Option<usize>,
    #[serde(default)]
    max_compressed_bytes: Option<usize>,
}

#[derive(Serialize)]
struct EmbedModelOutput {
    embedded_name: String,
    checksum: String,
    raw_size_bytes: usize,
    compressed_size_bytes: usize,
    form_bytes: usize,
    sha256: String,
    compressed_sha256: String,
}

fn run_embed_model(args: &Args) -> Outcome<EmbedModelOutput> {
    let req: EmbedModelRequest = read_request_json(args)?;
    let max_raw = req
        .max_raw_bytes
        .unwrap_or(EMBED_MAX_RAW_MODEL_BYTES)
        .min(DECODE_MAX_RAW_BYTES);
    let max_compressed = req
        .max_compressed_bytes
        .unwrap_or(DEFAULT_EMBED_MAX_COMPRESSED_BYTES)
        .min(DECODE_MAX_RAW_BYTES);
    let model_path = Path::new(&req.model_path);
    let raw = read_bounded_file(model_path, "request", max_raw as u64, args)?;
    let compressed = match &req.compressed_path {
        Some(path) => read_bounded_file(Path::new(path), "request", max_compressed as u64, args)?,
        None => {
            let bytes = compress_model(&raw).map_err(map_embedded_error)?;
            let effective_cap =
                (max_compressed as u64).min(args.limits.get(LimitName::MaxMemberBytes));
            if bytes.len() as u64 > effective_cap {
                return Err(Failure::limit(
                    LimitName::MaxMemberBytes,
                    effective_cap,
                    Some(bytes.len() as u64),
                    format!(
                        "compressed model size {} exceeds limit {effective_cap}",
                        bytes.len()
                    ),
                )
                .argument("request"));
            }
            bytes
        }
    };
    if let Some(out_path) = &req.compressed_output_path {
        write_atomic(Path::new(out_path), &compressed)?;
    }
    let file_name = req.file_name.as_deref().unwrap_or(&req.model_path);
    let embedded_name = req
        .embedded_name
        .unwrap_or_else(|| embedded_model_name(file_name, &raw));
    let indent = req.indent.as_deref().unwrap_or("\t\t");
    let unit = req.unit.as_deref().unwrap_or("\t");
    let checksum = if req.compress_only {
        req.checksum.unwrap_or_default()
    } else {
        req.checksum.unwrap_or_else(|| kicad_mmh3_128(&raw))
    };
    let form_bytes = embedded_file_form_len(&embedded_name, compressed.len(), indent, unit);
    let form_dest = args.option("output").or(req.form_output_path.as_deref());
    if !req.compress_only
        && let Some(dest) = form_dest
    {
        let form = embedded_file_form(
            &embedded_name,
            &raw,
            &compressed,
            indent,
            unit,
            Some(&checksum),
        );
        write_atomic(Path::new(dest), form.as_bytes())?;
    }
    Ok(EmbedModelOutput {
        embedded_name,
        checksum,
        raw_size_bytes: raw.len(),
        compressed_size_bytes: compressed.len(),
        form_bytes,
        sha256: sha256_hex(&raw),
        compressed_sha256: sha256_hex(&compressed),
    })
}

// ------------------------------------------------------- materialize-batch

#[derive(Deserialize)]
struct MaterializeBatchRequest {
    #[serde(default)]
    symbols: Vec<BatchSymbolJob>,
    #[serde(default)]
    footprints: Vec<BatchFootprintJob>,
    #[serde(default)]
    models: Vec<BatchModelJob>,
}

#[derive(Deserialize)]
struct BatchSymbolJob {
    id: String,
    source_path: String,
    dest_path: String,
    #[serde(default)]
    footprint_ref: Option<String>,
    #[serde(default)]
    metadata_fields: Vec<(String, String)>,
    #[serde(default)]
    strip_reserved_stamps: bool,
    #[serde(default)]
    drop_grams_field: bool,
    #[serde(default)]
    stamp_fields: Vec<(String, String)>,
}

#[derive(Deserialize)]
struct BatchModelRef {
    id: String,
    canonical_path: String,
    #[serde(default)]
    name: String,
    external_path: String,
}

#[derive(Deserialize)]
struct BatchFootprintJob {
    id: String,
    source_path: String,
    dest_path: String,
    #[serde(default)]
    models: Vec<BatchModelRef>,
    #[serde(default)]
    embed_models: bool,
    #[serde(default)]
    max_raw_model_bytes: Option<usize>,
    #[serde(default)]
    max_compressed_bytes: Option<usize>,
    #[serde(default)]
    compressed_copies_root: Option<String>,
    #[serde(default)]
    fallback_on_embed_error: bool,
}

#[derive(Deserialize)]
struct BatchModelJob {
    id: String,
    source_path: String,
    dest_path: String,
    expected_sha256: String,
}

#[derive(Serialize)]
struct BatchSymbolResult {
    id: String,
    size_bytes: usize,
    sha256: String,
}

#[derive(Serialize)]
struct BatchFootprintResult {
    id: String,
    size_bytes: usize,
    sha256: String,
    embedded_model_ids: Vec<String>,
    complete: bool,
    fallback_to_external: bool,
}

#[derive(Serialize)]
struct BatchModelResult {
    id: String,
    status: &'static str,
    size_bytes: u64,
}

#[derive(Serialize)]
struct MaterializeBatchOutput {
    symbols: Vec<BatchSymbolResult>,
    footprints: Vec<BatchFootprintResult>,
    models: Vec<BatchModelResult>,
}

fn run_materialize_batch(args: &Args) -> Outcome<MaterializeBatchOutput> {
    let manifest: MaterializeBatchRequest = read_request_json(args)?;
    check_unique_destinations(&manifest)?;
    let worker_count = (args.threads as usize).clamp(1, 64);

    let symbols = run_parallel(&manifest.symbols, worker_count, |job| {
        execute_symbol_job(job, args)
    })?;
    let footprints = run_parallel(&manifest.footprints, worker_count, |job| {
        execute_footprint_job(job, args)
    })?;
    let models = run_parallel(&manifest.models, worker_count, |job| {
        execute_model_job(job, args)
    })?;

    Ok(MaterializeBatchOutput {
        symbols,
        footprints,
        models,
    })
}

fn check_unique_destinations(manifest: &MaterializeBatchRequest) -> Outcome<()> {
    let mut seen: HashSet<&str> = HashSet::new();
    for path in manifest
        .symbols
        .iter()
        .map(|j| j.dest_path.as_str())
        .chain(manifest.footprints.iter().map(|j| j.dest_path.as_str()))
        .chain(manifest.models.iter().map(|j| j.dest_path.as_str()))
    {
        if !seen.insert(path) {
            return Err(Failure::input(
                "duplicate-destination",
                format!("batch manifest lists destination more than once: {path}"),
            )
            .argument("request"));
        }
    }
    Ok(())
}

fn run_parallel<T, R, F>(items: &[T], max_workers: usize, task: F) -> Outcome<Vec<R>>
where
    T: Sync,
    R: Send,
    F: Fn(&T) -> Outcome<R> + Sync,
{
    if items.is_empty() {
        return Ok(Vec::new());
    }
    if max_workers <= 1 || items.len() == 1 {
        return items.iter().map(&task).collect();
    }
    let workers = max_workers.min(items.len());
    let next_index = AtomicUsize::new(0);
    let results: Mutex<Vec<Option<R>>> = Mutex::new((0..items.len()).map(|_| None).collect());
    let first_error: Mutex<Option<Failure>> = Mutex::new(None);

    std::thread::scope(|scope| {
        for _ in 0..workers {
            scope.spawn(|| {
                loop {
                    if first_error.lock().is_ok_and(|slot| slot.is_some()) {
                        break;
                    }
                    let index = next_index.fetch_add(1, Ordering::Relaxed);
                    if index >= items.len() {
                        break;
                    }
                    match task(&items[index]) {
                        Ok(result) => {
                            if let Ok(mut guard) = results.lock() {
                                guard[index] = Some(result);
                            }
                        }
                        Err(failure) => {
                            if let Ok(mut guard) = first_error.lock()
                                && guard.is_none()
                            {
                                *guard = Some(failure);
                            }
                            break;
                        }
                    }
                }
            });
        }
    });

    if let Some(failure) = first_error.into_inner().ok().flatten() {
        return Err(failure);
    }
    let collected = results
        .into_inner()
        .map_err(|_| Failure::internal("batch worker lock poisoned"))?;
    collected
        .into_iter()
        .map(|slot| slot.ok_or_else(|| Failure::internal("missing batch worker result")))
        .collect()
}

fn execute_symbol_job(job: &BatchSymbolJob, args: &Args) -> Outcome<BatchSymbolResult> {
    let raw = read_bounded_file(
        Path::new(&job.source_path),
        "request",
        DECODE_MAX_RAW_BYTES as u64,
        args,
    )?;
    let normalized = with_symbol_library_version(&raw);
    let rewritten = rewrite_symbol_payload(
        &normalized,
        &SymbolRewriteOptions {
            metadata_fields: job.metadata_fields.clone(),
            footprint_ref: job.footprint_ref.clone(),
            strip_reserved_stamps: job.strip_reserved_stamps,
            drop_grams_field: job.drop_grams_field,
            stamp_fields: job.stamp_fields.clone(),
        },
    )
    .map_err(map_embedded_error)?;
    write_direct(Path::new(&job.dest_path), &rewritten)?;
    Ok(BatchSymbolResult {
        id: job.id.clone(),
        size_bytes: rewritten.len(),
        sha256: sha256_hex(&rewritten),
    })
}

fn execute_footprint_job(job: &BatchFootprintJob, args: &Args) -> Outcome<BatchFootprintResult> {
    let raw = read_bounded_file(
        Path::new(&job.source_path),
        "request",
        DECODE_MAX_RAW_BYTES as u64,
        args,
    )?;
    let models: Vec<FootprintModelInput> = job
        .models
        .iter()
        .map(|m| FootprintModelInput {
            id: m.id.clone(),
            canonical_path: m.canonical_path.clone(),
            name: m.name.clone(),
            external_path: m.external_path.clone(),
        })
        .collect();
    let max_member =
        usize::try_from(args.limits.get(LimitName::MaxMemberBytes)).unwrap_or(usize::MAX);
    let mut options = FootprintRewriteOptions {
        models,
        embed_models: job.embed_models,
        max_raw_model_bytes: job
            .max_raw_model_bytes
            .unwrap_or(EMBED_MAX_RAW_MODEL_BYTES)
            .min(DECODE_MAX_RAW_BYTES)
            .min(max_member),
        max_compressed_bytes: job
            .max_compressed_bytes
            .unwrap_or(DEFAULT_EMBED_MAX_COMPRESSED_BYTES)
            .min(DECODE_MAX_RAW_BYTES)
            .min(max_member),
        compressed_copies_root: job.compressed_copies_root.clone(),
    };
    let mut fallback_to_external = false;
    let outcome = match rewrite_footprint_payload(&raw, &options) {
        Ok(outcome) => outcome,
        Err(error)
            if job.embed_models
                && job.fallback_on_embed_error
                && is_embed_fallback_error(error.kind) =>
        {
            fallback_to_external = true;
            options.embed_models = false;
            rewrite_footprint_payload(&raw, &options).map_err(map_embedded_error)?
        }
        Err(error) => return Err(map_embedded_error(error)),
    };
    write_direct(Path::new(&job.dest_path), &outcome.payload)?;
    Ok(BatchFootprintResult {
        id: job.id.clone(),
        size_bytes: outcome.payload.len(),
        sha256: sha256_hex(&outcome.payload),
        embedded_model_ids: outcome.embedded_model_ids,
        complete: outcome.complete,
        fallback_to_external,
    })
}

fn execute_model_job(job: &BatchModelJob, args: &Args) -> Outcome<BatchModelResult> {
    let src = Path::new(&job.source_path);
    let Ok(meta) = std::fs::metadata(src) else {
        return Ok(BatchModelResult {
            id: job.id.clone(),
            status: "file_missing",
            size_bytes: 0,
        });
    };
    if !meta.is_file() {
        return Ok(BatchModelResult {
            id: job.id.clone(),
            status: "file_missing",
            size_bytes: 0,
        });
    }
    let size = meta.len();
    let max_member = args.limits.get(LimitName::MaxMemberBytes);
    args.limits
        .check(LimitName::MaxMemberBytes, size, "3D model file")?;
    let Some(hashed) = hash_model_file(src, size, max_member)? else {
        return Ok(BatchModelResult {
            id: job.id.clone(),
            status: "file_missing",
            size_bytes: 0,
        });
    };
    if hashed.sha256 != job.expected_sha256 {
        return Ok(BatchModelResult {
            id: job.id.clone(),
            status: "sha256_mismatch",
            size_bytes: hashed.size_bytes,
        });
    }
    let dest = Path::new(&job.dest_path);
    if let Some(bytes) = hashed.buffered {
        write_direct(dest, &bytes)?;
    } else {
        copy_direct(src, dest)?;
    }
    Ok(BatchModelResult {
        id: job.id.clone(),
        status: "ok",
        size_bytes: hashed.size_bytes,
    })
}

#[derive(Debug)]
struct HashedModel {
    sha256: String,
    size_bytes: u64,
    buffered: Option<Vec<u8>>,
}

fn hash_model_file(path: &Path, size_hint: u64, max_bytes: u64) -> Outcome<Option<HashedModel>> {
    let Ok(file) = std::fs::File::open(path) else {
        return Ok(None);
    };
    let mut limited = file.take(max_bytes.saturating_add(1));
    if size_hint <= INLINE_MODEL_COPY_THRESHOLD {
        let mut bytes =
            Vec::with_capacity((size_hint as usize).min(INLINE_MODEL_COPY_THRESHOLD as usize));
        if limited.read_to_end(&mut bytes).is_err() {
            return Ok(None);
        }
        let observed = bytes.len() as u64;
        if observed > max_bytes {
            return Err(Failure::limit(
                LimitName::MaxMemberBytes,
                max_bytes,
                Some(observed),
                format!("3D model file size {observed} exceeds limit {max_bytes}"),
            ));
        }
        let digest = sha256_hex(&bytes);
        return Ok(Some(HashedModel {
            sha256: digest,
            size_bytes: observed,
            buffered: Some(bytes),
        }));
    }
    let mut hasher = Sha256::new();
    let mut buffer = [0_u8; 64 * 1024];
    let mut total_read = 0_u64;
    loop {
        let Ok(read) = limited.read(&mut buffer) else {
            return Ok(None);
        };
        if read == 0 {
            break;
        }
        total_read = total_read.saturating_add(read as u64);
        if total_read > max_bytes {
            return Err(Failure::limit(
                LimitName::MaxMemberBytes,
                max_bytes,
                Some(total_read),
                format!("3D model file size {total_read} exceeds limit {max_bytes}"),
            ));
        }
        hasher.update(&buffer[..read]);
    }
    let mut hex = String::with_capacity(64);
    for byte in hasher.finalize() {
        let _ = write!(&mut hex, "{byte:02x}");
    }
    Ok(Some(HashedModel {
        sha256: hex,
        size_bytes: total_read,
        buffered: None,
    }))
}

// ----------------------------------------------------------------- helpers

fn read_request_json<T: serde::de::DeserializeOwned>(args: &Args) -> Outcome<T> {
    let path = Path::new(args.option("request").unwrap_or_default());
    let bytes = read_bounded_file(path, "request", MAX_MANIFEST_BYTES, args)?;
    serde_json::from_slice(&bytes).map_err(|error| {
        Failure::input(
            "input-invalid",
            format!("--request is not valid JSON: {error}"),
        )
        .argument("request")
    })
}

fn read_bounded_file(
    path: &Path,
    argument: &'static str,
    hard_cap: u64,
    args: &Args,
) -> Outcome<Vec<u8>> {
    let size = inputs::regular_file(path, argument)?;
    let limit = args.limits.get(LimitName::MaxMemberBytes).min(hard_cap);
    if size > limit {
        return Err(Failure::limit(
            LimitName::MaxMemberBytes,
            limit,
            Some(size),
            format!("input file size {size} exceeds limit {limit}"),
        )
        .argument(argument));
    }
    let file = std::fs::File::open(path).map_err(|error| {
        Failure::input(
            "input-not-found",
            format!("--{argument} could not be read: {error}"),
        )
        .argument(argument)
    })?;
    let mut bytes = Vec::with_capacity((size as usize).min(limit as usize));
    file.take(limit.saturating_add(1))
        .read_to_end(&mut bytes)
        .map_err(|error| {
            Failure::input(
                "input-not-found",
                format!("--{argument} could not be read: {error}"),
            )
            .argument(argument)
        })?;
    if bytes.len() as u64 > limit {
        return Err(Failure::limit(
            LimitName::MaxMemberBytes,
            limit,
            Some(bytes.len() as u64),
            format!("input file size {} exceeds limit {limit}", bytes.len()),
        )
        .argument(argument));
    }
    Ok(bytes)
}

fn write_direct(path: &Path, bytes: &[u8]) -> Outcome<()> {
    if let Some(parent) = path.parent()
        && !parent.as_os_str().is_empty()
    {
        std::fs::create_dir_all(parent).map_err(|error| {
            Failure::output(
                "output-write-failed",
                format!("could not create destination directory: {error}"),
            )
            .argument("output")
        })?;
    }
    std::fs::write(path, bytes).map_err(|error| {
        Failure::output(
            "output-write-failed",
            format!("could not write destination file: {error}"),
        )
        .argument("output")
    })
}

fn copy_direct(src: &Path, dest: &Path) -> Outcome<()> {
    if let Some(parent) = dest.parent()
        && !parent.as_os_str().is_empty()
    {
        std::fs::create_dir_all(parent).map_err(|error| {
            Failure::output(
                "output-write-failed",
                format!("could not create destination directory: {error}"),
            )
            .argument("output")
        })?;
    }
    std::fs::copy(src, dest).map_err(|error| {
        Failure::output(
            "output-write-failed",
            format!("could not copy destination file: {error}"),
        )
        .argument("output")
    })?;
    Ok(())
}

fn write_atomic(path: &Path, bytes: &[u8]) -> Outcome<()> {
    let Some(parent) = path.parent() else {
        return write_direct(path, bytes);
    };
    if !parent.as_os_str().is_empty() {
        std::fs::create_dir_all(parent).map_err(|error| {
            Failure::output(
                "output-write-failed",
                format!("could not create output directory: {error}"),
            )
            .argument("output")
        })?;
    }
    let name = path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("output");
    let serial = TEMP_SERIAL.fetch_add(1, Ordering::Relaxed);
    let temp_path = parent.join(format!(
        ".{name}.prism-kicad-{}-{serial}.tmp",
        std::process::id()
    ));
    temp::register(temp_path.clone());
    let write_res = (|| {
        let mut file = std::fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&temp_path)?;
        file.write_all(bytes)?;
        file.sync_all()?;
        std::fs::rename(&temp_path, path)
    })();
    if let Err(error) = write_res {
        let _ = std::fs::remove_file(&temp_path);
        temp::unregister(&temp_path);
        return Err(Failure::output(
            "output-write-failed",
            format!("output file could not be written: {error}"),
        )
        .argument("output"));
    }
    temp::unregister(&temp_path);
    Ok(())
}

fn is_embed_fallback_error(kind: EmbeddedFileErrorKind) -> bool {
    matches!(
        kind,
        EmbeddedFileErrorKind::InvalidInput | EmbeddedFileErrorKind::ResourceLimit
    )
}

fn map_embedded_error(error: EmbeddedFileError) -> Failure {
    match error.kind {
        EmbeddedFileErrorKind::InvalidInput => Failure::input("input-invalid", error.message),
        EmbeddedFileErrorKind::ResourceLimit => Failure::new(
            prism_bundle::Category::ResourceLimit,
            "limit-exceeded",
            error.message,
        ),
        EmbeddedFileErrorKind::Io => Failure::input("input-not-found", error.message),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::args;
    use std::path::PathBuf;

    fn temp_dir(label: &str) -> PathBuf {
        let serial = TEMP_SERIAL.fetch_add(1, Ordering::Relaxed);
        let dir = std::env::temp_dir().join(format!(
            "prism-placement-test-{label}-{}-{serial}",
            std::process::id()
        ));
        std::fs::create_dir_all(&dir).expect("create temp dir");
        dir
    }

    fn parse_cli(parts: &[String]) -> Args {
        args::parse(parts).expect("valid cli args")
    }

    #[test]
    fn hash_mmh3_and_embed_model_work_end_to_end() {
        let dir = temp_dir("embed");
        let model_path = dir.join("R_0402.step");
        let data = b"ISO-10303-21;\nHEADER;\n".repeat(400);
        std::fs::write(&model_path, &data).expect("write model");

        let hash_args = parse_cli(&[
            "placement".into(),
            "hash-mmh3".into(),
            "--in".into(),
            model_path.to_string_lossy().into_owned(),
            "--limit".into(),
            "timeout-ms=5000".into(),
        ]);
        let hash_out = run_hash_mmh3(&hash_args).expect("hash");
        assert_eq!(hash_out.checksum, kicad_mmh3_128(&data));
        assert_eq!(hash_out.size_bytes, data.len());

        let req_path = dir.join("req.json");
        let form_path = dir.join("form.txt");
        let req_json = serde_json::json!({
            "model_path": model_path.to_string_lossy(),
            "file_name": "R_0402.step",
            "indent": "\t\t",
            "unit": "\t",
        });
        std::fs::write(&req_path, req_json.to_string()).expect("write req");
        let embed_args = parse_cli(&[
            "placement".into(),
            "embed-model".into(),
            "--request".into(),
            req_path.to_string_lossy().into_owned(),
            "-o".into(),
            form_path.to_string_lossy().into_owned(),
            "--limit".into(),
            "timeout-ms=5000".into(),
        ]);
        let embed_out = run_embed_model(&embed_args).expect("embed");
        assert_eq!(embed_out.checksum, hash_out.checksum);
        let form = std::fs::read_to_string(&form_path).expect("read form");
        assert_eq!(form.len(), embed_out.form_bytes);
        assert!(form.contains(&embed_out.checksum));

        // Direct compression enforcing max_compressed_bytes returns exit 4.
        let tiny_compressed_req = dir.join("tiny_compressed_req.json");
        std::fs::write(
            &tiny_compressed_req,
            serde_json::json!({
                "model_path": model_path.to_string_lossy(),
                "file_name": "R_0402.step",
                "max_compressed_bytes": 4,
            })
            .to_string(),
        )
        .expect("write tiny compressed req");
        let tiny_compressed_args = parse_cli(&[
            "placement".into(),
            "embed-model".into(),
            "--request".into(),
            tiny_compressed_req.to_string_lossy().into_owned(),
            "--limit".into(),
            "timeout-ms=5000".into(),
        ]);
        let compressed_err = run_embed_model(&tiny_compressed_args)
            .err()
            .expect("compressed limit hit");
        assert_eq!(compressed_err.category.exit_code(), 4);

        // Resource-limit check (exit 4).
        let tiny_limit_args = parse_cli(&[
            "placement".into(),
            "hash-mmh3".into(),
            "--in".into(),
            model_path.to_string_lossy().into_owned(),
            "--limit".into(),
            "max-member-bytes=16".into(),
        ]);
        let err = run_hash_mmh3(&tiny_limit_args).err().expect("limit hit");
        assert_eq!(err.category.exit_code(), 4);

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn materialize_batch_processes_symbols_footprints_and_models_in_parallel() {
        let dir = temp_dir("batch");
        let sym_src = dir.join("src.kicad_sym");
        let fp_src = dir.join("src.kicad_mod");
        let model_ok = dir.join("ok.step");
        let model_bad = dir.join("bad.step");
        let out_dir = dir.join("out");

        let sym_text = "(kicad_symbol_lib (version 20260306) (generator \"prism\")\n  (symbol \"R\"\n    (property \"Reference\" \"R\" (at 0 0 0)\n      (effects (font (size 1.27 1.27)))\n    )\n    (symbol \"R_0_1\")\n  )\n)\n";
        let fp_text = "(footprint \"R_0402\"\n  (model \"${KICAD8_3DMODEL_DIR}/ok.step\")\n)\n";
        let ok_bytes = b"ISO-10303-21;ok;END-ISO-10303-21;";
        let bad_bytes = b"tampered";
        std::fs::write(&sym_src, sym_text).expect("write sym");
        std::fs::write(&fp_src, fp_text).expect("write fp");
        std::fs::write(&model_ok, ok_bytes).expect("write ok");
        std::fs::write(&model_bad, bad_bytes).expect("write bad");

        let ok_sha = sha256_hex(ok_bytes);
        let manifest_path = dir.join("manifest.json");
        let manifest = serde_json::json!({
            "symbols": [{
                "id": "s1",
                "source_path": sym_src.to_string_lossy(),
                "dest_path": out_dir.join("SchLib/R.kicad_sym").to_string_lossy(),
                "footprint_ref": "Lib:R_0402",
                "metadata_fields": [["Value", "10k"]],
            }],
            "footprints": [{
                "id": "f1",
                "source_path": fp_src.to_string_lossy(),
                "dest_path": out_dir.join("PcbLib/Lib.pretty/R_0402.kicad_mod").to_string_lossy(),
                "models": [{
                    "id": "m1",
                    "canonical_path": model_ok.to_string_lossy(),
                    "name": "ok.step",
                    "external_path": "${PRISM_LIB_DIR}/3DModels/ok.step",
                }],
                "embed_models": false,
            }],
            "models": [
                {
                    "id": "m-ok",
                    "source_path": model_ok.to_string_lossy(),
                    "dest_path": out_dir.join("3DModels/ok.step").to_string_lossy(),
                    "expected_sha256": ok_sha,
                },
                {
                    "id": "m-bad",
                    "source_path": model_bad.to_string_lossy(),
                    "dest_path": out_dir.join("3DModels/bad/bad.step").to_string_lossy(),
                    "expected_sha256": ok_sha,
                },
                {
                    "id": "m-missing",
                    "source_path": dir.join("missing.step").to_string_lossy(),
                    "dest_path": out_dir.join("3DModels/missing/missing.step").to_string_lossy(),
                    "expected_sha256": ok_sha,
                },
            ],
        });
        std::fs::write(&manifest_path, manifest.to_string()).expect("write manifest");

        let batch_args = parse_cli(&[
            "placement".into(),
            "materialize-batch".into(),
            "--request".into(),
            manifest_path.to_string_lossy().into_owned(),
            "--threads".into(),
            "4".into(),
            "--limit".into(),
            "timeout-ms=10000".into(),
        ]);
        let output = run_materialize_batch(&batch_args).expect("batch");
        assert_eq!(output.symbols.len(), 1);
        assert_eq!(output.footprints.len(), 1);
        assert_eq!(output.models.len(), 3);
        assert_eq!(output.models[0].status, "ok");
        assert_eq!(output.models[1].status, "sha256_mismatch");
        assert_eq!(output.models[2].status, "file_missing");
        assert!(out_dir.join("3DModels/ok.step").is_file());
        assert!(!out_dir.join("3DModels/bad").exists());
        assert!(!out_dir.join("3DModels/missing").exists());

        let sym_written =
            std::fs::read_to_string(out_dir.join("SchLib/R.kicad_sym")).expect("read sym");
        assert!(sym_written.starts_with("(kicad_symbol_lib (version 20251024)"));
        assert!(sym_written.contains("(property \"Footprint\" \"Lib:R_0402\""));

        let fp_written =
            std::fs::read_to_string(out_dir.join("PcbLib/Lib.pretty/R_0402.kicad_mod"))
                .expect("read fp");
        assert!(fp_written.contains("(model \"${PRISM_LIB_DIR}/3DModels/ok.step\")"));

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn hash_model_file_enforces_member_limit_on_both_paths() {
        let dir = temp_dir("hash-limit");
        let small = dir.join("small.step");
        let big = dir.join("big.step");
        std::fs::write(&small, vec![1_u8; 128]).expect("write small");
        std::fs::write(&big, vec![2_u8; INLINE_MODEL_COPY_THRESHOLD as usize + 64])
            .expect("write big");

        // A stale (too small) size hint must not let an oversize file through.
        let err = hash_model_file(&small, 1, 100).expect_err("inline path limit");
        assert_eq!(err.category.exit_code(), 4);
        let err = hash_model_file(&big, 1_u64 << 40, INLINE_MODEL_COPY_THRESHOLD)
            .expect_err("streaming path limit");
        assert_eq!(err.category.exit_code(), 4);

        let ok = hash_model_file(&small, 128, 128)
            .expect("hash")
            .expect("present");
        assert_eq!(ok.size_bytes, 128);
        assert!(ok.buffered.is_some());
        assert!(
            hash_model_file(&dir.join("absent.step"), 0, 128)
                .expect("absent")
                .is_none()
        );
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn read_bounded_file_rejects_oversize_input() {
        let dir = temp_dir("bounded-read");
        let file = dir.join("in.bin");
        std::fs::write(&file, vec![3_u8; 64]).expect("write");
        let args = parse_cli(&[
            "placement".into(),
            "hash-mmh3".into(),
            "--in".into(),
            file.to_string_lossy().into_owned(),
        ]);
        let err = read_bounded_file(&file, "request", 63, &args).expect_err("limit");
        assert_eq!(err.category.exit_code(), 4);
        assert_eq!(
            read_bounded_file(&file, "request", 64, &args)
                .expect("ok")
                .len(),
            64
        );
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn footprint_job_bounds_embed_by_member_limit() {
        let dir = temp_dir("member-bound");
        let fp_src = dir.join("fp.kicad_mod");
        let fp_dest = dir.join("out.kicad_mod");
        let model = dir.join("big.step");
        std::fs::write(&fp_src, "(footprint \"F\"\n  (model \"big.step\")\n)\n").expect("fp");
        std::fs::write(&model, vec![b'x'; 4096]).expect("model");
        let manifest = dir.join("manifest.json");
        std::fs::write(
            &manifest,
            serde_json::json!({
                "footprints": [{
                    "id": "f",
                    "source_path": fp_src.to_string_lossy(),
                    "dest_path": fp_dest.to_string_lossy(),
                    "models": [{
                        "id": "m",
                        "canonical_path": model.to_string_lossy(),
                        "name": "big.step",
                        "external_path": "${KIPRJMOD}/big.step",
                    }],
                    "embed_models": true,
                }]
            })
            .to_string(),
        )
        .expect("manifest");
        let args = parse_cli(&[
            "placement".into(),
            "materialize-batch".into(),
            "--request".into(),
            manifest.to_string_lossy().into_owned(),
            "--limit".into(),
            "max-member-bytes=2048".into(),
            "--limit".into(),
            "timeout-ms=10000".into(),
        ]);
        let output = run_materialize_batch(&args).expect("batch");
        assert!(output.footprints[0].embedded_model_ids.is_empty());
        let written = std::fs::read_to_string(&fp_dest).expect("fp out");
        assert!(!written.contains("embedded_files"));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn fallback_on_embed_error_matches_invalid_input_and_resource_limit() {
        assert!(is_embed_fallback_error(EmbeddedFileErrorKind::InvalidInput));
        assert!(is_embed_fallback_error(
            EmbeddedFileErrorKind::ResourceLimit
        ));
        assert!(!is_embed_fallback_error(EmbeddedFileErrorKind::Io));

        let dir = temp_dir("fallback");
        let fp_src = dir.join("malformed.kicad_mod");
        let model_ok = dir.join("ok.step");
        let fp_dest = dir.join("out.kicad_mod");
        // Missing closing ')' triggers InvalidInput when add_embedded_files scans the S-expr.
        std::fs::write(&fp_src, "(footprint \"Broken\"\n  (model \"ok.step\")\n")
            .expect("write fp");
        std::fs::write(&model_ok, b"ISO-10303-21;\nHEADER;\n".repeat(200)).expect("write model");
        let manifest_path = dir.join("manifest.json");
        std::fs::write(
            &manifest_path,
            serde_json::json!({
                "footprints": [{
                    "id": "f-broken",
                    "source_path": fp_src.to_string_lossy(),
                    "dest_path": fp_dest.to_string_lossy(),
                    "models": [{
                        "id": "m1",
                        "canonical_path": model_ok.to_string_lossy(),
                        "name": "ok.step",
                        "external_path": "${KIPRJMOD}/RemoteLibrary/remote_3d/ok.step",
                    }],
                    "embed_models": true,
                    "fallback_on_embed_error": true,
                }]
            })
            .to_string(),
        )
        .expect("write manifest");
        let batch_args = parse_cli(&[
            "placement".into(),
            "materialize-batch".into(),
            "--request".into(),
            manifest_path.to_string_lossy().into_owned(),
            "--limit".into(),
            "timeout-ms=10000".into(),
        ]);
        let output = run_materialize_batch(&batch_args).expect("fallback batch");
        assert!(output.footprints[0].fallback_to_external);
        assert!(output.footprints[0].embedded_model_ids.is_empty());
        let written = std::fs::read_to_string(&fp_dest).expect("read fallback fp");
        assert!(written.contains("${KIPRJMOD}/RemoteLibrary/remote_3d/ok.step"));
        assert!(!written.contains("embedded_files"));

        let _ = std::fs::remove_dir_all(&dir);
    }
}
