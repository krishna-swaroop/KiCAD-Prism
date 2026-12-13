use super::*;

impl<'a> Lexer<'a> {
    /// Create a lexer over UTF-8 source text.
    #[must_use]
    pub const fn new(source: &'a str) -> Self {
        Self {
            source,
            position: Position::START,
            line_start: 0,
            finished: false,
        }
    }

    /// Current scanner position.
    #[must_use]
    pub const fn position(&self) -> Position {
        self.position
    }

    fn scan_token(&mut self) -> Result<Option<Token<'a>>, Error> {
        self.skip_layout();
        if self.position.offset >= self.source.len() {
            return Ok(None);
        }
        let start = self.position;
        match self.source.as_bytes()[start.offset] {
            b'(' => Ok(Some(self.single_byte_token(start, TokenKind::Left))),
            b')' => Ok(Some(self.single_byte_token(start, TokenKind::Right))),
            b'"' => self.scan_quoted(start).map(Some),
            _ => Ok(Some(self.scan_atom(start))),
        }
    }

    fn single_byte_token(&mut self, start: Position, kind: TokenKind) -> Token<'a> {
        self.advance_ascii_run(start.offset + 1);
        Token {
            kind,
            lexeme: &self.source[start.offset..start.offset + 1],
            position: start,
        }
    }

    fn skip_layout(&mut self) {
        loop {
            self.skip_whitespace();
            if !self.starts_line_comment() {
                return;
            }
            self.skip_line_comment();
        }
    }

    fn skip_whitespace(&mut self) {
        while self.position.offset < self.source.len() {
            let offset = self.position.offset;
            match self.source.as_bytes()[offset] {
                b' ' | b'\t' | 0x0b | 0x0c => self.skip_ascii_horizontal_space(),
                b'\r' | b'\n' => self.advance_newline(),
                byte if byte.is_ascii() => break,
                _ => {
                    let character = self.current_non_ascii_char();
                    if !character.is_whitespace() {
                        break;
                    }
                    self.advance_non_ascii(character);
                }
            }
        }
    }

    fn skip_ascii_horizontal_space(&mut self) {
        let mut end = self.position.offset + 1;
        while end < self.source.len()
            && matches!(self.source.as_bytes()[end], b' ' | b'\t' | 0x0b | 0x0c)
        {
            end += 1;
        }
        self.advance_ascii_run(end);
    }

    fn starts_line_comment(&self) -> bool {
        self.position.offset < self.source.len()
            && self.source.as_bytes()[self.position.offset] == b'#'
            && self.source[self.line_start..self.position.offset]
                .trim()
                .is_empty()
    }

    fn skip_line_comment(&mut self) {
        let start = self.position.offset;
        let end = self.source.as_bytes()[start..]
            .iter()
            .position(|byte| matches!(byte, b'\r' | b'\n'))
            .map_or(self.source.len(), |relative| start + relative);
        self.advance_text_run(end);
    }

    fn scan_quoted(&mut self, start: Position) -> Result<Token<'a>, Error> {
        self.advance_ascii_run(start.offset + 1);
        while self.position.offset < self.source.len() {
            let offset = self.position.offset;
            match self.source.as_bytes()[offset] {
                b'"' => {
                    self.advance_ascii_run(offset + 1);
                    return Ok(Token {
                        kind: TokenKind::QuotedString,
                        lexeme: &self.source[start.offset..self.position.offset],
                        position: start,
                    });
                }
                b'\\' => {
                    self.advance_ascii_run(offset + 1);
                    self.advance_one_scalar();
                }
                b'\r' | b'\n' => self.advance_newline(),
                byte if byte.is_ascii() => self.advance_quoted_ascii_run(),
                _ => {
                    let character = self.current_non_ascii_char();
                    self.advance_non_ascii(character);
                }
            }
        }
        Err(Error::at(
            ErrorPhase::Lex,
            ErrorKind::UnterminatedString,
            "Unterminated delimited string",
            start,
        ))
    }

    fn advance_quoted_ascii_run(&mut self) {
        let mut end = self.position.offset + 1;
        while end < self.source.len()
            && self.source.as_bytes()[end].is_ascii()
            && !matches!(self.source.as_bytes()[end], b'"' | b'\\' | b'\r' | b'\n')
        {
            end += 1;
        }
        self.advance_ascii_run(end);
    }

    fn scan_atom(&mut self, start: Position) -> Token<'a> {
        while self.position.offset < self.source.len() {
            let offset = self.position.offset;
            let byte = self.source.as_bytes()[offset];
            if byte.is_ascii() {
                if byte.is_ascii_whitespace() || matches!(byte, b'(' | b')') {
                    break;
                }
                self.advance_atom_ascii_run();
            } else {
                let character = self.current_non_ascii_char();
                if character.is_whitespace() {
                    break;
                }
                self.advance_non_ascii(character);
            }
        }
        let lexeme = &self.source[start.offset..self.position.offset];
        Token {
            kind: classify_bare_token(lexeme),
            lexeme,
            position: start,
        }
    }

    fn advance_atom_ascii_run(&mut self) {
        let mut end = self.position.offset + 1;
        while end < self.source.len() {
            let candidate = self.source.as_bytes()[end];
            if !candidate.is_ascii()
                || candidate.is_ascii_whitespace()
                || matches!(candidate, b'(' | b')')
            {
                break;
            }
            end += 1;
        }
        self.advance_ascii_run(end);
    }

    fn current_non_ascii_char(&self) -> char {
        self.source[self.position.offset..]
            .chars()
            .next()
            .expect("offset is in bounds and source is valid UTF-8")
    }

    fn advance_one_scalar(&mut self) {
        let offset = self.position.offset;
        if offset >= self.source.len() {
            return;
        }
        match self.source.as_bytes()[offset] {
            b'\r' | b'\n' => self.advance_newline(),
            byte if byte.is_ascii() => self.advance_ascii_run(offset + 1),
            _ => {
                let character = self.current_non_ascii_char();
                self.advance_non_ascii(character);
            }
        }
    }

    fn advance_newline(&mut self) {
        let offset = self.position.offset;
        if self.source.as_bytes()[offset] == b'\r'
            && self.source.as_bytes().get(offset + 1) == Some(&b'\n')
        {
            self.position.offset += 2;
        } else {
            self.position.offset += 1;
        }
        self.position.line += 1;
        self.position.column = 1;
        self.line_start = self.position.offset;
    }

    fn advance_ascii_run(&mut self, end: usize) {
        debug_assert!(end >= self.position.offset);
        debug_assert!(
            self.source.as_bytes()[self.position.offset..end]
                .iter()
                .all(u8::is_ascii)
        );
        debug_assert!(
            !self.source.as_bytes()[self.position.offset..end]
                .iter()
                .any(|byte| matches!(byte, b'\r' | b'\n'))
        );
        self.position.column += end - self.position.offset;
        self.position.offset = end;
    }

    fn advance_non_ascii(&mut self, character: char) {
        debug_assert!(!character.is_ascii());
        self.position.offset += character.len_utf8();
        self.position.column += 1;
    }

    fn advance_text_run(&mut self, end: usize) {
        debug_assert!(
            !self.source.as_bytes()[self.position.offset..end]
                .iter()
                .any(|byte| matches!(byte, b'\r' | b'\n'))
        );
        self.position.column += self.source[self.position.offset..end].chars().count();
        self.position.offset = end;
    }

    /// Fast-skip the body of a balanced list whose head was already consumed,
    /// returning the exact `Position` of its closing `)` and advancing past it.
    ///
    /// The byte walk follows this lexer's token rules exactly (quotes inside
    /// atoms, vertical tabs, `#` line comments, escapes). It stops without
    /// moving the lexer where the token stream has to decide: a nested list
    /// that may be `teardrops`, nesting past `max_depth`, or malformed input.
    /// On a stop, `chain` holds the start offsets of the nested lists still
    /// open at that point, in source order.
    pub(crate) fn skip_balanced_list_body(
        &mut self,
        current_depth: usize,
        max_depth: usize,
        chain: &mut Vec<usize>,
    ) -> Result<Position, SkipStop> {
        let state = scan_balanced_body(
            self.source,
            self.position,
            self.line_start,
            current_depth,
            max_depth,
            chain,
        )?;
        let close_pos = state.close_position(self.source, self.position);
        self.position = Position {
            offset: close_pos.offset + 1,
            line: close_pos.line,
            column: close_pos.column + 1,
        };
        self.line_start = state.line_start;
        Ok(close_pos)
    }

    pub(super) fn advance_to(&mut self, end: usize) {
        while self.position.offset < end {
            let offset = self.position.offset;
            match self.source.as_bytes()[offset] {
                b'\r' | b'\n' => self.advance_newline(),
                byte if byte.is_ascii() => {
                    let mut run_end = offset + 1;
                    while run_end < end
                        && self.source.as_bytes()[run_end].is_ascii()
                        && !matches!(self.source.as_bytes()[run_end], b'\r' | b'\n')
                    {
                        run_end += 1;
                    }
                    self.advance_ascii_run(run_end);
                }
                _ => {
                    let character = self.current_non_ascii_char();
                    self.advance_non_ascii(character);
                }
            }
        }
    }
}

/// Why [`Lexer::skip_balanced_list_body`] stopped before the closing `)`.
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub(crate) enum SkipStop {
    /// A nested list opens at this byte offset that the token stream must
    /// read: it may be `teardrops`, whose bare-field quirk changes how `)`
    /// pair up, or it nests past `max_depth`.
    Blocked(usize),
    /// An unterminated string or a missing `)`. The token stream reports it.
    Malformed,
}

struct FastSkipState {
    close_offset: usize,
    newlines: usize,
    line_start: usize,
}

impl FastSkipState {
    fn close_position(&self, source: &str, start: Position) -> Position {
        let column = if self.newlines == 0 {
            start.column + scalar_count(&source[start.offset..self.close_offset])
        } else {
            1 + scalar_count(&source[self.line_start..self.close_offset])
        };
        Position {
            offset: self.close_offset,
            line: start.line + self.newlines,
            column,
        }
    }
}

fn scalar_count(slice: &str) -> usize {
    if slice.is_ascii() {
        slice.len()
    } else {
        slice.chars().count()
    }
}

/// Byte walk over a list body that follows the lexer's token rules exactly.
struct BodyCursor<'a> {
    source: &'a str,
    offset: usize,
    newlines: usize,
    line_start: usize,
    in_atom: bool,
}

fn scan_balanced_body(
    source: &str,
    start: Position,
    line_start: usize,
    current_depth: usize,
    max_depth: usize,
    chain: &mut Vec<usize>,
) -> Result<FastSkipState, SkipStop> {
    chain.clear();
    let mut cursor = BodyCursor {
        source,
        offset: start.offset,
        newlines: 0,
        line_start,
        in_atom: false,
    };
    while let Some(&byte) = source.as_bytes().get(cursor.offset) {
        match byte {
            b'(' => cursor.open(chain, current_depth, max_depth)?,
            b')' => {
                if chain.pop().is_none() {
                    return Ok(cursor.finish());
                }
                cursor.step(1, false);
            }
            b'"' if !cursor.in_atom => cursor.skip_quoted()?,
            b'#' if !cursor.in_atom && cursor.at_line_comment() => cursor.skip_line_comment(),
            b'\r' | b'\n' => cursor.newline(),
            _ => cursor.step_other(byte),
        }
    }
    Err(SkipStop::Malformed)
}

impl BodyCursor<'_> {
    fn bytes(&self) -> &[u8] {
        self.source.as_bytes()
    }

    fn finish(self) -> FastSkipState {
        FastSkipState {
            close_offset: self.offset,
            newlines: self.newlines,
            line_start: self.line_start,
        }
    }

    fn step(&mut self, len: usize, in_atom: bool) {
        self.offset += len;
        self.in_atom = in_atom;
    }

    fn open(
        &mut self,
        chain: &mut Vec<usize>,
        current_depth: usize,
        max_depth: usize,
    ) -> Result<(), SkipStop> {
        // `chain.len() + 1` lists are open inside the skipped one once this
        // one is pushed; leave anything near the depth limit to the scanner,
        // which reports it.
        let past_depth_limit = current_depth.saturating_add(chain.len() + 1) > max_depth;
        if past_depth_limit || may_open_teardrops(self.bytes(), self.offset + 1) {
            return Err(SkipStop::Blocked(self.offset));
        }
        chain.push(self.offset);
        self.step(1, false);
        Ok(())
    }

    fn at_line_comment(&self) -> bool {
        self.source[self.line_start..self.offset].trim().is_empty()
    }

    fn skip_line_comment(&mut self) {
        let rest = &self.bytes()[self.offset..];
        let len = rest
            .iter()
            .position(|byte| matches!(byte, b'\r' | b'\n'))
            .unwrap_or(rest.len());
        self.step(len, false);
    }

    fn newline(&mut self) {
        let crlf =
            self.bytes()[self.offset] == b'\r' && self.bytes().get(self.offset + 1) == Some(&b'\n');
        self.step(1 + usize::from(crlf), false);
        self.newlines += 1;
        self.line_start = self.offset;
    }

    /// A vertical tab is layout between tokens but part of an atom
    /// (`scan_atom` stops only on `is_ascii_whitespace`), so it keeps the
    /// current atom state.
    fn step_other(&mut self, byte: u8) {
        match byte {
            0x0b => self.step(1, self.in_atom),
            b' ' | b'\t' | 0x0c => self.step(1, false),
            _ if byte.is_ascii() => self.step(1, true),
            _ => {
                let character = self.source[self.offset..]
                    .chars()
                    .next()
                    .expect("offset is on a char boundary");
                self.step(character.len_utf8(), !character.is_whitespace());
            }
        }
    }

    fn skip_quoted(&mut self) -> Result<(), SkipStop> {
        self.offset += 1;
        while let Some(&byte) = self.bytes().get(self.offset) {
            match byte {
                b'"' => {
                    self.offset += 1;
                    return Ok(());
                }
                b'\\' => self.skip_escape()?,
                b'\r' | b'\n' => self.newline(),
                _ => self.offset += 1,
            }
        }
        Err(SkipStop::Malformed)
    }

    fn skip_escape(&mut self) -> Result<(), SkipStop> {
        self.offset += 1;
        match self.bytes().get(self.offset) {
            None => Err(SkipStop::Malformed),
            Some(b'\r' | b'\n') => {
                self.newline();
                Ok(())
            }
            Some(_) => {
                self.offset += 1;
                Ok(())
            }
        }
    }
}

/// True when the list opened just before `offset` may have the head
/// `teardrops`. Anything not plainly decided here (a comment, a non-ASCII
/// byte, an escaped quoted head) counts as a possible match.
fn may_open_teardrops(bytes: &[u8], mut offset: usize) -> bool {
    while bytes
        .get(offset)
        .is_some_and(|byte| matches!(byte, b' ' | b'\t' | 0x0b | 0x0c | b'\r' | b'\n'))
    {
        offset += 1;
    }
    let rest = &bytes[offset..];
    match rest.first() {
        Some(b'"') => quoted_head_may_be_teardrops(&rest[1..]),
        Some(&byte) if byte == b'#' || !byte.is_ascii() => true,
        _ => rest.starts_with(b"teardrops"),
    }
}

fn quoted_head_may_be_teardrops(text: &[u8]) -> bool {
    match text.iter().position(|byte| matches!(byte, b'"' | b'\\')) {
        Some(end) if text[end] == b'"' => &text[..end] == b"teardrops",
        _ => true,
    }
}

impl<'a> Iterator for Lexer<'a> {
    type Item = Result<Token<'a>, Error>;

    fn next(&mut self) -> Option<Self::Item> {
        if self.finished {
            return None;
        }
        match self.scan_token() {
            Ok(Some(token)) => Some(Ok(token)),
            Ok(None) => {
                self.finished = true;
                None
            }
            Err(error) => {
                self.finished = true;
                Some(Err(error))
            }
        }
    }
}
