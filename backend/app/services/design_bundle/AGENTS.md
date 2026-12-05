# Design bundle

The only Python package that knows the design-bundle format. The contracts in
`native/contracts/prism/` are frozen: never edit them here; a change is an ADR
amendment.

## Rules

- No KiCad parsing in Python. Keying reads Git listings and names only; the
  upgrade step reads a file's `(version …)` and sheet names, nothing more.
- Decide from the exit code and stdout, never stderr; validate every stdout
  document before use.
- Attribute files by anchor, never by directory. No "the board in the
  directory" fallback; the backfill flags instead.
- A stage only moves from `pending` to final for a stored bundle. The job
  resumes from the archive and never re-runs a stage.
