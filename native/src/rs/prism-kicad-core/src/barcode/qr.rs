//! Port of zint 2.15.0 `backend/qr.c` QR Code encoder (`qrcode()`).
//!
//! rMQR, UPNQR, GS1, structured append, fast mode, user masks and user
//! versions are deliberately not ported.
//!
//! Copyright (C) 2008-2025 Robin Stuart and contributors.
//! SPDX-License-Identifier: BSD-3-Clause
//! The licence text is in `native/licenses/ZINT-BSD-3.txt`.

use super::qr_grid::{add_format_info, add_version_info, apply_bitmask, populate_grid, setup_grid};
use super::qr_mode::{calc_binlen, cci_bits, mode_bits, mode_indicator, terminator_bits};
use super::qr_tables::{
    QR_ALPHANUMERIC, QR_BLOCKS, QR_DATA_CODEWORDS, QR_SIZES, QR_TOTAL_CODEWORDS,
};
use super::qr_text::{qr_data, symbol_from_grid};
use super::reedsol::RsEncoder;
use super::{BarcodeEcc, BarcodeError, BarcodeSymbol};

const MAX_VERSION: usize = 40;

/// Encodes `text` as a QR Code symbol.
pub(super) fn encode(ecc: BarcodeEcc, text: &str) -> Result<BarcodeSymbol, BarcodeError> {
    let (ddata, eci) = qr_data(text);
    let ecc_level = ecc.zint_level();
    let (version, mode, codewords, blocks) = select_version(ecc_level, &ddata, eci)?;
    let bits = build_binary(version, &mode, &ddata, eci);
    let data = finish_qr(bits, version, codewords);
    let full = add_ecc(&data, version, codewords, blocks);
    let size = usize::from(QR_SIZES[version - 1]);
    let mut grid = vec![0u8; size * size];
    setup_grid(&mut grid, size, version);
    populate_grid(
        &mut grid,
        size,
        &codewords_to_bits(&full),
        usize::from(QR_TOTAL_CODEWORDS[version - 1]),
    );
    if version >= 7 {
        add_version_info(&mut grid, size, version);
    }
    let bitmask = apply_bitmask(&mut grid, size, ecc_level);
    add_format_info(&mut grid, size, ecc_level, bitmask);
    Ok(symbol_from_grid(&grid, size))
}

/// Returns `(version, mode, data codewords, ECC blocks)`.
fn select_version(
    ecc_level: usize,
    ddata: &[u32],
    eci: u32,
) -> Result<(usize, Vec<u8>, usize, usize), BarcodeError> {
    let (mut estimate, mut mode) = calc_binlen(MAX_VERSION as u32, ddata, eci);
    let maximum = usize::from(QR_DATA_CODEWORDS[ecc_level][MAX_VERSION - 1]);
    if estimate > 8 * maximum {
        return Err(BarcodeError::new(format!(
            "Input too long, requires {} codewords (maximum {maximum})",
            estimate.div_ceil(8)
        )));
    }
    let mut version = fit_version(ecc_level, estimate);
    if version != MAX_VERSION {
        let previous = estimate;
        (estimate, mode) = calc_binlen(version as u32, ddata, eci);
        if previous < estimate {
            // zint defensively falls back to the version 40 mode here.
            mode = calc_binlen(MAX_VERSION as u32, ddata, eci).1;
        }
    }
    (version, mode) = shrink_version(ecc_level, version, mode, ddata, eci);
    Ok((
        version,
        mode,
        usize::from(QR_DATA_CODEWORDS[ecc_level][version - 1]),
        usize::from(QR_BLOCKS[ecc_level][version - 1]),
    ))
}

fn fit_version(ecc_level: usize, estimate: usize) -> usize {
    let mut version = MAX_VERSION;
    for index in (0..MAX_VERSION).rev() {
        if 8 * usize::from(QR_DATA_CODEWORDS[ecc_level][index]) >= estimate {
            version = index + 1;
        }
    }
    version
}

fn shrink_version(
    ecc_level: usize,
    mut version: usize,
    mut mode: Vec<u8>,
    ddata: &[u32],
    eci: u32,
) -> (usize, Vec<u8>) {
    loop {
        if version == 1 {
            break;
        }
        let previous_mode = mode;
        let (estimate, candidate) = calc_binlen((version - 1) as u32, ddata, eci);
        if 8 * usize::from(QR_DATA_CODEWORDS[ecc_level][version - 2]) < estimate {
            mode = previous_mode;
            break;
        }
        version -= 1;
        mode = candidate;
    }
    (version, mode)
}

pub(super) struct BitBuffer {
    bits: Vec<bool>,
}

impl BitBuffer {
    pub(super) fn new() -> Self {
        Self { bits: Vec::new() }
    }

    pub(super) fn append(&mut self, value: u32, length: usize) {
        for offset in (0..length).rev() {
            self.bits.push((value >> offset) & 1 != 0);
        }
    }

    pub(super) fn len(&self) -> usize {
        self.bits.len()
    }

    pub(super) fn get(&self, index: usize) -> bool {
        self.bits.get(index).copied().unwrap_or(false)
    }

    pub(super) fn to_codewords(&self, count: usize) -> Vec<u8> {
        let mut codewords = Vec::with_capacity(count);
        for index in 0..count {
            let mut byte = 0u8;
            for offset in 0..8 {
                if self.bits.get(index * 8 + offset).copied().unwrap_or(false) {
                    byte |= 0x80 >> offset;
                }
            }
            codewords.push(byte);
        }
        codewords
    }
}

pub(super) fn build_binary(version: usize, mode: &[u8], ddata: &[u32], eci: u32) -> BitBuffer {
    let mut buffer = BitBuffer::new();
    append_eci(&mut buffer, eci);
    let mut position = 0;
    while position < ddata.len() {
        let block = mode[position];
        let length = run_length(mode, position);
        if mode_bits(version as u32) != 0 {
            buffer.append(
                u32::from(mode_indicator(version as u32, block)),
                mode_bits(version as u32),
            );
        }
        append_block(
            &mut buffer,
            version,
            block,
            &ddata[position..position + length],
        );
        position += length;
    }
    buffer
}

fn append_eci(buffer: &mut BitBuffer, eci: u32) {
    if eci == 0 {
        return;
    }
    buffer.append(7, 4);
    if eci <= 127 {
        buffer.append(eci, 8);
    } else if eci <= 16383 {
        buffer.append(0x8000 + eci, 16);
    } else {
        buffer.append(0xC00000 + eci, 24);
    }
}

fn run_length(mode: &[u8], start: usize) -> usize {
    let mut length = 1;
    while start + length < mode.len() && mode[start + length] == mode[start] {
        length += 1;
    }
    length
}

fn append_block(buffer: &mut BitBuffer, version: usize, block: u8, values: &[u32]) {
    match block {
        b'K' => append_kanji(buffer, version, values),
        b'B' => append_bytes(buffer, version, values),
        b'A' => append_alphanumeric(buffer, version, values),
        _ => append_numeric(buffer, version, values),
    }
}

fn append_kanji(buffer: &mut BitBuffer, version: usize, values: &[u32]) {
    buffer.append(values.len() as u32, cci_bits(version as u32, b'K'));
    for value in values {
        let mut jis = *value;
        if (0x8140..=0x9FFC).contains(&jis) {
            jis -= 0x8140;
        } else if (0xE040..=0xEBBF).contains(&jis) {
            jis -= 0xC140;
        }
        buffer.append(((jis >> 8) * 0xC0) + (jis & 0xFF), 13);
    }
}

fn append_bytes(buffer: &mut BitBuffer, version: usize, values: &[u32]) {
    let double = values.iter().filter(|value| **value > 0xFF).count();
    buffer.append(
        (values.len() + double) as u32,
        cci_bits(version as u32, b'B'),
    );
    for value in values {
        if *value > 0xFF {
            buffer.append(*value, 16);
        } else {
            buffer.append(*value, 8);
        }
    }
}

fn append_alphanumeric(buffer: &mut BitBuffer, version: usize, values: &[u32]) {
    buffer.append(values.len() as u32, cci_bits(version as u32, b'A'));
    let mut index = 0;
    while index < values.len() {
        let first = alpha_value(values[index]);
        index += 1;
        let (count, product) = if index < values.len() {
            let product = first * 45 + alpha_value(values[index]);
            index += 1;
            (2, product)
        } else {
            (1, first)
        };
        buffer.append(product, 1 + 5 * count);
    }
}

fn append_numeric(buffer: &mut BitBuffer, version: usize, values: &[u32]) {
    buffer.append(values.len() as u32, cci_bits(version as u32, b'N'));
    let mut index = 0;
    while index < values.len() {
        let first = values[index] - b'0' as u32;
        index += 1;
        let (count, product) = if index < values.len() {
            let product = first * 10 + (values[index] - b'0' as u32);
            index += 1;
            if index < values.len() {
                let product = product * 10 + (values[index] - b'0' as u32);
                index += 1;
                (3, product)
            } else {
                (2, product)
            }
        } else {
            (1, first)
        };
        buffer.append(product, 1 + 3 * count);
    }
}

fn alpha_value(value: u32) -> u32 {
    let index = value.saturating_sub(32) as usize;
    let encoded = QR_ALPHANUMERIC.get(index).copied().unwrap_or(0);
    u32::try_from(encoded).unwrap_or(0)
}

fn finish_qr(mut buffer: BitBuffer, version: usize, target: usize) -> Vec<u8> {
    let mut bits = buffer.len();
    let mut terminator = (8 - bits % 8) % 8;
    let mut current_bytes = (bits + terminator) / 8;
    if terminator != 0 || current_bytes < target {
        let maximum = terminator_bits(version as u32);
        if !(terminator < maximum && current_bytes == target) {
            terminator = maximum;
        }
        buffer.append(0, terminator);
        bits += terminator;
    }
    let padding = (8 - bits % 8) % 8;
    if padding != 0 {
        buffer.append(0, padding);
    }
    current_bytes = (bits + padding) / 8;
    let mut data = buffer.to_codewords(current_bytes);
    let mut toggle = false;
    for _ in current_bytes..target {
        data.push(if toggle { 0x11 } else { 0xEC });
        toggle = !toggle;
    }
    data
}

fn add_ecc(datastream: &[u8], version: usize, data_cw: usize, blocks: usize) -> Vec<u8> {
    let total = usize::from(QR_TOTAL_CODEWORDS[version - 1]);
    let ecc_cw = total - data_cw;
    let short = data_cw / blocks;
    let long = data_cw % blocks;
    let short_blocks = blocks - long;
    let ecc_length = ecc_cw / blocks;
    let encoder = RsEncoder::new(ecc_length);
    let mut interleaved_data = vec![0u8; data_cw];
    let mut interleaved_ecc = vec![0u8; ecc_cw];
    let mut position = 0;
    for block in 0..blocks {
        let length = if block < short_blocks {
            short
        } else {
            short + 1
        };
        let data_block = &datastream[position..position + length];
        let ecc_block = encoder.encode(data_block);
        for index in 0..short {
            interleaved_data[index * blocks + block] = data_block[index];
        }
        if block >= short_blocks {
            interleaved_data[short * blocks + (block - short_blocks)] = data_block[short];
        }
        for index in 0..ecc_length {
            interleaved_ecc[index * blocks + block] = ecc_block[index];
        }
        position += length;
    }
    let mut full = interleaved_data;
    full.extend(interleaved_ecc);
    full
}

fn codewords_to_bits(codewords: &[u8]) -> Vec<bool> {
    let mut bits = Vec::with_capacity(codewords.len() * 8);
    for codeword in codewords {
        for offset in 0..8 {
            bits.push((codeword >> (7 - offset)) & 1 != 0);
        }
    }
    bits
}
