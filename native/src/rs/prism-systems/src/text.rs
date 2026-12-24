//! Text rules shared by the engine, each matching what the Python engine did.

use serde_json::Value;
use std::borrow::Cow;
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

/// Net names as a reader knows them: KiCad stores `A/B` as `A{slash}B`, for `/` parts sheets.
/// For showing only. Nets are matched, on the copper too, by the name as it is stored.
pub fn spelt(text: &str) -> Cow<'_, str> {
    const ESCAPES: [(&str, &str); 6] = [
        ("{slash}", "/"),
        ("{backslash}", "\\"),
        ("{space}", " "),
        ("{lt}", "<"),
        ("{gt}", ">"),
        ("{colon}", ":"),
    ];
    if !text.contains('{') {
        return Cow::Borrowed(text);
    }
    let shown = ESCAPES
        .iter()
        .fold(text.to_owned(), |t, (from, to)| t.replace(from, to));
    Cow::Owned(shown)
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
    let (mut left, mut right) = (Chunks::new(a), Chunks::new(b));
    loop {
        match (left.next(), right.next()) {
            (Some(x), Some(y)) => {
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
            (None, None) => return Ordering::Equal,
            (Some(_), None) => return Ordering::Greater,
            (None, Some(_)) => return Ordering::Less,
        }
    }
}

enum Chunk<'a> {
    Number(&'a str),
    Text(&'a str),
}

/// Zero-allocation iterator matching Python's `re.split(r"(\d+)", text)`:
/// text, digits, text, …, starting and ending with text.
struct Chunks<'a> {
    text: &'a str,
    index: usize,
    expect_text: bool,
    done: bool,
}

impl<'a> Chunks<'a> {
    fn new(text: &'a str) -> Self {
        Self {
            text,
            index: 0,
            expect_text: true,
            done: false,
        }
    }
}

impl<'a> Iterator for Chunks<'a> {
    type Item = Chunk<'a>;

    fn next(&mut self) -> Option<Self::Item> {
        if self.done {
            return None;
        }
        let bytes = self.text.as_bytes();
        let start = self.index;
        if self.expect_text {
            while self.index < bytes.len() && !bytes[self.index].is_ascii_digit() {
                self.index += 1;
            }
            if self.index == bytes.len() {
                self.done = true;
            } else {
                self.expect_text = false;
            }
            Some(Chunk::Text(&self.text[start..self.index]))
        } else {
            while self.index < bytes.len() && bytes[self.index].is_ascii_digit() {
                self.index += 1;
            }
            self.expect_text = true;
            Some(Chunk::Number(&self.text[start..self.index]))
        }
    }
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

#[cfg(test)]
mod spelling {
    use super::spelt;

    #[test]
    fn a_net_reads_as_its_label_was_written() {
        assert_eq!(spelt("JTAG_TMS{slash}SWDIO"), "JTAG_TMS/SWDIO");
        assert_eq!(spelt("~{RESET}"), "~{RESET}");
        assert_eq!(spelt("/IO/CLK"), "/IO/CLK");
    }
}
