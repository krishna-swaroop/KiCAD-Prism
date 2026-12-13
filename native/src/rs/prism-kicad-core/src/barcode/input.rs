//! Input conversion shared by the ported zint encoders.
//!
//! zint's `UNICODE_MODE` first converts UTF-8 to ISO/IEC 8859-1 for the
//! symbologies that only accept reduced character sets. KiCad sets ECI 26 for
//! Data Matrix when the text is not pure ASCII, which makes zint skip that
//! conversion and encode the UTF-8 bytes instead.
//!
//! Copyright (C) 2008-2025 Robin Stuart and contributors.
//! SPDX-License-Identifier: BSD-3-Clause
//! The licence text is in `native/licenses/ZINT-BSD-3.txt`.

/// zint's ISO/IEC 8859-1 conversion (`utf8_to_eci()` with ECI 0/1/3).
///
/// ASCII and the `0xA0..=0xFF` range are accepted; anything else fails.
pub(super) fn iso_8859_1(text: &str) -> Option<Vec<u8>> {
    let mut data = Vec::with_capacity(text.chars().count());
    for character in text.chars() {
        let code = character as u32;
        if code >= 0x80 && !(0xA0..=0xFF).contains(&code) {
            return None;
        }
        data.push(code as u8);
    }
    Some(data)
}

/// Data Matrix input as KiCad passes it: ASCII stays ASCII without an ECI,
/// non-ASCII becomes its UTF-8 bytes with ECI 26.
pub(super) fn datamatrix_bytes(text: &str) -> (Vec<u8>, u32) {
    let eci = if text.is_ascii() { 0 } else { 26 };
    (text.as_bytes().to_vec(), eci)
}
