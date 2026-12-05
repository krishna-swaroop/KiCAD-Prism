# Supply UI

## Rules

- The UI computes no supply figure. Totals, status, boards buildable, cost,
  findings and forecasts come from the API as they are, so the Dashboard, the
  project tab, the BOM and the KiCad panel never disagree.
- No prose: labels, numbers and states only, no helper sentences or explaining
  hover hints.
- Never spell a status or format a price, date or time in a component; use
  `supply-format.ts`.
- Tables that can pass a few hundred rows use `useWindowedRows`; every
  scrolling area carries `themed-scrollbar`.
- Every read goes through `useLoaded`; never fetch in a raw `useEffect`.
  Polling is `refreshEvery` with `refreshWhile`; writes are wrapped in
  `changesSupply`.
- Keep old URL addresses working when a place moves (`supply-views.ts`).
- Dialog forms mount only while open, so they reset without effects; connector
  form rules live in `connector-form-model.ts`.
- The KiCad panel imports only `vendor-colors.ts` from here.
- Tests build data with `supply-test-fixtures.ts` and
  `forecast-test-fixtures.ts`, not literal objects.
