# prism-projections — Prism's design-bundle projections

One module per `projections/*.json` member of the design bundle; each producer reads the single parsed model and returns its contract from `prism-kicad-contracts`.

- The object diff under `src/compare/` is a port of the retired Node `ecad-diff`.
- The compare engine reads no bundle, no KiCad file and no repository.
