//! Failures of a layout query.

use std::fmt;

/// Who has to fix it.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ErrorKind {
    /// The request names something that is not there, or is malformed.
    Request,
    /// The bundle cannot answer it.
    Bundle,
    /// This program.
    Internal,
}

/// A failure with a stable code and a message for the caller.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct LayoutError {
    pub kind: ErrorKind,
    pub code: &'static str,
    pub message: String,
}

impl LayoutError {
    /// A request the caller has to fix.
    pub fn request(code: &'static str, message: impl Into<String>) -> Self {
        Self {
            kind: ErrorKind::Request,
            code,
            message: message.into(),
        }
    }

    /// A bundle that cannot be read.
    pub fn bundle(code: &'static str, message: impl Into<String>) -> Self {
        Self {
            kind: ErrorKind::Bundle,
            code,
            message: message.into(),
        }
    }
}

impl fmt::Display for LayoutError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str(&self.message)
    }
}

impl std::error::Error for LayoutError {}
