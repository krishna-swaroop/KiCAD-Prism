//! Harness electrical power, ampacity, voltage-rating, ΔV, and return-path checks.

use super::Context;
use super::erc::parse_voltage_v;
use super::findings::Findings;
use crate::out::{HarnessOut, Net, Severity, WireOut};
use crate::sources::HarnessFacts;
use std::collections::BTreeMap;

const AWG_TABLE: [(u32, f64, f64); 12] = [
    (10, 0.00328, 30.0),
    (12, 0.00521, 20.0),
    (14, 0.00829, 15.0),
    (16, 0.01318, 10.0),
    (18, 0.02095, 7.0),
    (20, 0.03331, 5.0),
    (22, 0.05296, 3.0),
    (24, 0.08422, 2.1),
    (26, 0.13390, 1.3),
    (28, 0.21290, 0.8),
    (30, 0.33860, 0.5),
    (32, 0.53850, 0.32),
];

/// Copper wire DC resistance (Ω/m at 20 °C) and free-air ampacity (A) by AWG.
pub(crate) fn awg_specs(awg: u32) -> Option<(f64, f64)> {
    AWG_TABLE
        .iter()
        .find(|&&(g, _, _)| g == awg)
        .map(|&(_, r, a)| (r, a))
}

/// Bundle ampacity derating factor (NEC / SAE AS50881 approximation) by active wire count.
pub(crate) fn bundle_derating(wire_count: usize) -> f64 {
    match wire_count {
        0..=3 => 1.0,
        4..=6 => 0.8,
        7..=9 => 0.7,
        10..=24 => 0.5,
        _ => 0.45,
    }
}

/// Evaluate electrical power/ampacity/ΔV/return checks across every harness.
pub(super) fn check(
    cx: &Context<'_>,
    nets: &[Net],
    harnesses: &[HarnessOut],
    findings: &mut Findings<'_>,
) {
    let net_map: BTreeMap<&str, &Net> = nets.iter().map(|n| (n.id.as_str(), n)).collect();
    for h in harnesses {
        check_harness_power(cx, h, &net_map, findings);
    }
}

fn wire_facts<'a>(cx: &'a Context<'_>, h: &HarnessOut, w: &WireOut) -> Vec<&'a HarnessFacts> {
    let mut mpns: Vec<&str> = Vec::new();
    if let Some(t) = w.wire_type.as_deref() {
        mpns.push(t);
    }
    for end_id in [&w.a.end, &w.b.end] {
        if let Some(end) = h.ends.iter().find(|e| e.id == *end_id) {
            if let Some(c) = end.contact.as_deref() {
                mpns.push(c);
            }
            if let Some(hs) = end.housing.as_deref() {
                mpns.push(hs);
            }
        }
    }
    mpns.into_iter()
        .filter_map(|m| cx.catalog.by_mpn(m).and_then(|p| p.harness.as_ref()))
        .collect()
}

fn wire_voltage_v(w: &WireOut, net_map: &BTreeMap<&str, &Net>) -> Option<f64> {
    if let Some(v) = parse_voltage_v(&w.signal) {
        return Some(v);
    }
    let net = w.net.as_deref().and_then(|id| net_map.get(id))?;
    parse_voltage_v(&net.label).or_else(|| net.nets.iter().find_map(|l| parse_voltage_v(&l.net)))
}

fn is_return_signal(sig: &str) -> bool {
    let up = sig.to_ascii_uppercase();
    up.contains("GND") || up.contains("VSS") || up.contains("RTN") || up.contains("RETURN")
}

fn wire_label(h: &HarnessOut, w: &WireOut) -> String {
    let d = h.designators.get(&w.id).unwrap_or(&w.id);
    format!("{} {d} ({})", h.name, w.signal)
}

fn max_bundle_count(h: &HarnessOut, w: &WireOut) -> usize {
    let Some(route) = &w.route else {
        return 1;
    };
    route
        .iter()
        .filter_map(|bid| h.bundles.iter().find(|b| b.id == *bid))
        .map(|b| b.wires.len())
        .max()
        .unwrap_or(1)
}

fn check_harness_power(
    cx: &Context<'_>,
    h: &HarnessOut,
    net_map: &BTreeMap<&str, &Net>,
    findings: &mut Findings<'_>,
) {
    let mut rail_counts: BTreeMap<String, usize> = BTreeMap::new();
    let mut gnd_count: usize = 0;

    for w in &h.wires {
        let voltage = wire_voltage_v(w, net_map);
        if voltage.is_some() {
            let key = w.net.clone().unwrap_or_else(|| w.signal.clone());
            *rail_counts.entry(key).or_default() += 1;
        } else if is_return_signal(&w.signal) {
            gnd_count += 1;
        }
        check_wire_ratings(cx, h, w, voltage, findings);
    }

    check_return_asymmetry(h, &rail_counts, gnd_count, findings);
}

struct WireEval<'a> {
    h: &'a HarnessOut,
    w: &'a WireOut,
    facts: &'a [&'a HarnessFacts],
    voltage: Option<f64>,
    current: f64,
    subj: String,
    label: String,
}

fn check_wire_ratings(
    cx: &Context<'_>,
    h: &HarnessOut,
    w: &WireOut,
    voltage: Option<f64>,
    findings: &mut Findings<'_>,
) {
    let facts = wire_facts(cx, h, w);
    let subj = format!("{}/{}", h.id, w.id);
    let label = wire_label(h, w);

    if let Some(v) = voltage
        && let Some(min_rating) = facts
            .iter()
            .filter_map(|f| f.voltage_rating_v)
            .reduce(f64::min)
        && v > min_rating
    {
        findings.add(
            "power.voltage-rating-exceeded",
            Severity::Error,
            &subj,
            format!("{label}: {v:.1}V rail exceeds part rating ({min_rating:.1}V)"),
            [h.id.as_str()],
        );
    }

    let Some(current) = w.current_a else {
        return;
    };
    let ev = WireEval {
        h,
        w,
        facts: &facts,
        voltage,
        current,
        subj,
        label,
    };
    check_ampacity(&ev, findings);
    check_voltage_drop(&ev, findings);
}

fn check_ampacity(ev: &WireEval<'_>, findings: &mut Findings<'_>) {
    let derate = bundle_derating(max_bundle_count(ev.h, ev.w));
    let awg_amp = ev.w.awg.and_then(awg_specs).map(|(_, a)| a * derate);
    let part_amp = ev
        .facts
        .iter()
        .filter_map(|f| f.current_rating_a)
        .reduce(f64::min);
    let limit = match (awg_amp, part_amp) {
        (Some(a), Some(b)) => Some(a.min(b)),
        (a, b) => a.or(b),
    };
    if let Some(max_a) = limit
        && ev.current > max_a
    {
        findings.add(
            "power.ampacity-exceeded",
            Severity::Error,
            &ev.subj,
            format!(
                "{}: {:.2}A exceeds derated limit {max_a:.2}A",
                ev.label, ev.current
            ),
            [ev.h.id.as_str()],
        );
    }
}

fn check_voltage_drop(ev: &WireEval<'_>, findings: &mut Findings<'_>) {
    let Some(len_mm) = ev.w.length_mm else {
        return;
    };
    let ohm_per_m = ev
        .facts
        .iter()
        .find_map(|f| f.dc_resistance_ohm_per_m)
        .or_else(|| ev.w.awg.and_then(awg_specs).map(|(r, _)| r));
    let Some(r_m) = ohm_per_m else {
        return;
    };
    let contact_ohm = ev
        .facts
        .iter()
        .find_map(|f| f.contact_resistance_mohm)
        .unwrap_or(10.0)
        * 1e-3;
    // Round-trip (supply + return) voltage drop including two mated contacts per leg.
    let r_round_trip = 2.0 * (r_m * (len_mm / 1000.0) + 2.0 * contact_ohm);
    let drop_v = ev.current * r_round_trip;
    let threshold = ev.voltage.map_or(0.5, |v| v * 0.05);
    if drop_v > threshold {
        let pct = ev
            .voltage
            .map_or_else(String::new, |v| format!(" ({:.1}%)", drop_v / v * 100.0));
        findings.add(
            "power.voltage-drop-high",
            Severity::Warning,
            &ev.subj,
            format!(
                "{}: round-trip ΔV is {drop_v:.2}V{pct} at {:.2}A",
                ev.label, ev.current
            ),
            [ev.h.id.as_str()],
        );
    }
}

fn check_return_asymmetry(
    h: &HarnessOut,
    rail_counts: &BTreeMap<String, usize>,
    gnd_count: usize,
    findings: &mut Findings<'_>,
) {
    let max_power_wires = rail_counts.values().copied().max().unwrap_or(0);
    if max_power_wires >= 2 && gnd_count * 2 < max_power_wires {
        findings.add(
            "power.return-asymmetry",
            Severity::Warning,
            &h.id,
            format!(
                "{}: {max_power_wires} parallel power wires share only {gnd_count} return/GND wire(s)",
                h.name
            ),
            [h.id.as_str()],
        );
    }
}

#[cfg(test)]
mod tests {
    use super::{awg_specs, bundle_derating};

    #[test]
    fn awg_table_and_derating_are_monotonic() {
        assert!(awg_specs(16).unwrap().0 < awg_specs(24).unwrap().0);
        assert!(awg_specs(16).unwrap().1 > awg_specs(24).unwrap().1);
        assert!((bundle_derating(2) - 1.0).abs() < 1e-9);
        assert!(bundle_derating(8) < bundle_derating(4));
        assert!(bundle_derating(20) < bundle_derating(8));
    }
}
