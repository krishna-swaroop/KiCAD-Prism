"""Typed Firmware Hardware Manifest: buses, silicon-to-silicon endpoints, and power-tree DAG.

Combines a system's derived view with each board's ``system-interface.json`` component table so
firmware & HIL teams get a single deterministic JSON contract per release.
"""

from __future__ import annotations

import re
from typing import Any, Mapping

from app.systems.eait import parse_voltage_v

SCHEMA = "prism.system.firmware_manifest.v1"

_BUS_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("spi", re.compile(r"^([A-Z0-9]*SPI[A-Z0-9]*?)(?:_(\d+))?_(MOSI|MISO|SCK|SCLK|CLK|CS\d*|SS\d*|NSS\d*|SDO|SDI)$")),
    ("i2c", re.compile(r"^([A-Z0-9]*I2C[A-Z0-9]*?)(?:_(\d+))?_(SDA|SCL|SMBA|ALERT)$")),
    ("uart", re.compile(r"^([A-Z0-9]*(?:UART|USART|RS232|RS485|RS422)[A-Z0-9]*?)(?:_(\d+))?_(TX|RX|TXD|RXD|RTS|CTS|DE|RE|DTR|DSR|A|B)$")),
    ("can", re.compile(r"^([A-Z0-9]*CAN[A-Z0-9]*?)(?:_(\d+))?_(H|L|TX|RX|HIGH|LOW|P|N)$")),
    ("usb", re.compile(r"^([A-Z0-9]*USB[A-Z0-9]*?)(?:_(\d+))?_(DP|DM|D\+|D-|VBUS|ID|CC1|CC2)$")),
    ("ethernet", re.compile(r"^([A-Z0-9]*(?:ETH|RMII|MII|RGMII|MDI)[A-Z0-9]*?)(?:_(\d+))?_(TXP|TXN|RXP|RXN|TXD\d*|RXD\d*|TX_EN|CRS_DV|MDIO|MDC|REF_CLK)$")),
    ("swd", re.compile(r"^([A-Z0-9]*(?:SWD|JTAG)[A-Z0-9]*?)(?:_(\d+))?_(SWDIO|SWCLK|SWO|TMS|TCK|TDI|TDO|TRST|NRST|RESET)$")),
)


def classify_bus_signal(net_label: str) -> tuple[str, str, str] | None:
    """Return ``(protocol, bus_id, signal_role)`` for a bus signal net, preserving instance index."""
    short = net_label.rsplit("/", 1)[-1].strip().upper()
    for protocol, pattern in _BUS_PATTERNS:
        m = pattern.match(short)
        if m:
            prefix, idx, role = m.group(1), m.group(2), m.group(3)
            bus_id = f"{prefix}_{idx}" if idx else prefix
            return protocol, bus_id, role
    return None


def _part_role(comp: Mapping[str, Any]) -> str:
    ref = str(comp.get("reference") or "").upper()
    lib = str(comp.get("libId") or "").lower()
    if ref.startswith("TP") or "testpoint" in lib:
        return "test_point"
    if ref.startswith(("J", "P", "X")) or "connector" in lib:
        return "connector"
    if ref.startswith(("R", "L", "FB", "F", "C", "D")):
        return "passive"
    if ref.startswith(("U", "IC", "Q", "M")):
        return "ic"
    return "other"


def _board_endpoints_by_net(
    occ_id: str,
    occ_name: str,
    board_iface: Mapping[str, Any] | None,
) -> dict[str, list[dict[str, Any]]]:
    """Index every board component pin by its local schematic net name."""
    by_net: dict[str, list[dict[str, Any]]] = {}
    if not board_iface:
        return by_net
    for comp in board_iface.get("components") or []:
        ref = str(comp.get("reference") or "")
        if not ref or ref.startswith("#"):
            continue
        role = _part_role(comp)
        mpn = comp.get("mpn")
        value = comp.get("value")
        dnp = bool(comp.get("dnp"))
        for pin in comp.get("pins") or []:
            nets = [n for n in (pin.get("nets") or []) if isinstance(n, str) and n and not n.startswith("unconnected-")]
            if not nets:
                continue
            pin_names = pin.get("pinNames") or []
            pin_types = pin.get("pinTypes") or []
            entry = {
                "occ": occ_id,
                "occurrence": occ_name,
                "ref": ref,
                "pin": str(pin.get("pad") or ""),
                "pinName": str(pin_names[0]) if pin_names else None,
                "pinType": str(pin_types[0]) if pin_types else None,
                "role": role,
                "mpn": mpn,
                "value": value,
                "dnp": dnp,
                "powerNet": bool(pin.get("powerNet")),
            }
            for net_name in nets:
                by_net.setdefault(net_name, []).append(entry)
    return by_net


def _harness_hops_by_net(view: Mapping[str, Any]) -> dict[str, list[dict[str, Any]]]:
    by_net: dict[str, list[dict[str, Any]]] = {}
    for h in view.get("harnesses") or []:
        for w in h.get("wires") or []:
            net_id = w.get("net")
            if not net_id:
                continue
            by_net.setdefault(str(net_id), []).append({
                "harness": h.get("id"),
                "harnessName": h.get("name"),
                "wire": (h.get("designators") or {}).get(w["id"], w["id"]),
                "awg": w.get("awg"),
                "lengthMm": w.get("lengthMm"),
                "a": f"{(w.get('a') or {}).get('occ')}/{(w.get('a') or {}).get('conn')}.{(w.get('a') or {}).get('cavity')}",
                "b": f"{(w.get('b') or {}).get('occ')}/{(w.get('b') or {}).get('conn')}.{(w.get('b') or {}).get('cavity')}",
            })
    return by_net


def build_firmware_manifest(
    system_id: str,
    system_name: str,
    ref_label: str,
    view: Mapping[str, Any],
    board_interfaces: Mapping[str, Mapping[str, Any] | None],
) -> dict[str, Any]:
    """Build the typed Firmware Hardware Manifest (buses, silicon endpoints, power tree)."""
    occ_names = {str(o["id"]): str(o.get("name") or o["id"]) for o in view.get("occurrences") or []}
    board_index = {
        occ_id: _board_endpoints_by_net(occ_id, occ_names.get(occ_id, occ_id), iface)
        for occ_id, iface in board_interfaces.items()
    }
    wire_hops = _harness_hops_by_net(view)

    buses: dict[str, dict[str, Any]] = {}
    power_rails: list[dict[str, Any]] = []
    endpoints: list[dict[str, Any]] = []

    for net in view.get("nets") or []:
        net_id = str(net.get("id") or "")
        label = str(net.get("label") or net.get("name") or net_id)
        pins: list[dict[str, Any]] = []
        seen: set[tuple[str, str, str]] = set()
        for local in net.get("nets") or []:
            occ_id = str(local.get("occ") or "")
            local_net = str(local.get("net") or "")
            for ep in board_index.get(occ_id, {}).get(local_net, []):
                key = (ep["occ"], ep["ref"], ep["pin"])
                if key not in seen:
                    seen.add(key)
                    pins.append({**ep, "localNet": local_net})
        for raw_pin in net.get("pins") or []:
            parts = str(raw_pin).split("/")
            if len(parts) >= 3:
                occ_id, ref, num = parts[0], parts[1], "/".join(parts[2:])
                key = (occ_id, ref, num)
                if key not in seen:
                    seen.add(key)
                    pins.append({
                        "occ": occ_id,
                        "occurrence": occ_names.get(occ_id, occ_id),
                        "ref": ref,
                        "pin": num,
                        "pinName": None,
                        "pinType": None,
                        "role": "connector",
                        "mpn": None,
                        "value": None,
                        "dnp": False,
                        "powerNet": False,
                        "localNet": None,
                    })

        active_ics = [p for p in pins if p["role"] == "ic" and not p["dnp"]]
        test_points = [p for p in pins if p["role"] == "test_point"]
        connectors = [p for p in pins if p["role"] == "connector"]
        hops = wire_hops.get(net_id, [])

        voltage = parse_voltage_v(label)
        is_gnd = any(tok in label.upper() for tok in ("GND", "VSS", "PGND", "AGND"))
        if voltage is not None or is_gnd or any(p.get("powerNet") for p in pins):
            sources = [p for p in active_ics if p.get("pinType") == "power_out"]
            loads = [p for p in active_ics if p.get("pinType") in ("power_in", "input", "bidirectional")]
            power_rails.append({
                "netId": net_id,
                "rail": label,
                "nominalV": 0.0 if is_gnd and voltage is None else voltage,
                "isGround": is_gnd,
                "sources": sources,
                "loads": loads,
                "connectors": connectors,
                "testPoints": test_points,
                "wires": hops,
            })

        bus_match = classify_bus_signal(label)
        if bus_match:
            protocol, bus_id, role = bus_match
            bus = buses.setdefault(bus_id, {"id": bus_id, "protocol": protocol, "signals": []})
            bus["signals"].append({
                "role": role,
                "netId": net_id,
                "label": label,
                "ics": active_ics,
                "connectors": connectors,
                "testPoints": test_points,
                "wires": hops,
            })

        endpoints.append({
            "netId": net_id,
            "label": label,
            "protocol": bus_match[0] if bus_match else ("power" if voltage is not None or is_gnd else "gpio"),
            "bus": bus_match[1] if bus_match else None,
            "signalRole": bus_match[2] if bus_match else None,
            "ics": active_ics,
            "connectors": connectors,
            "testPoints": test_points,
            "wires": hops,
        })

    ordered_buses = sorted(buses.values(), key=lambda b: (b["protocol"], b["id"]))
    ordered_rails = sorted(power_rails, key=lambda r: (r["isGround"], -(r["nominalV"] or 0.0), r["rail"]))

    return {
        "schema": SCHEMA,
        "system": {
            "id": system_id,
            "name": system_name,
            "ref": ref_label,
            "occurrences": [
                {"id": o.get("id"), "name": o.get("name"), "kind": o.get("kind"), "source": o.get("source")}
                for o in view.get("occurrences") or []
            ],
        },
        "summary": {
            "buses": len(ordered_buses),
            "powerRails": len(ordered_rails),
            "nets": len(endpoints),
            "siliconEndpoints": sum(len(e["ics"]) for e in endpoints),
            "testPoints": sum(len(e["testPoints"]) for e in endpoints),
        },
        "powerTree": {"rails": ordered_rails},
        "buses": ordered_buses,
        "endpoints": endpoints,
    }


__all__ = ["SCHEMA", "build_firmware_manifest", "classify_bus_signal"]
