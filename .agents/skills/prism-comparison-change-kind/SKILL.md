---
name: prism-comparison-change-kind
description: Extend KiCAD Prism design-comparison parsing, semantics, review grouping, facts, focus, or presentation across backend and frontend. Use when a PCB or schematic difference is missing, misclassified, or not reviewable.
---

# Extend design-comparison semantics

Trace one real change payload first; the row, facts and focus target may come
from different modules. Most new distinctions are a reason, category, fact or
review-group policy, not a new `KiCadChangeKind`; extend that union only when
lifecycle behaviour differs at every consumer.

A new object kind is three hops:

1. Emit it in `native/src/rs/prism-projections/src/board_objects/` (kind names
   from `native/src/tsp/prism/board-objects-a0.tsp`, spelled with `-`). Derive
   base and head independently; absence on one side stays absence.
2. Classify it in `native/src/rs/prism-projections/src/compare/result/objects.rs`
   (category, primary/secondary).
3. Add a row to
   `frontend/src/components/design-comparison/comparison-change-kinds.ts` and
   its expectation in
   `frontend/src/components/design-comparison/comparison-change-kinds.test.ts`.

- A new target role: `DesignCompareTargetRole` in a new version of
  `native/src/tsp/prism/design-compare-a1.tsp`, mirrored in
  `frontend/src/components/design-comparison/design-compare-result.ts`.
- A new reason code: verbs in
  `frontend/src/components/design-comparison/comparison-change-vocabulary.ts`, facts in
  `frontend/src/components/design-comparison/comparison-change-facts.ts`.
- Do not add `bbox` to the PROJECT_DIFF item payload.
