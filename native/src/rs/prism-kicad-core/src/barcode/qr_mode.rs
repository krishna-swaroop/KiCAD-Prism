//! Port of zint 2.15.0 `backend/qr.c` mode segmentation and bit costing.
//!
//! This contains `qr_define_mode()` and its cost tables, `qr_in_numeric()`,
//! `qr_in_alpha()`, `qr_calc_binlen()`, `qr_mode_indicator()`,
//! `qr_mode_bits()`, `qr_cci_bits()` and `qr_terminator_bits()`.
//!
//! Copyright (C) 2008-2025 Robin Stuart and contributors.
//! SPDX-License-Identifier: BSD-3-Clause
//! The licence text is in `native/licenses/ZINT-BSD-3.txt`.
//!
//! The dynamic-programming segmentation is adapted from Project Nayuki's QR
//! Code generator library (MIT licence), as it is in zint.

pub(super) const QR_MICROQR_VERSION: u32 = 73;

const QR_MICROQR_MAX: u32 = 774;
const QR_NUM_MODES: usize = 4;

const MODE_TYPES: [u8; QR_NUM_MODES] = *b"NABK";

const STATE_VERSION: usize = 4;
const STATE_N_END: usize = 5;
const STATE_N_COST: usize = 6;
const STATE_A_END: usize = 7;
const STATE_A_COST: usize = 8;

const HEAD_COSTS: [[u32; QR_NUM_MODES]; 7] = [
    [84, 78, 72, 72],    // QR Code, versions 1-9
    [96, 90, 120, 84],   // QR Code, versions 10-26
    [108, 102, 120, 96], // QR Code, versions 27-40
    [18, 774, 774, 774], // Micro QR M1
    [30, 24, 774, 774],  // Micro QR M2
    [42, 36, 36, 30],    // Micro QR M3
    [54, 48, 48, 42],    // Micro QR M4
];

const MODE_INDICATORS: [[u8; QR_NUM_MODES]; 6] = [
    [1, 2, 4, 8], // QR Code
    [1, 2, 3, 4], // rMQR (unused)
    [0, 0, 0, 0], // Micro QR M1
    [0, 1, 0, 0], // M2
    [0, 1, 2, 3], // M3
    [0, 1, 2, 3], // M4
];

const CCI_BITS: [[u8; QR_NUM_MODES]; 7] = [
    [10, 9, 8, 8], // QR Code, versions 1-9
    [12, 11, 16, 10],
    [14, 13, 16, 12],
    [3, 0, 0, 0], // Micro QR M1
    [4, 3, 0, 0], // M2
    [5, 4, 4, 3], // M3
    [6, 5, 5, 4], // M4
];

/// Whether `glyph` is in zint's `QR_ALPHA` set (no GS1 extension).
pub(super) fn is_alpha(glyph: u32) -> bool {
    if glyph > 0x7F {
        return false;
    }
    matches!(
        glyph,
        0x20 | 0x24 | 0x25 | 0x2A | 0x2B | 0x2D | 0x2E | 0x2F | 0x3A
    ) || (0x30..=0x39).contains(&glyph)
        || (0x41..=0x5A).contains(&glyph)
}

pub(super) fn is_digit(glyph: u32) -> bool {
    (0x30..=0x39).contains(&glyph)
}

fn head_cost_row(version: u32) -> usize {
    if version < 10 {
        0
    } else if version < 27 {
        1
    } else if version < QR_MICROQR_VERSION {
        // rMQR, which this port does not support.
        1
    } else {
        3 + usize::try_from(version - QR_MICROQR_VERSION).unwrap_or(0)
    }
}

fn mode_index(mode: u8) -> usize {
    match mode {
        b'A' => 1,
        b'B' => 2,
        b'K' => 3,
        _ => 0,
    }
}

/// zint's `qr_mode_bits()`.
pub(super) fn mode_bits(version: u32) -> usize {
    if version < QR_MICROQR_VERSION {
        4
    } else {
        usize::try_from(version - QR_MICROQR_VERSION).unwrap_or(0)
    }
}

/// zint's `qr_mode_indicator()`.
pub(super) fn mode_indicator(version: u32, mode: u8) -> u8 {
    let index = mode_index(mode);
    let row = if version < QR_MICROQR_VERSION {
        0
    } else {
        2 + usize::try_from(version - QR_MICROQR_VERSION).unwrap_or(0)
    };
    MODE_INDICATORS[row][index]
}

/// zint's `qr_cci_bits()`.
pub(super) fn cci_bits(version: u32, mode: u8) -> usize {
    let index = mode_index(mode);
    let row = if version < 10 {
        0
    } else if version < 27 {
        1
    } else if version < QR_MICROQR_VERSION {
        2
    } else {
        3 + usize::try_from(version - QR_MICROQR_VERSION).unwrap_or(0)
    };
    usize::from(CCI_BITS[row][index])
}

/// zint's `qr_terminator_bits()`.
pub(super) fn terminator_bits(version: u32) -> usize {
    if version < QR_MICROQR_VERSION {
        4
    } else {
        3 + usize::try_from(version - QR_MICROQR_VERSION).unwrap_or(0) * 2
    }
}

/// zint's `qr_in_numeric()`: per-number cost and run end.
fn in_numeric(ddata: &[u32], in_posn: usize, end: &mut u32, cost: &mut u32) -> bool {
    if in_posn < *end as usize {
        return true;
    }
    let mut index = in_posn;
    while index < ddata.len() && index < in_posn + 3 && is_digit(ddata[index]) {
        index += 1;
    }
    let digits = index - in_posn;
    if digits == 0 {
        *end = 0;
        return false;
    }
    *end = u32::try_from(index).unwrap_or(0);
    *cost = match digits {
        1 => 24,
        2 => 21,
        _ => 20,
    };
    true
}

/// zint's `qr_in_alpha()` for the non-GS1 case: per-character cost and run end.
fn in_alpha(ddata: &[u32], in_posn: usize, end: &mut u32, cost: &mut u32) -> bool {
    let last = in_posn + 1 == ddata.len();
    if in_posn < *end as usize {
        *cost = if last { 36 } else { 33 };
        return true;
    }
    if !is_alpha(ddata[in_posn]) {
        *end = 0;
        return false;
    }
    let two_alphas = !last && is_alpha(ddata[in_posn + 1]);
    *end = u32::try_from(in_posn + if two_alphas { 2 } else { 1 }).unwrap_or(0);
    *cost = if two_alphas { 33 } else { 36 };
    true
}

/// zint's `qr_define_mode()`: returns the per-character mode indicator.
pub(super) fn define_mode(ddata: &[u32], version: u32) -> Vec<u8> {
    if ddata.is_empty() {
        return Vec::new();
    }
    let head = HEAD_COSTS[head_cost_row(version)];
    let mut state = [0u32; 11];
    state[STATE_VERSION] = version;
    state[..QR_NUM_MODES].copy_from_slice(&head);

    let mut char_modes = vec![[0u8; QR_NUM_MODES]; ddata.len()];
    let mut previous = head;
    for (index, modes) in char_modes.iter_mut().enumerate() {
        let mut current = fill_direct_costs(ddata, version, index, &previous, &mut state, modes);
        apply_switches(&state, &mut current, modes);
        previous = current;
    }

    let mut best = 0;
    for index in 1..QR_NUM_MODES {
        if previous[index] < previous[best] {
            best = index;
        }
    }
    trace_modes(char_modes, MODE_TYPES[best])
}

fn fill_direct_costs(
    ddata: &[u32],
    version: u32,
    index: usize,
    previous: &[u32; QR_NUM_MODES],
    state: &mut [u32; 11],
    char_modes: &mut [u8; QR_NUM_MODES],
) -> [u32; QR_NUM_MODES] {
    if ddata[index] > 0xFF {
        return multibyte_costs(version, previous, char_modes);
    }
    let mut current = [0u32; QR_NUM_MODES];
    fill_text_costs(
        ddata,
        version,
        index,
        previous,
        state,
        char_modes,
        &mut current,
    );
    current[2] = previous[2] + multibyte_cost(version, 48);
    char_modes[2] = b'B';
    current
}

/// Per-character costs for Numeric and Alphanumeric mode.
fn fill_text_costs(
    ddata: &[u32],
    version: u32,
    index: usize,
    previous: &[u32; QR_NUM_MODES],
    state: &mut [u32; 11],
    char_modes: &mut [u8; QR_NUM_MODES],
    current: &mut [u32; QR_NUM_MODES],
) {
    let mut numeric_end = state[STATE_N_END];
    let mut numeric_cost = state[STATE_N_COST];
    if in_numeric(ddata, index, &mut numeric_end, &mut numeric_cost) {
        current[0] = previous[0] + numeric_cost;
        char_modes[0] = b'N';
    }
    state[STATE_N_END] = numeric_end;
    state[STATE_N_COST] = numeric_cost;
    let mut alpha_end = state[STATE_A_END];
    let mut alpha_cost = state[STATE_A_COST];
    if in_alpha(ddata, index, &mut alpha_end, &mut alpha_cost) {
        current[1] = previous[1] + alphanumeric_cost(version, alpha_cost);
        char_modes[1] = b'A';
    }
    state[STATE_A_END] = alpha_end;
    state[STATE_A_COST] = alpha_cost;
}

fn multibyte_costs(
    version: u32,
    previous: &[u32; QR_NUM_MODES],
    char_modes: &mut [u8; QR_NUM_MODES],
) -> [u32; QR_NUM_MODES] {
    let mut current = [0u32; QR_NUM_MODES];
    current[2] = previous[2] + multibyte_cost(version, 96);
    char_modes[2] = b'B';
    current[3] = previous[3] + multibyte_cost(version, 78);
    char_modes[3] = b'K';
    current
}

/// Byte and Kanji are invalid in Micro QR M1 and M2.
fn multibyte_cost(version: u32, cost: u32) -> u32 {
    if version == QR_MICROQR_VERSION || version == QR_MICROQR_VERSION + 1 {
        QR_MICROQR_MAX
    } else {
        cost
    }
}

/// Alphanumeric is invalid in Micro QR M1.
fn alphanumeric_cost(version: u32, cost: u32) -> u32 {
    if version == QR_MICROQR_VERSION {
        QR_MICROQR_MAX
    } else {
        cost
    }
}

fn apply_switches(
    state: &[u32; 11],
    current: &mut [u32; QR_NUM_MODES],
    char_modes: &mut [u8; QR_NUM_MODES],
) {
    for to in 0..QR_NUM_MODES {
        for from in 0..QR_NUM_MODES {
            if to == from || char_modes[from] == 0 {
                continue;
            }
            let new_cost = current[from] + state[to];
            if char_modes[to] == 0 || new_cost < current[to] {
                current[to] = new_cost;
                char_modes[to] = MODE_TYPES[from];
            }
        }
    }
}

fn trace_modes(char_modes: Vec<[u8; QR_NUM_MODES]>, mut mode: u8) -> Vec<u8> {
    let mut modes = vec![0u8; char_modes.len()];
    for index in (0..char_modes.len()).rev() {
        let slot = mode_index(mode);
        mode = char_modes[index][slot];
        modes[index] = mode;
    }
    modes
}

/// zint's `qr_calc_binlen()`: re-segments for `version` and returns the bit
/// count together with the mode array.
pub(super) fn calc_binlen(version: u32, ddata: &[u32], eci: u32) -> (usize, Vec<u8>) {
    let mode = define_mode(ddata, version);
    let mut count = eci_bits(eci);
    let mut index = 0;
    while index < ddata.len() {
        let current = mode[index];
        let block_length = run_length(&mode, index);
        count += mode_bits(version) + cci_bits(version, current);
        count += data_bits(current, &ddata[index..index + block_length]);
        index += block_length;
    }
    (count, mode)
}

fn eci_bits(eci: u32) -> usize {
    if eci == 0 {
        0
    } else if eci <= 127 {
        12
    } else if eci <= 16383 {
        20
    } else {
        28
    }
}

fn run_length(mode: &[u8], start: usize) -> usize {
    let mut length = 1;
    while start + length < mode.len() && mode[start + length] == mode[start] {
        length += 1;
    }
    length
}

fn data_bits(mode: u8, values: &[u32]) -> usize {
    match mode {
        b'K' => values.len() * 13,
        b'B' => values
            .iter()
            .map(|value| if *value > 0xFF { 16 } else { 8 })
            .sum(),
        b'A' => {
            let half = values.len() / 2;
            if values.len().is_multiple_of(2) {
                half * 11
            } else {
                half * 11 + 6
            }
        }
        _ => numeric_bits(values.len()),
    }
}

fn numeric_bits(length: usize) -> usize {
    match length % 3 {
        0 => (length / 3) * 10,
        1 => ((length - 1) / 3) * 10 + 4,
        _ => ((length - 2) / 3) * 10 + 7,
    }
}
