# native/ — Prism's KiCad parser and design bundle (Rust)

Design: `docs/architecture/adr-native-design-bundle.md`; contracts start at `contracts/prism/README.md`.

- `src/rs/prism-kicad-*` crates are imported MIT code; every other crate is Prism's, Apache-2.0.
- The imported `README.md`, `ARCHITECTURE.md` and `docs/` describe the fork, including a Python provider that was not imported.
