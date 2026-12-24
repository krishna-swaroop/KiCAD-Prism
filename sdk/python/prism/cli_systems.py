"""``prism systems``: System Builder systems.

Registered by :func:`prism.cli.build_parser`. A write is refused when the system
changed since ``--etag`` was read; without it, the system is read just before.
Edits save the working copy. Only ``prism systems export`` makes a revision.
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path
from typing import Any, Callable

Row = Callable[[dict[str, Any]], list[Any]]


def _show(args: argparse.Namespace, data: Any, headers: list[str], rows: list[list[Any]]) -> int:
    from .cli import _json, _table

    if args.json:
        _json(data)
    else:
        _table(headers, [["" if cell is None else cell for cell in row] for row in rows])
    return 0


def _etag(client: Any, args: argparse.Namespace) -> str:
    return args.etag or client.get_system(args.system)["etag"]


def _end(end: dict[str, Any]) -> str:
    return f"{end['occ']}/{end['conn']}"


def _system_row(system: dict[str, Any]) -> list[Any]:
    latest = system.get("latestRevision") or {}
    return [system.get("id"), system.get("name"), latest.get("number"), "yes" if system.get("unexportedChanges") else ""]


_SYSTEM = ["ID", "NAME", "LATEST REVISION", "UNEXPORTED CHANGES"]


def _list(client: Any, args: argparse.Namespace) -> int:
    page = client.list_systems()
    return _show(args, page, _SYSTEM, [_system_row(s) for s in page["items"]])


def _get(client: Any, args: argparse.Namespace) -> int:
    system = client.get_system(args.system)
    return _show(args, system, ["ID", "NAME", "KIND", "SOURCE"], [
        [o["id"], o["name"], o["kind"], " ".join(f"{k}={v}" for k, v in o["source"].items())]
        for o in system["document"]["occurrences"]])


def _wire_end(harness: dict[str, Any], end: dict[str, Any]) -> str:
    at = next((e for e in harness["ends"] if e["id"] == end["at"]), None)
    name = (at or {}).get("name") or (at or {}).get("label") or end["at"].upper()
    return f"{name} {end.get('cavity') or end.get('land') or ''}".strip()


def _length(line: dict[str, Any]) -> str:
    if line.get("lengthMm") is None:
        return ""
    unknown = line["unknownLengths"]
    known = f"{line['lengthMm']:g}" if line["quantity"] > unknown else ""
    return " + ".join(filter(None, [known, f"{unknown} unknown" if unknown else ""]))


def _view(client: Any, args: argparse.Namespace) -> int:
    from .cli import _json, _table

    view = client.get_system_view(args.system, occurrence=args.occurrence, connection=args.connection, harness=args.harness,
                                  net=args.net, severity=args.severity)
    if args.json:
        _json(view)
        return 0
    print(f"{view['status']}: " + ", ".join(f"{view['counts'].get(k, 0)} {k}" for k in ("error", "warning", "info")))
    _table(["CONNECTION", "A", "B", "THROUGH", "STATUS", "PINS", "WIRED"], [
        [c["id"], _end(c["a"]), _end(c["b"]), " ".join(t["patch"] for t in c.get("through") or []),
         c["status"] + (", test only" if c.get("testOnly") else ""), len(c.get("pins") or []),
         c.get("wired", 0) if c["kind"] == "link" else ""] for c in view["connections"]])
    if view.get("patches"):
        _table(["PATCH", "NAME", "KIND", "MOUNTING", "PINS USED", "HARNESSES"], [
            [p["id"], p["name"], p["kind"], p["mounting"], f"{sum(1 for n in p['pins'] if n['on'])} of {p['pinCount']}",
             " | ".join(" ".join(half) or "-" for half in p["harnesses"])] for p in view["patches"]])
    if args.connection:
        _table(["A PIN", "A NET", "B PIN", "B NET"], [
            [p["a"]["number"], p["a"].get("net") or "", p["b"]["number"], p["b"].get("net") or ""]
            for c in view["connections"] for p in c.get("pins") or []])
    if view.get("harnesses"):
        _table(["HARNESS", "NAME", "LINKS", "WIRES", "TO WIRE"], [
            [h["id"], h["name"], ", ".join(_carried(k) for k in h["links"]), len(h["wires"]), len(h["proposed"])] for h in view["harnesses"]])
    if args.harness:
        for harness in view["harnesses"]:
            _table(["WIRE", "FROM", "TO", "SIGNAL", "AWG", "COLOR", "CUT MM"], [
                [w["designator"], _wire_end(harness, w["a"]), _wire_end(harness, w["b"]), w.get("signal") or "",
                 "" if w.get("gauge") is None else w["gauge"], "/".join(filter(None, [w.get("color"), w.get("stripe")])),
                 "unknown" if w.get("cutMm") is None else f"{w['cutMm']:g}"] for w in harness["wires"]])
            _table(["PART", "MPN", "WHAT", "QTY", "LENGTH MM", "ON"], [
                [b["kind"], b.get("mpn") or "", b.get("description") or "", b["quantity"], _length(b), ", ".join(b["items"])]
                for b in harness["bom"]])
    _table(["SEVERITY", "FINDING", "ACCEPTED"], [
        [f["severity"], f["message"], "yes" if f.get("accepted") else ""] for f in view["findings"]])
    return 0


def _parts(client: Any, args: argparse.Namespace) -> int:
    parts = client.list_system_parts(args.system, args.occurrence)
    if parts["status"] != "ready":
        print(f"{args.occurrence} is {parts['status']}", file=sys.stderr)
    return _show(args, parts, ["REFERENCE", "VALUE", "MPN", "PINS"], [
        [p["reference"], p["value"], p["mpn"], p["pins"]] for p in parts["items"]])


def _nets(client: Any, args: argparse.Namespace) -> int:
    found = client.search_system_nets(args.system, q=args.query, limit=args.limit)
    return _show(args, found, ["NET", "BOARD", "AT", "ITEM", "ALSO", "BOARDS", "PINS"], [
        [n["label"], " / ".join(n["board"]), n["start"]["at"], n["start"].get("item") or "", ", ".join(n["names"]), n["boards"], n["pins"]]
        for n in found["nets"]])


def _trace(client: Any, args: argparse.Namespace) -> int:
    trace = client.trace_system_net(args.system, at=args.at, net=args.net, conn=args.conn, pin=args.pin, item=args.item,
                                    through=args.through or None)
    if trace["status"] != "ready":
        print("A board is still being prepared; this may be incomplete", file=sys.stderr)
    rows = []
    for index, segment in enumerate(trace["segments"]):
        reached = segment.get("from") or {}
        connection = reached.get("connection") or {}
        crossed = [i for h in connection.get("harnesses") or [] for i in (*h["wires"], *h["parts"])]
        via = " ".join(filter(None, [connection.get("id"), *crossed, *(connection.get("patches") or [])]))
        via = via or reached.get("part") or ""
        stops = [f"{p['conn']}.{p['number']} {p['stop']['reason']}" for p in segment["pins"] if p.get("stop")]
        rows.append([index, reached.get("segment"), via, " / ".join([*(w["name"] for w in segment["within"]), segment["name"]]),
                     segment["net"], " ".join(f"{p['conn']}.{p['number']}" for p in segment["pins"]),
                     " ".join(p["ref"] for p in segment["parts"]), "; ".join(stops),
                     " ".join(s["id"] for s in segment["series"] if s["segment"] is None)])
    return _show(args, trace, ["#", "FROM", "VIA", "BOARD", "NET", "PINS", "PARTS", "STOPS", "SERIES"], rows)


def _placements(client: Any, args: argparse.Namespace) -> int:
    page = client.list_system_placements(project=args.project)
    return _show(args, page, ["SYSTEM", "NAME", "AT", "BOARD", "COMMIT"], [
        [p["systemId"], p["system"], p["at"], " / ".join(p["path"]), p["commit"]] for p in page["items"]])


def _changes(client: Any, args: argparse.Namespace) -> int:
    review = client.get_system_changes(args.system, occurrence=args.occurrence)
    return _show(args, review, ["OCCURRENCE", "STATUS", "TO", "CONNECTIONS"], [
        [c["occurrence"], c["status"], c["accept"]["to"] if c.get("accept") else "", ", ".join(c.get("connections") or [])]
        for c in review["changes"]])


def _addables(client: Any, args: argparse.Namespace) -> int:
    page = client.search_system_addables(q=args.query, system=args.system, limit=args.limit)
    return _show(args, page, ["KIND", "NAME", "DETAIL", "SOURCE"], [
        [a["kind"], a["name"], a["detail"], json.dumps(a["source"])] for a in page["items"]])


def _create(client: Any, args: argparse.Namespace) -> int:
    system = client.create_system(body={"name": args.name, "folderId": args.folder})
    return _show(args, system, _SYSTEM, [_system_row(system)])


def _apply(client: Any, args: argparse.Namespace) -> int:
    from .cli import _json

    text = sys.stdin.read() if args.plan == "-" else Path(args.plan).read_text(encoding="utf-8")
    plan = json.loads(text)
    ops = plan["ops"] if isinstance(plan, dict) else plan
    result = client.apply_system_ops(args.system, body={"ops": ops, "dryRun": args.dry_run}, if_match=_etag(client, args))
    if args.json:
        _json(result)
        return 0
    print("dry run, nothing saved" if result["dryRun"] else "saved" if result["changed"] else "nothing to change")
    findings = (result.get("delta") or {}).get("findings") or {}
    for finding in findings.get("raised") or []:
        print(f"raises {finding['severity']}: {finding['message']}")
    for key in findings.get("cleared") or []:
        print(f"clears {key}")
    return 0


def _revisions(client: Any, args: argparse.Namespace) -> int:
    if args.number is not None:
        found = client.get_system_revision(args.system, args.number)
        return _show(args, found, _REVISION, [_revision_row(found)])
    page = client.list_system_revisions(args.system)
    return _show(args, page, _REVISION, [_revision_row(r) for r in page["items"]])


_REVISION = ["REVISION", "LABEL", "CONTAINS", "EXPORTED BY", "EXPORTED"]


def _revision_row(revision: dict[str, Any]) -> list[Any]:
    return [revision["number"], revision["label"], ", ".join(revision["contains"]), revision["exportedBy"],
            revision["exportedAt"]]


def _export(client: Any, args: argparse.Namespace) -> int:
    from .cli import _json

    made = client.export_system(args.system, body={"label": args.label}, if_match=_etag(client, args))
    if args.json:
        _json(made)
    else:
        print(f"revision {made['number']}" + ("" if made["created"] else " (nothing changed since)"))
    return 0


def _scene(client: Any, args: argparse.Namespace) -> int:
    scene = client.get_system_scene(args.system)
    if scene["status"] != "ready":
        print("A board is still being prepared; this may be incomplete", file=sys.stderr)
    return _show(args, scene, ["PATH", "NAME", "KIND", "FROM", "POSITION MM", "ROTATION XYZW"], [
        [i["path"], i["name"], i["kind"], i.get("source"), " ".join(f"{v:g}" for v in i["translationMm"]),
         " ".join(f"{v:g}" for v in i["rotation"])] for i in scene["items"]])


def _add_model(client: Any, args: argparse.Namespace) -> int:
    path = Path(args.file)
    model = client.add_system_model(args.system, name=path.name, body=path.read_bytes())
    return _show(args, model, ["MODEL", "NAME", "SIZE MM"], [
        [model["key"], model["name"], " ".join(f"{b - a:.1f}" for a, b in zip(model["boundsMm"]["minMm"], model["boundsMm"]["maxMm"]))]])


def _assembly(client: Any, args: argparse.Namespace) -> int:
    """Bring in a CAD assembly: a STEP file, or the design open in SolidCraft."""
    if args.file:
        if args.follow or args.design:
            raise SystemExit("--design and --follow are for a design in SolidCraft, without a file")
        path = Path(args.file)
        return _show_assembly(args, _send_assembly(client, args.system, path.name, path.read_bytes()))
    from .client import PrismError
    from .solidcraft import SolidCraft, SolidCraftError, find

    cache = Path.home() / ".cache" / "prism" / "cad"
    cache.mkdir(parents=True, exist_ok=True)
    cad = found = None
    wanted = (args.design,) if args.design else ()
    sent = seen = key = None
    changed, said = 0.0, ""

    def say(text: str) -> None:
        nonlocal said
        if text != said:
            print(text, file=sys.stderr, flush=True)
            said = text

    try:
        while True:
            try:
                if cad is None:
                    cad = SolidCraft([find(), "mcp", "--allow-path", str(cache)])
                    found = _design(cad, wanted)
                    wanted = tuple(filter(None, (found.get("path"), found["document_id"])))
                    sent = seen = None
                now = cad.revision(found["document_id"])
                if now != seen:
                    seen, changed = now, time.monotonic()
                # Half a move is not worth sending.
                if sent is None or (now != sent and time.monotonic() - changed >= 2):
                    data = cad.assembly(found["document_id"], cache)
                    made = _send_assembly(client, args.system, f"{found['name']}.step", data)
                    sent = now
                    if not args.follow:
                        return _show_assembly(args, made)
                    if made["key"] != key:
                        print(f"{found['name']}: sent", file=sys.stderr, flush=True)
                    key, said = made["key"], ""
            except SolidCraftError as failure:
                if not args.follow:
                    raise SystemExit(str(failure)) from failure
                say(str(failure))
                if cad is not None:
                    cad.close()
                cad = None
                time.sleep(3)
            except PrismError as failure:
                if not args.follow or failure.status in (401, 403, 404, 413, 422):
                    raise
                say(f"Prism: {failure}")
                time.sleep(3)
            except OSError as failure:
                if not args.follow:
                    raise
                say(f"Prism: {failure}")
                time.sleep(3)
            time.sleep(0.3)
    except KeyboardInterrupt:
        return 0
    finally:
        if cad is not None:
            cad.close()


def _send_assembly(client: Any, system: str, name: str, data: bytes) -> dict[str, Any]:
    # A satellite's file is hundreds of megabytes.
    before, client.timeout = client.timeout, max(client.timeout, 600)
    try:
        return client.add_system_assembly(system, name=name, body=data)
    finally:
        client.timeout = before


def _show_assembly(args: argparse.Namespace, made: dict[str, Any]) -> int:
    return _show(args, made, ["ASSEMBLY", "NAME"], [[made["key"], made["name"]]])


def _carried(link: dict[str, Any]) -> str:
    """`l1`, or `l1 (pc1 to end)` for a link the harness carries only part of the way."""
    if not link.get("from") and not link.get("to"):
        return str(link["link"])
    return f"{link['link']} ({link.get('from') or 'start'} to {link.get('to') or 'end'})"


def _output(client: Any, args: argparse.Namespace) -> int:
    body = client.get_harness_output(args.system, args.harness, args.file, revision=args.revision, paper=args.paper,
                                     label=args.label, label_size=args.label_size, to_scale=args.to_scale)
    return _save(body, args.output, f"{args.harness}-{args.file}")


def _bom(client: Any, args: argparse.Namespace) -> int:
    return _save(client.get_system_bom(args.system, revision=args.revision), args.output, f"{args.system}-bom.csv")


def _save(body: Any, output: str | None, name: str) -> int:
    raw = body if isinstance(body, bytes) else str(body).encode("utf-8")
    if output == "-":
        sys.stdout.buffer.write(raw)
        return 0
    path = Path(output or name)
    path.write_bytes(raw)
    print(path)
    return 0


def _design(cad: Any, wanted: tuple[str, ...]) -> dict[str, Any]:
    from .solidcraft import SolidCraftError

    designs = cad.designs()
    found = [d for d in designs if ({d["name"], d.get("path"), d["document_id"]} & set(wanted) if wanted else d.get("active"))]
    if not found:
        raise SolidCraftError(f"{wanted[0]} is not open in SolidCraft" if wanted else "No design is open in SolidCraft")
    return found[0]


_HELD = {"not-joined": "a connector is not joined", "loose-end": "a curve ends on nothing", "loop": "two ways round between connectors",
         "same-point": "two connectors at one point", "changed-in-both": "it has changed here and in Prism"}


#: Seconds between looks at the design, which cost a millisecond, and at Prism.
_LOOK_S, _ASK_S, _DRAG_DEBOUNCE_S, _IDLE_RESET_S = 0.05, 0.1, 0.12, 0.2


def _link(client: Any, args: argparse.Namespace) -> int:
    """Keep a harness and a design in step until interrupted. A lost connection on either side is tried again."""
    if getattr(args, "all_harnesses", False):
        return _link_all_harnesses(client, args)
    if args.harness is None:
        return _link_places(client, args)
    from .cad_link import Drawing
    from .client import PrismError
    from .solidcraft import SolidCraft, SolidCraftError, find

    if args.unlink:
        client.delete_harness_cad(args.system, args.harness)
        return 0
    client.keep_connection()
    cache = Path.home() / ".cache" / "prism" / "cad"
    cache.mkdir(parents=True, exist_ok=True)
    cad = drawing = None
    # After the first connection only the same design will do, whichever tab is in front.
    wanted = (args.design,) if args.design else ()
    said, body, revision, sent, asked, etag, view, layout = "", None, None, 0.0, 0.0, None, None, {}
    last_change, pending_follow, redraw = 0.0, False, args.redraw

    def say(text: str) -> None:
        nonlocal said
        if text != said:
            print(text, file=sys.stderr, flush=True)
            said = text

    def read() -> dict[str, Any]:
        return {"tool": "solidcraft", "design": {"id": drawing.design.get("path") or drawing.document, "name": drawing.design["name"]}, **drawing.read()}

    try:
        while True:
            try:
                if cad is None:
                    cad = SolidCraft([find(), "mcp", "--compact", "--allow-path", str(cache)])
                    design = _design(cad, wanted)
                    wanted = tuple(filter(None, (design.get("path"), design["document_id"])))
                    drawing, revision, etag = Drawing(cad, design, args.system, args.harness, cache=cache), None, None
                    view, pending_follow = None, False
                # Said again every few seconds, so that Prism knows the design is still open.
                due = time.monotonic() - sent >= 3 or not sent
                if (due or time.monotonic() - asked >= _ASK_S) and not args.read_only:
                    asked = time.monotonic()
                    system = client.get_system_if_changed(args.system, etag)
                    if system is not None:
                        if drawing.busy():
                            say(f"Waiting to draw: finish the sketch or component, or bring {drawing.design['name']} to the front")
                        else:
                            etag = system["etag"]
                            # The design is read again only when it has changed since.
                            if body is None or cad.revision(drawing.document) != revision:
                                body = read()
                            revision = None
                            shape = client.put_harness_cad(args.system, args.harness, body=body).get("shape") or {}
                            drawing.adopt(shape)
                            view, layout = client.get_system_view(args.system, harness=args.harness), system["document"].get("layout") or {}
                            unplaced = [e["name"] for e in view["harnesses"][0]["ends"] if e.get("name") and not e.get("at")]
                            if unplaced:
                                say(f"Not placed in 3D: {', '.join(unplaced)}")
                            try:
                                for line in drawing.draw(view, layout, redraw=redraw, reshaped=shape.get("state") in ("proposed", "held")):
                                    say(f"{drawing.design['name']}: {line}")
                            except SolidCraftError as failure:
                                say(f"Not drawn: {failure}")
                            redraw = False
                now = cad.revision(drawing.document)
                now_t = time.monotonic()
                if now != revision:
                    quiet_before = now_t - last_change >= _IDLE_RESET_S
                    last_change = now_t
                    if args.once or quiet_before:
                        if view is not None and not args.read_only and not drawing.busy():
                            for line in drawing.follow(view, layout):
                                say(f"{drawing.design['name']}: {line}")
                            now = cad.revision(drawing.document)
                        body = read()
                        revision, due, pending_follow = now, True, False
                    else:
                        pending_follow = True
                elif pending_follow and now_t - last_change >= _DRAG_DEBOUNCE_S:
                    if view is not None and not args.read_only and not drawing.busy():
                        for line in drawing.follow(view, layout):
                            say(f"{drawing.design['name']}: {line}")
                        now = cad.revision(drawing.document)
                    body = read()
                    revision, due, pending_follow = now, True, False
                if due and body is not None:
                    found = client.put_harness_cad(args.system, args.harness, body=body)
                    sent = time.monotonic()
                    named = {s: [b["bundle"].upper() for b in found["bundles"] if b["state"] == s]
                             for s in ("same", "changed", "missing", "broken", "ambiguous")}
                    say(f"{drawing.design['name']}: {len(named['same'])} agree, {len(named['changed'])} differ, {len(named['missing'])} not routed"
                        + "".join(f"; {what}: {', '.join(named[s])}" for s, what in (("broken", "cannot be measured"), ("ambiguous", "drawn twice")) if named[s])
                        + {"proposed": "; branches another way, to accept in Prism", "held": f"; cannot be taken: {_HELD.get((found.get('shape') or {}).get('reason'), 'unclear')}"}.get(
                            (found.get("shape") or {}).get("state"), ""))
            except SolidCraftError as failure:
                if args.once:
                    raise SystemExit(str(failure)) from failure
                say(str(failure))
                if cad is not None:
                    cad.close()
                cad = None
                time.sleep(3)
            except PrismError as failure:
                # Refused for good, unlike a server that is away for a moment.
                if args.once or failure.status in (401, 403, 404, 409, 422):
                    raise
                say(f"Prism: {failure}")
                sent = 0.0
                time.sleep(3)
            except OSError as failure:
                # No answer, or a slow one: Prism may be restarting, or the machine busy.
                if args.once:
                    raise
                say(f"Prism: {failure}")
                sent = 0.0
                time.sleep(3)
            if args.once:
                return 0
            time.sleep(_LOOK_S)
    except KeyboardInterrupt:
        return 0
    finally:
        if cad is not None:
            cad.close()


def _link_all_harnesses(client: Any, args: argparse.Namespace) -> int:
    """Keep every harness of a system in step with one SolidCraft design over a single MCP session."""
    from .cad_link import Drawing
    from .client import PrismError
    from .solidcraft import SolidCraft, SolidCraftError, find

    client.keep_connection()
    cache = Path.home() / ".cache" / "prism" / "cad"
    cache.mkdir(parents=True, exist_ok=True)
    cad = design = None
    drawings: dict[str, Drawing] = {}
    wanted = (args.design,) if args.design else ()
    said, revision, sent, asked, etag, view, layout = "", None, 0.0, 0.0, None, None, {}
    last_change, pending_follow = 0.0, False

    def say(text: str) -> None:
        nonlocal said
        if text != said:
            print(text, file=sys.stderr, flush=True)
            said = text

    def sync_all(*, follow: bool) -> None:
        assert cad is not None and design is not None
        state = cad.inspect(design["document_id"], sketches=True)
        if follow and view is not None and not args.read_only:
            if not any(d.busy() for d in drawings.values()):
                for hid, drawing in drawings.items():
                    for line in drawing.follow(view, layout, state=state):
                        say(f"{design['name']}: {line}")
                state = cad.inspect(design["document_id"], sketches=True)
        for hid, drawing in drawings.items():
            body = {"tool": "solidcraft", "design": {"id": design.get("path") or design["document_id"], "name": design["name"]},
                    **drawing.read(state=state)}
            client.put_harness_cad(args.system, hid, body=body)

    try:
        while True:
            try:
                if cad is None:
                    cad = SolidCraft([find(), "mcp", "--compact", "--allow-path", str(cache)])
                    design = _design(cad, wanted)
                    wanted = tuple(filter(None, (design.get("path"), design["document_id"])))
                    drawings, revision, etag, view, pending_follow = {}, None, None, None, False
                due = time.monotonic() - sent >= 3 or not sent
                if (due or time.monotonic() - asked >= _ASK_S):
                    asked = time.monotonic()
                    system = client.get_system_if_changed(args.system, etag)
                    if system is not None:
                        etag = system["etag"]
                        layout = system["document"].get("layout") or {}
                        view = client.get_system_view(args.system)
                        hids = [h["id"] for h in view.get("harnesses") or []]
                        drawings = {hid: drawings.get(hid) or Drawing(cad, design, args.system, hid, cache=cache) for hid in hids}
                        if not args.read_only:
                            state = cad.inspect(design["document_id"], sketches=True)
                            for hid, drawing in drawings.items():
                                if drawing.busy():
                                    say(f"Waiting to draw: finish the sketch or component, or bring {design['name']} to the front")
                                    continue
                                body = {"tool": "solidcraft", "design": {"id": design.get("path") or design["document_id"], "name": design["name"]},
                                        **drawing.read(state=state)}
                                shape = client.put_harness_cad(args.system, hid, body=body).get("shape") or {}
                                drawing.adopt(shape)
                                for line in drawing.draw(view, layout, redraw=args.redraw, reshaped=shape.get("state") in ("proposed", "held")):
                                    say(f"{design['name']}: {line}")
                        sent = time.monotonic()
                now = cad.revision(design["document_id"])
                now_t = time.monotonic()
                if now != revision:
                    quiet_before = now_t - last_change >= _IDLE_RESET_S
                    last_change = now_t
                    if args.once or quiet_before:
                        sync_all(follow=True)
                        revision, sent, pending_follow = cad.revision(design["document_id"]), time.monotonic(), False
                    else:
                        pending_follow = True
                elif pending_follow and now_t - last_change >= _DRAG_DEBOUNCE_S:
                    sync_all(follow=True)
                    revision, sent, pending_follow = cad.revision(design["document_id"]), time.monotonic(), False
                elif due and drawings:
                    sync_all(follow=False)
                    sent = time.monotonic()
            except SolidCraftError as failure:
                if args.once:
                    raise SystemExit(str(failure)) from failure
                say(str(failure))
                if cad is not None:
                    cad.close()
                cad = None
                time.sleep(3)
            except (PrismError, OSError) as failure:
                if args.once or (isinstance(failure, PrismError) and failure.status in (401, 403, 404, 409, 422)):
                    raise
                say(f"Prism: {failure}")
                sent = 0.0
                time.sleep(3)
            if args.once:
                return 0
            time.sleep(_LOOK_S)
    except KeyboardInterrupt:
        return 0
    finally:
        if cad is not None:
            cad.close()


def _model_file(client: Any, url: str, suffix: str) -> Any:
    """The file behind a scene's model: its own, or the STEP file of a bought-out device in the catalog."""
    parts = url.split("/")
    if parts[2] == "catalog":
        return client.model_step(parts[-1].removesuffix(".glb"))
    return client.get_system_model(parts[3], parts[-1].replace(".glb", f".{suffix}"))


def _link_places(client: Any, args: argparse.Namespace) -> int:
    """Keep where a system's boards and parts sit in step with a design, until interrupted."""
    from .cad_place import Placement, with_poses
    from .client import PrismError
    from .solidcraft import SolidCraft, SolidCraftError, find

    if args.redraw:
        raise SystemExit("--redraw is for a harness")
    if args.unlink:
        client.delete_system_cad(args.system)
        return 0
    client.keep_connection()
    cache = Path.home() / ".cache" / "prism" / "cad"
    cache.mkdir(parents=True, exist_ok=True)

    import threading

    thread_local = threading.local()

    def thread_client() -> Any:
        if threading.current_thread() is threading.main_thread():
            return client
        local = getattr(thread_local, "client", None)
        if local is None:
            local = type(client)(client.base_url, client.token, timeout=client.timeout)
            local.keep_connection()
            thread_local.client = local
        return local

    def download(kind: str, what: str, name: str) -> bytes | None:
        active_client = thread_client()
        try:
            found = active_client.get_system_board_file(args.system, at=what, file=name) if kind == "board" else _model_file(active_client, what, name)
        except PrismError as failure:
            if failure.status == 404:
                return None
            raise
        return found if isinstance(found, bytes) else str(found).encode("utf-8")

    def upload(name: str, data: bytes) -> str:
        return client.add_system_model(args.system, name=name, body=data)["key"]

    cad = design = None
    wanted = (args.design,) if args.design else ()
    said, revision, sent, caught_up, asked, looked, items = "", None, 0.0, None, 0.0, 0.0, []
    system: dict[str, Any] | None = None
    scene: dict[str, Any] | None = None

    def say(text: str) -> None:
        nonlocal said
        if text != said:
            print(text, file=sys.stderr, flush=True)
            said = text

    try:
        while True:
            try:
                if cad is None:
                    cad = SolidCraft([find(), "mcp", "--compact", "--allow-path", str(cache)])
                    found = _design(cad, wanted)
                    wanted = tuple(filter(None, (found.get("path"), found["document_id"])))
                    design = Placement(cad, found, args.system, cache=cache, download=download, upload=upload,
                                       read_only=args.read_only)
                    revision, caught_up, asked, scene, system = None, None, 0.0, None, None
                name = design.design["name"]
                if system is None or time.monotonic() - looked >= _ASK_S:
                    looked = time.monotonic()
                    updated = client.get_system_if_changed(args.system, system["etag"] if system else None)
                    if updated is not None:
                        system = updated
                if system["etag"] != caught_up and not args.read_only and time.monotonic() >= asked:
                    if design.busy():
                        say(f"Waiting: finish the sketch or bring {name} to the front")
                    else:
                        if scene is not None:
                            # Where someone put a thing needs no working out; what follows it comes with the scene.
                            for line in design.apply(with_poses(scene, system["document"].get("poses") or {})):
                                say(f"{name}: {line}")
                        scene = client.get_system_scene(args.system)
                        if scene["status"] == "pending":
                            asked = time.monotonic() + (scene.get("retryAfterSeconds") or 1)
                        for line in design.apply(scene):
                            say(f"{name}: {line}")
                        caught_up = scene["etag"] if scene["status"] == "ready" else None
                        sent = 0.0
                now = cad.revision(design.document)
                if now != revision:
                    design.touched()
                shapes = args.once or design.settled()
                if now != revision or shapes:
                    items = design.places(shapes=shapes)
                    # Naming a new part in the design is itself a change.
                    revision, sent = cad.revision(design.document), 0.0
                if time.monotonic() - sent >= 3 or not sent:
                    client.put_system_cad(args.system, body={
                        "tool": "solidcraft", "design": {"id": design.design.get("path") or design.document, "name": name},
                        "caughtUp": caught_up, "items": items})
                    sent = time.monotonic()
                    say(f"{name}: following {len(items)} {'part' if len(items) == 1 else 'parts'}")
            except SolidCraftError as failure:
                if args.once:
                    raise SystemExit(str(failure)) from failure
                say(str(failure))
                if cad is not None:
                    cad.close()
                cad = None
                time.sleep(3)
            except PrismError as failure:
                if args.once or failure.status in (401, 403, 404, 409, 422):
                    raise
                say(f"Prism: {failure}")
                sent = 0.0
                time.sleep(3)
            except OSError as failure:
                # No answer, or a slow one: Prism may be restarting, or the machine busy.
                if args.once:
                    raise
                say(f"Prism: {failure}")
                sent = 0.0
                time.sleep(3)
            if args.once and caught_up is not None or args.once and args.read_only:
                return 0
            time.sleep(_LOOK_S)
    except KeyboardInterrupt:
        return 0
    finally:
        if cad is not None:
            cad.close()


def _delete(client: Any, args: argparse.Namespace) -> int:
    client.delete_system(args.system, if_match=_etag(client, args))
    print(f"deleted {args.system}")
    return 0


def _mates(client: Any, args: argparse.Namespace) -> int:
    page = client.list_mates_with(args.component)
    return _show_mates(args, page)


def _show_mates(args: argparse.Namespace, page: dict[str, Any]) -> int:
    return _show(args, page, ["COMPONENT", "MPN", "GAP MM", "TOLERANCE MM", "KEYS", "PIN MAP"], [
        [m.get("componentId"), m.get("mpn"), m.get("matedGapMm"), m.get("matedGapTolMm"), m.get("keyRelation"),
         f"{len(m['pinMap'])} pins" if m.get("pinMap") else ""] for m in page["items"]])


def _read_json(name: str) -> Any:
    return json.loads(sys.stdin.read() if name == "-" else Path(name).read_text(encoding="utf-8"))


def _set_pair(client: Any, args: argparse.Namespace) -> int:
    given = {"matedGapMm": args.gap, "matedGapTolMm": args.tolerance, "keyRelation": args.keys,
             "pinMap": _read_json(args.pin_map) if args.pin_map else None}
    body: dict[str, Any] = {key: value for key, value in given.items() if value is not None}
    body.update(dict.fromkeys(args.clear or []))
    return _show_mates(args, client.set_pair_data(args.component, args.other, body=body))


def _device(client: Any, args: argparse.Namespace) -> int:
    record = _read_json(args.file)
    if args.component:
        now = client.get_catalog_component(args.component)
        made = client.write_device(args.component, body={"connectors": record["connectors"]},
                                   if_match=f'"component:{args.component}:{now["revision_id"]}"')
    else:
        made = client.create_device(body=record)
    connectors = (made.get("interface") or {}).get("connectors") or []
    return _show(args, made, ["ID", "NAME", "PART NUMBER", "REVISION", "CONNECTORS"], [
        [made["id"], made["name"], made["mpn"], made["revision"], ", ".join(c["name"] for c in connectors)]])


def _datums(client: Any, args: argparse.Namespace) -> int:
    page = (client.set_footprint_datums(args.component, body={"datums": _read_json(args.set)}) if args.set
            else client.list_footprint_datums(args.component))
    return _show(args, page, ["FOOTPRINT", "ORIGIN", "NORMAL", "KEY"], [
        [d["footprint"], d["origin"], d["normal"], d["key"]] for d in page["items"]])


def register(commands: Any) -> None:
    group = commands.add_parser("systems", help="System Builder systems").add_subparsers(dest="action", required=True)

    def add(name: str, help_text: str, handler: Any, *, system: bool = True, write: bool = False) -> argparse.ArgumentParser:
        parser = group.add_parser(name, help=help_text)
        if system:
            parser.add_argument("system", help="system id")
        if write:
            parser.add_argument("--etag", metavar="E", help="refuse if the system changed since this was read")
        if name not in ("delete", "output", "bom", "link"):
            parser.add_argument("--json", action="store_true", help="print the raw JSON")
        parser.set_defaults(handler=handler)
        return parser

    add("list", "List systems", _list, system=False)
    add("show", "Show what a system places", _get)
    view = add("view", "Show a system's connections and findings", _view)
    for name in ("occurrence", "connection", "harness", "net"):
        view.add_argument(f"--{name}", help=f"only this {name}")
    view.add_argument("--severity", choices=("error", "warning", "info"), help="findings this severe or worse")
    add("parts", "List a placed board's parts", _parts).add_argument("occurrence")
    nets = add("nets", "Find nets by a name on any board, or by a pin", _nets)
    nets.add_argument("query", help="part of a net or pin name, a connector and pin such as 'J4 12', or a wire such as H1-W7")
    nets.add_argument("--limit", type=int, default=50, metavar="N")
    trace = add("trace", "Follow a net from board to board", _trace)
    trace.add_argument("at", nargs="?", default="", help="the board's occurrence id; inside a package, the path to it (pkg/board)")
    trace.add_argument("--item", metavar="ID", help="a wire (h1/w7) or patch connector pin (pc1/12), instead of a net or pin")
    trace.add_argument("--net", help="the board's net")
    trace.add_argument("--conn", help="with --pin: a connector or part, instead of --net")
    trace.add_argument("--pin")
    trace.add_argument("--through", action="append", metavar="ID", help="go on through this series part; repeatable")
    add("scene", "List where each board and part sits", _scene)
    add("add-model", "Bring in a GLB or STEP file, for an add-body op to place", _add_model).add_argument("file")
    assembly = add("assembly", "Bring in a CAD assembly to take parts from: a STEP file, or the design open in SolidCraft", _assembly)
    assembly.add_argument("file", nargs="?", help="a STEP file; without it, the open design")
    assembly.add_argument("--design", metavar="NAME", help="an open design's name or path; without it, the active one")
    assembly.add_argument("--follow", action="store_true", help="send it again whenever it changes, until interrupted")
    add("placements", "Find the systems a board is placed in", _placements, system=False).add_argument("project")
    add("changes", "Show occurrences with a newer source", _changes).add_argument("--occurrence")
    addables = add("addables", "Search what a system can place", _addables, system=False)
    addables.add_argument("query", nargs="?", default="")
    addables.add_argument("--system", help="the system being edited")
    addables.add_argument("--limit", type=int, default=20, metavar="N", help="at most N of each kind")
    create = add("create", "Create a system", _create, system=False)
    create.add_argument("name")
    create.add_argument("--folder", metavar="ID")
    apply = add("apply", "Apply ops to a system's working copy", _apply, write=True)
    apply.add_argument("plan", help="JSON file of ops, or - for standard input")
    apply.add_argument("--dry-run", action="store_true", help="show the effect and save nothing")
    revisions = add("revisions", "List a system's revisions, or read one", _revisions)
    revisions.add_argument("number", nargs="?", type=int)
    add("export", "Export a system as its next revision", _export, write=True).add_argument("--label", default="")
    output = add("output", "Download a harness's drawing, 1:1 formboard, labels, continuity checklist, wire list, connector tables, BOM or mating list", _output)
    output.add_argument("harness")
    output.add_argument("file", choices=("drawing.pdf", "formboard.pdf", "labels.pdf", "labels.csv", "continuity.pdf", "continuity.csv", "wires.csv", "connectors.csv", "bom.csv", "matings.csv"))
    output.add_argument("--revision", type=int, metavar="N", help="an exported revision; without it, the working copy as a draft")
    output.add_argument("--paper", choices=("a4", "a3", "single"), help="what formboard.pdf prints on: sheets to join (a4), or a single one")
    output.add_argument("--label", action="append", choices=("connectors", "bundles", "wires"), help="what to print labels for; repeatable")
    output.add_argument("--label-size", choices=("small", "large"), help="the A4 label sheet: 65 (small) or 21 to a sheet")
    output.add_argument("--to-scale", action="store_true", help="draw drawing.pdf with each bundle in proportion to its length")
    output.add_argument("-o", "--output", metavar="FILE", help="where to write it, or - for standard output")
    bom = add("bom", "Download the BOM of all a system's harnesses", _bom)
    bom.add_argument("--revision", type=int, metavar="N", help="an exported revision; without it, the working copy as a draft")
    bom.add_argument("-o", "--output", metavar="FILE", help="where to write it, or - for standard output")
    link = add("link", "Keep a system's boards, or one harness, in step with a design in SolidCraft", _link)
    link.add_argument("harness", nargs="?", help="a harness to draw and measure; without it, where everything sits")
    link.add_argument("--design", metavar="NAME", help="an open design's name or path; without it, the active one")
    link.add_argument("--read-only", action="store_true", help="only read the design; change nothing in SolidCraft")
    link.add_argument("--redraw", action="store_true", help="replace drawn bundles whose ends have changed in Prism")
    link.add_argument("--once", action="store_true", help="do it once and stop")
    link.add_argument("--all-harnesses", action="store_true", help="sync all harnesses in one SolidCraft session")
    link.add_argument("--unlink", action="store_true", help="forget the linked design")
    add("delete", "Delete a system", _delete, write=True)
    add("mates", "List the parts a connector mates with", _mates, system=False).add_argument("component")
    device = add("device", "Create a bought-out device, or replace its connectors", _device, system=False)
    device.add_argument("file", help="JSON with its manufacturer, mpn, description and connectors, or -")
    device.add_argument("--component", metavar="ID", help="write the connectors of this device instead")
    pair = add("set-pair", "Set how two connectors mate", _set_pair, system=False)
    pair.add_argument("component")
    pair.add_argument("other", help="the mating part's component id")
    pair.add_argument("--gap", type=float, metavar="MM", help="signed distance between the datums when mated")
    pair.add_argument("--tolerance", type=float, metavar="MM")
    pair.add_argument("--keys", choices=("aligned", "opposite", "either"))
    pair.add_argument("--pin-map", metavar="FILE", help="JSON of this part's pin to the partner's, or -")
    pair.add_argument("--clear", action="append", choices=("matedGapMm", "matedGapTolMm", "keyRelation", "pinMap"))
    datums = add("datums", "List or set a connector's datum per footprint", _datums, system=False)
    datums.add_argument("component")
    datums.add_argument("--set", metavar="FILE", help="JSON of footprint to {origin, normal, key} or null, or -")


__all__ = ["register"]
