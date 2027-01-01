//! What a wire's conductor measures, in the unit its author chose. Sizes are compared by area.

use crate::sources::HarnessFacts;
use std::fmt;

/// How far from a part's range a size may be, in gauges: two wires together rarely make a whole
/// gauge, and a metric size is never one.
const SLACK_AWG: f64 = 0.5;

/// A conductor's size, or that of several together.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Size {
    Awg(f64),
    Mm2(f64),
}

/// A conductor's diameter, mm.
fn across(awg: f64) -> f64 {
    0.127 * 92f64.powf((36.0 - awg) / 39.0)
}

impl Size {
    /// The one someone typed. A wire never has both.
    pub fn typed(awg: Option<i32>, mm2: Option<f64>) -> Option<Self> {
        mm2.map(Self::Mm2)
            .or_else(|| awg.map(|g| Self::Awg(f64::from(g))))
    }

    /// The conductor's area.
    fn area(self) -> f64 {
        match self {
            Self::Awg(awg) => std::f64::consts::FRAC_PI_4 * across(awg).powi(2),
            Self::Mm2(mm2) => mm2,
        }
    }

    /// The diameter of a solid conductor of this area, mm.
    pub fn bare_mm(self) -> f64 {
        (self.area() / std::f64::consts::FRAC_PI_4).sqrt()
    }

    /// The gauge with this area, rarely a whole one. Larger is thinner.
    pub fn as_awg(self) -> f64 {
        match self {
            Self::Awg(awg) => awg,
            Self::Mm2(_) => 36.0 - 39.0 * (self.bare_mm() / 0.127).ln() / 92f64.ln(),
        }
    }

    /// All of them together, in mm² when they all are; None for none, or while one is unknown.
    pub fn together(sizes: impl Iterator<Item = Option<Self>>) -> Option<Self> {
        let sizes: Vec<Self> = sizes.collect::<Option<_>>()?;
        let area = sizes.iter().map(|s| s.area()).sum();
        let metric = sizes.iter().all(|s| matches!(s, Self::Mm2(_)));
        match sizes[..] {
            [] => None,
            [one] => Some(one),
            _ if metric => Some(Self::Mm2(area)),
            _ => Some(Self::Awg(Self::Mm2(area).as_awg())),
        }
    }

    /// The gauge, when it is sized in one.
    pub fn gauge(self) -> Option<i32> {
        match self {
            #[expect(clippy::cast_possible_truncation, reason = "a gauge is a small number")]
            Self::Awg(awg) => Some(awg.round() as i32),
            Self::Mm2(_) => None,
        }
    }

    pub fn mm2(self) -> Option<f64> {
        match self {
            Self::Mm2(mm2) => Some(mm2),
            Self::Awg(_) => None,
        }
    }

    /// For a finding's key.
    pub fn token(self) -> String {
        match self {
            Self::Awg(awg) => format!("{}", awg.round() + 0.0),
            Self::Mm2(mm2) => format!("{}mm2", rounded(mm2)),
        }
    }
}

/// To a thousandth, which hides what adding sizes leaves behind.
fn rounded(mm2: f64) -> f64 {
    (mm2 * 1000.0).round() / 1000.0
}

impl fmt::Display for Size {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Awg(awg) => write!(f, "{} AWG", awg.round() + 0.0),
            Self::Mm2(mm2) => write!(f, "{} mm²", rounded(*mm2)),
        }
    }
}

/// `22`, or `2/0` for the sizes above 1/0.
fn gauge(text: &str) -> Option<f64> {
    let text = text.trim();
    match text.strip_suffix("/0") {
        Some(zeros) => Some(1.0 - zeros.parse::<f64>().ok()?),
        None => text.parse().ok(),
    }
}

/// The ends of a part's range, as the catalog gives them: in gauges, then in mm².
fn ends(facts: &HarnessFacts) -> [[Option<Size>; 2]; 2] {
    let awg = |text: &Option<String>| text.as_deref().and_then(gauge).map(Size::Awg);
    [
        [awg(&facts.gauge_min_awg), awg(&facts.gauge_max_awg)],
        [facts.area_min_mm2, facts.area_max_mm2].map(|mm2| mm2.map(Size::Mm2)),
    ]
}

/// The one size a wire part is made in, when the catalog gives it.
pub fn only(facts: Option<&HarnessFacts>) -> Option<Size> {
    ends(facts?).into_iter().find_map(|[x, y]| {
        let one = x.or(y)?;
        (y.is_none_or(|y| y == one) && one.as_awg().is_finite()).then_some(one)
    })
}

/// The sizes a part takes. One given in both units takes what either allows.
#[derive(Clone, Copy)]
pub struct Range {
    thick: f64,
    thin: f64,
}

impl Range {
    pub fn of(facts: Option<&HarnessFacts>) -> Option<Self> {
        let [[x, y], [least, most]] = ends(facts?).map(|unit| unit.map(|s| s.map(Size::as_awg)));
        // One gauge alone is the only one; an area alone is the limit it is called.
        let gauges = x.or(y).map(|one| {
            let (x, y) = (x.unwrap_or(one), y.unwrap_or(one));
            (x.min(y), x.max(y))
        });
        // Where it says no area, its gauges are the limit.
        let open = gauges.unwrap_or((f64::NEG_INFINITY, f64::INFINITY));
        let areas = (least.is_some() || most.is_some())
            .then(|| (most.unwrap_or(open.0), least.unwrap_or(open.1)));
        let (thick, thin) = match (gauges, areas) {
            (Some(g), Some(a)) => (g.0.min(a.0), g.1.max(a.1)),
            (one, other) => one.or(other)?,
        };
        Some(Self { thick, thin })
    }

    pub fn too_thick(self, size: Size) -> bool {
        size.as_awg() < self.thick - SLACK_AWG
    }

    pub fn too_thin(self, size: Size) -> bool {
        size.as_awg() > self.thin + SLACK_AWG
    }

    pub fn takes(self, size: Size) -> bool {
        !self.too_thick(size) && !self.too_thin(size)
    }
}

/// Whether a part takes this size; None when its range is not known.
pub fn takes(facts: Option<&HarnessFacts>, size: Size) -> Option<bool> {
    Some(Range::of(facts)?.takes(size))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn metric_and_gauge_sizes_compare_by_area() {
        assert!((Size::Mm2(0.5).as_awg() - 20.15).abs() < 0.01);
        assert!((Size::Awg(20.0).area() - 0.518).abs() < 0.001);
        assert!((Size::Awg(20.0).bare_mm() - 0.812).abs() < 0.001);
    }

    #[test]
    fn several_keep_their_unit_while_they_share_it() {
        let sum =
            |sizes: &[Size]| Size::together(sizes.iter().copied().map(Some)).map(|s| s.to_string());
        assert_eq!(
            sum(&[Size::Mm2(0.1), Size::Mm2(0.2)]).as_deref(),
            Some("0.3 mm²")
        );
        assert_eq!(
            sum(&[Size::Awg(22.0), Size::Awg(22.0)]).as_deref(),
            Some("19 AWG")
        );
        assert_eq!(
            sum(&[Size::Mm2(0.5), Size::Awg(20.0)]).as_deref(),
            Some("17 AWG")
        );
        assert_eq!(sum(&[]), None);
        assert_eq!(
            Size::together([Some(Size::Mm2(0.5)), None].into_iter()),
            None
        );
    }

    #[test]
    fn an_area_alone_is_a_limit_and_open_on_the_other_side() {
        let part = |fields: serde_json::Value| -> HarnessFacts {
            serde_json::from_value(fields).expect("the facts read")
        };
        let most = part(serde_json::json!({ "role": "contact", "areaMaxMm2": 0.5 }));
        let sizes = [0.1, 0.5, 0.75].map(|a| takes(Some(&most), Size::Mm2(a)));
        assert_eq!(sizes, [Some(true), Some(true), Some(false)]);
        let least = part(serde_json::json!({ "role": "contact", "areaMinMm2": 0.5 }));
        let sizes = [0.1, 0.5, 6.0].map(|a| takes(Some(&least), Size::Mm2(a)));
        assert_eq!(sizes, [Some(false), Some(true), Some(true)]);
        let both = part(
            serde_json::json!({ "role": "contact", "gaugeMinAwg": "24", "gaugeMaxAwg": "20", "areaMaxMm2": 0.75 }),
        );
        let sizes = [32.0, 22.0, 18.0, 14.0].map(|g| takes(Some(&both), Size::Awg(g)));
        assert_eq!(sizes, [Some(false), Some(true), Some(true), Some(false)]);
    }

    #[test]
    fn a_range_in_either_unit_takes_sizes_in_both() {
        let facts = |fields: serde_json::Value| -> HarnessFacts {
            serde_json::from_value(fields).expect("the facts read")
        };
        let awg = facts(
            serde_json::json!({ "role": "contact", "gaugeMinAwg": "24", "gaugeMaxAwg": "20" }),
        );
        let metric =
            facts(serde_json::json!({ "role": "contact", "areaMinMm2": 0.2, "areaMaxMm2": 0.5 }));
        for part in [&awg, &metric] {
            assert_eq!(takes(Some(part), Size::Mm2(0.5)), Some(true));
            assert_eq!(takes(Some(part), Size::Awg(22.0)), Some(true));
            assert_eq!(takes(Some(part), Size::Mm2(0.75)), Some(false));
            assert_eq!(takes(Some(part), Size::Awg(28.0)), Some(false));
        }
        assert_eq!(
            takes(
                Some(&facts(serde_json::json!({ "role": "contact" }))),
                Size::Awg(22.0)
            ),
            None
        );
        let wire =
            facts(serde_json::json!({ "role": "wire", "areaMinMm2": 0.5, "areaMaxMm2": 0.5 }));
        assert_eq!(only(Some(&wire)), Some(Size::Mm2(0.5)));
        assert_eq!(only(Some(&metric)), None);
    }
}
