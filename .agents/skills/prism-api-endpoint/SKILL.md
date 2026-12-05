---
name: prism-api-endpoint
description: Add or modify a KiCAD Prism FastAPI endpoint, including authorization, service boundaries, schemas, jobs, and tests. Use for changes under backend/app/api/.
---

# Change a Prism API endpoint

Prism has public, authenticated, admin-only, project-scoped and OAuth endpoints
with different dependencies; follow the target router's pattern.

- Prefer an existing router; add one only for a new boundary and register it in
  `backend/app/main.py`.
- Request handling in the router, domain behaviour in `backend/app/services/`;
  do not call another service's private methods.
- Project-scoped routes use the role-aware lookup (`authorized_project`); no
  role-blind project helper.
- A `require_*` dependency authenticates; still authorize the requested
  resource.
- Audit identity comes from `AuthenticatedUser` or the service client, never a
  request field.
- Follow the domain's Pydantic convention (route-local models are fine;
  `backend/app/schemas/` is for shared ones). Keep request models narrow and
  validation messages actionable.
- No per-router exception handler.
- Git, KiCad processes, large parses and release work go to the job system
  (`backend/app/services/job_handlers.py`); make retry, cancellation and
  idempotency explicit.
- Tests: the lowest permitted and one forbidden role for protected routes; a
  new router is exposed by the app.
