---
title: AI assistants (MCP)
description: Connect Claude Code or another MCP client to Prism, see which tools it gets, and control what assistants can reach.
sidebar:
  order: 4
---

Prism runs an MCP server, so an AI assistant can search your projects, read components, nets and BOMs at a revision, compare revisions, render views, leave review comments and add parts to the component catalog. It acts as you, with your role and folder visibility, and it can't sign anything off.

## Turn on the MCP server

The MCP server is off by default. An administrator turns it on:

1. Set `PRISM_MCP_ENABLED=true`.
2. Set `PUBLIC_BASE_URL` to the address people use to reach Prism, for example `https://prism.example.com`. Sign-in tokens are bound to `<PUBLIC_BASE_URL>/mcp`, so it must match what clients connect to.
3. Restart the backend.

Both settings are described in [Configuration](/KiCAD-Prism/admin/configuration/#automation-and-mcp). While the server is off, `/mcp` and its sign-in metadata answer 404.

:::caution
Whatever an assistant reads is sent to that assistant's model provider. Before you turn MCP on, decide which projects may leave Prism this way, and limit MCP to them with [Project scope](#control-what-assistants-reach).
:::

## Connect Claude Code

1. Add the server:

   ```bash
   claude mcp add --transport http prism https://prism.example.com/mcp
   ```

2. Start Claude Code and ask it something about a project, for example "List the Prism projects". The first call opens Prism in your browser.
3. Sign in if asked, check the access the client asks for, and approve it.

The client is now connected and appears under **Settings → Connected MCP clients**.

Here Claude Code compares two releases of an open hardware board through Prism, and summarises what changed:

<video autoplay loop muted playsinline poster="/KiCAD-Prism/media/mcp-claude-code-poster.jpg">
  <source src="/KiCAD-Prism/media/mcp-claude-code.webm" type="video/webm" />
  <source src="/KiCAD-Prism/media/mcp-claude-code.mp4" type="video/mp4" />
</video>

## Connect other clients

The server address is `https://<your Prism>/mcp`. It speaks MCP over Streamable HTTP and signs clients in with MCP OAuth, so a client that supports OAuth finds the sign-in page on its own.

- **Claude Desktop and claude.ai:** add a custom connector with the server address.
- **A client without OAuth:** send a [personal access token](/KiCAD-Prism/automate/api-and-tokens/#create-a-personal-access-token) as the header `Authorization: Bearer prism_pat_...`. In Claude Code:

  ```bash
  claude mcp add --transport http prism https://prism.example.com/mcp --header "Authorization: Bearer prism_pat_..."
  ```

A browser session cookie isn't accepted at `/mcp`.

## Approve access

A client signed in with OAuth starts with read access (`api:read`) only. The first time the assistant tries a write, Prism asks your client for just the scope that write needs, and you approve it in the browser. The scopes a client can be granted are `api:read`, `comments:write`, `design:write`, `catalog:write` and `supply:write`, plus `ops:read` and `ops:act` for administrators when [ops diagnostics](/KiCAD-Prism/automate/ops-diagnostics/) are on.

A client using a personal access token isn't asked. A write its token can't make fails with the code `insufficient-scope`, naming the scope it lacks.

The tool list shows what a client can use. A write the client's role or token can never make isn't listed, and a client signed in with OAuth still sees the writes it can ask consent for, so it can ask.

## Read tools

These tools change nothing in Prism.

| Tool | Returns |
| --- | --- |
| `render_view` | a PNG of a schematic sheet, a PCB layer set (`front`, `back`, `copper` or `all`) or a 3D view (`top` or `bottom`) at a revision, with chosen components or nets highlighted, optionally cropped to a region in mm. 3D views have no highlights. A render still running returns its status; ask again with the same arguments. |
| `search_projects` | projects matching a name, description or repository |
| `get_project` | one project's record and latest sync |
| `list_revisions` | a project's commits, newest first |
| `find_in_design` | components and nets at a revision matching a reference, value, field or name |
| `get_component` | one component at a revision: value, footprint, sheet, assembly state, fields, and pins with their nets and electrical types (`passive` is left blank). Parts that share a reference are told apart by an id: pass `REF[id]` as the reference, or `reference` plus `id` |
| `get_net` | one net at a revision: its parts, each with its pins on the net and its value, plus class and aliases. A `type` column names the pin types that are not `passive`. With `follow_passives`, a `through` table also traces the net across series resistors, inductors, ferrites, fuses and jumpers (one or two hops) to a rail or the next part. A name is found spelled either way (`a/b` or KiCad's `a{slash}b`) and printed with `/`. The result is one compact text block; a net with more parts than fit (`GND`) lists the first parts in reference order and says `shown/total` |
| `get_components` | up to 100 components at a revision in one call, the same records `get_component` returns, without its viewer link, plus the references with no component |
| `get_nets` | up to 100 nets at a revision in one call, the same records `get_net` returns, without its viewer link, plus the names with no net |
| `get_neighborhood` | the circuit neighbourhood of one part at a revision (1 or 2 hops), filled by priority up to a 6 kB budget: the part's rails (its pins on each and the two-pin parts on the rail/ground pair, its decoupling), its own nets and unconnected pins, its direct neighbours (parts with values) and their other nets, then depth 2. A neighbour with many pins adds only the nets that tie it to the part, not its own fan-out. Each net row ends with the parts outside the neighbourhood on it (`out`). A net with a `power_in` or `power_out` pin is a power net, listed under `power` and not walked unless `exclude_power_nets` is false; an unconnected power pin is a floating pin. A part with no pin (a shield) answers with its sheet only. Every `shown/total` is exact and `more:` appears only when something was cut. The result is one compact text block (rows separated by `\|`, pins as `REF.PIN`, a duplicated reference as `REF[id]`, net names as KiCad's netlist spells them), not JSON. For every pin of one part use `get_component` |
| `list_pins` | every pin of the design that matches the filters: part (`U3` or `U*`), pin name (text it holds: `EN\|RESET`, with `*`, `?`, `^` and `$`), pin type, net, sheet, or `floating_only` (no net, or alone on its net; `no_connect` pins are left out unless `pin_type` names them). One call finds every floating input or `power_in` pin. 100 rows to a page, then the `cursor` in the `more:` line |
| `get_board_summary` | a revision's board outline and thickness, copper layer count and stackup (material, thickness, εr), component, placement, net and via counts, net classes, and the routed length, vias and layers of the nets you name, or of the 20 longest routes (`top_nets`) |
| `layout_digest` | the board in numbers before a layout review: size, copper layers with the dielectric to the next one and an estimated coverage, the densest parts, ground and power nets, and differential pairs |
| `measure_layout` | one copper measurement in mm, edge to edge, chosen by `op`: `near` (what lies within a radius), `distance` (the closest two points), `nearest` (parts matching a regex from each pin, straight or along the copper), `vias`, `at` (the copper at a point), `area` or `coupling` (parallel runs beside or over a net, with overlap and gap). A target is a part `U1`, a pad `U1.3`, a net `net:NAME` or a point `x,y` |
| `trace_route` | nets followed along their copper: length, vias, layers and an estimated delay from one pad to the others, plus stubs, separate copper islands and unrouted pads. `segments` lists every track and via of a path. More than 8 nets get one row each |
| `inspect_planes` | copper of the reference nets you name. With `nets`: where their routes run uncovered, cross a split, change layer (with the return path) or come near a plane edge. With `parts`: how much of each pad is covered. With `box`: the openings on each layer |
| `render_copper` | a PNG of just the copper, each net in its own colour, with parts and pads labelled: the whole board, around a target, or a box. `nets` brings some out and fades the rest. `connected_to` draws only what a part (`U3`, `depth` 1 or 2) or a net (`net:NAME`, through its series parts) connects to, by the same walk as `get_neighborhood` and `follow_passives`, and frames it; power nets are named but drawn only with `power_nets`. `marks` puts coordinates from the other layout tools on the picture. Marks outside it are listed |
| `get_bom` | the engineering BOM at a revision, grouped as the UI groups it, all lines or assembly only, 25 lines to a page (`limit`, then the `cursor` in the `more:` line). When the project's BOM preset (the one Release Studio would pick) is an organization preset, the table has that preset's columns, order and headers; a column with a value on any line is always printed. Fields set on only one or two lines, other than catalog fields, print as one `REF: Name=value` line each, and simulation and price-link fields are left out |
| `get_comparison_review` | the review groups of a finished comparison for the schematic or the PCB |
| `get_job` | a job's status, stage and message |
| `list_comments` | a project's comment threads, optionally only open or resolved ones, 10 to a page (`limit`, then the `cursor` in the `more:` line) |
| `search_catalog` | catalog components matching a part number, manufacturer or description, 5 to a page (`limit`, then `page` while the result's `page` is below its `pages`; the `more:` line names the next page) |
| `get_catalog_component` | one catalog component with its assets, workflow stage and release state |
| `list_catalog_fields` | the catalog's metadata fields, including custom ones |
| `search_catalog_assets` | symbols, footprints and 3D models the catalog already stores |
| `check_catalog_asset` | whether KiCad can read a draft symbol or footprint, its KLC findings and a PNG of each unit, without storing anything. It needs `catalog:write`. |
| `get_release_status` | a project's Release Studio candidates and their builds |
| `compare_revisions` | starts a comparison of two commits, branches or tags and returns its job id; it changes no design. `semantic_only` skips the Gerber plots and their image diff, so the job ends in seconds |
| `get_changes` | the review rows of a comparison, as soon as that domain is ready (fabrication plots may still be running), filtered by kind (`added`, `changed`, `removed`), impact or reference, one page at a time |
| `run_design_checks` | KiCad ERC and DRC, with schematic parity, on a revision, without a release build: counts by rule and the first violations, or a job id while it runs (call it again). The reports are kept per commit, KiCad version and custom design rules, and a release build of the same commit and KiCad version answers without a run. It changes no design. |
| `get_design_checks` | the violations of those checks, filtered by kind (`erc`, `drc`, `unconnected`, `parity`), severity, rule, reference or net, one page at a time |
| `get_3d_model_diagnostics` | each footprint 3D model that does not resolve, with the path as written and the reason: an undefined variable, not in the library, a bare file name, an unsupported format, or an absolute path. Prism never looks up an absolute path on the server, so it says neither that the file exists nor that it is missing. |
| `get_project_supply` | whether a project's BOM can be built, for a variant and a build size you choose (the project's usual build when left out): the cost for the build, the boards the stock covers, the lines that need a look (at risk, short, or not in the Component Database) and the health of its release snapshots. Lines count their components' approved alternates. It reads what Prism holds and calls no distributor. |
| `get_component_supply` | a library component's main part and approved alternates with their status, distributor stock, lifecycle and price, plus its local stock and watch. It calls no distributor. |
| `list_systems` | the System Builder systems you can see, with their latest revision and whether they changed since |
| `get_system` | a system's working copy: its boards, devices and packages, connections, sub-ports, exports, harnesses and accepted findings |
| `get_system_view` | what a system's connections give: pin maps, nets across boards, suggested mates and findings; or one harness's wires, lengths, proposed wires and BOM |
| `search_system_nets` | nets in a system by their name on any board, or by connector and pin |
| `trace_system_net` | every board, pin and chip a net reaches across a system, and why it stops where it does |
| `get_system_scene` | where each board and part in a system sits in 3D, and what put it there |
| `get_system_changes` | the boards, devices and packages in a system that have a newer version, and what accepting it changes |
| `list_system_parts` | every part with pins on a board in a system |
| `list_system_placements` | the systems a project's board is placed in, and at which commit |
| `describe_system_ops` | the [ops](/KiCAD-Prism/automate/system-ops/) `apply_system_ops` takes, or the fields and an example of the ones you name |
| `get_system_output` | a harness's wire list, connector table, BOM, mating list, continuity checks, labels or lists for machines as text, or a link to its drawing, formboard, labels or checklist as a PDF, or to a ZIP of every file; also the BOM of the whole system |
| `get_system_cad` | what the CAD design linked with `prism systems link` has: where things are, or a harness's lengths and branches |
| `get_system_assembly` | the parts of a STEP assembly brought into a system, and what has moved since the system took from it |
| `list_system_revisions` | a system's exported versions, newest first |
| `get_catalog_device` | a bought-out device's connectors, pins, mating parts and positions, and what is missing |
| `list_catalog_mates`, `list_catalog_footprint_datums` | how a connector mates with its partners, and its mating datum per footprint |
| `search_system_addables` | the projects, devices and system revisions a system can place |
| `find_part_alternatives` | parts distributors list as alternatives to a component's main part, closest first, and the alternates already approved |
| `pi_list_setups` | a project's Simulation Studio setups, each with its id, revision and newest run and status. It needs Simulation Studio. |
| `pi_list_runs` | a project's newest 50 simulation runs, filtered by setup or status, 25 to a page (`limit`, then the `cursor` in the `more:` line). It needs Simulation Studio. |
| `pi_power_tree` | a power tree's rails, sources, loads and converters, each part's AC model and derating, the impedance targets and checks, and the revision to edit it at. It needs Simulation Studio. |
| `pi_results` | a finished impedance run: each load's worst margin to its target, where, the verdict, and the parts whose removal costs most; plane modes and the coupling between loads. It returns no curves. |
| `pi_findings` | an impedance run's findings, such as over target or an anti-resonance between two parts, for one load or severity if you choose |

To review a change, an assistant calls `compare_revisions`, then reads `get_changes`: it answers as soon as the schematic or PCB domain is ready, and `get_job` shows the job's progress until then. A client that supports the MCP tasks extension gets a task for `compare_revisions` instead, and follows it with `tasks/get`.

To check a revision before a release, an assistant calls `run_design_checks` and `get_3d_model_diagnostics`, then pages through `get_design_checks`. The same answers are on the REST API: `POST` and `GET /api/v1/projects/{project_id}/design/checks`, and `GET .../design/3d-models` (add `format=csv` for a spreadsheet).

## Write tools

| Tool | Does | Scope |
| --- | --- | --- |
| `sync_project` | queues a sync of the project with its remote; returns a job id | `design:write` |
| `start_release_build` | queues a Release Studio candidate build for one commit; returns a job id. It never approves or publishes. | `design:write` |
| `import_repository` | imports the KiCad projects of a Git repository, as the import dialog does: it analyzes the repository, registers the projects you name (default: every one not yet imported) and returns the job ids. Repeating a call skips projects that are already imported. See [Import a code-host organization](/KiCAD-Prism/automate/bulk-import/). | `design:write` |
| `request_release_approval` | changes nothing: returns the project's Release Studio page, where a person approves | `design:write` |
| `create_catalog_draft` | creates an unreviewed catalog component in the open workflow stage; with `source`, it also links the symbol, footprint, 3D models and representations of another component's released revision | `catalog:write` |
| `update_import_proposal` | saves draft edits to a catalog import session's proposals; it doesn't accept, reject or release anything | `catalog:write` |
| `update_catalog_component` | fills in or corrects a component's metadata | `catalog:write` |
| `create_asset_upload` | returns a one-time URL to `PUT` a file too large to send inline, such as a STEP model | `catalog:write` |
| `attach_catalog_asset` | attaches a symbol, footprint, 3D model or SPICE model, inline or from an upload | `catalog:write` |
| `reuse_catalog_asset` | gives a component an asset the catalog already stores, shared rather than copied | `catalog:write` |
| `validate_catalog_component` | runs KLC validation and returns the findings | `catalog:write` |
| `update_catalog_representation` | points a representation (a symbol and footprint pair) at other assets, renames it or makes it the default | `catalog:write` |
| `remove_catalog_representation` | removes a representation and detaches its assets when nothing else uses them | `catalog:write` |
| `move_catalog_component` | moves a component to In progress or QA Review, never further | `catalog:write` |
| `request_catalog_approval` | changes nothing: returns the component's page, where a QA reviewer approves it | `catalog:write` |
| `add_comment` | comments on a component, a net, a schematic sheet or one comparison change, with an optional class and severity. Prism places the comment from the design at that revision, not from coordinates. | `comments:write` |
| `reply_to_comment` | replies in an existing thread | `comments:write` |
| `resolve_comment` | changes nothing: returns the Prism page where you resolve the thread yourself | `comments:write` |
| `watch_component` | puts a component's main part on watch, in the packaging you choose, so Prism reads its stock and price on a schedule. Watching again changes only the packaging. | `supply:write` |
| `refresh_component_supply` | reads a component's main part from its distributors now. It needs a supply role (designer, QA or administrator), and runs once every 15 minutes per person and part. | `supply:write` |
| `create_system` | creates an empty system | `design:write` |
| `apply_system_ops` | applies a list of [ops](/KiCAD-Prism/automate/system-ops/) to a system's working copy, all or nothing, or shows what they would do. It never makes a revision. | `design:write` |
| `create_system_upload` | returns a one-time URL to `PUT` a STEP or GLB file to | `design:write` |
| `add_system_file` | brings the uploaded file into a system, as one 3D model or as an assembly to take parts from | `design:write` |
| `add_assembly_models` | makes 3D models of parts of that assembly | `design:write` |
| `export_system` | freezes a system's working copy as its next revision; unchanged, it returns the latest one | `design:write` |
| `create_catalog_device`, `write_catalog_device` | drafts a bought-out device from its ICD, or replaces its connectors in a new draft revision. A person still approves it. | `catalog:write` |
| `set_catalog_pair`, `set_catalog_footprint_datums` | sets how two connectors mate, or a connector's mating datum per footprint. Values come from datasheets. | `catalog:write` |
| `delete_system` | deletes a system no other system places | `design:write` |

The system tools are listed only while [`PRISM_SYSTEMS_ENABLED`](/KiCAD-Prism/admin/configuration/#system-builder) is on.
| `pi_update_power_tree` | changes a power tree's PI fields (a part's AC model or derating, a target, a check's settings) at the revision it read. It is refused if someone saved a newer revision. | `design:write` |
| `pi_run` | builds one impedance check per rail with loads from the power tree and queues them, for every rail or the ones you name; returns run ids | `design:write` |
| `pi_what_if` | runs a finished impedance check again with a change applied, such as a part removed or swapped. The saved power tree doesn't change. | `design:write` |

`resolve_comment`, `request_release_approval` and `request_catalog_approval` hand the step back to you as a link. Your client opens it, and you act in Prism.

### Add a part to the catalog

With the catalog tools an assistant can take a new part from an empty record to QA Review: create it, fill its fields, check and attach a symbol and footprint (or reuse a stored footprint), attach a STEP model, validate, and move it to QA Review. Prism doesn't make the files. The assistant brings them, and Prism checks and stores them. Prism embeds an attached 3D model in the footprint it serves.

A corrected file attached later adds a representation. The assistant then replaces the old one with `update_catalog_representation` and `remove_catalog_representation`. Approving the part stays with a QA reviewer.

Every write tool takes an optional `idempotencyKey`. A client that retries a write with the same key gets the first result back, not a second comment.

## What results contain

A result is one block of compact text, marked as data from Prism, and no JSON: assistants pay for every character they read, so a result leaves out what they cannot act on (database ids, audit fields, timestamps of when a record changed, the API's own links). The REST API, the SDK and the web app keep their full JSON. Every tool reads the same way:

- `key: value` lines. A value that is empty, null, `false` or the default is left out.
- A list is a section: `name 12` (or `name 5/31` when rows were cut or the answer is one page of more), a header row, then one row per item with cells separated by `|`. A cell that holds `|` or a line break is JSON-quoted, and a list inside a cell ends ` +N` when N more items were cut. A column that is the same in every row is printed once, above the table, as `name.column: value`, and a column that is empty in every printed row is not printed.
- A pin is `REF.PIN`, a part is `REF`, and a part whose reference is not unique is `REF[id]`: pass that back as `reference`. Booleans in tables are `1` or `0`; in a BOM, DNP and In BOM are the columns `dnp` and `bom`, left out when every line is the same (a value that is not the usual one, such as `dnp: 1`, is one line above the table).
- Every id another call takes is there, spelled as that call's argument: comment, job, comparison group, catalog component, asset and revision ids, and the `revision` (the full commit a design answer read; left out when you pinned a full commit yourself). Pass that commit as `revision` to keep later calls on the same design.
- At most one viewer link, as `link:` (see [Links to a view](/KiCAD-Prism/automate/view-links/)), never one per row.
- At most one `more:` line, only when something was cut or there is another page. It names the call that gets the rest, for example `more: get_bom(cursor=...)`. Where a page was cut to fit, it asks for a smaller `limit` with the same cursor, so no row is skipped.
- A refusal is one line: `error: <code> <detail>`.
- Results are capped at a few kilobytes. A table that does not fit says `shown/total`, never silently stops.

The server also offers components, nets and BOMs as resources, at `prism://project/{project_id}/rev/{commit}/component/{key}`, `.../net/{key}` and `.../bom`, in the same text form (`text/plain`).

Every result is marked as untrusted data. Comment text, field values and file contents are returned as data, and no tool acts on instructions found inside them.

Comments and replies an assistant writes through OAuth carry an **Agent** badge in Prism. Hover it to see the client's name.

## Control what assistants reach

Administrators configure MCP under **Settings → MCP**:

![Settings → MCP, with the project scope and a switch for each tool](../../../assets/screenshots/settings-mcp.jpg)

- **Project scope:** **All projects** (each person still sees only what their role and folder visibility allow) or **Listed projects**. A project outside the list looks to an assistant exactly like one that doesn't exist.
- **Tools:** switch any tool off. A disabled tool disappears from the assistant's tool list.
- **Audit:** every MCP tool call and resource read is recorded with the time, user, client, token, tool, project, revision and outcome, and so is every write made through the HTTP API with a token. Filter by client, token, project, tool, or reads and writes. How long rows are kept is set in [Configuration](/KiCAD-Prism/admin/configuration/#automation-and-mcp).

Each person sees their connected clients, with the scopes granted and last use, under **Settings → Connected MCP clients**, and clicks **Revoke** to disconnect one. That page shows only your own clients. An administrator lists everyone's with `GET /api/v1/auth/mcp-clients/all` and can revoke any of them with `DELETE /api/v1/auth/mcp-clients/{grant_id}`.
