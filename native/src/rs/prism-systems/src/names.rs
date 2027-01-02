//! What a net's name says about it, for names that say it plainly.

use crate::text::short;
use std::collections::HashSet;

/// A net that supplies: ground, or a stated voltage.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Rail {
    Ground,
    Volts(f64),
}

/// Control words, each with the one it is counted as.
const CONTROLS: [(&str, &str); 21] = [
    ("EN", "enable"),
    ("ENABLE", "enable"),
    ("RST", "reset"),
    ("RESET", "reset"),
    ("FLT", "fault"),
    ("FAULT", "fault"),
    ("INT", "interrupt"),
    ("IRQ", "interrupt"),
    ("PG", "power good"),
    ("PGOOD", "power good"),
    ("PWRGD", "power good"),
    ("SHDN", "shutdown"),
    ("SHUTDOWN", "shutdown"),
    ("CS", "chip select"),
    ("WP", "write protect"),
    ("OE", "output enable"),
    ("ALERT", "alert"),
    ("WAKE", "wake"),
    ("KILL", "kill"),
    ("INH", "inhibit"),
    ("INHIBIT", "inhibit"),
];

/// Words that make a supply's name a signal about it: `12V_MON` is not at 12 V.
const ABOUT: [&str; 11] = [
    "MON", "MONITOR", "SENSE", "SNS", "SEN", "ADC", "TLM", "DIV", "FB", "CTRL", "OK",
];

fn words(name: &str) -> impl Iterator<Item = String> + '_ {
    name.split(|c: char| !c.is_ascii_alphanumeric())
        .filter(|w| !w.is_empty())
        .map(str::to_ascii_uppercase)
}

/// Whether a name starts with a minus sign: `-BATT` is the other pole of `+BATT`.
pub fn negative(name: &str) -> bool {
    name.starts_with('-') && name[1..].starts_with(|c: char| c.is_ascii_alphanumeric())
}

/// The control a name's words name, if any: `IN1_12V_EN` and `nEN2` are both an enable.
pub fn control(name: &str) -> Option<&'static str> {
    let find = |w: &str| {
        let w = w.trim_end_matches(|c: char| c.is_ascii_digit());
        CONTROLS.iter().find(|(word, _)| *word == w).map(|c| c.1)
    };
    words(name).find_map(|w| find(&w).or_else(|| find(w.strip_prefix('N')?)))
}

/// Whether a control's name marks it active-low: KiCad's overbar, a trailing `#` or `_N`, or a
/// leading `n`. `_N` with a `_P` beside it in `around` is half of a pair instead.
pub fn active_low(name: &str, around: &HashSet<&str>) -> bool {
    let lead = |w: &str| {
        let mut chars = w.chars();
        chars.next() == Some('n') && chars.next().is_some_and(|c| c.is_ascii_uppercase())
    };
    name.contains("~{")
        || name.ends_with('#')
        || name.split(|c: char| !c.is_ascii_alphanumeric()).any(lead)
        || words(name).any(|w| w == "NRST" || w == "NRESET")
        || (["_N", "_n", "-N"].iter().any(|s| name.ends_with(s)) && leg(name, around).is_none())
}

/// Which leg of a differential pair a name is, `true` for the positive one, when `around` has
/// the other leg.
pub fn leg(name: &str, around: &HashSet<&str>) -> Option<bool> {
    let last = name.chars().next_back()?;
    let (other, plus) = match last {
        'P' => ('N', true),
        'N' => ('P', false),
        'p' => ('n', true),
        'n' => ('p', false),
        '+' => ('-', true),
        '-' => ('+', false),
        'H' => ('L', true),
        'L' => ('H', false),
        _ => return None,
    };
    let stem = &name[..name.len() - last.len_utf8()];
    let sibling = format!("{stem}{other}");
    (!stem.is_empty() && around.contains(sibling.as_str())).then_some(plus)
}

/// A net's name as its words, for telling whether two boards mean the same signal.
pub struct Called(Vec<String>);

impl Called {
    /// None for a net with no name of its own: KiCad makes up `Net-(J8-Pad3)`.
    pub fn new(name: &str) -> Option<Self> {
        if name.starts_with("Net-(") {
            return None;
        }
        let mut all: Vec<String> = words(name).collect();
        if negative(name)
            && let Some(first) = all.first_mut()
        {
            first.insert(0, '-');
        }
        match name.chars().next_back() {
            Some('+') => all.push("P".to_owned()),
            Some('-') => all.push("N".to_owned()),
            _ => {}
        }
        (!all.is_empty()).then_some(Self(all))
    }

    /// Its last word.
    pub fn end(&self) -> &str {
        self.0.last().map_or("", String::as_str)
    }

    /// One is the other with a board's prefix: `IN1_JTAG_TMS` and `JTAG_TMS`.
    pub fn agrees(&self, other: &Self) -> bool {
        self.0.ends_with(&other.0) || other.0.ends_with(&self.0)
    }

    /// The same but for direction or polarity: each board may name `TX` from its own side, and a
    /// swapped pair is a finding of its own.
    pub fn mirrors(&self, other: &Self) -> bool {
        let turned = |way: &dyn Fn(&str) -> Option<String>, last: bool| {
            let from = if last { self.0.len() - 1 } else { 0 };
            let mut all = self.0.clone();
            for word in &mut all[from..] {
                if let Some(new) = way(word) {
                    *word = new;
                }
            }
            Self(all)
        };
        let direction = |w: &str| match w.split_at_checked(2)? {
            ("TX", rest) => Some(format!("RX{rest}")),
            ("RX", rest) => Some(format!("TX{rest}")),
            _ => None,
        };
        let polarity = |w: &str| {
            let last = w.chars().next_back()?;
            let new = match last {
                'P' => 'N',
                'N' => 'P',
                'H' => 'L',
                'L' => 'H',
                _ => return None,
            };
            Some(format!("{}{new}", &w[..w.len() - 1]))
        };
        turned(&direction, false).agrees(other) || turned(&polarity, true).agrees(other)
    }
}

/// Whether two boards' names for one net say the same: the name but for a prefix, or both ground.
/// A net KiCad named says nothing either way.
pub fn same_name(a: &str, b: &str) -> bool {
    let (a, b) = (short(a), short(b));
    let ground = |n: &str| rail(n) == Some(Rail::Ground);
    match (Called::new(a), Called::new(b)) {
        (Some(x), Some(y)) => a == b || x.agrees(&y) || (ground(a) && ground(b)),
        _ => true,
    }
}

/// Whether a name is about something else's level: `12V_SENSE`, `VBUS_MON`.
pub fn about(name: &str) -> bool {
    words(name).any(|w| ABOUT.contains(&w.as_str()))
}

/// The supply a name states: `GND`, `+5V`, `VDD_1V8`, `3.3V`, `-12V`. A name about a supply
/// (`12V_EN`, `5V_MON`) is none.
pub fn rail(name: &str) -> Option<Rail> {
    if control(name).is_some() || about(name) {
        return None;
    }
    let ground = |w: &str| {
        let w = w.trim_end_matches(|c: char| c.is_ascii_digit());
        w.starts_with("GND")
            || w.ends_with("GND")
            || w.starts_with("VSS")
            || w == "RTN"
            || w == "RETURN"
    };
    if words(name).any(|w| ground(&w)) {
        return Some(Rail::Ground);
    }
    let volts = name
        .split(|c: char| !(c.is_ascii_alphanumeric() || c == '.' || c == '+' || c == '-'))
        .find_map(volts)?;
    Some(if volts == 0.0 {
        Rail::Ground
    } else {
        Rail::Volts(volts)
    })
}

/// `3V3`, `+5V`, `-12V`, `3.3V`; also after a hyphen, as in `VDD-1V8`, where it is no sign.
fn volts(word: &str) -> Option<f64> {
    let (sign, rest) = match word.strip_prefix('-') {
        Some(rest) => (-1.0, rest),
        None => (1.0, word),
    };
    rest.split(['-', '+']).find_map(|w| {
        let w = w.to_ascii_uppercase();
        let (whole, part) = w.split_once('V')?;
        let digits = |s: &str| s.chars().all(|c| c.is_ascii_digit());
        let number = if part.is_empty() {
            whole.to_owned()
        } else if digits(part) && digits(whole) {
            format!("{whole}.{part}")
        } else {
            return None;
        };
        whole
            .starts_with(|c: char| c.is_ascii_digit())
            .then(|| number.parse::<f64>().ok())?
            .map(|v| sign * v)
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_name_states_its_supply_or_nothing() {
        let volts = |v| Some(Rail::Volts(v));
        for (name, want) in [
            ("+5V", volts(5.0)),
            ("PWR_3V3_Main", volts(3.3)),
            ("VDD-1V8", volts(1.8)),
            ("-12V", volts(-12.0)),
            ("3.3V", volts(3.3)),
            ("28V_BUS", volts(28.0)),
            ("GND", Some(Rail::Ground)),
            ("PGND_2", Some(Rail::Ground)),
            ("GNDPWR_Return", Some(Rail::Ground)),
            ("0V", Some(Rail::Ground)),
            ("12V_EN", None),
            ("5V_MON", None),
            ("GND_SENSE", None),
            ("CAN_H", None),
            ("V2", None),
            ("REV1V", None),
        ] {
            assert_eq!(rail(name), want, "{name}");
        }
    }

    #[test]
    fn a_trailing_n_is_active_low_only_without_its_pair() {
        let around: HashSet<&str> = ["CLK_P", "CLK_N", "RST_N", "~{EN}", "CANH", "CANL"].into();
        assert!(active_low("RST_N", &around));
        assert!(active_low("SW_~{FLT}", &around));
        assert!(active_low("nRESET", &around));
        assert!(active_low("INT#", &around));
        assert!(!active_low("CLK_N", &around));
        assert!(!active_low("12V_EN", &around));
        assert_eq!(leg("CLK_N", &around), Some(false));
        assert_eq!(leg("CANH", &around), Some(true));
        assert_eq!(leg("RST_N", &around), None);
        assert_eq!(control("IN1_12V_EN2"), Some("enable"));
        assert_eq!(control("nRESET"), Some("reset"));
        assert_eq!(control("LINK_INTEGRITY"), None);
    }

    #[test]
    fn the_two_poles_of_a_supply_are_not_one_name() {
        assert!(!same_name("+BATT", "-BATT"));
        assert!(!same_name("-BATT", "BATT"));
        assert!(same_name("+BATT", "BATT"));
        assert!(same_name("/PSU/-BATT", "-BATT"));
    }
}
