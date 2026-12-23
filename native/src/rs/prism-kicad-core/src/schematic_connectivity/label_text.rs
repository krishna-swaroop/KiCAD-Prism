//! A label's connection name: KiCad names a label's net from its shown text,
//! unescaped (`UnescapeString`) and escaped again for net names
//! (`SCH_LABEL_BASE::GetShownText`, `EscapeString(…, CTX_NETNAME)`), so a
//! label written `A/B` and one written `A{slash}B` name one net. The net name
//! writers escape `/` again.

/// `text` with KiCad's `{token}` escapes replaced by their characters. A
/// brace after `$`, `~`, `^` or `_` opens a variable or markup, not an escape.
pub(crate) fn unescape(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut previous = None;
    let mut rest = text;
    while let Some(character) = rest.chars().next() {
        let after = &rest[character.len_utf8()..];
        let escape = if character == '{' && !matches!(previous, Some('$' | '~' | '^' | '_')) {
            escape_at(after)
        } else {
            None
        };
        match escape {
            Some((replacement, tail)) => {
                out.push(replacement);
                previous = Some('}');
                rest = tail;
            }
            None => {
                out.push(character);
                previous = Some(character);
                rest = after;
            }
        }
    }
    out
}

/// KiCad's escape tokens and the characters they stand for.
const ESCAPES: [(&str, char); 14] = [
    ("dblquote", '"'),
    ("quote", '\''),
    ("lt", '<'),
    ("gt", '>'),
    ("backslash", '\\'),
    ("slash", '/'),
    ("bar", '|'),
    ("comma", ','),
    ("colon", ':'),
    ("space", ' '),
    ("dollar", '$'),
    ("tab", '\t'),
    ("return", '\n'),
    ("brace", '{'),
];

/// The character of the escape whose name starts `text`, and what follows it.
fn escape_at(text: &str) -> Option<(char, &str)> {
    ESCAPES.iter().find_map(|&(name, character)| {
        let tail = text.strip_prefix(name)?.strip_prefix('}')?;
        Some((character, tail))
    })
}

#[cfg(test)]
mod tests {
    use super::unescape;

    #[test]
    fn escapes_become_their_characters_and_formatting_stays() {
        assert_eq!(unescape("VPP{slash}MCLR"), "VPP/MCLR");
        assert_eq!(unescape("A{colon}B{space}C"), "A:B C");
        assert_eq!(unescape("~{RESET}"), "~{RESET}");
        assert_eq!(unescape("BUS{A B}"), "BUS{A B}");
        assert_eq!(unescape("D{open"), "D{open");
        assert_eq!(unescape("x{a{slash}b}"), "x{a/b}");
    }

    #[test]
    fn deeply_nested_braces_do_not_exhaust_the_stack() {
        let open = "{".repeat(100_000);
        assert_eq!(unescape(&open), open);
    }
}
