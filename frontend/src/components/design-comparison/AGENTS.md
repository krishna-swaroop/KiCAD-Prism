# Design comparison

A reviewer must be shown exactly the evidence for a change, and never anything
that could be mistaken for it. Most bugs here are plausible, wrong evidence,
which gets believed.

1. Each revision derives evidence independently. A pane never infers visible
   layers or object identity from the other revision, or a re-layered route
   reads as if it were always on both. The cross-side positional fallback in
   `revision-sources.ts` is camera context only.
2. A selection is shown on exactly the layers it occupies, no more, no fewer.

## Rules

- The URL is the source of truth; viewer readiness lives in the
  `comparison-lifecycle.ts` reducer, not parallel `useState`.
- Only `legacy-v3-result.ts` reads a v3 result field.
- `compare` sends changes ungrouped; grouping and review order happen only in
  `comparison-review-*.ts`.
- Effects belong only in the viewer bridge (`comparison-viewer-host.tsx`,
  `comparison-selection-bridge.ts`, `use-comparison-camera-sync.ts`): the ECAD
  viewer is an imperative element. Everything else is derived.
- Do not add `bbox` to Prism's PROJECT_DIFF item payload; the viewer measures
  painted bounds.

## Traps

- A routing focus temporarily owns layer visibility; re-applying saved layers
  while one is active fights it on every URL update.
- Do not restore copper-only focus: a part group with one copper change and a
  silkscreen annotation would isolate nothing.
- Changes that name no layer (a rule, a netlist edit) contribute nothing to a
  focus and do not veto it.
