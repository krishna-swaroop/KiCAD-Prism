//! Value, text, collation, natural-sort, and coordinate helpers for review groups.
//!
//! Matches `backend/app/services/design_query/review_evidence.py` and
//! `backend/app/services/design_query/index.py` (`natural_key`).

use crate::compare::numbers::ecma_number;
use serde_json::{Map, Number, Value};
use std::cmp::Ordering;
use std::collections::BTreeMap;
use unicode_casefold::UnicodeCaseFold;

/// Nanometres per millimetre.
pub(crate) const NM_PER_MM: f64 = 1_000_000.0;

/// ICU's primary order for printable ASCII, lowercased: punctuation, then
/// digits, then letters. Matches `_ICU_ASCII_ORDER` in `review_evidence.py`.
const ICU_ASCII_ORDER: &[u8] =
    b" _-,;:!?.'\"()[]{}@*/\\&#%`^+<=>|~$0123456789abcdefghijklmnopqrstuvwxyz";

const fn build_icu_ascii_rank() -> [u16; 128] {
    let mut table = [u16::MAX; 128];
    let mut index = 0;
    while index < ICU_ASCII_ORDER.len() {
        table[ICU_ASCII_ORDER[index] as usize] = index as u16;
        index += 1;
    }
    table
}

const ICU_ASCII_RANK: [u16; 128] = build_icu_ascii_rank();

/// Python `_text(value)`: `""` for null/absent, else Python `str(value)`.
pub(crate) fn text(value: Option<&Value>) -> String {
    match value {
        None | Some(Value::Null) => String::new(),
        Some(Value::String(s)) => s.clone(),
        Some(Value::Bool(true)) => "True".to_owned(),
        Some(Value::Bool(false)) => "False".to_owned(),
        Some(Value::Number(n)) => n.to_string(),
        Some(other) => other.to_string(),
    }
}

/// Truthy non-empty string extraction for fields like `net`, `reference`, `page`.
pub(crate) fn non_empty_str(value: Option<&Value>) -> Option<&str> {
    match value {
        Some(Value::String(s)) if !s.is_empty() => Some(s.as_str()),
        _ => None,
    }
}

/// First `Some` value from a slice of `Option<&Value>` that is not `Value::Null`.
pub(crate) fn first_not_null<'a>(values: &[Option<&'a Value>]) -> Option<&'a Value> {
    values
        .iter()
        .copied()
        .flatten()
        .find(|value| !value.is_null())
}

/// Format `0 < |value| < 1e-4` matching Python `str(float)` (`1e-06`, `5e-05`, `1.5e-05`, `1e-10`).
fn format_python_sci(value: f64) -> String {
    let raw = format!("{value:e}");
    let Some((mantissa, exp)) = raw.split_once('e') else {
        return raw;
    };
    let (sign, digits) = if let Some(d) = exp.strip_prefix('-') {
        ("-", d)
    } else if let Some(d) = exp.strip_prefix('+') {
        ("+", d)
    } else {
        ("+", exp)
    };
    if digits.len() == 1 {
        format!("{mantissa}e{sign}0{digits}")
    } else {
        format!("{mantissa}e{sign}{digits}")
    }
}

/// JavaScript/Python `String(value)` for a float (`-0.0` -> `"0"`, integral floats -> integer,
/// `0 < |x| < 1e-4` -> Python scientific notation `1e-06` / `5e-05`).
pub(crate) fn js_f64(value: f64) -> String {
    if value == 0.0 {
        return "0".to_owned();
    }
    if value.is_finite() {
        if value.fract() == 0.0 && value.abs() < 1e20 {
            return format!("{value:.0}");
        }
        if value.abs() < 1e-4 {
            return format_python_sci(value);
        }
    }
    ecma_number(value)
}

/// JavaScript `String(value)` for scalar JSON values.
pub(crate) fn js_string(value: &Value) -> String {
    match value {
        Value::Bool(true) => "true".to_owned(),
        Value::Bool(false) => "false".to_owned(),
        Value::String(s) => s.clone(),
        Value::Number(n) => {
            if let Some(i) = n.as_i64() {
                return i.to_string();
            }
            if let Some(u) = n.as_u64() {
                return u.to_string();
            }
            if let Some(f) = n.as_f64() {
                return js_f64(f);
            }
            n.to_string()
        }
        Value::Null => "None".to_owned(),
        other => other.to_string(),
    }
}

/// Unicode case-folding matching Python `str.casefold()`.
pub(crate) fn casefold(text: &str) -> String {
    text.case_fold().collect()
}

fn primary_rank(ch: char) -> u32 {
    if ch.is_ascii() {
        let lower = ch.to_ascii_lowercase() as usize;
        let rank = ICU_ASCII_RANK[lower];
        if rank != u16::MAX {
            return u32::from(rank);
        }
        return 1000 + (ch as u32);
    }
    let mut buf = [0u8; 4];
    let mut folded = ch.encode_utf8(&mut buf).case_fold();
    if let (Some(first), None) = (folded.next(), folded.next())
        && first.is_ascii()
    {
        let rank = ICU_ASCII_RANK[first as usize];
        if rank != u16::MAX {
            return u32::from(rank);
        }
    }
    1000 + (ch as u32)
}

/// Matches `_locale_compare` in `review_evidence.py`: ICU ASCII primary order,
/// then lowercase-before-uppercase, then code point order.
pub(crate) fn locale_compare(left: &str, right: &str) -> Ordering {
    let primary_cmp = left
        .chars()
        .map(primary_rank)
        .cmp(right.chars().map(primary_rank));
    if primary_cmp != Ordering::Equal {
        return primary_cmp;
    }
    let case_cmp = left
        .chars()
        .map(|ch| u8::from(ch.is_uppercase()))
        .cmp(right.chars().map(|ch| u8::from(ch.is_uppercase())));
    if case_cmp != Ordering::Equal {
        return case_cmp;
    }
    left.cmp(right)
}

#[derive(Eq, PartialEq)]
pub(crate) enum NaturalPart {
    Text(String),
    Digits(String),
}

impl NaturalPart {
    fn cmp_digits(left: &str, right: &str) -> Ordering {
        let left_trimmed = left.trim_start_matches('0');
        let right_trimmed = right.trim_start_matches('0');
        left_trimmed
            .len()
            .cmp(&right_trimmed.len())
            .then_with(|| left_trimmed.cmp(right_trimmed))
    }
}

impl Ord for NaturalPart {
    fn cmp(&self, other: &Self) -> Ordering {
        match (self, other) {
            (Self::Text(a), Self::Text(b)) => a.cmp(b),
            (Self::Digits(a), Self::Digits(b)) => Self::cmp_digits(a, b),
            // Matches `design_query.index.natural_key`: `(0, text)` < `(1, int)`.
            (Self::Text(_), Self::Digits(_)) => Ordering::Less,
            (Self::Digits(_), Self::Text(_)) => Ordering::Greater,
        }
    }
}

impl PartialOrd for NaturalPart {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

fn index_natural_parts(text: &str) -> Vec<NaturalPart> {
    let folded = casefold(text);
    let mut parts = Vec::new();
    let mut current = String::new();
    let mut in_digits: Option<bool> = None;
    for ch in folded.chars() {
        let is_digit = ch.is_ascii_digit();
        if in_digits == Some(is_digit) {
            current.push(ch);
        } else {
            if let Some(was_digits) = in_digits {
                parts.push(if was_digits {
                    NaturalPart::Digits(std::mem::take(&mut current))
                } else {
                    NaturalPart::Text(std::mem::take(&mut current))
                });
            }
            current.push(ch);
            in_digits = Some(is_digit);
        }
    }
    if let Some(was_digits) = in_digits {
        parts.push(if was_digits {
            NaturalPart::Digits(current)
        } else {
            NaturalPart::Text(current)
        });
    }
    parts
}

pub(crate) fn natural_sort_key(text: &str) -> (Vec<NaturalPart>, String) {
    (index_natural_parts(text), text.to_owned())
}

/// Natural sort order matching `design_query.index.natural_key` (used by `with_references`).
#[cfg(test)]
pub(crate) fn natural_key_cmp(left: &str, right: &str) -> Ordering {
    index_natural_parts(left)
        .cmp(&index_natural_parts(right))
        .then_with(|| left.cmp(right))
}

fn canonical_number(number: &Number) -> Value {
    if let Some(i) = number.as_i64() {
        return Value::Number(Number::from(i));
    }
    if let Some(u) = number.as_u64() {
        return Value::Number(Number::from(u));
    }
    if let Some(f) = number.as_f64()
        && let Some(canonical) = Number::from_f64(f)
    {
        return Value::Number(canonical);
    }
    Value::Number(number.clone())
}

/// Normalize JSON value for structural equivalence: trim strings, canonicalize numbers, sort object keys.
pub(crate) fn normalized_value(value: &Value) -> Value {
    match value {
        Value::String(s) => Value::String(s.trim().to_owned()),
        Value::Number(n) => canonical_number(n),
        Value::Array(items) => Value::Array(items.iter().map(normalized_value).collect()),
        Value::Object(map) => {
            let mut sorted: BTreeMap<&str, Value> = BTreeMap::new();
            for (key, entry) in map {
                sorted.insert(key.as_str(), normalized_value(entry));
            }
            let mut out = Map::with_capacity(sorted.len());
            for (key, entry) in sorted {
                out.insert(key.to_owned(), entry);
            }
            Value::Object(out)
        }
        other => other.clone(),
    }
}

/// Canonical compact JSON encoding of `normalized_value(value)`.
pub(crate) fn encoded_value(value: &Value) -> String {
    serde_json::to_string(&normalized_value(value)).unwrap_or_default()
}

/// Whether two field values are equivalent after normalization.
pub(crate) fn values_equivalent(old_value: &Value, new_value: &Value) -> bool {
    match (old_value, new_value) {
        (Value::String(a), Value::String(b)) => a.trim() == b.trim(),
        (Value::Null, Value::Null) => true,
        (Value::Bool(a), Value::Bool(b)) => a == b,
        (Value::String(_), Value::Null)
        | (Value::Null, Value::String(_))
        | (Value::Bool(_), Value::Null)
        | (Value::Null, Value::Bool(_))
        | (Value::String(_), Value::Bool(_))
        | (Value::Bool(_), Value::String(_)) => false,
        _ => encoded_value(old_value) == encoded_value(new_value),
    }
}

/// Compact display string matching `compact_value` in `review_evidence.py`.
pub(crate) fn compact_value(value: &Value) -> String {
    let normalized = normalized_value(value);
    match &normalized {
        Value::Null => "—".to_owned(),
        Value::String(s) if s.is_empty() => "—".to_owned(),
        Value::String(_) | Value::Number(_) | Value::Bool(_) => js_string(&normalized),
        Value::Array(_) | Value::Object(_) => {
            let encoded = serde_json::to_string(&normalized).unwrap_or_default();
            if encoded.chars().count() > 42 {
                let prefix: String = encoded.chars().take(39).collect();
                format!("{prefix}…")
            } else {
                encoded
            }
        }
    }
}

/// Replace runs of `_` / `-` with a single space and uppercase word starts (`_humanize`).
pub(crate) fn humanize(value: &str) -> String {
    let mut spaced = String::with_capacity(value.len());
    let mut in_sep = false;
    for ch in value.chars() {
        if ch == '_' || ch == '-' {
            if !in_sep {
                spaced.push(' ');
                in_sep = true;
            }
        } else {
            spaced.push(ch);
            in_sep = false;
        }
    }
    let mut out = String::with_capacity(spaced.len());
    let mut prev_is_word = false;
    for ch in spaced.chars() {
        let is_word = ch.is_alphanumeric() || ch == '_';
        if is_word && !prev_is_word {
            for upper in ch.to_uppercase() {
                out.push(upper);
            }
        } else {
            out.push(ch);
        }
        prev_is_word = is_word;
    }
    out
}

/// Matches `format_value` in `review_evidence.py`.
pub(crate) fn format_value(value: &Value) -> String {
    match value {
        Value::Null => "—".to_owned(),
        Value::String(s) if s.is_empty() => "—".to_owned(),
        Value::Bool(true) => "Yes".to_owned(),
        Value::Bool(false) => "No".to_owned(),
        Value::Array(items) => items
            .iter()
            .map(format_value)
            .collect::<Vec<_>>()
            .join(", "),
        Value::Object(map) => map
            .iter()
            .map(|(key, entry)| format!("{}: {}", humanize(key), format_value(entry)))
            .collect::<Vec<_>>()
            .join("; "),
        Value::String(_) | Value::Number(_) => js_string(value),
    }
}

/// Convert a nanometre point object `{xNm, yNm}` to millimetre `(x, y)`.
pub(crate) fn point_mm(point: &Map<String, Value>) -> (f64, f64) {
    let coord = |key: &str| point.get(key).and_then(value_as_f64).unwrap_or(0.0) / NM_PER_MM;
    (coord("xNm"), coord("yNm"))
}

/// Convert a JSON number or numeric string to `f64`, matching Python `float(val or 0)`.
pub(crate) fn value_as_f64(value: &Value) -> Option<f64> {
    match value {
        Value::Number(n) => n.as_f64(),
        Value::String(s) if !s.is_empty() => s.trim().parse::<f64>().ok(),
        Value::Bool(b) => Some(if *b { 1.0 } else { 0.0 }),
        _ => None,
    }
}

/// Convert a JSON number or numeric string to `i64` (for `yNm`/`xNm` sorting).
pub(crate) fn value_as_i64(value: &Value) -> i64 {
    match value {
        Value::Number(n) => n
            .as_i64()
            .or_else(|| n.as_f64().map(|f| f as i64))
            .unwrap_or(0),
        Value::String(s) => s.trim().parse::<i64>().unwrap_or(0),
        Value::Bool(b) => i64::from(*b),
        _ => 0,
    }
}

/// Formatted `"x, y"` text for a non-empty nanometre point object.
pub(crate) fn position_text(value: Option<&Value>) -> Option<String> {
    let map = value.and_then(Value::as_object).filter(|m| !m.is_empty())?;
    let (x, y) = point_mm(map);
    Some(format!("{}, {}", js_f64(x), js_f64(y)))
}

/// Rounded coordinate display matching `_coordinate` in `review_groups.py`.
pub(crate) fn coordinate(value: f64) -> String {
    let scaled = value * 100.0;
    let rounded = if value >= 0.0 {
        (scaled + 0.5).floor() / 100.0
    } else {
        (scaled - 0.5).ceil() / 100.0
    };
    js_f64(rounded)
}

/// Matches `^#(?:PWR|FLG)` (case-insensitive).
pub(crate) fn is_power_ref_prefix(value: &str) -> bool {
    value
        .get(..4)
        .is_some_and(|p| p.eq_ignore_ascii_case("#pwr") || p.eq_ignore_ascii_case("#flg"))
}

/// Matches `^(?:unconnected-|net-\()` on trimmed input (case-insensitive).
pub(crate) fn is_generated_net_name(value: &str) -> bool {
    let trimmed = value.trim();
    trimmed
        .get(..12)
        .is_some_and(|p| p.eq_ignore_ascii_case("unconnected-"))
        || trimmed
            .get(..5)
            .is_some_and(|p| p.eq_ignore_ascii_case("net-("))
}

/// Matches `^value$` (case-insensitive) on trimmed input.
pub(crate) fn is_value_field(name: &str) -> bool {
    name.trim().eq_ignore_ascii_case("value")
}

/// Matches `^(mpn|(manufacturer|mfr\.?|mfg\.?)[\s_-]*part[\s_-]*(number|no\.?)?)$`
/// (case-insensitive) on trimmed input.
pub(crate) fn is_mpn_field(name: &str) -> bool {
    let lower = name.trim().to_ascii_lowercase();
    if lower == "mpn" {
        return true;
    }
    let rest = if let Some(r) = lower.strip_prefix("manufacturer") {
        r
    } else if let Some(r) = lower.strip_prefix("mfr.") {
        r
    } else if let Some(r) = lower.strip_prefix("mfr") {
        r
    } else if let Some(r) = lower.strip_prefix("mfg.") {
        r
    } else if let Some(r) = lower.strip_prefix("mfg") {
        r
    } else {
        return false;
    };
    let rest = rest.trim_start_matches(|ch: char| ch.is_whitespace() || ch == '_' || ch == '-');
    let Some(rest) = rest.strip_prefix("part") else {
        return false;
    };
    let rest = rest.trim_start_matches(|ch: char| ch.is_whitespace() || ch == '_' || ch == '-');
    matches!(rest, "" | "number" | "no" | "no.")
}
