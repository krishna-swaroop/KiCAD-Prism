# MCP server

A tool is one small, generic task over the same `/api/v1` routes a browser
calls, with the caller's own token. Agentic workflows (generators, specs,
authoring skills) live outside Prism.

## Rules

- A write declares its route's policy action (`action=`). Human-only actions
  (release approval, catalog QA, admin, resolving a comment) are never tools;
  use `invoke.handoff(url, message)`.
- Shaping (filters, citations) belongs in the tool's `@presenter` hook, which
  sees error results too. A result that differs from the route's `200` schema
  declares `output_schema`.
- Multi-step tools call routes through the `RouteRequest` they are given,
  never services directly.
