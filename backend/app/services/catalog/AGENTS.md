# Catalog package

## Rules

- Modules depend downward only: pure foundation, then persistence, then domain
  operations, then wiring (`collaborators.py`) and facades.
- No mixins, no `__getattr__` delegation, no collaborator holding a reference
  back to the facade.
- Collaborators take `conn` (and `runtime` where files are touched) and never
  commit; facades own transactions. Exception: batch preview generation commits
  per component for durability.
- Component identity is normalized and looked up only in `component_identity.py`.
- Paginated catalog and remote-head lists end `ORDER BY` with immutable
  component identity (a stable-dataset total order, not snapshot isolation).

## Contracts that must not move

- Revision manifest hashes, audit-chain hashes, preview fingerprints.
- DBL bundle layout, column order and file names.
- Release gating is fail-closed; review/release records are append-only. Bulk
  library imports release only through `release_trusted_import`, which applies
  the same gates.
- Canonical asset paths under the store root (`asset_files.py`, `runtime.py`).
