# ADR amendment G: a Python package for tools outside Prism

- **Status:** Accepted (2026-12-23) by the maintainer.
- **Revises:** the parent ADR's decision 6 (CLI and files, not in-process bindings) and its §4 statement that releases no longer publish Python wheels, for external users only.
- **Parent:** [`adr-native-design-bundle.md`](adr-native-design-bundle.md).

## 1. Context

Hertzon, an open-source electromagnetic field solver, wants to import KiCad boards. The board materializer already gives what it needs: exact copper shapes with nets, holes, outline and stackup. The `prism-kicad` CLI does not fit it. The CLI works on a whole project's design bundle, while Hertzon has one `.kicad_pcb` file and no KiCad installation.

## 2. Decision

`native/src/rs/kicad-prism-geometry` is a PyO3 binding of `materialize_project`, released as Python wheels.

1. **External tools only.** Prism's backend keeps using the CLI and bundle members. Nothing in this repository imports the package.
2. **Own version and release.** A `kicad-prism-geometry-v<version>` tag builds wheels for Linux x64, macOS arm64 and Windows x64 and attaches them to a GitHub release. They are not on PyPI.
3. **Contract.** The output is the `kicad_monkey.materialization` document. A change to its schema or content raises the package's version. `document-pin.json` in the package holds the version with digests of the schema and of four boards, and a test of `prism-kicad-core` fails when they change under the same version. `tests/test_hertzon_fields.py` lists the fields Hertzon reads.
4. **Older KiCad files are read directly.** Prism upgrades them with KiCad before the parse (`cli-spec.md` §9.4), and that does not change. An external caller has no such step, so the forms KiCad 7 to 9 write must parse. The tests read a committed board of each version as it is. A board from outside KiCad 7 to 10 is read as well, with the diagnostic `board_format_untested`, which the package adds and bundles do not have. Checked on 2026-12-23 with 38 boards in KiCad 7 to 10 formats: read directly and after `kicad-cli pcb upgrade`, they give identical copper, holes, outline, mask and paste. Silkscreen differs only where KiCad redraws outline-font text or rounds a point by 1 nm.

## 3. Consequences

- Prism's parser must keep reading those older forms, which it did not have to before.
- A pull request that changes the materializer, its contract or the workspace's dependencies builds and tests the Linux wheel. One that changes the package does so on every platform.
- With support for a new KiCad version, raise `NEWEST_FORMAT` in the package and add a board of that version.
- The generator id and every bundle keep their identity: files in the current format give the same output as before.
- `pyo3` joins the workspace's dependencies. `prism-kicad` does not use it.
