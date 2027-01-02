"""Pre-run sanity warnings on a power tree setup.

Each warning names one part or rail, explains in a single sentence what looks
wrong and why, points to the field where the value is edited, and may offer a
concrete fix (never applied automatically). A warning confirmed once with a
note under ``provenance["confirmed/<key>"]`` stays quiet.
"""

from __future__ import annotations

import hashlib
import json
import re
from collections import defaultdict
from typing import Any, Literal, Mapping, Optional

from app.sim_studio import copper_connectivity, pi_validation
from app.sim_studio.board_facts import BoardFacts, split_pin_ref, split_ref
from app.sim_studio.copper_connectivity import NetCopper
from app.sim_studio.drafting import _GROUND, rail_voltage
from app.sim_studio.model_base import Strict
from app.sim_studio.models import Converter, Load, SimSetup
from app.sim_studio.power_tree import _is_connector
from app.sim_studio.rail_links import joins
from app.sim_studio.supply_currents import best_efficiency

CONFIRM_PREFIX = "confirmed/"
#: Warning codes that reflect a hard engine refusal and cannot be confirmed away.
NON_CONFIRMABLE_CODES = frozenset({"disconnected-copper"})

#: Net names like VIN_LDO_1V8 or F_VIN_12V name the downstream regulator, not the net's own voltage.
_REGULATOR_INPUT_NET = re.compile(r"(?:^|[_\-/])(?:F_)?V?IN[_\-]", re.IGNORECASE)
#: Net names that explicitly denote a motor / power-stage supply (excludes MOTHERBOARD, MOTION, POE).
_MOTOR_NET = re.compile(
    r"(?:^|[_\-/])(?:V_?MOT(?:OR)?\d*|MOTOR\d*|VM_?\d*|V_?DRIVE\d*|V_?DRV\d*)(?:[_\-/]|$)",
    re.IGNORECASE,
)
_MOTOR_PART = re.compile(
    r"motor|stepper|h[- ]?bridge|bldc|\besc\b|drv8\d{3}|tmc2\d{3}|a4988|l298|tb6612|gate[- ]?driver",
    re.IGNORECASE,
)
_MOTOR_SUPPLY_PIN = re.compile(r"^(?:VM|VMOT|VBB|VS|PVDD|VBAT|VBUS|V_?M|VCC_?M)\d*$", re.IGNORECASE)

#: Single unheatsunk PCB part dissipation above passive air-cooling limits (W).
_HIGH_HEAT_W = 10.0
#: Relative outlier: at least this many watts and this multiple of the next hottest part.
_OUTLIER_MIN_W = 2.0
_OUTLIER_RATIO = 10.0
_OUTLIER_MIN_PARTS = 3


class WarningFix(Strict):
    """A concrete fact edit offered by a warning; never applied without user action."""

    label: str
    fact_key: str
    value: Any
    source: Literal["user", "project", "assumed"] = "user"


class SetupWarning(Strict):
    """Something in the setup that looks wrong before a run."""

    #: Stable identifier, e.g. ``linear-step-up/u4``.
    key: str
    code: str
    #: Canvas element: ``rail:3v3``, ``load:u7``, ``converter:u3``, ``source:j1`` or ``board``.
    node: str
    #: Fact key where the value is edited, for jumping straight to its field.
    fact_key: str
    #: One sentence naming the part or rail, what looks wrong, and why.
    message: str
    fix: Optional[WarningFix] = None
    #: Whether confirming this warning with a note silences it (false for hard engine errors).
    confirmable: bool = True
    #: Exact provenance key tying a confirmation to the current values (``confirmed/<key>@<digest>``).
    confirm_key: Optional[str] = None


def _confirm_key(key: str, *values: Any) -> str:
    payload = json.dumps(values, separators=(",", ":"), ensure_ascii=False, sort_keys=True)
    digest = hashlib.sha256(payload.encode("utf-8")).hexdigest()[:8]
    return f"{CONFIRM_PREFIX}{key}@{digest}"


def is_confirmed(setup: SimSetup, warning: SetupWarning) -> bool:
    """Whether ``warning`` is confirmable and confirmed with a note for its current values."""

    if not warning.confirmable or not warning.confirm_key:
        return False
    entry = (setup.provenance or {}).get(warning.confirm_key)
    return bool(entry and (entry.note or "").strip())


def _leaf(net_ref: str) -> str:
    return split_ref(net_ref)[1].rsplit("/", 1)[-1]


def _part_name(ref: str | None, fallback: str) -> str:
    return split_ref(ref)[1] if ref else fallback


def _downstream_current(setup: SimSetup) -> dict[str, float]:
    """Total steady current drawn from each rail, including downstream converters."""

    volts = {rail.id: rail.voltage_v for rail in setup.rails}
    supplies: dict[str, list[str]] = {}
    for source in setup.sources:
        supplies.setdefault(source.rail, []).append(source.id)
    rail_of = {source.id: source.rail for source in setup.sources}

    def drawn(rail: str, above: tuple[str, ...] = ()) -> float:
        if rail in above:
            return 0.0
        total = sum(load.current_a for load in setup.loads if load.rail == rail)
        for converter in setup.converters:
            out = rail_of.get(converter.output_source)
            if converter.input_rail != rail or out is None or len(supplies.get(out, ())) > 1:
                continue
            current = drawn(out, (*above, rail))
            if converter.kind == "linear":
                total += current + (converter.quiescent_current_a or 0.0)
            elif out in volts and rail in volts:
                eff = best_efficiency(converter, volts[rail]) or 1.0
                total += current * volts[out] / (volts[rail] * eff)
        return total

    return {rail.id: drawn(rail.id) for rail in setup.rails}


def _check_linear_step_up(setup: SimSetup) -> list[SetupWarning]:
    rails = {rail.id: rail for rail in setup.rails}
    sources = {source.id: source for source in setup.sources}
    out: list[SetupWarning] = []
    for converter in setup.converters:
        if converter.kind != "linear" or joins(converter):
            continue
        source = sources.get(converter.output_source)
        in_rail = rails.get(converter.input_rail)
        out_rail = rails.get(source.rail) if source else None
        if in_rail is None or out_rail is None:
            continue
        if out_rail.voltage_v > in_rail.voltage_v * (1 + 1e-6):
            part = _part_name(converter.component, converter.id)
            key = f"linear-step-up/{converter.id}"
            out.append(SetupWarning(
                key=key,
                code="linear-step-up",
                node=f"converter:{converter.id}",
                fact_key=f"converters/{converter.id}/kind",
                message=(
                    f"{part} is linear, so its {_leaf(out_rail.net)} output ({out_rail.voltage_v:g} V) "
                    f"cannot be above its {_leaf(in_rail.net)} input ({in_rail.voltage_v:g} V)."
                ),
                confirm_key=_confirm_key(
                    key, converter.kind, converter.input_rail, in_rail.net, round(in_rail.voltage_v, 6),
                    out_rail.id, out_rail.net, round(out_rail.voltage_v, 6),
                ),
            ))
    return out


def _check_heat(setup: SimSetup, board: BoardFacts) -> list[SetupWarning]:
    rails = {rail.id: rail for rail in setup.rails}
    sources = {source.id: source for source in setup.sources}
    part_loads: dict[str, list[Load]] = defaultdict(list)
    part_convs: dict[str, list[Converter]] = defaultdict(list)
    for load in setup.loads:
        if load.component:
            part_loads[load.component].append(load)
    for converter in setup.converters:
        if not joins(converter):
            part_convs[converter.component].append(converter)

    drawn = _downstream_current(setup)
    sinks = {
        sink.component
        for sink in ((setup.thermal_environment.attachments if setup.thermal_environment else None) or ())
    }
    connector_warned: set[str] = set()
    board_heat: dict[str, tuple[float, str]] = {}
    out: list[SetupWarning] = []

    for ref in sorted(set(part_loads) | set(part_convs)):
        loads = part_loads.get(ref, [])
        convs = part_convs.get(ref, [])
        node = f"converter:{convs[0].id}" if convs else f"load:{loads[0].id}"
        part = _part_name(ref, ref)
        pf = (setup.part_facts or {}).get(ref)
        if pf and pf.dissipation_w is not None:
            watts = pf.dissipation_w
        else:
            watts = sum(load.current_a * rails[load.rail].voltage_v for load in loads if load.rail in rails)
            for converter in convs:
                source = sources.get(converter.output_source)
                if source is None or source.rail not in rails or converter.input_rail not in rails:
                    continue
                i_out = drawn.get(source.rail, 0.0)
                v_in, v_out = rails[converter.input_rail].voltage_v, rails[source.rail].voltage_v
                if converter.kind == "linear":
                    watts += max(0.0, v_in - v_out) * i_out + v_in * (converter.quiescent_current_a or 0.0)
                else:
                    eff = best_efficiency(converter, v_in)
                    if eff and eff > 0:
                        watts += v_out * i_out * (1.0 / eff - 1.0)
            if not convs and watts > 0 and _is_connector(part, board.parts.get(part, {})):
                connector_warned.add(ref)
                fact_key = f"part_facts/{ref}/dissipation_w"
                key = f"connector-heat/{part}"
                out.append(SetupWarning(
                    key=key,
                    code="connector-heat",
                    node=node,
                    fact_key=fact_key,
                    message=(
                        f"{part} is a connector drawing {watts:.3g} W, which thermal treats as heat on the board "
                        f"until its Heat is set to 0 W."
                    ),
                    fix=WarningFix(label="Set heat to 0 W", fact_key=fact_key, value=0.0, source="user"),
                    confirm_key=_confirm_key(key, part, round(watts, 6)),
                ))
        if watts > 0:
            board_heat[ref] = (watts, node)

    if board_heat:
        ranked = sorted(board_heat.items(), key=lambda item: (-item[1][0], item[0]))
        for index, (ref, (watts, node)) in enumerate(ranked):
            if ref in sinks or ref in connector_warned:
                continue
            other_max = ranked[1][1][0] if index == 0 and len(ranked) > 1 else ranked[0][1][0] if index > 0 else 0.0
            is_high = watts >= _HIGH_HEAT_W
            is_outlier = (
                index == 0
                and len(ranked) >= _OUTLIER_MIN_PARTS
                and watts >= _OUTLIER_MIN_W
                and other_max > 0
                and watts >= _OUTLIER_RATIO * other_max
            )
            if not (is_high or is_outlier):
                continue
            part = _part_name(ref, ref)
            if is_outlier and not is_high:
                ratio = watts / other_max
                msg = (
                    f"{part} gives off {watts:.3g} W ({ratio:.0f}× the next hottest part); "
                    "check its current or set Heat if power leaves the board."
                )
            else:
                msg = (
                    f"{part} gives off {watts:.3g} W with no heatsink; "
                    "check its current or set Heat if power leaves the board."
                )
            key = f"outlier-heat/{part}"
            out.append(SetupWarning(
                key=key,
                code="outlier-heat",
                node=node,
                fact_key=f"part_facts/{ref}/dissipation_w",
                message=msg,
                confirm_key=_confirm_key(key, part, round(watts, 4)),
            ))
    return out


def _check_rail_voltages(setup: SimSetup, board: BoardFacts) -> list[SetupWarning]:
    terminals = {terminal.id: terminal for terminal in setup.terminals}
    grounds = {net for net in board.nets if _GROUND.search(net.rsplit("/", 1)[-1])}
    out: list[SetupWarning] = []

    for rail in setup.rails:
        net = split_ref(rail.net)[1]
        leaf = net.rsplit("/", 1)[-1]
        fact_key = f"rails/{rail.id}/voltage_v"

        # 5a: stated voltage contradicts net name (excluding VIN_... regulator-input names).
        named_v = rail_voltage(net)
        if (
            named_v is not None
            and not _REGULATOR_INPUT_NET.search(leaf)
            and abs(named_v - rail.voltage_v) / max(named_v, rail.voltage_v) > 0.15
        ):
            key = f"rail-voltage-net/{rail.id}"
            out.append(SetupWarning(
                key=key,
                code="rail-voltage-net",
                node=f"rail:{rail.id}",
                fact_key=fact_key,
                message=f"{leaf} is set to {rail.voltage_v:g} V, while its net name states {named_v:g} V.",
                confirm_key=_confirm_key(key, net, round(rail.voltage_v, 6), round(named_v, 6)),
            ))

        # 5b: part voltage rating below rail nominal voltage.
        for ref, pf in sorted((setup.part_facts or {}).items()):
            if pf.max_voltage_v is None or rail.voltage_v <= pf.max_voltage_v:
                continue
            part = _part_name(ref, ref)
            nets = pi_validation.part_nets(board, part)
            if net in nets and (nets & grounds):
                key = f"rail-voltage-rating/{rail.id}/{part}"
                out.append(SetupWarning(
                    key=key,
                    code="rail-voltage-rating",
                    node=f"rail:{rail.id}",
                    fact_key=fact_key,
                    message=f"{leaf} is set to {rail.voltage_v:g} V, above {part}'s {pf.max_voltage_v:g} V rating.",
                    confirm_key=_confirm_key(key, net, round(rail.voltage_v, 6), part, round(pf.max_voltage_v, 6)),
                ))

        # 5c: motor/power-stage supply at a logic voltage (<= 3.6 V).
        if rail.voltage_v <= 3.6:
            why: str | None = None
            if named_v is None and _MOTOR_NET.search(leaf):
                why = f"net {leaf}"
            else:
                for load in setup.loads:
                    if load.rail != rail.id or not load.component:
                        continue
                    part = _part_name(load.component, load.id)
                    info = board.parts.get(part, {})
                    text = " ".join((info.get("value", ""), info.get("library_ref", ""), info.get("description", "")))
                    if not _MOTOR_PART.search(text):
                        continue
                    term = terminals.get(load.terminal)
                    if term is None:
                        continue
                    pins = [board.pins.get(f"{part}.{split_pin_ref(pin)[2]}", ("", ""))[0] for pin in term.positive]
                    if any(_MOTOR_SUPPLY_PIN.match(name) for name in pins):
                        why = f"{part} ({info.get('value') or 'motor driver'})"
                        break
            if why is not None:
                key = f"rail-voltage-motor/{rail.id}"
                out.append(SetupWarning(
                    key=key,
                    code="rail-voltage-motor",
                    node=f"rail:{rail.id}",
                    fact_key=fact_key,
                    message=f"{leaf} is set to {rail.voltage_v:g} V, which looks too low for a motor supply ({why}).",
                    confirm_key=_confirm_key(key, net, round(rail.voltage_v, 6), why),
                ))
    return out


def _check_different_ground(setup: SimSetup, board: BoardFacts) -> list[SetupWarning]:
    rails = {rail.id: rail for rail in setup.rails}
    terminals = {terminal.id: terminal for terminal in setup.terminals}
    grounds = {net for net in board.nets if _GROUND.search(net.rsplit("/", 1)[-1])}

    rail_ref: dict[str, set[str]] = {}
    for source in setup.sources:
        term = terminals.get(source.terminal)
        if term is None:
            continue
        nets = {board.pad_nets.get(f"{split_pin_ref(pin)[1]}.{split_pin_ref(pin)[2]}", "") for pin in term.reference} - {""}
        if len(nets) == 1:
            rail_ref.setdefault(source.rail, set()).update(nets)

    out: list[SetupWarning] = []
    elements: list[tuple[str, str, str | None, str, str]] = [
        ("load", load.id, load.component, load.terminal, load.rail) for load in setup.loads
    ] + [
        ("converter", converter.id, converter.component, converter.input_terminal, converter.input_rail)
        for converter in setup.converters
    ]
    for kind, ident, component, terminal_id, rail_id in elements:
        expected_set = rail_ref.get(rail_id)
        if not expected_set or len(expected_set) != 1 or rail_id not in rails:
            continue
        expected = next(iter(expected_set))
        term = terminals.get(terminal_id)
        if term is None:
            continue
        own = {board.pad_nets.get(f"{split_pin_ref(pin)[1]}.{split_pin_ref(pin)[2]}", "") for pin in term.reference} - {""}
        if own and expected not in own:
            other = sorted(own)
        elif not own and component:
            part_grounds = pi_validation.part_nets(board, _part_name(component, ident)) & grounds
            if part_grounds and expected not in part_grounds:
                other = sorted(part_grounds)
            else:
                continue
        else:
            continue
        part = _part_name(component, ident)
        net_leaf = _leaf(rails[rail_id].net)
        other_text = ", ".join(name.rsplit("/", 1)[-1] for name in other)
        key = f"different-ground/{kind}:{ident}"
        out.append(SetupWarning(
            key=key,
            code="different-ground",
            node=f"{kind}:{ident}",
            fact_key=f"terminals/{terminal_id}/reference",
            message=f"{part} on {net_leaf} returns on {other_text}, not on the rail's reference {expected.rsplit('/', 1)[-1]}.",
            confirm_key=_confirm_key(key, rail_id, rails[rail_id].net, expected, other),
        ))
    return out


def _check_copper(setup: SimSetup, board: BoardFacts, copper: Mapping[str, NetCopper] | None) -> list[SetupWarning]:
    if not copper:
        return []
    found = copper_connectivity.disconnected(setup, board, copper, skip_return_mismatch=True)
    return [
        SetupWarning(
            key=group.key,
            code="disconnected-copper",
            node=group.node,
            fact_key=group.fact_key,
            message=group.message,
            confirmable=False,
            confirm_key=None,
        )
        for group in copper_connectivity.group_disconnected(setup, found)
    ]


def check(setup: SimSetup, board: BoardFacts, copper: Mapping[str, NetCopper] | None = None) -> list[SetupWarning]:
    """Every active (unconfirmed) pre-run warning on ``setup``."""

    found = [
        *_check_copper(setup, board, copper),
        *_check_different_ground(setup, board),
        *_check_linear_step_up(setup),
        *_check_rail_voltages(setup, board),
        *_check_heat(setup, board),
    ]
    return [item for item in found if not is_confirmed(setup, item)]
