# Backend services

Read `AGENTS.md` at the repository root first.

## Catalog

The three `component_catalog_*` modules do not say which to use by name:
`component_catalog_domain.py` is the facade, and the behaviour lives in
`catalog/` (map: `backend/app/services/catalog/AGENTS.md`).

Do not extend the inheritance split casually. For a new capability, prefer a
narrow collaborator with a public API that workers and HTTP handlers can both
use.

Schemas change only through a numbered ledger step, never DDL in a service.
The catalog is forward-only: a new built-in metadata field or a base-table
change is a new step.

A catalog job that checkpoints must tolerate resumption and must not repeat
completed work after a lease is reclaimed.

Audit identity comes from the session, never from the request payload.

## Project revisions

- Locating a project in its repository, resolving refs and materializing files
  at a commit go through `project_revision.py` only; no other
  `rev-parse --show-toplevel`, `.git` walk-up or `git archive | tar`.
- `project_revision.is_generated` is the one rule for which files are design
  sources; add no other suffix or autosave filter next to a reader.
- `kicad_noise_service.py` stays stdlib-only: the desktop agent loads it by
  path.
- Do not filter a project's history by directory alone
  (`project_history_scope.py`).

## KiCad libraries

- Never build a path into `.kicad-prism/libraries`; KiCad path variables come
  from the `kicad_libraries.current()` snapshot.
- A cache of KiCad output keys on `current().fingerprints(<variables its input
  uses>)`, or runs with `kicad_cli(libraries=NO_LIBRARIES)`. Read the
  environment only through the snapshot, and never put a value in a
  fingerprint.
- Anything that writes a library's folder or store runs as a job holding the
  `kicad-library:<name>` lock.
- Read KiCad text through `kicad_library_reader.py`; add no other balancer or
  property regex.

## Design comparison

- A change kind's category and primary/secondary stay on the backend
  (`native/src/rs/prism-projections/src/compare/result/objects.rs`); the
  frontend kind table holds domain, noun and traits only.
- There are two component ids on purpose: the semantic index keys a component
  by `(reference, symbol UUID)`, design comparison by designator, because
  symbol UUIDs may change across revisions. Unifying them would change every
  cached index's `componentUid` and the variant join.
- The viewer must never infer the old route from the comparison object; each
  revision carries its own geometry.
- `superseded_store_cleanup.py` deliberately leaves the Design Comparison
  revision cache alone: source-tree comparisons and the fabrication plot still
  use it.

## Comments and trackers

- HTTP snapshots are the content authority; a tracker failure must never
  prevent local discussion.
- Provider-specific operations belong in a kit in `trackers/providers.py`,
  never in generic handlers.
- Tests plug `StatefulFakeForge` (`backend/tests/tracker_fault_harness.py`) in
  through `install_fake_provider`, not by patching executor privates.
- Read `website/src/content/docs/admin/issue-trackers.md` and
  `docs/tracker-integration/CONTRACTS.md` before changing credential,
  idempotency, remote recovery or authorization behaviour.

## Fabrication viewer

- New behaviour goes in new modules; call `fabrication_compare_service.py`'s
  public functions rather than copying them.
- Gerber and position files are Y-up, the board frame Y-down. The flip is done
  once, in the SVG renderer and in `placement_service.build_view`; do not flip
  again downstream.
- Match columns by meaning, not by name: KiCad and the JLCPCB plugin name the
  same columns differently, and a JLCPCB BOM has a `Designator` column.
- Bump `RENDER_VERSION` whenever `svg()` draws differently, including a change
  to which files make a package. Layer URLs are cached for a year as immutable;
  without the bump browsers keep the old drawing.
