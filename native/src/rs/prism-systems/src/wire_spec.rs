//! A wire's construction: conductor, strands, insulation wall (F21). The harness defaults
//! give one; a wire's own fields win over them field by field.
//!
//! **Diameters.** The conductor of a gauge is `0.127 · 92^((36 − awg) / 39)` mm. A stranded
//! conductor with its strands given is `(2k + 1) · strand` for the concentric counts (1, 7,
//! 19, 37…), else `1.155 · √n · strand`; without them it is taken at the gauge's diameter.
//! The outer diameter adds the wall twice; with no wall there is none. A catalog part's OD,
//! when its `type` lists one, wins over all of this.

use serde::{Deserialize, Serialize};

/// Solid or stranded copper.
#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Conductor {
    Solid,
    Stranded,
}

/// What a wire is made of; every field optional.
#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct WireSpec {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub conductor: Option<Conductor>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub strands: Option<u32>,
    /// One strand's diameter, mm.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub strand_mm: Option<f64>,
    /// The insulation wall, mm.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub wall_mm: Option<f64>,
    /// The insulation material, e.g. `PTFE`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub insulation: Option<String>,
}

impl WireSpec {
    /// Whether no field is set.
    #[must_use]
    pub fn is_empty(&self) -> bool {
        *self == Self::default()
    }

    /// `self` over `under`, field by field.
    #[must_use]
    pub fn over(&self, under: &Self) -> Self {
        Self {
            conductor: self.conductor.or(under.conductor),
            strands: self.strands.or(under.strands),
            strand_mm: self.strand_mm.or(under.strand_mm),
            wall_mm: self.wall_mm.or(under.wall_mm),
            insulation: self.insulation.clone().or_else(|| under.insulation.clone()),
        }
    }
}

/// The solid diameter of a gauge, mm.
#[must_use]
pub fn gauge_mm(awg: u32) -> f64 {
    0.127 * 92f64.powf((36.0 - f64::from(awg)) / 39.0)
}

/// The rings of a concentric strand count: `Some(k)` when `n = 3k(k + 1) + 1`.
fn rings(n: u32) -> Option<u32> {
    (0..=20).find(|k| 3 * k * (k + 1) + 1 == n)
}

/// The conductor's diameter, mm; None without a gauge or strand data.
#[must_use]
pub fn conductor_mm(awg: Option<u32>, spec: &WireSpec) -> Option<f64> {
    let strands = spec.strands.zip(spec.strand_mm.filter(|s| *s > 0.0));
    match (spec.conductor, strands) {
        (Some(Conductor::Stranded), Some((n, s))) => Some(match rings(n) {
            Some(k) => f64::from(2 * k + 1) * s,
            None => 1.155 * f64::from(n).sqrt() * s,
        }),
        _ => awg.map(gauge_mm),
    }
}

/// The insulated outer diameter, mm; None without a wall or a conductor.
#[must_use]
pub fn od_mm(awg: Option<u32>, spec: &WireSpec) -> Option<f64> {
    let wall = spec.wall_mm.filter(|w| *w >= 0.0)?;
    conductor_mm(awg, spec).map(|c| round(c + 2.0 * wall))
}

fn round(v: f64) -> f64 {
    (v * 1000.0).round() / 1000.0
}

/// The diameter `n` equal circles of diameter `d` twisted around one axis take up.
#[must_use]
pub fn twist_mm(n: usize, d: f64) -> f64 {
    if n < 2 {
        return d;
    }
    #[allow(
        clippy::cast_precision_loss,
        reason = "a strand count is far below 2^52"
    )]
    let n = n as f64;
    round(d * (1.0 + 1.0 / (std::f64::consts::PI / n).sin()))
}

#[cfg(test)]
mod tests {
    use super::{Conductor, WireSpec, conductor_mm, gauge_mm, od_mm, twist_mm};

    #[test]
    fn gauges_match_the_awg_table() {
        assert!((gauge_mm(24) - 0.511).abs() < 0.001);
        assert!((gauge_mm(20) - 0.812).abs() < 0.001);
        assert!((gauge_mm(0) - 8.252).abs() < 0.001);
    }

    #[test]
    fn stranded_conductors_use_their_strands() {
        let spec = WireSpec {
            conductor: Some(Conductor::Stranded),
            strands: Some(7),
            strand_mm: Some(0.2),
            ..WireSpec::default()
        };
        assert!((conductor_mm(Some(24), &spec).unwrap() - 0.6).abs() < 1e-9);
        let odd = WireSpec {
            strands: Some(10),
            ..spec.clone()
        };
        assert!((conductor_mm(None, &odd).unwrap() - 1.155 * 10f64.sqrt() * 0.2).abs() < 1e-9);
        let bare = WireSpec {
            strands: None,
            ..spec
        };
        assert_eq!(conductor_mm(Some(24), &bare), Some(gauge_mm(24)));
    }

    #[test]
    fn the_od_needs_a_wall() {
        let mut spec = WireSpec::default();
        assert_eq!(od_mm(Some(24), &spec), None);
        spec.wall_mm = Some(0.15);
        assert_eq!(od_mm(Some(24), &spec), Some(0.811));
        assert_eq!(od_mm(None, &spec), None);
    }

    #[test]
    fn a_wire_overrides_its_defaults_field_by_field() {
        let under = WireSpec {
            wall_mm: Some(0.2),
            insulation: Some("PTFE".into()),
            ..WireSpec::default()
        };
        let wire = WireSpec {
            wall_mm: Some(0.1),
            ..WireSpec::default()
        };
        let got = wire.over(&under);
        assert_eq!(got.wall_mm, Some(0.1));
        assert_eq!(got.insulation.as_deref(), Some("PTFE"));
    }

    #[test]
    fn a_pair_twists_to_twice_a_wire() {
        assert!((twist_mm(2, 1.0) - 2.0).abs() < 1e-9);
        assert!((twist_mm(3, 1.0) - 2.155).abs() < 0.001);
        assert_eq!(twist_mm(1, 1.0), 1.0);
    }
}
