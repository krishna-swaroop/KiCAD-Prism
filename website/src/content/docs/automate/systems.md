---
title: Build a system with a script or an assistant
description: Read a System Builder system, write a plan of ops, check it with a dry run and apply it, from an AI assistant, the prism command or the API.
sidebar:
  order: 5
---

A System Builder system can be built and changed without the browser. You read the system, write a plan (a list of ops), send it as a dry run to see what it would change, then apply it. This page is written so that an AI assistant given only this page can follow it.

## Before you start

- An administrator turns on System Builder with `PRISM_SYSTEMS_ENABLED`, and the MCP server with `PRISM_MCP_ENABLED` if an assistant will connect. See [Configuration](/KiCAD-Prism/admin/configuration/#system-builder) and [Turn on the MCP server](/KiCAD-Prism/automate/mcp/#turn-on-the-mcp-server).
- Reading needs a viewer. Writing needs the designer role, and a token with `design:write`. See [API and tokens](/KiCAD-Prism/automate/api-and-tokens/).
- Each board you place is a Prism project. Each device is a released catalog part that passes the "System device" check. Each package is a release of another system.

## The recipe

1. **Read.** Get the system's document and its revision, and its view: what each connection maps to, the system nets, the suggestions and the findings.
2. **Plan.** Write the ops as a JSON list. You choose every new id.
3. **Dry run.** Send the plan at the revision you read, with dry run on. Nothing is stored. Read the result: the findings it would raise and clear, and how each connection's status would change.
4. **Apply.** Send the same plan at the same revision, with dry run off.
5. **Check.** Read the view again. Trace a pin when you need to see a net across boards.

Each step with each tool:

| Step | MCP tool | `prism` command | API (`/api/v1`) |
| --- | --- | --- | --- |
| Find a system | `list_systems` | `prism systems list` | `GET /systems` |
| Start a new one | `create_system` | `prism systems create NAME` | `POST /systems` |
| Read the document and revision | `get_system` | `prism systems show SYSTEM --json` | `GET /systems/{id}` |
| Read the view | `system_view` | `prism systems view SYSTEM` | `GET /systems/{id}/view` |
| Find what you can place | `search_system_addables` | `prism systems addables QUERY` | `GET /systems/addables?q=` |
| Dry run | `apply_system_ops` with `dry_run` | `prism systems apply SYSTEM PLAN --dry-run --json` | `POST /systems/{id}/ops` with `"dryRun": true` |
| Apply | `apply_system_ops` | `prism systems apply SYSTEM PLAN --revision N` | `POST /systems/{id}/ops` |
| List a board's parts | `list_system_parts` | `prism systems parts SYSTEM OCC` | `GET /systems/{id}/occurrences/{occ}/parts` |
| Trace a pin | `trace_system_net` | `prism systems trace SYSTEM occ/conn/pin` | `GET /systems/{id}/trace?pin=` |
| Read the 3D scene | `system_scene` | `prism systems scene SYSTEM` | `GET /systems/{id}/scene` |

Every write names the revision it was planned against: `revision` for MCP, `--revision` for the command, an `If-Match` header with the system's `ETag` for the API.

Have a person read the dry run before a plan is applied. Prism never invents a mate: it suggests one only when the catalog pairs the two parts, or a device names the other part as its mating part.

## Write a plan

A plan is a JSON list of ops, applied in order and all or nothing. A batch holds at most 500 ops. Each op is an object with `op` and its fields.

**Ids.** You choose the id of everything you add: an occurrence, a connection, a sub-port or an export. An id starts with a lowercase letter, then lowercase letters, digits and `-`, up to 48 characters. It is unique in the system and never reused, even after the item is removed. A later op in the same plan can refer to an id an earlier one created.

**Ends.** A connection's end is `{"occ": "carrier", "conn": "J202"}`: an occurrence id and a connector's reference designator. An export's end can also name a sub-port: `{"occ": "carrier", "conn": "J203", "subport": "fan"}`.

**Sources.** `search_system_addables` returns each placeable item with the `source` that `add-occurrence` takes. Copy it as it is:

| Kind | Source |
| --- | --- |
| `board` | `{"projectId": "prj_…", "commit": "…", "follow": true}`; `follow` makes newer commits on the branch show up as changes to review |
| `device` | `{"componentId": "…", "revisionId": "…"}` |
| `package` | `{"systemId": "sys_…", "release": 1}` |

### Ops

| Op | Fields | Does |
| --- | --- | --- |
| `add-occurrence` | `id`, `name`, `kind`, `source` | places a board, device or package |
| `remove-occurrence` | `id` | removes it; refused while a connection or export uses it |
| `rename-occurrence` | `id`, `name` | renames it |
| `set-follow` | `id`, `follow` | a board follows its branch, or stops following it |
| `accept-change` | `id`, `to` | moves an occurrence to a newer source; `system_changes` gives the whole op |
| `connect` | `id`, `kind` (`b2b`), `a`, `b` | mates two connectors directly. A component that Prism doesn't detect as a connector becomes one when a connection names it |
| `disconnect` | `id` | removes a connection |
| `set-mapping` | `id`, `mapping` | decides how a mate's pins meet when the catalog can't: `"by-number"`, a pin map `{"1": "1", …}` (A pin to B pin), or `null` to let the catalog decide again |
| `accept-suggestions` | `keys`, or `all: true`; optional `ids` | connects suggested mates; `all` takes every one without rivals; without `ids` the connections are named `m1`, `m2`, … in order |
| `dismiss-suggestion`, `restore-suggestion` | `key` | hides a suggested mate, or brings it back |
| `add-subport` | `id`, `occ`, `conn`, `name`, `pins` | groups some of a connector's pins |
| `rename-subport`, `set-subport-pins`, `delete-subport` | `id`, then `name` or `pins` | changes or removes a sub-port |
| `accept-subport-suggestion` | the op the view gives, plus `id` | stores a suggested sub-port |
| `dismiss-subport-suggestion` | `key` | hides a suggested sub-port |
| `export` | `id`, `name`, `end` | makes a connector or sub-port part of the system's interface, which a package of it shows |
| `rename-export`, `unexport` | `id`, then `name` | changes or removes an export |
| `accept-finding` | `key`, `note` | accepts a finding; the note is required |
| `unaccept-finding` | `key` | reopens it |
| `set-layout` | `items` | places items on the system sheet: `{"carrier": {"x": 50.8, "y": 50.8}}`, in millimetres; `null` forgets an item's place. A harness item's key is `harness/item`, for example `h1/e1` |
| `set-root` | `id`, or `null` | the occurrence the 3D frame is rooted at; unset, the first occurrence |
| `set-pose` | `id`, `pose` `{x, y, z, rx, ry, rz}` | a free 3D pose, mm and degrees about fixed X, then Y, then Z; fields left out keep their value; used only where no mate places the occurrence; the first pose pins the root |
| `clear-pose` | `id` | forgets a free pose |
| `add-pathway` | `id`, `name`, `points` `[{x, y, z}]` | a guide harness routes follow, mm in the root frame, at least two points. Pathways whose points meet (within 0.5 mm) join into one network |
| `set-pathway` | `id`, then `name` or `points` | changes a pathway |
| `remove-pathway` | `id` | removes it |

### Harness ops

On the sheet, a connector with sub-ports hangs them under its pin. Folded, each sub-port is one global label in its first pin's place, and every ungrouped pin keeps its own net label. Selecting a connector or a sub-port opens it: every pin in pin order, each sub-port a column ticked on its members, so a sub-port can skip pins or interleave with another. In the Select tool, click a pin to pick it, ⌘/Ctrl-click to add or drop one, Shift-click or drag to pick a run (pins already in a sub-port are skipped), then name the group (`add-subport`). With a sub-port selected, clicking a free pin adds it and clicking a member drops it (`set-subport-pins`). Esc steps back from a sub-port to its connector. Wires and links route round symbols, blocks and labels; a wire whose vertical run you dragged keeps that run.

A harness is a block on the system sheet. Its ends are the block's ports: each one binds an occurrence's connector, or one sub-port of it, and can start unbound. Several harnesses can share a connector when each binds its own sub-port. A harness also has nodes (breakouts and patch connectors), bundles between them, and wires between end cavities. A cavity is the pin number of the connector the housing mates with. Ids inside a harness belong to that harness and are never reused there.

On the sheet, the Harness tool (W) places a block where you click, with one unbound port on each side. The `+` under a side adds a port (`add-harness-end`). Click a connector pin, a sub-port label or an export label, then a port (in either order, or drag between them), to bind that port (`bind-harness-end`). Delete on a selected port unbinds it, or removes it when it is already unbound. Double-click a block to open the harness in the designer: Schematic, Layout, Parts and Connections views behind tabs, search, the selection's facts at the bottom left and the findings at the bottom right. The selection stays across views; Esc steps back from an item to the harness, then to the sheet. Links into ports re-route when you move a block, and a link's vertical run can be dragged like a mate's.

The Schematic view draws each port as a card: the connector, its sub-port and a mate mark over numbered cavity rows that show each pin's net. Wires run between the cavity handles in their insulation colour, and a pair twisted together (a cable without a jacket) gets a twist mark where it leaves a card. Drag a card to move it; its place is kept in the harness item's layout, beside its other layout. Drag from a free handle to another cavity, or click one and then the other, to add a wire (`add-wire`). Delete removes the selection. Right-click a wire or a card to delete it, or the canvas to add a port, autowire two ports or colour the wires by function. Autowire first lists the wires it would add, each marked by name or by pin number, and adds them on Apply. Selecting a card or a wire dims everything it doesn't touch. The toolbar at the bottom toggles net highlighting, dashes for wires with no route, part numbers, wire and port ids, warning dots and the Destinations table. Destinations adds Port and Pin columns to every row: picking a pin adds the wire or moves it (`add-wire`, `set-wire`), clearing it removes the wire, and the pins whose nets match come first. Paste `port<TAB>pin` rows from a spreadsheet onto a selected card to fill its free rows in order.

The Connections view is the wiring table: one row per wire with its colour, gauge and id, part, both ends as `J1.4 (signal)`, its cable and core (`CB1.2`), its assemblies, its net and its length. A warning mark flags a wire whose two pins carry nets with different names. Click a column to sort by it. The Parts view is the harness BOM in Connectors, Terminals, Wires, Cables and Splices; a wire with no length yet shows `?`.

| Op | Fields | What it does |
|---|---|---|
| `add-harness` | `id`, `name`, optional `defaults` `{awg, type, endAllowanceMm, bendRatio}` | adds a harness; new wires take the defaults; `bendRatio` turns on the bend check; optional `numbering` (`static`, the default, or `position`) sets how designators count |
| `set-harness`, `remove-harness` | `harness`, then `name`, `defaults` or `numbering` | changes or removes a harness |
| `restore-harness` | `harness`, `snapshot` (the harness as the document held it), optional `layout` and `layout3d` (its `harness/…` entries) | puts the harness and its layout back as the snapshot had them, as a new revision: undo and redo; ids it brings back stop being retired, ids it drops retire |
| `add-harness-end` | `harness`, `id`, optional `occ`, `conn`, `subport`, `side` (`left`, `right`) | adds a port, bound when `occ` and `conn` are given; a connector ends one harness unless every end on it binds a different sub-port, and it isn't also mated |
| `bind-harness-end` | `harness`, `end`, `occ`, `conn`, optional `subport` | binds a port to a connector or sub-port; its wires keep their cavities |
| `unbind-harness-end` | `harness`, `end` | leaves the port unbound; its wires stay |
| `set-harness-end` | `harness`, `end`, `side` (`left`, `right` or `null`) | moves the port to a side of the block; unset, the first end is left and the rest right |
| `set-harness-end-parts` | `harness`, `end`, any of `housing`, `contact`, `backshell` | sets the end's parts by MPN; `null` clears one; `backshell` sets the backshell accessory |
| `set-end-accessory` | `harness`, `end`, `kind` (`backshell`, `boot`, `dust-cover`, `lock`, `seal`, `cavity-plug`), `mpn`, optional `qty` | puts one accessory of that kind on the end; `mpn: null` takes it off. `qty` defaults to 1; a cavity plug takes none, its count is the end's unwired cavities |
| `set-cavity-contact` | `harness`, `end`, `cavity`, `contact` | gives one cavity its own contact part over the end's, such as a heavier contact for a power wire; `null` goes back to the end's |
| `remove-harness-end` | `harness`, `end` | refused while a wire or bundle uses it |
| `add-harness-node` | `harness`, `id`, `kind` (`breakout`, `patch`, `splice`), `name`, `ways` (patch only) | adds a node; a wire end can name a splice, `{end}` with no cavity, and any number of wires may meet there |
| `set-harness-node` | `harness`, `node`, any of `name`, `ways`, `plug`, `receptacle`, `mpn` | changes a node; plug and receptacle are patch MPNs, `mpn` a splice's |
| `remove-harness-node` | `harness`, `node` | a breakout or splice on two bundles joins them into one, summing their lengths and joining their routes through its pose; a splice first merges the two wires that meet there (three or more are refused) and takes a dead-end bundle along; any other node must be unused |
| `add-bundle` | `harness`, `id`, `a`, `b` (end or node ids), optional `lengthMm` | joins two points; bundles form a tree |
| `set-bundle`, `remove-bundle` | `harness`, `bundle`, then `lengthMm` | sets a length (`null` clears it) or removes the bundle |
| `set-bundle-covering` | `harness`, `bundle`, `covering` `{kind, mpn}` or `null` | covers the bundle along its length; `kind` is `sleeve`, `heat-shrink`, `tape`, `conduit` or `braid`. Splitting a bundle keeps the covering on both halves |
| `set-bundle-route` | `harness`, `bundle`, `route` `[{x, y, z}]` or `null` | 3D waypoints from the bundle's `a` to its `b`, mm in the root frame, at most 1000; `[]` runs straight between them |
| `set-node-pose` | `harness`, `node`, `pose` `{x, y, z, rx, ry, rz}` or `null` | where a breakout or patch sits in 3D |
| `split-bundle` | `harness`, `bundle`, `node` `{id, kind, name, ways?}`, `ids` (the two new bundles) | inserts a node in a bundle; a patch gives each wire crossing it a cavity from 1 |
| `add-wire` | `harness`, `id`, `a` `{end, cavity}` or `{end, termination}`, `b`, optional `awg`, `colour` `{base, stripe?}`, `type`, `signal`, `via` `[{node, cavity}]` | adds a wire; a cavity takes one wire; `termination` `backshell` lands the end on the connector's backshell (a shield or drain; the wires there share a net), `open` leaves it floating; `signal` names the wire's signal in place of the board nets' name |
| `set-wire`, `remove-wire` | `harness`, `id`, then any `add-wire` field | changes or removes a wire |
| `make-cable` | `harness`, `wires`, optional `id` (else the next free `cb` id), `name`, `jacket`, `shield`, `mpn` | makes a cable of the wires, cores numbered from 1 in list order; each wire leaves any cable it was in. A cable without a jacket is wires twisted together and needs two or more |
| `set-cable`, `remove-cable` | `harness`, `cable`, then any `make-cable` field but `wires` | changes a cable, or removes it and leaves its wires loose; a wired shield can't be turned off |
| `set-wire-cable` | `harness`, `wire`, `cable` (or `null`), optional `core` (a number from 1, or `S` for the shield) | puts a wire in a cable as a core, the next free number by default, or takes it out |
| `autowire` | `harness`, `from`, `to` (end ids), optional `prefix`, optional `fallback` (`number`, the default, or `none`) | adds a wire for each pair of free pins with the same net name, or the same pin name when a pin has no net; then, with `fallback` `number`, joins the pins still free on both ends that have the same pin number; ids are `prefix` and a number, `w1` … by default |
| `colour-wires` | `harness`, `policy` (`function`) | colours every wire by its signal: ground black, power red, CAN yellow, other pairs a colour each with the negative leg white striped in it, the rest grey |

A cable from the base board's J1 to the top board's J1, wired pin to pin by net, coloured, then split by a 120-way patch connector into two assemblies:

```json
[
  {"op": "add-harness", "id": "h1", "name": "Base to top"},
  {"op": "add-harness-end", "harness": "h1", "id": "e1", "occ": "base", "conn": "J1"},
  {"op": "add-harness-end", "harness": "h1", "id": "e2", "occ": "top", "conn": "J1"},
  {"op": "add-bundle", "harness": "h1", "id": "b1", "a": "e1", "b": "e2", "lengthMm": 400},
  {"op": "autowire", "harness": "h1", "from": "e1", "to": "e2"},
  {"op": "colour-wires", "harness": "h1", "policy": "function"},
  {"op": "split-bundle", "harness": "h1", "bundle": "b1",
   "node": {"id": "pc1", "kind": "patch", "name": "PC1", "ways": 120}, "ids": ["b2", "b3"]}
]
```

Splitting a bundle drops its length and route; set them on each new bundle afterwards.

## Read a dry run

The dry run returns the document it would store, `changed`, and `delta`:

```json
{
  "dryRun": true,
  "changed": true,
  "delta": {
    "findings": {
      "raised": [
        {
          "key": "conn.part-unresolved:mpn:qth-060-01-l-d-a-k-tr",
          "severity": "warning",
          "message": "QTH-060-01-L-D-A-K-TR is not in the catalog: Carrier J202",
          "action": { "kind": "catalog-import", "projectId": "prj_…", "selection": { "reference": "J202" } }
        }
      ],
      "cleared": []
    },
    "connections": [{ "id": "m1", "before": null, "after": "unmapped" }],
    "nets": { "before": 0, "after": 0 },
    "counts": {
      "before": { "error": 0, "warning": 0, "info": 4, "accepted": 0 },
      "after": { "error": 0, "warning": 2, "info": 4, "accepted": 0 }
    },
    "status": "ready"
  }
}
```

- A connection's status is `mapped` when every pin has a partner, `partial` when some do, and `unmapped` when Prism can't map it yet.
- A finding's `key` stays the same across revisions, so you can accept it or match it later. Its `action`, when it has one, is what fixes it. `catalog-import` files the part in the catalog from the board it is on.
- Per-pin net findings come once per connection: `mate.net-name-differs:<connection id>` (pins whose nets have different names) and `mate.one-side-unconnected:<connection id>` (pins with a net on one side only). Accepting one covers all of that connection's pins.
- `status` is `pending` while a board is still being prepared. The view is then partial. Ask again after `retryAfterSeconds`; the API answers 202 with `Retry-After`.

### Harnesses in the view

`harnesses` lists each harness with:
- its ends, with their `side` (`left` or `right`), `subport`, and cavities with the wire on each. An end bound to a sub-port lists only the sub-port's pins; an unbound end has `status` `unbound` and no cavities;
- its nodes, bundles and wires;
- its assemblies;
- a BOM per assembly.

A wire carries:
- both pins and its signal;
- its system net, so `trace` follows a net through a harness;
- its route (bundle ids) and its length;
- its segments, one per assembly when a patch connector splits it.

A bundle's length is its typed `lengthMm`, else its `routedMm`: the 3D route's length from one anchor through the waypoints to the other. An end is anchored at its connector's datum, where the occurrence is placed; a node at its pose. `lengthSource` on bundles and wires says which one is used: `typed`, `routed` or `none`. A length stays `null` until every bundle on the route has one. In the designer's rail, a length field takes a calculation and converts it to mm: `40 + 30 + 40`, `2 * 150`, `1.2 m`, `12 cm`, `5' 3"` or `2 ft 6 in`.

`pointsMm` is the bundle's polyline in the root frame: its `a` anchor, each waypoint, then its `b` anchor, as `[x, y, z]` in mm. A bundle with no route runs straight between its anchors. It is `null` while either anchor isn't placed. The 3D tab draws bundles from it.

`suggestedMm` is set on a bundle with no route once both anchors are placed. It is a list of waypoints that leave each connector 10 mm along its mating normal and keep 5 mm clear of the placed boards (outline and thickness; the parts on them are not counted), devices (their 3D model's box) and packages (a box per body their release placed, frozen with the release; a release made before this has none, so release the inner system again and move the package to it). The 3D tab draws an unrouted bundle along it, translucent, and the bundle's panel has **Use suggested route**, which sends it as `set-bundle-route`. A suggestion is never a route: it has no routed length until it is used. It is `null` when the search finds no path within its budget.

With pathways, a suggestion follows them. Each leg end hops onto the network at the nearest point it reaches in a clear straight line, a pathway point or the nearest point of a run, and the route takes the shortest way along the network between the two. Pathways are not checked against bodies. When a leg has no clear hop onto the network, or the network does not connect the two, the suggestion searches free space as above.

`minBendMm` is the route's tightest turn. At each waypoint it is the largest arc that touches both legs within half of each, `min(a, b) / 2 / tan(θ / 2)` for legs `a`, `b` and turn `θ`. With `defaults.bendRatio` set, a turn under `bendRatio ×` the bundle OD raises `harness.tight-bend`. The OD is the bundle's packed cross section (`section.packedMm`): each wire at the catalog `harness_od_mm` of its type, a jacketed cable at its part's OD once, and wires of one `cable` part sharing it up to its conductor count, packed largest first in the smallest circle found. Selecting a bundle in the harness designer draws that section to scale.

Harness findings come once per harness, or once per end, never once per pin:
- `harness.end-missing`, `harness.cavity-unknown`, `harness.cavity-outside-subport`, `harness.subport-overlap` (two ends on one connector share a pin), `harness.dnc-wired`, `harness.via-missing`, `harness.gauge-out-of-range` (errors);
- `harness.net-name-differs`, `harness.route-missing`, `harness.tight-bend` (per bundle), `harness.housing-missing`, `harness.contact-missing`, `harness.housing-cavities`, `harness.patch-unset`, `harness.end-unbound`, `harness.shield-open` (a shielded cable with no `S` core), `harness.splice-unset` (no part), `harness.splice-open` (fewer than two wires), `harness.plug-missing` (an end with a seal and unwired cavities but no cavity plug), `harness.wire-floating` (open at both ends), `harness.backshell-missing` (a wire on a backshell the end has no part for) (warnings);
- `harness.pair-untwisted` (its action is a `make-cable` without a jacket), `harness.length-missing`, `harness.length-mismatch` (a typed length more than 5 % from the routed one, per bundle), `harness.od-missing` (info), `harness.wire-open` (info: a wire other than a shield left open at one end), `harness.unplaced` (info: the ends and breakouts with no 3D position, so their bundles don't draw), `harness.route-collides` (info, per bundle: a routed bundle passes through a placed board, device or package).

Each end lists `proposals`: housings the catalog pairs with the board connector, then the device's mating parts, and contacts in the housing's contact family. The housing's family comes from its catalog harness fields. `harness.housing-missing` and `harness.contact-missing` carry a `set-harness-end-parts` action with the first proposals. `harness.pair-untwisted` comes once per pair and carries a `twist-wires` action. Apply an action's `op` as it is.

### Harness outputs

| Route | Gives |
| --- | --- |
| `GET /api/v1/systems/{id}/harnesses/{hid}/wirelist?format=json\|csv&release=N` | one row per wire: its id and designator (`ref`), both ends with their pin names, signal, gauge, colour, type, cable (`CB1.2`), route, segments, length and its source |
| `GET /api/v1/systems/{id}/harnesses/{hid}/bom?format=json\|csv&release=N` | the BOM per assembly, as the view counts it; a jacketed cable is one line per assembly as long as its longest core there, and its cores aren't counted as wire; contacts are counted per wired cavity by part; accessories are one line per part; a covering is as long as its bundle |
| `POST /api/v1/systems/{id}/harnesses/{hid}/drawing` `{release?, pages?, size?, drawing_number?, author?, approver?, nets?}` | queues a PDF: the formboard (each bundle with the length used and its source), a connector table per end, the wire list and the BOM. `pages` picks which of `formboard`, `connectors`, `wires`, `bom` print; `size` is `A4`, `A3` (default) or `A2`, landscape; `drawing_number`, `author` and `approver` go in the title block; `nets` lists only the wires on those nets in the connector tables and the wire list. Poll the job, then download its artifact |
| `GET /api/v1/systems/{id}/harnesses/{hid}/nx?format=json\|zip&release=N` | the exchange package for NX: each port's designator (`ref`) and connector with its board part, housing, contact, backshell, accessories, cavities (with each wired cavity's contact) and pose, plus the wire list and BOM. `zip` holds `harness.json`, `connections.csv` and `components.csv` |

Without `release` they describe the current revision; a board still being prepared answers 202 with `Retry-After`. The ICD also has one wire table per harness.

Harness geometry, routing and lengths are done in Siemens NX; Prism keeps the connectivity. A port's `pose` is the board connector's mating datum in the system's root frame, in mm: `origin`, `normal` (out of the mating face, z) and `key` (x). The harness connector mates there. It is null while the occurrence is unplaced or the connector part has no datum, and `harness.unplaced` names those ports. The format is neutral JSON and CSV for now. Outputs → Export for NX in the harness designer downloads the zip; the MCP tool is `system_harness_nx_export` and the CLI is `prism systems nx`.

## Read the 3D scene

`GET /api/v1/systems/{id}/scene` (`system_scene`, `prism systems scene SYSTEM`) gives what a 3D viewer draws: each model once, and every body's pose. Pass `revision` to refuse the read (412) if the system moved on since you read it.

```json
{
  "systemId": "sys_…", "revision": 7, "status": "ready", "root": "carrier",
  "models": { "board:p1@4f2c…": { "url": "/api/v1/projects/p1/webgpu-3d/assets/…/components.glb",
                                  "bundleUrl": "/api/v1/projects/p1/webgpu-3d/analytic?commit=4f2c…",
                                  "toBody": [1000, 0, 0, 0, 0, 0, 1000, 0, 0, -1000, 0, 0, 0, 0, -1.595, 1] } },
  "bodies": [ { "id": "carrier", "path": ["carrier"], "name": "Carrier", "kind": "board", "source": "root",
                "model": "board:p1@4f2c…", "matrix": [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] } ]
}
```

| Field | Meaning |
| --- | --- |
| `models` | one entry per board commit (`board:project@commit`) or device revision (`device:component@revision`); occurrences of the same source share it |
| `url` | the GLB. A board's is its parts as KiCad exports them (no board body: `bundleUrl` is the board 3D tab's document with the board itself); a device's is its STEP converted by the catalog |
| `toBody` | column-major 4×4 from the GLB's own coordinates (glTF axes and units as the file stores them, before any loader turns Y up into Z up) to the body frame, mm |
| `bodies[].path` | occurrence ids from the top; inside a package, `[package, inner, …]` |
| `bodies[].kind` | `board`, `device`, or `package`: a package has no model and its contents move with it |
| `bodies[].source` | `root`, `mate` (placed through a mate's datums), `free` (its `set-pose`) or `unplaced` |
| `bodies[].parent` | the id of the package the body lies in; `null` at the top level |
| `bodies[].model` | a key of `models`; `null` while it is being prepared or when there is none |
| `bodies[].matrix` | column-major 4×4 from the body frame to the root's body frame, mm |

The body frame is right-handed: X right, Y up, Z out of the top copper, millimetres. A board's z = 0 is its top: KiCad's parts GLB is in metres, Y up, with KiCad's own x and y, and `toBody` lifts it so top-side parts sit at z = 0. KiCad seats every part 0.05 mm proud of its copper, so bottom-side parts sit slightly further below the top than the board thickness (1.68 mm on a 1.6 mm board). A device's frame is its footprint's, with Y up; `toBody` applies the footprint's 3D model offset, rotation and scale as KiCad does.

`status` is `pending` (HTTP 202 with `Retry-After`) while a board's bundle or a device's model conversion is under way; those bodies have `model: null` until then. A package is listed as a body of its own, followed by its release's frozen scene; a release without one lists only the package.

## Sheet layout and parents

The sheet layout (`set-layout`) is the engine's to store, never to read. Arrange writes each item's corner and, in `ports`, pin sides top to bottom: `{ "left": [...], "right": [...] }`. It does this for every pin of a package sheet, and for a symbol's exported pins when a parent sheet has arranged this system's package. A pin not listed takes its side from its partner.

`GET /api/v1/systems/{id}/parents` (`list_system_parents`) lists the systems you can see that place this one as a package: `systemId`, `name`, the package `occurrence`, and its `ports` there, or `null` when that sheet was never arranged. Arrange puts each export's label on the side and in the order of the first parent with `ports`. A connector that is mated or harnessed keeps the side its partner gives.

## When a write is refused

Nothing is stored when any op is refused. The answer says which op and why:

```json
{
  "code": "op_refused",
  "detail": "remove-occurrence: in use by m1",
  "refused": { "index": 0, "op": "remove-occurrence", "reason": "in-use", "detail": "in use by m1" }
}
```

`index` counts from 0 in your plan. Fix that op and send the plan again.

| Reason | Means |
| --- | --- |
| `invalid` | a field is missing or has the wrong shape; `detail` says which |
| `invalid-id`, `id-taken`, `id-retired` | the new id is malformed, in use, or was used before |
| `not-found` | no occurrence, connection, sub-port or suggestion with that id or key |
| `in-use` | a connection or export still uses the item |
| `duplicate` | another connection already joins these two connectors |
| `same-connector` | both ends are the same connector |
| `cable-connector` | a B2B connection can't end on a connector whose mount is `cable` |
| `subport-not-allowed`, `subport-mismatch` | a B2B connection joins whole connectors; the sub-port is on another connector |
| `cycle` | the package would make the system contain itself, or the bundle would close a loop |
| `not-a-board` | only a board follows a branch |
| `unknown-harness`, `unknown-end`, `unknown-node`, `unknown-bundle`, `unknown-wire`, `unknown-point` | the harness or the item inside it doesn't exist |
| `conn-used` | the connector already ends a harness, or is mated |
| `cavity-taken` | another wire uses that cavity |
| `not-a-patch` | only a patch connector has ways, parts and cavities |
| `patch-full` | more wires through a patch connector than it has ways |
| `needs-sources` | the op reads the boards; send it through the ops endpoint or MCP, not a bare engine call |
| `unknown-connector` | the end's connector isn't on its board |
| `nothing-to-wire` | `autowire` found no free pins to join |
| `unknown-op` | the op name is not one of the ops above |

A write planned against an older revision is refused with `system_stale` (HTTP 412) and the `currentRevision`. Someone changed the system after you read it: read it again and plan again rather than resending. The API answers 428 when a write has no `If-Match`.

## Mapping a mate

Prism maps a B2B connection's pins from the catalog: the pair's pin map, or the two connectors' datums and how their keys relate. Until the catalog has both parts and their pair, the connection stays `unmapped`, with a finding for each missing part.

1. File each missing part with its finding's `catalog-import` action, in Prism.
2. Record the pair with `set_catalog_pair` (`prism catalog pair`): the mated gap, its tolerance and the key relation, taken from the parts' datasheets. Never estimate them.
3. Read the view again. The connection maps, and its pin table lists each pin with its net on both boards.

When one part is drawn with different footprints on different boards, their origins differ, and one part datum can't fit them all. Give the part a datum per footprint with `set_catalog_footprint_datums` (`prism catalog footprint-datum`), keyed by the footprint id as the board names it (`Lib:Name`, or the name alone). A board connector uses its footprint's datum, full id first, then the name, and the part datum otherwise.

When the catalog can't map a pair, a person decides the mapping, and you store it with `set-mapping`.

Once both parts are filed in the catalog as connectors and paired, two free connectors of those parts show up in the view's `suggestions`. Accept one with `accept-suggestions` instead of writing the `connect` op yourself. A suggestion's `nets` counts the pin pairs whose nets agree (`agree` of `compared`, through the mapping the mate would use; KiCad's auto-named `Net-(…)` nets are not compared); when a connector has rivals, the one whose nets agree is usually the right mate.

## Example: the OpenSwitch carrier and its SoM

This example mates the OpenSwitch 10×10G carrier with its LAN969x SoM through the carrier's J202 and the SoM's J1. Both designs are public: [openswitch-10x10g-carrier](https://gitlab.com/qfreiman/openswitch-10x10g-carrier) and [openswitch-lan969x](https://gitlab.com/qfreiman/openswitch-lan969x) by Quentin Freimanis. Import both into Prism first. The plans are in the Prism repository under `examples/systems/openswitch/`.

1. Create the system:

   ```bash
   prism systems create "OpenSwitch"
   ```

2. Find the two boards' sources:

   ```bash
   prism systems addables openswitch
   ```

3. Copy `examples/systems/openswitch/place.json` and replace `CARRIER_PROJECT_ID`, `CARRIER_COMMIT`, `SOM_PROJECT_ID` and `SOM_COMMIT` with the values from step 2:

   ```json
   [
     {
       "op": "add-occurrence",
       "id": "carrier",
       "name": "Carrier",
       "kind": "board",
       "source": { "projectId": "CARRIER_PROJECT_ID", "commit": "CARRIER_COMMIT", "follow": true }
     },
     {
       "op": "add-occurrence",
       "id": "som",
       "name": "LAN969x SoM",
       "kind": "board",
       "source": { "projectId": "SOM_PROJECT_ID", "commit": "SOM_COMMIT" }
     },
     {
       "op": "set-layout",
       "items": {
         "carrier": { "x": 50.8, "y": 50.8 },
         "som": { "x": 152.4, "y": 50.8 }
       }
     }
   ]
   ```

4. Dry run it, then apply it at revision 1:

   ```bash
   prism systems apply SYSTEM place.json --revision 1 --dry-run --json
   ```

   ```bash
   prism systems apply SYSTEM place.json --revision 1
   ```

5. Read the view, and repeat until it is `ready`:

   ```bash
   prism systems view SYSTEM
   ```

6. Mate J202 with J1. `examples/systems/openswitch/mate.json` holds the op:

   ```json
   [
     {
       "op": "connect",
       "id": "m1",
       "kind": "b2b",
       "a": { "occ": "carrier", "conn": "J202" },
       "b": { "occ": "som", "conn": "J1" }
     }
   ]
   ```

   ```bash
   prism systems apply SYSTEM mate.json --revision 2 --dry-run --json
   ```

   ```bash
   prism systems apply SYSTEM mate.json --revision 2
   ```

7. Check the mate:

   ```bash
   prism systems view SYSTEM --mate m1
   ```

With a catalog that has neither connector, `m1` is `unmapped`, with a warning for QTH-060-01-L-D-A-K-TR (J202) and one for QSH-060-01-L-D-A-K-TR (J1). Follow [Mapping a mate](#mapping-a-mate) to map it. Once the two parts are filed and paired in the catalog, the view offers the mate as the suggestion `sug:carrier/J202~som/J1` as soon as both boards are placed, and step 6 becomes:

```json
[{ "op": "accept-suggestions", "keys": ["sug:carrier/J202~som/J1"], "ids": ["m1"] }]
```

## Ask an assistant to do it

With the MCP server connected, a prompt like this one is enough:

> Using Prism's System Builder tools and the page "Build a system with a script or an assistant", create a system named "OpenSwitch", place the openswitch-10x10g-carrier and openswitch-lan969x boards, and mate the carrier's J202 with the SoM's J1. Dry run each batch and show me the plan and its delta. Apply only after I say so.

The assistant reads the revision with `get_system`, finds the boards with `search_system_addables`, and sends each plan to `apply_system_ops`, first with `dry_run`.
