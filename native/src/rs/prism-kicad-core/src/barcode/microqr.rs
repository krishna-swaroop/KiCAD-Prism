//! Port of zint 2.15.0 `backend/qr.c` Micro QR Code encoder (`microqr()`).
//!
//! Copyright (C) 2008-2025 Robin Stuart and contributors.
//! SPDX-License-Identifier: BSD-3-Clause
//! The licence text is in `native/licenses/ZINT-BSD-3.txt`.

use super::qr::build_binary;
use super::qr_grid::place_finder;
use super::qr_mode::{QR_MICROQR_VERSION, calc_binlen, define_mode, is_alpha, is_digit};
use super::qr_tables::{MICROQR_DATA, MICROQR_SIZES, QR_ANNEX_C1};
use super::qr_text::{micro_qr_data, symbol_from_grid};
use super::reedsol::RsEncoder;
use super::{BarcodeEcc, BarcodeError, BarcodeSymbol};

/// Encodes `text` as a Micro QR Code symbol.
pub(super) fn encode(ecc: BarcodeEcc, text: &str) -> Result<BarcodeSymbol, BarcodeError> {
    if text.len() > 35 {
        return Err(BarcodeError::new(format!(
            "Input length {} too long (maximum 35)",
            text.len()
        )));
    }
    if ecc == BarcodeEcc::H {
        return Err(BarcodeError::new("Error correction level H not available"));
    }
    let ecc_level = ecc.zint_level();
    let ddata = micro_qr_data(text)?;
    let version = select_version(ecc_level, &ddata)?;
    let mode = define_mode(&ddata, QR_MICROQR_VERSION + version as u32);
    let buffer = build_binary(QR_MICROQR_VERSION as usize + version, &mode, &ddata, 0);
    let final_bits = microqr_end(buffer, ecc_level, version);
    let size = usize::from(MICROQR_SIZES[version]);
    let mut grid = vec![0u8; size * size];
    setup_grid(&mut grid, size);
    populate_grid(&mut grid, size, &final_bits);
    let bitmask = apply_bitmask(&mut grid, size);
    add_format_info(&mut grid, size, version, ecc_level, bitmask);
    Ok(symbol_from_grid(&grid, size))
}

fn select_version(ecc_level: usize, ddata: &[u32]) -> Result<usize, BarcodeError> {
    let mut valid = [true; 4];
    mark_valid_versions(&mut valid, ddata, ecc_level);
    let mut counts = [129usize; 4];
    for (version, count) in counts.iter_mut().enumerate() {
        if valid[version] {
            *count = calc_binlen(QR_MICROQR_VERSION + version as u32, ddata, 0).0;
        }
    }
    if counts[3] > usize::from(MICROQR_DATA[ecc_level][3][0]) {
        return Err(BarcodeError::new(format!(
            "Input too long for Version M4, requires {} codewords (maximum {})",
            counts[3].div_ceil(8),
            MICROQR_DATA[ecc_level][3][1]
        )));
    }
    for version in 0..3 {
        if counts[version] > usize::from(MICROQR_DATA[ecc_level][version][0]) {
            valid[version] = false;
        }
    }
    let mut selected = 3;
    for version in (0..3).rev() {
        if valid[version] {
            selected = version;
        }
    }
    Ok(selected)
}

fn mark_valid_versions(valid: &mut [bool; 4], ddata: &[u32], ecc_level: usize) {
    let mut alpha_used = false;
    let mut byte_or_kanji_used = false;
    for value in ddata {
        if !is_digit(*value) {
            if is_alpha(*value) {
                alpha_used = true;
            } else {
                byte_or_kanji_used = true;
            }
        }
    }
    if byte_or_kanji_used {
        valid[0] = false;
        valid[1] = false;
    } else if alpha_used {
        valid[0] = false;
    }
    if ecc_level == 2 {
        valid[0] = false;
        valid[1] = false;
        valid[2] = false;
    } else if ecc_level == 1 {
        valid[0] = false;
    }
}

fn microqr_end(
    mut buffer: super::qr::BitBuffer,
    ecc_level: usize,
    version: usize,
) -> super::qr::BitBuffer {
    let terminator = super::qr_mode::terminator_bits(QR_MICROQR_VERSION + version as u32);
    let bits_total = usize::from(MICROQR_DATA[ecc_level][version][0]);
    let data_codewords = usize::from(MICROQR_DATA[ecc_level][version][1]);
    let ecc_codewords = usize::from(MICROQR_DATA[ecc_level][version][2]);
    let bits_end = if version == 0 || version == 2 { 4 } else { 8 };
    let mut bits_left = bits_total as i32 - buffer.len() as i32;
    append_terminator(&mut buffer, &mut bits_left, terminator);
    append_last_nibble(&mut buffer, &mut bits_left, bits_end);
    if bits_left > 0 {
        append_padding(&mut buffer, bits_left, bits_end);
    }
    debug_assert_eq!(buffer.len(), bits_total);
    let data = pack_data(&buffer, data_codewords, bits_end);
    let encoder = RsEncoder::new(ecc_codewords);
    for codeword in encoder.encode(&data) {
        buffer.append(u32::from(codeword), 8);
    }
    buffer
}

fn append_terminator(buffer: &mut super::qr::BitBuffer, bits_left: &mut i32, terminator: usize) {
    if *bits_left <= terminator as i32 {
        if *bits_left > 0 {
            buffer.append(0, *bits_left as usize);
        }
        *bits_left = 0;
    } else {
        buffer.append(0, terminator);
        *bits_left -= terminator as i32;
    }
}

fn append_last_nibble(buffer: &mut super::qr::BitBuffer, bits_left: &mut i32, bits_end: usize) {
    if bits_end == 4 && *bits_left > 0 && *bits_left <= 4 {
        buffer.append(0, *bits_left as usize);
        *bits_left = 0;
    }
}

fn append_padding(buffer: &mut super::qr::BitBuffer, mut bits_left: i32, bits_end: usize) {
    pad_to_byte(buffer, &mut bits_left);
    if bits_end == 4 && bits_left > 4 {
        bits_left -= 4;
    }
    for index in 0..bits_left / 8 {
        buffer.append(if index & 1 == 1 { 0x11 } else { 0xEC }, 8);
    }
    if bits_end == 4 {
        buffer.append(0, 4);
    }
}

fn pad_to_byte(buffer: &mut super::qr::BitBuffer, bits_left: &mut i32) {
    let remainder = 8 - (buffer.len() % 8);
    if remainder != 8 {
        buffer.append(0, remainder);
        *bits_left -= remainder as i32;
    }
}

fn pack_data(buffer: &super::qr::BitBuffer, data_codewords: usize, bits_end: usize) -> Vec<u8> {
    let mut data = vec![0u8; data_codewords];
    for (index, codeword) in data.iter_mut().enumerate() {
        let bits = if index + 1 == data_codewords {
            bits_end
        } else {
            8
        };
        for offset in 0..bits {
            if buffer.get(index * 8 + offset) {
                *codeword |= 0x80 >> offset;
            }
        }
    }
    data
}

fn setup_grid(grid: &mut [u8], size: usize) {
    let mut toggle = true;
    for index in 0..size {
        let cell = if toggle { 0x21 } else { 0x20 };
        grid[index] = cell;
        grid[index * size] = cell;
        toggle = !toggle;
    }
    place_finder(grid, size, 0, 0);
    for index in 0..7 {
        grid[7 * size + index] = 0x10;
        grid[index * size + 7] = 0x10;
    }
    grid[7 * size + 7] = 0x10;
    for index in 0..8 {
        grid[8 * size + index] |= 0x20;
        grid[index * size + 8] |= 0x20;
    }
    grid[8 * size + 8] |= 0x14;
}

fn populate_grid(grid: &mut [u8], size: usize, bits: &super::qr::BitBuffer) {
    let total = bits.len();
    let mut direction_up = true;
    let mut pair = 0usize;
    let mut y = size as isize - 1;
    let mut index = 0usize;
    loop {
        let offset = pair * 2;
        if offset > size - 2 {
            break;
        }
        let x = (size - 2) - offset;
        if grid[y as usize * size + x + 1] & 0xf0 == 0 {
            grid[y as usize * size + x + 1] = u8::from(bits.get(index));
            index += 1;
        }
        if index < total && grid[y as usize * size + x] & 0xf0 == 0 {
            grid[y as usize * size + x] = u8::from(bits.get(index));
            index += 1;
        }
        if direction_up {
            y -= 1;
        } else {
            y += 1;
        }
        if y == 0 {
            pair += 1;
            y = 1;
            direction_up = false;
        }
        if y == size as isize {
            pair += 1;
            y = size as isize - 1;
            direction_up = true;
        }
        if index >= total {
            break;
        }
    }
}

fn apply_bitmask(grid: &mut [u8], size: usize) -> usize {
    let mask = mask_bytes(grid, size);
    let mut evaluation = vec![0u8; size * size];
    for (index, cell) in grid.iter().enumerate() {
        evaluation[index] = if cell & 0x01 != 0 {
            mask[index] ^ 0xFF
        } else {
            mask[index]
        };
    }
    let mut values = [0i32; 4];
    let mut best = 0usize;
    for pattern in 0..4 {
        values[pattern] = evaluate(&evaluation, size, pattern);
        if values[pattern] > values[best] {
            best = pattern;
        }
    }
    let bit = 1u8 << best;
    for (cell, mask) in grid.iter_mut().zip(&mask) {
        if mask & bit != 0 {
            *cell ^= 0x01;
        }
    }
    best
}

fn mask_bytes(grid: &[u8], size: usize) -> Vec<u8> {
    let mut mask = vec![0u8; size * size];
    for y in 0..size {
        for x in 0..size {
            let index = y * size + x;
            if grid[index] & 0xf0 != 0 {
                continue;
            }
            let product = y * x;
            if y.is_multiple_of(2) {
                mask[index] |= 0x01;
            }
            if ((y / 2) + (x / 3)).is_multiple_of(2) {
                mask[index] |= 0x02;
            }
            if ((product & 1) + (product % 3)).is_multiple_of(2) {
                mask[index] |= 0x04;
            }
            if (((y + x) & 1) + (product % 3)).is_multiple_of(2) {
                mask[index] |= 0x08;
            }
        }
    }
    mask
}

fn evaluate(grid: &[u8], size: usize, pattern: usize) -> i32 {
    let filter = 1u8 << pattern;
    let mut sum1 = 0i32;
    let mut sum2 = 0i32;
    for index in 1..size {
        if grid[index * size + size - 1] & filter != 0 {
            sum1 += 1;
        }
        if grid[(size - 1) * size + index] & filter != 0 {
            sum2 += 1;
        }
    }
    if sum1 <= sum2 {
        sum1 * 16 + sum2
    } else {
        sum2 * 16 + sum1
    }
}

fn add_format_info(grid: &mut [u8], size: usize, version: usize, ecc_level: usize, bitmask: usize) {
    let format = if version == 0 {
        0
    } else {
        (version - 1) * 2 + ecc_level + 1
    };
    let full = u32::from(QR_ANNEX_C1[(format << 2) + bitmask]);
    for index in 1..=8 {
        grid[8 * size + index] |= ((full >> (15 - index)) & 1) as u8;
    }
    for index in (1..=7).rev() {
        grid[index * size + 8] |= ((full >> (index - 1)) & 1) as u8;
    }
}
