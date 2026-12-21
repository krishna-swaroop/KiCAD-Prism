//! Propagation delay of routed copper: the project's KiCad tuning profile
//! when the net's class names one, else closed-form models from `prism-calc`.

use crate::board::Board;
use crate::board::meta::TuningProfile;
use crate::board::stack::DEFAULT_EPS_R;
use prism_calc::constants::C0;
use prism_calc::tline::{
    AsymmetricStripline, Microstrip, hammerstad_jensen, ipc2141_asymmetric_stripline,
};
use serde_json::{Value, json};

/// Attoseconds per picosecond (KiCad's internal delay unit).
const AS_PER_PS: f64 = 1.0e6;

/// A delay and where it came from.
#[derive(Clone, Debug)]
pub struct Delay {
    pub ps: f64,
    pub source: &'static str,
    pub inputs: Value,
}

/// The propagation delay per millimetre of a track `width_mm` wide on
/// conductor `slice`.
#[must_use]
pub fn per_mm(board: &Board, net: usize, slice: usize, width_mm: f64) -> Delay {
    let conductor = &board.conductors[slice];
    if let Some(profile) = board.project.profile_for(&board.nets[net].class)
        && let Some(entry) = profile
            .layer_entries
            .iter()
            .find(|e| e.signal_layer == conductor.name && e.delay > 0.0)
    {
        return Delay {
            ps: entry.delay / AS_PER_PS,
            source: "tuning-profile",
            inputs: json!({
                "profile": profile.profile_name,
                "layer": conductor.name,
                "top_reference_layer": entry.top_reference_layer,
                "bottom_reference_layer": entry.bottom_reference_layer,
            }),
        };
    }
    computed(board, slice, width_mm)
}

fn computed(board: &Board, slice: usize, width_mm: f64) -> Delay {
    let conductor = &board.conductors[slice];
    let metres = |mm: f64| mm / 1000.0;
    let from_delay_per_m = |seconds_per_metre: f64| seconds_per_metre * 1.0e12 / 1000.0;
    match (conductor.above, conductor.below) {
        (Some(above), Some(below)) => {
            let eps_r = (above.eps_r * above.height_mm + below.eps_r * below.height_mm)
                / (above.height_mm + below.height_mm).max(1.0e-9);
            let line = ipc2141_asymmetric_stripline(&AsymmetricStripline {
                width: metres(width_mm),
                thickness: metres(conductor.thickness_mm),
                height_a: metres(above.height_mm),
                height_b: metres(below.height_mm),
                eps_r,
            });
            // A stripline is TEM: its delay is the dielectric's whatever Z0 is.
            let delay = line.map_or(eps_r.sqrt() / C0, |l| l.delay_per_m);
            Delay {
                ps: from_delay_per_m(delay),
                source: "computed:stripline",
                inputs: json!({
                    "layer": conductor.name, "width_mm": width_mm,
                    "height_above_mm": above.height_mm, "height_below_mm": below.height_mm,
                    "eps_r": eps_r,
                }),
            }
        }
        (above, below) => {
            let neighbor = below.or(above);
            let (height, eps_r) = neighbor.map_or((0.0, DEFAULT_EPS_R), |n| (n.height_mm, n.eps_r));
            let line = hammerstad_jensen(&Microstrip {
                width: metres(width_mm),
                height: metres(height),
                thickness: metres(conductor.thickness_mm),
                eps_r,
            });
            let eps_eff = line.as_ref().map_or((eps_r + 1.0) / 2.0, |l| l.eps_eff);
            Delay {
                ps: from_delay_per_m(line.map_or(eps_eff.sqrt() / C0, |l| l.delay_per_m)),
                source: "computed:microstrip",
                inputs: json!({
                    "layer": conductor.name, "width_mm": width_mm, "height_mm": height,
                    "eps_r": eps_r, "eps_eff": eps_eff,
                }),
            }
        }
    }
}

fn via_override(
    board: &Board,
    profile: &TuningProfile,
    (from, to): (usize, usize),
    (first, last): (usize, usize),
) -> Option<f64> {
    let name = |i: usize| board.layer(i);
    let (a, b) = (from.min(to), from.max(to));
    profile
        .via_overrides
        .iter()
        .find(|o| {
            let signal = [o.signal_layer_from.as_str(), o.signal_layer_to.as_str()];
            let via = [o.via_layer_from.as_str(), o.via_layer_to.as_str()];
            signal.contains(&name(a))
                && signal.contains(&name(b))
                && via.contains(&name(first))
                && via.contains(&name(last))
        })
        .map(|o| o.delay / AS_PER_PS)
}

/// The delay of a via barrel entered on `from` and left on `to`, of a via
/// spanning `span`.
#[must_use]
pub fn barrel(
    board: &Board,
    net: usize,
    (from, to): (usize, usize),
    span: (usize, usize),
) -> Delay {
    let height = (board.conductors[from].z_mm - board.conductors[to].z_mm).abs();
    if let Some(profile) = board.project.profile_for(&board.nets[net].class)
        && profile.enable_time_domain_tuning
    {
        let ps = via_override(board, profile, (from, to), span)
            .unwrap_or(profile.via_prop_delay * height / AS_PER_PS);
        return Delay {
            ps,
            source: "tuning-profile",
            inputs: json!({ "profile": profile.profile_name, "height_mm": height }),
        };
    }
    let (low, high) = (from.min(to), from.max(to));
    let (mut weighted, mut total) = (0.0, 0.0);
    for conductor in &board.conductors[low..high] {
        if let Some(below) = conductor.below {
            weighted += below.eps_r * below.height_mm;
            total += below.height_mm;
        }
    }
    let eps_r = if total > 0.0 {
        weighted / total
    } else {
        DEFAULT_EPS_R
    };
    Delay {
        ps: height / 1000.0 * eps_r.sqrt() / C0 * 1.0e12,
        source: "computed:via-barrel",
        inputs: json!({ "height_mm": height, "eps_r": eps_r }),
    }
}
