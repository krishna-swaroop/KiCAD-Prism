//! Colours: grey for ground, a hue per listed net, and one per layer.

use super::request::{ColorBy, Theme, View};
use crate::board::Board;
use crate::board::meta::Role;
use sha2::{Digest, Sha256};
use std::collections::BTreeMap;

/// Hues of the copper layers, from the front down; they repeat after eight.
const LAYER_HUES: [f64; 8] = [4.0, 48.0, 140.0, 285.0, 28.0, 175.0, 325.0, 90.0];
const BACK_HUE: f64 = 212.0;
/// Two listed nets closer than this in hue are told apart by a step.
const LEAST_HUE_STEP: f64 = 14.0;
const GOLDEN_ANGLE: f64 = 137.508;

/// An RGB colour.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Color(pub [u8; 3]);

impl Color {
    /// `#rrggbb`.
    #[must_use]
    pub fn hex(self) -> String {
        let [r, g, b] = self.0;
        format!("#{r:02x}{g:02x}{b:02x}")
    }

    /// This colour moved `amount` (0 to 1) towards `other`.
    #[must_use]
    pub fn toward(self, other: Self, amount: f64) -> Self {
        let mix = |i: usize| {
            let (a, b) = (f64::from(self.0[i]), f64::from(other.0[i]));
            (a + (b - a) * amount).round() as u8
        };
        Self([mix(0), mix(1), mix(2)])
    }

    fn hsl(hue: f64, saturation: f64, lightness: f64) -> Self {
        let chroma = (1.0 - (2.0 * lightness - 1.0).abs()) * saturation;
        let channel = |shift: f64| {
            let k = (shift + hue / 30.0) % 12.0;
            let level = lightness - chroma / 2.0 * (k - 3.0).min(9.0 - k).clamp(-1.0, 1.0);
            (level * 255.0).round() as u8
        };
        Self([channel(0.0), channel(8.0), channel(4.0)])
    }
}

/// The fixed colours of a theme.
pub struct Theming {
    pub background: Color,
    pub ground: Color,
    pub ink: Color,
    pub outline: Color,
    pub mark: Color,
    lightness: f64,
}

impl Theming {
    #[must_use]
    pub fn of(theme: Theme) -> Self {
        match theme {
            Theme::Dark => Self {
                background: Color([0x12, 0x15, 0x1a]),
                ground: Color([0x80, 0x86, 0x8f]),
                ink: Color([0xf2, 0xf4, 0xf7]),
                outline: Color([0xd8, 0xc8, 0x5a]),
                mark: Color([0xff, 0x3d, 0xd8]),
                lightness: 0.6,
            },
            Theme::Light => Self {
                background: Color([0xff, 0xff, 0xff]),
                ground: Color([0x8c, 0x92, 0x9a]),
                ink: Color([0x15, 0x18, 0x1d]),
                outline: Color([0x6b, 0x5e, 0x10]),
                mark: Color([0xc4, 0x00, 0x9a]),
                lightness: 0.42,
            },
        }
    }
}

fn hue_of(key: &str) -> f64 {
    let digest = Sha256::digest(key.as_bytes());
    let number = u32::from_be_bytes([digest[0], digest[1], digest[2], digest[3]]);
    f64::from(number) / (f64::from(u32::MAX) + 1.0) * 360.0
}

fn apart(a: f64, b: f64) -> f64 {
    let difference = (a - b).abs() % 360.0;
    difference.min(360.0 - difference)
}

/// A hue per key: its hash, stepped on only where another key of the same
/// picture already sits beside it.
fn hues<'a>(keys: impl Iterator<Item = &'a str>) -> BTreeMap<String, f64> {
    let mut taken: BTreeMap<String, f64> = BTreeMap::new();
    for key in keys {
        let first = hue_of(key);
        let free = (0..12)
            .map(|step| (first + GOLDEN_ANGLE * f64::from(step)) % 360.0)
            .find(|hue| {
                taken
                    .values()
                    .all(|other| apart(*hue, *other) >= LEAST_HUE_STEP)
            });
        taken.insert(key.to_owned(), free.unwrap_or(first));
    }
    taken
}

/// What colour a net has on a layer, and whether it is one of the others.
pub struct Palette {
    pub theme: Theming,
    mode: ColorBy,
    keyed: BTreeMap<String, f64>,
    any_listed: bool,
}

/// How one net is painted on one layer.
#[derive(Clone, Copy, Debug)]
pub struct Paint {
    pub color: Color,
    /// Neither listed nor ground: drawn faded, in its layer's colour.
    pub other: bool,
}

impl Palette {
    #[must_use]
    pub fn new(board: &Board, view: &View, mode: ColorBy, theme: Theme) -> Self {
        let keyed = match mode {
            ColorBy::Net => hues(view.listed.iter().map(|n| board.net_name(*n))),
            ColorBy::NetClass => {
                let mut classes: Vec<&str> = board.nets.iter().map(|n| n.class.as_str()).collect();
                classes.sort_unstable();
                classes.dedup();
                hues(classes.into_iter())
            }
            ColorBy::Layer => BTreeMap::new(),
        };
        Self {
            theme: Theming::of(theme),
            mode,
            keyed,
            any_listed: !view.listed.is_empty(),
        }
    }

    /// The colour of conductor `slice` of `count`.
    #[must_use]
    pub fn layer(&self, slice: usize, count: usize) -> Color {
        let hue = if slice > 0 && slice + 1 == count {
            BACK_HUE
        } else {
            LAYER_HUES[slice % LAYER_HUES.len()]
        };
        Color::hsl(hue, 0.62, self.theme.lightness)
    }

    fn keyed(&self, key: &str) -> Color {
        let hue = self.keyed.get(key).copied().unwrap_or_else(|| hue_of(key));
        Color::hsl(hue, 0.78, self.theme.lightness)
    }

    /// How `net` is painted on `slice`.
    #[must_use]
    pub fn paint(&self, board: &Board, view: &View, net: usize, slice: usize) -> Paint {
        let count = board.conductors.len();
        let listed = view.listed.contains(&net);
        let ground = board.nets[net].role == Role::Ground;
        let other = self.any_listed && !listed && !ground;
        let color = match self.mode {
            _ if ground && !listed && self.mode != ColorBy::Layer => self.theme.ground,
            ColorBy::Net if other || net == 0 => self.layer(slice, count),
            ColorBy::Net => self.keyed(board.net_name(net)),
            ColorBy::Layer => self.layer(slice, count),
            ColorBy::NetClass => self.keyed(&board.nets[net].class),
        };
        Paint { color, other }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hsl_covers_the_primaries() {
        assert_eq!(Color::hsl(0.0, 1.0, 0.5).hex(), "#ff0000");
        assert_eq!(Color::hsl(120.0, 1.0, 0.5).hex(), "#00ff00");
        assert_eq!(Color::hsl(240.0, 1.0, 0.5).hex(), "#0000ff");
    }

    #[test]
    fn hues_are_stable_and_apart() {
        let names: Vec<String> = (0..12).map(|i| format!("NET{i}")).collect();
        let first = hues(names.iter().map(String::as_str));
        assert_eq!(first, hues(names.iter().map(String::as_str)));
        let values: Vec<f64> = first.values().copied().collect();
        for (i, a) in values.iter().enumerate() {
            assert!(
                values[i + 1..]
                    .iter()
                    .all(|b| apart(*a, *b) >= LEAST_HUE_STEP)
            );
        }
        // A net alone in its picture keeps its own hue.
        assert_eq!(hues(["NET3"].into_iter())["NET3"], hue_of("NET3"));
    }
}
