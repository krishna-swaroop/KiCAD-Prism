//! `prism-gerber`: byte-level RS-274X Gerber & Excellon drill parser,
//! geometric diff engine, and streaming SVG renderer.

pub mod classify;
pub mod diff;
pub mod excellon;
pub mod gerber;
pub mod macro_expr;
pub mod package;
pub mod svg;
pub mod types;

pub use classify::{classify, display_names, is_drill_map, layer_colour, unique_ids};
pub use diff::{BoardDifferenceRegion, DifferenceRegion, diff_layer};
pub use excellon::parse_excellon;
pub use gerber::parse_gerber;
pub use package::{
    BoardOutline, CompareResult, ViewError, ViewResult, board_outline, compare_directories,
    compare_layers, read_layers, view_directory,
};
pub use svg::{
    BASE_COLOUR, COMPARE_COLOUR, RENDER_BACKGROUND, render_compare_svg, render_view_svg,
};
pub use types::{
    Aperture, ApertureShape, Bounds, FabricationLayer, GerberLayer, GerberOp, GerberParseError,
    LayerKind, MAX_REGION_MM, MacroPrimitive, OpKind, QPoint, QUANTUM_MM, REGION_MERGE_MM,
    RENDER_VERSION, Sweep, format_g6, quantise, round_dp, safe_name, svg_number,
};
