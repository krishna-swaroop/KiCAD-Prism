//! Resolved native KiCad netlist model and bounded version-E writer.

mod build;
mod emit;
mod glob;
mod json;
mod merge;
mod netclass;
mod resource;
mod types;
mod variables;

pub use build::build_kicad_netlist;
pub(crate) use build::{build_kicad_netlist_from_scalar, netlist_design_limits};
pub use emit::emit_kicad_netlist;
pub use json::{KiCadNetlistJsonMetadata, build_kicad_netlist_json};
pub use types::{
    KiCadDesignSheet, KiCadLibPart, KiCadLibPartPin, KiCadNet, KiCadNetClass, KiCadNetlist,
    KiCadNetlistBus, KiCadNetlistComponent, KiCadNetlistComponentUnit, KiCadNetlistEndpoint,
    KiCadNetlistGraphicalIds, KiCadNetlistLimits, KiCadNetlistOccurrenceGraphical,
    KiCadNetlistTerminal,
};
