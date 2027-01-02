//! Patch connectors: where harnesses plug into each other, and the way links take through them.
//!
//! A patch connector is the system's, not a harness's, because two harnesses share it. It has
//! one pinout: which pin of which link is on each of its pins, the same on both halves.

use crate::document::{Connection, Spot};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Clone, Copy, Debug, Default, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum PatchKind {
    /// Each side's harness ends in one half, and the halves mate.
    #[default]
    PlugSocket,
    /// A part of its own, pin 1 to pin 1; each side's harness mates it.
    FeedThrough,
}

#[derive(Clone, Copy, Debug, Default, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Mounting {
    #[default]
    Loose,
    Panel,
}

/// One of a patch connector's two halves.
#[derive(
    Clone, Copy, Debug, Default, Deserialize, Serialize, PartialEq, Eq, Hash, PartialOrd, Ord,
)]
#[serde(rename_all = "lowercase")]
pub enum Half {
    #[default]
    A,
    B,
}

impl Half {
    pub fn other(self) -> Self {
        match self {
            Self::A => Self::B,
            Self::B => Self::A,
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::A => "a",
            Self::B => "b",
        }
    }
}

/// The harness a patch connector was put in, as it was before.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Cut {
    pub harness: String,
    /// The harness made of what was beyond it.
    pub other: String,
    /// The items that went to the other harness, by the ids they had here.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub items: Vec<String>,
    /// The lengths known of the bundle and wires it cut, in mm. Their parts are only estimated.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub lengths: BTreeMap<String, f64>,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Patch {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub kind: PatchKind,
    #[serde(default)]
    pub mounting: Mounting,
    /// How many pins each half has, numbered from 1.
    pub pin_count: u32,
    /// The feed-through's own MPN; the halves' are on the harnesses' ends.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub part: Option<String>,
    /// What it was put in, so that taking it out gives that back.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub cut: Option<Cut>,
    /// Where half `a`'s harness plugs in, on the patch connector's shape.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub at: Option<Spot>,
    /// Pin → what is on it.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub pins: BTreeMap<String, Vec<PatchPin>>,
}

/// A pin of a link, by its number on the link's `a` connector.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub struct PatchPin {
    pub link: String,
    pub pin: String,
}

/// A patch connector on a link's way, from its `a` end to its `b` end.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub struct Through {
    pub patch: String,
    /// The half that faces the link's `a` end.
    #[serde(default)]
    pub half: Half,
}

/// A connector saver: a feed-through on a connector, that wears in its place.
#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub struct Saver {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub part: Option<String>,
}

/// The part of a link between two stops: patch connectors, or the link's own ends when absent.
#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq, Eq, Hash, PartialOrd, Ord)]
#[serde(deny_unknown_fields)]
pub struct Stretch {
    pub link: String,
    /// Where it starts; the link's `a` end when absent.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub from: Option<String>,
    /// Where it finishes; the link's `b` end when absent.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub to: Option<String>,
}

/// One end of a stretch: a connector of the system, or a half of a patch connector.
#[derive(Clone, Debug, PartialEq, Eq, Hash)]
pub(crate) enum Stop {
    Connector { occ: String, conn: String },
    Half { patch: String, half: Half },
}

impl Patch {
    /// Whether a pin number is one of its own.
    pub fn has(&self, pin: &str) -> bool {
        pin.parse::<u32>()
            .is_ok_and(|n| (1..=self.pin_count).contains(&n) && n.to_string() == pin)
    }

    /// Take everything of `link` off it.
    pub(crate) fn clear(&mut self, link: &str) {
        for list in self.pins.values_mut() {
            list.retain(|p| p.link != link);
        }
        self.pins.retain(|_, list| !list.is_empty());
    }
}

impl Connection {
    /// Where the stretch starts and finishes; None when the link does not go that way.
    pub(crate) fn stops(&self, stretch: &Stretch) -> Option<[Stop; 2]> {
        let at = |patch: &str| self.through.iter().position(|t| t.patch == patch);
        let (from, to) = (stretch.from.as_deref(), stretch.to.as_deref());
        let start = from.map_or(Some(None), |p| at(p).map(Some))?;
        let finish = to.map_or(Some(None), |p| at(p).map(Some))?;
        if start.zip(finish).is_some_and(|(s, f)| s >= f) {
            return None;
        }
        let own = |end: &crate::document::End| Stop::Connector {
            occ: end.occ.clone(),
            conn: end.conn.clone(),
        };
        let half = |i: usize, leaving: bool| {
            let t = &self.through[i];
            Stop::Half {
                patch: t.patch.clone(),
                half: if leaving { t.half.other() } else { t.half },
            }
        };
        Some([
            start.map_or_else(|| own(&self.a), |i| half(i, true)),
            finish.map_or_else(|| own(&self.b), |i| half(i, false)),
        ])
    }

    /// The stretches it takes through those of its patch connectors that `on` picks.
    pub(crate) fn way(&self, on: impl Fn(&Through) -> bool) -> Vec<Stretch> {
        let mut from = None;
        let mut found = Vec::new();
        for t in self.through.iter().filter(|t| on(t)) {
            found.push(Stretch {
                link: self.id.clone(),
                from: from.replace(t.patch.clone()),
                to: Some(t.patch.clone()),
            });
        }
        found.push(Stretch {
            link: self.id.clone(),
            from,
            to: None,
        });
        found
    }
}
