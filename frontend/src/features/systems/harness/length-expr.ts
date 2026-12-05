/**
 * Lengths as calculations (F19): `40 + 30 + 40`, `2 * 150`, `1.2 m`, `5' 3"`, `(100 + 20) cm / 2`.
 * Units are mm (the default), cm, m, in (or `"`) and ft (or `'`); a quantity with a unit
 * followed straight by another number adds to it, as in `5' 3"`. The result is in mm.
 */

const UNITS: Record<string, number> = {
  mm: 1, cm: 10, m: 1000, in: 25.4, inch: 25.4, inches: 25.4, '"': 25.4, ft: 304.8, feet: 304.8, foot: 304.8, "'": 304.8,
};

type Token = { kind: "num"; value: number } | { kind: "unit"; scale: number } | { kind: "op"; op: string };

function tokens(text: string): Token[] | null {
  const out: Token[] = [];
  const re = /\s*(?:(\d+(?:\.\d*)?|\.\d+)|([a-z]+|["'])|([-+*/()]))/giy;
  let at = 0;
  const rest = () => text.slice(at).trim();
  while (rest()) {
    re.lastIndex = at;
    const m = re.exec(text);
    if (!m) return null;
    at = re.lastIndex;
    if (m[1] !== undefined) out.push({ kind: "num", value: Number(m[1]) });
    else if (m[2] !== undefined) {
      const scale = UNITS[m[2].toLowerCase()];
      if (scale === undefined) return null;
      out.push({ kind: "unit", scale });
    } else out.push({ kind: "op", op: m[3] });
  }
  return out;
}

/** The length `text` gives, in mm rounded to 0.01; null when it is not a length. */
export function lengthMm(text: string): number | null {
  const parsed = tokens(text);
  if (!parsed || !parsed.length) return null;
  const list: Token[] = parsed;
  let i = 0;
  const peek = () => list[i];
  const isOp = (op: string) => peek()?.kind === "op" && (peek() as { op: string }).op === op;

  // factor := "-" factor | number unit? | "(" expr ")" unit?
  function factor(): number | null {
    if (isOp("-")) {
      i += 1;
      const v = factor();
      return v === null ? null : -v;
    }
    let value: number | null;
    const t = peek();
    if (t?.kind === "num") {
      i += 1;
      value = t.value;
    } else if (isOp("(")) {
      i += 1;
      value = expr();
      if (value === null || !isOp(")")) return null;
      i += 1;
    } else return null;
    const u = peek();
    if (u?.kind === "unit") {
      i += 1;
      value *= u.scale;
    }
    return value;
  }
  // term := factor (("*" | "/") factor)*
  function term(): number | null {
    let value = factor();
    while (value !== null && (isOp("*") || isOp("/"))) {
      const op = (list[i] as { op: string }).op;
      i += 1;
      const rhs = factor();
      if (rhs === null || (op === "/" && rhs === 0)) return null;
      value = op === "*" ? value * rhs : value / rhs;
    }
    return value;
  }
  // expr := term (("+" | "-") term | term-starting-with-a-number)*
  function expr(): number | null {
    let value = term();
    while (value !== null) {
      if (isOp("+") || isOp("-")) {
        const sign = (list[i] as { op: string }).op === "-" ? -1 : 1;
        i += 1;
        const rhs = term();
        if (rhs === null) return null;
        value += sign * rhs;
      } else if (peek()?.kind === "num" && list[i - 1]?.kind === "unit") {
        const rhs = term();
        if (rhs === null) return null;
        value += rhs;
      } else break;
    }
    return value;
  }

  const value = expr();
  if (value === null || i !== list.length || !Number.isFinite(value)) return null;
  return Math.round(value * 100) / 100;
}
