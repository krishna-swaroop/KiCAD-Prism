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

## Read tools

These tools change nothing in Prism.

| Tool | Returns |
| --- | --- |
| `render_view` | a PNG of a schematic sheet, a PCB layer set (`front`, `back`, `copper` or `all`) or a 3D view (`top` or `bottom`) at a revision, with chosen components or nets highlighted, optionally cropped to a region in mm. 3D views have no highlights. A render still running returns its status; ask again with the same arguments. |
| `search_projects` | projects matching a name, description or repository |
| `get_project` | one project's record and latest sync |
| `list_revisions` | a project's commits, newest first |
| `find_in_design` | components and nets at a revision matching a reference, value, field or name |
| `get_component` | one component at a revision: value, footprint, sheet, assembly state, fields, and pins with their nets |
| `get_net` | one net at a revision: pins, connected components, class and aliases |
| `get_bom` | the engineering BOM at a revision, grouped as the UI groups it, all lines or assembly only |
| `get_comparison_review` | the review groups of a finished comparison for the schematic or the PCB |
| `get_job` | a job's status, stage and message |
| `list_comments` | a project's comment threads, optionally only open or resolved ones |
| `search_catalog` | catalog components matching a part number, manufacturer or description |
| `get_catalog_component` | one catalog component with its assets, workflow stage and release state |
| `list_catalog_fields` | the catalog's metadata fields, including custom ones |
| `search_catalog_assets` | symbols, footprints and 3D models the catalog already stores |
| `check_catalog_asset` | whether KiCad can read a draft symbol or footprint, its KLC findings and a PNG of each unit, without storing anything. It needs `catalog:write`. |
| `list_catalog_mates` | the parts a part mates with, and how: the gap between their datums when mated, its tolerance, how their keys relate and any pin map override |
| `list_catalog_footprint_datums` | a connector part's datums per footprint, which win over the part datum for that footprint |
| `get_device_interface` | a part's System Builder device interface: its connectors, pins and pads, and the "System device" readiness findings |
| `search_catalog_devices` | released parts that are System Builder devices with no interface errors |
| `list_systems` | the System Builder systems you can see, with their revision |
| `system_view` | a system's derived view: each B2B connection's pin mapping (from the catalog pair's pin map, or from the connectors' datums and key relation), system nets across boards, exports, suggested sub-ports with the op that stores each, suggested mates between connectors whose parts mate, and findings with stable keys; narrowed by occurrence, connection, net or severity. While a board is still being prepared the view is partial and says when to ask again. |
| `system_wire_list` | a harness's wire list: both ends of each wire, its signal, gauge, colour, route and length; for the current revision or a release |
| `system_harness_bom` | a harness's bill of materials per assembly: housings, contacts, patch parts in pieces, wire in millimetres |
| `system_harness_nx_export` | a harness's exchange package for NX: each port's connector, parts, cavities and pose in the system frame, plus the wire list and BOM |
| `system_changes` | a system's occurrences that have a newer source (a followed board's branch tip, a device's latest released revision, a package's latest release): what would change in their connectors, which connections and exports that touches, the findings it would raise and clear, and the op that accepts it |
| `list_system_parts` | every part with pins on a board occurrence; naming one in an op makes it a connector of the system |
| `trace_system_net` | every connector or board-silicon pin joined to one pin (`occurrence/connector/pin`) or system `net` through board nets, optional series passive bridges, mapped mates, and harness wires |
| `batch_trace_system_nets` | batch-trace up to 200 pins or system nets in one call, optionally at silicon depth with passive bridging |
| `diff_system_revisions` | compare two snapshots of a system (frozen releases or `working`) across occurrences, mates, harnesses, nets, and findings, with `firmwareImpact` and `reRingOutCount` |
| `get_system_eait_package` | shop-floor EAIT verification package: continuity ring-out with expected mΩ, Hi-Pot/Megger isolation matrix, harness power/ampacity/ΔV budget, and safe-to-mate checklist |
| `get_system_firmware_manifest` | typed firmware hardware manifest (`prism.system.firmware_manifest.v1`): typed buses, silicon-to-silicon IC endpoints, test points, and directed power-tree DAG |
| `system_scene` | a system's 3D scene: each board commit's and device revision's GLB once, with the matrix into its body frame, and every body's pose in the root's frame (packages flattened) |
| `list_system_releases` | a system's releases, newest first, with what each contains and the ports it exports |
| `get_system_release` | one frozen release snapshot of a system: its document, resolved sources, derived view, contained systems, and frozen 3D scene |
| `list_system_parents` | the systems that place it as a package, with that sheet's pin order |
| `search_system_addables` | projects, ready devices and package releases matching a query, each with the `source` an `add-occurrence` op pins |
| `get_system` | one system's document (its boards, devices and packages with their pinned sources, connections, sub-ports, exports and accepted findings) and its revision |
| `get_release_status` | a project's Release Studio candidates and their builds |
| `compare_revisions` | starts a comparison of two commits, branches or tags and returns its job id; it changes no design |
| `get_changes` | the review rows of a finished comparison, filtered by kind (`added`, `changed`, `removed`), impact or reference, one page at a time |
| `get_project_supply` | whether a project's BOM can be built, for a variant and a build size you choose (the project's usual build when left out): the cost for the build, the boards the stock covers, the lines that need a look (at risk, short, or not in the Component Database) and the health of its release snapshots. Lines count their components' approved alternates. It reads what Prism holds and calls no distributor. |
| `get_component_supply` | a library component's main part and approved alternates with their status, distributor stock, lifecycle and price, plus its local stock and watch. It calls no distributor. |
| `find_part_alternatives` | parts distributors list as alternatives to a component's main part, closest first, and the alternates already approved |
| `pi_power_tree` | a power tree's rails, sources, loads and converters, each part's AC model and derating, the impedance targets and checks, and the revision to edit it at. It needs Simulation Studio. |
| `pi_results` | a finished impedance run: each load's worst margin to its target, where, the verdict, and the parts whose removal costs most; plane modes and the coupling between loads. It returns no curves. |
| `pi_findings` | an impedance run's findings, such as over target or an anti-resonance between two parts, for one load or severity if you choose |

To review a change, an assistant calls `compare_revisions`, polls `get_job` until the job is completed, then reads `get_changes`. A client that supports the MCP tasks extension gets a task for `compare_revisions` instead, and follows it with `tasks/get`.

## Write tools

| Tool | Does | Scope |
| --- | --- | --- |
| `sync_project` | queues a sync of the project with its remote; returns a job id | `design:write` |
| `start_release_build` | queues a Release Studio candidate build for one commit; returns a job id. It never approves or publishes. | `design:write` |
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
| `set_catalog_pair` | records how two parts mate (gap, tolerance, key relation, pin map), pairing them if needed; values come from datasheets | `catalog:write` |
| `set_catalog_footprint_datums` | sets or removes (`null`) a connector part's datum per footprint; values come from the footprint and datasheet | `catalog:write` |
| `create_system` | creates an empty System Builder system, optionally in a project folder | `design:write` |
| `apply_system_ops` | applies a batch of ops to a system at the revision it read, all or nothing; with `dry_run`, returns the result and the findings it raises and clears without storing anything. A refused op names its index and reason; a B2B connection to a cable connector is refused; `accept-suggestions` turns suggested mates into connections. | `design:write` |
| `release_system` | freezes a system at the revision it read as its next numbered release; refused with the blockers while a board is pending, an error is open or a package contains the system |
| `generate_system_icd` | queues a system's interface control document for the revision it read or a release, as a PDF or CSV; poll `get_job`, then download the job's artifact |
| `generate_harness_drawing` | queues a harness drawing (formboard, connector tables, wire list, BOM) as a PDF for the revision it read or a release; poll `get_job`, then download the job's artifact | `design:write` |
| `delete_system` | deletes a system at the revision it read; its releases stay | `design:write` |
| `add_comment` | comments on a component, a net, a schematic sheet or one comparison change, with an optional class and severity. Prism places the comment from the design at that revision, not from coordinates. | `comments:write` |
| `reply_to_comment` | replies in an existing thread | `comments:write` |
| `resolve_comment` | changes nothing: returns the Prism page where you resolve the thread yourself | `comments:write` |
| `watch_component` | puts a component's main part on watch, in the packaging you choose, so Prism reads its stock and price on a schedule. Watching again changes only the packaging. | `supply:write` |
| `refresh_component_supply` | reads a component's main part from its distributors now. It needs a supply role (designer, QA or administrator), and runs once every 15 minutes per person and part. | `supply:write` |
| `pi_update_power_tree` | changes a power tree's PI fields (a part's AC model or derating, a target, a check's settings) at the revision it read. It is refused if someone saved a newer revision. | `design:write` |
| `pi_run` | builds one impedance check per rail with loads from the power tree and queues them, for every rail or the ones you name; returns run ids | `design:write` |
| `pi_what_if` | runs a finished impedance check again with a change applied, such as a part removed or swapped. The saved power tree doesn't change. | `design:write` |

The System Builder tools are listed only while `PRISM_SYSTEMS_ENABLED` is on. [Build a system with a script or an assistant](/KiCAD-Prism/automate/systems/) walks through reading a system, planning ops, a dry run and applying it.

`resolve_comment`, `request_release_approval` and `request_catalog_approval` hand the step back to you as a link. Your client opens it, and you act in Prism.

### Add a part to the catalog

With the catalog tools an assistant can take a new part from an empty record to QA Review: create it, fill its fields, check and attach a symbol and footprint (or reuse a stored footprint), attach a STEP model, validate, and move it to QA Review. Prism doesn't make the files. The assistant brings them, and Prism checks and stores them. Prism embeds an attached 3D model in the footprint it serves.

A corrected file attached later adds a representation. The assistant then replaces the old one with `update_catalog_representation` and `remove_catalog_representation`. Approving the part stays with a QA reviewer.

Every write tool takes an optional `idempotencyKey`. A client that retries a write with the same key gets the first result back, not a second comment.

## What results contain

- Each design result names the full commit it read. Pass that commit as `revision` to keep later calls on the same design.
- Results cite a Prism link that opens the viewer on exactly that component or net (see [Links to a view](/KiCAD-Prism/automate/view-links/)) and a `prism://` resource URI.
- The server also offers components, nets and BOMs as resources, at `prism://project/{project_id}/rev/{commit}/component/{key}`, `.../net/{key}` and `.../bom`.
- Every result is marked as untrusted data. Comment text, field values and file contents are returned as data, and no tool acts on instructions found inside them.

Comments and replies an assistant writes through OAuth carry an **Agent** badge in Prism. Hover it to see the client's name.

## Control what assistants reach

Administrators configure MCP under **Settings → MCP**:

![Settings → MCP, with the project scope and a switch for each tool](../../../assets/screenshots/settings-mcp.jpg)

- **Project scope:** **All projects** (each person still sees only what their role and folder visibility allow) or **Listed projects**. A project outside the list looks to an assistant exactly like one that doesn't exist.
- **Tools:** switch any tool off. A disabled tool disappears from the assistant's tool list.
- **Audit:** every MCP tool call and resource read is recorded with the time, user, client, token, tool, project, revision and outcome, and so is every write made through the HTTP API with a token. Filter by client, token, project, tool, or reads and writes. How long rows are kept is set in [Configuration](/KiCAD-Prism/admin/configuration/#automation-and-mcp).

Each person sees their connected clients, with the scopes granted and last use, under **Settings → Connected MCP clients**, and clicks **Revoke** to disconnect one. That page shows only your own clients. An administrator lists everyone's with `GET /api/v1/auth/mcp-clients/all` and can revoke any of them with `DELETE /api/v1/auth/mcp-clients/{grant_id}`.
