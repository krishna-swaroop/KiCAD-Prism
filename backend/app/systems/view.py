"""Reading a system's sources and deriving its view (design note §5, D21).

Each occurrence is read from one place: a board from its bundle at the pinned
commit (``board_interface``), a device from its stored catalog interface, a
package from its release's frozen exports. The catalog is asked once per view
for every part, datum, pair and device it needs. :mod:`app.systems.derive`
does the rest.

The view is computed on request. A board whose bundle is still building makes
the view ``pending`` (HTTP 202 with ``Retry-After``); the rest is still derived.
"""

from __future__ import annotations

from typing import Any, Callable, Mapping

from app.core import errors
from app.services.design_bundle.errors import RETRY_AFTER_SECONDS, DesignDataFailed, DesignDataPending
from app.systems import board_interface, derive

BoardReader = Callable[[str, str], tuple[dict[str, Any], dict[str, Any]]]
CatalogReader = Callable[[list[str], list[tuple[str, str]]], dict[str, Any]]
ReleaseReader = Callable[[str, int], dict[str, Any] | None]
TipReader = Callable[[str], str | None]
LatestReleaseReader = Callable[[str], int | None]


def _board_connectors(interface: board_interface.BoardInterface) -> dict[str, dict[str, Any]]:
    found = {}
    for component in interface.connectors:
        pads = [] if component.placement is None else [
            {"pin": pad.number, "x": pad.footprint_mm[0], "y": pad.footprint_mm[1]}
            for pad in component.placement.pads if pad.number
        ]
        found[component.reference] = {
            "name": component.reference, "owner": "board", "mpn": component.mpn,
            "pins": [{"number": pin.number, "name": (pin.names or ("",))[0], "type": (pin.types or ("",))[0],
                      "net": pin.nets[0] if pin.nets else None} for pin in component.pins],
            "pads": pads,
        }
    return found


def _device_connectors(interface: Mapping[str, Any]) -> dict[str, dict[str, Any]]:
    return {
        c["name"]: {
            "name": c["name"], "owner": "device", "mpn": c.get("part") or None, "datum": c.get("datum"),
            "pins": [{"number": p["pin"], "name": p.get("name", ""), "type": p.get("type", ""), "net": None,
                      "device": True} for p in c.get("pins") or []],
            "pads": [{"pin": p["pin"], "x": p["x"], "y": p["y"]} for p in c.get("pads") or []],
        }
        for c in interface.get("connectors") or []
    }


def _package_connectors(view: Mapping[str, Any]) -> dict[str, dict[str, Any]]:
    """A release's exports as the package's ports (D31)."""
    found = {}
    for export in view.get("exports") or []:
        frozen = export.get("connector") or {}
        found[export["name"]] = {
            "name": export["name"], "owner": "package", "mpn": frozen.get("mpn"), "mount": frozen.get("mount"),
            "datum": frozen.get("datum"), "pins": list(export.get("pins") or []), "pads": list(frozen.get("pads") or []),
        }
    return found


class ViewService:
    """Derives views; the three readers are injected so tests can feed sources directly."""

    def __init__(self, *, read_board: BoardReader, read_catalog: CatalogReader, read_release: ReleaseReader,
                 read_board_tip: TipReader = lambda project_id: None,
                 read_latest_release: LatestReleaseReader = lambda system_id: None) -> None:
        self._read_board = read_board
        self._read_catalog = read_catalog
        self._read_release = read_release
        self._read_board_tip = read_board_tip
        self._read_latest_release = read_latest_release

    def candidates(self, document: Mapping[str, Any], catalog: Mapping[str, Any]) -> dict[str, dict[str, Any]]:
        """``occurrence id -> newer source`` (D19, §5.8): a followed board's branch tip, a device's
        latest released revision, a package's latest release. Only what differs from the pin."""
        found: dict[str, dict[str, Any]] = {}
        for occ in document.get("occurrences") or []:
            source = occ["source"]
            if occ["kind"] == "board" and source.get("follow"):
                tip = self._read_board_tip(source["projectId"])
                if tip and not tip.startswith(source["commit"]):
                    found[occ["id"]] = {"commit": tip}
            elif occ["kind"] == "device":
                key = f"{source['componentId']}|{source['revisionId']}"
                latest = ((catalog.get("devices") or {}).get(key) or {}).get("latestReleased")
                if latest and latest != source["revisionId"]:
                    found[occ["id"]] = {"revisionId": latest}
            elif occ["kind"] == "package":
                latest = self._read_latest_release(source["systemId"])
                if latest and latest > int(source["release"]):
                    found[occ["id"]] = {"release": latest}
        return found

    def sources(self, document: Mapping[str, Any]) -> tuple[dict[str, dict[str, Any]], dict[str, Any]]:
        """``(interfaces, catalog facts)`` for every occurrence of ``document``."""
        occurrences = document.get("occurrences") or []
        interfaces: dict[str, dict[str, Any]] = {}
        raw_boards: dict[str, tuple[dict[str, Any], dict[str, Any]]] = {}
        for occ in occurrences:
            if occ["kind"] != "board":
                continue
            source = occ["source"]
            try:
                raw_boards[occ["id"]] = self._read_board(source["projectId"], source["commit"])
            except DesignDataPending:
                interfaces[occ["id"]] = {"status": "pending", "connectors": {}}
            except DesignDataFailed as failure:
                interfaces[occ["id"]] = {"status": "failed", "detail": failure.detail, "connectors": {}}
            except errors.DomainError as failure:
                interfaces[occ["id"]] = {"status": "failed", "detail": str(failure), "connectors": {}}
        mpns = sorted({mpn for si, _occ in raw_boards.values() for mpn in board_interface.mpns(si)})
        devices = [(o["source"]["componentId"], o["source"]["revisionId"]) for o in occurrences if o["kind"] == "device"]
        catalog = self._read_catalog(mpns, devices)
        connector_mpns = [key for key, part in (catalog.get("parts") or {}).items() if part.get("connector")]
        for occ_id, (si, occ_projection) in raw_boards.items():
            interface = board_interface.compose(si, occ_projection, connector_mpns)
            interfaces[occ_id] = {"status": "ready", "connectors": _board_connectors(interface)}
        for occ in occurrences:
            if occ["kind"] == "device":
                key = f"{occ['source']['componentId']}|{occ['source']['revisionId']}"
                device = (catalog.get("devices") or {}).get(key) or {"found": False}
                if not device.get("found"):
                    interfaces[occ["id"]] = {"status": "failed", "detail": "the catalog revision is not on this part",
                                             "connectors": {}}
                elif not device.get("isDevice") or not device.get("interface"):
                    interfaces[occ["id"]] = {"status": "failed", "detail": "the part is not a system device",
                                             "connectors": {}, "deviceErrors": device.get("errors") or []}
                else:
                    interfaces[occ["id"]] = {"status": "ready", "connectors": _device_connectors(device["interface"]),
                                             "deviceErrors": device.get("errors") or []}
            elif occ["kind"] == "package":
                release = self._read_release(occ["source"]["systemId"], int(occ["source"]["release"]))
                interfaces[occ["id"]] = (
                    {"status": "failed", "detail": f"release {occ['source']['release']} does not exist",
                     "connectors": {}}
                    if release is None else {"status": "ready", "connectors": _package_connectors(release)}
                )
        return interfaces, catalog

    def view(self, system: Mapping[str, Any]) -> dict[str, Any]:
        """The derived view of a stored system (``store`` shape), with its id, revision and status."""
        interfaces, catalog = self.sources(system["document"])
        derived = derive.derive(system["document"], interfaces, catalog,
                                changes=self.candidates(system["document"], catalog))
        pending = any(i["status"] == "pending" for i in interfaces.values())
        return {"systemId": system["id"], "revision": system["revision"], "etag": system["etag"],
                "status": "pending" if pending else "ready",
                "retryAfterSeconds": RETRY_AFTER_SECONDS if pending else None, **derived}

    def trace(self, system: Mapping[str, Any], pin: str) -> dict[str, Any]:
        """Every connector pin joined to ``pin`` (``occ/conn/number``) through local nets and mates."""
        occ_id, _, rest = pin.partition("/")
        conn_name, _, number = rest.rpartition("/")
        interfaces, catalog = self.sources(system["document"])
        derived = derive.derive(system["document"], interfaces, catalog)
        connector = ((interfaces.get(occ_id) or {}).get("connectors") or {}).get(conn_name)
        start = next((p for p in (connector or {}).get("pins", []) if str(p["number"]) == number), None)
        if not occ_id or not conn_name or start is None:
            raise errors.NotFound(f"No pin {pin} in this system", code="system_pin_not_found")
        node = derive.node(occ_id, conn_name, start)
        net = next((n for n in derived["nets"] if node in derive.net_nodes(n)), None)
        nodes = derive.net_nodes(net) if net else {node}
        names = {o["id"]: o["name"] for o in derived["occurrences"]}
        members = [
            {"occ": oid, "occurrence": names.get(oid, oid), "conn": c["name"], **{k: p.get(k) for k in
                                                                                   ("number", "name", "type", "net")}}
            for oid, source in sorted(interfaces.items()) for c in (source.get("connectors") or {}).values()
            for p in c["pins"] if derive.node(oid, c["name"], p) in nodes
        ]
        return {"systemId": system["id"], "revision": system["revision"], "pin": pin,
                "net": None if net is None else {k: net[k] for k in ("id", "name", "label")}, "members": members}


def filtered(view: dict[str, Any], *, occurrence: str | None = None, connection: str | None = None,
             net: str | None = None, severity: str | None = None) -> dict[str, Any]:
    """The view narrowed to one occurrence, connection or net, and findings of one severity or worse."""
    result = dict(view)
    if occurrence:
        result["occurrences"] = [o for o in view["occurrences"] if o["id"] == occurrence]
        result["connections"] = [c for c in view["connections"] if occurrence in (c["a"]["occ"], c["b"]["occ"])]
        result["nets"] = [n for n in view["nets"] if any(x["occ"] == occurrence for x in n["nets"])
                          or any(p.split("/", 1)[0] == occurrence for p in n["pins"])]
        result["exports"] = [e for e in view["exports"] if e["end"]["occ"] == occurrence]
        result["findings"] = [f for f in view["findings"] if occurrence in f["items"]]
    if connection:
        result["connections"] = [c for c in result["connections"] if c["id"] == connection]
        ids = {r["net"] for c in result["connections"] for r in c["pins"]}
        result["nets"] = [n for n in result["nets"] if n["id"] in ids]
        result["findings"] = [f for f in result["findings"] if connection in f["items"]]
    if net:
        wanted = net.casefold()
        result["nets"] = [n for n in result["nets"] if n["id"] == net or (n["name"] or "").casefold() == wanted
                          or n["label"].casefold() == wanted]
    if severity:
        allowed = derive.SEVERITIES[: derive.SEVERITIES.index(severity) + 1]
        result["findings"] = [f for f in result["findings"] if f["severity"] in allowed]
    return result


def delta(before: dict[str, Any], after: dict[str, Any]) -> dict[str, Any]:
    """What a batch changes in the view (D25): findings raised and cleared, connection status, net count."""
    old = {f["key"]: f for f in before["findings"]}
    new = {f["key"]: f for f in after["findings"]}
    status_before = {c["id"]: c["status"] for c in before["connections"]}
    status_after = {c["id"]: c["status"] for c in after["connections"]}
    return {
        "findings": {"raised": [new[k] for k in sorted(set(new) - set(old))], "cleared": sorted(set(old) - set(new))},
        "connections": [{"id": cid, "before": status_before.get(cid), "after": status_after.get(cid)}
                        for cid in sorted(set(status_before) | set(status_after))
                        if status_before.get(cid) != status_after.get(cid)],
        "nets": {"before": len(before["nets"]), "after": len(after["nets"])},
        "counts": {"before": before["counts"], "after": after["counts"]},
        "status": after["status"],
    }


def default_service() -> ViewService:
    """The service wired to the bundle store, the catalog and the workspace release table."""
    from app.services.component_catalog_service import catalog_service
    from app.services.workspace_connection import connect

    def read_release(system_id: str, number: int) -> dict[str, Any] | None:
        with connect() as conn:
            row = conn.execute("SELECT view FROM ws_system_releases WHERE system_id = %s AND number = %s",
                               (system_id, number)).fetchone()
        return None if row is None else dict(row["view"] or {})

    def read_latest_release(system_id: str) -> int | None:
        with connect() as conn:
            row = conn.execute("SELECT max(number) AS latest FROM ws_system_releases WHERE system_id = %s",
                               (system_id,)).fetchone()
        return None if row is None or row["latest"] is None else int(row["latest"])

    return ViewService(
        read_board=board_interface.load,
        read_catalog=lambda mpns, devices: catalog_service.part_relations.system_parts(mpns, devices),
        read_release=read_release,
        read_board_tip=board_tip,
        read_latest_release=read_latest_release,
    )


def board_tip(project_id: str) -> str | None:
    """The tip of the branch a project imports, or None when it cannot be read (the board is not offered)."""
    from app.services import project_revision
    from app.services.workspace_service import workspace

    row = workspace.get_project_by_id(project_id)
    if not row:
        return None
    try:
        return project_revision.resolve_commit(project_revision.locate(row), project_revision.default_ref(row))
    except Exception:  # noqa: BLE001 - an unreadable checkout offers no change; the board itself still reads
        return None


__all__ = ["ViewService", "default_service", "delta", "filtered"]
