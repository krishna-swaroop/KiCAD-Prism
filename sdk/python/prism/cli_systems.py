"""``prism systems``: System Builder systems (list, show, view, parts, trace, scene, changes, accept-change, map, sub-ports, exports,
create, delete, apply a plan).

Registered by :func:`prism.cli.build_parser`. Same conventions as ``cli``: a
table by default, the raw JSON body with ``--json``. A write is sent at the
revision given with ``--revision``; without it, at the revision read just
before, so a plan written against an older revision should name it.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

from .client import Client


def _print_json(data: Any) -> None:
    print(json.dumps(data, indent=2, sort_keys=True))


def _etag(client: Client, system_id: str, revision: int | None) -> str:
    if revision is None:
        return (client.get_system(system_id) or {})["etag"]
    return f'"system:{system_id}:{revision}"'


def _summary_table(items: list[dict[str, Any]]) -> None:
    from .cli import _table

    _table(["ID", "NAME", "REVISION", "UPDATED BY", "UPDATED"],
           ([item.get("id", ""), item.get("name", ""), str(item.get("revision", "")), item.get("updatedBy", ""),
             item.get("updatedAt", "")] for item in items))


def _counts(system: dict[str, Any]) -> None:
    from .cli import _table

    document = system.get("document") or {}
    _summary_table([system])
    print()
    _table(["OCCURRENCES", "CONNECTIONS", "SUB-PORTS", "EXPORTS"],
           [[str(len(document.get(key) or [])) for key in ("occurrences", "connections", "subports", "exports")]])


def _list(client: Client, args: argparse.Namespace) -> int:
    page = client.list_systems() or {}
    _print_json(page) if args.json else _summary_table(page.get("items") or [])
    return 0


def _show(client: Client, args: argparse.Namespace) -> int:
    system = client.get_system(args.system) or {}
    _print_json(system) if args.json else _counts(system)
    return 0


def _view(client: Client, args: argparse.Namespace) -> int:
    from .cli import _table

    view = client.get_system_view(args.system, release=args.release, occurrence=args.occurrence, connection=args.mate,
                                  net=args.net, severity=args.findings) or {}
    if args.json:
        _print_json(view)
        return 0
    counts = view.get("counts") or {}
    print(f"{view.get('status', '')}  revision {view.get('revision', '')}  "
          f"{counts.get('error', 0)} errors, {counts.get('warning', 0)} warnings, {counts.get('info', 0)} info")
    print()
    _table(["CONNECTION", "A", "B", "STATUS", "BASIS", "PINS"],
           ([c["id"], f"{c['a']['occ']}/{c['a']['conn']}", f"{c['b']['occ']}/{c['b']['conn']}", c["status"],
             c.get("basis") or "", str(len(c.get("pins") or []))] for c in view.get("connections") or []))
    if args.mate:
        print()
        _table(["A PIN", "A NET", "B PIN", "B NET", "SYSTEM NET"],
               ([r["a"]["number"], r["a"].get("net") or "", r["b"]["number"], r["b"].get("net") or "", r["net"]]
                for c in view.get("connections") or [] for r in c.get("pins") or []))
    print()
    _table(["SEVERITY", "FINDING", "ACCEPTED"],
           ([f["severity"], f["message"], "yes" if f.get("accepted") else ""] for f in view.get("findings") or []))
    return 0


def _parts(client: Client, args: argparse.Namespace) -> int:
    from .cli import _table

    parts = client.list_system_parts(args.system, args.occurrence) or {}
    if args.json:
        _print_json(parts)
        return 0
    if parts.get("status") != "ready":
        print(parts.get("status") or "unknown")
    _table(["REFERENCE", "VALUE", "MPN", "PINS", "FOOTPRINT"],
           ([p["reference"], p.get("value") or "", p.get("mpn") or "", str(p.get("pins") or 0), p.get("footprint") or ""]
            for p in parts.get("items") or []))
    return 0


def _trace(client: Client, args: argparse.Namespace) -> int:
    from .cli import _table

    trace = client.trace_system_net(
        args.system,
        pin=args.pin,
        net=args.net,
        depth=args.depth,
        bridgePassives=args.bridge_passives,
        release=args.release,
    ) or {}
    if args.json:
        _print_json(trace)
        return 0
    net = trace.get("net") or {}
    print(net.get("label") or "not mated")
    hops = trace.get("hops") or []
    if hops:
        def occ_label(h: dict[str, Any]) -> str:
            path = h.get("path") or []
            base = h.get("occurrence") or h.get("occ") or ""
            return " / ".join([*path, base]) if path else base

        def via_label(h: dict[str, Any]) -> str:
            via = h.get("via") or {}
            kind = via.get("kind") or ""
            label = via.get("label") or via.get("id") or ""
            detail = via.get("detail") or ""
            base = f"{kind}: {label}" if label and label != kind else kind
            return f"{base} ({detail})" if detail else base

        _table(["#", "OCCURRENCE", "REF", "PIN", "ROLE", "NAME", "NET", "VIA", "FROM"],
               ([str(i), occ_label(h), h.get("conn") or "", h.get("number") or "",
                 h.get("role") or "", h.get("name") or "", h.get("net") or "", via_label(h),
                 "" if h.get("from") is None else str(h["from"])]
                for i, h in enumerate(hops)))
    else:
        _table(["OCCURRENCE", "CONNECTOR", "PIN", "NAME", "NET"],
               ([m["occurrence"], m["conn"], m["number"], m.get("name") or "", m.get("net") or ""]
                for m in trace.get("members") or []))
    return 0


def _batch_trace(client: Client, args: argparse.Namespace) -> int:
    from .cli import _table

    body: dict[str, Any] = {
        "pins": args.pins,
        "depth": args.depth,
        "bridgePassives": bool(args.bridge_passives),
    }
    if args.release is not None:
        body["release"] = args.release
    res = client.batch_trace_system_nets(args.system, body=body) or {}
    if args.json:
        _print_json(res)
        return 0
    _table(
        ["TARGET", "FOUND", "NET", "HOPS"],
        ([
            item.get("pin") or "",
            "yes" if item.get("found") else "no",
            ((item.get("trace") or {}).get("net") or {}).get("label") or "",
            str(len((item.get("trace") or {}).get("hops") or [])),
        ] for item in res.get("items") or []),
    )
    return 0


def _diff(client: Client, args: argparse.Namespace) -> int:
    from .cli import _table

    res = client.diff_system_revisions(args.system, base=args.base, head=args.head) or {}
    if args.json:
        _print_json(res)
        return 0
    s = res.get("summary") or {}
    print(f"{res.get('fromRef')} -> {res.get('toRef')}  firmwareImpact={s.get('firmwareImpact')}  "
          f"reRingOut={s.get('reRingOutCount')}  findings=+{s.get('findingsOpened')}/-{s.get('findingsResolved')}")
    rows = []
    for section in ("occurrences", "connections", "harnesses", "nets"):
        part = res.get(section) or {}
        rows.append([section, str(len(part.get("added") or [])), str(len(part.get("changed") or [])),
                     str(len(part.get("removed") or []))])
    _table(["SECTION", "ADDED", "CHANGED", "REMOVED"], rows)
    return 0


def _eait(client: Client, args: argparse.Namespace) -> int:
    from .cli import _table

    if args.format in ("csv", "pdf"):
        params = [f"format={args.format}"]
        if args.release is not None:
            params.append(f"release={args.release}")
        if args.harness:
            params.append(f"harness={args.harness}")
        raw = client.download(f"/api/v1/systems/{args.system}/eait?{'&'.join(params)}")
        if args.out:
            Path(args.out).write_bytes(raw)
            print(f"wrote {args.out}")
        elif args.format == "csv":
            sys.stdout.write(raw.decode("utf-8"))
        else:
            out_path = Path(f"{args.system}-eait.pdf")
            out_path.write_bytes(raw)
            print(f"wrote {out_path}")
        return 0
    pkg = client.get_system_eait_package(args.system, format="json", release=args.release, harness=args.harness) or {}
    if args.json:
        _print_json(pkg)
        return 0
    s = pkg.get("summary") or {}
    print(f"{pkg.get('systemName', args.system)} ({pkg.get('ref', '')})  continuity={s.get('continuityChecks')}  "
          f"isolation={s.get('isolationGroups')}  power={s.get('powerLines')}  readyForMate={s.get('readyForMate')}")
    _table(
        ["HARNESS", "WIRE", "FROM", "TO", "SIGNAL", "EXPECTED mΩ", "LIMIT mΩ"],
        ([r.get("harnessName") or "", r.get("wire") or "", r.get("from") or "", r.get("to") or "",
          r.get("signal") or "", "" if r.get("expectedResistanceMohm") is None else str(r["expectedResistanceMohm"]),
          str(r.get("maxPassMohm") or "")] for r in pkg.get("continuity") or []),
    )
    return 0


def _firmware_manifest(client: Client, args: argparse.Namespace) -> int:
    from .cli import _table

    manifest = client.get_system_firmware_manifest(args.system, release=args.release) or {}
    if args.out:
        Path(args.out).write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        print(f"wrote {args.out}")
        return 0
    if args.json:
        _print_json(manifest)
        return 0
    s = manifest.get("summary") or {}
    print(f"buses={s.get('buses')}  powerRails={s.get('powerRails')}  nets={s.get('nets')}  "
          f"siliconEndpoints={s.get('siliconEndpoints')}  testPoints={s.get('testPoints')}")
    _table(
        ["BUS", "PROTOCOL", "SIGNALS"],
        ([b.get("id") or "", b.get("protocol") or "", ", ".join(sig.get("role") or "" for sig in b.get("signals") or [])]
         for b in manifest.get("buses") or []),
    )
    return 0


def _codegen(client: Client, args: argparse.Namespace) -> int:
    from . import codegen

    manifest = client.get_system_firmware_manifest(args.system, release=args.release) or {}
    rendered = codegen.generate(manifest, args.format)
    if args.out:
        Path(args.out).write_text(rendered, encoding="utf-8")
        print(f"wrote {args.out}")
    else:
        sys.stdout.write(rendered)
    return 0


def _scene(client: Client, args: argparse.Namespace) -> int:
    from .cli import _table

    scene = client.get_system_scene(args.system, revision=args.revision) or {}
    if args.json:
        _print_json(scene)
        return 0
    print(f"{scene.get('status', '')}  revision {scene.get('revision', '')}  root {scene.get('root') or '—'}  "
          f"{len(scene.get('models') or {})} models")
    print()
    # The translation column of the column-major matrix: where the body's origin sits in the root frame, mm.
    _table(["BODY", "KIND", "PLACED", "MODEL", "X", "Y", "Z"],
           ([b["id"], b["kind"], b["source"], b.get("model") or "—",
             *(f"{v:.3f}" for v in (b.get("matrix") or [0.0] * 16)[12:15])] for b in scene.get("bodies") or []))
    return 0


def _changes(client: Client, args: argparse.Namespace) -> int:
    from .cli import _table

    review = client.get_system_changes(args.system, occurrence=args.occurrence) or {}
    if args.json:
        _print_json(review)
        return 0

    def summary(item: dict[str, Any]) -> str:
        diff = item.get("interface") or {}
        parts = [f"+{len(diff.get('connectorsAdded') or [])}", f"-{len(diff.get('connectorsRemoved') or [])}",
                 f"~{len(diff.get('connectorsChanged') or [])}"]
        return " ".join(parts)

    _table(["OCCURRENCE", "FROM", "TO", "CONNECTORS", "RAISES", "CLEARS", "CONNECTIONS"],
           ([c["occurrence"], str(next(iter(c["from"].values())))[:12], str(next(iter(c["to"].values())))[:12],
             summary(c), str(len(c["delta"]["findings"]["raised"])), str(len(c["delta"]["findings"]["cleared"])),
             ", ".join(c.get("connections") or [])] for c in review.get("changes") or []))
    return 0


def _accept_change(client: Client, args: argparse.Namespace) -> int:
    to = args.to
    if to is None:
        review = client.get_system_changes(args.system, occurrence=args.occurrence) or {}
        found = next((c for c in review.get("changes") or [] if c["occurrence"] == args.occurrence), None)
        if found is None:
            print(f"{args.occurrence} has no change to accept", file=sys.stderr)
            return 1
        to = found["accept"]["to"]
    elif to.isdigit():
        to = int(to)
    result = client.apply_system_ops(
        args.system, body={"ops": [{"op": "accept-change", "id": args.occurrence, "to": to}], "dryRun": args.dry_run},
        if_match=_etag(client, args.system, args.revision)) or {}
    if args.json:
        _print_json(result)
        return 0
    state = "dry run, nothing stored" if result.get("dryRun") else f"revision {result.get('revision')}"
    print(f"{args.occurrence} → {to}: {state}")
    return 0


def _map(client: Client, args: argparse.Namespace) -> int:
    """``set-mapping``: decide a mate the catalog cannot map (D35)."""
    from .cli_catalog import _pin_map

    mapping: Any = None if args.clear else "by-number" if args.by_number else _pin_map(args.pin_map)
    result = client.apply_system_ops(
        args.system, body={"ops": [{"op": "set-mapping", "id": args.connection, "mapping": mapping}],
                           "dryRun": args.dry_run},
        if_match=_etag(client, args.system, args.revision)) or {}
    if args.json:
        _print_json(result)
        return 0
    state = "dry run, nothing stored" if result.get("dryRun") else f"revision {result.get('revision')}"
    print(f"{args.connection} → {mapping if isinstance(mapping, str) or mapping is None else 'pin map'}: {state}")
    return 0


def _create(client: Client, args: argparse.Namespace) -> int:
    system = client.create_system(body={"name": args.name, "folderId": args.folder}) or {}
    _print_json(system) if args.json else _summary_table([system])
    return 0


def _delete(client: Client, args: argparse.Namespace) -> int:
    client.delete_system(args.system, if_match=_etag(client, args.system, args.revision))
    print(f"deleted {args.system}")
    return 0


def _releases(client: Client, args: argparse.Namespace) -> int:
    from .cli import _table

    if args.number is not None:
        detail = client.get_system_release(args.system, args.number) or {}
        if args.json:
            _print_json(detail)
            return 0
        _table(["RELEASE", "LABEL", "REVISION", "EXPORTS", "CONTAINS", "BY", "AT"],
               [[str(detail.get("number", "")), detail.get("label", ""), str(detail.get("revision") or ""),
                 str(len(detail.get("exports") or [])), ", ".join(detail.get("contains") or []),
                 detail.get("releasedBy", ""), detail.get("releasedAt", "")]])
        return 0
    page = client.list_system_releases(args.system) or {}
    if args.json:
        _print_json(page)
        return 0
    _table(["RELEASE", "LABEL", "REVISION", "EXPORTS", "CONTAINS", "BY", "AT"],
           ([str(r.get("number", "")), r.get("label", ""), str(r.get("revision") or ""),
             str(len(r.get("exports") or [])), ", ".join(r.get("contains") or []), r.get("releasedBy", ""),
             r.get("releasedAt", "")] for r in page.get("items") or []))
    return 0


def _parents(client: Client, args: argparse.Namespace) -> int:
    from .cli import _table

    page = client.list_system_parents(args.system) or {}
    if args.json:
        _print_json(page)
        return 0
    side = lambda p, s: ", ".join(((p.get("ports") or {}).get(s)) or [])
    _table(["SYSTEM", "NAME", "OCCURRENCE", "LEFT", "RIGHT"],
           ([p.get("systemId", ""), p.get("name", ""), p.get("occurrence", ""), side(p, "left"), side(p, "right")]
            for p in page.get("items") or []))
    return 0


def _release(client: Client, args: argparse.Namespace) -> int:
    made = client.release_system(args.system, body={"label": args.label},
                                 if_match=_etag(client, args.system, args.revision)) or {}
    if args.json:
        _print_json(made)
    else:
        print(f"released {args.system} as release {made.get('number')} (revision {made.get('revision')})")
    return 0


def _icd(client: Client, args: argparse.Namespace) -> int:
    from .cli import _job_failed, _report_job_failure, _wait_for_job

    if_match = None if args.release else _etag(client, args.system, args.revision)
    queued = client.generate_system_icd(args.system, body={"format": args.format, "release": args.release},
                                        if_match=if_match) or {}
    job_id = str(queued.get("job_id") or "")
    if not (args.wait or args.out):
        _print_json(queued) if args.json else print(f"queued ICD job {job_id}")
        return 0
    job = _wait_for_job(client, job_id)
    if _job_failed(job):
        _report_job_failure(job)
        return 1
    out = Path(args.out or f"{args.system}-icd.{args.format}")
    out.write_bytes(client.download_job_artifact(job_id))
    _print_json({"jobId": job_id, "path": str(out)}) if args.json else print(f"wrote {out}")
    return 0


def _harness_rows(args: argparse.Namespace, read: Any, columns: list[str]) -> int:
    from .cli import _table

    if args.csv or args.out:
        text = read(args.system, args.harness, release=args.release, format="csv")
        if args.out:
            Path(args.out).write_text(text, encoding="utf-8")
            print(f"wrote {args.out}")
        else:
            sys.stdout.write(text)
        return 0
    found = read(args.system, args.harness, release=args.release) or {}
    if args.json:
        _print_json(found)
        return 0
    _table([c.upper() for c in columns],
           ([" ".join(map(str, v)) if isinstance(v, list) else ("" if v is None else str(v))
             for v in (row.get(c) for c in columns)] for row in found.get("items") or []))
    return 0


def _wirelist(client: Client, args: argparse.Namespace) -> int:
    return _harness_rows(args, client.get_harness_wire_list,
                         ["wire", "signal", "from_occurrence", "from_connector", "from_cavity", "to_occurrence",
                          "to_connector", "to_cavity", "awg", "colour", "length_mm"])


def _bom(client: Client, args: argparse.Namespace) -> int:
    return _harness_rows(args, client.get_harness_bom,
                         ["assembly", "kind", "mpn", "quantity", "unit", "awg", "colour", "refs"])


def _nx(client: Client, args: argparse.Namespace) -> int:
    if args.json:
        _print_json(client.get_harness_nx_export(args.system, args.harness, release=args.release) or {})
        return 0
    body = client.get_harness_nx_export(args.system, args.harness, release=args.release, format="zip")
    # The client decodes text it can; a zip that happens to be valid UTF-8 comes back as str.
    data = body.encode("utf-8") if isinstance(body, str) else bytes(body)
    out = Path(args.out or f"{args.system}-{args.harness}-nx.zip")
    out.write_bytes(data)
    print(f"wrote {out}")
    return 0


def _drawing(client: Client, args: argparse.Namespace) -> int:
    from .cli import _job_failed, _report_job_failure, _wait_for_job

    if_match = None if args.release else _etag(client, args.system, args.revision)
    queued = client.generate_harness_drawing(args.system, args.harness, body={"release": args.release},
                                             if_match=if_match) or {}
    job_id = str(queued.get("job_id") or "")
    if not (args.wait or args.out):
        _print_json(queued) if args.json else print(f"queued drawing job {job_id}")
        return 0
    job = _wait_for_job(client, job_id)
    if _job_failed(job):
        _report_job_failure(job)
        return 1
    out = Path(args.out or f"{args.system}-{args.harness}.pdf")
    out.write_bytes(client.download_job_artifact(job_id))
    _print_json({"jobId": job_id, "path": str(out)}) if args.json else print(f"wrote {out}")
    return 0


def _addables(client: Client, args: argparse.Namespace) -> int:
    from .cli import _table

    page = client.search_system_addables(q=args.query, system=args.system, limit=args.limit) or {}
    if args.json:
        _print_json(page)
        return 0
    _table(["KIND", "NAME", "DETAIL", "SOURCE"],
           ([i.get("kind", ""), i.get("name", ""), i.get("detail") or "",
             json.dumps(i.get("source"), sort_keys=True) if i.get("source") else "—"] for i in page.get("items") or []))
    return 0


def _plan(text: str) -> list[dict[str, Any]]:
    """A plan file (or ``-`` for stdin): a JSON list of ops, or ``{"ops": [...]}``."""

    raw = sys.stdin.read() if text == "-" else Path(text).read_text(encoding="utf-8")
    plan = json.loads(raw)
    ops = plan.get("ops") if isinstance(plan, dict) else plan
    if not isinstance(ops, list) or not ops:
        raise ValueError("a plan is a JSON list of ops, or an object with an 'ops' list")
    return ops


def _apply(client: Client, args: argparse.Namespace) -> int:
    ops = _plan(args.plan)
    result = client.apply_system_ops(args.system, body={"ops": ops, "dryRun": args.dry_run},
                                     if_match=_etag(client, args.system, args.revision)) or {}
    if args.json:
        _print_json(result)
        return 0
    _counts(result)
    state = "dry run, nothing stored" if result.get("dryRun") else ("applied" if result.get("changed") else "no change")
    print(f"\n{len(ops)} ops: {state}")
    return 0


def _subports(client: Client, args: argparse.Namespace) -> int:
    """The stored sub-ports and the suggested ones (D33); ``--accept KEY --id ID`` stores a suggestion."""
    from .cli import _table

    if args.accept and not args.id:
        print("--accept needs --id, the new sub-port's id", file=sys.stderr)
        return 2
    system = client.get_system(args.system) or {}
    view = client.get_system_view(args.system, occurrence=args.occurrence) or {}
    suggestions = view.get("subportSuggestions") or []
    if args.accept:
        found = next((s for s in suggestions if s["key"] == args.accept), None)
        if found is None:
            print(f"no sub-port suggestion {args.accept}", file=sys.stderr)
            return 1
        op = {**found["accept"], "id": args.id, **({"name": args.name} if args.name else {})}
        result = client.apply_system_ops(args.system, body={"ops": [op], "dryRun": args.dry_run},
                                         if_match=_etag(client, args.system, args.revision)) or {}
        if args.json:
            _print_json(result)
            return 0
        state = "dry run, nothing stored" if result.get("dryRun") else f"revision {result.get('revision')}"
        print(f"{args.id} {op['name']} on {op['occ']}/{op['conn']}: {state}")
        return 0
    stored = [s for s in (system.get("document") or {}).get("subports") or []
              if not args.occurrence or s["occ"] == args.occurrence]
    if args.json:
        _print_json({"subports": stored, "suggestions": suggestions})
        return 0
    _table(["ID", "NAME", "CONNECTOR", "PINS"],
           ([s["id"], s["name"], f"{s['occ']}/{s['conn']}", " ".join(s["pins"])] for s in stored))
    print()
    _table(["SUGGESTION", "NAME", "BASIS", "PINS"],
           ([s["key"], s["name"], s["basis"], " ".join(s["pins"])] for s in suggestions))
    return 0


def _end(e: dict[str, Any]) -> str:
    text = f"{e['occ']}/{e['conn']}"
    return f"{text}/{e['subport']}" if e.get("subport") else text


def _suggestions(client: Client, args: argparse.Namespace) -> int:
    """The mates the catalog suggests (D28): ends, basis, group, and whether pair data is complete."""
    from .cli import _table

    view = client.get_system_view(args.system, occurrence=args.occurrence) or {}
    suggestions = view.get("suggestions") or []
    if args.json:
        _print_json(suggestions)
        return 0
    _table(["KEY", "A", "B", "BASIS", "GROUP", "PAIR DATA"],
           ([s["key"], _end(s["a"]), _end(s["b"]), s["basis"],
             f"{s['group']}{' ambiguous' if s['ambiguous'] else ''}", "complete" if s["complete"] else "missing"]
            for s in suggestions))
    return 0


def _accept_suggestions(client: Client, args: argparse.Namespace) -> int:
    """Accept mate suggestions as B2B connections: the KEYs, or ``--all`` unambiguous ones."""
    if bool(args.keys) == bool(args.all):
        print("give suggestion keys, or --all", file=sys.stderr)
        return 2
    if args.ids and len(args.ids) != len(args.keys):
        print("--ids needs one id per key", file=sys.stderr)
        return 2
    op: dict[str, Any] = {"op": "accept-suggestions", **({"all": True} if args.all else {"keys": args.keys})}
    if args.ids:
        op["ids"] = args.ids
    result = client.apply_system_ops(args.system, body={"ops": [op], "dryRun": args.dry_run},
                                     if_match=_etag(client, args.system, args.revision)) or {}
    if args.json:
        _print_json(result)
        return 0
    state = "dry run, nothing stored" if result.get("dryRun") else f"revision {result.get('revision')}"
    print(f"accepted: {state}")
    return 0


def _exports(client: Client, args: argparse.Namespace) -> int:
    """The system's interface (D31): each export, its end and the pins it exposes."""
    from .cli import _table

    view = client.get_system_view(args.system) or {}
    exports = view.get("exports") or []
    if args.json:
        _print_json(exports)
        return 0

    _table(["ID", "NAME", "END", "PINS"],
           ([x["id"], x["name"], _end(x["end"]), str(len(x.get("pins") or []))] for x in exports))
    return 0


def register(commands: Any) -> None:
    systems = commands.add_parser("systems", help="System Builder systems")
    actions = systems.add_subparsers(dest="action", required=True)

    listing = actions.add_parser("list", help="The systems you can see")
    listing.add_argument("--json", action="store_true", help="print the raw JSON")
    listing.set_defaults(handler=_list)

    show = actions.add_parser("show", help="A system's revision and what it holds")
    show.add_argument("system", help="system id")
    show.add_argument("--json", action="store_true", help="print the document as JSON")
    show.set_defaults(handler=_show)

    view = actions.add_parser("view", help="The derived view: mates, pin mapping, system nets, findings")
    view.add_argument("system", help="system id")
    view.add_argument("--release", type=int, help="a frozen release number (default: working revision)")
    view.add_argument("--occurrence", help="only this occurrence")
    view.add_argument("--mate", help="only this connection, with its pin table")
    view.add_argument("--net", help="only this system net (id or name)")
    view.add_argument("--findings", choices=("error", "warning", "info"), help="findings of this severity or worse")
    view.add_argument("--json", action="store_true", help="print the raw JSON")
    view.set_defaults(handler=_view)

    changes = actions.add_parser("changes", help="Occurrences with a newer source, and what moving would change")
    changes.add_argument("system", help="system id")
    changes.add_argument("--occurrence", help="only this occurrence")
    changes.add_argument("--json", action="store_true", help="print the raw JSON, with the full review")
    changes.set_defaults(handler=_changes)

    accept = actions.add_parser("accept-change", help="Move an occurrence's pin to its newer source")
    accept.add_argument("system", help="system id")
    accept.add_argument("occurrence", help="occurrence id")
    accept.add_argument("--to", help="the commit, revision or release (default: the one the review offers)")
    accept.add_argument("--revision", type=int, help="the system revision you reviewed (default: current)")
    accept.add_argument("--dry-run", action="store_true", help="show the result without storing it")
    accept.add_argument("--json", action="store_true", help="print the raw JSON")
    accept.set_defaults(handler=_accept_change)

    mapping = actions.add_parser("map", help="Decide how a mate's pins meet when the catalog cannot")
    mapping.add_argument("system", help="system id")
    mapping.add_argument("connection", help="connection id")
    how = mapping.add_mutually_exclusive_group(required=True)
    how.add_argument("--by-number", action="store_true", help="each pin meets the pin with the same number")
    how.add_argument("--pin-map", help="JSON object or @file: A pin to B pin")
    how.add_argument("--clear", action="store_true", help="let the catalog decide again")
    mapping.add_argument("--revision", type=int, help="the system revision you read (default: current)")
    mapping.add_argument("--dry-run", action="store_true", help="show the result without storing it")
    mapping.add_argument("--json", action="store_true", help="print the raw JSON")
    mapping.set_defaults(handler=_map)

    parts = actions.add_parser("parts", help="A board occurrence's parts; naming one in an op makes it a connector")
    parts.add_argument("system", help="system id")
    parts.add_argument("occurrence", help="board occurrence id")
    parts.add_argument("--json", action="store_true", help="print the raw JSON")
    parts.set_defaults(handler=_parts)
    trace = actions.add_parser("trace", help="Trace a pin or system net across mates, harnesses, and silicon")
    trace.add_argument("system", help="system id")
    trace.add_argument("pin", nargs="?", help="occurrence/connector/pin (e.g. obc1/J202/14) or net:<id>")
    trace.add_argument("--net", help="system net id or name (alternative to pin)")
    trace.add_argument("--depth", choices=("connector", "silicon"), default="connector")
    trace.add_argument("--bridge-passives", action="store_true", help="traverse non-DNP series passives at silicon depth")
    trace.add_argument("--release", type=int, help="a frozen release number (default: working revision)")
    trace.add_argument("--json", action="store_true", help="print the raw JSON")
    trace.set_defaults(handler=_trace)

    btrace = actions.add_parser("batch-trace", help="Batch-trace multiple pins or nets through a system")
    btrace.add_argument("system", help="system id")
    btrace.add_argument("pins", nargs="+", help="pin keys (occ/ref/pin) or net:<id> targets")
    btrace.add_argument("--depth", choices=("connector", "silicon"), default="connector")
    btrace.add_argument("--bridge-passives", action="store_true")
    btrace.add_argument("--release", type=int, help="a frozen release number (default: working revision)")
    btrace.add_argument("--json", action="store_true", help="print the raw JSON")
    btrace.set_defaults(handler=_batch_trace)

    diff = actions.add_parser("diff", help="Diff two snapshots (releases or working) of a system")
    diff.add_argument("system", help="system id")
    diff.add_argument("--base", "--from", dest="base", help="baseline release number or 'working' (default: latest release)")
    diff.add_argument("--head", "--to", dest="head", default="working", help="target release number or 'working'")
    diff.add_argument("--json", action="store_true", help="print the raw JSON")
    diff.set_defaults(handler=_diff)

    eait = actions.add_parser("eait", help="EAIT ring-out, isolation, power/ΔV budget, and safe-to-mate package")
    eait.add_argument("system", help="system id")
    eait.add_argument("--release", type=int, help="frozen release number (default: working)")
    eait.add_argument("--harness", help="restrict to one harness id")
    eait.add_argument("--format", choices=("json", "csv", "pdf"), default="json")
    eait.add_argument("--out", help="write output to this file")
    eait.add_argument("--json", action="store_true", help="print the raw JSON")
    eait.set_defaults(handler=_eait)

    fw = actions.add_parser("firmware-manifest", help="Typed firmware manifest (buses, silicon endpoints, power tree)")
    fw.add_argument("system", help="system id")
    fw.add_argument("--release", type=int, help="frozen release number (default: working)")
    fw.add_argument("--out", help="write JSON manifest to this file")
    fw.add_argument("--json", action="store_true", help="print the raw JSON")
    fw.set_defaults(handler=_firmware_manifest)

    cg = actions.add_parser("codegen", help="Generate firmware/HIL artifacts (pinmux-h, zephyr-dts, hil-json)")
    cg.add_argument("system", help="system id")
    cg.add_argument("--format", choices=("pinmux-h", "zephyr-dts", "hil-json"), default="pinmux-h")
    cg.add_argument("--release", type=int, help="frozen release number (default: working)")
    cg.add_argument("--out", help="write generated output to this file")
    cg.set_defaults(handler=_codegen)

    scene = actions.add_parser("scene", help="The 3D scene: each body's placement and model")
    scene.add_argument("system", help="system id")
    scene.add_argument("--revision", type=int, help="the revision you read; refused if the system moved on")
    scene.add_argument("--json", action="store_true", help="print the raw JSON (models with toBody, matrices)")
    scene.set_defaults(handler=_scene)

    subports = actions.add_parser("subports", help="Sub-ports and the ones the boards' nets suggest")
    subports.add_argument("system", help="system id")
    subports.add_argument("--occurrence", help="only this occurrence")
    subports.add_argument("--accept", metavar="KEY", help="store this suggestion (needs --id)")
    subports.add_argument("--id", help="the new sub-port's id, such as sp1")
    subports.add_argument("--name", help="its name (default: the suggested one)")
    subports.add_argument("--revision", type=int, help="the system revision you read (default: current)")
    subports.add_argument("--dry-run", action="store_true", help="show the result without storing it")
    subports.add_argument("--json", action="store_true", help="print the raw JSON")
    subports.set_defaults(handler=_subports)

    suggestions = actions.add_parser("suggestions", help="The mates the catalog suggests")
    suggestions.add_argument("system", help="system id")
    suggestions.add_argument("--occurrence", help="only this occurrence")
    suggestions.add_argument("--json", action="store_true", help="print the raw JSON")
    suggestions.set_defaults(handler=_suggestions)

    accept = actions.add_parser("accept-suggestions", help="Accept mate suggestions as B2B connections")
    accept.add_argument("system", help="system id")
    accept.add_argument("keys", nargs="*", metavar="KEY", help="suggestion keys, such as sug:a/J1~b/J2")
    accept.add_argument("--all", action="store_true", help="every unambiguous suggestion")
    accept.add_argument("--ids", nargs="+", metavar="ID", help="the new connections' ids, one per key (default: m1, m2, …)")
    accept.add_argument("--revision", type=int, help="the system revision you read (default: current)")
    accept.add_argument("--dry-run", action="store_true", help="show the result without storing it")
    accept.add_argument("--json", action="store_true", help="print the raw JSON")
    accept.set_defaults(handler=_accept_suggestions)

    exports = actions.add_parser("exports", help="The system's interface: its exports and their pins")
    exports.add_argument("system", help="system id")
    exports.add_argument("--json", action="store_true", help="print the raw JSON")
    exports.set_defaults(handler=_exports)

    create = actions.add_parser("create", help="Create an empty system")
    create.add_argument("name")
    create.add_argument("--folder", help="project folder id; it decides who can see the system")
    create.add_argument("--json", action="store_true", help="print the raw JSON")
    create.set_defaults(handler=_create)

    delete = actions.add_parser("delete", help="Delete a system (its releases stay)")
    delete.add_argument("system", help="system id")
    delete.add_argument("--revision", type=int, help="the revision you read (default: the current one)")
    delete.set_defaults(handler=_delete)

    releases = actions.add_parser("releases", help="A system's releases, newest first (or one frozen release)")
    releases.add_argument("system", help="system id")
    releases.add_argument("--number", type=int, help="read one frozen release snapshot")
    releases.add_argument("--json", action="store_true", help="print the raw JSON")
    releases.set_defaults(handler=_releases)
    parents = actions.add_parser("parents", help="The systems that place a system as a package")
    parents.add_argument("system", help="system id")
    parents.add_argument("--json", action="store_true", help="print the raw JSON")
    parents.set_defaults(handler=_parents)

    release = actions.add_parser("release", help="Freeze the system as its next numbered release")
    release.add_argument("system", help="system id")
    release.add_argument("--label", default="", help="a short label, such as qualification")
    release.add_argument("--revision", type=int, help="the revision you reviewed (default: the current one)")
    release.add_argument("--json", action="store_true", help="print the raw JSON")
    release.set_defaults(handler=_release)

    addables = actions.add_parser("addables", help="Projects, devices and package releases a system can place")
    addables.add_argument("query", nargs="?", default="", help="matches names")
    addables.add_argument("--system", help="the system you are editing (leaves out cycles)")
    addables.add_argument("--limit", type=int, default=20, help="at most this many of each kind")
    addables.add_argument("--json", action="store_true", help="print the raw JSON")
    addables.set_defaults(handler=_addables)

    icd = actions.add_parser("icd", help="The interface control document: PDF, CSV, or JSON")
    icd.add_argument("system", help="system id")
    icd.add_argument("--release", type=int, help="a release number (default: the current revision)")
    icd.add_argument("--format", choices=("pdf", "csv", "json"), default="pdf")
    icd.add_argument("--revision", type=int, help="the revision you reviewed (default: the current one)")
    icd.add_argument("--wait", action="store_true", help="wait for the job and download the file")
    icd.add_argument("--out", help="where to write it (implies --wait; default: <system>-icd.<format>)")
    icd.add_argument("--json", action="store_true", help="print the raw JSON")
    icd.set_defaults(handler=_icd)

    for name, help_text, handler in (("wirelist", "A harness's wire list", _wirelist),
                                     ("bom", "A harness's bill of materials, per assembly", _bom)):
        rows = actions.add_parser(name, help=help_text)
        rows.add_argument("system", help="system id")
        rows.add_argument("harness", help="harness id")
        rows.add_argument("--release", type=int, help="a release number (default: the current revision)")
        rows.add_argument("--csv", action="store_true", help="print CSV")
        rows.add_argument("--out", help="write the CSV to this file")
        rows.add_argument("--json", action="store_true", help="print the raw JSON")
        rows.set_defaults(handler=handler)

    nx = actions.add_parser("nx", help="A harness's exchange package for NX: connectors, poses, wires, BOM")
    nx.add_argument("system", help="system id")
    nx.add_argument("harness", help="harness id")
    nx.add_argument("--release", type=int, help="a release number (default: the current revision)")
    nx.add_argument("--out", help="where to write the zip (default: <system>-<harness>-nx.zip)")
    nx.add_argument("--json", action="store_true", help="print the JSON instead of writing the zip")
    nx.set_defaults(handler=_nx)

    drawing = actions.add_parser("drawing", help="A harness drawing: formboard, connector tables, wire list, BOM")
    drawing.add_argument("system", help="system id")
    drawing.add_argument("harness", help="harness id")
    drawing.add_argument("--release", type=int, help="a release number (default: the current revision)")
    drawing.add_argument("--revision", type=int, help="the revision you reviewed (default: the current one)")
    drawing.add_argument("--wait", action="store_true", help="wait for the job and download the PDF")
    drawing.add_argument("--out", help="where to write it (implies --wait; default: <system>-<harness>.pdf)")
    drawing.add_argument("--json", action="store_true", help="print the raw JSON")
    drawing.set_defaults(handler=_drawing)

    apply = actions.add_parser("apply", help="Apply a plan of ops, all or nothing")
    apply.add_argument("system", help="system id")
    apply.add_argument("plan", help="JSON file of ops, or - for stdin")
    apply.add_argument("--dry-run", action="store_true", help="show the result without storing it")
    apply.add_argument("--revision", type=int, help="the revision the plan was written against (default: current)")
    apply.add_argument("--json", action="store_true", help="print the raw JSON")
    apply.set_defaults(handler=_apply)
