//! Port of zint 2.15.0 `backend/dmatrix.h` Data Matrix tables.
//!
//! Sizes are in total data codeword order. DMRE entries are present so the
//! size-selection loop can skip them exactly as zint does.
//!
//! Copyright (C) 2008-2025 Robin Stuart and contributors.
//! SPDX-License-Identifier: BSD-3-Clause
//! The licence text is in `native/licenses/ZINT-BSD-3.txt`.

/// Total data codewords (Table 7).
pub(super) const DM_MATRIX_BYTES: [u16; 48] = [
    3, 5, 5, 8, 10, 12, 16, 18, 18, 22, 22, 24, 30, 32, 32, 36, 38, 43, 44, 44, 49, 49, 56, 62, 62,
    63, 64, 70, 72, 80, 84, 86, 90, 108, 114, 118, 144, 174, 204, 280, 368, 456, 576, 696, 816,
    1050, 1304, 1558,
];

/// Whether the version is DMRE.
pub(super) const DM_IS_DMRE: [u8; 48] = [
    0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0,
    1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
];

/// Horizontal matrix size (rows).
pub(super) const DM_MATRIX_H: [u8; 48] = [
    10, 12, 8, 14, 8, 16, 12, 18, 8, 20, 12, 8, 22, 16, 8, 24, 8, 12, 26, 20, 16, 8, 20, 32, 16, 8,
    12, 26, 22, 24, 20, 36, 26, 24, 40, 26, 44, 48, 52, 64, 72, 80, 88, 96, 104, 120, 132, 144,
];

/// Vertical matrix size (columns).
pub(super) const DM_MATRIX_W: [u8; 48] = [
    10, 12, 18, 14, 32, 16, 26, 18, 48, 20, 36, 64, 22, 36, 80, 24, 96, 64, 26, 36, 48, 120, 44,
    32, 64, 144, 88, 40, 48, 48, 64, 36, 48, 64, 40, 64, 44, 48, 52, 64, 72, 80, 88, 96, 104, 120,
    132, 144,
];

/// Horizontal submodule size including subfinder.
pub(super) const DM_MATRIX_FH: [u8; 48] = [
    10, 12, 8, 14, 8, 16, 12, 18, 8, 20, 12, 8, 22, 16, 8, 24, 8, 12, 26, 20, 16, 8, 20, 16, 16, 8,
    12, 26, 22, 24, 20, 18, 26, 24, 20, 26, 22, 24, 26, 16, 18, 20, 22, 24, 26, 20, 22, 24,
];

/// Vertical submodule size including subfinder.
pub(super) const DM_MATRIX_FW: [u8; 48] = [
    10, 12, 18, 14, 16, 16, 26, 18, 24, 20, 18, 16, 22, 18, 20, 24, 24, 16, 26, 18, 24, 20, 22, 16,
    16, 24, 22, 20, 24, 24, 16, 18, 24, 16, 20, 16, 22, 24, 26, 16, 18, 20, 22, 24, 26, 20, 22, 24,
];

/// Data codewords per RS block.
pub(super) const DM_MATRIX_DATABLOCK: [u8; 48] = [
    3, 5, 5, 8, 10, 12, 16, 18, 18, 22, 22, 24, 30, 32, 32, 36, 38, 43, 44, 44, 49, 49, 56, 62, 62,
    63, 64, 70, 72, 80, 84, 86, 90, 108, 114, 118, 144, 174, 102, 140, 92, 114, 144, 174, 136, 175,
    163, 156,
];

/// ECC codewords per RS block.
pub(super) const DM_MATRIX_RSBLOCK: [u8; 48] = [
    5, 7, 7, 10, 11, 12, 14, 14, 15, 18, 18, 18, 20, 24, 22, 24, 28, 27, 28, 28, 28, 32, 34, 36,
    36, 36, 36, 38, 38, 41, 42, 42, 42, 46, 48, 50, 56, 68, 42, 56, 36, 48, 56, 68, 56, 68, 62, 62,
];

/// zint's `dm_get_symbolsize()` with the default options KiCad leaves set.
pub(super) fn get_symbol_size(minimum: i32) -> usize {
    if minimum > 1304 {
        return if minimum <= 1558 { 47 } else { 0 };
    }
    let mut index = if minimum >= 62 { 23 } else { 0 };
    while index < DM_MATRIX_BYTES.len() && minimum > i32::from(DM_MATRIX_BYTES[index]) {
        index += 1;
    }
    while index < DM_IS_DMRE.len() && DM_IS_DMRE[index] != 0 {
        index += 1;
    }
    index.min(DM_MATRIX_BYTES.len() - 1)
}

/// zint's `dm_codewords_remaining()`, which may be negative.
pub(super) fn codewords_remaining(tp: i32, process_p: i32) -> i32 {
    let size = get_symbol_size(tp + process_p);
    i32::from(DM_MATRIX_BYTES[size]) - tp
}

/// C40 shift to use per ASCII character (Table C.1).
pub(super) const DM_C40_SHIFT: [u8; 128] = [
    1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
    0, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 2, 2, 2,
    2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 2, 2,
    3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3,
];

/// C40 ASCII values (Table C.1).
pub(super) const DM_C40_VALUE: [u8; 128] = [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25,
    26, 27, 28, 29, 30, 31, 3, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 4, 5, 6, 7, 8, 9,
    10, 11, 12, 13, 15, 16, 17, 18, 19, 20, 21, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26,
    27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 22, 23, 24, 25, 26, 0, 1, 2, 3, 4, 5, 6, 7,
    8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31,
];

/// TEXT shift to use per ASCII character (Table C.2).
pub(super) const DM_TEXT_SHIFT: [u8; 128] = [
    1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
    0, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 2, 2, 2,
    2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2,
    3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 3, 3, 3, 3,
];

/// TEXT ASCII values (Table C.2).
pub(super) const DM_TEXT_VALUE: [u8; 128] = [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25,
    26, 27, 28, 29, 30, 31, 3, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 4, 5, 6, 7, 8, 9,
    10, 11, 12, 13, 15, 16, 17, 18, 19, 20, 21, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
    16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 22, 23, 24, 25, 26, 0, 14, 15, 16, 17, 18, 19, 20,
    21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 27, 28, 29, 30, 31,
];
