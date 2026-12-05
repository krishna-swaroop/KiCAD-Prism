---
name: prism-viewer-rebuild
description: Rebuild and verify KiCAD Prism's committed ECAD viewer and parser outputs from the sibling ecad-viewer checkout. Use after upstream viewer/parser changes or when committed artifacts appear stale.
---

# Rebuild vendored ECAD artifacts

Run `./scripts/build-ecad-viewer.sh`. A parser-only or viewer-only source change
both need it: the browser viewer bundles its own parser copy.

- Do not commit artifacts whose provenance reports dirty input.
- Review the generated diff: the manifest's source commit, tree digest, artifact
  digests and dirty flag must match the intended sibling checkout.
- A changed upstream baseline updates `scripts/ecad-viewer-upstream.lock` in the
  same change.
- Commit generated outputs with the source change that requires them. Frontend
  failures that persist after a clean rebuild are real regressions.
