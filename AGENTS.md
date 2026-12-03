# AGENTS.md

Canonical, model-neutral navigation and hard rules for coding agents working in
KiCAD Prism. Keep this file short: supported product behavior belongs in public
documentation, and task procedures belong in the focused skills below. Paths
are repo-root relative and CI-verified by `scripts/check_agent_docs.py`.

**Read these before acting, not after:**

- Service topology, storage domains, PostgreSQL schemas, trust boundaries —
  [website/src/content/docs/contribute/architecture.md](website/src/content/docs/contribute/architecture.md).
  Read before changing any service boundary, job class, or persistence path.
- Setup, check suites, branch prefixes, dependency policy —
  [CONTRIBUTING.md](CONTRIBUTING.md). Read before your first command in a fresh
  checkout, and before adding any dependency.

Deeper maps live next to the code they describe. Read the one covering your
change:

| Working in | Read |
| --- | --- |
| Release Studio | `backend/app/release_studio/AGENTS.md` |
| Catalog services | `backend/app/services/AGENTS.md` |
| Supply chain data (backend) | `backend/app/services/supply/AGENTS.md` |
| Supply UI | `frontend/src/features/supply/AGENTS.md` |
| Design comparison | `frontend/src/components/design-comparison/AGENTS.md` |
| Library workspace | `frontend/src/components/workspace/AGENTS.md` |
| Design bundles (backend: keys, store, jobs, reader) | `backend/app/services/design_bundle/AGENTS.md` |
| MCP server (tools, registry, invocation) | `backend/app/services/mcp/AGENTS.md` |
| Native KiCad parser and design bundle (Rust) | `native/AGENTS.md` |
| Projection goldens and the parity runner | `native/parity/AGENTS.md` |

## Task skills

These are model-neutral playbooks. Agents that do not discover repository
skills automatically should open the relevant linked playbook directly.

| Task | Skill |
| --- | --- |
| Select and report verification checks | `.agents/skills/prism-quality-gate/SKILL.md` |
| Add or change an API endpoint | `.agents/skills/prism-api-endpoint/SKILL.md` |
| Add or change an MCP tool | `.agents/skills/prism-mcp-tool/SKILL.md` |
| Change Prism catalog behavior or structure | `.agents/skills/prism-catalog-change/SKILL.md` |
| Extend design-comparison semantics | `.agents/skills/prism-comparison-change-kind/SKILL.md` |
| Rebuild the vendored ECAD viewer/parser | `.agents/skills/prism-viewer-rebuild/SKILL.md` |

## How work reaches a worker

Long-running operations use the job system. A job kind is declared once, next
to its handler, as a `JobKind` (`backend/app/services/job_kinds.py`: pool,
resource slots, lock shape, attempts, priority, and an optional end hook) in
the module's `JOB_KINDS`; callers queue with `KIND.enqueue(payload, subject=...)`.
`backend/app/services/job_handlers.py` registers the kinds (catalog kinds come
from `backend/app/services/catalog_worker_tasks.py`). Jobs are claimed from
PostgreSQL with leases and fencing (`backend/app/services/job_service.py`,
`backend/app/services/job_runtime.py`, whose `JobContext` also carries a
handler's checkpoint) and executed by `backend/app/prism_worker.py` or the
catalog worker. When a job ends, its kind's end hook settles the kind's own
rows; the worker sweeps for rows a dead process left behind. The browser waits on a
job only through `frontend/src/lib/jobs.ts` (`watchPrismJob` on
`/api/jobs/{id}`; `frontend/src/hooks/use-job-watcher.ts` ties a watch to a
component's lifetime).

The authenticated application has two main routes plus a catch-all, all in
`frontend/src/App.tsx`. The root route mounts
`frontend/src/components/workspace.tsx`; the project route mounts
`frontend/src/pages/ProjectDetailPage.tsx`, which lazy-loads feature tabs. Login
and the authentication callback are rendered before this router.

## Feature traces

These are trace anchors, not exhaustive call graphs. Touching a contract at one
hop usually requires checking its consumers and tests.

**Import a project from Git**
`backend/app/api/projects.py` · `backend/app/api/folders.py` →
`backend/app/services/project_import_service.py` (`run_project_analyze_job_v3`
then `run_project_import_job_v3`) →
`backend/app/services/git_remote_access.py` (credentials, host keys, ls-remote) ·
`backend/app/services/git_service.py` ·
`backend/app/services/git_access_service.py` → worker →
`frontend/src/components/import-dialog.tsx` →
`frontend/src/components/workspace.tsx`

**Build a revision's design bundle**
Every feature below reads a revision through its bundle, never KiCad files.
`backend/app/services/design_bundle/jobs.py` (`start_design_bundle_job`, the
`design_bundle` kind) → `backend/app/services/design_bundle/reuse.py` (alias or
build) → `backend/app/services/design_bundle/materialize.py` ·
`backend/app/services/design_bundle/kicad_steps.py` (sources, upgrade, refill)
→ `backend/app/services/design_bundle/cli.py` (`prism-kicad bundle build`, one
stage at a time) → `backend/app/services/design_bundle/store.py` →
`backend/app/services/design_bundle/consumer.py` (what readers call; pending and
failed answers from `backend/app/services/design_bundle/errors.py`) →
`frontend/src/components/design-data-state.tsx`. The CLI's source is
`native/src/rs/prism-kicad-cli`; the paced prebuild is
`backend/app/services/design_bundle/backfill.py`.

**Open the 3D tab**
`backend/app/api/project_viewer_3d.py` →
`backend/app/services/viewer_3d_bundle.py` (the bundle's analytic pack,
stackup and parts GLB) → `frontend/src/components/webgpu-3d-tab.tsx` →
`kicad-prism-viewer/viewer/src/analytic-board.js` (lowering in workers with the
WASM build of `native/src/rs/prism-kicad-wasm`)

**Resolve a KiCad path variable**
`backend/app/api/kicad_libraries_settings.py` (Settings > KiCad libraries) →
`backend/app/services/kicad_library_store.py` (`ws_kicad_libraries`) →
`backend/app/services/kicad_library_fetch.py` (fetch by commit, publish, sweep) ·
`backend/app/services/kicad_library_updates.py` (the scheduled check, started by
`backend/app/prism_worker.py`) → `backend/app/services/kicad_libraries.py` (the
snapshot a job pins in `backend/app/job_runner.py`) →
`backend/app/services/kicad_tools.py` (every KiCad process) ·
`backend/app/services/kicad_variables.py` (which variables a board names) →
`backend/app/services/design_bundle/reader.py` (`models_outdated`) →
`backend/app/services/viewer_3d_bundle.py` (what the 3D tab is told)

**Compare two commits**
`backend/app/api/design_compare.py` →
`backend/app/services/design_compare_service.py` (job, cache, status) →
`backend/app/services/design_compare_bundle_path.py` (`prism-kicad compare`
over each side's bundle or source tree) →
`backend/app/services/project_revision.py` (location, commit, snapshot) →
`backend/app/services/design_compare_artifacts.py` (fabrication) →
`frontend/src/components/history-viewer.tsx` →
`frontend/src/components/design-comparison/design-comparison-workspace.tsx`

**Build a release**
`backend/app/api/release_studio.py` →
`backend/app/services/release_studio_service.py` →
`backend/app/services/release_studio_build_service.py`
(`run_release_studio_build_job`) → `backend/app/release_studio/pipeline.py` →
`backend/app/release_studio/steps.py` · `backend/app/release_studio/jobset.py`
→ `backend/app/release_studio/document_pipeline.py` ·
`backend/app/release_studio/documents/` →
`frontend/src/components/release-studio/ReleaseStudioPanel.tsx`

**Publish a release**
`backend/app/api/release_studio.py` →
`backend/app/services/release_studio_publish_service.py` (approve, package,
forge, record) → `backend/app/services/forge_publish_service.py`
(`GitHubForge` / `GitLabForge`) → `backend/app/services/release_studio_service.py`
(publish record)

**View a fabrication package**
`backend/app/api/fabrication_view.py` (a Release Studio build's package and
committed output folders, both sources) →
`backend/app/services/fabrication_view_service.py` (layers, drill) ·
`backend/app/services/placement_service.py` (parts, BOM check) →
`backend/app/services/fabrication_compare_service.py` (the Gerber parser and
renderer it reuses) →
`frontend/src/components/fabrication-viewer/fabrication-viewer.tsx`, opened from
`frontend/src/components/release-studio/steps/InspectOutputsStep.tsx` and
`frontend/src/components/assets-portal.tsx`

**Author and release a component**
`backend/app/api/catalog_admin.py` →
`backend/app/services/component_catalog_service.py` (runtime alias) →
`backend/app/services/component_catalog_service_postgres.py` and inherited
`backend/app/services/component_catalog_domain.py` behavior →
`backend/app/services/catalog_worker_tasks.py` (catalog worker) →
`frontend/src/components/workspace/library-component-workspace.tsx` ·
`frontend/src/components/workspace/library-release-queue.tsx`

**Comment on a project or comparison**
`backend/app/api/comments.py` →
`backend/app/services/comments_store_writes.py` (writes: authorize, mutate, stream) ·
`backend/app/services/comments_store_service.py` (reads) ·
`backend/app/services/comments_url_service.py` →
`frontend/src/components/comment-panel.tsx` →
`frontend/src/lib/comment-overlays.ts` (overlay shaping) →
`frontend/src/components/visualizer.tsx` (overlay attachment).
Live updates use `backend/app/services/comment_live_events.py` and
`backend/app/services/comment_live_broker.py`; revision binding history lives
in `backend/app/services/comment_anchor_bindings.py`. Read
`docs/architecture/live-comments.md` before changing those contracts.

**Publish a comment as a tracker issue**
`backend/app/services/trackers/promotion.py` →
`backend/app/services/trackers/op_store.py` →
`backend/app/services/trackers/jobs.py` →
`backend/app/services/trackers/connector_runtime.py` →
`backend/app/services/trackers/providers.py`. GitHub and GitLab issue
publication are available; Gitea/Forgejo is account-linking only. See
`website/src/content/docs/admin/issue-trackers.md` for credentials, destinations, and recovery.

**Select a design variant**
`backend/app/services/variant_catalog_service.py` (the bundle catalog) →
the bundle's semantic-index member (the `assembly` block, built by
`prism-kicad`) →
`frontend/src/components/design-variants/variant-selection.ts` (URL owner and
resolution) →
`frontend/src/lib/design-variants.ts` (effective projection) →
`frontend/src/components/visualizer.tsx` ·
`frontend/src/components/engineering-bom-table.tsx` (viewer-side selection)

**Connect boards into a system**
System Builder V4 (`PRISM_SYSTEMS_ENABLED`): `backend/app/api/systems.py` →
`backend/app/systems/store.py` (documents, ETags, audit, releases),
`backend/app/systems/icd.py` + `backend/app/systems/icd_job.py` (the ICD job) and
`backend/app/systems/engine.py`, which gathers sources and calls
`prism-kicad system` (`native/src/rs/prism-systems`: ops, derivation, trace,
change review, releases and the cycle guard; cli-spec.md §5.11). Engine logic
goes in Rust, not Python. `backend/app/systems/addables.py` feeds the Add palette.
UI: `frontend/src/features/systems/` (Systems section, the system page with its
sheet, properties rail and Add palette).

**Run a simulation (experimental, `PRISM_SIM_STUDIO_ENABLED`)**
`backend/app/api/sim_studio.py` → `backend/app/sim_studio/service.py` (setups)
· `backend/app/sim_studio/runs.py` (`sim_run` job, engines from
`backend/sim-engines.lock.json`) →
`frontend/src/components/sim-studio/SimStudioPanel.tsx`. See
`website/src/content/docs/use/simulation-studio.md`.

**Place a symbol from desktop KiCad**
`backend/app/api/remote_provider.py` · `backend/app/api/provider_oauth.py` →
`backend/app/services/provider_auth_service.py` →
`backend/app/services/component_catalog_domain.py` → `frontend/src/panel/`
(separate Vite build, `frontend/vite.config.panel.ts`)

## Hard rules

These are settled. Do not relitigate them in a PR.

### State hierarchy (frontend)

Source of truth, in order: **URL → server/query state → selection → local UI
state.** When a value already exists at a higher tier, derive it at the point of
use instead of mirroring it into `useState` and resynchronizing it with an
effect.

Effects remain appropriate for external or imperative lifecycles such as the
ECAD viewer, browser history, and timers. They may also initiate and cancel an
asynchronous request when no query abstraction owns that lifecycle; local state
may then hold that request's status and result, but must not mirror a loaded
record or prop that is already available. A reconciliation effect, such as
cross-domain selection re-anchoring, must name the triggering transition and
carry regression coverage. Keep dependency and cleanup contracts explicit. If
React Doctor needs a suppression, use the existing
`react-doctor-disable-next-line <rule> - <reason>` convention and explain the
invariant, not the tool workaround.

### Access control

- Never add a project lookup that ignores the caller's role.
  `backend/app/api/projects.py` carries an explicit warning: a role-blind helper
  is one import away from an access-control bypass. Use the role-aware function.
- Who may do what is decided once, in `backend/app/core/policy.py`. Routes
  ask it (through the `require_*` dependencies, `authorized_project`, or
  `require_owner_or_admin`) instead of comparing roles or emails inline. A
  policy change regenerates the frontend matrix with
  `scripts/export_role_matrix.py`.
- Derive audit identity from the authenticated session, never from a
  request-supplied name.
- Never fail open. A limiter, auth, or provider outage denies the request;
  `backend/app/services/rate_limit_service.py` documents why.
- Never put exception detail in an error response. Database errors can carry
  credentials (`backend/app/api/health.py`). Services refuse with typed errors
  that one handler renders as one flat body `{detail, code, ...}`
  (`backend/app/core/errors.py`); guarded writes take `If-Match` and answer
  412/428 (`backend/app/core/preconditions.py`); the browser reads them only
  through `frontend/src/lib/api.ts`. A read a component keeps fresh
  (abort, stale responses, polling while visible, invalidation by key, data
  kept after unmount for a retention window) and any poll or wait on a job
  (`usePoll`, `pollUntil`) go through `frontend/src/lib/server-state.ts`; no
  TanStack Query (decision D21).
- Never pin Git host keys with `accept-new`
  (`backend/app/services/git_remote_access.py`).

### Scope

One purpose per change. Do not fold cleanup, refactoring, or drive-by fixes into
a behavior change — `CONTRIBUTING.md` requires separate branches, and mixing
them makes rollback during alpha stabilization unsafe. If you notice unrelated
work, report it; do not do it.

## Context hotspots

Do not treat these large modules as patterns for new work. Search by symbol and
load the relevant ranges rather than reading them end to end.

- `backend/app/services/component_catalog_domain.py` spans catalog workflow,
  imports, assets, validation, previews, and exports. Put new cohesive behavior
  behind a narrower service or helper when its boundary is clear.
- `frontend/src/components/workspace/library-component-workspace.tsx` combines
  component authoring, evidence, and release state. Prefer a sibling module for
  behavior that does not need its shared orchestration state.
- `frontend/src/components/design-comparison/comparison-presentation-shell.tsx`
  and `frontend/src/components/visualizer.tsx` coordinate imperative viewers.
  Extract pure shaping logic before splitting the orchestration blindly.
- New feature components belong in a feature directory, not loose at
  `frontend/src/components/`.

## Release and experimental boundaries

Release promotion requires reviewed `dev` to `main`, the main commit Quality
gate, and checked-in `docs/releases/<tag>.md`; see `website/src/content/docs/contribute/release-process.md`.
The latest tag is `v4.0.0-alpha`; it superseded the unpublished v3.1 plan.

Never replace the published Python toolchain with a sibling checkout; see
`website/src/content/docs/contribute/dependencies.md`.

## Generated and vendored boundaries

Do not load minified bundles into context or edit them by hand when source is
available.

- `frontend/public/ecad-viewer.js` and `frontend/public/parser.worker.js` come
  from the sibling `ecad-viewer` checkout.
  Use `.agents/skills/prism-viewer-rebuild/SKILL.md`.
- `kicad-prism-viewer/` is Prism's semantic viewer source. Its build writes
  `kicad-prism-viewer/dist/prism-semantic-viewer.js` and synchronizes the served
  `frontend/public/prism-semantic-viewer.js` plus its digest cache key, the
  analytic lowering worker `frontend/public/prism-semantic-viewer-lower.js` and
  the analytic WASM `frontend/public/prism-kicad-analytic.wasm`. CI fails when
  the tracked served files were not regenerated from current source.
- The analytic WASM is built from Prism's own Rust crate
  `native/src/rs/prism-kicad-wasm` by `npm run build:analytic-wasm` (in
  `kicad-prism-viewer/`) into `kicad-prism-viewer/viewer/vendor/prism-kicad-wasm/`
  with a provenance file naming the source tree; rebuild it after changing the
  crates it compiles. Boards draw from bundles through
  `kicad-prism-viewer/viewer/src/analytic-board.js` (lowering pool, cache, board
  clip and renderer in the `analytic-*.js` modules beside it).
- `frontend/public/three/` is a vendored module tree used through the import map
  in `frontend/index.html` and imports in `frontend/public/3d-viewer.js`. Do not
  classify files there as dead from first-party import search alone.
