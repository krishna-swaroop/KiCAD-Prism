# AGENTS.md

Navigation and the rules checks cannot enforce. Rules that can be checked live in
`backend/tests/test_code_rules.py`, `frontend/eslint.config.js` and CI; this file
does not repeat them.

Before changing a service boundary, job class or persistence path, read
[website/src/content/docs/contribute/architecture.md](website/src/content/docs/contribute/architecture.md).
Before your first command or a new dependency, read [CONTRIBUTING.md](CONTRIBUTING.md).

| Working in | Read |
| --- | --- |
| Release Studio | `backend/app/release_studio/AGENTS.md` |
| Catalog services | `backend/app/services/AGENTS.md` |
| Supply chain data (backend) | `backend/app/services/supply/AGENTS.md` |
| Supply UI | `frontend/src/features/supply/AGENTS.md` |
| Design comparison | `frontend/src/components/design-comparison/AGENTS.md` |
| Library workspace | `frontend/src/components/workspace/AGENTS.md` |
| Design bundles (backend) | `backend/app/services/design_bundle/AGENTS.md` |
| MCP server | `backend/app/services/mcp/AGENTS.md` |
| Native KiCad parser and bundle (Rust) | `native/AGENTS.md` |
| Projection goldens and parity | `native/parity/AGENTS.md` |

## Task skills

| Task | Skill |
| --- | --- |
| Select and report verification checks | `.agents/skills/prism-quality-gate/SKILL.md` |
| Add or change an API endpoint | `.agents/skills/prism-api-endpoint/SKILL.md` |
| Add or change an MCP tool | `.agents/skills/prism-mcp-tool/SKILL.md` |
| Change Prism catalog behavior or structure | `.agents/skills/prism-catalog-change/SKILL.md` |
| Extend design-comparison semantics | `.agents/skills/prism-comparison-change-kind/SKILL.md` |
| Rebuild the vendored ECAD viewer/parser | `.agents/skills/prism-viewer-rebuild/SKILL.md` |

## How work reaches a worker

A job kind is a `JobKind` declared next to its handler (`backend/app/services/job_kinds.py`)
and queued with `KIND.enqueue(payload, subject=...)`; its end hook settles the
kind's rows when a job ends, and the worker sweeps rows a dead process left. The
browser waits on a job only through `frontend/src/lib/jobs.ts`.

## Feature traces

Anchors, not full call graphs: a contract changed at one hop has consumers at
the others.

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

Settled; do not relitigate them in a PR.

- **Frontend state:** source of truth is URL → server state → selection → local
  UI state. Derive a value that exists higher up; never mirror it into
  `useState` and resync it with an effect. Effects are for imperative lifecycles
  (viewers, history, timers) and requests no query owns. A reconciliation effect
  names its triggering transition and has a regression test.
- **Access:** never add a project lookup that ignores the caller's role (use the
  role-aware function in `backend/app/api/projects.py`). Audit identity comes from
  the session, never from the request. Outages fail closed: a limiter, auth or
  provider failure denies the request. A policy change in
  `backend/app/core/policy.py` regenerates the frontend matrix with
  `scripts/export_role_matrix.py`.
- **Revisions:** features read a revision through its design bundle, never KiCad
  files.
- **Scope:** one purpose per change. Cleanup, refactors and drive-by fixes go on
  their own branch; report unrelated work instead of doing it.
- **Large modules** (`backend/app/services/component_catalog_domain.py`,
  `frontend/src/components/workspace/library-component-workspace.tsx`,
  `frontend/src/components/visualizer.tsx`,
  `frontend/src/components/design-comparison/comparison-presentation-shell.tsx`)
  are not patterns: search by symbol, put new behaviour in a narrower module, and
  extract pure shaping before splitting the orchestration.
- **Toolchain:** never replace the published Python toolchain with a sibling
  checkout.
- **Generated files:** never edit or read minified bundles. `frontend/public/ecad-viewer.js`
  and `parser.worker.js` come from the sibling `ecad-viewer` checkout; the
  `prism-semantic-viewer*` files and the analytic WASM come from
  `kicad-prism-viewer/` and `native/src/rs/prism-kicad-wasm` builds.
