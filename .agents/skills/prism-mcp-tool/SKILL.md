---
name: prism-mcp-tool
description: Add or change a KiCAD Prism MCP tool (read, write, multi-step or human handoff), its result shaping, tests and docs. Use for changes under backend/app/services/mcp/.
---

# Add or change a Prism MCP tool

A tool is one small task answered by a typed `/api/v1` route that exists or
that you add first (`.agents/skills/prism-api-endpoint/SKILL.md`). Multi-tool
workflows are skills and scripts outside Prism.

- It must map to a route a person or script could call with the same token. If
  Prism would have to run a model, fetch the internet or make design files, it
  is not a tool.
- Human-only steps get a handoff tool only where an agent plausibly gets stuck.
- A new scope or policy action, a change to what is human-only, a new way data
  or files reach Prism, or a change to what results may contain needs a
  decision in `docs/architecture/adr-scripting-and-mcp.md`.
- `name` is verb_noun as an agent would say the task; `description` is for the
  model: what it returns, what it never does, which tool comes next.
- `input_schema`: `additionalProperties: false`, every property described,
  `required` minimal.
- Reads use `READ_ONLY_ANNOTATIONS`; writes use `write_annotations(...)` and the
  route's policy `action`.
- Shape results in a `@presenter` hook; build links with `app.core.links`.
- Name the tool in `website/src/content/docs/automate/` and the ADR tool list.
- If a route changed, regenerate the SDK and `backend/openapi/operations.v1.json`.
