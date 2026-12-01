//! What ADR amendment S adds to a design net: the classes its labels and
//! flags name, its items per sheet occurrence, the nets KiCad's netlist
//! leaves out for having no pin, and each bus connection's class inputs.

use super::{DesignBuilder, append_unique};
use crate::{SchematicDesignBusGroup, SchematicDesignNet, SchematicDesignOccurrenceGraphical};
use crate::{SchematicGraphicalIds, SourceBundleError};
use std::collections::{BTreeSet, HashMap};

impl DesignBuilder<'_> {
    /// The classes the group's subgraphs name, sorted and unique.
    pub(super) fn group_netclasses(&self, group: &[usize]) -> Vec<String> {
        let mut classes = BTreeSet::new();
        for &flat_index in group {
            let (occurrence, subgraph_index) = self.flat[flat_index];
            let subgraph = &self.compiled[occurrence].subgraphs[subgraph_index];
            classes.extend(subgraph.netclasses.iter().cloned());
        }
        classes.into_iter().collect()
    }

    /// The group's items per occurrence, in member order, one entry per
    /// occurrence.
    pub(super) fn occurrence_graphical(
        &mut self,
        group: &[usize],
    ) -> Result<Vec<SchematicDesignOccurrenceGraphical>, SourceBundleError> {
        let mut out: Vec<SchematicDesignOccurrenceGraphical> = Vec::new();
        let mut by_occurrence = HashMap::<usize, usize>::new();
        for &flat_index in group {
            let (occurrence, subgraph_index) = self.flat[flat_index];
            let slot = *by_occurrence.entry(occurrence).or_insert_with(|| {
                out.push(SchematicDesignOccurrenceGraphical {
                    legacy_address: self.compiled[occurrence].legacy_address.clone(),
                    graphical: SchematicGraphicalIds::default(),
                });
                out.len() - 1
            });
            let source = &self.compiled[occurrence].subgraphs[subgraph_index].graphical;
            append_graphical(&mut out[slot].graphical, source);
        }
        let bytes = out
            .iter()
            .flat_map(|entry| entry.graphical.iter().chain([&entry.legacy_address]))
            .try_fold(0_usize, |total, value| total.checked_add(value.len()))
            .ok_or_else(|| self.limit_error("design graphical output bytes overflow"))?;
        self.retain_output_bytes(bytes)?;
        Ok(out)
    }

    /// Whether a group with no pin is a net KiCad still colours: one with a
    /// wire. A group of bus points alone is a bus, not a net.
    pub(super) fn group_has_wires(&self, group: &[usize]) -> bool {
        group.iter().any(|&flat_index| {
            let (occurrence, subgraph_index) = self.flat[flat_index];
            !self.compiled[occurrence].subgraphs[subgraph_index]
                .graphical
                .wires
                .is_empty()
        })
    }

    /// A pinless group as a net with no terminals.
    pub(super) fn pinless_net(
        &mut self,
        name: String,
        group: &[usize],
    ) -> Result<SchematicDesignNet, SourceBundleError> {
        self.retain_output_bytes(name.len())?;
        let graphical = self.materialize_graphical(group)?;
        let occurrence_graphical = self.occurrence_graphical(group)?;
        let netclasses = self.group_netclasses(group);
        let first = self.flat[group[0]];
        let subgraph = &self.compiled[first.0].subgraphs[first.1];
        Ok(SchematicDesignNet {
            name,
            code: 0,
            driver_priority: subgraph.chosen_priority,
            driver_kind: subgraph.chosen_kind,
            auto_named: false,
            members: Vec::new(),
            terminals: Vec::new(),
            graphical,
            endpoints: Vec::new(),
            netclasses,
            occurrence_graphical,
        })
    }

    /// One entry per bus subgraph per occurrence that has bus wires: its
    /// wires, name, the classes on its points, and its members' nets.
    /// `net_of_flat` maps a flat subgraph index to its net in `nets`.
    pub(super) fn bus_groups(
        &self,
        net_of_flat: &HashMap<usize, usize>,
    ) -> Vec<SchematicDesignBusGroup> {
        let mut out = Vec::new();
        for (occurrence_index, compiled) in self.compiled.iter().enumerate() {
            let Some(definition) = self.index.definition(&compiled.source_path) else {
                continue;
            };
            let mut groups = HashMap::<usize, usize>::new();
            for bus in &definition.buses {
                let Some(&bus_index) = bus
                    .points
                    .first()
                    .and_then(|point| compiled.bus_coord_to_subgraph.get(point))
                else {
                    continue;
                };
                let slot = *groups.entry(bus_index).or_insert_with(|| {
                    out.push(self.bus_group(occurrence_index, bus_index, net_of_flat));
                    out.len() - 1
                });
                out[slot].bus_uuids.push(bus.uuid.clone());
            }
        }
        out
    }

    fn bus_group(
        &self,
        occurrence_index: usize,
        bus_index: usize,
        net_of_flat: &HashMap<usize, usize>,
    ) -> SchematicDesignBusGroup {
        let compiled = &self.compiled[occurrence_index];
        let bus = &compiled.bus_subgraphs[bus_index];
        // Labels and flags on a bus join the wire subgraph of its points.
        let mut netclasses = BTreeSet::new();
        for point in &bus.coords {
            if let Some(&subgraph) = compiled.coord_to_subgraph.get(point) {
                netclasses.extend(compiled.subgraphs[subgraph].netclasses.iter().cloned());
            }
        }
        let offset = self.offsets[occurrence_index];
        let member_nets: BTreeSet<usize> = compiled
            .bus_member_wire_subgraphs
            .get(bus_index)
            .into_iter()
            .flatten()
            .flatten()
            .filter_map(|subgraph| net_of_flat.get(&(offset + subgraph)).copied())
            .collect();
        SchematicDesignBusGroup {
            legacy_address: compiled.legacy_address.clone(),
            bus_uuids: Vec::new(),
            name: bus.chosen_name.clone(),
            netclasses: netclasses.into_iter().collect(),
            member_nets: member_nets.into_iter().collect(),
        }
    }
}

pub(super) fn append_graphical(target: &mut SchematicGraphicalIds, source: &SchematicGraphicalIds) {
    append_unique(&mut target.wires, &source.wires);
    append_unique(&mut target.junctions, &source.junctions);
    append_unique(&mut target.labels, &source.labels);
    append_unique(&mut target.power_ports, &source.power_ports);
    append_unique(&mut target.ports, &source.ports);
    append_unique(&mut target.sheet_entries, &source.sheet_entries);
    append_unique(&mut target.bus_entries, &source.bus_entries);
    append_unique(&mut target.flags, &source.flags);
}

/// KiCad appends a bus's classes to each of its members
/// (`CONNECTION_GRAPH::checkNetclassDrivers`).
pub(super) fn propagate_bus_netclasses(
    nets: &mut [SchematicDesignNet],
    bus_groups: &[SchematicDesignBusGroup],
) {
    for group in bus_groups
        .iter()
        .filter(|group| !group.netclasses.is_empty())
    {
        for &net in &group.member_nets {
            let classes = &mut nets[net].netclasses;
            let mut merged: BTreeSet<String> = classes.drain(..).collect();
            merged.extend(group.netclasses.iter().cloned());
            *classes = merged.into_iter().collect();
        }
    }
}
