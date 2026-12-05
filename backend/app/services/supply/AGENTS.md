# Supply package

Read `AGENTS.md` at the repository root first.

## Rules

- **Supply data never enters component revisions.** Revisions are hashed;
  prices change daily.
- **A decrease in stock is "observed net decrease", never consumption.**
  Transfers and reporting caps look the same.
- **Approval is `supply_access.is_approver`**, never a role comparison.
- **A manufacturer argument is a hint, never a filter.** Prism decides who is
  the same manufacturer, using its alias table.
- **The manufacturer part is the spine.** A feature that needs part data reads
  it from there; no feature keeps its own copy.
- **Adapters follow the provider's published API description**, and their
  fixtures say where they come from. Prefer a recorded answer to a
  schema-shaped fixture.
- **Network providers do not touch the database or log credentials.** They
  return models or raise `ProviderError`; callers decide what to store.
- **Credentials go through `credentials.py` only.** Reads say which are set,
  never their values; no plaintext fallback.
- **Quota is a budget, not an error.** Spend only through `ledger.try_spend`.
