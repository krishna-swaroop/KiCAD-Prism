//! KiCad 10 embedded-file encoding, hashing, decoding, and placement S-expr rewriting.
//!
//! Byte-exact Rust implementation of `backend/app/services/catalog/kicad_embedded_files.py`
//! and `backend/app/services/catalog/placement_payloads.py`, covering:
//! - KiCad 10.0.4 `MMH3_HASH(0xABBA2345)` checksum (`kicad_mmh3_128`),
//! - 76-column RFC 4648 base64 encoding/decoding,
//! - zstd level-15 one-shot compression and bounded decompression,
//! - single-pass footprint S-expression `(embedded_files ...)` insertion and decoding,
//! - symbol property and footprint 3D model path/embedding rewriting.

#![forbid(unsafe_code)]

use sha2::{Digest, Sha256};
use std::borrow::Cow;
#[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
use std::collections::BTreeMap;
use std::collections::{HashMap, HashSet};
use std::fmt::Write as _;
#[cfg(feature = "embedded-resource-zstd")]
use std::io::Read as _;
#[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
use std::io::Write as _;
#[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
use std::path::Path;
#[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
use std::sync::atomic::{AtomicU64, Ordering};
use unicode_casefold::UnicodeCaseFold;

/// Default maximum compressed bytes one footprint may embed (16 MiB).
pub const DEFAULT_EMBED_MAX_COMPRESSED_BYTES: usize = 16 * 1024 * 1024;

/// Maximum raw model bytes one footprint will read and compress (64 MiB).
pub const EMBED_MAX_RAW_MODEL_BYTES: usize = 64 * 1024 * 1024;

/// Maximum raw bytes one embedded file may decompress to when read back (256 MiB).
pub const DECODE_MAX_RAW_BYTES: usize = 256 * 1024 * 1024;

/// KiCad's zstd compression level for embedded files.
pub const ZSTD_LEVEL: i32 = 15;

/// KiCad's `EMBEDDED_FILES` MurmurHash3 seed.
pub const MURMUR3_SEED: u64 = 0xABBA_2345;

/// KiCad's base64 line width inside `(data |...|)`.
pub const BASE64_LINE_LENGTH: usize = 76;

const BASE64_TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/// Every `.kicad_sym` format version KiCad has written, oldest first.
const SYMBOL_LIBRARY_VERSIONS: &[u64] = &[
    20200126, 20200820, 20200827, 20200908, 20201005, 20210619, 20211014, 20220101, 20220102,
    20220126, 20220328, 20220331, 20220914, 20230620, 20231120, 20240529, 20240819, 20241209,
    20250318, 20250324, 20250829, 20250901, 20250925, 20251024, 20260508, 20260622, 20260629,
    20260710, 20260826, 20260830, 20261015, 20261106,
];

#[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
static COPY_TEMP_SERIAL: AtomicU64 = AtomicU64::new(0);

/// Error kind produced by embedded-file and placement operations.
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum EmbeddedFileErrorKind {
    InvalidInput,
    ResourceLimit,
    Io,
}

/// Error produced by embedded-file and placement operations.
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct EmbeddedFileError {
    pub kind: EmbeddedFileErrorKind,
    pub message: String,
}

impl EmbeddedFileError {
    fn invalid(message: impl Into<String>) -> Self {
        Self {
            kind: EmbeddedFileErrorKind::InvalidInput,
            message: message.into(),
        }
    }

    fn limit(message: impl Into<String>) -> Self {
        Self {
            kind: EmbeddedFileErrorKind::ResourceLimit,
            message: message.into(),
        }
    }

    #[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
    fn io(message: impl Into<String>) -> Self {
        Self {
            kind: EmbeddedFileErrorKind::Io,
            message: message.into(),
        }
    }
}

impl std::fmt::Display for EmbeddedFileError {
    fn fmt(&self, formatter: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        formatter.write_str(&self.message)
    }
}

impl std::error::Error for EmbeddedFileError {}

/// A decoded `(file ...)` entry extracted from KiCad S-expression text.
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct DecodedEmbeddedFile {
    pub name: String,
    pub file_type: String,
    pub data: Vec<u8>,
}

/// SHA-256 lowercase hex digest of `data`.
#[must_use]
pub fn sha256_hex(data: &[u8]) -> String {
    let digest = Sha256::digest(data);
    let mut hex = String::with_capacity(64);
    for byte in digest {
        let _ = write!(&mut hex, "{byte:02x}");
    }
    hex
}

/// Return KiCad 10.0.4's embedded-file checksum (`MMH3_HASH(0xABBA2345).add(data).digest()`).
///
/// Reproduces KiCad 10.0.4 `libs/kimath/include/mmh3_hash.h` byte-for-byte,
/// including its tail padding quirk where non-empty tails are padded by 1..4
/// zero bytes and tails padded to 16 bytes are dropped by `len & 15`.
#[must_use]
pub fn kicad_mmh3_128(data: &[u8]) -> String {
    const C1: u64 = 0x87C3_7B91_1142_53D5;
    const C2: u64 = 0x4CF5_AD43_2745_937F;

    let mut h1 = MURMUR3_SEED;
    let mut h2 = MURMUR3_SEED;
    let (chunks, remainder) = data.as_chunks::<16>();
    for chunk in chunks {
        let k1 = u64::from_le_bytes([
            chunk[0], chunk[1], chunk[2], chunk[3], chunk[4], chunk[5], chunk[6], chunk[7],
        ]);
        let k2 = u64::from_le_bytes([
            chunk[8], chunk[9], chunk[10], chunk[11], chunk[12], chunk[13], chunk[14], chunk[15],
        ]);
        h1 ^= k1.wrapping_mul(C1).rotate_left(31).wrapping_mul(C2);
        h1 = h1
            .rotate_left(27)
            .wrapping_add(h2)
            .wrapping_mul(5)
            .wrapping_add(0x52DC_E729);
        h2 ^= k2.wrapping_mul(C2).rotate_left(33).wrapping_mul(C1);
        h2 = h2
            .rotate_left(31)
            .wrapping_add(h1)
            .wrapping_mul(5)
            .wrapping_add(0x3849_5AB5);
    }

    let body_length = data.len() - remainder.len();
    let mut length = body_length;
    let mut tail = [0_u8; 16];
    tail[..remainder.len()].copy_from_slice(remainder);
    if !remainder.is_empty() {
        let padding = 4 - (remainder.len() + 4) % 4;
        length += remainder.len() + padding;
    }
    let tail_len = length & 15;
    if tail_len > 8 {
        let mut hi = [0_u8; 8];
        hi[..(tail_len - 8)].copy_from_slice(&tail[8..tail_len]);
        let k2 = u64::from_le_bytes(hi);
        h2 ^= k2.wrapping_mul(C2).rotate_left(33).wrapping_mul(C1);
    }
    if tail_len > 0 {
        let mut lo = [0_u8; 8];
        let lo_len = tail_len.min(8);
        lo[..lo_len].copy_from_slice(&tail[..lo_len]);
        let k1 = u64::from_le_bytes(lo);
        h1 ^= k1.wrapping_mul(C1).rotate_left(31).wrapping_mul(C2);
    }

    let len32 = (length as u64) & 0xFFFF_FFFF;
    h1 ^= len32;
    h2 ^= len32;
    h1 = h1.wrapping_add(h2);
    h2 = h2.wrapping_add(h1);
    h1 = fmix64(h1);
    h2 = fmix64(h2);
    h1 = h1.wrapping_add(h2);
    h2 = h2.wrapping_add(h1);
    format!("{h1:016X}{h2:016X}")
}

fn fmix64(mut value: u64) -> u64 {
    value ^= value >> 33;
    value = value.wrapping_mul(0xFF51_AFD7_ED55_8CCD);
    value ^= value >> 33;
    value = value.wrapping_mul(0xC4CE_B9FE_1A85_EC53);
    value ^ (value >> 33)
}

/// Standard RFC 4648 base64 encoding.
#[must_use]
pub fn encode_base64(input: &[u8]) -> String {
    let mut out = Vec::with_capacity(input.len().div_ceil(3) * 4);
    for chunk in input.chunks(3) {
        let group = encode_base64_group(chunk);
        out.extend_from_slice(&group);
    }
    String::from_utf8(out).expect("base64 output is ASCII")
}

/// RFC 4648 base64 wrapped at 76 columns, joining continuation lines with `\n{line_prefix}`.
#[must_use]
pub fn encode_base64_lines(input: &[u8], line_prefix: &str) -> String {
    if input.is_empty() {
        return String::new();
    }
    let encoded_len = input.len().div_ceil(3) * 4;
    let line_count = encoded_len.div_ceil(BASE64_LINE_LENGTH);
    let total_len = encoded_len + (line_count - 1) * (1 + line_prefix.len());
    let mut out = Vec::with_capacity(total_len);
    let prefix = line_prefix.as_bytes();
    let mut col = 0usize;
    for chunk in input.chunks(3) {
        let group = encode_base64_group(chunk);
        for byte in group {
            if col == BASE64_LINE_LENGTH {
                out.push(b'\n');
                out.extend_from_slice(prefix);
                col = 0;
            }
            out.push(byte);
            col += 1;
        }
    }
    String::from_utf8(out).expect("base64 lines output is ASCII")
}

fn encode_base64_group(chunk: &[u8]) -> [u8; 4] {
    let b0 = chunk[0];
    let b1 = chunk.get(1).copied().unwrap_or(0);
    let b2 = chunk.get(2).copied().unwrap_or(0);
    let n = (u32::from(b0) << 16) | (u32::from(b1) << 8) | u32::from(b2);
    [
        BASE64_TABLE[((n >> 18) & 0x3F) as usize],
        BASE64_TABLE[((n >> 12) & 0x3F) as usize],
        if chunk.len() > 1 {
            BASE64_TABLE[((n >> 6) & 0x3F) as usize]
        } else {
            b'='
        },
        if chunk.len() > 2 {
            BASE64_TABLE[(n & 0x3F) as usize]
        } else {
            b'='
        },
    ]
}

/// Decode standard base64 ignoring ASCII whitespace, enforcing `max_decoded_bytes`.
pub fn decode_base64(input: &str, max_decoded_bytes: usize) -> Result<Vec<u8>, EmbeddedFileError> {
    let cleaned: Vec<u8> = input
        .bytes()
        .filter(|byte| !byte.is_ascii_whitespace())
        .collect();
    if cleaned.is_empty() {
        return Ok(Vec::new());
    }
    if !cleaned.len().is_multiple_of(4) {
        return Err(EmbeddedFileError::invalid("Invalid base64 length"));
    }
    let padding = cleaned
        .iter()
        .rev()
        .take_while(|byte| **byte == b'=')
        .count();
    if padding > 2 {
        return Err(EmbeddedFileError::invalid("Invalid base64 padding"));
    }
    let decoded_len = (cleaned.len() / 4)
        .checked_mul(3)
        .and_then(|len| len.checked_sub(padding))
        .ok_or_else(|| EmbeddedFileError::invalid("Base64 decoded length overflow"))?;
    if decoded_len > max_decoded_bytes {
        return Err(EmbeddedFileError::limit(format!(
            "Decoded base64 size {decoded_len} exceeds limit {max_decoded_bytes}"
        )));
    }
    let mut output = Vec::with_capacity(decoded_len);
    let group_count = cleaned.len() / 4;
    for (group_index, chunk) in cleaned.as_chunks::<4>().0.iter().enumerate() {
        let block = decode_base64_quartet(chunk)?;
        let is_last = group_index + 1 == group_count;
        if block[0] == 64
            || block[1] == 64
            || (!is_last && block[3] == 64)
            || (block[2] == 64 && block[3] != 64)
        {
            return Err(EmbeddedFileError::invalid("Invalid base64 padding"));
        }
        output.push((block[0] << 2) | (block[1] >> 4));
        if block[2] != 64 {
            output.push((block[1] << 4) | (block[2] >> 2));
        }
        if block[3] != 64 {
            output.push((block[2] << 6) | block[3]);
        }
    }
    Ok(output)
}

fn decode_base64_quartet(chunk: &[u8; 4]) -> Result<[u8; 4], EmbeddedFileError> {
    let mut out = [0_u8; 4];
    for (index, byte) in chunk.iter().copied().enumerate() {
        out[index] = match byte {
            b'A'..=b'Z' => byte - b'A',
            b'a'..=b'z' => byte - b'a' + 26,
            b'0'..=b'9' => byte - b'0' + 52,
            b'+' => 62,
            b'/' => 63,
            b'=' => 64,
            _ => return Err(EmbeddedFileError::invalid("Invalid base64 character")),
        };
    }
    Ok(out)
}

/// Compress `data` at zstd level 15 with frame content size and no frame checksum,
/// matching KiCad's `ZSTD_compress` and Python's `compress_model`.
#[cfg(feature = "embedded-resource-zstd")]
pub fn compress_model(data: &[u8]) -> Result<Vec<u8>, EmbeddedFileError> {
    let mut compressor = zstd::bulk::Compressor::new(ZSTD_LEVEL)
        .map_err(|error| EmbeddedFileError::invalid(format!("zstd init failed: {error}")))?;
    compressor.include_contentsize(true).map_err(|error| {
        EmbeddedFileError::invalid(format!("zstd content size option failed: {error}"))
    })?;
    compressor.include_checksum(false).map_err(|error| {
        EmbeddedFileError::invalid(format!("zstd checksum option failed: {error}"))
    })?;
    compressor
        .compress(data)
        .map_err(|error| EmbeddedFileError::invalid(format!("zstd compress failed: {error}")))
}

/// Decompress a zstd frame while refusing frames without content size or exceeding `max_raw_bytes`.
#[cfg(feature = "embedded-resource-zstd")]
pub fn decompress_model(
    compressed: &[u8],
    max_raw_bytes: usize,
) -> Result<Vec<u8>, EmbeddedFileError> {
    let claimed = zstd::zstd_safe::get_frame_content_size(compressed).map_err(|_| {
        EmbeddedFileError::invalid("Embedded file has invalid zstd frame content size")
    })?;
    let Some(size) = claimed else {
        return Err(EmbeddedFileError::invalid(
            "Embedded file has no content size",
        ));
    };
    if size > max_raw_bytes as u64 {
        return Err(EmbeddedFileError::limit(format!(
            "Embedded file content size {size} exceeds max {max_raw_bytes}"
        )));
    }
    let mut decoder = zstd::stream::read::Decoder::new(compressed)
        .map_err(|error| EmbeddedFileError::invalid(format!("Invalid zstd stream: {error}")))?;
    let mut out = Vec::with_capacity((size as usize).min(1024 * 1024));
    decoder
        .by_ref()
        .take((max_raw_bytes as u64).saturating_add(1))
        .read_to_end(&mut out)
        .map_err(|error| EmbeddedFileError::invalid(format!("zstd decompress failed: {error}")))?;
    if out.len() > max_raw_bytes {
        return Err(EmbeddedFileError::limit(format!(
            "Decompressed size exceeds max {max_raw_bytes}"
        )));
    }
    Ok(out)
}

/// Return `<stem>-<sha256[:12]><ext>`, unique per content, matching Python `embedded_model_name`.
#[must_use]
pub fn embedded_model_name(file_name: &str, data: &[u8]) -> String {
    let base = last_path_segment(file_name);
    let (raw_stem, raw_suffix) = split_stem_suffix(base);
    let stem = replace_unsafe_name_chars(raw_stem);
    let stem = if stem.is_empty() {
        "model".to_owned()
    } else {
        stem
    };
    let suffix = replace_unsafe_name_chars(raw_suffix);
    let digest = sha256_hex(data);
    format!("{stem}-{}{suffix}", &digest[..12])
}

/// Undo `embedded_model_name` when its trailing 12-hex digest matches `data`.
#[must_use]
pub fn original_model_name(embedded_name: &str, data: &[u8]) -> String {
    let base = last_path_segment(embedded_name);
    let (stem, suffix) = split_stem_suffix(base);
    if let Some((prefix, digest)) = stem.rsplit_once('-')
        && !prefix.is_empty()
        && digest.len() == 12
        && digest
            .bytes()
            .all(|byte| byte.is_ascii_digit() || (b'a'..=b'f').contains(&byte))
        && digest == &sha256_hex(data)[..12]
    {
        return format!("{prefix}{suffix}");
    }
    base.to_owned()
}

fn last_path_segment(path: &str) -> &str {
    let trimmed = path.trim_end_matches(['/', '\\']);
    match trimmed.rfind(['/', '\\']) {
        Some(pos) => &trimmed[pos + 1..],
        None => trimmed,
    }
}

fn split_stem_suffix(file_name: &str) -> (&str, &str) {
    if file_name.is_empty() || file_name == "." || file_name == ".." {
        return (file_name, "");
    }
    let Some(dot) = file_name.rfind('.') else {
        return (file_name, "");
    };
    if dot == 0 || dot == file_name.len() - 1 || file_name[..dot].bytes().all(|b| b == b'.') {
        return (file_name, "");
    }
    (&file_name[..dot], &file_name[dot..])
}

fn replace_unsafe_name_chars(value: &str) -> String {
    value
        .chars()
        .map(|ch| {
            if ch.is_ascii_alphanumeric() || matches!(ch, '_' | '-' | '.') {
                ch
            } else {
                '_'
            }
        })
        .collect()
}

/// Exact UTF-8 byte length of `embedded_file_form(...)` computed in O(1) without encoding.
#[must_use]
pub fn embedded_file_form_len(
    name: &str,
    compressed_len: usize,
    indent: &str,
    unit: &str,
) -> usize {
    let child_len = indent.len() + unit.len();
    let encoded_len = compressed_len.div_ceil(3) * 4;
    let line_count = encoded_len.div_ceil(BASE64_LINE_LENGTH);
    let data_lines_len = if line_count <= 1 {
        encoded_len
    } else {
        encoded_len + (line_count - 1) * (1 + child_len + unit.len())
    };
    "(file\n".len()
        + indent.len()
        + child_len
        + "(name \"".len()
        + name.len()
        + "\")\n".len()
        + child_len
        + "(type model)\n".len()
        + child_len
        + "(data |".len()
        + data_lines_len
        + "|\n".len()
        + child_len
        + ")\n".len()
        + child_len
        + "(checksum \"".len()
        + 32
        + "\")\n".len()
        + indent.len()
        + ")\n".len()
}

/// Return one `(file ...)` form laid out identically to KiCad and Python `embedded_file_form`.
#[must_use]
pub fn embedded_file_form(
    name: &str,
    data: &[u8],
    compressed: &[u8],
    indent: &str,
    unit: &str,
    checksum: Option<&str>,
) -> String {
    let child = format!("{indent}{unit}");
    let line_prefix = format!("{child}{unit}");
    let data_lines = encode_base64_lines(compressed, &line_prefix);
    let checksum_owned;
    let checksum_str = match checksum {
        Some(value) => value,
        None => {
            checksum_owned = kicad_mmh3_128(data);
            checksum_owned.as_str()
        }
    };
    let mut out =
        String::with_capacity(embedded_file_form_len(name, compressed.len(), indent, unit));
    let _ = write!(
        &mut out,
        "{indent}(file\n{child}(name \"{name}\")\n{child}(type model)\n{child}(data |{data_lines}|\n{child})\n{child}(checksum \"{checksum_str}\")\n{indent})\n"
    );
    out
}

/// Add `(file ...)` forms to the footprint's `(embedded_files ...)` block in a single pass.
pub fn add_embedded_files(
    text: &str,
    forms: &[String],
    indent: &str,
) -> Result<String, EmbeddedFileError> {
    if forms.is_empty() {
        return Ok(text.to_owned());
    }
    let Some(footprint_open) = text.find('(') else {
        return Err(EmbeddedFileError::invalid(
            "Footprint payload has no s-expression",
        ));
    };
    let (footprint_close, existing_close) = scan_footprint_embedded_block(text, footprint_open)?;
    let joined_forms: String = forms.concat();
    if let Some(close) = existing_close {
        let line_start = text[..close].rfind('\n').map_or(0, |idx| idx + 1);
        if !text[line_start..close].trim().is_empty() {
            return Ok(format!(
                "{}\n{joined_forms}{indent}{}",
                &text[..close],
                &text[close..]
            ));
        }
        return Ok(format!(
            "{}{joined_forms}{}",
            &text[..line_start],
            &text[line_start..]
        ));
    }
    let block = format!("{indent}(embedded_files\n{joined_forms}{indent})\n");
    let line_start = text[..footprint_close].rfind('\n').map_or(0, |idx| idx + 1);
    if !text[line_start..footprint_close].trim().is_empty() {
        return Ok(format!(
            "{}\n{block}{}",
            &text[..footprint_close],
            &text[footprint_close..]
        ));
    }
    Ok(format!(
        "{}{block}{}",
        &text[..line_start],
        &text[line_start..]
    ))
}

fn scan_footprint_embedded_block(
    text: &str,
    start: usize,
) -> Result<(usize, Option<usize>), EmbeddedFileError> {
    let bytes = text.as_bytes();
    let mut stack: Vec<usize> = Vec::with_capacity(16);
    let mut existing_close: Option<usize> = None;
    let mut index = start;
    while index < bytes.len() {
        match bytes[index] {
            b'"' => {
                index += 1;
                while index < bytes.len() && bytes[index] != b'"' {
                    index += if bytes[index] == b'\\' { 2 } else { 1 };
                }
            }
            b'(' => stack.push(index),
            b')' => {
                let Some(open_index) = stack.pop() else {
                    return Err(EmbeddedFileError::invalid(
                        "Unbalanced footprint s-expression",
                    ));
                };
                if stack.len() == 1
                    && existing_close.is_none()
                    && list_head(text, open_index) == "embedded_files"
                {
                    existing_close = Some(index);
                } else if stack.is_empty() {
                    return Ok((index, existing_close));
                }
            }
            _ => {}
        }
        index += 1;
    }
    Err(EmbeddedFileError::invalid(
        "Unbalanced footprint s-expression",
    ))
}

fn list_head(text: &str, open_index: usize) -> &str {
    let rest = &text[open_index + 1..];
    let end = rest
        .bytes()
        .position(|byte| byte.is_ascii_whitespace() || matches!(byte, b'(' | b')' | b'"'))
        .unwrap_or(rest.len());
    &rest[..end]
}

/// Decode every `(file ...)` form that carries `(data |...|)` in `text`, bounded by `max_raw_bytes`.
#[cfg(feature = "embedded-resource-zstd")]
#[must_use]
pub fn decode_embedded_files(text: &str, max_raw_bytes: usize) -> Vec<DecodedEmbeddedFile> {
    let mut seen: HashSet<String> = HashSet::new();
    let mut decoded: Vec<DecodedEmbeddedFile> = Vec::new();
    let bytes = text.as_bytes();
    let mut cursor = 0usize;
    while let Some(rel) = text[cursor..].find("(file") {
        let pos = cursor + rel;
        cursor = pos + 5;
        let next = bytes.get(cursor).copied().unwrap_or(0);
        if !next.is_ascii_whitespace() {
            continue;
        }
        if let Some((name, file_type, encoded, end_pos)) = parse_inline_file_form(text, pos) {
            cursor = end_pos;
            if let Ok(compressed) =
                decode_base64(encoded, max_raw_bytes.saturating_add(1024 * 1024))
                && let Ok(data) = decompress_model(&compressed, max_raw_bytes)
                && seen.insert(name.clone())
            {
                decoded.push(DecodedEmbeddedFile {
                    name,
                    file_type,
                    data,
                });
            }
        }
    }
    decoded
}

#[cfg(feature = "embedded-resource-zstd")]
fn parse_inline_file_form(text: &str, start: usize) -> Option<(String, String, &str, usize)> {
    let mut idx = skip_ws(text, start + 5);
    let (name_token, after_name) = parse_named_atom(text, idx, "name")?;
    idx = skip_ws(text, after_name);
    let (type_token, after_type) = parse_named_atom(text, idx, "type")?;
    idx = skip_ws(text, after_type);
    if !text[idx..].starts_with("(data") {
        return None;
    }
    idx = skip_ws(text, idx + 5);
    if !text[idx..].starts_with('|') {
        return None;
    }
    let data_start = idx + 1;
    let pipe_rel = text[data_start..].find('|')?;
    let encoded = &text[data_start..data_start + pipe_rel];
    let after_pipe = skip_ws(text, data_start + pipe_rel + 1);
    if !text[after_pipe..].starts_with(')') {
        return None;
    }
    Some((
        unquote_token(name_token),
        type_token.to_owned(),
        encoded,
        after_pipe + 1,
    ))
}

#[cfg(feature = "embedded-resource-zstd")]
fn parse_named_atom<'a>(text: &'a str, start: usize, head: &str) -> Option<(&'a str, usize)> {
    let prefix = format!("({head}");
    if !text[start..].starts_with(&prefix) {
        return None;
    }
    let after_head = start + prefix.len();
    if !text
        .as_bytes()
        .get(after_head)
        .is_some_and(u8::is_ascii_whitespace)
    {
        return None;
    }
    let token_start = skip_ws(text, after_head);
    let (token, after_token) = if text[token_start..].starts_with('"') {
        let end = scan_quoted_end(text, token_start)?;
        (&text[token_start..end], end)
    } else {
        let len = text[token_start..]
            .bytes()
            .position(|b| b.is_ascii_whitespace() || matches!(b, b'(' | b')'))
            .unwrap_or(text.len() - token_start);
        if len == 0 {
            return None;
        }
        (&text[token_start..token_start + len], token_start + len)
    };
    let close = skip_ws(text, after_token);
    if !text[close..].starts_with(')') {
        return None;
    }
    Some((token, close + 1))
}

#[cfg(feature = "embedded-resource-zstd")]
fn skip_ws(text: &str, mut idx: usize) -> usize {
    let bytes = text.as_bytes();
    while idx < bytes.len() && bytes[idx].is_ascii_whitespace() {
        idx += 1;
    }
    idx
}

#[cfg(feature = "embedded-resource-zstd")]
fn scan_quoted_end(text: &str, start: usize) -> Option<usize> {
    let bytes = text.as_bytes();
    let mut idx = start + 1;
    while idx < bytes.len() {
        if bytes[idx] == b'\\' {
            idx += 2;
            continue;
        }
        if bytes[idx] == b'"' {
            return Some(idx + 1);
        }
        idx += 1;
    }
    None
}

#[cfg(feature = "embedded-resource-zstd")]
fn unquote_token(token: &str) -> String {
    if token.len() >= 2 && token.starts_with('"') && token.ends_with('"') {
        let inner = &token[1..token.len() - 1];
        let mut out = String::with_capacity(inner.len());
        let mut chars = inner.chars();
        while let Some(ch) = chars.next() {
            if ch == '\\'
                && let Some(escaped) = chars.next()
            {
                out.push(escaped);
            } else {
                out.push(ch);
            }
        }
        out
    } else {
        token.to_owned()
    }
}

// ---------------------------------------------------------------------------
// Placement payload rewriting (symbols & footprints)
// ---------------------------------------------------------------------------

/// Repair a symbol library header whose `(version ...)` came from a schematic format.
#[must_use]
pub fn with_symbol_library_version(payload: &[u8]) -> Cow<'_, [u8]> {
    let mut idx = 0usize;
    while idx < payload.len() && payload[idx].is_ascii_whitespace() {
        idx += 1;
    }
    let Some(after_lib) = payload[idx..].strip_prefix(b"(kicad_symbol_lib") else {
        return Cow::Borrowed(payload);
    };
    let mut pos = idx + b"(kicad_symbol_lib".len();
    let ws1 = after_lib
        .iter()
        .take_while(|b| b.is_ascii_whitespace())
        .count();
    if ws1 == 0 {
        return Cow::Borrowed(payload);
    }
    pos += ws1;
    if !payload[pos..].starts_with(b"(version") {
        return Cow::Borrowed(payload);
    }
    pos += b"(version".len();
    let ws2 = payload[pos..]
        .iter()
        .take_while(|b| b.is_ascii_whitespace())
        .count();
    if ws2 == 0 {
        return Cow::Borrowed(payload);
    }
    pos += ws2;
    let ver_start = pos;
    while pos < payload.len() && payload[pos].is_ascii_digit() {
        pos += 1;
    }
    let ver_end = pos;
    if ver_end == ver_start {
        return Cow::Borrowed(payload);
    }
    while pos < payload.len() && payload[pos].is_ascii_whitespace() {
        pos += 1;
    }
    if payload.get(pos) != Some(&b')') {
        return Cow::Borrowed(payload);
    }
    let Ok(version_str) = std::str::from_utf8(&payload[ver_start..ver_end]) else {
        return Cow::Borrowed(payload);
    };
    let Ok(value) = version_str.parse::<u64>() else {
        return Cow::Borrowed(payload);
    };
    let latest = *SYMBOL_LIBRARY_VERSIONS.last().unwrap_or(&0);
    if value > latest || SYMBOL_LIBRARY_VERSIONS.binary_search(&value).is_ok() {
        return Cow::Borrowed(payload);
    }
    let Some(mapped) = SYMBOL_LIBRARY_VERSIONS
        .iter()
        .copied()
        .rfind(|known| *known <= value)
    else {
        return Cow::Borrowed(payload);
    };
    let mapped_str = mapped.to_string();
    let mut out = Vec::with_capacity(payload.len());
    out.extend_from_slice(&payload[..ver_start]);
    out.extend_from_slice(mapped_str.as_bytes());
    out.extend_from_slice(&payload[ver_end..]);
    Cow::Owned(out)
}

/// Inputs for rewriting a KiCad `.kicad_sym` payload.
#[derive(Clone, Debug)]
pub struct SymbolRewriteOptions {
    /// Ordered metadata fields `(label, value)` in exact output order (built-in order followed by sorted extras).
    pub metadata_fields: Vec<(String, String)>,
    /// Override for the `Footprint` property (`None` preserves existing block).
    pub footprint_ref: Option<String>,
    /// When true, strip any pre-existing reserved stamp properties (`Prism_Component`, `Prism_Revision`).
    pub strip_reserved_stamps: bool,
    /// When true, strip pre-existing `Mass (g)` property (installation uses `Mass (mg)`).
    pub drop_grams_field: bool,
    /// Hidden placement stamp properties appended at the end.
    pub stamp_fields: Vec<(String, String)>,
}

/// Rewrite a KiCad `.kicad_sym` payload with updated metadata, footprint reference, and optional stamp.
pub fn rewrite_symbol_payload(
    payload: &[u8],
    options: &SymbolRewriteOptions,
) -> Result<Vec<u8>, EmbeddedFileError> {
    let text = std::str::from_utf8(payload)
        .map_err(|error| EmbeddedFileError::invalid(format!("Symbol is not UTF-8: {error}")))?;
    let marker_index = text.find("(symbol \"").and_then(|first| {
        text[first + 1..]
            .find("(symbol \"")
            .map(|rel| first + 1 + rel)
    });
    let (header, suffix) = match marker_index {
        Some(idx) if idx > 0 => (&text[..idx], &text[idx..]),
        _ => (text, ""),
    };
    let (prefix, mut extracted_blocks, trailing, indent) =
        extract_top_level_symbol_properties(header);
    if extracted_blocks.is_empty() {
        return Ok(payload.to_vec());
    }
    if options.strip_reserved_stamps {
        extracted_blocks.retain(|(name, _)| !is_reserved_stamp_key(name));
    }
    if options.drop_grams_field {
        extracted_blocks.retain(|(name, _)| name != "Mass (g)");
    }
    let existing_blocks: HashMap<String, String> = extracted_blocks.iter().cloned().collect();
    let mut ordered_names: Vec<String> =
        extracted_blocks.into_iter().map(|(name, _)| name).collect();
    let mut seen_names: HashSet<String> = ordered_names.iter().cloned().collect();
    let mut custom_blocks: HashMap<String, String> = HashMap::new();
    for (label, value) in &options.metadata_fields {
        custom_blocks.insert(
            label.clone(),
            symbol_property_block(label, value, &indent, label != "Value"),
        );
    }
    if let Some(footprint_ref) = &options.footprint_ref {
        custom_blocks.insert(
            "Footprint".to_owned(),
            symbol_property_block("Footprint", footprint_ref, &indent, true),
        );
    } else if let Some(existing) = existing_blocks.get("Footprint") {
        custom_blocks.insert("Footprint".to_owned(), existing.clone());
    }
    for (property_name, _) in &options.metadata_fields {
        if seen_names.insert(property_name.clone()) {
            ordered_names.push(property_name.clone());
        }
    }
    if seen_names.insert("Footprint".to_owned()) {
        ordered_names.push("Footprint".to_owned());
    }
    for (property_name, value) in &options.stamp_fields {
        custom_blocks.insert(
            property_name.clone(),
            symbol_property_block(property_name, value, &indent, true),
        );
        ordered_names.push(property_name.clone());
    }
    let mut out = String::with_capacity(text.len() + 512);
    out.push_str(&prefix);
    for name in &ordered_names {
        if let Some(block) = custom_blocks
            .get(name)
            .or_else(|| existing_blocks.get(name))
        {
            out.push_str(block);
        }
    }
    out.push_str(&trailing);
    out.push_str(suffix);
    Ok(out.into_bytes())
}

fn custom_field_key(key: &str) -> String {
    let mut out = String::with_capacity(key.len());
    let mut prev_sep = false;
    for ch in key.trim().case_fold() {
        if ch.is_ascii_lowercase() || ch.is_ascii_digit() || ch == '_' {
            if prev_sep && !out.is_empty() {
                out.push('_');
            }
            prev_sep = false;
            out.push(ch);
        } else {
            prev_sep = true;
        }
    }
    out.trim_matches('_').to_owned()
}

fn is_reserved_stamp_key(key: &str) -> bool {
    let canonical = custom_field_key(key);
    canonical == "prism_component" || canonical == "prism_revision"
}

fn escape_symbol_property_value(value: &str) -> String {
    let mut out = String::with_capacity(value.len());
    for ch in value.chars() {
        match ch {
            '\\' => out.push_str("\\\\"),
            '"' => out.push_str("\\\""),
            other => out.push(other),
        }
    }
    out
}

fn symbol_property_block(name: &str, value: &str, indent: &str, hidden: bool) -> String {
    let hide = if hidden { " hide" } else { "" };
    let escaped = escape_symbol_property_value(value);
    format!(
        "{indent}(property \"{name}\" \"{escaped}\" (at 0 0 0)\n{indent}  (effects (font (size 1.27 1.27)){hide})\n{indent})\n"
    )
}

fn extract_top_level_symbol_properties(
    header: &str,
) -> (String, Vec<(String, String)>, String, String) {
    let lines = split_lines_keepends(header);
    let mut prefix = String::new();
    let mut blocks: Vec<(String, String)> = Vec::new();
    let mut trailing = String::new();
    let mut first_indent = String::new();
    let mut index = 0usize;

    while index < lines.len() {
        let line = lines[index];
        let Some((indent, name)) = match_top_level_property(line) else {
            if !blocks.is_empty() {
                for tail in &lines[index..] {
                    trailing.push_str(tail);
                }
                break;
            }
            prefix.push_str(line);
            index += 1;
            continue;
        };
        if first_indent.is_empty() {
            first_indent = indent.to_owned();
        }
        let mut depth = paren_delta(line);
        let mut block = String::from(line);
        index += 1;
        while depth > 0 && index < lines.len() {
            let block_line = lines[index];
            block.push_str(block_line);
            depth += paren_delta(block_line);
            index += 1;
        }
        blocks.push((name.to_owned(), block));
    }

    if first_indent.is_empty() {
        first_indent = "    ".to_owned();
    }
    (prefix, blocks, trailing, first_indent)
}

fn split_lines_keepends(text: &str) -> Vec<&str> {
    let mut lines = Vec::new();
    let bytes = text.as_bytes();
    let mut start = 0usize;
    let mut i = 0usize;
    while i < bytes.len() {
        if bytes[i] == b'\n' {
            lines.push(&text[start..=i]);
            start = i + 1;
        } else if bytes[i] == b'\r' {
            if bytes.get(i + 1) == Some(&b'\n') {
                lines.push(&text[start..=i + 1]);
                i += 1;
            } else {
                lines.push(&text[start..=i]);
            }
            start = i + 1;
        }
        i += 1;
    }
    if start < bytes.len() {
        lines.push(&text[start..]);
    }
    lines
}

fn match_top_level_property(line: &str) -> Option<(&str, &str)> {
    let indent_len = line
        .bytes()
        .take_while(|byte| *byte == b' ' || *byte == b'\t')
        .count();
    if indent_len == 0 {
        return None;
    }
    let rest = line[indent_len..].strip_prefix("(property \"")?;
    let quote_end = rest.find('"')?;
    if quote_end == 0 || !rest[quote_end + 1..].starts_with(' ') {
        return None;
    }
    Some((&line[..indent_len], &rest[..quote_end]))
}

fn paren_delta(line: &str) -> isize {
    let mut delta = 0isize;
    for byte in line.bytes() {
        if byte == b'(' {
            delta += 1;
        } else if byte == b')' {
            delta -= 1;
        }
    }
    delta
}

/// One 3D model candidate associated with a footprint rewrite.
#[derive(Clone, Debug)]
pub struct FootprintModelInput {
    pub id: String,
    pub canonical_path: String,
    pub name: String,
    pub external_path: String,
}

/// Options for rewriting a footprint's `(model ...)` paths and optionally embedding models.
#[derive(Clone, Debug)]
pub struct FootprintRewriteOptions {
    pub models: Vec<FootprintModelInput>,
    pub embed_models: bool,
    pub max_raw_model_bytes: usize,
    pub max_compressed_bytes: usize,
    pub compressed_copies_root: Option<String>,
}

/// Result of rewriting a footprint payload.
#[derive(Clone, Debug)]
pub struct FootprintRewriteOutcome {
    pub payload: Vec<u8>,
    pub embedded_model_ids: Vec<String>,
    pub complete: bool,
}

/// Rewrite a KiCad `.kicad_mod` footprint payload, matching Python `_rewrite_footprint`.
#[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
pub fn rewrite_footprint_payload(
    payload: &[u8],
    options: &FootprintRewriteOptions,
) -> Result<FootprintRewriteOutcome, EmbeddedFileError> {
    let text = std::str::from_utf8(payload)
        .map_err(|error| EmbeddedFileError::invalid(format!("Footprint is not UTF-8: {error}")))?;
    if options.models.is_empty() || !text.contains("(model ") {
        return Ok(FootprintRewriteOutcome {
            payload: payload.to_vec(),
            embedded_model_ids: Vec::new(),
            complete: true,
        });
    }
    let nodes = find_model_nodes(text);
    if nodes.is_empty() {
        return Ok(FootprintRewriteOutcome {
            payload: payload.to_vec(),
            embedded_model_ids: Vec::new(),
            complete: true,
        });
    }
    let model_names: Vec<String> = options
        .models
        .iter()
        .map(|model| {
            let source = if !model.canonical_path.is_empty() {
                model.canonical_path.as_str()
            } else if !model.name.is_empty() {
                model.name.as_str()
            } else {
                "model.step"
            };
            last_path_segment(source).to_owned()
        })
        .collect();
    let assigned = match_models_to_nodes(&nodes, &model_names);
    let mut node_counts: HashMap<usize, usize> = HashMap::new();
    for &model_index in assigned.values() {
        *node_counts.entry(model_index).or_insert(0) += 1;
    }

    let indent = detect_model_indent(text);
    let unit = if indent.starts_with('\t') { "\t" } else { "  " };
    let mut builder = FootprintEmbedBuilder::new(options, &model_names, &node_counts, indent, unit);

    let mut rebuilt = String::with_capacity(text.len() + 256);
    let mut cursor = 0usize;
    for (node_index, node) in nodes.iter().enumerate() {
        rebuilt.push_str(&text[cursor..node.span_start]);
        if let Some(&model_index) = assigned.get(&node_index) {
            let placed_path = builder.place(model_index)?;
            let _ = write!(&mut rebuilt, "(model \"{placed_path}\"");
        } else {
            rebuilt.push_str(&text[node.span_start..node.span_end]);
        }
        cursor = node.span_end;
    }
    rebuilt.push_str(&text[cursor..]);
    let finished = builder.finish(&rebuilt)?;
    Ok(FootprintRewriteOutcome {
        payload: finished.into_bytes(),
        embedded_model_ids: builder.embedded_model_ids,
        complete: builder.complete,
    })
}

#[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
#[derive(Clone, Debug)]
struct ModelNode {
    span_start: usize,
    span_end: usize,
    basename: String,
}

#[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
fn find_model_nodes(text: &str) -> Vec<ModelNode> {
    let mut nodes = Vec::new();
    let bytes = text.as_bytes();
    let mut cursor = 0usize;
    while let Some(rel) = text[cursor..].find("(model") {
        let start = cursor + rel;
        let mut idx = start + 6;
        let ws_start = idx;
        while idx < bytes.len() && bytes[idx].is_ascii_whitespace() {
            idx += 1;
        }
        if idx == ws_start || bytes.get(idx) != Some(&b'"') {
            cursor = start + 6;
            continue;
        }
        let path_start = idx + 1;
        let Some(quote_rel) = text[path_start..].find('"') else {
            break;
        };
        let path_end = path_start + quote_rel;
        if quote_rel == 0 {
            cursor = path_end + 1;
            continue;
        }
        let raw_path = &text[path_start..path_end];
        let basename = raw_path
            .rsplit(['/', '\\'])
            .next()
            .unwrap_or(raw_path)
            .to_owned();
        nodes.push(ModelNode {
            span_start: start,
            span_end: path_end + 1,
            basename,
        });
        cursor = path_end + 1;
    }
    nodes
}

#[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
fn detect_model_indent(text: &str) -> &str {
    for line in text.lines() {
        let indent_len = line
            .bytes()
            .take_while(|byte| *byte == b' ' || *byte == b'\t')
            .count();
        let rest = &line[indent_len..];
        if let Some(after_model) = rest.strip_prefix("(model") {
            let ws = after_model
                .bytes()
                .take_while(u8::is_ascii_whitespace)
                .count();
            if ws > 0 && after_model.as_bytes().get(ws) == Some(&b'"') {
                return &line[..indent_len];
            }
        }
    }
    "  "
}

#[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
fn sanitize_catalog_name(value: &str) -> String {
    let trimmed = value.trim();
    let cleaned: String = trimmed
        .chars()
        .map(|ch| {
            if ch.is_alphanumeric() || matches!(ch, '_' | '-' | '.') {
                ch
            } else {
                '_'
            }
        })
        .collect();
    cleaned.trim_matches(['.', '_', '-']).to_owned()
}

#[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
fn unicode_casefold_str(value: &str) -> String {
    value.case_fold().collect()
}

#[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
fn match_tier_key(name: &str, tier: usize) -> String {
    match tier {
        0 => name.to_owned(),
        1 => sanitize_catalog_name(name),
        2 => unicode_casefold_str(name),
        3 => unicode_casefold_str(&sanitize_catalog_name(name)),
        _ => {
            let folded = unicode_casefold_str(&sanitize_catalog_name(name));
            split_stem_suffix(&folded).0.to_owned()
        }
    }
}

#[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
fn match_models_to_nodes(nodes: &[ModelNode], model_names: &[String]) -> BTreeMap<usize, usize> {
    let mut assigned: BTreeMap<usize, usize> = BTreeMap::new();
    if model_names.len() > 1 {
        for (node_index, node) in nodes.iter().enumerate() {
            for tier in 0..5 {
                let node_key = match_tier_key(&node.basename, tier);
                if node_key.is_empty() {
                    continue;
                }
                let mut matched: Option<usize> = None;
                let mut ambiguous = false;
                for (model_index, model_name) in model_names.iter().enumerate() {
                    if match_tier_key(model_name, tier) == node_key {
                        if matched.is_some() {
                            ambiguous = true;
                            break;
                        }
                        matched = Some(model_index);
                    }
                }
                if !ambiguous && let Some(model_index) = matched {
                    assigned.insert(node_index, model_index);
                    break;
                }
            }
        }
    }
    let claimed: HashSet<usize> = assigned.values().copied().collect();
    let mut unclaimed = (0..model_names.len()).filter(|idx| !claimed.contains(idx));
    for node_index in 0..nodes.len() {
        if !assigned.contains_key(&node_index)
            && let Some(model_index) = unclaimed.next()
        {
            assigned.insert(node_index, model_index);
        }
    }
    assigned
}

#[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
struct FootprintEmbedBuilder<'a> {
    options: &'a FootprintRewriteOptions,
    model_names: &'a [String],
    node_counts: &'a HashMap<usize, usize>,
    indent: &'a str,
    unit: &'a str,
    block_bytes: usize,
    forms_order: Vec<String>,
    forms: HashMap<String, String>,
    paths: HashMap<usize, String>,
    embedded_compressed_bytes: usize,
    compressed_raw_bytes: usize,
    embedded_model_ids: Vec<String>,
    complete: bool,
}

#[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
impl<'a> FootprintEmbedBuilder<'a> {
    fn new(
        options: &'a FootprintRewriteOptions,
        model_names: &'a [String],
        node_counts: &'a HashMap<usize, usize>,
        indent: &'a str,
        unit: &'a str,
    ) -> Self {
        let block_bytes = format!("{indent}(embedded_files\n{indent})\n\n{indent}").len();
        Self {
            options,
            model_names,
            node_counts,
            indent,
            unit,
            block_bytes,
            forms_order: Vec::new(),
            forms: HashMap::new(),
            paths: HashMap::new(),
            embedded_compressed_bytes: 0,
            compressed_raw_bytes: 0,
            embedded_model_ids: Vec::new(),
            complete: true,
        }
    }

    fn place(&mut self, model_index: usize) -> Result<String, EmbeddedFileError> {
        if let Some(cached) = self.paths.get(&model_index) {
            return Ok(cached.clone());
        }
        let placed = self.place_uncached(model_index)?;
        self.paths.insert(model_index, placed.clone());
        Ok(placed)
    }

    fn place_uncached(&mut self, model_index: usize) -> Result<String, EmbeddedFileError> {
        let model = &self.options.models[model_index];
        let external_path = model.external_path.clone();
        if !self.options.embed_models {
            return Ok(external_path);
        }
        let Some(data) =
            read_canonical_model(&model.canonical_path, self.options.max_raw_model_bytes)?
        else {
            self.complete = false;
            return Ok(external_path);
        };
        let embedded_name = embedded_model_name(&self.model_names[model_index], &data);
        let embedded_path = format!("kicad-embed://{embedded_name}");
        let form_indent = format!("{}{}", self.indent, self.unit);
        let mut form_bytes = 0usize;
        let mut compressed = Vec::new();
        if !self.forms.contains_key(&embedded_name) {
            if self.compressed_raw_bytes.saturating_add(data.len())
                > self.options.max_raw_model_bytes
            {
                return Ok(external_path);
            }
            self.compressed_raw_bytes += data.len();
            compressed = compress_with_optional_copies(
                &data,
                self.options.compressed_copies_root.as_deref(),
            )?;
            form_bytes =
                embedded_file_form_len(&embedded_name, compressed.len(), &form_indent, self.unit);
        }
        let node_count = self.node_counts.get(&model_index).copied().unwrap_or(1) as isize;
        let base_growth = if form_bytes > 0 {
            (form_bytes + self.block_bytes) as isize
        } else {
            0
        };
        let path_delta = embedded_path.len() as isize - external_path.len() as isize;
        let growth = base_growth + node_count * path_delta;
        if growth > data.len() as isize
            || self
                .embedded_compressed_bytes
                .saturating_add(compressed.len())
                > self.options.max_compressed_bytes
        {
            return Ok(external_path);
        }
        if form_bytes > 0 {
            let form = embedded_file_form(
                &embedded_name,
                &data,
                &compressed,
                &form_indent,
                self.unit,
                None,
            );
            self.embedded_compressed_bytes += compressed.len();
            self.forms_order.push(embedded_name.clone());
            self.forms.insert(embedded_name, form);
        }
        self.embedded_model_ids.push(model.id.clone());
        Ok(embedded_path)
    }

    fn finish(&self, text: &str) -> Result<String, EmbeddedFileError> {
        if self.forms_order.is_empty() {
            return Ok(text.to_owned());
        }
        let ordered_forms: Vec<String> = self
            .forms_order
            .iter()
            .filter_map(|name| self.forms.get(name).cloned())
            .collect();
        add_embedded_files(text, &ordered_forms, self.indent)
    }
}

#[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
fn read_canonical_model(
    path: &str,
    max_raw_bytes: usize,
) -> Result<Option<Vec<u8>>, EmbeddedFileError> {
    let meta = match std::fs::metadata(path) {
        Ok(meta) => meta,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(None),
        Err(error) => {
            return Err(EmbeddedFileError::io(format!(
                "Could not stat model file: {error}"
            )));
        }
    };
    if !meta.is_file() || meta.len() > max_raw_bytes as u64 {
        return Ok(None);
    }
    let file = match std::fs::File::open(path) {
        Ok(file) => file,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(None),
        Err(error) => {
            return Err(EmbeddedFileError::io(format!(
                "Could not read model file: {error}"
            )));
        }
    };
    let cap = (meta.len() as usize).min(max_raw_bytes);
    let mut bytes = Vec::with_capacity(cap);
    file.take((max_raw_bytes as u64).saturating_add(1))
        .read_to_end(&mut bytes)
        .map_err(|error| EmbeddedFileError::io(format!("Could not read model file: {error}")))?;
    if bytes.len() > max_raw_bytes {
        return Ok(None);
    }
    Ok(Some(bytes))
}

#[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
fn read_bounded_optional_file(path: &Path, max_bytes: usize) -> Option<Vec<u8>> {
    let meta = std::fs::metadata(path).ok()?;
    if !meta.is_file() || meta.len() > max_bytes as u64 {
        return None;
    }
    let file = std::fs::File::open(path).ok()?;
    let mut bytes = Vec::with_capacity((meta.len() as usize).min(max_bytes));
    file.take((max_bytes as u64).saturating_add(1))
        .read_to_end(&mut bytes)
        .ok()?;
    (bytes.len() <= max_bytes).then_some(bytes)
}

#[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
fn compress_with_optional_copies(
    data: &[u8],
    copies_root: Option<&str>,
) -> Result<Vec<u8>, EmbeddedFileError> {
    let Some(root) = copies_root.filter(|value| !value.is_empty()) else {
        return compress_model(data);
    };
    let raw_sha = sha256_hex(data);
    let path = Path::new(root)
        .join(format!("zstd{ZSTD_LEVEL}"))
        .join(&raw_sha[..2])
        .join(format!("{raw_sha}.zst"));
    let sidecar = path.with_file_name(format!("{raw_sha}.zst.sha256"));
    if let Some(stored) = read_bounded_optional_file(&path, DECODE_MAX_RAW_BYTES) {
        let stored_sha = sha256_hex(&stored);
        if let Some(expected_bytes) = read_bounded_optional_file(&sidecar, 256)
            && let Ok(expected) = std::str::from_utf8(&expected_bytes)
        {
            if stored_sha == expected.trim() {
                return Ok(stored);
            }
        } else if let Ok(decompressed) = decompress_model(&stored, DECODE_MAX_RAW_BYTES)
            && sha256_hex(&decompressed) == raw_sha
        {
            let _ = atomic_write_copy(&sidecar, format!("{stored_sha}\n").as_bytes());
            return Ok(stored);
        }
    }
    let compressed = compress_model(data)?;
    let compressed_sha = sha256_hex(&compressed);
    let _ = atomic_write_copy(&path, &compressed);
    let _ = atomic_write_copy(&sidecar, format!("{compressed_sha}\n").as_bytes());
    Ok(compressed)
}

#[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
fn atomic_write_copy(path: &Path, payload: &[u8]) -> std::io::Result<()> {
    let Some(parent) = path.parent() else {
        return Ok(());
    };
    std::fs::create_dir_all(parent)?;
    let serial = COPY_TEMP_SERIAL.fetch_add(1, Ordering::Relaxed);
    let name = path.file_name().and_then(|n| n.to_str()).unwrap_or("copy");
    let temp = parent.join(format!(".{name}.prism-{}-{serial}.tmp", std::process::id()));
    let write_res = (|| {
        let mut file = std::fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&temp)?;
        file.write_all(payload)?;
        file.sync_all()?;
        std::fs::rename(&temp, path)
    })();
    if write_res.is_err() {
        let _ = std::fs::remove_file(&temp);
    }
    write_res
}

#[cfg(test)]
mod tests {
    use super::*;

    /// KiCad 10.0.4 MMH3_HASH(0xABBA2345) reference vectors for lengths 0..=48 plus larger sizes.
    const KICAD_MMH3_VECTORS: &[(usize, &str)] = &[
        (0, "0A8AD5D826E19AE9B0771881583631B3"),
        (1, "A126F447BDC35AC4AF8BDD38DA564CF8"),
        (2, "922E94AD1895FC21F16A0DB5467E9A33"),
        (3, "EF341B9FA583B65EDF567CE91723CBAD"),
        (4, "8262CA37315AACCB460488ED2850C3DF"),
        (5, "2021D5A29839117B0857C1E0E05A7839"),
        (6, "F35B8C80DC4BB121974BBB1F50F18A97"),
        (7, "0318BBC6E5CF26F7389780EF5FF2BD4F"),
        (8, "2D87A82005F4FA83795D29A5FC815DD5"),
        (9, "58FFDBEBC80B2DB1715A3787C754D4DC"),
        (10, "B8B8DB45F2F27DCF9EDF2300B4BBB6B7"),
        (11, "FD241A67C556551A9A9D67AA92016692"),
        (12, "0FC02384A29118F69FFB8F37551022E3"),
        (13, "0FC02384A29118F69FFB8F37551022E3"),
        (14, "0FC02384A29118F69FFB8F37551022E3"),
        (15, "0FC02384A29118F69FFB8F37551022E3"),
        (16, "53A8479D112E79788C755A75172A5E62"),
        (17, "46577AE8025048DD99B669FE11967479"),
        (18, "0B1B60FF0768AB18901147C511DF0D46"),
        (19, "69220354A8D833592433E822F1E0BD12"),
        (20, "A24B02A52175608AB61871716B5986AC"),
        (21, "1293A6BB35BEB35C01EA91D51C2C79C9"),
        (22, "FE480492EF134E5AC1E4503CF3E10B2A"),
        (23, "ACA5BF8CF4C8C8B50FCC2732F0AD48A9"),
        (24, "C20C7AED3BC1D8DF1C25F25BA87A5172"),
        (25, "B7C5B6176AC5F44A65AB549CB53629E3"),
        (26, "DD215E5222C52F0CDBEB0F4990D40E71"),
        (27, "AABF6DF41581FC058EEF891F57203198"),
        (28, "2E7AAF159F46C8C89ED03431A9F127D5"),
        (29, "2E7AAF159F46C8C89ED03431A9F127D5"),
        (30, "2E7AAF159F46C8C89ED03431A9F127D5"),
        (31, "2E7AAF159F46C8C89ED03431A9F127D5"),
        (32, "E3E10E60AA79155A8C018ECA54867F21"),
        (33, "382F77203FBF221BD552A85277E6FFB5"),
        (34, "016425240D771D7642114A3C825ABE9B"),
        (35, "E54126ED6783928B770B3D8AA0CD8E8B"),
        (36, "D06E87E757ECD19F393B86AAEF7DC26B"),
        (37, "2E9D5AEBA705505A7E3BE43697B87082"),
        (38, "1585ABBD91890FECB903568276FFC41D"),
        (39, "FE8DA7CF9B883ACA10CDA75BF7561DCD"),
        (40, "829E443A61D28E6143C1A698E1211B70"),
        (41, "FCE96C463EFBE9BA177887F347F08689"),
        (42, "2DD46C7CD4629868086FD91510DCD223"),
        (43, "A7696F1363F783F7C6B68F2E9720DBB5"),
        (44, "D9BB2BDD2EA646809ACC5A2506FC4D4A"),
        (45, "D9BB2BDD2EA646809ACC5A2506FC4D4A"),
        (46, "D9BB2BDD2EA646809ACC5A2506FC4D4A"),
        (47, "D9BB2BDD2EA646809ACC5A2506FC4D4A"),
        (48, "E7A912C250C3A8711E5542EADA6CB549"),
        (63, "522A8629B1F08CDE8BB4A17846638F39"),
        (64, "58C508191751C96CE702D7AA2A601CFC"),
        (65, "4CBB63A95F0019E44363CC3ACA5E636F"),
        (100, "18FEA6438BC355BCB2F5FFEDFABEC146"),
        (1000, "1C78DD6091BC30420B65AEC62F0AFD3B"),
        (4099, "FD7F41F49B5713B7D46B6766E3DF19B6"),
    ];

    #[test]
    fn kicad_mmh3_matches_every_kicad_10_0_4_vector() {
        for &(length, expected) in KICAD_MMH3_VECTORS {
            let data: Vec<u8> = (0..length).map(|i| ((i * 37 + 11) & 0xFF) as u8).collect();
            assert_eq!(kicad_mmh3_128(&data), expected, "length {length}");
        }
        // Multi-MiB buffer produces stable 32-char uppercase hex checksum.
        let big = vec![0x5A_u8; 2 * 1024 * 1024 + 13];
        let digest = kicad_mmh3_128(&big);
        assert_eq!(digest.len(), 32);
        assert!(
            digest
                .bytes()
                .all(|b| b.is_ascii_hexdigit() && !b.is_ascii_lowercase())
        );
    }

    #[test]
    fn base64_encode_wrap_and_decode_round_trip() {
        for len in [0usize, 1, 2, 3, 56, 57, 58, 114, 115, 300] {
            let data: Vec<u8> = (0..len).map(|i| ((i * 53 + 7) & 0xFF) as u8).collect();
            let wrapped = encode_base64_lines(&data, "\t\t\t\t");
            for line in wrapped.split("\n\t\t\t\t") {
                assert!(line.len() <= BASE64_LINE_LENGTH);
            }
            let decoded = decode_base64(&wrapped, 1024).expect("valid base64");
            assert_eq!(decoded, data);
        }
        assert!(decode_base64("abc", 1024).is_err());
        assert!(decode_base64("!!!!", 1024).is_err());
        assert_eq!(
            decode_base64("YWJjZA==", 3).unwrap_err().kind,
            EmbeddedFileErrorKind::ResourceLimit
        );
    }

    #[cfg(feature = "embedded-resource-zstd")]
    #[test]
    fn embedded_form_len_and_decode_round_trip() {
        let raw = b"ISO-10303-21;\nHEADER;\n".repeat(400);
        let compressed = compress_model(&raw).expect("compress");
        assert_eq!(
            decompress_model(&compressed, DECODE_MAX_RAW_BYTES).expect("decompress"),
            raw
        );
        assert_eq!(
            decompress_model(&compressed, raw.len() - 1)
                .unwrap_err()
                .kind,
            EmbeddedFileErrorKind::ResourceLimit
        );
        let name = embedded_model_name("R (1).step", &raw);
        let form = embedded_file_form(&name, &raw, &compressed, "\t\t", "\t", None);
        assert_eq!(
            form.len(),
            embedded_file_form_len(&name, compressed.len(), "\t\t", "\t")
        );
        // Also verify multi-line base64 (> 76 chars -> > 57 compressed bytes).
        let incompressible: Vec<u8> = (0..500).map(|i| ((i * 131 + 17) & 0xFF) as u8).collect();
        let multi_form = embedded_file_form(&name, &raw, &incompressible, "    ", "  ", None);
        assert_eq!(
            multi_form.len(),
            embedded_file_form_len(&name, incompressible.len(), "    ", "  ")
        );
        assert_eq!(original_model_name(&name, &raw), "R__1_.step");

        let footprint = "(footprint \"R_0402\"\n\t(version 20241229)\n\t(model \"R.step\")\n)\n";
        let updated = add_embedded_files(footprint, &[form], "\t").expect("add");
        let decoded = decode_embedded_files(&updated, DECODE_MAX_RAW_BYTES);
        assert_eq!(decoded.len(), 1);
        assert_eq!(decoded[0].name, name);
        assert_eq!(decoded[0].file_type, "model");
        assert_eq!(decoded[0].data, raw);
    }

    #[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
    #[test]
    fn casefold_tier_matches_combining_dot_and_dotted_capital_i() {
        let nodes = vec![ModelNode {
            span_start: 0,
            span_end: 0,
            basename: "i\u{0307}.step".to_owned(),
        }];
        let models = vec![
            "i_.step".to_owned(),
            "i_.step".to_owned(),
            "İ.step".to_owned(),
        ];
        let assigned = match_models_to_nodes(&nodes, &models);
        assert_eq!(assigned.get(&0), Some(&2));
    }

    #[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
    #[test]
    fn find_model_nodes_ignores_empty_model_path() {
        let fp = "(footprint \"F\"\n  (model \"\")\n  (model \"real.step\")\n)\n";
        let nodes = find_model_nodes(fp);
        assert_eq!(nodes.len(), 1);
        assert_eq!(nodes[0].basename, "real.step");
    }

    #[test]
    fn compress_model_records_content_size() {
        let raw = b"ISO-10303-21;\n".repeat(64);
        let compressed = compress_model(&raw).expect("compress");
        let size = zstd::zstd_safe::get_frame_content_size(&compressed)
            .expect("frame header")
            .expect("content size recorded");
        assert_eq!(size, raw.len() as u64);
    }

    #[cfg(all(feature = "embedded-resource-zstd", not(target_arch = "wasm32")))]
    #[test]
    fn read_canonical_model_rejects_directories_and_oversize_files() {
        let dir = std::env::temp_dir().join(format!(
            "prism-embed-read-{}-{}",
            std::process::id(),
            COPY_TEMP_SERIAL.fetch_add(1, Ordering::Relaxed)
        ));
        std::fs::create_dir_all(&dir).expect("mkdir");
        let file = dir.join("m.step");
        std::fs::write(&file, vec![7_u8; 32]).expect("write model");
        let file_str = file.to_string_lossy().into_owned();
        let dir_str = dir.to_string_lossy().into_owned();

        assert_eq!(
            read_canonical_model(&file_str, 32).expect("read"),
            Some(vec![7_u8; 32])
        );
        assert_eq!(read_canonical_model(&file_str, 31).expect("read"), None);
        assert_eq!(read_canonical_model(&dir_str, 1024).expect("dir"), None);
        assert_eq!(
            read_bounded_optional_file(&file, 31),
            None,
            "bounded optional read must honour the cap"
        );
        assert_eq!(read_bounded_optional_file(&dir, 1024), None);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn reserved_stamp_key_matches_python_custom_field_key() {
        for reserved in [
            "Prism_Component",
            "prism_revision",
            "prism-revision",
            "prism---revision",
            " Prism  Revision ",
            "_prism_component_",
            "prism/revision",
            "PRISM.COMPONENT",
            "  --prism::revision!!  ",
        ] {
            assert!(is_reserved_stamp_key(reserved), "{reserved:?} should match");
        }
        for allowed in [
            "prismrevision",
            "prism__revision",
            "prism--_--revision",
            "Prism_Revision_Note",
            "",
        ] {
            assert!(
                !is_reserved_stamp_key(allowed),
                "{allowed:?} should not match"
            );
        }
    }

    #[test]
    fn symbol_version_repair_and_rewrite_match_python() {
        let sym = b"(kicad_symbol_lib (version 20260306) (generator \"prism\")\n  (symbol \"R\"\n    (property \"Reference\" \"R\" (at 0 0 0)\n      (effects (font (size 1.27 1.27)))\n    )\n    (symbol \"R_0_1\")\n  )\n)\n";
        let fixed = with_symbol_library_version(sym);
        assert!(fixed.starts_with(b"(kicad_symbol_lib (version 20251024)"));
        let rewritten = rewrite_symbol_payload(
            &fixed,
            &SymbolRewriteOptions {
                metadata_fields: vec![("Value".to_owned(), "10k".to_owned())],
                footprint_ref: Some("Lib:FP".to_owned()),
                strip_reserved_stamps: true,
                drop_grams_field: false,
                stamp_fields: vec![
                    ("Prism_Component".to_owned(), "c1".to_owned()),
                    ("Prism_Revision".to_owned(), "r1".to_owned()),
                ],
            },
        )
        .expect("rewrite");
        let text = String::from_utf8(rewritten).expect("utf8");
        assert!(text.contains("(property \"Value\" \"10k\""));
        assert!(text.contains("(property \"Footprint\" \"Lib:FP\""));
        assert!(text.contains("(property \"Prism_Component\" \"c1\""));
    }
}
