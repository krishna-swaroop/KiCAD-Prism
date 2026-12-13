use crate::{
    SchematicDriverPriority, SchematicGraphicalIds, SchematicOccurrenceConnectivityLimits,
    SchematicPoint, SchematicWireDriverKind,
};

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct SchematicDesignNetLimits {
    pub connectivity: SchematicOccurrenceConnectivityLimits,
    pub max_subgraphs: usize,
    pub max_indexed_coords: usize,
    pub max_union_work: usize,
    pub max_merge_keys: usize,
    pub max_design_bus_aliases: usize,
    pub max_bus_subgraphs: usize,
    pub max_bus_members: usize,
    pub max_bus_indexed_coords: usize,
    pub max_bus_mapping_work_bytes: usize,
    pub max_bus_member_union_work: usize,
    pub max_bus_overrides: usize,
    pub max_bus_override_refs: usize,
    pub max_bus_override_string_bytes: usize,
    pub max_sheet_pin_targets: usize,
    pub max_target_index_bytes: usize,
    pub max_hierarchy_bindings: usize,
    pub max_drivers_per_net: usize,
    pub max_nets: usize,
    pub max_net_members: usize,
    pub max_terminals: usize,
    pub max_name_bytes: usize,
    pub max_retained_string_bytes: usize,
    pub max_work_string_bytes: usize,
    pub max_merged_driver_bytes: usize,
}

impl Default for SchematicDesignNetLimits {
    fn default() -> Self {
        Self {
            connectivity: SchematicOccurrenceConnectivityLimits::default(),
            max_subgraphs: 16_000_000,
            max_indexed_coords: 32_000_000,
            max_union_work: 128_000_000,
            max_merge_keys: 16_000_000,
            max_design_bus_aliases: 1_000_000,
            max_bus_subgraphs: 8_000_000,
            max_bus_members: 16_000_000,
            max_bus_indexed_coords: 32_000_000,
            max_bus_mapping_work_bytes: 1024 * 1024 * 1024,
            max_bus_member_union_work: 128_000_000,
            max_bus_overrides: 8_000_000,
            max_bus_override_refs: 16_000_000,
            max_bus_override_string_bytes: 1024 * 1024 * 1024,
            max_sheet_pin_targets: 8_000_000,
            max_target_index_bytes: 1024 * 1024 * 1024,
            max_hierarchy_bindings: 8_000_000,
            max_drivers_per_net: 16_000_000,
            max_nets: 8_000_000,
            max_net_members: 16_000_000,
            max_terminals: 16_000_000,
            max_name_bytes: 512 * 1024 * 1024,
            max_retained_string_bytes: 1024 * 1024 * 1024,
            max_work_string_bytes: 1024 * 1024 * 1024,
            max_merged_driver_bytes: 1024 * 1024 * 1024,
        }
    }
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SchematicDesignNetMember {
    pub occurrence_index: usize,
    pub subgraph_index: usize,
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SchematicDesignNetTerminal {
    pub occurrence_index: usize,
    pub symbol_index: usize,
    pub designator: String,
    pub pin: String,
    pub pin_name: String,
    pub pin_type: String,
    pub sheet_path: String,
    pub source_pin_id: String,
    pub svg_id: String,
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SchematicDesignNetEndpoint {
    pub endpoint_id: String,
    pub role: String,
    pub element_id: String,
    pub object_id: String,
    pub name: String,
    pub source_sheet: String,
    pub connection_point: Option<SchematicPoint>,
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SchematicDesignNet {
    pub name: String,
    pub code: u64,
    pub driver_priority: SchematicDriverPriority,
    pub driver_kind: Option<SchematicWireDriverKind>,
    pub auto_named: bool,
    pub members: Vec<SchematicDesignNetMember>,
    pub terminals: Vec<SchematicDesignNetTerminal>,
    pub graphical: SchematicGraphicalIds,
    pub endpoints: Vec<SchematicDesignNetEndpoint>,
    /// Classes named by the `Netclass` fields of the net's labels and flags,
    /// and of any bus it is a member of; sorted, unique (amendment S).
    pub netclasses: Vec<String>,
    /// The same items as `graphical`, per sheet occurrence, in member order
    /// (amendment S): what lets a reused sheet's instances be told apart.
    pub occurrence_graphical: Vec<SchematicDesignOccurrenceGraphical>,
}

impl SchematicDesignNet {
    /// Bytes of every graphical id the net retains, its per-occurrence lists
    /// and their sheet paths included.
    pub fn graphical_bytes(&self) -> usize {
        let occurrences = self.occurrence_graphical.iter().flat_map(|entry| {
            entry
                .graphical
                .iter()
                .chain(std::iter::once(&entry.legacy_address))
        });
        self.graphical
            .iter()
            .chain(occurrences)
            .map(String::len)
            .sum()
    }
}

/// A net's items on one sheet occurrence.
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SchematicDesignOccurrenceGraphical {
    /// KiCad's KIID path of the occurrence (`/` for the root, `/<sheet>/…/`).
    pub legacy_address: String,
    pub graphical: SchematicGraphicalIds,
}

/// The bus connection one bus subgraph carries on one sheet occurrence
/// (amendment S §2.3).
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SchematicDesignBusGroup {
    pub legacy_address: String,
    /// The bus wires' uuids, in file order.
    pub bus_uuids: Vec<String>,
    /// The bus connection's name; empty for an unnamed bus.
    pub name: String,
    /// Classes named by `Netclass` fields of labels and flags on the bus.
    pub netclasses: Vec<String>,
    /// Its members' nets, as indices into `nets`, sorted, unique.
    pub member_nets: Vec<usize>,
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SchematicHierarchyNetBinding {
    pub parent_occurrence_index: usize,
    pub child_occurrence_index: usize,
    pub sheet_pin_name: String,
    pub sheet_pin_uuid: String,
    pub hierarchical_label_uuid: Option<String>,
    pub parent_subgraph_index: Option<usize>,
    pub child_subgraph_index: Option<usize>,
}

impl SchematicHierarchyNetBinding {
    pub fn is_resolved(&self) -> bool {
        self.parent_subgraph_index.is_some() && self.child_subgraph_index.is_some()
    }
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SchematicScalarDesignNetlist {
    pub nets: Vec<SchematicDesignNet>,
    /// Nets with wires but no symbol pin, which KiCad's netlist leaves out
    /// (amendment S §2.4); `terminals` is empty and `code` 0.
    pub pinless_nets: Vec<SchematicDesignNet>,
    pub bus_groups: Vec<SchematicDesignBusGroup>,
    pub hierarchy_bindings: Vec<SchematicHierarchyNetBinding>,
}
