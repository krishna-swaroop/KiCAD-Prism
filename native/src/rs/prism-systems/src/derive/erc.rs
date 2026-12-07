//! System-net Electrical Rules Check (ERC) across board ICs, devices, mates, and harnesses.

use super::Context;
use super::findings::Findings;
use super::harness::{leg, listed};
use crate::board::BoardPart;
use crate::connector::Pin;
use crate::harness::Termination;
use crate::out::{ConnectionOut, HarnessOut, Net, Severity};
use crate::text::{connected, short, token};
use std::collections::{BTreeMap, BTreeSet};

struct NetPinRef {
    occ: String,
    component: String,
    pin: String,
    kind: String,
}

impl NetPinRef {
    fn label(&self) -> String {
        format!("{}/{}/{}", self.occ, self.component, self.pin)
    }
}

/// Evaluate all system-level ERC checks across resolved nets, mates, and harnesses.
pub(super) fn check(
    cx: &Context<'_>,
    nets: &[Net],
    connections: &[ConnectionOut],
    harnesses: &[HarnessOut],
    findings: &mut Findings<'_>,
) {
    for net in nets {
        check_system_net(cx, net, findings);
    }
    check_connection_signals(cx, connections, findings);
    check_harness_signals(cx, harnesses, findings);
    check_harness_returns_and_shields(cx, harnesses, findings);
}

fn collect_net_pins(cx: &Context<'_>, net: &Net) -> (Vec<NetPinRef>, bool) {
    let mut pins = Vec::new();
    let mut has_typed_board = false;
    let board_nets: BTreeSet<(&str, &str)> = net
        .nets
        .iter()
        .map(|l| (l.occ.as_str(), l.net.as_str()))
        .collect();
    for (occ, local_net) in &board_nets {
        let Some(iface) = cx.interface(occ) else {
            continue;
        };
        if !iface.parts.is_empty() {
            has_typed_board = true;
        }
        collect_part_pins(occ, local_net, &iface.parts, &mut pins);
    }
    for pin_ref in &net.pins {
        if let Some(entry) = device_pin_ref(cx, pin_ref) {
            has_typed_board = true;
            pins.push(entry);
        }
    }
    (pins, has_typed_board)
}

fn collect_part_pins(occ: &str, local_net: &str, parts: &[BoardPart], out: &mut Vec<NetPinRef>) {
    for part in parts.iter().filter(|p| !p.dnp) {
        for p in &part.pins {
            if p.net.as_deref() != Some(local_net) {
                continue;
            }
            let kind = p.kind.as_deref().unwrap_or("").trim().to_lowercase();
            if !kind.is_empty() && kind != "passive" && kind != "unspecified" && kind != "free" {
                out.push(NetPinRef {
                    occ: occ.to_owned(),
                    component: part.reference.clone(),
                    pin: p.number.clone(),
                    kind,
                });
            }
        }
    }
}

fn device_pin_ref(cx: &Context<'_>, key: &str) -> Option<NetPinRef> {
    let (occ, rest) = key.split_once('/')?;
    let (conn, num) = rest.rsplit_once('/')?;
    let pin = cx.connector(occ, conn)?.pin(num)?;
    if !pin.device {
        return None;
    }
    let kind = pin.kind.as_deref().unwrap_or("").trim().to_lowercase();
    if kind.is_empty() || kind == "passive" || kind == "unspecified" || kind == "free" {
        return None;
    }
    Some(NetPinRef {
        occ: occ.to_owned(),
        component: conn.to_owned(),
        pin: num.to_owned(),
        kind,
    })
}

fn is_hard_driver(kind: &str) -> bool {
    matches!(kind, "output" | "power_out")
}

fn is_any_driver(kind: &str) -> bool {
    matches!(
        kind,
        "output" | "power_out" | "bidirectional" | "tri_state" | "open_collector" | "open_emitter"
    )
}

fn is_open_drain(kind: &str) -> bool {
    matches!(kind, "open_collector" | "open_emitter")
}

fn is_sink(kind: &str) -> bool {
    matches!(kind, "input" | "power_in")
}

fn net_has_pullup(cx: &Context<'_>, net: &Net) -> bool {
    for local in &net.nets {
        let Some(iface) = cx.interface(&local.occ) else {
            continue;
        };
        for part in iface.parts.iter().filter(|p| p.is_resistor()) {
            if resistor_pulls_up(part, &local.net) {
                return true;
            }
        }
    }
    false
}

fn resistor_pulls_up(part: &BoardPart, net_name: &str) -> bool {
    let (a, b) = (&part.pins[0], &part.pins[1]);
    let other = if a.net.as_deref() == Some(net_name) {
        b
    } else if b.net.as_deref() == Some(net_name) {
        a
    } else {
        return false;
    };
    other.power_net || other.net.as_deref().is_some_and(is_power_rail_name)
}

fn is_ground_name(name: &str) -> bool {
    let up = short(name).to_uppercase();
    up == "GND"
        || up == "VSS"
        || up == "AGND"
        || up == "DGND"
        || up == "PGND"
        || up == "0V"
        || up.ends_with("_GND")
        || up.starts_with("GND_")
        || up.ends_with("_RTN")
        || up == "RTN"
}

fn is_power_rail_name(name: &str) -> bool {
    !is_ground_name(name) && parse_voltage_v(name).is_some_and(|v| v > 0.0)
}

/// Extract an explicit rail voltage from a net name (`3V3`, `+5V`, `VCC_12V`, `VDD_1V8`, `GND` → 0.0).
pub(crate) fn parse_voltage_v(name: &str) -> Option<f64> {
    let base = short(name).trim().to_uppercase();
    if is_ground_name(&base) {
        return Some(0.0);
    }
    let tokens = base
        .split(|c: char| !c.is_ascii_alphanumeric() && c != '.' && c != '+' && c != '-')
        .filter(|t| !t.is_empty());
    for tok in tokens {
        if let Some(v) = parse_voltage_token(tok) {
            return Some(v);
        }
    }
    None
}

fn valid_voltage(s: &str) -> Option<f64> {
    s.parse::<f64>().ok().filter(|&v| v > 0.0 && v <= 400.0)
}

fn parse_v_infix(tok: &str) -> Option<f64> {
    let (whole, frac) = tok.split_once('V')?;
    if whole.is_empty() || !whole.chars().all(|c| c.is_ascii_digit()) {
        return None;
    }
    if frac.is_empty() {
        return valid_voltage(whole);
    }
    frac.chars()
        .all(|c| c.is_ascii_digit())
        .then(|| format!("{whole}.{frac}"))
        .and_then(|s| valid_voltage(&s))
}

fn parse_voltage_token(raw: &str) -> Option<f64> {
    let tok = raw.trim_start_matches(['+', '-']);
    if !(2..=8).contains(&tok.len()) {
        return None;
    }
    if let Some(v) = parse_v_infix(tok) {
        return Some(v);
    }
    let num = tok.strip_suffix('V')?;
    let valid = num.contains('.') && num.chars().all(|c| c.is_ascii_digit() || c == '.');
    valid.then(|| valid_voltage(num)).flatten()
}

fn check_system_net(cx: &Context<'_>, net: &Net, findings: &mut Findings<'_>) {
    let occs: BTreeSet<String> = net
        .nets
        .iter()
        .map(|l| l.occ.clone())
        .chain(
            net.pins
                .iter()
                .filter_map(|p| p.split('/').next().map(str::to_owned)),
        )
        .collect();
    let items: Vec<&str> = occs.iter().map(String::as_str).collect();
    let subject = token(&net.id);
    check_net_voltages(net, &subject, &items, findings);
    let (pins, has_typed) = collect_net_pins(cx, net);
    if !has_typed || pins.is_empty() {
        return;
    }
    check_net_drivers(cx, net, &pins, &occs, &subject, &items, findings);
}

fn check_net_voltages(net: &Net, subject: &str, items: &[&str], findings: &mut Findings<'_>) {
    let mut rails: BTreeMap<String, f64> = BTreeMap::new();
    for local in &net.nets {
        if let Some(v) = parse_voltage_v(&local.net) {
            rails.entry(short(&local.net).to_owned()).or_insert(v);
        }
    }
    let values: Vec<(&String, &f64)> = rails.iter().collect();
    if values.len() < 2 {
        return;
    }
    let min_v = values
        .iter()
        .map(|(_, v)| **v)
        .fold(f64::INFINITY, f64::min);
    let max_v = values
        .iter()
        .map(|(_, v)| **v)
        .fold(f64::NEG_INFINITY, f64::max);
    if max_v - min_v > 0.25 {
        let names: Vec<String> = values
            .iter()
            .map(|(n, v)| format!("{n} ({v:.2}V)"))
            .collect();
        findings.add_grouped(
            ("erc.voltage-mismatch", Severity::Error),
            subject,
            format!(
                "Net {}: conflicting voltage rails tied together: {}",
                net.label,
                listed(&names)
            ),
            items.iter().copied(),
            &names,
        );
    }
}

fn check_net_drivers(
    cx: &Context<'_>,
    net: &Net,
    pins: &[NetPinRef],
    occs: &BTreeSet<String>,
    subject: &str,
    items: &[&str],
    findings: &mut Findings<'_>,
) {
    let hard: Vec<String> = pins
        .iter()
        .filter(|p| is_hard_driver(&p.kind))
        .map(NetPinRef::label)
        .collect();
    if hard.len() >= 2 {
        findings.add_grouped(
            ("erc.driver-contention", Severity::Error),
            subject,
            format!(
                "Net {}: multiple active drivers on the same system net ({})",
                net.label,
                listed(&hard)
            ),
            items.iter().copied(),
            &hard,
        );
    }
    let any_driver = pins.iter().any(|p| is_any_driver(&p.kind));
    let sinks: Vec<String> = pins
        .iter()
        .filter(|p| is_sink(&p.kind))
        .map(NetPinRef::label)
        .collect();
    if !any_driver && !sinks.is_empty() && occs.len() >= 2 && !is_ground_name(&net.label) {
        findings.add_grouped(
            ("erc.net-undriven", Severity::Warning),
            subject,
            format!(
                "Net {}: input/power-in pin(s) {} have no active driver across the system",
                net.label,
                listed(&sinks)
            ),
            items.iter().copied(),
            &sinks,
        );
    }
    let open_drains: Vec<String> = pins
        .iter()
        .filter(|p| is_open_drain(&p.kind))
        .map(NetPinRef::label)
        .collect();
    if !open_drains.is_empty() && hard.is_empty() && !net_has_pullup(cx, net) {
        findings.add_grouped(
            ("erc.open-drain-no-pullup", Severity::Warning),
            subject,
            format!(
                "Net {}: open-drain/collector driver(s) {} have no pull-up resistor to a power rail",
                net.label,
                listed(&open_drains)
            ),
            items.iter().copied(),
            &open_drains,
        );
    }
}

fn dir_stem(signal: &str) -> Option<(String, &'static str)> {
    let up = short(signal).to_uppercase();
    if leg(&up).is_some() {
        return None;
    }
    for (suffix, dir) in [
        ("_TXD", "TX"),
        ("_TX", "TX"),
        ("TXD", "TX"),
        ("_RXD", "RX"),
        ("_RX", "RX"),
        ("RXD", "RX"),
    ] {
        if let Some(stem) = up.strip_suffix(suffix) {
            return Some((stem.trim_end_matches(['_', '-']).to_owned(), dir));
        }
    }
    if up == "TX" {
        return Some((String::new(), "TX"));
    }
    if up == "RX" {
        return Some((String::new(), "RX"));
    }
    None
}

fn pin_signal(pin: &Pin) -> Option<String> {
    if let Some(net) = pin.net.as_deref().filter(|n| connected(Some(n))) {
        return Some(short(net).to_owned());
    }
    pin.name
        .as_deref()
        .filter(|n| !n.trim().is_empty())
        .map(str::to_owned)
}

fn check_signal_pair(
    subject_id: &str,
    label: &str,
    sig_a: &str,
    sig_b: &str,
    items: [&str; 2],
    findings: &mut Findings<'_>,
) {
    if let (Some((sa, pa)), Some((sb, pb))) = (leg(sig_a), leg(sig_b))
        && sa.eq_ignore_ascii_case(&sb)
        && pa != pb
    {
        findings.add(
            "erc.diff-polarity-swap",
            Severity::Error,
            subject_id,
            format!("{label}: differential polarity inverted ({sig_a} ↔ {sig_b})"),
            items,
        );
        return;
    }
    if let (Some((sa, da)), Some((sb, db))) = (dir_stem(sig_a), dir_stem(sig_b))
        && da == db
        && (sa == sb || sa.is_empty() || sb.is_empty())
    {
        findings.add(
            "erc.tx-rx-loopback",
            Severity::Warning,
            subject_id,
            format!(
                "{label}: {da} connected directly to {db} ({sig_a} ↔ {sig_b}); did you mean TX↔RX?"
            ),
            items,
        );
    }
}

fn check_connection_signals(
    cx: &Context<'_>,
    connections: &[ConnectionOut],
    findings: &mut Findings<'_>,
) {
    for c in connections {
        if c.a.occ == c.b.occ {
            continue;
        }
        let (Some(ca), Some(cb)) = (
            cx.connector(&c.a.occ, &c.a.conn),
            cx.connector(&c.b.occ, &c.b.conn),
        ) else {
            continue;
        };
        for row in &c.pins {
            let (Some(pa), Some(pb)) = (ca.pin(&row.a.number), cb.pin(&row.b.number)) else {
                continue;
            };
            let (Some(sa), Some(sb)) = (pin_signal(pa), pin_signal(pb)) else {
                continue;
            };
            let subj = format!("{}/{}/{}", c.id, token(&row.a.number), token(&row.b.number));
            let label = format!("{} pin {}↔{}", c.id, row.a.number, row.b.number);
            check_signal_pair(&subj, &label, &sa, &sb, [&c.id, &c.a.occ], findings);
        }
    }
}

fn check_harness_signals(cx: &Context<'_>, harnesses: &[HarnessOut], findings: &mut Findings<'_>) {
    for h in harnesses {
        for w in &h.wires {
            if w.a.occ.is_empty() || w.b.occ.is_empty() || w.a.occ == w.b.occ {
                continue;
            }
            let (Some(pa), Some(pb)) = (
                w.a.pin
                    .as_ref()
                    .and_then(|p| cx.connector(&w.a.occ, &w.a.conn)?.pin(&p.number)),
                w.b.pin
                    .as_ref()
                    .and_then(|p| cx.connector(&w.b.occ, &w.b.conn)?.pin(&p.number)),
            ) else {
                continue;
            };
            let (Some(sa), Some(sb)) = (pin_signal(pa), pin_signal(pb)) else {
                continue;
            };
            let subj = format!("{}/{}", h.id, w.id);
            let label = format!("{} {}", h.name, h.designators.get(&w.id).unwrap_or(&w.id));
            check_signal_pair(&subj, &label, &sa, &sb, [&h.id, &w.a.occ], findings);
        }
    }
}

fn check_harness_returns_and_shields(
    cx: &Context<'_>,
    harnesses: &[HarnessOut],
    findings: &mut Findings<'_>,
) {
    for h in harnesses {
        check_missing_return(cx, h, findings);
        check_shield_ground_loop(h, findings);
    }
}

fn check_missing_return(cx: &Context<'_>, h: &HarnessOut, findings: &mut Findings<'_>) {
    if h.wires.is_empty() {
        return;
    }
    let has_gnd_wire = h.wires.iter().any(|w| {
        is_ground_name(&w.signal)
            || w.a
                .pin
                .as_ref()
                .and_then(|p| p.net.as_deref())
                .is_some_and(is_ground_name)
            || w.b
                .pin
                .as_ref()
                .and_then(|p| p.net.as_deref())
                .is_some_and(is_ground_name)
    });
    if has_gnd_wire {
        return;
    }
    let mut occs_with_gnd = BTreeSet::new();
    for e in &h.ends {
        if e.occ.is_empty() || e.conn.is_empty() {
            continue;
        }
        let Some(conn) = cx.connector(&e.occ, &e.conn) else {
            continue;
        };
        if conn
            .pins
            .iter()
            .any(|p| pin_signal(p).is_some_and(|s| is_ground_name(&s)))
        {
            occs_with_gnd.insert(e.occ.as_str());
        }
    }
    if occs_with_gnd.len() >= 2 {
        findings.add(
            "erc.missing-return-reference",
            Severity::Warning,
            &h.id,
            format!(
                "{}: carries {} wire(s) between occurrences with ground pins but has no GND/return wire",
                h.name,
                h.wires.len()
            ),
            [h.id.as_str()],
        );
    }
}

fn end_grounds_shield(e: &crate::out::WireEndOut) -> bool {
    e.termination == Some(Termination::Backshell)
        || e.pin
            .as_ref()
            .and_then(|p| p.net.as_deref().or(p.name.as_deref()))
            .is_some_and(|s| {
                is_ground_name(s)
                    || s.to_uppercase().contains("SHIELD")
                    || s.eq_ignore_ascii_case("SHLD")
            })
}

fn check_shield_ground_loop(h: &HarnessOut, findings: &mut Findings<'_>) {
    for w in &h.wires {
        let is_shield = w
            .cable
            .as_ref()
            .is_some_and(|c| c.core.eq_ignore_ascii_case("S"));
        if is_shield && end_grounds_shield(&w.a) && end_grounds_shield(&w.b) {
            let subj = format!("{}/{}", h.id, w.id);
            let label = format!("{} {}", h.name, h.designators.get(&w.id).unwrap_or(&w.id));
            findings.add(
                "erc.shield-ground-loop",
                Severity::Warning,
                &subj,
                format!("{label}: cable shield is bonded to ground/backshell at both ends (ground-loop risk)"),
                [h.id.as_str()],
            );
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn voltage_parser_distinguishes_rails() {
        assert_eq!(parse_voltage_v("+3V3"), Some(3.3));
        assert_eq!(parse_voltage_v("VCC_3.3V"), Some(3.3));
        assert_eq!(parse_voltage_v("+5V"), Some(5.0));
        assert_eq!(parse_voltage_v("VBAT_28V"), Some(28.0));
        assert_eq!(parse_voltage_v("VDD_1V8"), Some(1.8));
        assert_eq!(parse_voltage_v("GND"), Some(0.0));
        assert_eq!(parse_voltage_v("SPI_CLK"), None);
    }

    #[test]
    fn tx_rx_stem_extracts_direction() {
        assert_eq!(dir_stem("UART1_TX"), Some(("UART1".to_owned(), "TX")));
        assert_eq!(dir_stem("UART1_RX"), Some(("UART1".to_owned(), "RX")));
        assert_eq!(dir_stem("CAN_H"), None);
        assert_eq!(dir_stem("USB_DP"), None);
    }
}
