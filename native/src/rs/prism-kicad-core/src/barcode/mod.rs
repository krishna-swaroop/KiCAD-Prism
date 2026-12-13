//! Barcode module matrices ported from zint 2.15.0 as vendored by KiCad.
//!
//! This is a port of zint 2.15.0's QR Code, Micro QR Code, Data Matrix,
//! Code 39 and Code 128 encoders (`backend/qr.c`, `backend/dmatrix.c`,
//! `backend/code.c`, `backend/code128.c`, `backend/reedsol.c` and their
//! helpers).
//!
//! Copyright (C) 2008-2025 Robin Stuart and contributors.
//! SPDX-License-Identifier: BSD-3-Clause
//! The licence text is in `native/licenses/ZINT-BSD-3.txt`.

mod code128;
mod code39;
mod dmatrix;
mod dmatrix_encode;
mod dmatrix_tables;
mod input;
mod microqr;
mod qr;
mod qr_grid;
mod qr_mode;
mod qr_tables;
mod qr_text;
mod reedsol;
mod sjis_tables;

use std::fmt;

/// The barcode symbologies that [`encode_barcode`] can produce.
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum BarcodeKind {
    /// Code 39 (ISO/IEC 16388).
    Code39,
    /// Code 128 (ISO/IEC 15417).
    Code128,
    /// QR Code (ISO/IEC 18004).
    QrCode,
    /// Micro QR Code (ISO/IEC 18004).
    MicroQrCode,
    /// Data Matrix ECC 200 (ISO/IEC 16022).
    DataMatrix,
}

/// Error correction level for symbologies that offer one.
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum BarcodeEcc {
    /// Low error correction.
    L,
    /// Medium error correction.
    M,
    /// Quartile error correction.
    Q,
    /// High error correction.
    H,
}

impl BarcodeEcc {
    /// Returns the zint `option_1` value for this level (L = 1 .. H = 4).
    pub(crate) fn zint_option(self) -> u8 {
        match self {
            Self::L => 1,
            Self::M => 2,
            Self::Q => 3,
            Self::H => 4,
        }
    }

    /// Returns the zero-based level used by zint's tables (L = 0 .. H = 3).
    pub(crate) fn zint_level(self) -> usize {
        usize::from(self.zint_option() - 1)
    }
}

/// A square or rectangular matrix of dark and light modules.
///
/// Modules are stored row-major; `true` is a dark module. This mirrors zint's
/// `encoded_data` rows and columns.
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct BarcodeSymbol {
    width: usize,
    rows: usize,
    modules: Vec<bool>,
}

impl BarcodeSymbol {
    pub(crate) fn new(width: usize, rows: usize, modules: Vec<bool>) -> Self {
        debug_assert_eq!(modules.len(), width * rows);
        Self {
            width,
            rows,
            modules,
        }
    }

    /// Number of columns in the symbol.
    pub fn width(&self) -> usize {
        self.width
    }

    /// Number of rows in the symbol.
    pub fn rows(&self) -> usize {
        self.rows
    }

    /// Whether the module at `row`, `col` is dark.
    ///
    /// Out-of-range coordinates are reported as light.
    pub fn is_dark(&self, row: usize, col: usize) -> bool {
        if row >= self.rows || col >= self.width {
            return false;
        }
        matches!(self.modules.get(row * self.width + col), Some(true))
    }
}

/// A barcode encoding failure.
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct BarcodeError {
    /// Human-readable description of the failure.
    pub message: String,
}

impl BarcodeError {
    pub(crate) fn new(message: impl Into<String>) -> Self {
        Self {
            message: message.into(),
        }
    }
}

impl fmt::Display for BarcodeError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str(&self.message)
    }
}

impl std::error::Error for BarcodeError {}

/// Encodes `text` as `kind`, returning zint's module matrix.
///
/// `ecc` is ignored by symbologies without error correction levels.
pub fn encode_barcode(
    kind: BarcodeKind,
    ecc: BarcodeEcc,
    text: &str,
) -> Result<BarcodeSymbol, BarcodeError> {
    match kind {
        BarcodeKind::QrCode => qr::encode(ecc, text),
        BarcodeKind::MicroQrCode => microqr::encode(ecc, text),
        BarcodeKind::Code39 => code39::encode(text),
        BarcodeKind::Code128 => code128::encode(text),
        BarcodeKind::DataMatrix => dmatrix::encode(text),
    }
}
