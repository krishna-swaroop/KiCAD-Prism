"""System Builder V4 tools (design note §14.1). Listed only while ``PRISM_SYSTEMS_ENABLED`` is on.

An agent reads a system, plans a batch of ops, sends it with ``dryRun`` to see
the result, then applies it at the revision it read (D25, D26). A stale
revision is refused, so the agent reads again and re-plans.
"""

from __future__ import annotations

import json
from typing import Any, Callable
from urllib.parse import quote

from app.services.mcp import invoke
from app.services.mcp.registry import READ_ONLY_ANNOTATIONS, RouteRequest, Tool, register, write_annotations
from app.services.mcp.schema import object_schema as _object
from app.systems.store import ETAG_KIND

_SYSTEMS = "/api/v1/systems"
_SYSTEM = "/api/v1/systems/{system_id}"
_SYSTEM_ID = {"type": "string", "minLength": 1, "description": "The system id (sys_…), from list_systems."}
_REVISION = {"type": "integer", "minimum": 1, "description": "The revision you read with get_system."}


def _path(system_id: Any, suffix: str = "") -> str:
    return f"{_SYSTEMS}/{quote(str(system_id), safe='')}{suffix}"


def _etag(system_id: Any, revision: Any) -> str:
    return f'"{ETAG_KIND}:{system_id}:{int(revision)}"'


register(
    Tool(
        name="list_systems",
        title="List systems",
        description="List the System Builder systems you can see, with their revision. Read one with get_system.",
        input_schema=_object({}),
        route=("get", _SYSTEMS),
        args=lambda arguments: ({}, {}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="get_system",
        title="Read a system",
        description=(
            "Read a system's document (prism.system.v4: occurrences with their pinned sources, connections, "
            "sub-ports, exports, dismissed suggestions, accepted findings, layout) and its revision. Plan "
            "changes against this revision with apply_system_ops."
        ),
        input_schema=_object({"system_id": _SYSTEM_ID}, ("system_id",)),
        route=("get", _SYSTEM),
        args=lambda arguments: ({"system_id": arguments["system_id"]}, {}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="system_view",
        title="Derive a system's view",
        description=(
            "A system's derived view: each occurrence's connectors, each B2B connection's pin mapping (from the "
            "catalog pair's pin map or from the connectors' datums, or authored with set-mapping), system nets "
            "across boards, exports, sub-port suggestions (groups of a board connector's pins whose nets share a "
            "hierarchical sheet or a name stem such as CAN_H/CAN_L; store one by sending its accept op with a new "
            "id through apply_system_ops), mate suggestions (free rigid connectors on different occurrences whose "
            "parts are paired in the catalog or named as mating parts; ambiguous when a connector has rivals, "
            "complete when the pair has its gap and key relation; accept with apply_system_ops "
            "accept-suggestions), and findings with stable keys (accept one with apply_system_ops "
            "accept-finding). conn.part-unresolved names a connector part missing from the catalog, once per "
            "MPN; its action is the catalog project import that files it. Narrow it with "
            "occurrence, connection, net or severity. status pending means a board is still being prepared: "
            "the view is partial, ask again after retryAfterSeconds."
        ),
        input_schema=_object({
            "system_id": _SYSTEM_ID,
            "release": {"type": "integer", "minimum": 1, "description": "A frozen release number; absent for working revision."},
            "occurrence": {"type": "string", "description": "Only this occurrence id and what touches it."},
            "connection": {"type": "string", "description": "Only this connection id, its nets and findings."},
            "net": {"type": "string", "description": "Only the system net with this id or name."},
            "severity": {"type": "string", "enum": ["error", "warning", "info"],
                         "description": "Only findings of this severity or worse."},
        }, ("system_id",)),
        route=("get", f"{_SYSTEM}/view"),
        args=lambda arguments: ({"system_id": arguments["system_id"]},
                                {k: arguments[k] for k in ("release", "occurrence", "connection", "net", "severity")
                                 if arguments.get(k)}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="system_changes",
        title="Review a system's available changes",
        description=(
            "Occurrences whose source has a newer version: a followed board's branch tip, a device's latest "
            "released catalog revision, a package's latest release. For each, the interface differences "
            "(connectors added or removed, pins added, removed or renamed, nets changed, MPN changes, datum "
            "moves), the connections and exports on changed connectors, the findings it would raise and clear, "
            "and the accept-change op that moves the pin (send it with apply_system_ops). Keeping the pin is "
            "doing nothing."
        ),
        input_schema=_object({
            "system_id": _SYSTEM_ID,
            "occurrence": {"type": "string", "description": "Only this occurrence's change."},
        }, ("system_id",)),
        route=("get", f"{_SYSTEM}/changes"),
        args=lambda arguments: ({"system_id": arguments["system_id"]},
                                {"occurrence": arguments["occurrence"]} if arguments.get("occurrence") else {}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="trace_system_net",
        title="Trace a pin or net through a system",
        description=(
            "Every connector or board-silicon pin joined to one pin or system net through its board's nets, "
            "optional series passive bridges (R/L/FB/F), mapped mates, and harness wires. hops lists each pin "
            "once, nearest first, with via (start, net, package, mate, wire, or passive_bridge) and from. "
            "Pass `pin` (occurrence/connector/pin or net:<id>) or `net` (system net id or name)."
        ),
        input_schema=_object({
            "system_id": _SYSTEM_ID,
            "pin": {"type": "string", "minLength": 3, "maxLength": 300,
                    "description": "occurrence/connector/pin (e.g. obc1/J202/14) or net:<id>."},
            "net": {"type": "string", "minLength": 1, "maxLength": 200,
                    "description": "System net id or name (alternative to pin)."},
            "depth": {"type": "string", "enum": ["connector", "silicon"],
                      "description": "connector (default) or silicon (ICs, test points, passives)."},
            "bridge_passives": {"type": "boolean",
                                "description": "At silicon depth, bridge non-DNP 2-pin series passives."},
            "release": {"type": "integer", "minimum": 1, "description": "A frozen release number; absent for working revision."},
        }, ("system_id",)),
        route=("get", f"{_SYSTEM}/trace"),
        args=lambda arguments: (
            {"system_id": arguments["system_id"]},
            {
                **({"pin": arguments["pin"]} if arguments.get("pin") else {}),
                **({"net": arguments["net"]} if arguments.get("net") else {}),
                **({"depth": arguments["depth"]} if arguments.get("depth") else {}),
                **({"bridgePassives": "true"} if arguments.get("bridge_passives") else {}),
                **({"release": arguments["release"]} if arguments.get("release") else {}),
            },
        ),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="batch_trace_system_nets",
        title="Batch-trace multiple pins or nets through a system",
        description=(
            "Trace up to 200 pin keys (occ/ref/pin) or net:<id> targets in one call, optionally at silicon depth "
            "with series passive bridging. Returns each target with found=true/false and its trace."
        ),
        input_schema=_object({
            "system_id": _SYSTEM_ID,
            "pins": {"type": "array", "minItems": 1, "maxItems": 200, "items": {"type": "string"},
                     "description": "Pin keys (occ/ref/pin) or net:<id> targets."},
            "depth": {"type": "string", "enum": ["connector", "silicon"]},
            "bridge_passives": {"type": "boolean"},
            "release": {"type": "integer", "minimum": 1},
        }, ("system_id", "pins")),
        route=("post", f"{_SYSTEM}/trace"),
        args=lambda arguments: (
            {"system_id": arguments["system_id"]},
            {},
            {
                "pins": arguments["pins"],
                "depth": arguments.get("depth", "connector"),
                "bridgePassives": bool(arguments.get("bridge_passives", False)),
                **({"release": arguments["release"]} if arguments.get("release") else {}),
            },
        ),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="diff_system_revisions",
        title="Diff two snapshots of a system",
        description=(
            "Compare two snapshots of a system (frozen release numbers or 'working') across occurrences, B2B "
            "connections, harnesses/wires/BOM, system nets, and findings. Summarises firmwareImpact "
            "(breaking/additive/none), reRingOutCount, and reworkHarnesses."
        ),
        input_schema=_object({
            "system_id": _SYSTEM_ID,
            "base": {"type": "string", "description": "Baseline release number (e.g. '1') or 'working'; defaults to latest release."},
            "head": {"type": "string", "description": "Target release number or 'working' (default)."},
        }, ("system_id",)),
        route=("get", f"{_SYSTEM}/diff"),
        args=lambda arguments: (
            {"system_id": arguments["system_id"]},
            {
                **({"base": arguments["base"]} if arguments.get("base") else {}),
                **({"head": arguments["head"]} if arguments.get("head") else {}),
            },
        ),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="get_system_eait_package",
        title="Get a system's EAIT ring-out, isolation, power/ΔV, and safe-to-mate test package",
        description=(
            "Returns the shop-floor EAIT verification package for a system (working revision or frozen release): "
            "continuity ring-out table with expected mΩ, Hi-Pot/Megger isolation matrix, harness power/ampacity/ΔV "
            "budget, and per-connector safe-to-mate pre-flight checklist."
        ),
        input_schema=_object({
            "system_id": _SYSTEM_ID,
            "release": {"type": "integer", "minimum": 1, "description": "Frozen release number; absent for working revision."},
            "harness": {"type": "string", "description": "Optional harness id filter."},
        }, ("system_id",)),
        route=("get", f"{_SYSTEM}/eait"),
        args=lambda arguments: (
            {"system_id": arguments["system_id"]},
            {
                "format": "json",
                **({"release": arguments["release"]} if arguments.get("release") else {}),
                **({"harness": arguments["harness"]} if arguments.get("harness") else {}),
            },
        ),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="get_system_firmware_manifest",
        title="Get a system's typed firmware hardware manifest",
        description=(
            "Exports the typed firmware hardware manifest (prism.system.firmware_manifest.v1) combining typed bus "
            "instances (SPI/I2C/UART/CAN/USB/Ethernet/SWD), silicon-to-silicon IC endpoints and test points, and the "
            "directed power-tree rail DAG."
        ),
        input_schema=_object({
            "system_id": _SYSTEM_ID,
            "release": {"type": "integer", "minimum": 1, "description": "Frozen release number; absent for working revision."},
        }, ("system_id",)),
        route=("get", f"{_SYSTEM}/firmware-manifest"),
        args=lambda arguments: (
            {"system_id": arguments["system_id"]},
            {"release": arguments["release"]} if arguments.get("release") else {},
        ),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="list_system_parts",
        title="List a board occurrence's parts",
        description=(
            "Every part with pins on a board occurrence's pinned commit: reference, value, MPN, library id, "
            "footprint and pin count. Naming one in a connect, add-subport or export op makes it a connector of "
            "the system, so a connector the catalog does not know can still be exported or mated."
        ),
        input_schema=_object({
            "system_id": _SYSTEM_ID,
            "occurrence": {"type": "string", "minLength": 1, "maxLength": 100,
                           "description": "The board occurrence id, from the system's view."},
        }, ("system_id", "occurrence")),
        route=("get", f"{_SYSTEM}/occurrences/{{occ_id}}/parts"),
        args=lambda arguments: ({"system_id": arguments["system_id"], "occ_id": arguments["occurrence"]}, {}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="system_scene",
        title="Read a system's 3D scene",
        description=(
            "A system's 3D scene: models (each distinct board commit or device revision once, with its GLB url and "
            "toBody, the column-major 4x4 from the GLB's own coordinates into the body frame, mm) and bodies (each "
            "board and device, packages flattened with path [package, inner, ...], with how it is placed: root, "
            "mate, free or unplaced, its model key, and matrix, column-major 4x4 from its body frame into the "
            "root's, mm). Body frame: X right, Y up, Z out of the top copper, z 0 on a board's top. Poses come "
            "from the view's placement; change free ones with apply_system_ops set-pose. status pending means a "
            "board or model is still being prepared: ask again shortly."
        ),
        input_schema=_object({
            "system_id": _SYSTEM_ID,
            "revision": {**_REVISION, "description": "The revision you read with get_system; refused if it moved on."},
        }, ("system_id",)),
        route=("get", f"{_SYSTEM}/scene"),
        args=lambda arguments: ({"system_id": arguments["system_id"]},
                                {"revision": arguments["revision"]} if arguments.get("revision") else {}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="create_system",
        title="Create a system",
        description="Create an empty system, optionally in a project folder. Returns its id and revision 1.",
        input_schema=_object(
            {
                "name": {"type": "string", "minLength": 1, "maxLength": 120},
                "folder_id": {"type": "string", "description": "A project folder; it decides who can see the system."},
            },
            ("name",),
        ),
        route=("post", _SYSTEMS),
        args=lambda arguments: ({}, {}, {"name": arguments["name"], "folderId": arguments.get("folder_id")}),
        annotations=write_annotations(),
        action="design",
    )
)


def _guarded(method: str, suffix: Callable[[dict[str, Any]], str],
             body: Callable[[dict[str, Any]], dict[str, Any] | None],
             on_ok: Callable[[dict[str, Any], bytes], dict[str, Any]] | None = None):
    """Build an MCP tool executor that forwards optional `revision` as `If-Match`."""
    async def _run(app: Any, arguments: dict[str, Any], authorization: str,
                   request: RouteRequest) -> dict[str, Any]:
        system_id = arguments["system_id"]
        revision = arguments.get("revision")
        status, raw = await request(
            app, method, _path(system_id, suffix(arguments)), "", authorization, body(arguments),
            if_match=_etag(system_id, revision) if revision is not None else None,
        )
        if not 200 <= status < 300:
            return invoke.route_error(status, raw)
        if on_ok is not None:
            return invoke.success_result(on_ok(arguments, raw))
        return invoke.success_result(json.loads(raw.decode("utf-8")))

    return _run


_delete_system = _guarded("delete", lambda _a: "", lambda _a: None,
                          on_ok=lambda a, _raw: {"system_id": a["system_id"], "deleted": True})


register(
    Tool(
        name="delete_system",
        title="Delete a system",
        description=(
            "Delete a system at the revision you read. Its releases stay, so systems that nest them keep "
            "working. Refused when someone changed the system since."
        ),
        input_schema=_object({"system_id": _SYSTEM_ID, "revision": _REVISION}, ("system_id", "revision")),
        route=("delete", _SYSTEM),
        args=lambda arguments: ({"system_id": arguments["system_id"]}, {}),
        execute=_delete_system,
        annotations=write_annotations(destructive=True),
        action="design",
    )
)


_apply_system_ops = _guarded(
    "post", lambda _a: "/ops",
    lambda a: {"ops": a["ops"], "dryRun": bool(a.get("dry_run", False))},
)


register(
    Tool(
        name="apply_system_ops",
        title="Edit a system with a batch of ops",
        description=(
            "Apply a batch of ops to a system at the revision you read, all or nothing. Ops: add-occurrence "
            "(id, name, kind board|device|package, source), remove-occurrence, rename-occurrence, set-follow, "
            "accept-change (id, to: from system_changes), "
            "connect (id, kind b2b, a {occ, conn}, b {occ, conn}; refused with reason cable-connector when an end "
            "ends a cable), disconnect, set-mapping (id, mapping: "
            "'by-number', {a pin: b pin} or null; decides a mate the catalog cannot map), add-subport (id, occ, conn, name, "
            "pins), rename-subport, set-subport-pins, delete-subport, export (id, name, end), rename-export, "
            "unexport, accept-suggestions (keys from system_view's suggestions, or all true for every "
            "unambiguous one; optional ids, one per key, else m1, m2, …), dismiss-suggestion, restore-suggestion, "
            "accept-subport-suggestion (the suggestion's accept op from "
            "system_view plus a new id), dismiss-subport-suggestion, accept-finding (key, "
            "note), unaccept-finding, set-layout (items). 3D (phase 3): set-root (id or null), set-pose (id, pose {x, y, z, "
            "rx, ry, rz}: mm, degrees; omitted fields kept), clear-pose (id). Harnesses (phase 2): add-harness (id, name, defaults {awg, type, "
            "endAllowanceMm, bendRatio, spec}, numbering: static|position for the C1/W3 designators), set-harness, remove-harness, restore-harness (harness, snapshot: the harness as read, layout and "
            "layout3d: its harness/… entries; puts them back as a new revision, for undo); add-harness-end (harness, id, optional occ, conn, "
            "subport, side left|right: a port of the harness block, unbound until occ and conn are given; harnesses "
            "share a connector through distinct sub-ports), bind-harness-end (harness, end, occ, conn, subport), "
            "unbind-harness-end (harness, end; wires stay), set-harness-end (harness, end, side), "
            "set-harness-end-parts (harness, end, housing, contact, backshell), set-end-accessory (harness, end, kind "
            "backshell|boot|dust-cover|lock|seal|cavity-plug, mpn or null to take it off, qty; a cavity plug's count is "
            "the end's unwired cavities), set-cavity-contact (harness, end, cavity, contact or null: a cavity's own "
            "contact over the end's), remove-harness-end; add-harness-node "
            "(harness, id, kind breakout|patch|splice, name, ways), set-harness-node (name, ways, plug, receptacle; "
            "mpn for a splice), remove-harness-node (a splice merges the two wires meeting there); a wire end may "
            "be {end: splice id} with no cavity, or {end, termination: backshell|open} (a shield or drain on the "
            "backshell, or a floating end); add-bundle (harness, id, a, b: end or node ids, lengthMm), set-bundle, "
            "set-bundle-covering (harness, bundle, covering {kind sleeve|heat-shrink|tape|conduit|braid, mpn} or null), remove-bundle, "
            "split-bundle (harness, bundle, node {id, kind, name, ways}, ids: the two new bundles), set-bundle-route "
            "(harness, bundle, route [{x, y, z}] mm in the root frame or null), set-node-pose (harness, node, pose "
            "{x, y, z, rx, ry, rz} or null); add-pathway (id, name, points [{x, y, z}] at least two, mm in the root "
            "frame: a guide every unrouted bundle's suggestion follows), set-pathway (id, name?, points?), "
            "remove-pathway (id); add-wire (harness, "
            "id, a {end, cavity}, b {end, cavity}, awg, colour {base, stripe}, type, signal, via [{node, cavity}]), "
            "set-wire, remove-wire, make-cable (harness, wires, id?, name, jacket, shield, mpn, layMm; a cable without "
            "a jacket is a twisted group, layMm its lay length), set-cable, remove-cable, set-wire-cable (harness, wire, cable or null, "
            "core: 1… or S for the shield), set-wire-spec (harness, wires, spec {conductor solid|stranded, strands, "
            "strandMm, wallMm, insulation} or null; over the harness defaults' spec, field by field; a wire with no "
            "catalog OD takes gauge and wall as its OD), autowire (harness, from, to: "
            "end ids, prefix, fallback: number (default) or none; joins free pins with the same net or pin name, "
            "then the free pins with the same pin number), colour-wires (harness, policy "
            "'function'). An end's proposals list catalog housings and contacts; a finding's action op applies as "
            "it is. Bundles form a tree; a "
            "cavity takes one wire. Ids inside a harness are the harness's own; layout keys are harness/item. "
            "You choose the ids: lowercase, unique in the system, "
            "never reused. A package (a release of another system) that would make this system contain itself, at "
            "any depth, is refused with reason cycle. Send dry_run true first: the result is the document it would store and the view's "
            "delta (findings raised and cleared, connection status changes), and nothing is stored. A refused "
            "op names its index and a reason; a stale revision means read again with get_system and re-plan."
        ),
        input_schema=_object(
            {
                "system_id": _SYSTEM_ID,
                "revision": _REVISION,
                "ops": {"type": "array", "minItems": 1, "maxItems": 500,
                        "items": {"type": "object", "required": ["op"], "properties": {"op": {"type": "string"}}}},
                "dry_run": {"type": "boolean", "description": "Return the result without storing it."},
            },
            ("system_id", "revision", "ops"),
        ),
        route=("post", f"{_SYSTEM}/ops"),
        args=lambda arguments: ({"system_id": arguments["system_id"]}, {}),
        execute=_apply_system_ops,
        annotations=write_annotations(),
        action="design",
    )
)


register(
    Tool(
        name="list_system_releases",
        title="List a system's releases",
        description=(
            "A system's releases, newest first: number, label, the revision it froze, the systems it contains at "
            "any depth, its exports (the ports a package of it shows) and its finding counts. Place one in "
            "another system with apply_system_ops add-occurrence kind package, source {systemId, release}."
        ),
        input_schema=_object({"system_id": _SYSTEM_ID}, ("system_id",)),
        route=("get", f"{_SYSTEM}/releases"),
        args=lambda arguments: ({"system_id": arguments["system_id"]}, {}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)


register(
    Tool(
        name="list_system_parents",
        title="List the systems that place a system as a package",
        description=(
            "Every system you can see whose current document places this one as a package: its id, name, the "
            "package occurrence there and that sheet's pin order ({left, right} names top to bottom), or null "
            "when that sheet was never arranged."
        ),
        input_schema=_object({"system_id": _SYSTEM_ID}, ("system_id",)),
        route=("get", f"{_SYSTEM}/parents"),
        args=lambda arguments: ({"system_id": arguments["system_id"]}, {}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)


_release_system = _guarded("post", lambda _a: "/releases", lambda a: {"label": a.get("label") or ""})


register(
    Tool(
        name="release_system",
        title="Release a system",
        description=(
            "Freeze a system at the revision you read as its next numbered, immutable release: the document, "
            "the exact sources, the view and its exports. Other systems nest a release as a package. Refused "
            "(system_release_blocked, with blockers) while a board is pending, an error is open (fix it or "
            "accept it with a note), or a package contains this system. The release records you as its author."
        ),
        input_schema=_object({
            "system_id": _SYSTEM_ID,
            "revision": _REVISION,
            "label": {"type": "string", "maxLength": 200, "description": "A short label, such as qualification."},
        }, ("system_id", "revision")),
        route=("post", f"{_SYSTEM}/releases"),
        args=lambda arguments: ({"system_id": arguments["system_id"]}, {}),
        execute=_release_system,
        annotations=write_annotations(),
        action="design",
    )
)


_generate_system_icd = _guarded(
    "post", lambda _a: "/icd",
    lambda a: {"format": a.get("format") or "pdf", "release": a.get("release")},
)


register(
    Tool(
        name="generate_system_icd",
        title="Generate a system's ICD",
        description=(
            "Queue a system's interface control document: a cover of its exact sources, one pin table per mate "
            "(A pin, net, type, B pin, net, type, mapped or unpaired), one per export, and the findings with "
            "their acceptance notes. format pdf (default), csv (the pin rows, for tools), or json. Give release for a "
            "release's ICD, or revision for the current one (refused if the system moved on). Returns job_id: "
            "poll get_job until it completes, then download GET /api/v1/jobs/{job_id}/artifact."
        ),
        input_schema=_object({
            "system_id": _SYSTEM_ID,
            "format": {"type": "string", "enum": ["pdf", "csv", "json"]},
            "release": {"type": "integer", "minimum": 1, "description": "A release number, from list_system_releases."},
            "revision": {"type": "integer", "minimum": 1,
                         "description": "The revision you read; the ICD is refused if the system has moved on."},
        }, ("system_id",)),
        route=("post", f"{_SYSTEM}/icd"),
        args=lambda arguments: ({"system_id": arguments["system_id"]}, {}),
        execute=_generate_system_icd,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="get_system_release",
        title="Read a frozen system release snapshot",
        description=(
            "Read a frozen numbered release of a system: its document, exact resolved sources, derived view, "
            "contained systems, and frozen 3D scene."
        ),
        input_schema=_object({
            "system_id": _SYSTEM_ID,
            "number": {"type": "integer", "minimum": 1, "description": "The release number, from list_system_releases."},
        }, ("system_id", "number")),
        route=("get", f"{_SYSTEM}/releases/{{number}}"),
        args=lambda arguments: ({"system_id": arguments["system_id"], "number": arguments["number"]}, {}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="search_system_addables",
        title="Search what a system can place",
        description=(
            "Projects, ready catalog devices and package releases matching q, each with the source an "
            "add-occurrence op pins: a board at its branch tip, a device at its released revision, a package at "
            "its system's latest release; a system never released is listed with source null (release it first). "
            "Pass system to leave out that system and the releases that contain it. "
            "Place one with apply_system_ops add-occurrence (id, name, kind, source)."
        ),
        input_schema=_object({
            "q": {"type": "string", "maxLength": 200, "description": "Matches names; empty lists everything."},
            "system": {"type": "string", "description": "The system you are editing."},
            "limit": {"type": "integer", "minimum": 1, "maximum": 100, "description": "At most this many of each kind."},
        }),
        route=("get", f"{_SYSTEMS}/addables"),
        args=lambda arguments: ({}, {k: arguments[k] for k in ("q", "system", "limit") if arguments.get(k)}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)


_HARNESS_ID = {"type": "string", "minLength": 1, "description": "The harness id, from system_view's harnesses."}
_RELEASE = {"type": "integer", "minimum": 1, "description": "A release number; absent for the current revision."}


def _harness_read(name: str, title: str, suffix: str, description: str) -> Tool:
    return Tool(
        name=name,
        title=title,
        description=description,
        input_schema=_object({"system_id": _SYSTEM_ID, "harness_id": _HARNESS_ID, "release": _RELEASE},
                             ("system_id", "harness_id")),
        route=("get", f"{_SYSTEM}/harnesses/{{harness_id}}/{suffix}"),
        args=lambda arguments: ({"system_id": arguments["system_id"], "harness_id": arguments["harness_id"]},
                                {"release": arguments["release"]} if arguments.get("release") else {}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )


register(_harness_read(
    "system_wire_list", "Read a harness's wire list", "wirelist",
    "A harness's wire list: one row per wire with both ends (occurrence, connector, cavity, pin name), its "
    "signal, gauge, colour, type, cable and core, route (bundle ids), segments, length (null until every bundle "
    "on its route has one) and length_source (typed, routed, suggested or none). Give release for what a release froze.",
))
register(_harness_read(
    "system_harness_bom", "Read a harness's BOM", "bom",
    "A harness's bill of materials per assembly (a patch connector splits a harness into assemblies): housings, "
    "contacts (each cavity's own part, else the end's), connector accessories (backshell, boot, dust cover, lock, "
    "seal; cavity plugs, one per unwired cavity), patch plugs and receptacles and splices in pieces, wire in "
    "millimetres per gauge and colour, jacketed cables in millimetres (their cores are not counted as wire), and "
    "bundle coverings in millimetres of the bundle. "
    "unknown_length counts wires left out of the quantity because a bundle on their route has no length.",
))

register(_harness_read(
    "system_harness_nx_export", "Read a harness's NX exchange package", "nx",
    "A harness's exchange package for mechanical CAD (Siemens NX): every port's connector with its board part, "
    "housing, contact, backshell, accessories (kind, mpn, qty), cavities (pin name, net, wire, the wired cavity's "
    "contact) and pose (the board connector's mating datum in "
    "the system root frame, mm: origin, normal = z, key = x; null while unplaced or without a datum), plus the "
    "wire list and BOM rows. Give release for what a release froze.",
))

_DRAWING_OPTIONS = ("pages", "size", "title", "drawing_number", "drawing_revision", "author", "approver", "nets")


_generate_harness_drawing = _guarded(
    "post",
    lambda a: f"/harnesses/{quote(str(a['harness_id']), safe='')}/drawing",
    lambda a: {"release": a.get("release"),
               **{k: a[k] for k in _DRAWING_OPTIONS if a.get(k) is not None}},
)


register(
    Tool(
        name="generate_harness_drawing",
        title="Generate a harness drawing",
        description=(
            "Queue a harness drawing as a PDF: the formboard (the bundle tree with ends, breakouts, patch "
            "connectors and bundle lengths), a connector table per end, the wire list and the BOM. pages picks "
            "which of those print, size the sheet (A4, A3, A2; landscape), title, drawing_number, "
            "drawing_revision, author and approver go in the title block (scale always reads NTS), and nets "
            "lists only the wires on those nets. Give release "
            "for a release's drawing, or revision for the current one (refused if the system moved on). Returns "
            "job_id: poll get_job until it completes, then download GET /api/v1/jobs/{job_id}/artifact."
        ),
        input_schema=_object({
            "system_id": _SYSTEM_ID,
            "harness_id": _HARNESS_ID,
            "release": _RELEASE,
            "revision": {"type": "integer", "minimum": 1,
                         "description": "The revision you read; the drawing is refused if the system has moved on."},
            "pages": {"type": "array", "minItems": 1,
                      "items": {"type": "string", "enum": ["formboard", "connectors", "wires", "bom"]}},
            "size": {"type": "string", "enum": ["A4", "A3", "A2"]},
            "title": {"type": "string", "maxLength": 80},
            "drawing_number": {"type": "string", "maxLength": 80},
            "drawing_revision": {"type": "string", "maxLength": 16},
            "author": {"type": "string", "maxLength": 80},
            "approver": {"type": "string", "maxLength": 80},
            "nets": {"type": "array", "items": {"type": "string", "maxLength": 200},
                     "description": "Full net names, as the view's wires carry them."},
        }, ("system_id", "harness_id")),
        route=("post", f"{_SYSTEM}/harnesses/{{harness_id}}/drawing"),
        args=lambda arguments: ({"system_id": arguments["system_id"], "harness_id": arguments["harness_id"]}, {}),
        execute=_generate_harness_drawing,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)
