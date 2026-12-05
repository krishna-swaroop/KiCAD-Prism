# prism-kicad-cli — the `prism-kicad` binary

The command line of `native/contracts/prism/cli-spec.md` over `prism-bundle`.

- Bump `crate_version` in `src/version.rs` with any output change, and `KICAD_VERSION` with the worker image's KiCad.
- `compare` covers every Design Comparison tab except fabrication; on a source tree it runs the parse stage with only the members compare reads.
- The compare engine comes through `prism-bundle`'s re-export of `prism-projections`, not a direct dependency.
- `src/process.rs` holds the only `unsafe`.
