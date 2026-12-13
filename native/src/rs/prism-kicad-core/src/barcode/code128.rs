//! Port of zint 2.15.0 `backend/code128.c` Code 128 encoder (`code128()`).
//!
//! Only the default Code 128 path is ported: no `<CODE128AB>`, no manual
//! `\^` code-set escapes, no reader initialisation, no FNC1 escapes and no
//! GS1-128. KiCad's `UNICODE_MODE` input has already been reduced to
//! ISO/IEC 8859-1 bytes before reaching this encoder.
//!
//! Copyright (C) 2008-2025 Robin Stuart and contributors.
//! SPDX-License-Identifier: BSD-3-Clause
//! The licence text is in `native/licenses/ZINT-BSD-3.txt`.

use super::input::iso_8859_1;
use super::{BarcodeError, BarcodeSymbol};

const C128_MAX: usize = 256;
const C128_SYMBOL_MAX: i32 = 102;

/// Code Set states.
const A0: u8 = 1;
const B0: u8 = 2;
const A1: u8 = 3;
const B1: u8 = 4;
const C0: u8 = 5;
const C1: u8 = 6;
const STATES: usize = 7;

/// Code 128 character encodation (ISO/IEC 15417:2007 Table 1).
const C128_TABLE: [[u8; 6]; 107] = [
    *b"212222", *b"222122", *b"222221", *b"121223", *b"121322", *b"131222", *b"122213", *b"122312",
    *b"132212", *b"221213", *b"221312", *b"231212", *b"112232", *b"122132", *b"122231", *b"113222",
    *b"123122", *b"123221", *b"223211", *b"221132", *b"221231", *b"213212", *b"223112", *b"312131",
    *b"311222", *b"321122", *b"321221", *b"312212", *b"322112", *b"322211", *b"212123", *b"212321",
    *b"232121", *b"111323", *b"131123", *b"131321", *b"112313", *b"132113", *b"132311", *b"211313",
    *b"231113", *b"231311", *b"112133", *b"112331", *b"132131", *b"113123", *b"113321", *b"133121",
    *b"313121", *b"211331", *b"231131", *b"213113", *b"213311", *b"213131", *b"311123", *b"311321",
    *b"331121", *b"312113", *b"312311", *b"332111", *b"314111", *b"221411", *b"431111", *b"111224",
    *b"111422", *b"121124", *b"121421", *b"141122", *b"141221", *b"112214", *b"112412", *b"122114",
    *b"122411", *b"142112", *b"142211", *b"241211", *b"221114", *b"413111", *b"241112", *b"134111",
    *b"111242", *b"121142", *b"121241", *b"114212", *b"124112", *b"124211", *b"411212", *b"421112",
    *b"421211", *b"212141", *b"214121", *b"412121", *b"111143", *b"111341", *b"131141", *b"114113",
    *b"114311", *b"411113", *b"411311", *b"113141", *b"114131", *b"311141", *b"411131", *b"211412",
    *b"211214", *b"211232", *b"211133",
];

/// Latch sequences from a prior code set to the target code set.
const LATCH_SEQ: [[[u8; 3]; STATES]; STATES] = [
    [[0; 3]; STATES],
    [
        [0; 3],
        [0; 3],
        [100, 0, 0],
        [101, 101, 0],
        [100, 100, 100],
        [99, 0, 0],
        [101, 101, 99],
    ],
    [
        [0; 3],
        [101, 0, 0],
        [0; 3],
        [101, 101, 101],
        [100, 100, 0],
        [99, 0, 0],
        [100, 100, 99],
    ],
    [
        [0; 3],
        [101, 101, 0],
        [100, 100, 100],
        [0; 3],
        [100, 0, 0],
        [101, 101, 99],
        [99, 0, 0],
    ],
    [
        [0; 3],
        [101, 101, 101],
        [100, 100, 0],
        [101, 0, 0],
        [0; 3],
        [100, 100, 99],
        [99, 0, 0],
    ],
    [
        [0; 3],
        [101, 0, 0],
        [100, 0, 0],
        [101, 101, 101],
        [100, 100, 100],
        [0; 3],
        [0; 3],
    ],
    [
        [0; 3],
        [101, 101, 101],
        [100, 100, 100],
        [101, 0, 0],
        [100, 0, 0],
        [0; 3],
        [0; 3],
    ],
];

/// Lengths of [`LATCH_SEQ`].
const LATCH_LEN: [[u8; STATES]; STATES] = [
    [0; STATES],
    [0, 0, 1, 2, 3, 1, 3],
    [0, 1, 0, 3, 2, 1, 3],
    [0, 2, 3, 0, 1, 3, 1],
    [0, 3, 2, 1, 0, 3, 1],
    [0, 1, 1, 3, 3, 0, 64],
    [0, 3, 3, 1, 1, 64, 0],
];

/// Start sequences for the normal (non-GS1, non-reader-init) mode.
const START_SEQ: [[u8; 3]; STATES] = [
    [0; 3],
    [103, 0, 0],
    [104, 0, 0],
    [103, 101, 101],
    [104, 100, 100],
    [105, 0, 0],
    [0; 3],
];

/// Lengths of [`START_SEQ`]. A symbol cannot start in C1 (zint's 64 makes
/// that start too expensive to choose).
const START_LEN: [u8; STATES] = [0, 1, 1, 3, 3, 1, 64];

/// Encodes `text` as a Code 128 symbol.
pub(super) fn encode(text: &str) -> Result<BarcodeSymbol, BarcodeError> {
    let source = iso_8859_1(text)
        .ok_or_else(|| BarcodeError::new("Invalid character in input (ISO/IEC 8859-1 only)"))?;
    if source.is_empty() {
        return Err(BarcodeError::new("No input data"));
    }
    if source.len() > C128_MAX {
        return Err(BarcodeError::new(format!(
            "Input length {} too long (maximum {C128_MAX})",
            source.len()
        )));
    }
    let priority = priority(&source);
    let (glyph_count, values) = set_values(&source, &priority);
    if glyph_count > C128_SYMBOL_MAX {
        return Err(BarcodeError::new(format!(
            "Input too long, requires {glyph_count} symbol characters (maximum {C128_SYMBOL_MAX})"
        )));
    }
    Ok(expand(&values))
}

/// Which Code Sets the data needs.
struct Usage {
    a: bool,
    b: bool,
    c: bool,
    extended: bool,
}

/// zint's data classification inside `code128()`.
fn classify(source: &[u8]) -> Usage {
    let mut usage = Usage {
        a: false,
        b: false,
        c: false,
        extended: false,
    };
    let mut previous_digit = false;
    for &ch in source {
        let mask = ch & 0x60;
        usage.extended |= ch & 0x80 != 0;
        usage.a |= mask == 0;
        usage.b |= mask == 0x60;
        let digit = ch.is_ascii_digit();
        usage.c |= previous_digit && digit;
        previous_digit = digit;
    }
    usage
}

/// zint's `c128_set_priority()`.
fn priority(source: &[u8]) -> Vec<u8> {
    let usage = classify(source);
    let mut priority = Vec::with_capacity(STATES - 1);
    push_base_priority(&mut priority, &usage);
    if usage.extended {
        push_extended_priority(&mut priority, &usage);
    }
    priority
}

fn push_base_priority(priority: &mut Vec<u8>, usage: &Usage) {
    if usage.c {
        priority.push(C0);
    }
    if usage.b || !usage.a {
        priority.push(B0);
    }
    if usage.a {
        priority.push(A0);
    }
}

fn push_extended_priority(priority: &mut Vec<u8>, usage: &Usage) {
    if usage.c {
        priority.push(C1);
    }
    if usage.b || !usage.a {
        priority.push(B1);
    }
    if usage.a {
        priority.push(A1);
    }
}

/// zint's `c128_set_values()`: minimal encoding by divide-and-conquer with
/// memoisation. Returns the glyph count and the chosen symbol characters.
fn set_values(source: &[u8], priority: &[u8]) -> (i32, Vec<u8>) {
    let length = source.len();
    let mut costs = vec![[0i32; STATES]; length];
    let mut modes = vec![[0u8; STATES]; length];
    cost(source, 0, 0, priority, &mut costs, &mut modes);
    if costs[0][0] > C128_SYMBOL_MAX {
        return (costs[0][0], Vec::new());
    }
    let mut values = Vec::new();
    let mut cset = 0u8;
    let mut index = 0usize;
    while index < length {
        let ch = source[index];
        let mode = modes[index][usize::from(cset)];
        let prior = cset;
        cset = mode & 0x0F;
        debug_assert!(cset != 0);
        if cset != prior {
            push_latch(&mut values, prior, cset);
        }
        if mode >= 0x30 {
            values.push(100 + (cset & 1));
            values.push(98);
        } else if mode >= 0x20 {
            values.push(100 + (cset & 1));
        } else if mode >= 0x10 {
            values.push(98);
        }
        if cset >= C0 {
            values.push((ch - b'0') * 10 + source[index + 1] - b'0');
            index += 1;
        } else if ch & 0x60 == 0 {
            values.push((ch & 0x7F) + 96 - 32);
        } else {
            values.push((ch & 0x7F) - 32);
        }
        index += 1;
    }
    debug_assert_eq!(i32::try_from(values.len()).unwrap_or(-1), costs[0][0]);
    (costs[0][0], values)
}

fn push_latch(values: &mut Vec<u8>, prior: u8, cset: u8) {
    if prior == 0 {
        debug_assert!(cset != C1);
        let length = usize::from(START_LEN[usize::from(cset)]);
        values.extend_from_slice(&START_SEQ[usize::from(cset)][..length]);
    } else {
        let length = usize::from(LATCH_LEN[usize::from(prior)][usize::from(cset)]);
        values.extend_from_slice(&LATCH_SEQ[usize::from(prior)][usize::from(cset)][..length]);
    }
}

/// zint's `c128_cost()` for a single character and prior code set.
fn cost(
    source: &[u8],
    index: usize,
    prior_cset: u8,
    priority: &[u8],
    costs: &mut [[i32; STATES]],
    modes: &mut [[u8; STATES]],
) -> i32 {
    let mut min_cost = 999_999i32;
    let mut min_mode = 0u8;
    for &cset in priority {
        let (candidate, mode) = if cset >= C0 {
            cost_c(source, index, prior_cset, cset, priority, costs, modes)
        } else {
            cost_ab_candidate(source, index, prior_cset, cset, priority, costs, modes)
        };
        if candidate < min_cost {
            min_cost = candidate;
            min_mode = mode;
        }
    }
    let slot = usize::from(prior_cset);
    costs[index][slot] = min_cost;
    modes[index][slot] = min_mode;
    min_cost
}

fn cost_c(
    source: &[u8],
    index: usize,
    prior_cset: u8,
    cset: u8,
    priority: &[u8],
    costs: &mut [[i32; STATES]],
    modes: &mut [[u8; STATES]],
) -> (i32, u8) {
    let next = source.get(index + 1).copied().unwrap_or(0);
    if !(source[index].is_ascii_digit() && next.is_ascii_digit()) {
        return (i32::MAX, 0);
    }
    let mut mode = prior_cset;
    let mut candidate = 1;
    if prior_cset != cset {
        candidate += latch_len(prior_cset, cset);
        mode = cset;
    }
    if index + 2 < source.len() {
        candidate += memo(source, index + 2, cset, priority, costs, modes);
    }
    (candidate, mode)
}

fn cost_ab_candidate(
    source: &[u8],
    index: usize,
    prior_cset: u8,
    cset: u8,
    priority: &[u8],
    costs: &mut [[i32; STATES]],
    modes: &mut [[u8; STATES]],
) -> (i32, u8) {
    let (mut candidate, mode) = cost_ab(cset, source[index]);
    if prior_cset != cset {
        candidate += latch_len(prior_cset, cset);
    }
    if index + 1 < source.len() {
        candidate += memo(source, index + 1, cset, priority, costs, modes);
    }
    (candidate, mode)
}

/// Returns the memoised cost, computing it on first use.
fn memo(
    source: &[u8],
    index: usize,
    cset: u8,
    priority: &[u8],
    costs: &mut [[i32; STATES]],
    modes: &mut [[u8; STATES]],
) -> i32 {
    let cached = costs[index][usize::from(cset)];
    if cached != 0 {
        return cached;
    }
    cost(source, index, cset, priority, costs, modes)
}

fn latch_len(prior_cset: u8, cset: u8) -> i32 {
    if prior_cset == 0 {
        i32::from(START_LEN[usize::from(cset)])
    } else {
        i32::from(LATCH_LEN[usize::from(prior_cset)][usize::from(cset)])
    }
}

/// zint's `c128_cost_ab()`: cost and mode bits for Code Sets A/B.
fn cost_ab(cset: u8, ch: u8) -> (i32, u8) {
    let mask = ch & 0x60;
    let a = cset & 1 != 0;
    let mut cost = 1;
    let mut mode = cset;
    if (a && mask == 0x60) || (!a && mask == 0) {
        cost += 1;
        mode |= 0x10;
    }
    let a0b0 = cset <= B0;
    if a0b0 == (ch >= 0x80) {
        cost += 1;
        mode |= 0x20;
    }
    (cost, mode)
}

/// zint's `c128_expand()`: computes the check digit and expands the widths.
fn expand(values: &[u8]) -> BarcodeSymbol {
    let mut widths = Vec::new();
    widths.extend_from_slice(&C128_TABLE[usize::from(values[0])]);
    let mut total_sum = i32::from(values[0]);
    for (index, value) in values.iter().enumerate().skip(1) {
        widths.extend_from_slice(&C128_TABLE[usize::from(*value)]);
        total_sum += i32::from(*value) * i32::try_from(index).unwrap_or(0);
    }
    total_sum %= 103;
    widths.extend_from_slice(&C128_TABLE[usize::try_from(total_sum).unwrap_or(0)]);
    widths.extend_from_slice(b"2331112");
    expand_widths(&widths)
}

/// zint's `expand()`: turns bar/space widths into one row of modules.
fn expand_widths(widths: &[u8]) -> BarcodeSymbol {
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
