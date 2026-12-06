# AGENTS.md

Rules no check can enforce. Rules that can be checked live in
`backend/tests/test_code_rules.py`, `frontend/eslint.config.js` and CI; this file
does not repeat them. Setup and policy: [CONTRIBUTING.md](CONTRIBUTING.md).

## Hard rules

Settled; do not relitigate them in a PR.

- **Frontend state:** source of truth is URL → server state → selection → local
  UI state. Derive a value that exists higher up; never mirror it into
  `useState` and resync it with an effect. Effects are for imperative lifecycles
  (viewers, history, timers) and requests no query owns. A reconciliation effect
  names its triggering transition and has a regression test.
- **Access:** never add a project lookup that ignores the caller's role (use the
  role-aware function in `backend/app/api/projects.py`). Audit identity comes from
  the session, never from the request. Outages fail closed: a limiter, auth or
  provider failure denies the request. A policy change in
  `backend/app/core/policy.py` regenerates the frontend matrix with
  `scripts/export_role_matrix.py`.
- **Revisions:** features read a revision through its design bundle, never KiCad
  files.
- **Scope:** one purpose per change. Cleanup, refactors and drive-by fixes go on
  their own branch; report unrelated work instead of doing it.
- **Large modules** (`backend/app/services/component_catalog_domain.py`,
  `frontend/src/components/workspace/library-component-workspace.tsx`,
  `frontend/src/components/visualizer.tsx`,
  `frontend/src/components/design-comparison/comparison-presentation-shell.tsx`)
  are not patterns: search by symbol, put new behaviour in a narrower module, and
  extract pure shaping before splitting the orchestration.
- **System Builder:** engine logic goes in Rust (`native/src/rs/prism-systems`,
  behind `prism-kicad system`); Python only gathers sources and does I/O.
- **Toolchain:** never replace the published Python toolchain with a sibling
  checkout.
- **Generated files:** never edit or read minified bundles. `frontend/public/ecad-viewer.js`
  and `parser.worker.js` come from the sibling `ecad-viewer` checkout; the
  `prism-semantic-viewer*` files and the analytic WASM come from
  `kicad-prism-viewer/` and `native/src/rs/prism-kicad-wasm` builds.
