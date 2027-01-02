---
title: System Builder ops
description: Every op a script can apply to a system, with its fields and an example.
sidebar:
  order: 4
---

A script edits a system by sending ops. Apply them with `prism systems apply`, with `Client.apply_system_ops` in Python, or with the `apply_system_ops` MCP tool. [Connect boards into a system](/KiCAD-Prism/use/system-builder/) and [Design a harness](/KiCAD-Prism/use/harnesses/) explain the same steps in the browser.

This page is also in the terminal: `prism systems ops` lists the ops, and `prism systems ops connect` shows one in full.

Ops are sent as a list and applied in order. If one is refused, none is saved, and the answer names it and says why.

An occurrence is a board, a device or a package placed in the system.

You choose the id of a new item: up to 48 lower-case letters, digits and hyphens, starting with a letter. An id is used once. Add `restore: true` to an op that takes a new id to put a removed item back under the id it had.

Lengths and positions are in millimetres.

## Boards, devices and packages

### add-occurrence

Place a board, a device or another system.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | A new id. |
| `kind` | Yes | `board`, `device` or `package`. A package is an exported revision of another system. |
| `name` | Yes | Up to 120 characters. |
| `source` |  | A [`source`](#source). Needed unless it is a device that is not in the catalog; `prism systems addables` lists what can be placed. |
| `connectors` |  | For a device without a source: a list of [`connector`](#connector). |

```json
{"op": "add-occurrence", "id": "hub", "kind": "board", "name": "Hub", "source": {"projectId": "prj_hub", "commit": "5ad024e"}}
```

### remove-occurrence

Take it out, with its sub-ports. Refused while a connection or export uses it.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The occurrence. |

```json
{"op": "remove-occurrence", "id": "spare"}
```

### rename-occurrence

Rename it.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The occurrence. |
| `name` | Yes | Up to 120 characters. |

```json
{"op": "rename-occurrence", "id": "fan", "name": "Rear fan"}
```

### set-follow

Say whether Prism looks for newer commits of a board.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | A board. |
| `follow` | Yes | `true` or `false`. |

```json
{"op": "set-follow", "id": "carrier", "follow": true}
```

### accept-change

Move it to another version of its source, older or newer.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The occurrence. |
| `to` | Yes | A board's commit, a device's catalog revision id, or a package's revision number. |

```json
{"op": "accept-change", "id": "carrier", "to": "70d804c"}
```

### set-connectors

Replace the connectors of a device that is not in the catalog. Refused if one in use is left out.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The device. |
| `connectors` |  | Every [`connector`](#connector) it has. Left out, it has none. |

```json
{"op": "set-connectors", "id": "spare", "connectors": [{"name": "J1", "pinCount": 2, "pins": [{"number": "1", "name": "GND"}, {"number": "2", "name": "+12V"}]}]}
```

## Mates and links

### connect

Join two connectors.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | A new id. |
| `kind` | Yes | `mate` when they plug into each other, `link` when wires join them. |
| `a` | Yes | An [`end`](#end). |
| `b` | Yes | An [`end`](#end). |
| `mapping` |  | Which pins join: a [`mapping`](#mapping). Without one, a mate joins by its connectors' geometry and a link joins nothing yet. |
| `through` |  | For a link: a list of [`through`](#through), from its `a` end. |
| `faces` |  | For a mate: the sides of its stack-through connectors it takes, a [`faces`](#faces). Left out, Prism takes the free ones. |
| `gapMm` |  | For a mate: the space between its two boards. Left out, they are drawn 10 mm apart. |
| `testOnly` |  | For a link: `true` when it is only there for testing. |

```json
{"op": "connect", "id": "l3", "kind": "link", "a": {"occ": "carrier", "conn": "J6"}, "b": {"occ": "fan", "conn": "J2"}, "mapping": {"1": "1", "2": "2"}}
```

### disconnect

Remove a mate or link. Refused while a harness carries it.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The connection. |

```json
{"op": "disconnect", "id": "l2"}
```

### set-mapping

Set which pins a mate or link joins. It replaces the whole map.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The connection. |
| `mapping` |  | A [`mapping`](#mapping). `null` or left out clears it. |

```json
{"op": "set-mapping", "id": "l1", "mapping": {"1": "1", "2": "2", "3": "3", "4": "4"}}
```

### set-mate

Set the sides a mate takes, or the space between its boards. What is left out stays.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The mate. |
| `faces` |  | A [`faces`](#faces). `null` lets Prism take the free ones. |
| `gapMm` |  | From 0 to 1000. `null` goes back to 10. |

```json
{"op": "set-mate", "id": "m1", "faces": {"a": "top", "b": "bottom"}, "gapMm": 15.24}
```

### set-stack-through

Say that connectors take a board on each side, with their pins going straight through. For those neither the catalog nor KiCad says so of.

| Field | Required | What it is |
| --- | --- | --- |
| `items` | Yes | `occurrence/connector` to `true` or `false`. |

```json
{"op": "set-stack-through", "items": {"carrier/J1": true}}
```

### set-link

Mark a link as for testing only, or not.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The link. |
| `testOnly` | Yes | `true` or `false`. |

```json
{"op": "set-link", "id": "l1", "testOnly": true}
```

### set-through

Set the patch connectors a link goes through. It replaces the whole list.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The link. |
| `through` | Yes | A list of [`through`](#through), from the link's `a` end; empty for none. |

```json
{"op": "set-through", "id": "l2", "through": [{"patch": "pc1", "half": "a"}]}
```

### set-savers

Put a connector saver on connectors, or take it off.

| Field | Required | What it is |
| --- | --- | --- |
| `items` | Yes | `occurrence/connector`, or a patch connector's id, to `{part}` or `{}`; `null` takes it off. |

```json
{"op": "set-savers", "items": {"carrier/J1": {"part": "SAVER-40"}}}
```

## Sub-ports and exports

### add-subport

Name some of a connector's pins, so that they can be linked on their own.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | A new id. |
| `occ` | Yes | The occurrence. |
| `conn` | Yes | Its connector. |
| `name` | Yes | Up to 120 characters. |
| `pins` | Yes | A list of pin numbers. |

```json
{"op": "add-subport", "id": "sp-can", "occ": "carrier", "conn": "J5", "name": "CAN", "pins": ["3", "4"]}
```

### accept-subport-suggestion

Add a sub-port Prism suggests. The view gives everything but the `id`.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | A new id. |
| `key` | Yes | The suggestion's key. |
| `occ` | Yes | The occurrence. |
| `conn` | Yes | Its connector. |
| `name` | Yes | Up to 120 characters. |
| `pins` | Yes | A list of pin numbers. |

```json
{"op": "accept-subport-suggestion", "id": "sp-uart", "key": "sps:carrier/J5/uart", "occ": "carrier", "conn": "J5", "name": "UART", "pins": ["5", "6"]}
```

### dismiss-subport-suggestion

Stop suggesting a sub-port.

| Field | Required | What it is |
| --- | --- | --- |
| `key` | Yes | The suggestion's key. |

```json
{"op": "dismiss-subport-suggestion", "key": "sps:carrier/J5/uart"}
```

### rename-subport

Rename a sub-port.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The sub-port. |
| `name` | Yes | Up to 120 characters. |

```json
{"op": "rename-subport", "id": "sp1", "name": "CAN 1"}
```

### set-subport-pins

Set a sub-port's pins. It replaces the whole list.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The sub-port. |
| `pins` | Yes | A list of pin numbers. |

```json
{"op": "set-subport-pins", "id": "sp1", "pins": ["1", "2"]}
```

### delete-subport

Remove a sub-port. Refused while a connection or export uses it.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The sub-port. |

```json
{"op": "delete-subport", "id": "sp1"}
```

### export

Offer a connector to the systems that place this one. It does not make a revision.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | A new id. |
| `name` | Yes | Up to 120 characters. |
| `end` | Yes | An [`end`](#end). |

```json
{"op": "export", "id": "power-in", "name": "Power in", "end": {"occ": "carrier", "conn": "J7"}}
```

### rename-export

Rename an export.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The export. |
| `name` | Yes | Up to 120 characters. |

```json
{"op": "rename-export", "id": "x1", "name": "Debug"}
```

### unexport

Stop offering a connector.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The export. |

```json
{"op": "unexport", "id": "x1"}
```

## Suggestions and problems

### accept-suggestions

Add the mates Prism suggests.

| Field | Required | What it is |
| --- | --- | --- |
| `keys` |  | The suggestions' keys, from the view. Give this or `all`. |
| `all` |  | `true` for every suggestion with only one candidate. |
| `ids` |  | With `keys`: a new id for each. Left out, they are `m1`, `m2` and so on. |

```json
{"op": "accept-suggestions", "keys": ["sug:carrier/J1~module/J1"], "ids": ["m-main"]}
```

### dismiss-suggestion

Stop suggesting a mate.

| Field | Required | What it is |
| --- | --- | --- |
| `key` | Yes | The suggestion's key. |

```json
{"op": "dismiss-suggestion", "key": "sug:carrier/J1~module/J1"}
```

### restore-suggestion

Suggest a dismissed mate or sub-port again.

| Field | Required | What it is |
| --- | --- | --- |
| `key` | Yes | The suggestion's key. |

```json
{"op": "restore-suggestion", "key": "sug:carrier/J1~module/J1"}
```

### accept-finding

Accept an error or warning, with a reason. It opens again if what it is about changes.

| Field | Required | What it is |
| --- | --- | --- |
| `key` | Yes | The finding's key, from the view. |
| `note` | Yes | Why, up to 2000 characters. |
| `fingerprint` |  | What exactly is accepted. Prism fills it in. |

```json
{"op": "accept-finding", "key": "electrical.voltage:n4", "note": "The fan runs at 5 V"}
```

### unaccept-finding

Open an accepted error or warning again.

| Field | Required | What it is |
| --- | --- | --- |
| `key` | Yes | The finding's key. |

```json
{"op": "unaccept-finding", "key": "electrical.voltage:n4"}
```

## Sheet and layout

### set-layout

Set where things are drawn. It changes no design data.

| Field | Required | What it is |
| --- | --- | --- |
| `items` | Yes | Id to a [`place`](#place); `null` goes back to Prism's own. `h1/c1` is an item of harness `h1`. Each `place` replaces the one before it. |

```json
{"op": "set-layout", "items": {"fan": {"x": 152.4, "y": 50.8}, "h1/c1": {"lx": 0, "ly": 150}}}
```

## 3D

### set-poses

Set where things sit in 3D.

| Field | Required | What it is |
| --- | --- | --- |
| `items` | Yes | Occurrence, model or patch connector id to a [`pose`](#pose); `null` lets its mates place it. |

```json
{"op": "set-poses", "items": {"fan": {"translationMm": [0, 90, 20], "rotation": [0, 0, 0, 1]}}}
```

### add-body

Place a part that is only a 3D model.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | A new id. |
| `name` | Yes | Up to 120 characters. |
| `model` | Yes | The key of a model brought into this system: `prism systems add-model` prints it. |

```json
{"op": "add-body", "id": "bracket", "name": "Bracket", "model": "0000000000000000000000000000000000000000000000000000000000000000"}
```

### set-body

Change a model's name, its file, or both.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The model. |
| `name` |  | Up to 120 characters. |
| `model` |  | Another model's key. |

```json
{"op": "set-body", "id": "cover", "name": "Top cover"}
```

### remove-body

Take a model out.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The model. |

```json
{"op": "remove-body", "id": "cover"}
```

## Sections and the CAD assembly

### add-section

Add a section, such as a deck or a bay.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | A new id. |
| `name` | Yes | Up to 120 characters. |

```json
{"op": "add-section", "id": "bay", "name": "Fan bay"}
```

### rename-section

Rename a section.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The section. |
| `name` | Yes | Up to 120 characters. |

```json
{"op": "rename-section", "id": "deck", "name": "Lower deck"}
```

### remove-section

Remove a section. What was in it stays, in no section.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The section. |

```json
{"op": "remove-section", "id": "deck"}
```

### put-in-section

Say which section things are in.

| Field | Required | What it is |
| --- | --- | --- |
| `items` | Yes | Occurrence, model or patch connector id to a section's id; `null` for none. |

```json
{"op": "put-in-section", "items": {"fan": "deck"}}
```

### set-assembly

Say which CAD assembly the system uses, and what its part names are taken as.

| Field | Required | What it is |
| --- | --- | --- |
| `assembly` |  | An [`assembly`](#assembly); `null` for none. What was taken from it stays. |

```json
{"op": "set-assembly", "assembly": {"file": "0000000000000000000000000000000000000000000000000000000000000000", "name": "Chassis.step", "marks": {"FAN_40MM": "device"}}}
```

### set-assembly-parts

Say which part of the assembly each thing is.

| Field | Required | What it is |
| --- | --- | --- |
| `items` | Yes | Occurrence, model, patch connector or section id to an [`assemblyPart`](#assemblypart); `null` for none. |

```json
{"op": "set-assembly-parts", "items": {"fan": {"path": "Chassis/FAN_40MM", "at": {"translationMm": [0, 90, 20], "rotation": [0, 0, 0, 1]}}}}
```

## Patch connectors

### add-patch

Add a patch connector.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | A new id. |
| `name` | Yes | Up to 120 characters. |
| `kind` |  | `plug-socket` (the default): a half on each side's harness. `feed-through`: a part of its own. |
| `mounting` |  | `loose` (the default) or `panel`. |
| `pinCount` | Yes | How many pins, numbered from 1. |
| `part` |  | A feed-through's part number. |
| `cut` |  | What it was put in, so that taking it out gives that back: `harness`, the `other` harness made of what was beyond it, the `items` that went there, and the known `lengths` in mm of the bundle and wires it cuts, by id. |
| `at` |  | A [`spot`](#spot): where half `a`'s harness plugs in, on its 3D shape. |

```json
{"op": "add-patch", "id": "pc-door", "name": "Door", "kind": "plug-socket", "mounting": "panel", "pinCount": 9}
```

### set-patch

Change a patch connector.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The patch connector. |
| `set` | Yes | Any of `name`, `kind`, `mounting`, `pinCount`, `part`, `cut` and `at`; `null` clears one. See [`spot`](#spot). |

```json
{"op": "set-patch", "id": "pc1", "set": {"pinCount": 15}}
```

### remove-patch

Remove a patch connector. Refused while a link goes through it.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The patch connector. |

```json
{"op": "remove-patch", "id": "pc2"}
```

### set-patch-pins

Set what is on some of its pins.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The patch connector. |
| `pins` | Yes | Its pin number to a list of [`linkPin`](#linkpin); `null` clears a pin. Pins not named stay. |

```json
{"op": "set-patch-pins", "id": "pc1", "pins": {"1": [{"link": "l2", "pin": "1"}], "2": null}}
```

### move-patch-pins

Move or swap pins, in the pinout and in every harness on it.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The patch connector. |
| `moves` | Yes | Pin number to pin number. |

```json
{"op": "move-patch-pins", "id": "pc1", "moves": {"1": "2", "2": "1"}}
```

## Harnesses

### add-harness

Start a harness for one or more links. It gets a connector for each end they reach.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | A new id. |
| `name` | Yes | Up to 120 characters. |
| `links` | Yes | A list of link ids, or of [`stretch`](#stretch) for part of a link. Each goes in one harness. |
| `content` |  | A harness's `ends`, `nodes`, `bundles`, `wires`, `cables`, [`defaults`](#defaults), `notes` and `pictures`, to put back one that was removed or copy one. See [`harnessEnd`](#harnessend), [`node`](#node), [`bundle`](#bundle), [`wire`](#wire), [`cable`](#cable). |

```json
{"op": "add-harness", "id": "h2", "name": "Fan harness", "links": ["l2"]}
```

### set-harness

Rename or number a harness, or change its defaults, notes, pictures or links.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The harness. |
| `name` |  | Up to 120 characters. |
| `partNumber` |  | What it is ordered under. `null` clears it and its revision. |
| `partRevision` |  | That number's revision, up to 40 characters. `null` clears it. |
| `defaults` |  | Any of [`defaults`](#defaults); `null` clears one. |
| `notes` |  | Every note for the workshop, in order: a list of [`note`](#note). |
| `pictures` |  | Every picture printed with them: a list of [`picture`](#picture). |
| `links` |  | Every link it carries, as in `add-harness`. Refused while a wire is on an end that would go. See [`stretch`](#stretch). |
| `ends` |  | With `links`: a list of [`harnessEnd`](#harnessend) to put back as they were. |

```json
{"op": "set-harness", "id": "h1", "defaults": {"awg": 26}}
```

### remove-harness

Remove a harness. Its links stay.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | The harness. |

```json
{"op": "remove-harness", "id": "h1"}
```

### add-harness-items

Add wires, bundles, branches and the rest to a harness.

| Field | Required | What it is |
| --- | --- | --- |
| `harness` | Yes | The harness. |
| `list` | Yes | `wires`, `bundles`, `nodes`, `cables` or `ends`. |
| `items` | Yes | A list of [`wire`](#wire), [`bundle`](#bundle), [`node`](#node), [`cable`](#cable) or [`harnessEnd`](#harnessend). Left out, an `id` is the next free one: `w1`, `b1`, `bp1` and so on. |
| `restore` |  | `true` to put back removed items under their own ids. |

```json
{"op": "add-harness-items", "harness": "h1", "list": "wires", "items": [{"a": {"at": "c1", "cavity": "3"}, "b": {"at": "c2", "cavity": "3"}, "color": "yellow"}]}
```

### set-harness-items

Change several items of a harness at once, all to the same values.

| Field | Required | What it is |
| --- | --- | --- |
| `harness` | Yes | The harness. |
| `list` | Yes | As in `add-harness-items`. |
| `ids` | Yes | The items. |
| `set` | Yes | Their fields; `null` clears one. `id` and `kind` cannot change. See [`wire`](#wire), [`bundle`](#bundle), [`node`](#node), [`cable`](#cable), [`harnessEnd`](#harnessend). |

```json
{"op": "set-harness-items", "harness": "h1", "list": "wires", "ids": ["w1", "w2"], "set": {"awg": 26, "twist": "tw1"}}
```

### remove-harness-items

Remove items. Refused while something else uses one.

| Field | Required | What it is |
| --- | --- | --- |
| `harness` | Yes | The harness. |
| `list` | Yes | As in `add-harness-items`. |
| `ids` | Yes | The items. |

```json
{"op": "remove-harness-items", "harness": "h1", "list": "wires", "ids": ["w2"]}
```

### move-wires

Move every wire at one point to another. Their other ends stay.

| Field | Required | What it is |
| --- | --- | --- |
| `harness` | Yes | The harness. |
| `from` | Yes | A [`wireEnd`](#wireend). |
| `to` | Yes | A [`wireEnd`](#wireend). |

```json
{"op": "move-wires", "harness": "h1", "from": {"at": "c2", "cavity": "2"}, "to": {"at": "c2", "cavity": "4"}}
```

## Shapes

What the fields above take.

### source

What an occurrence places: a board's `projectId`, `commit` and `follow`, a device's `componentId` and `revisionId`, or a package's `systemId` and `revision`.

| Field | Required | What it is |
| --- | --- | --- |
| `projectId` |  | A board's project. |
| `commit` |  | 7 to 64 hexadecimal characters. |
| `follow` |  | Whether to look for newer commits; `false` when left out. |
| `componentId` |  | A device's catalog part. |
| `revisionId` |  | Its catalog revision. |
| `systemId` |  | A package's system. |
| `revision` |  | Its exported revision's number. |

### end

A connector of the system.

| Field | Required | What it is |
| --- | --- | --- |
| `occ` | Yes | The occurrence. |
| `conn` | Yes | Its connector, such as `J4`. |
| `subport` |  | Only the pins of this sub-port. A mate takes none. |

### faces

The sides a mate takes where its connectors are stack-through. A top plugs into a bottom.

| Field | Required | What it is |
| --- | --- | --- |
| `a` |  | `top` or `bottom`, for the `a` end. |
| `b` |  | The same for the `b` end. |

### mapping

A map of the `a` end's pin numbers to the `b` end's, such as `{"1": "3"}`, or the text `by-number`. To join no pins, `{"kind": "pin-map", "pinMap": {}}`.

### connector

A connector of a device that is not in the catalog.

| Field | Required | What it is |
| --- | --- | --- |
| `name` | Yes | Such as `J1`. |
| `pinCount` | Yes | How many pins. |
| `pins` |  | Every pin in order, each a [`pin`](#pin). |
| `part` |  | Its part number. |
| `at` |  | A [`spot`](#spot) on the device's 3D shape. |

### pin

A pin of such a connector.

| Field | Required | What it is |
| --- | --- | --- |
| `number` | Yes | Such as `12` or `A3`. |
| `name` |  | The signal on it. |
| `joined` |  | A label: the device's pins that share one are connected inside it. |
| `noConnect` |  | `true` when it must be left open. |

### spot

A point on a 3D shape and the way it faces, in the shape's own frame.

| Field | Required | What it is |
| --- | --- | --- |
| `pointMm` | Yes | `[x, y, z]`. |
| `normal` | Yes | `[x, y, z]`, of length 1. |

### through

A patch connector on a link's way.

| Field | Required | What it is |
| --- | --- | --- |
| `patch` | Yes | The patch connector. |
| `half` |  | The half that faces the link's `a` end: `a` (the default) or `b`. |

### linkPin

A pin of a link on a patch connector.

| Field | Required | What it is |
| --- | --- | --- |
| `link` | Yes | The link. |
| `pin` | Yes | The pin's number on the link's `a` connector. |

### stretch

Part of a link, between two patch connectors.

| Field | Required | What it is |
| --- | --- | --- |
| `link` | Yes | The link. |
| `from` |  | The patch connector it starts at; the link's `a` end when left out. |
| `to` |  | The one it finishes at; the link's `b` end when left out. |

### pose

A place in the system's frame.

| Field | Required | What it is |
| --- | --- | --- |
| `translationMm` | Yes | `[x, y, z]`. |
| `rotation` | Yes | A quaternion, `[x, y, z, w]`. |
| `measured` |  | The CAD design it was read from: `{tool, design}`. |

### place

Where something is drawn. The Sheet is in millimetres.

| Field | Required | What it is |
| --- | --- | --- |
| `x` |  | On the Sheet. |
| `y` |  | On the Sheet. |
| `lx` |  | In a harness's layout. |
| `ly` |  | In a harness's layout. |
| `turn` |  | A bundle's angle with To scale on, in degrees. |
| `route` |  | Points a mate's or link's line runs through: `{x, y, along}`, with `along` `x` or `y`. |
| `unfolded` |  | Connectors drawn pin by pin. |
| `wiring` |  | Connector name to `{x, y}`, in the wiring of all harnesses. |

### assembly

A CAD assembly brought into the system.

| Field | Required | What it is |
| --- | --- | --- |
| `file` | Yes | Its key: `prism systems assembly` prints it. |
| `name` | Yes | The file's name. |
| `marks` |  | Part name to `section`, `board`, `device`, `patch` or `model`. |

### assemblyPart

A part of the assembly.

| Field | Required | What it is |
| --- | --- | --- |
| `path` | Yes | Its path in the file. |
| `at` | Yes | Where it is there: `{translationMm, rotation}`. |
| `model` |  | The key of a model made from it. |

### defaults

What a harness's wires and bundles take when they do not say.

| Field | Required | What it is |
| --- | --- | --- |
| `awg` |  | Wire gauge. Not with `mm2`: `null` clears either. |
| `mm2` |  | Conductor area, in place of `awg`. |
| `part` |  | The wire's part number. |
| `odMm` |  | The wire's outer diameter. |
| `endAllowanceMm` |  | Length added to a wire at each end. |
| `bendRatio` |  | Least bend radius, as a multiple of the bundle's diameter. |

### wire

One conductor.

| Field | Required | What it is |
| --- | --- | --- |
| `id` |  | Such as `w1`. |
| `a` | Yes | A [`wireEnd`](#wireend). |
| `b` | Yes | A [`wireEnd`](#wireend). |
| `label` |  | Its own name. |
| `awg` |  | Wire gauge. Not with `mm2`: `null` clears either. |
| `mm2` |  | Conductor area, in place of `awg`. |
| `part` |  | Part number. |
| `odMm` |  | Outer diameter. |
| `color` |  | `black`, `brown`, `red`, `orange`, `yellow`, `green`, `blue`, `violet`, `grey`, `white`, `pink`, `tan`, or other text. |
| `stripe` |  | A second colour. |
| `markers` |  | A list of texts printed on it, from its `a` end. |
| `lengthMm` |  | Its cut length, instead of the bundles' length. |
| `cable` |  | The cable it is a core of; needs `core`. |
| `core` |  | The core's name in the cable; `S` is the shield. |
| `twist` |  | The twisted group it is in. |
| `shared` |  | `true` when it shares its contact with another wire. |
| `note` |  | Why it is as it is. A wire on a do-not-connect pin needs one. |

### wireEnd

Where a wire finishes.

| Field | Required | What it is |
| --- | --- | --- |
| `at` | Yes | An end or node of the harness, such as `c1` or `s1`. A branch takes none. |
| `cavity` |  | At a connector, the pin number. At a resistor or fuse, `1` or `2`; at a diode, `a` or `k`. A splice, terminal or lead takes none. |
| `land` |  | At a connector, instead of a cavity: `backshell` or `open`. |
| `lengths` |  | [`ownLengths`](#ownlengths) of this wire here. |

### bundle

A run between two ends or nodes. Bundles never form a loop.

| Field | Required | What it is |
| --- | --- | --- |
| `id` |  | Such as `b1`. |
| `a` | Yes | An end or node. |
| `b` | Yes | An end or node. |
| `label` |  | Its own name. |
| `lengthMm` |  | Its length. |
| `measured` |  | The CAD design the length was read from: `{tool, design}`. |
| `estimated` |  | `true` when nobody has measured or typed the length. |
| `path` |  | Where it runs in 3D: 2 to 2000 points `[x, y, z]`, from `a` to `b`, as shaped in CAD. Drops `points`. |
| `points` |  | Up to 100 points it goes through in 3D, without its ends. Drops `path`. `null`: an estimate. |
| `replaces` |  | With `points`, the middle point of the `path` they replace: a linked CAD design then draws over that one unasked. |
| `coverings` |  | A list of [`fitting`](#fitting): `braid`, `heat-shrink`, `sleeve`, `tape` or `boot`. |
| `parts` |  | Other parts to buy for it: a list of `{part, quantity}`. |

### node

A point inside a harness.

| Field | Required | What it is |
| --- | --- | --- |
| `id` |  | `bp1`, `s1`, `r1`, `d1` or `f1`, by its kind. |
| `kind` | Yes | `branch`, `splice`, `resistor`, `diode` or `fuse`. |
| `label` |  | Its own name. |
| `part` |  | Part number. |
| `fuse` |  | For a fuse: its part number, where `part` is the holder. |
| `value` |  | Such as `120R` or `3 A`. |
| `at` |  | Where it is in 3D: `[x, y, z]`. A `path` ending there counts first. |
| `coverings` |  | A list of [`fitting`](#fitting). |

### cable

A cable or a twisted group. Its wires name it.

| Field | Required | What it is |
| --- | --- | --- |
| `id` |  | `cb1` or `tw1`, by its kind. |
| `kind` | Yes | `cable` or `twist`. |
| `label` |  | Its own name. |
| `part` |  | Part number. |
| `shielded` |  | `true` or `false`. |
| `bought` |  | `true` when it comes with its connectors. |
| `odMm` |  | Outer diameter. |

### harnessEnd

Where a harness finishes. You add only terminals and leads: connectors come with the harness's links.

| Field | Required | What it is |
| --- | --- | --- |
| `id` |  | `c1` for a connector, `t1` for the others. |
| `kind` | Yes | `connector`, `patch`, `terminal` or `lead`. |
| `label` |  | Its own name. |
| `occ` |  | The occurrence it mates. |
| `conn` |  | The connector it mates. |
| `patch` |  | The patch connector it mates. |
| `half` |  | Which half: `a` or `b`. |
| `finish` |  | For wires with no housing: `ring`, `spade`, `ferrule` or `solder`. Then `contacts` are the terminals; no `part`, `seals` or `plug`. `prewired`: `part` comes with its wires. |
| `part` |  | The housing's, terminal's or pre-wired connector's part number. |
| `contacts` |  | A list of contact part numbers to choose from by wire size. |
| `seals` |  | The same for seals. |
| `plug` |  | What closes an empty cavity. |
| `accessories` |  | A list of [`fitting`](#fitting): `backshell`, `boot`, `strain relief` or `label`. |
| `parts` |  | Other parts to buy for it: a list of `{part, quantity}`. |
| `cavities` |  | Cavity to `{finish, contact, seal}`, instead of the connector's. |
| `lengths` |  | [`ownLengths`](#ownlengths) for all its wires. |

### ownLengths

Lengths at a wire's end, in place of the catalog's. All but the strip add to the cut.

| Field | Required | What it is |
| --- | --- | --- |
| `stripMm` |  | Insulation taken off. |
| `insertionMm` |  | How far it goes into its contact. |
| `entryMm` |  | Its way through the backshell. |
| `extraMm` |  | In place of `endAllowanceMm`. |

### fitting

A covering or accessory.

| Field | Required | What it is |
| --- | --- | --- |
| `kind` | Yes | What it is. |
| `part` |  | Part number. |
| `lengthMm` |  | How much is cut. On a bundle, its whole length when left out. |

### note

An instruction for the workshop, printed with the drawing.

| Field | Required | What it is |
| --- | --- | --- |
| `text` | Yes | Up to 2000 characters. |
| `at` |  | The ids of the harness's items it is about, such as `c1` or `b2`. |

### picture

A picture printed with the notes.

| Field | Required | What it is |
| --- | --- | --- |
| `file` | Yes | Its name, from `POST /api/systems/{id}/pictures`. |
| `caption` |  | What is printed under it, up to 120 characters. |
| `at` |  | As in `note`. |
