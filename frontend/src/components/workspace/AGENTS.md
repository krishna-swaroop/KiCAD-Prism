# Library workspace

Two concerns split by filename prefix: `workspace-*` and the folder/project
dialogs are the project workspace; `library-*` is the component library
(catalog authoring, import, release).

## Rules

- `library-component-workspace.tsx` is an orchestration hotspot slated for
  decomposition. Derive from the URL, the loaded record or the selection before
  adding state, and put new work in a sibling module.
- `catalog-client.ts` is the only place that knows `/api/catalog` URLs.
- Lists use the studios' segmented tabs; no helper sentences, only labels,
  counts and `title` hints.
- The frontend requests release transitions; the backend decides them.

## Traps

- Release status is authority-gated: roles decide what a user may do, not the
  status alone (`frontend/src/lib/roles.ts`).
- Catalog jobs are checkpointed and resumable; a stalled-looking job may be
  mid-resume. Poll job state, do not infer from partial results.
- Bulk edit writes many records. Confirm the partial-batch failure mode before
  changing its submission path.
- The metadata dialog always keeps the additional-extras JSON box: field
  definitions are admin-gated, so designers still need ad-hoc keys.
