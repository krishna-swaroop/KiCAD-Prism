//! Port of zint 2.15.0 `backend/dmatrix.c` Data Matrix encodation.
//!
//! This is the default minimal-encodation path (`dm_minimalenc()` and
//! `dm_define_mode()`), without GS1, structured append, reader initialisation,
//! macros, FAST_MODE or DMRE. The caller has already decided the ECI.
//!
//! Copyright (C) 2008-2025 Robin Stuart and contributors.
//! SPDX-License-Identifier: BSD-3-Clause
//! The licence text is in `native/licenses/ZINT-BSD-3.txt`.

use super::BarcodeError;
use super::dmatrix_tables::{
    DM_C40_SHIFT, DM_C40_VALUE, DM_TEXT_SHIFT, DM_TEXT_VALUE, codewords_remaining,
};

pub(super) const DM_ASCII: u8 = 1;
const DM_C40: u8 = 2;
const DM_TEXT: u8 = 3;
const DM_X12: u8 = 4;
const DM_EDIFACT: u8 = 5;
const DM_BASE256: u8 = 6;

const NUM_MODES: usize = 6;
const MAX_LENGTH: usize = 3116;
const MAX_CODEWORDS: usize = 1558;

/// State left over by the main loop for the end-of-data rules.
struct DmState {
    sp: usize,
    process_buffer: [i32; 8],
    process_p: usize,
    b256_start: usize,
    current_mode: u8,
}

/// One edge in the minimal-encodation graph.
#[derive(Clone, Copy, Default)]
struct DmEdge {
    mode: u8,
    end_mode: u8,
    len: u16,
    size: u16,
    bytes: u16,
    previous: usize,
}

/// The subset of a previous edge that `dm_new_Edge()` reads.
#[derive(Clone, Copy)]
struct Previous {
    index: usize,
    mode: u8,
    end_mode: u8,
    size: u16,
    bytes: u16,
}

impl Previous {
    fn of(edges: &[DmEdge], index: usize) -> Self {
        let edge = edges[index];
        Self {
            index,
            mode: edge.mode,
            end_mode: edge.end_mode,
            size: edge.size,
            bytes: edge.bytes,
        }
    }
}

/// Encodes `source` into zint's Data Matrix codeword stream (including ECI).
pub(super) fn build(source: &[u8], eci: u32) -> Result<Vec<u8>, BarcodeError> {
    if source.is_empty() {
        return Err(BarcodeError::new("No input data"));
    }
    if source.len() > MAX_LENGTH {
        return Err(BarcodeError::new(format!(
            "Input length {} too long (maximum {MAX_LENGTH})",
            source.len()
        )));
    }
    let mut target = Vec::new();
    append_eci(&mut target, eci);
    let state = minimal_enc(source, &mut target)?;
    finish(source, &mut target, state);
    Ok(target)
}

/// zint's Table 6 ECI designator encoding.
fn append_eci(target: &mut Vec<u8>, eci: u32) {
    if eci == 0 {
        return;
    }
    target.push(241);
    if eci <= 126 {
        target.push((eci + 1) as u8);
    } else if eci <= 16382 {
        target.push(((eci - 127) / 254 + 128) as u8);
        target.push(((eci - 127) % 254 + 1) as u8);
    } else {
        target.push(((eci - 16383) / 64516 + 192) as u8);
        target.push((((eci - 16383) / 254) % 254 + 1) as u8);
        target.push(((eci - 16383) % 254 + 1) as u8);
    }
}

/// zint's `dm_minimalenc()`. KiCad always encodes a single segment, so zint's
/// `last_seg` argument is always true and is not carried here.
fn minimal_enc(source: &[u8], target: &mut Vec<u8>) -> Result<DmState, BarcodeError> {
    let length = source.len();
    let modes = define_mode(source)?;
    let mut sp = 0usize;
    let mut process_buffer = [0i32; 8];
    let mut process_p = 0usize;
    let mut b256_start = 0usize;
    let mut current_mode = DM_ASCII;
    while sp < length {
        if modes[sp] != current_mode {
            finish_previous_mode(
                current_mode,
                source,
                sp,
                &mut process_buffer,
                &mut process_p,
                target,
                &mut b256_start,
            );
            switch_mode(modes[sp], target, &mut b256_start);
        }
        current_mode = modes[sp];
        match current_mode {
            DM_ASCII => sp = emit_ascii(source, sp, target),
            DM_C40 | DM_TEXT => {
                emit_c40text(
                    current_mode,
                    source,
                    sp,
                    &mut process_buffer,
                    &mut process_p,
                    target,
                );
                sp += 1;
            }
            DM_X12 => {
                emit_x12(source, sp, &mut process_buffer, &mut process_p, target);
                sp += 1;
            }
            DM_EDIFACT => {
                emit_edifact(source, sp, &mut process_buffer, &mut process_p, target);
                sp += 1;
            }
            _ => {
                target.push(source[sp]);
                sp += 1;
            }
        }
        if target.len() > MAX_CODEWORDS {
            return Err(BarcodeError::new(
                "Input too long, requires too many codewords (maximum 1558)",
            ));
        }
    }
    Ok(DmState {
        sp,
        process_buffer,
        process_p,
        b256_start,
        current_mode,
    })
}

/// zint's mode-switch epilogue, which discards buffers and finalises Base 256.
fn finish_previous_mode(
    current_mode: u8,
    source: &[u8],
    sp: usize,
    process_buffer: &mut [i32; 8],
    process_p: &mut usize,
    target: &mut Vec<u8>,
    b256_start: &mut usize,
) {
    match current_mode {
        DM_C40 | DM_TEXT | DM_X12 => {
            *process_p = 0;
            target.push(254);
        }
        DM_EDIFACT => {
            let last_ascii = last_ascii(source, sp);
            if last_ascii == 0 {
                process_buffer[*process_p] = 31;
                *process_p += 1;
            } else {
                let symbols_left =
                    codewords_remaining(target.len() as i32 + last_ascii, *process_p as i32);
                if symbols_left > 2 - last_ascii {
                    process_buffer[*process_p] = 31;
                    *process_p += 1;
                }
            }
            *process_p = edi_buffer_xfer(process_buffer, *process_p, target, true);
        }
        DM_BASE256 => {
            update_b256_field_length(target, *b256_start);
            randomise_b256(target, *b256_start);
        }
        _ => {}
    }
}

/// zint's `dm_switch_mode()`.
fn switch_mode(next_mode: u8, target: &mut Vec<u8>, b256_start: &mut usize) {
    match next_mode {
        DM_C40 => target.push(230),
        DM_TEXT => target.push(239),
        DM_X12 => target.push(238),
        DM_EDIFACT => target.push(240),
        DM_BASE256 => {
            target.push(231);
            *b256_start = target.len();
            target.push(0);
        }
        _ => {}
    }
}

/// zint's ASCII encodation for one character (or two digits).
fn emit_ascii(source: &[u8], sp: usize, target: &mut Vec<u8>) -> usize {
    if two_digits(source, sp) {
        target.push(10 * (source[sp] - b'0') + (source[sp + 1] - b'0') + 130);
        sp + 2
    } else if source[sp] & 0x80 != 0 {
        target.push(235);
        target.push((source[sp] - 128) + 1);
        sp + 1
    } else {
        target.push(source[sp] + 1);
        sp + 1
    }
}

/// zint's C40/TEXT encodation for one character.
fn emit_c40text(
    current_mode: u8,
    source: &[u8],
    sp: usize,
    process_buffer: &mut [i32; 8],
    process_p: &mut usize,
    target: &mut Vec<u8>,
) {
    let (shift_table, value_table) = if current_mode == DM_C40 {
        (&DM_C40_SHIFT, &DM_C40_VALUE)
    } else {
        (&DM_TEXT_SHIFT, &DM_TEXT_VALUE)
    };
    let (shift_set, value) = if source[sp] & 0x80 != 0 {
        process_buffer[*process_p] = 1;
        *process_p += 1;
        process_buffer[*process_p] = 30;
        *process_p += 1;
        let index = usize::from(source[sp] - 128);
        (shift_table[index], value_table[index])
    } else {
        let index = usize::from(source[sp]);
        (shift_table[index], value_table[index])
    };
    if shift_set != 0 {
        process_buffer[*process_p] = i32::from(shift_set - 1);
        *process_p += 1;
    }
    process_buffer[*process_p] = i32::from(value);
    *process_p += 1;
    if *process_p >= 3 {
        *process_p = ctx_buffer_xfer(process_buffer, *process_p, target);
    }
}

/// zint's X12 encodation for one character.
fn emit_x12(
    source: &[u8],
    sp: usize,
    process_buffer: &mut [i32; 8],
    process_p: &mut usize,
    target: &mut Vec<u8>,
) {
    let ch = source[sp];
    let value = if ch.is_ascii_digit() {
        i32::from(ch - b'0') + 4
    } else if ch.is_ascii_uppercase() {
        i32::from(ch - b'A') + 14
    } else {
        posn(b"\r*> ", ch)
    };
    process_buffer[*process_p] = value;
    *process_p += 1;
    if *process_p >= 3 {
        *process_p = ctx_buffer_xfer(process_buffer, *process_p, target);
    }
}

/// zint's EDIFACT encodation for one character.
fn emit_edifact(
    source: &[u8],
    sp: usize,
    process_buffer: &mut [i32; 8],
    process_p: &mut usize,
    target: &mut Vec<u8>,
) {
    let mut value = i32::from(source[sp]);
    if value >= 64 {
        value -= 64;
    }
    process_buffer[*process_p] = value;
    *process_p += 1;
    if *process_p >= 4 {
        *process_p = edi_buffer_xfer(process_buffer, *process_p, target, false);
    }
}

/// zint's `dm_encode()` end-of-data handling.
fn finish(source: &[u8], target: &mut Vec<u8>, state: DmState) {
    let symbols_left = codewords_remaining(target.len() as i32, state.process_p as i32);
    match state.current_mode {
        DM_C40 | DM_TEXT => finish_c40text(source, target, &state, symbols_left),
        DM_X12 => finish_x12(source, target, &state, symbols_left),
        DM_EDIFACT => finish_edifact(source, target, &state, symbols_left),
        DM_BASE256 => finish_base256(target, &state, symbols_left),
        _ => {}
    }
}

fn finish_c40text(source: &[u8], target: &mut Vec<u8>, state: &DmState, symbols_left: i32) {
    let length = source.len();
    let mut process_p = state.process_p;
    let mut buffer = state.process_buffer;
    if process_p == 0 {
        if symbols_left > 0 {
            target.push(254);
        }
    } else if process_p == 2 && symbols_left == 2 {
        buffer[process_p] = 0;
        process_p += 1;
        let _ = ctx_buffer_xfer(&mut buffer, process_p, target);
    } else if process_p == 1
        && symbols_left <= 2
        && is_c40text(state.current_mode, source[length - 1])
    {
        if symbols_left > 1 {
            target.push(254);
        }
        target.push(source[length - 1] + 1);
    } else {
        backtrack_c40text(source, target, state);
    }
}

/// Backtracks to the last complete C40/TEXT triplet, then finishes in ASCII.
fn backtrack_c40text(source: &[u8], target: &mut Vec<u8>, state: &DmState) {
    let length = source.len();
    let mut sp = state.sp;
    let mut remaining = state.process_p as i32;
    let mut total_cnt = 0i32;
    while sp > 0 && remaining % 3 != 0 {
        sp -= 1;
        let cnt = c40text_cnt(state.current_mode, source[sp]);
        total_cnt += cnt;
        remaining -= cnt;
    }
    let remove = usize::try_from((total_cnt / 3) * 2).unwrap_or(0);
    target.truncate(target.len() - remove);
    target.push(254);
    while sp < length {
        if two_digits(source, sp) {
            target.push(10 * (source[sp] - b'0') + (source[sp + 1] - b'0') + 130);
            sp += 2;
        } else {
            sp = emit_ascii_unchecked(source, sp, target);
        }
    }
}

fn emit_ascii_unchecked(source: &[u8], sp: usize, target: &mut Vec<u8>) -> usize {
    if source[sp] & 0x80 != 0 {
        target.push(235);
        target.push((source[sp] - 128) + 1);
    } else {
        target.push(source[sp] + 1);
    }
    sp + 1
}

fn finish_x12(source: &[u8], target: &mut Vec<u8>, state: &DmState, symbols_left: i32) {
    let length = source.len();
    if symbols_left == 1 && state.process_p == 1 {
        target.push(source[length - 1] + 1);
        return;
    }
    if symbols_left > 0 {
        target.push(254);
    }
    if state.process_p == 1 {
        target.push(source[length - 1] + 1);
    } else if state.process_p == 2 {
        target.push(source[length - 2] + 1);
        target.push(source[length - 1] + 1);
    }
}

fn finish_edifact(source: &[u8], target: &mut Vec<u8>, state: &DmState, symbols_left: i32) {
    let length = source.len();
    let process_p = state.process_p;
    if symbols_left <= 2 && process_p as i32 <= symbols_left {
        if process_p == 1 {
            target.push(source[length - 1] + 1);
        } else if process_p == 2 {
            target.push(source[length - 2] + 1);
            target.push(source[length - 1] + 1);
        }
    } else {
        let mut buffer = state.process_buffer;
        let mut count = process_p;
        if count <= 3 {
            buffer[count] = 31;
            count += 1;
        }
        let _ = edi_buffer_xfer(&mut buffer, count, target, true);
    }
}

fn finish_base256(target: &mut Vec<u8>, state: &DmState, symbols_left: i32) {
    if symbols_left > 0 {
        update_b256_field_length(target, state.b256_start);
    }
    randomise_b256(target, state.b256_start);
}

fn randomise_b256(target: &mut [u8], b256_start: usize) {
    for (index, value) in target.iter_mut().enumerate().skip(b256_start) {
        let prn = ((149 * (index + 1)) % 255) + 1;
        *value = value.wrapping_add(prn as u8);
    }
}

/// zint's `dm_update_b256_field_length()`.
fn update_b256_field_length(target: &mut Vec<u8>, b256_start: usize) {
    let count = target.len() - (b256_start + 1);
    if count <= 249 {
        target[b256_start] = count as u8;
    } else {
        target.insert(b256_start + 1, (count % 250) as u8);
        target[b256_start] = (249 + (count / 250)) as u8;
    }
}

/// zint's `dm_ctx_buffer_xfer()`.
fn ctx_buffer_xfer(process_buffer: &mut [i32; 8], process_p: usize, target: &mut Vec<u8>) -> usize {
    let process_e = (process_p / 3) * 3;
    let mut index = 0;
    while index < process_e {
        let value = 1600 * process_buffer[index]
            + 40 * process_buffer[index + 1]
            + process_buffer[index + 2]
            + 1;
        target.push((value >> 8) as u8);
        target.push((value & 0xFF) as u8);
        index += 3;
    }
    let remaining = process_p - process_e;
    if remaining != 0 {
        process_buffer.copy_within(process_e..process_e + remaining, 0);
    }
    remaining
}

/// zint's `dm_edi_buffer_xfer()`.
fn edi_buffer_xfer(
    process_buffer: &mut [i32; 8],
    process_p: usize,
    target: &mut Vec<u8>,
    empty: bool,
) -> usize {
    let process_e = (process_p / 4) * 4;
    let mut index = 0;
    while index < process_e {
        target
            .push(((process_buffer[index] << 2) | ((process_buffer[index + 1] & 0x30) >> 4)) as u8);
        target.push(
            (((process_buffer[index + 1] & 0x0F) << 4) | ((process_buffer[index + 2] & 0x3C) >> 2))
                as u8,
        );
        target.push((((process_buffer[index + 2] & 0x03) << 6) | process_buffer[index + 3]) as u8);
        index += 4;
    }
    let mut remaining = process_p - process_e;
    if remaining != 0 {
        process_buffer.copy_within(process_e..process_e + remaining, 0);
        if empty {
            match remaining {
                3 => {
                    target
                        .push(((process_buffer[0] << 2) | ((process_buffer[1] & 0x30) >> 4)) as u8);
                    target.push(
                        (((process_buffer[1] & 0x0F) << 4) | ((process_buffer[2] & 0x3C) >> 2))
                            as u8,
                    );
                    target.push(((process_buffer[2] & 0x03) << 6) as u8);
                }
                2 => {
                    target
                        .push(((process_buffer[0] << 2) | ((process_buffer[1] & 0x30) >> 4)) as u8);
                    target.push(((process_buffer[1] & 0x0F) << 4) as u8);
                }
                _ => target.push((process_buffer[0] << 2) as u8),
            }
            remaining = 0;
        }
    }
    remaining
}

/// zint's `dm_last_ascii()`.
fn last_ascii(source: &[u8], from: usize) -> i32 {
    let length = source.len();
    if from >= length || length - from > 4 {
        return 0;
    }
    match length - from {
        1 => last_ascii_1(source[from]),
        2 => last_ascii_2(source[from], source[from + 1]),
        3 => last_ascii_3(source[from], source[from + 1], source[from + 2]),
        _ => last_ascii_4(
            source[from],
            source[from + 1],
            source[from + 2],
            source[from + 3],
        ),
    }
}

fn last_ascii_1(first: u8) -> i32 {
    i32::from(first & 0x80 == 0)
}

fn last_ascii_2(first: u8, second: u8) -> i32 {
    if first & 0x80 != 0 || second & 0x80 != 0 {
        0
    } else if is_digit(first) && is_digit(second) {
        1
    } else {
        2
    }
}

fn last_ascii_3(first: u8, second: u8, third: u8) -> i32 {
    let leading_pair = is_digit(first) && is_digit(second) && third & 0x80 == 0;
    let trailing_pair = is_digit(second) && is_digit(third) && first & 0x80 == 0;
    if leading_pair || trailing_pair { 2 } else { 0 }
}

fn last_ascii_4(first: u8, second: u8, third: u8, fourth: u8) -> i32 {
    if is_digit(first) && is_digit(second) && is_digit(third) && is_digit(fourth) {
        2
    } else {
        0
    }
}

/// zint's `dm_getEndMode()`.
fn get_end_mode(source: &[u8], mode: u8, from: usize, len: usize, size: i32) -> u8 {
    if mode == DM_EDIFACT {
        if len < 4 {
            return DM_ASCII;
        }
        let last_ascii = last_ascii(source, from + len);
        if last_ascii != 0 {
            let symbols_left = codewords_remaining(size + last_ascii, 0);
            if symbols_left <= 2 - last_ascii {
                return DM_ASCII;
            }
        }
    }
    mode
}

/// zint's `dm_getNumberOfC40Words()`: returns `(codewords, characters)`.
fn number_of_c40_words(source: &[u8], from: usize, mode: u8) -> (i32, usize) {
    let length = source.len();
    let mut thirds = 0i32;
    for (index, &ci) in source.iter().enumerate().skip(from) {
        if is_c40text(mode, ci) {
            thirds += 1;
        } else if ci & 0x80 == 0 {
            thirds += 2;
        } else if is_c40text(mode, ci & 0x7F) {
            thirds += 3;
        } else {
            thirds += 4;
        }
        let remainder = thirds % 3;
        if remainder == 0 || (remainder == 2 && index + 1 == length) {
            return (((thirds + 2) / 3) * 2, index - from + 1);
        }
    }
    (0, 0)
}

/// zint's `dm_new_Edge()`.
fn new_edge(
    source: &[u8],
    mode: u8,
    from: usize,
    len: usize,
    previous: Option<Previous>,
    cwds: i32,
) -> DmEdge {
    let mut edge = DmEdge {
        mode,
        end_mode: mode,
        len: len as u16,
        ..Default::default()
    };
    let (previous_mode, size) = match previous {
        Some(previous) => {
            edge.previous = previous.index;
            (previous.end_mode, i32::from(previous.size))
        }
        None => (DM_ASCII, 0),
    };
    let size = match mode {
        DM_ASCII => size + ascii_cost(source[from], previous_mode),
        DM_BASE256 => {
            let (cost, bytes) = base256_cost(previous_mode, previous);
            edge.bytes = bytes;
            size + cost
        }
        DM_C40 | DM_TEXT => size + c40_cost(source, from, len, mode, previous_mode, size, cwds),
        DM_X12 => size + x12_cost(source, from, len, previous_mode, size),
        _ => {
            let (cost, end_mode) = edifact_cost(source, from, len, previous_mode, size);
            edge.end_mode = end_mode;
            size + cost
        }
    };
    edge.size = size as u16;
    edge
}

fn ascii_cost(ch: u8, previous_mode: u8) -> i32 {
    let mut cost = 1;
    if ch & 0x80 != 0 {
        cost += 1;
    }
    if previous_mode != DM_ASCII && previous_mode != DM_BASE256 {
        cost += 1;
    }
    cost
}

fn base256_cost(previous_mode: u8, previous: Option<Previous>) -> (i32, u16) {
    let mut cost = 1;
    if previous_mode != DM_BASE256 {
        cost += 2;
        if previous_mode != DM_ASCII {
            cost += 1;
        }
        (cost, 1)
    } else {
        let bytes = previous.map(|previous| previous.bytes).unwrap_or(0) + 1;
        if bytes == 250 {
            cost += 1;
        }
        (cost, bytes)
    }
}

fn c40_cost(
    source: &[u8],
    from: usize,
    len: usize,
    mode: u8,
    previous_mode: u8,
    base: i32,
    cwds: i32,
) -> i32 {
    let mut cost = cwds;
    if previous_mode != mode {
        cost += 1;
        if previous_mode != DM_ASCII && previous_mode != DM_BASE256 {
            cost += 1;
        }
    }
    if from + len + 2 >= source.len() {
        let last_ascii = last_ascii(source, from + len);
        if codewords_remaining(base + cost + last_ascii, 0) > 0 {
            cost += 1;
        }
    }
    cost
}

fn x12_cost(source: &[u8], from: usize, len: usize, previous_mode: u8, base: i32) -> i32 {
    let mut cost = 2;
    if previous_mode != DM_X12 {
        cost += 1;
        if previous_mode != DM_ASCII && previous_mode != DM_BASE256 {
            cost += 1;
        }
    }
    if from + len + 2 >= source.len() {
        let last_ascii = last_ascii(source, from + len);
        if last_ascii == 2 || codewords_remaining(base + cost + last_ascii, 0) > 0 {
            cost += 1;
        }
    }
    cost
}

fn edifact_cost(source: &[u8], from: usize, len: usize, previous_mode: u8, base: i32) -> (i32, u8) {
    let mut cost = 3;
    if previous_mode != DM_EDIFACT {
        cost += 1;
        if previous_mode != DM_ASCII && previous_mode != DM_BASE256 {
            cost += 1;
        }
    }
    let end_mode = get_end_mode(source, DM_EDIFACT, from, len, base + cost);
    (cost, end_mode)
}

/// zint's `dm_addEdge()`.
fn add_edge(
    source: &[u8],
    edges: &mut [DmEdge],
    mode: u8,
    from: usize,
    len: usize,
    previous: Option<Previous>,
    cwds: i32,
) {
    let edge = new_edge(source, mode, from, len, previous, cwds);
    let vertex = from + len;
    let index = vertex * NUM_MODES + usize::from(edge.end_mode) - 1;
    if edges[index].mode == 0 || edges[index].size > edge.size {
        edges[index] = edge;
    }
}

/// zint's `dm_addEdges()`.
fn add_edges(source: &[u8], edges: &mut [DmEdge], from: usize, previous: Option<Previous>) {
    if add_latch_edges(source, edges, from, previous) {
        add_edifact_edges(source, edges, from, previous);
    }
}

/// Returns false when zint's early ASCII return applies.
fn add_latch_edges(
    source: &[u8],
    edges: &mut [DmEdge],
    from: usize,
    previous: Option<Previous>,
) -> bool {
    let length = source.len();
    if previous.is_some_and(|previous| previous.end_mode == DM_EDIFACT) {
        return true;
    }
    if is_digit(source[from]) && from + 1 < length && is_digit(source[from + 1]) {
        add_edge(source, edges, DM_ASCII, from, 2, previous, 0);
        if previous.is_some_and(|previous| previous.mode == DM_ASCII) {
            return false;
        }
    } else {
        add_edge(source, edges, DM_ASCII, from, 1, previous, 0);
    }
    for mode in [DM_C40, DM_TEXT] {
        let (cwds, len) = number_of_c40_words(source, from, mode);
        if cwds != 0 {
            add_edge(source, edges, mode, from, len, previous, cwds);
        }
    }
    if starts_x12(source, from) {
        add_edge(source, edges, DM_X12, from, 3, previous, 0);
    }
    add_edge(source, edges, DM_BASE256, from, 1, previous, 0);
    true
}

fn starts_x12(source: &[u8], from: usize) -> bool {
    from + 2 < source.len()
        && is_x12(source[from])
        && is_x12(source[from + 1])
        && is_x12(source[from + 2])
}

fn add_edifact_edges(source: &[u8], edges: &mut [DmEdge], from: usize, previous: Option<Previous>) {
    let length = source.len();
    if !is_edifact(source[from]) {
        return;
    }
    let mut count = 1;
    let mut position = from + 1;
    while count < 4 && position < length && is_edifact(source[position]) {
        add_edge(source, edges, DM_EDIFACT, from, count + 1, previous, 0);
        count += 1;
        position += 1;
    }
}

/// zint's `dm_define_mode()`: the minimal-encodation graph search.
fn define_mode(source: &[u8]) -> Result<Vec<u8>, BarcodeError> {
    let edges = build_edges(source);
    let length = source.len();
    let base = length * NUM_MODES;
    let minimal = select_minimal(&edges[base..])
        .ok_or_else(|| BarcodeError::new("No minimal encoding found"))?;
    Ok(trace_modes(&edges, base + minimal, length))
}

fn build_edges(source: &[u8]) -> Vec<DmEdge> {
    let length = source.len();
    let mut edges = vec![DmEdge::default(); (length + 1) * NUM_MODES];
    add_edges(source, &mut edges, 0, None);
    for index in 1..length {
        for mode in 0..NUM_MODES {
            let edge_index = index * NUM_MODES + mode;
            if edges[edge_index].mode != 0 {
                let previous = Previous::of(&edges, edge_index);
                add_edges(source, &mut edges, index, Some(previous));
            }
        }
    }
    edges
}

fn select_minimal(edges: &[DmEdge]) -> Option<usize> {
    let mut minimal = None;
    let mut minimal_size = i32::MAX;
    for (mode, edge) in edges.iter().enumerate() {
        if edge.mode != 0 && i32::from(edge.size) < minimal_size {
            minimal_size = i32::from(edge.size);
            minimal = Some(mode);
        }
    }
    minimal
}

fn trace_modes(edges: &[DmEdge], start: usize, length: usize) -> Vec<u8> {
    let mut modes = vec![0u8; length];
    let mut edge_index = start;
    let mut mode_len = 0usize;
    let mut mode_end = length;
    while edge_index != 0 {
        let edge = edges[edge_index];
        let current_mode = edge.mode;
        mode_len += usize::from(edge.len);
        let previous = edge.previous;
        if previous == 0 || edges[previous].mode != current_mode {
            for slot in &mut modes[mode_end - mode_len..mode_end] {
                *slot = current_mode;
            }
            mode_end -= mode_len;
            mode_len = 0;
        }
        edge_index = previous;
    }
    debug_assert_eq!(mode_end, 0);
    modes
}

fn is_digit(ch: u8) -> bool {
    ch.is_ascii_digit()
}

/// zint's `dm_isc40()`.
fn is_c40(ch: u8) -> bool {
    if ch <= b'9' {
        ch >= b'0' || ch == b' '
    } else {
        ch.is_ascii_uppercase()
    }
}

/// zint's `dm_istext()`.
fn is_text(ch: u8) -> bool {
    if ch <= b'9' {
        ch >= b'0' || ch == b' '
    } else {
        ch.is_ascii_lowercase()
    }
}

fn is_c40text(mode: u8, ch: u8) -> bool {
    if mode == DM_C40 {
        is_c40(ch)
    } else {
        is_text(ch)
    }
}

/// zint's `dm_isX12()`.
fn is_x12(ch: u8) -> bool {
    is_c40(ch) || ch == 13 || ch == b'*' || ch == b'>'
}

/// zint's `dm_isedifact()`.
fn is_edifact(ch: u8) -> bool {
    (b' '..=b'^').contains(&ch)
}

/// Position of `ch` in `set`, or -1 when absent.
fn posn(set: &[u8], ch: u8) -> i32 {
    set.iter()
        .position(|value| *value == ch)
        .map_or(-1, |position| position as i32)
}

/// zint's `dm_c40text_cnt()`.
fn c40text_cnt(current_mode: u8, mut input: u8) -> i32 {
    let mut count = 1;
    if input & 0x80 != 0 {
        count += 2;
        input -= 128;
    }
    if (current_mode == DM_C40 && DM_C40_SHIFT[usize::from(input)] != 0)
        || (current_mode == DM_TEXT && DM_TEXT_SHIFT[usize::from(input)] != 0)
    {
        count += 1;
    }
    count
}

fn two_digits(source: &[u8], position: usize) -> bool {
    position + 1 < source.len() && is_digit(source[position]) && is_digit(source[position + 1])
}
