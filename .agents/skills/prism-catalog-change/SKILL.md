---
name: prism-catalog-change
description: Change KiCAD Prism catalog behavior or structure while preserving public payload, hash, file, signed-URL, import, and concurrency contracts.
---

# Change the Prism catalog

Preserve: component payload identity and ordering, revision history, audit
chain validity, revision and placement manifest hashes, inline bundle bytes,
signed asset URL expiry/signatures, CSV column order and bytes, KiCad DBL files
and digests, and import-session/proposal behaviour.

- Required fields, value shapes and import readiness live only in
  `backend/app/services/catalog/field_rules.py`; after changing it run
  `python3 scripts/export_catalog_field_rules.py` and extend
  `frontend/src/lib/catalog-field-rules.cases.json`.
- `TEST_POSTGRES_URL` must be a disposable database distinct from
  `PRISM_DATABASE_URL`.
