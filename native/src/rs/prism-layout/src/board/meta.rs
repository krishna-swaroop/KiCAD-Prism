//! The projections a query reads beside the materialization: the semantic
//! index (pins, values, net roles), placements (DNP, position), route
//! metrics, stackup presence and the project's KiCad tuning profiles.

use serde::Deserialize;
use std::collections::{BTreeMap, BTreeSet};

/// One component of the semantic index.
#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct IndexComponent {
    pub reference: String,
    pub value: String,
    pub fields: BTreeMap<String, String>,
}

/// One schematic terminal.
#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Terminal {
    pub reference: String,
    pub pin: String,
    pub pin_name: Option<String>,
    pub pin_type: Option<String>,
    pub net_name: Option<String>,
}

/// The parts of `projections/semantic-index.json` a query reads.
#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct SemanticIndex {
    pub design_key: Option<String>,
    pub components: Vec<IndexComponent>,
    pub terminals: Vec<Terminal>,
}

/// One footprint of `projections/placements.json`.
#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Placement {
    pub reference: String,
    pub dnp: bool,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Placements {
    pub footprints: Vec<Placement>,
}

/// One net of `projections/route-metrics.json`.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct NetMetrics {
    pub net_name: String,
    pub route_length_nm: u64,
    pub via_count: u64,
}

#[derive(Debug, Default, Deserialize)]
#[serde(default)]
pub struct RouteMetrics {
    pub nets: Vec<NetMetrics>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(default)]
pub struct Stackup {
    pub present: bool,
}

/// One signal layer of a tuning profile; `delay` is in attoseconds per mm.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default)]
pub struct ProfileLayer {
    pub signal_layer: String,
    pub top_reference_layer: String,
    pub bottom_reference_layer: String,
    pub delay: f64,
}

/// A via delay override; `delay` is in attoseconds.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default)]
pub struct ViaOverride {
    pub signal_layer_from: String,
    pub signal_layer_to: String,
    pub via_layer_from: String,
    pub via_layer_to: String,
    pub delay: f64,
}

/// A KiCad 10 tuning profile; `via_prop_delay` is in attoseconds per mm.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default)]
pub struct TuningProfile {
    pub profile_name: String,
    pub enable_time_domain_tuning: bool,
    pub layer_entries: Vec<ProfileLayer>,
    pub via_prop_delay: f64,
    pub via_overrides: Vec<ViaOverride>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(default)]
struct ProfileTable {
    tuning_profiles_impedance_geometric: Vec<TuningProfile>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(default)]
struct ProjectClass {
    name: String,
    tuning_profile: Option<String>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(default)]
struct ProjectNetSettings {
    classes: Vec<ProjectClass>,
}

/// The `.kicad_pro` parts delay needs.
#[derive(Debug, Default, Deserialize)]
#[serde(default)]
pub struct Project {
    net_settings: Option<ProjectNetSettings>,
    tuning_profiles: Option<ProfileTable>,
}

impl Project {
    /// The tuning profile of a net class list such as `"DDR,Default"`: the
    /// first listed class that names one.
    #[must_use]
    pub fn profile_for(&self, net_class: &str) -> Option<&TuningProfile> {
        let classes = &self.net_settings.as_ref()?.classes;
        let profiles = &self
            .tuning_profiles
            .as_ref()?
            .tuning_profiles_impedance_geometric;
        net_class.split(',').find_map(|name| {
            let wanted = classes
                .iter()
                .find(|c| c.name == name)?
                .tuning_profile
                .as_deref()?;
            profiles
                .iter()
                .find(|p| !wanted.is_empty() && p.profile_name == wanted)
        })
    }
}

/// How a net is used, from pin types alone (never from its name).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Role {
    Ground,
    Power,
    Signal,
}

impl Role {
    /// The output spelling.
    #[must_use]
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Ground => "ground",
            Self::Power => "power",
            Self::Signal => "signal",
        }
    }
}

/// The rule [`net_roles`] applies, reported with results that depend on it.
pub const ROLE_RULE: &str = "power: a net with a POWER_IN or POWER_OUT pin. ground: a power net with no POWER_OUT pin that is the larger side of at least two two-pin bridges to other power nets and never the smaller side (else the largest power net without POWER_OUT). Net names are never read.";

/// Roles of the nets named by the terminals.
#[must_use]
pub fn net_roles(index: &SemanticIndex) -> BTreeMap<String, Role> {
    let mut size: BTreeMap<&str, usize> = BTreeMap::new();
    let mut power = BTreeSet::new();
    let mut driven = BTreeSet::new();
    let mut parts: BTreeMap<&str, Vec<&str>> = BTreeMap::new();
    for terminal in &index.terminals {
        let Some(net) = terminal.net_name.as_deref() else {
            continue;
        };
        *size.entry(net).or_default() += 1;
        match terminal.pin_type.as_deref() {
            Some("POWER_IN") => {
                power.insert(net);
            }
            Some("POWER_OUT") => {
                power.insert(net);
                driven.insert(net);
            }
            _ => {}
        }
        parts.entry(&terminal.reference).or_default().push(net);
    }
    let ground = ground_nets(&size, &power, &driven, &parts);
    size.keys()
        .map(|net| {
            let role = if ground.contains(net) {
                Role::Ground
            } else if power.contains(net) && size[net] > 1 {
                Role::Power
            } else {
                Role::Signal
            };
            ((*net).to_owned(), role)
        })
        .collect()
}

fn ground_nets<'a>(
    size: &BTreeMap<&'a str, usize>,
    power: &BTreeSet<&'a str>,
    driven: &BTreeSet<&'a str>,
    parts: &BTreeMap<&str, Vec<&'a str>>,
) -> BTreeSet<&'a str> {
    let mut wins: BTreeMap<&str, usize> = BTreeMap::new();
    let mut losses = BTreeSet::new();
    for nets in parts.values() {
        let [a, b] = nets.as_slice() else {
            continue;
        };
        if a == b || !power.contains(a) || !power.contains(b) {
            continue;
        }
        let (larger, smaller) = if size[a] >= size[b] {
            (*a, *b)
        } else {
            (*b, *a)
        };
        *wins.entry(larger).or_default() += 1;
        losses.insert(smaller);
    }
    let mut ground: BTreeSet<&str> = wins
        .iter()
        .filter(|(net, count)| **count >= 2 && !losses.contains(*net) && !driven.contains(*net))
        .map(|(net, _)| *net)
        .collect();
    if ground.is_empty() {
        let largest = power
            .iter()
            .filter(|net| !driven.contains(*net) && size[*net] > 2)
            .max_by_key(|net| size[*net]);
        ground.extend(largest.copied());
    }
    ground
}

#[cfg(test)]
mod tests {
    use super::*;

    fn terminal(reference: &str, net: &str, kind: &str) -> Terminal {
        Terminal {
            reference: reference.into(),
            pin: "1".into(),
            pin_type: Some(kind.into()),
            net_name: Some(net.into()),
            ..Terminal::default()
        }
    }

    #[test]
    fn ground_is_the_common_return_and_names_are_not_read() {
        let mut index = SemanticIndex::default();
        let t = &mut index.terminals;
        t.push(terminal("U1", "n0", "POWER_IN"));
        t.push(terminal("U1", "n1", "POWER_IN"));
        t.push(terminal("U2", "n2", "POWER_OUT"));
        for part in ["C1", "C2"] {
            t.push(terminal(part, "n0", "PASSIVE"));
            t.push(terminal(part, "n1", "PASSIVE"));
        }
        t.push(terminal("C3", "n0", "PASSIVE"));
        t.push(terminal("C3", "n2", "PASSIVE"));
        t.push(terminal("R1", "sig", "PASSIVE"));
        let roles = net_roles(&index);
        assert_eq!(roles["n0"], Role::Ground);
        assert_eq!(roles["n2"], Role::Power);
        assert_eq!(roles["sig"], Role::Signal);
    }

    #[test]
    fn a_net_class_list_finds_its_tuning_profile() {
        let project: Project = serde_json::from_str(
            r#"{"net_settings":{"classes":[{"name":"DDR","tuning_profile":"p"},{"name":"Default"}]},
                "tuning_profiles":{"tuning_profiles_impedance_geometric":[{"profile_name":"p","via_prop_delay":7000000}]}}"#,
        )
        .unwrap();
        assert!(project.profile_for("DDR,Default").is_some());
        assert!(project.profile_for("Default").is_none());
    }
}
