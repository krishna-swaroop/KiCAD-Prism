---
name: prism-quality-gate
description: Select, run, and report the KiCAD Prism checks required by a change, then compare coverage with the dev quality gate. Use before declaring work complete or opening a pull request.
---

# Verify a Prism change

`CONTRIBUTING.md` has the local commands; `.github/workflows/dev-quality-gate.yml`
is the authority for required CI. A scoped run is not the full gate.

- Missing dependencies: `python scripts/sync_dependencies.py`, not ad hoc
  installs.
- `--testmon` speeds iteration but cannot see fixtures, migration SQL or
  environment changes; finish with a full run.
- The vendored `frontend/public/ecad-viewer.js` is not the semantic viewer; see
  `.agents/skills/prism-viewer-rebuild/SKILL.md`.

Report each suite as passed, failed or not run with the reason, naming missing
database, Docker, KiCad or sibling-repository coverage. Merge-ready means the
required GitHub gate passed; local results do not replace it.
