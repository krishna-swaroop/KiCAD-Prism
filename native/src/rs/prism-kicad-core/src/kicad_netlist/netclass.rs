//! KiCad's effective netclass name for a net, as `kicad-cli sch export
//! netlist` writes its `class` (ADR amendment S §2.1; KiCad
//! `NET_SETTINGS::GetEffectiveNetClass` and `makeEffectiveNetclass`).
//!
//! A net is in every class assigned to it (the `Netclass` fields of its
//! labels and flags, and the `.kicad_pro` `netclass_assignments`) and every
//! class whose pattern matches its name. A name the project does not define
//! is an implicit class with no parameters. The classes sort by priority
//! (lowest number first), then name, and the result is named after them
//! joined with `,`; `Default` is appended when it fills a parameter none of
//! them sets. No class at all is `Default`.

use super::KiCadNetlistBus;
use super::glob::{GlobPattern, GlobWorkBudget};
use crate::{
    ProjectNetClass, ProjectNetSettings, SchematicDesignBusGroup, SchematicDesignNet,
    SchematicScalarDesignNetlist, SourceBundleError,
};
use std::collections::{BTreeSet, HashMap};

pub(super) const DEFAULT_NETCLASS: &str = "Default";

/// KiCad's priority for a class whose entry has none (`NETCLASS::NETCLASS`).
const UNSET_PRIORITY: i64 = -1;
/// An implicit class sorts just before Default.
const IMPLICIT_PRIORITY: i64 = i32::MAX as i64 - 1;
const DEFAULT_PRIORITY: i64 = i32::MAX as i64;

pub(super) struct NetclassResolver<'a> {
    classes: HashMap<&'a str, &'a ProjectNetClass>,
    assignments: HashMap<&'a str, &'a [String]>,
    patterns: Vec<(GlobPattern, &'a str)>,
    default_tuning_profile: bool,
}

impl<'a> NetclassResolver<'a> {
    pub(super) fn new(settings: &'a ProjectNetSettings) -> Self {
        let classes: HashMap<&str, &ProjectNetClass> = settings
            .classes
            .iter()
            .filter(|class| !class.name.is_empty())
            .map(|class| (class.name.as_str(), class))
            .collect();
        let default_tuning_profile = classes
            .get(DEFAULT_NETCLASS)
            .is_some_and(|class| !class.tuning_profile.is_empty());
        Self {
            classes,
            assignments: settings
                .assignments
                .iter()
                .map(|(net, classes)| (net.as_str(), classes.as_slice()))
                .collect(),
            patterns: settings
                .patterns
                .iter()
                .filter(|pattern| !pattern.pattern.is_empty() && !pattern.netclass_name.is_empty())
                .map(|pattern| {
                    (
                        GlobPattern::compile(&pattern.pattern),
                        pattern.netclass_name.as_str(),
                    )
                })
                .collect(),
            default_tuning_profile,
        }
    }

    /// The classes assigned to or matching `net`, before resolution.
    pub(super) fn constituents(
        &self,
        net: &str,
        label_classes: &[String],
        work: &mut GlobWorkBudget,
    ) -> Result<BTreeSet<String>, SourceBundleError> {
        let mut names: BTreeSet<String> = label_classes.iter().cloned().collect();
        if let Some(assigned) = self.assignments.get(net) {
            names.extend(assigned.iter().filter(|name| !name.is_empty()).cloned());
        }
        for (pattern, class) in &self.patterns {
            if pattern.matches(net, work)? {
                names.insert((*class).to_owned());
            }
        }
        Ok(names)
    }

    /// The effective class name of a net in `names` (`constituents`).
    pub(super) fn name(&self, names: &BTreeSet<String>) -> String {
        if names.is_empty() {
            return DEFAULT_NETCLASS.to_owned();
        }
        let mut ordered: Vec<(i64, &str)> = names
            .iter()
            .map(|name| (self.priority(name), name.as_str()))
            .collect();
        ordered.sort_unstable();
        let mut joined: Vec<&str> = ordered.iter().map(|(_, name)| *name).collect();
        if !joined.contains(&DEFAULT_NETCLASS) && self.needs_default(&joined) {
            joined.push(DEFAULT_NETCLASS);
        }
        joined.join(",")
    }

    fn priority(&self, name: &str) -> i64 {
        if name == DEFAULT_NETCLASS {
            return self
                .classes
                .get(name)
                .and_then(|class| class.priority)
                .unwrap_or(DEFAULT_PRIORITY);
        }
        match self.classes.get(name) {
            Some(class) => class.priority.unwrap_or(UNSET_PRIORITY),
            None => IMPLICIT_PRIORITY,
        }
    }

    /// `NET_SETTINGS::addMissingDefaults`: whether a parameter Default
    /// supplies is set by none of `names`.
    fn needs_default(&self, names: &[&str]) -> bool {
        let defined: Vec<&ProjectNetClass> = names
            .iter()
            .filter_map(|name| self.classes.get(name).copied())
            .collect();
        let any = |get: fn(&ProjectNetClass) -> bool| defined.iter().any(|class| get(class));
        !(any(|c| c.clearance.is_some())
            && any(|c| c.track_width.is_some())
            && any(|c| c.via_diameter.is_some())
            && any(|c| c.via_drill.is_some())
            && any(|c| c.microvia_diameter.is_some())
            && any(|c| c.microvia_drill.is_some())
            && any(|c| c.diff_pair_width.is_some())
            && any(|c| c.diff_pair_gap.is_some())
            && any(|c| c.wire_width.is_some())
            && any(|c| c.bus_width.is_some())
            && (!self.default_tuning_profile || any(|c| !c.tuning_profile.is_empty())))
    }
}

/// A bus's class (amendment S §2.3): its own assignments and patterns, else
/// the class every member shares when that is not Default
/// (`GetEffectiveNetClass`'s bus rule). Empty for an unnamed bus.
pub(super) fn bus_class(own: String, own_is_default: bool, members: &[&str]) -> String {
    if !own_is_default {
        return own;
    }
    match members.split_first() {
        Some((first, rest))
            if *first != DEFAULT_NETCLASS && rest.iter().all(|class| class == first) =>
        {
            (*first).to_owned()
        }
        _ => own,
    }
}

/// Every design net's, pinless net's and bus's effective class. Without a
/// project every class is empty, as a2 had it.
pub(super) struct DesignClasses {
    pub(super) nets: Vec<String>,
    pub(super) pinless: Vec<String>,
    pub(super) buses: Vec<KiCadNetlistBus>,
}

pub(super) fn design_classes(
    design: &SchematicScalarDesignNetlist,
    settings: Option<&ProjectNetSettings>,
    max_work: usize,
) -> Result<DesignClasses, SourceBundleError> {
    let Some(settings) = settings else {
        let empty = |count: usize| vec![String::new(); count];
        return Ok(DesignClasses {
            nets: empty(design.nets.len()),
            pinless: empty(design.pinless_nets.len()),
            buses: design
                .bus_groups
                .iter()
                .map(|group| bus(group, String::new()))
                .collect(),
        });
    };
    let resolver = NetclassResolver::new(settings);
    let mut work = GlobWorkBudget::new(max_work);
    let mut resolve = |net: &SchematicDesignNet| -> Result<String, SourceBundleError> {
        let names = resolver.constituents(&net.name, &net.netclasses, &mut work)?;
        Ok(resolver.name(&names))
    };
    let nets = design
        .nets
        .iter()
        .map(&mut resolve)
        .collect::<Result<Vec<_>, _>>()?;
    let pinless = design
        .pinless_nets
        .iter()
        .map(&mut resolve)
        .collect::<Result<Vec<_>, _>>()?;
    let mut buses = Vec::with_capacity(design.bus_groups.len());
    for group in &design.bus_groups {
        let class = if group.name.is_empty() {
            String::new()
        } else {
            let names = resolver.constituents(&group.name, &group.netclasses, &mut work)?;
            let members: Vec<&str> = group
                .member_nets
                .iter()
                .map(|&net| nets[net].as_str())
                .collect();
            bus_class(resolver.name(&names), names.is_empty(), &members)
        };
        buses.push(bus(group, class));
    }
    Ok(DesignClasses {
        nets,
        pinless,
        buses,
    })
}

fn bus(group: &SchematicDesignBusGroup, net_class: String) -> KiCadNetlistBus {
    KiCadNetlistBus {
        sheet: group.legacy_address.clone(),
        bus_uuids: group.bus_uuids.clone(),
        name: group.name.clone(),
        net_class,
    }
}
