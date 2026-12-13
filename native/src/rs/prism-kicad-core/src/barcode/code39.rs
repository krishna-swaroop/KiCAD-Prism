//! Port of zint 2.15.0 `backend/code.c` Code 39 encoder (`code39()`).
//!
//! Only the default Code 39 path is ported: no check digit and `option_2` 0.
//! LOGMARS, HIBC and Extended Code 39 are not ported.
//!
//! Copyright (C) 2008-2025 Robin Stuart and contributors.
//! SPDX-License-Identifier: BSD-3-Clause
//! The licence text is in `native/licenses/ZINT-BSD-3.txt`.

use super::input::iso_8859_1;
use super::{BarcodeError, BarcodeSymbol};

const MAX_LENGTH: usize = 86;

/// Characters zint accepts in Code 39, in `C39Table` order.
const SILVER: &[u8; 43] = b"0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%";

/// Code 39 bar/space widths (ISO/IEC 16388:2007 Table 1 and Table A.1).
const C39_TABLE: [[u8; 10]; 44] = [
    *b"1112212111",
    *b"2112111121",
    *b"1122111121",
    *b"2122111111",
    *b"1112211121",
    *b"2112211111",
    *b"1122211111",
    *b"1112112121",
    *b"2112112111",
    *b"1122112111",
    *b"2111121121",
    *b"1121121121",
    *b"2121121111",
    *b"1111221121",
    *b"2111221111",
    *b"1121221111",
    *b"1111122121",
    *b"2111122111",
    *b"1121122111",
    *b"1111222111",
    *b"2111111221",
    *b"1121111221",
    *b"2121111211",
    *b"1111211221",
    *b"2111211211",
    *b"1121211211",
    *b"1111112221",
    *b"2111112211",
    *b"1121112211",
    *b"1111212211",
    *b"2211111121",
    *b"1221111121",
    *b"2221111111",
    *b"1211211121",
    *b"2211211111",
    *b"1221211111",
    *b"1211112121",
    *b"2211112111",
    *b"1221112111",
    *b"1212121111",
    *b"1212111211",
    *b"1211121211",
    *b"1112121211",
    *b"1211212111",
];

/// Encodes `text` as a Code 39 symbol.
pub(super) fn encode(text: &str) -> Result<BarcodeSymbol, BarcodeError> {
    let source = iso_8859_1(text)
        .ok_or_else(|| BarcodeError::new("Invalid character in input (ISO/IEC 8859-1 only)"))?;
    if source.is_empty() {
        return Err(BarcodeError::new("No input data"));
    }
    if source.len() > MAX_LENGTH {
        return Err(BarcodeError::new(format!(
            "Input length {} too long (maximum {MAX_LENGTH})",
            source.len()
        )));
    }
    let positions = lookup_positions(&source)?;
    let mut widths = Vec::with_capacity(10 + positions.len() * 10 + 9);
    widths.extend_from_slice(&C39_TABLE[43]);
    for position in &positions {
        widths.extend_from_slice(&C39_TABLE[usize::from(*position)]);
    }
    widths.extend_from_slice(&C39_TABLE[43][..9]);
    Ok(expand(&widths))
}

/// zint's `to_upper()` followed by `not_sane_lookup()`.
fn lookup_positions(source: &[u8]) -> Result<Vec<u8>, BarcodeError> {
    let mut positions = Vec::with_capacity(source.len());
    for (index, byte) in source.iter().enumerate() {
        let upper = if byte.is_ascii_lowercase() {
            byte & 0x5F
        } else {
            *byte
        };
        let position = SILVER.iter().position(|value| *value == upper);
        match position {
            Some(position) => positions.push(position as u8),
            None => {
                return Err(BarcodeError::new(format!(
                    "Invalid character at position {} in input (alphanumerics, space and \"-.$/+%\" only)",
                    index + 1
                )));
            }
        }
    }
    Ok(positions)
}

/// zint's `expand()`: turns bar/space widths into one row of modules.
fn expand(widths: &[u8]) -> BarcodeSymbol {
    let mut modules = Vec::new();
    let mut latch = true;
    for width in widths {
        let count = usize::from(*width - b'0');
        for _ in 0..count {
            modules.push(latch);
        }
        latch = !latch;
    }
    let width = modules.len();
    BarcodeSymbol::new(width, 1, modules)
}
