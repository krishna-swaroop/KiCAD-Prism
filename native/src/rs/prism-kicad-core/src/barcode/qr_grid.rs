//! Port of zint 2.15.0 `backend/qr.c` QR Code grid construction and masking.
//!
//! Copyright (C) 2008-2025 Robin Stuart and contributors.
//! SPDX-License-Identifier: BSD-3-Clause
//! The licence text is in `native/licenses/ZINT-BSD-3.txt`.

use super::qr_tables::{QR_ALIGN_LOOPSIZE, QR_ANNEX_C, QR_ANNEX_D, QR_TABLE_E1};

const FINDER: [u8; 7] = [0x7F, 0x41, 0x5D, 0x5D, 0x5D, 0x41, 0x7F];
const ALIGNMENT: [u8; 5] = [0x1F, 0x11, 0x15, 0x11, 0x1F];

/// zint's `qr_place_finder()`.
pub(super) fn place_finder(grid: &mut [u8], size: usize, x: usize, y: usize) {
    for (row, byte) in FINDER.iter().enumerate() {
        for column in 0..7 {
            let dark = byte & (0x40 >> column) != 0;
            grid[((row + y) * size) + (column + x)] = if dark { 0x11 } else { 0x10 };
        }
    }
}

fn place_alignment(grid: &mut [u8], size: usize, x: usize, y: usize) {
    let x = x - 2;
    let y = y - 2;
    for (row, byte) in ALIGNMENT.iter().enumerate() {
        for column in 0..5 {
            let dark = byte & (0x10 >> column) != 0;
            grid[((row + y) * size) + (column + x)] = if dark { 0x11 } else { 0x10 };
        }
    }
}

/// zint's `qr_setup_grid()`.
pub(super) fn setup_grid(grid: &mut [u8], size: usize, version: usize) {
    let mut toggle = true;
    for index in 0..size {
        let (row_cell, column_cell) = if toggle { (0x21, 0x21) } else { (0x20, 0x20) };
        grid[6 * size + index] = row_cell;
        grid[index * size + 6] = column_cell;
        toggle = !toggle;
    }
    place_finder(grid, size, 0, 0);
    place_finder(grid, size, 0, size - 7);
    place_finder(grid, size, size - 7, 0);
    place_separators(grid, size);
    if version != 1 {
        place_alignment_patterns(grid, size, version);
    }
    reserve_format_area(grid, size);
    reserve_version_area(grid, size, version);
}

fn place_separators(grid: &mut [u8], size: usize) {
    for index in 0..7 {
        grid[7 * size + index] = 0x10;
        grid[index * size + 7] = 0x10;
        grid[7 * size + (size - 1 - index)] = 0x10;
        grid[index * size + (size - 8)] = 0x10;
        grid[(size - 8) * size + index] = 0x10;
        grid[(size - 1 - index) * size + 7] = 0x10;
    }
    grid[7 * size + 7] = 0x10;
    grid[7 * size + (size - 8)] = 0x10;
    grid[(size - 8) * size + 7] = 0x10;
}

fn place_alignment_patterns(grid: &mut [u8], size: usize, version: usize) {
    let loopsize = usize::from(QR_ALIGN_LOOPSIZE[version - 1]);
    let coordinates = &QR_TABLE_E1[version - 2];
    for &xcoord in coordinates.iter().take(loopsize) {
        for &ycoord in coordinates.iter().take(loopsize) {
            let (xcoord, ycoord) = (usize::from(xcoord), usize::from(ycoord));
            if grid[ycoord * size + xcoord] & 0x10 == 0 {
                place_alignment(grid, size, xcoord, ycoord);
            }
        }
    }
}

fn reserve_format_area(grid: &mut [u8], size: usize) {
    for index in 0..8 {
        grid[8 * size + index] |= 0x20;
        grid[index * size + 8] |= 0x20;
        grid[8 * size + (size - 1 - index)] = 0x20;
        grid[(size - 1 - index) * size + 8] = 0x20;
    }
    grid[8 * size + 8] |= 0x20;
    grid[(size - 8) * size + 8] = 0x21;
}

fn reserve_version_area(grid: &mut [u8], size: usize, version: usize) {
    if version < 7 {
        return;
    }
    for index in 0..6 {
        grid[(size - 9) * size + index] = 0x20;
        grid[(size - 10) * size + index] = 0x20;
        grid[(size - 11) * size + index] = 0x20;
        grid[index * size + (size - 9)] = 0x20;
        grid[index * size + (size - 10)] = 0x20;
        grid[index * size + (size - 11)] = 0x20;
    }
}

/// zint's `qr_populate_grid()`, using the pre-computed data bit stream.
pub(super) fn populate_grid(grid: &mut [u8], size: usize, bits: &[bool], codewords: usize) {
    let total = codewords * 8;
    let mut direction_up = true;
    let mut pair = 0usize;
    let mut y = size as isize - 1;
    let mut index = 0usize;
    while index < total {
        let x = (size as isize - 2) - (pair as isize * 2);
        if x < 0 {
            break;
        }
        let x = if x < 6 { x - 1 } else { x };
        let x = x as usize;
        let row = y as usize * size;
        if grid[row + x + 1] & 0xf0 == 0 {
            grid[row + x + 1] = data_bit(bits, index);
            index += 1;
        }
        if index < total && grid[row + x] & 0xf0 == 0 {
            grid[row + x] = data_bit(bits, index);
            index += 1;
        }
        if direction_up {
            y -= 1;
            if y == -1 {
                pair += 1;
                y = 0;
                direction_up = false;
            }
        } else {
            y += 1;
            if y == size as isize {
                pair += 1;
                y = size as isize - 1;
                direction_up = true;
            }
        }
    }
}

fn data_bit(bits: &[bool], index: usize) -> u8 {
    u8::from(bits.get(index).copied().unwrap_or(false))
}

/// zint's `qr_add_version_info()`.
pub(super) fn add_version_info(grid: &mut [u8], size: usize, version: usize) {
    let version_data = QR_ANNEX_D[version - 7];
    for index in 0..6 {
        grid[(size - 11) * size + index] |= ((version_data >> (index * 3)) & 1) as u8;
        grid[(size - 10) * size + index] |= ((version_data >> ((index * 3) + 1)) & 1) as u8;
        grid[(size - 9) * size + index] |= ((version_data >> ((index * 3) + 2)) & 1) as u8;
        grid[index * size + (size - 11)] |= ((version_data >> (index * 3)) & 1) as u8;
        grid[index * size + (size - 10)] |= ((version_data >> ((index * 3) + 1)) & 1) as u8;
        grid[index * size + (size - 9)] |= ((version_data >> ((index * 3) + 2)) & 1) as u8;
    }
}

/// zint's `qr_add_format_info()`.
pub(super) fn add_format_info(grid: &mut [u8], size: usize, ecc_level: usize, pattern: usize) {
    let mut format = pattern;
    match ecc_level {
        0 => format |= 0x08,
        2 => format |= 0x18,
        3 => format |= 0x10,
        _ => {}
    }
    let sequence = u32::from(QR_ANNEX_C[format]);
    for index in 0..6 {
        grid[index * size + 8] |= ((sequence >> index) & 1) as u8;
    }
    for index in 0..8 {
        grid[8 * size + (size - index - 1)] |= ((sequence >> index) & 1) as u8;
    }
    for index in 0..6 {
        grid[8 * size + (5 - index)] |= ((sequence >> (index + 9)) & 1) as u8;
    }
    for index in 0..7 {
        grid[((size - 7) + index) * size + 8] |= ((sequence >> (index + 8)) & 1) as u8;
    }
    grid[7 * size + 8] |= ((sequence >> 6) & 1) as u8;
    grid[8 * size + 8] |= ((sequence >> 7) & 1) as u8;
    grid[8 * size + 7] |= ((sequence >> 8) & 1) as u8;
}

/// zint's `qr_apply_bitmask()` without user masks or fast mode.
pub(super) fn apply_bitmask(grid: &mut [u8], size: usize, ecc_level: usize) -> usize {
    let cells = size * size;
    let mask: Vec<u8> = (0..cells)
        .map(|index| mask_bits(grid, size, index / size, index % size))
        .collect();
    let mut penalties = [0i32; 8];
    let mut best = 0usize;
    let mut last_local = Vec::new();
    for pattern in 0..8 {
        let bit = 1u8 << pattern;
        let mut local: Vec<u8> = grid
            .iter()
            .enumerate()
            .map(|(index, cell)| {
                if mask[index] & bit != 0 {
                    cell ^ 0x01
                } else {
                    cell & 0x0f
                }
            })
            .collect();
        add_format_info(&mut local, size, ecc_level, pattern);
        penalties[pattern] = evaluate(&local, size);
        if penalties[pattern] < penalties[best] {
            best = pattern;
        }
        last_local = local;
    }
    if best == 7 {
        grid.copy_from_slice(&last_local);
    } else {
        apply_mask(grid, &mask, best);
    }
    best
}

fn apply_mask(grid: &mut [u8], mask: &[u8], pattern: usize) {
    let bit = 1u8 << pattern;
    for (cell, mask) in grid.iter_mut().zip(mask) {
        if mask & bit != 0 {
            *cell ^= 0x01;
        }
    }
}

fn mask_bits(grid: &[u8], size: usize, y: usize, x: usize) -> u8 {
    if grid[y * size + x] & 0xf0 != 0 {
        return 0;
    }
    let product = y * x;
    let mut mask = 0u8;
    if (y + x).is_multiple_of(2) {
        mask |= 0x01;
    }
    if y.is_multiple_of(2) {
        mask |= 0x02;
    }
    if x.is_multiple_of(3) {
        mask |= 0x04;
    }
    if (y + x).is_multiple_of(3) {
        mask |= 0x08;
    }
    if ((y / 2) + (x / 3)).is_multiple_of(2) {
        mask |= 0x10;
    }
    if product.is_multiple_of(6) {
        mask |= 0x20;
    }
    if ((product & 1) + (product % 3)).is_multiple_of(2) {
        mask |= 0x40;
    }
    if (((y + x) & 1) + (product % 3)).is_multiple_of(2) {
        mask |= 0x80;
    }
    mask
}

fn evaluate(grid: &[u8], size: usize) -> i32 {
    vertical_runs(grid, size)
        + horizontal_runs(grid, size)
        + block_penalty(grid, size)
        + ratio_penalty(grid, size)
        + dark_proportion_penalty(grid, size)
}

fn vertical_runs(grid: &[u8], size: usize) -> i32 {
    let mut result = 0;
    for x in 0..size {
        let (mut block, mut state) = (0i32, 0u8);
        for y in 0..size {
            let cell = grid[y * size + x];
            if cell == state {
                block += 1;
            } else {
                if block >= 5 {
                    result += block - 2;
                }
                block = 1;
                state = cell;
            }
        }
        if block >= 5 {
            result += block - 2;
        }
    }
    result
}

fn horizontal_runs(grid: &[u8], size: usize) -> i32 {
    let mut result = 0;
    for y in 0..size {
        let row = y * size;
        let (mut block, mut state) = (0i32, 0u8);
        for x in 0..size {
            let cell = grid[row + x];
            if cell == state {
                block += 1;
            } else {
                if block >= 5 {
                    result += block - 2;
                }
                block = 1;
                state = cell;
            }
        }
        if block >= 5 {
            result += block - 2;
        }
    }
    result
}

fn block_penalty(grid: &[u8], size: usize) -> i32 {
    let mut result = 0;
    for x in 0..size - 1 {
        for y in 0..size - 1 {
            let cell = grid[y * size + x];
            let matches = cell == grid[(y + 1) * size + x]
                && cell == grid[y * size + x + 1]
                && cell == grid[(y + 1) * size + x + 1];
            if matches {
                result += 3;
            }
        }
    }
    result
}

fn ratio_penalty(grid: &[u8], size: usize) -> i32 {
    let mut result = 0;
    for x in 0..size {
        result += vertical_ratio_penalty(grid, size, x);
    }
    for y in 0..size {
        result += horizontal_ratio_penalty(grid, size, y);
    }
    result
}

fn vertical_ratio_penalty(grid: &[u8], size: usize, x: usize) -> i32 {
    let mut result = 0;
    let mut y = 0;
    while y + 7 <= size {
        if vertical_pattern(grid, size, x, y) {
            result += pattern_bonus_vertical(grid, size, x, y);
            y += 4;
        } else {
            y += 1;
        }
    }
    result
}

fn horizontal_ratio_penalty(grid: &[u8], size: usize, y: usize) -> i32 {
    let mut result = 0;
    let mut x = 0;
    while x + 7 <= size {
        if horizontal_pattern(grid, size, y, x) {
            result += pattern_bonus_horizontal(grid, size, y, x);
            x += 4;
        } else {
            x += 1;
        }
    }
    result
}

fn vertical_pattern(grid: &[u8], size: usize, x: usize, y: usize) -> bool {
    grid[y * size + x] != 0
        && grid[(y + 1) * size + x] == 0
        && grid[(y + 2) * size + x] != 0
        && grid[(y + 3) * size + x] != 0
        && grid[(y + 4) * size + x] != 0
        && grid[(y + 5) * size + x] == 0
        && grid[(y + 6) * size + x] != 0
}

fn horizontal_pattern(grid: &[u8], size: usize, y: usize, x: usize) -> bool {
    let row = y * size;
    grid[row + x] != 0
        && grid[row + x + 1] == 0
        && grid[row + x + 2] != 0
        && grid[row + x + 3] != 0
        && grid[row + x + 4] != 0
        && grid[row + x + 5] == 0
        && grid[row + x + 6] != 0
}

fn pattern_bonus_vertical(grid: &[u8], size: usize, x: usize, y: usize) -> i32 {
    if light_before_vertical(grid, size, x, y) || light_after_vertical(grid, size, x, y) {
        40
    } else {
        0
    }
}

fn light_before_vertical(grid: &[u8], size: usize, x: usize, y: usize) -> bool {
    for step in 1..=4 {
        if y < step {
            return true;
        }
        if grid[(y - step) * size + x] != 0 {
            return false;
        }
    }
    true
}

fn light_after_vertical(grid: &[u8], size: usize, x: usize, y: usize) -> bool {
    for step in 7..=10 {
        let position = y + step;
        if position >= size {
            return true;
        }
        if grid[position * size + x] != 0 {
            return false;
        }
    }
    true
}

fn pattern_bonus_horizontal(grid: &[u8], size: usize, y: usize, x: usize) -> i32 {
    if light_before_horizontal(grid, size, y, x) || light_after_horizontal(grid, size, y, x) {
        40
    } else {
        0
    }
}

fn light_before_horizontal(grid: &[u8], size: usize, y: usize, x: usize) -> bool {
    for step in 1..=4 {
        if x < step {
            return true;
        }
        if grid[y * size + (x - step)] != 0 {
            return false;
        }
    }
    true
}

fn light_after_horizontal(grid: &[u8], size: usize, y: usize, x: usize) -> bool {
    for step in 7..=10 {
        let position = x + step;
        if position >= size {
            return true;
        }
        if grid[y * size + position] != 0 {
            return false;
        }
    }
    true
}

fn dark_proportion_penalty(grid: &[u8], size: usize) -> i32 {
    let dark = grid.iter().filter(|cell| *cell & 0x01 != 0).count();
    let percentage = (100.0 * dark as f64) / ((size * size) as f64);
    let bucket = ((percentage - 50.0).abs() / 5.0) as i32;
    10 * bucket
}
