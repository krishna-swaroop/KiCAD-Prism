//! Text rules shared by the engine, each matching what the Python engine did.

use serde_json::Value;
use std::cmp::Ordering;
use unicode_casefold::UnicodeCaseFold;

/// Unicode full case folding, as Python's `str.casefold`.
pub fn casefold(text: &str) -> String {
    if text.is_ascii() {
        return text.to_ascii_lowercase();
    }
    text.chars().case_fold().collect()
}

/// A finding-key fragment: trimmed, each whitespace run replaced by `_`, and `_` when empty.
pub fn token(text: &str) -> String {
    let mut out = String::new();
    let mut in_space = false;
    for ch in text.trim().chars() {
        if ch.is_whitespace() {
            if !in_space {
                out.push('_');
            }
            in_space = true;
        } else {
            out.push(ch);
            in_space = false;
        }
    }
    if out.is_empty() { "_".to_owned() } else { out }
}

/// A net name without its sheet path (`/Power/VBUS` → `VBUS`), for comparing across boards.
pub fn short(net: &str) -> &str {
    net.rsplit('/').next().unwrap_or(net)
}

/// A pin is connected when it has a net that is not one of KiCad's `unconnected-…` nets.
pub fn connected(net: Option<&str>) -> bool {
    const NONE: &[u8] = b"unconnected-";
    net.is_some_and(|n| {
        !n.is_empty()
            && !n
                .as_bytes()
                .get(..NONE.len())
                .is_some_and(|start| start.eq_ignore_ascii_case(NONE))
    })
}

/// The first `count` characters, as Python's `text[:count]`.
pub fn prefix(text: &str, count: usize) -> String {
    text.chars().take(count).collect()
}

/// Python's `str()` of a JSON value, for messages that name what a client sent.
pub fn py_str(value: &Value) -> String {
    match value {
        Value::Null => "None".to_owned(),
        Value::Bool(true) => "True".to_owned(),
        Value::Bool(false) => "False".to_owned(),
        Value::String(text) => text.clone(),
        other => other.to_string(),
    }
}

/// Natural order: digit runs compare as numbers, the rest as text, a number before text.
pub fn natural(a: &str, b: &str) -> Ordering {
    let (left, right) = (chunks(a), chunks(b));
    for (x, y) in left.iter().zip(&right) {
        let order = match (x, y) {
            (Chunk::Number(p), Chunk::Number(q)) => numeric(p, q),
            (Chunk::Text(p), Chunk::Text(q)) => p.cmp(q),
            (Chunk::Number(_), Chunk::Text(_)) => Ordering::Less,
            (Chunk::Text(_), Chunk::Number(_)) => Ordering::Greater,
        };
        if order != Ordering::Equal {
            return order;
        }
    }
    left.len().cmp(&right.len())
}

enum Chunk<'a> {
    Number(&'a str),
    Text(&'a str),
}

/// Python's `re.split(r"(\d+)", text)`: text, digits, text, …, starting and ending with text.
fn chunks(text: &str) -> Vec<Chunk<'_>> {
    let mut found = Vec::new();
    let mut start = 0;
    let bytes = text.as_bytes();
    let mut index = 0;
    while index < bytes.len() {
        if bytes[index].is_ascii_digit() {
            let end = index
                + bytes[index..]
                    .iter()
                    .take_while(|b| b.is_ascii_digit())
                    .count();
            found.push(Chunk::Text(&text[start..index]));
            found.push(Chunk::Number(&text[index..end]));
            start = end;
            index = end;
        } else {
            index += 1;
        }
    }
    found.push(Chunk::Text(&text[start..]));
    found
}

fn numeric(a: &str, b: &str) -> Ordering {
    let (a, b) = (a.trim_start_matches('0'), b.trim_start_matches('0'));
    a.len().cmp(&b.len()).then_with(|| a.cmp(b))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn natural_order_reads_numbers() {
        let mut pins = vec!["A10", "A2", "B1", "A02", "10", "2"];
        pins.sort_by(|a, b| natural(a, b));
        assert_eq!(pins, ["2", "10", "A2", "A02", "A10", "B1"]);
    }

    #[test]
    fn tokens_and_short_names() {
        assert_eq!(token("  a  b\tc "), "a_b_c");
        assert_eq!(token("   "), "_");
        assert_eq!(short("/Power/VBUS"), "VBUS");
        assert!(!connected(Some("unconnected-(J1-Pad1)")));
        assert!(!connected(None));
        assert_eq!(casefold("Straße"), "strasse");
    }
}
