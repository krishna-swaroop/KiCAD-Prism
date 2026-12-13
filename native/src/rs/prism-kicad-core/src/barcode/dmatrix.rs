//! Port of zint 2.15.0 `backend/dmatrix.c` Data Matrix ECC 200 encoder.
//!
//! This is the default ECC 200 path with minimal encodation and the smallest
//! non-DMRE symbol zint selects. GS1, structured append, reader init, macros,
//! DMRE and the older ECC standards are not ported.
//!
//! Copyright (C) 2008-2025 Robin Stuart and contributors.
//! SPDX-License-Identifier: BSD-3-Clause
//! The licence text is in `native/licenses/ZINT-BSD-3.txt`.

use super::dmatrix_encode;
use super::dmatrix_tables::{
    DM_MATRIX_BYTES, DM_MATRIX_DATABLOCK, DM_MATRIX_FH, DM_MATRIX_FW, DM_MATRIX_H,
    DM_MATRIX_RSBLOCK, DM_MATRIX_W, get_symbol_size,
};
use super::input::datamatrix_bytes;
use super::reedsol::RsEncoder;
use super::{BarcodeError, BarcodeSymbol};

const SYMBOL_144: usize = 47;

/// Encodes `text` as a Data Matrix ECC 200 symbol.
pub(super) fn encode(text: &str) -> Result<BarcodeSymbol, BarcodeError> {
    let (source, eci) = datamatrix_bytes(text);
    let mut binary = dmatrix_encode::build(&source, eci)?;
    let symbol_size = get_symbol_size(binary.len() as i32);
    let bytes = usize::from(DM_MATRIX_BYTES[symbol_size]);
    if binary.len() > bytes {
        return Err(BarcodeError::new(format!(
            "Input too long, requires {} codewords (maximum 1558)",
            binary.len()
        )));
    }
    let tail = bytes - binary.len();
    if tail != 0 {
        add_tail(&mut binary, tail);
    }
    let datablock = usize::from(DM_MATRIX_DATABLOCK[symbol_size]);
    let rsblock = usize::from(DM_MATRIX_RSBLOCK[symbol_size]);
    ecc(
        &mut binary,
        bytes,
        datablock,
        rsblock,
        symbol_size == SYMBOL_144,
    );
    Ok(place(symbol_size, &binary))
}

/// zint's `dm_add_tail()`: pad codewords with the 253-state algorithm.
fn add_tail(target: &mut Vec<u8>, tail_length: usize) {
    target.push(129);
    for _ in 1..tail_length {
        let prn = ((149 * (target.len() + 1)) % 253) + 1;
        let value = 129 + prn;
        if value <= 254 {
            target.push(value as u8);
        } else {
            target.push((value - 254) as u8);
        }
    }
}

/// zint's `dm_ecc()`: append and, for 144x144, rotate the ECC codewords.
fn ecc(binary: &mut Vec<u8>, bytes: usize, datablock: usize, rsblock: usize, skew: bool) {
    let blocks = (bytes + 2) / datablock;
    let rsblocks = rsblock * blocks;
    binary.resize(bytes + rsblocks + 2, 0);
    let encoder = RsEncoder::datamatrix(rsblock);
    for block in 0..blocks {
        let mut data = Vec::new();
        let mut index = block;
        while index < bytes {
            data.push(binary[index]);
            index += blocks;
        }
        let codewords = encoder.encode(&data);
        let mut position = 0;
        let mut index = block;
        while index < rsblocks {
            if skew {
                if block < 8 {
                    binary[bytes + index + 2] = codewords[position];
                } else {
                    binary[bytes + index - 8] = codewords[position];
                }
            } else {
                binary[bytes + index] = codewords[position];
            }
            position += 1;
            index += blocks;
        }
    }
}

/// The dimensions zint's `dm_ecc200()` derives for a symbol size.
struct Geometry {
    height: usize,
    width: usize,
    finder_height: usize,
    finder_width: usize,
    data_rows: usize,
    data_columns: usize,
}

impl Geometry {
    fn new(symbol_size: usize) -> Self {
        let height = usize::from(DM_MATRIX_H[symbol_size]);
        let width = usize::from(DM_MATRIX_W[symbol_size]);
        let finder_height = usize::from(DM_MATRIX_FH[symbol_size]);
        let finder_width = usize::from(DM_MATRIX_FW[symbol_size]);
        Self {
            height,
            width,
            finder_height,
            finder_width,
            data_rows: height - 2 * (height / finder_height),
            data_columns: width - 2 * (width / finder_width),
        }
    }
}

/// zint's Annex F placement plus the finder patterns, into `H` by `W` modules.
fn place(symbol_size: usize, binary: &[u8]) -> BarcodeSymbol {
    let geometry = Geometry::new(symbol_size);
    let places = placement(geometry.data_rows, geometry.data_columns);
    let mut grid = vec![false; geometry.height * geometry.width];
    draw_finder(&mut grid, &geometry);
    draw_data(&mut grid, &geometry, &places, binary);
    BarcodeSymbol::new(geometry.width, geometry.height, grid)
}

fn draw_finder(grid: &mut [bool], geometry: &Geometry) {
    for y in (0..geometry.height).step_by(geometry.finder_height) {
        for x in 0..geometry.width {
            set(
                grid,
                geometry,
                (geometry.height - y - 1) as isize,
                x as isize,
            );
        }
        for x in (0..geometry.width).step_by(2) {
            set(grid, geometry, y as isize, x as isize);
        }
    }
    for x in (0..geometry.width).step_by(geometry.finder_width) {
        for y in 0..geometry.height {
            set(
                grid,
                geometry,
                (geometry.height - y - 1) as isize,
                x as isize,
            );
        }
        for y in (0..geometry.height).step_by(2) {
            set(
                grid,
                geometry,
                (geometry.height - y - 1) as isize,
                (x + geometry.finder_width - 1) as isize,
            );
        }
    }
}

fn draw_data(grid: &mut [bool], geometry: &Geometry, places: &[i32], binary: &[u8]) {
    let nr = geometry.data_rows;
    let nc = geometry.data_columns;
    for y in 0..nr {
        for x in 0..nc {
            let value = places[(nr - y - 1) * nc + x];
            if value == 1
                || (value > 7 && binary[(value >> 3) as usize - 1] & (1 << (value & 7)) != 0)
            {
                let row = geometry.height as isize
                    - (1 + y as isize + 2 * (y as isize / (geometry.finder_height as isize - 2)))
                    - 1;
                let column =
                    1 + x as isize + 2 * (x as isize / (geometry.finder_width as isize - 2));
                set(grid, geometry, row, column);
            }
        }
    }
}

fn set(grid: &mut [bool], geometry: &Geometry, row: isize, column: isize) {
    if row < 0 || column < 0 || row >= geometry.height as isize || column >= geometry.width as isize
    {
        return;
    }
    grid[row as usize * geometry.width + column as usize] = true;
}

/// zint's `dm_placement()` (ISO/IEC 16022:2006 Annex F).
fn placement(nr: usize, nc: usize) -> Vec<i32> {
    let nr = nr as isize;
    let nc = nc as isize;
    let mut array = vec![0i32; (nr * nc) as usize];
    let mut p = 1i32;
    let mut r = 4isize;
    let mut c = 0isize;
    loop {
        place_corners(&mut array, nr, nc, r, c, &mut p);
        scan_up_right(&mut array, nr, nc, &mut r, &mut c, &mut p);
        scan_down_left(&mut array, nr, nc, &mut r, &mut c, &mut p);
        if !(r < nr || c < nc) {
            break;
        }
    }
    if array[(nr * nc - 1) as usize] == 0 {
        array[(nr * nc - 1) as usize] = 1;
        array[(nr * nc - nc - 2) as usize] = 1;
    }
    array
}

fn place_corners(array: &mut [i32], nr: isize, nc: isize, r: isize, c: isize, p: &mut i32) {
    place_corners_a_b(array, nr, nc, r, c, p);
    place_corners_c_d(array, nr, nc, r, c, p);
}

fn place_corners_a_b(array: &mut [i32], nr: isize, nc: isize, r: isize, c: isize, p: &mut i32) {
    if r == nr && c == 0 {
        corner_a(array, nr, nc, *p);
        *p += 1;
    }
    if r == nr - 2 && c == 0 && nc % 4 != 0 {
        corner_b(array, nr, nc, *p);
        *p += 1;
    }
}

fn place_corners_c_d(array: &mut [i32], nr: isize, nc: isize, r: isize, c: isize, p: &mut i32) {
    if r == nr - 2 && c == 0 && nc % 8 == 4 {
        corner_c(array, nr, nc, *p);
        *p += 1;
    }
    if r == nr + 4 && c == 2 && nc % 8 == 0 {
        corner_d(array, nr, nc, *p);
        *p += 1;
    }
}

fn scan_up_right(
    array: &mut [i32],
    nr: isize,
    nc: isize,
    r: &mut isize,
    c: &mut isize,
    p: &mut i32,
) {
    loop {
        if *r < nr && *c >= 0 && array[(*r * nc + *c) as usize] == 0 {
            placement_block(array, nr, nc, *r, *c, *p);
            *p += 1;
        }
        *r -= 2;
        *c += 2;
        if !(*r >= 0 && *c < nc) {
            break;
        }
    }
    *r += 1;
    *c += 3;
}

fn scan_down_left(
    array: &mut [i32],
    nr: isize,
    nc: isize,
    r: &mut isize,
    c: &mut isize,
    p: &mut i32,
) {
    loop {
        if *r >= 0 && *c < nc && array[(*r * nc + *c) as usize] == 0 {
            placement_block(array, nr, nc, *r, *c, *p);
            *p += 1;
        }
        *r += 2;
        *c -= 2;
        if !(*r < nr && *c >= 0) {
            break;
        }
    }
    *r += 3;
    *c += 1;
}

fn placement_bit(
    array: &mut [i32],
    nr: isize,
    nc: isize,
    mut r: isize,
    mut c: isize,
    p: i32,
    b: i32,
) {
    if r < 0 {
        r += nr;
        c += 4 - ((nr + 4) % 8);
    }
    if c < 0 {
        c += nc;
        r += 4 - ((nc + 4) % 8);
    }
    if r >= nr {
        r -= nr;
    }
    debug_assert!(r >= 0 && r < nr && c >= 0 && c < nc);
    array[(r * nc + c) as usize] = (p << 3) + b;
}

fn placement_block(array: &mut [i32], nr: isize, nc: isize, r: isize, c: isize, p: i32) {
    placement_bit(array, nr, nc, r - 2, c - 2, p, 7);
    placement_bit(array, nr, nc, r - 2, c - 1, p, 6);
    placement_bit(array, nr, nc, r - 1, c - 2, p, 5);
    placement_bit(array, nr, nc, r - 1, c - 1, p, 4);
    placement_bit(array, nr, nc, r - 1, c, p, 3);
    placement_bit(array, nr, nc, r, c - 2, p, 2);
    placement_bit(array, nr, nc, r, c - 1, p, 1);
    placement_bit(array, nr, nc, r, c, p, 0);
}

fn corner_a(array: &mut [i32], nr: isize, nc: isize, p: i32) {
    placement_bit(array, nr, nc, nr - 1, 0, p, 7);
    placement_bit(array, nr, nc, nr - 1, 1, p, 6);
    placement_bit(array, nr, nc, nr - 1, 2, p, 5);
    placement_bit(array, nr, nc, 0, nc - 2, p, 4);
    placement_bit(array, nr, nc, 0, nc - 1, p, 3);
    placement_bit(array, nr, nc, 1, nc - 1, p, 2);
    placement_bit(array, nr, nc, 2, nc - 1, p, 1);
    placement_bit(array, nr, nc, 3, nc - 1, p, 0);
}

fn corner_b(array: &mut [i32], nr: isize, nc: isize, p: i32) {
    placement_bit(array, nr, nc, nr - 3, 0, p, 7);
    placement_bit(array, nr, nc, nr - 2, 0, p, 6);
    placement_bit(array, nr, nc, nr - 1, 0, p, 5);
    placement_bit(array, nr, nc, 0, nc - 4, p, 4);
    placement_bit(array, nr, nc, 0, nc - 3, p, 3);
    placement_bit(array, nr, nc, 0, nc - 2, p, 2);
    placement_bit(array, nr, nc, 0, nc - 1, p, 1);
    placement_bit(array, nr, nc, 1, nc - 1, p, 0);
}

fn corner_c(array: &mut [i32], nr: isize, nc: isize, p: i32) {
    placement_bit(array, nr, nc, nr - 3, 0, p, 7);
    placement_bit(array, nr, nc, nr - 2, 0, p, 6);
    placement_bit(array, nr, nc, nr - 1, 0, p, 5);
    placement_bit(array, nr, nc, 0, nc - 2, p, 4);
    placement_bit(array, nr, nc, 0, nc - 1, p, 3);
    placement_bit(array, nr, nc, 1, nc - 1, p, 2);
    placement_bit(array, nr, nc, 2, nc - 1, p, 1);
    placement_bit(array, nr, nc, 3, nc - 1, p, 0);
}

fn corner_d(array: &mut [i32], nr: isize, nc: isize, p: i32) {
    placement_bit(array, nr, nc, nr - 1, 0, p, 7);
    placement_bit(array, nr, nc, nr - 1, nc - 1, p, 6);
    placement_bit(array, nr, nc, 0, nc - 3, p, 5);
    placement_bit(array, nr, nc, 0, nc - 2, p, 4);
    placement_bit(array, nr, nc, 0, nc - 1, p, 3);
    placement_bit(array, nr, nc, 1, nc - 3, p, 2);
    placement_bit(array, nr, nc, 1, nc - 2, p, 1);
    placement_bit(array, nr, nc, 1, nc - 1, p, 0);
}
