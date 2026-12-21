//! The semantic validation failure shared by every contract.

use std::fmt;

/// Stable semantic contract validation failure.
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ValidationError {
    pub code: &'static str,
    pub path: String,
    pub message: &'static str,
    /// The offending value, when naming it helps find the source record.
    pub detail: Option<String>,
}

impl fmt::Display for ValidationError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(
            formatter,
            "{} at {}: {}",
            self.code, self.path, self.message
        )?;
        match &self.detail {
            Some(detail) => write!(formatter, " ({detail})"),
            None => Ok(()),
        }
    }
}

impl std::error::Error for ValidationError {}

pub(crate) fn validation_error(
    code: &'static str,
    path: impl Into<String>,
    message: &'static str,
) -> ValidationError {
    ValidationError {
        code,
        path: path.into(),
        message,
        detail: None,
    }
}

/// [`validation_error`] that also names the offending value.
pub(crate) fn validation_error_detail(
    code: &'static str,
    path: impl Into<String>,
    message: &'static str,
    detail: String,
) -> ValidationError {
    ValidationError {
        detail: Some(detail),
        ..validation_error(code, path, message)
    }
}
