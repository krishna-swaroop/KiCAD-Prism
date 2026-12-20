//! Safe recursive-descent evaluator for Gerber RS-274X aperture macro expressions.
//!
//! Matches `_compile_macro_expression` / `_evaluate` in `fabrication_compare_service.py`:
//! supports numeric literals, `$1`/`$2`/... instantiation arguments (1-indexed),
//! binary `+`, `-`, `*`/`x`/`X`, `/`, unary `+`/`-`, and parentheses.

/// Maximum recursion depth for parenthesised/unary expressions to prevent stack overflow
/// on adversarial inputs.
const MAX_DEPTH: usize = 64;

/// Evaluate one Gerber aperture-macro expression against `args`.
/// Returns `None` on syntax error, missing argument, division by zero, or non-finite value.
#[must_use]
pub fn evaluate(expression: &str, args: &[f64]) -> Option<f64> {
    let bytes = expression.as_bytes();
    let mut parser = Parser {
        bytes,
        pos: 0,
        args,
        depth: 0,
    };
    parser.skip_ws();
    if parser.pos >= parser.bytes.len() {
        return None;
    }
    let value = parser.parse_additive()?;
    parser.skip_ws();
    if parser.pos != parser.bytes.len() || !value.is_finite() {
        return None;
    }
    Some(value)
}

struct Parser<'a> {
    bytes: &'a [u8],
    pos: usize,
    args: &'a [f64],
    depth: usize,
}

impl<'a> Parser<'a> {
    fn skip_ws(&mut self) {
        while self.pos < self.bytes.len() && self.bytes[self.pos].is_ascii_whitespace() {
            self.pos += 1;
        }
    }

    fn peek(&self) -> Option<u8> {
        self.bytes.get(self.pos).copied()
    }

    fn parse_additive(&mut self) -> Option<f64> {
        let mut left = self.parse_multiplicative()?;
        loop {
            self.skip_ws();
            match self.peek() {
                Some(b'+') => {
                    self.pos += 1;
                    let right = self.parse_multiplicative()?;
                    left += right;
                }
                Some(b'-') => {
                    self.pos += 1;
                    let right = self.parse_multiplicative()?;
                    left -= right;
                }
                _ => return Some(left),
            }
        }
    }

    fn parse_multiplicative(&mut self) -> Option<f64> {
        let mut left = self.parse_unary()?;
        loop {
            self.skip_ws();
            match self.peek() {
                Some(b'*' | b'x' | b'X') => {
                    self.pos += 1;
                    let right = self.parse_unary()?;
                    left *= right;
                }
                Some(b'/') => {
                    self.pos += 1;
                    let right = self.parse_unary()?;
                    if right == 0.0 {
                        return None;
                    }
                    left /= right;
                }
                _ => return Some(left),
            }
        }
    }

    fn parse_unary(&mut self) -> Option<f64> {
        self.skip_ws();
        match self.peek() {
            Some(b'+') => {
                self.pos += 1;
                self.enter_depth()?;
                let val = self.parse_unary();
                self.depth -= 1;
                val
            }
            Some(b'-') => {
                self.pos += 1;
                self.enter_depth()?;
                let val = self.parse_unary().map(|v| -v);
                self.depth -= 1;
                val
            }
            _ => self.parse_primary(),
        }
    }

    fn enter_depth(&mut self) -> Option<()> {
        if self.depth >= MAX_DEPTH {
            return None;
        }
        self.depth += 1;
        Some(())
    }

    fn parse_primary(&mut self) -> Option<f64> {
        self.skip_ws();
        match self.peek()? {
            b'(' => {
                self.pos += 1;
                self.enter_depth()?;
                let val = self.parse_additive();
                self.depth -= 1;
                let val = val?;
                self.skip_ws();
                if self.peek() != Some(b')') {
                    return None;
                }
                self.pos += 1;
                Some(val)
            }
            b'$' => self.parse_arg(),
            b'0'..=b'9' | b'.' => self.parse_number(),
            _ => None,
        }
    }

    fn parse_arg(&mut self) -> Option<f64> {
        self.pos += 1; // skip '$'
        let start = self.pos;
        while self.pos < self.bytes.len() && self.bytes[self.pos].is_ascii_digit() {
            self.pos += 1;
        }
        if self.pos == start {
            return None;
        }
        let text = std::str::from_utf8(&self.bytes[start..self.pos]).ok()?;
        let index: usize = text.parse().ok()?;
        if index == 0 {
            return None;
        }
        self.args.get(index - 1).copied()
    }

    fn parse_number(&mut self) -> Option<f64> {
        let start = self.pos;
        let mut saw_digit = false;
        while self.pos < self.bytes.len() && self.bytes[self.pos].is_ascii_digit() {
            saw_digit = true;
            self.pos += 1;
        }
        if self.peek() == Some(b'.') {
            self.pos += 1;
            while self.pos < self.bytes.len() && self.bytes[self.pos].is_ascii_digit() {
                saw_digit = true;
                self.pos += 1;
            }
        }
        if !saw_digit {
            return None;
        }
        // Optional scientific notation exponent (e.g. 1e-4)
        if matches!(self.peek(), Some(b'e' | b'E')) {
            let exp_start = self.pos;
            self.pos += 1;
            if matches!(self.peek(), Some(b'+' | b'-')) {
                self.pos += 1;
            }
            let digits_start = self.pos;
            while self.pos < self.bytes.len() && self.bytes[self.pos].is_ascii_digit() {
                self.pos += 1;
            }
            if self.pos == digits_start {
                self.pos = exp_start;
            }
        }
        let text = std::str::from_utf8(&self.bytes[start..self.pos]).ok()?;
        text.parse::<f64>().ok()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn evaluates_basic_expressions() {
        assert_eq!(evaluate("42", &[]), Some(42.0));
        assert_eq!(evaluate("$1+$1", &[0.25]), Some(0.5));
        assert_eq!(evaluate("($1 x 2.0) - $2 / 4", &[1.5, 2.0]), Some(2.5));
        assert_eq!(evaluate("-$1 X 3", &[2.0]), Some(-6.0));
        assert_eq!(evaluate(".5 + 1.5", &[]), Some(2.0));
        assert_eq!(evaluate("1e-2 + $1", &[0.04]), Some(0.05));
    }

    #[test]
    fn rejects_invalid_or_missing_args() {
        assert_eq!(evaluate("", &[]), None);
        assert_eq!(evaluate("$2", &[1.0]), None);
        assert_eq!(evaluate("$0", &[1.0]), None);
        assert_eq!(evaluate("1 / 0", &[]), None);
        assert_eq!(evaluate("foo", &[]), None);
        assert_eq!(evaluate("(1 + 2", &[]), None);
    }
}
