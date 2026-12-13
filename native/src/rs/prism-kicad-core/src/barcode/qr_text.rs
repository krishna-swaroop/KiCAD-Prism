//! Port of zint 2.15.0 `backend/eci.c` input conversion for QR Code input.
//!
//! QR Code follows KiCad's call convention: non-ASCII input is flagged ECI 26
//! and copied as UTF-8 bytes, while ASCII input goes through zint's default
//! ISO/IEC 8859-1 conversion. Micro QR Code has no ECI and uses zint's
//! ISO/IEC 8859-1 then Shift JIS `UNICODE_MODE` handling.
//!
//! Copyright (C) 2008-2025 Robin Stuart and contributors.
//! SPDX-License-Identifier: BSD-3-Clause
//! The licence text is in `native/licenses/ZINT-BSD-3.txt`.

use super::sjis_tables::{SJIS_MB, SJIS_U, SJIS_URO_MB_IND, SJIS_URO_U};
use super::{BarcodeError, BarcodeSymbol};

const ECI_UTF8: u32 = 26;

/// Converts `text` for QR Code, returning `ddata` and the ECI designator.
pub(super) fn qr_data(text: &str) -> (Vec<u32>, u32) {
    if text.is_ascii() {
        (text.bytes().map(u32::from).collect(), 0)
    } else {
        (
            text.as_bytes().iter().copied().map(u32::from).collect(),
            ECI_UTF8,
        )
    }
}

/// Converts `text` for Micro QR Code, matching zint's ISO/IEC 8859-1 then
/// Shift JIS conversion.
pub(super) fn micro_qr_data(text: &str) -> Result<Vec<u32>, BarcodeError> {
    if let Some(latin1) = iso_8859_1(text) {
        return Ok(latin1);
    }
    shift_jis(text).ok_or_else(|| BarcodeError::new("Invalid character in input"))
}

/// zint's ISO/IEC 8859-1 conversion (ECI 3), which accepts ASCII and the
/// `0xA0..=0xFF` range.
fn iso_8859_1(text: &str) -> Option<Vec<u32>> {
    let mut data = Vec::with_capacity(text.chars().count());
    for character in text.chars() {
        let code = character as u32;
        if code >= 0x80 && !(0xA0..=0xFF).contains(&code) {
            return None;
        }
        data.push(code);
    }
    Some(data)
}

/// zint's `sjis_utf8()`: decode UTF-8 and map each code point to Shift JIS.
fn shift_jis(text: &str) -> Option<Vec<u32>> {
    let mut data = Vec::with_capacity(text.chars().count());
    for character in text.chars() {
        let code = character as u32;
        if code > 0xFFFF {
            return None;
        }
        data.push(sjis_code(code)?);
    }
    Some(data)
}

/// zint's `u_sjis_int()`.
fn sjis_code(code: u32) -> Option<u32> {
    if code < 0x80 && code != 0x5C && code != 0x7E {
        return Some(code);
    }
    if (0x4E00..=0xDFFF).contains(&code) {
        if code >= 0x9FB0 {
            return None;
        }
        return uro_lookup(code);
    }
    if (0xE000..=0xE757).contains(&code) {
        return Some(private_use_code(code));
    }
    table_lookup(code)
}

/// zint's sequential URO (U+4E00..U+9FFF) block lookup.
fn uro_lookup(code: u32) -> Option<u32> {
    let block = usize::try_from((code - 0x4E00) >> 4).ok()?;
    let bit = 1u32 << (code & 0xF);
    let flags = u32::from(*SJIS_URO_U.get(block)?);
    if flags & bit == 0 {
        return None;
    }
    let prior = (flags & (bit - 1)).count_ones() as usize;
    let index = usize::from(*SJIS_URO_MB_IND.get(block)?) + prior;
    SJIS_MB.get(index).map(|value| u32::from(*value))
}

/// zint's private-use-area mapping (U+E000..U+E757).
fn private_use_code(code: u32) -> u32 {
    let offset = code - 0xE000;
    let row = offset / 188;
    let column = offset - row * 188;
    ((row + 0xF0) << 8) | (column + 0x40 + u32::from(column >= 0x3F))
}

/// zint's binary search over `sjis_u` / `sjis_mb`.
fn table_lookup(code: u32) -> Option<u32> {
    let mut low = 0usize;
    let mut high = SJIS_U.len() - 1;
    while low <= high {
        let middle = (low + high) >> 1;
        let candidate = u32::from(SJIS_U[middle]);
        match candidate.cmp(&code) {
            std::cmp::Ordering::Less => low = middle + 1,
            std::cmp::Ordering::Greater => {
                if middle == 0 {
                    return None;
                }
                high = middle - 1;
            }
            std::cmp::Ordering::Equal => {
                let index = if code >= 0x4E00 {
                    middle + 6356
                } else {
                    middle
                };
                return SJIS_MB.get(index).map(|value| u32::from(*value));
            }
        }
    }
    None
}

/// Builds a symbol from zint's `grid` (low bit = dark).
pub(super) fn symbol_from_grid(grid: &[u8], size: usize) -> BarcodeSymbol {
    let modules = grid.iter().map(|cell| cell & 0x01 != 0).collect();
    BarcodeSymbol::new(size, size, modules)
}
