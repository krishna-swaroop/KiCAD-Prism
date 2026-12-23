//! Rust core for KiCad Monkey.
//!
//! The first implementation slice is the byte-oriented KiCad S-expression
//! reader/writer foundation. Higher-level typed source models and interchange
//! operations are layered on this crate after parser parity is established.

#![forbid(unsafe_code)]

/// Version of the Rust KiCad Monkey engine producing reusable core artifacts.
pub const ENGINE_VERSION: &str = env!("CARGO_PKG_VERSION");

pub mod barcode;
pub mod bare_board;
pub mod board_materialization;
pub mod board_plot_contract;
pub mod board_plotter_ir;
pub mod compiled_schematic_graph;
pub mod design_json;
pub mod document_metadata;
pub mod embedded_files;
mod embedded_resource;
mod fake_style;
pub mod font_outline;
pub mod footprint;
pub mod footprint_plot_contract;
mod footprint_plotter_text;
mod footprint_text;
pub mod kicad_netlist;
pub mod newstroke;
pub mod pcb;
pub mod pcb_authoring;
pub mod plot_document_contract;
mod plotter_contract;
pub mod plotter_ir;
pub mod plotter_text_cache;
pub mod plotter_types;
pub mod project;
pub mod schematic_bundle;
mod schematic_bundle_indexes;
mod schematic_bundle_limits;
pub mod schematic_bus;
pub mod schematic_bus_connectivity;
pub mod schematic_connectivity;
pub mod schematic_design;
mod schematic_effective;
#[cfg(feature = "embedded-resource-zstd")]
pub mod schematic_embedded;
pub mod schematic_netlist;
mod schematic_page_plot;
pub mod schematic_plot_contract;
mod schematic_plot_projector;
pub mod schematic_plotter_ir;
mod schematic_project;
pub mod sheet_file;
pub use schematic_project::{ProjectTopLevelSheet, project_top_level_sheets};
mod schematic_segment_index;
mod schematic_source;
mod schematic_terminals;
pub mod sexpr;
pub mod sexpr_mutation;
pub mod sexpr_projection;
pub mod source_bundle;
pub mod symbol_library;
mod symbol_pin;
pub mod symbol_plot_contract;
pub mod symbol_plotter_ir;
mod symbol_text;
pub mod text_bezier;
pub mod text_block_layout;
pub mod text_contours;
pub mod text_layout;
pub mod text_linebreak;
mod text_markup;
pub mod text_metadata;
pub mod text_render_cache;
pub mod text_shaping;
pub mod text_topology;
pub mod worksheet;
mod worksheet_preflight;

pub use barcode::{BarcodeEcc, BarcodeError, BarcodeKind, BarcodeSymbol, encode_barcode};
pub use board_plot_contract::{
    BoardPlotContractLimits, ProjectedBoardPlotArtifact, project_board_plot_artifact_a0,
    project_board_plot_document_a0, project_board_plot_document_with_metadata_a0,
};
pub use board_plotter_ir::{
    BoardBoundsLimits, BoardDimensionOperation, BoardDimensionRecord, BoardFootprintBlock,
    BoardFootprintBlockAttributes, BoardFootprintChildAttributes, BoardFootprintChildMetadata,
    BoardFootprintOperation, BoardFootprintPlacement, BoardFootprintRecord, BoardGraphicRecord,
    BoardGraphicRecordKind, BoardNetClassAssignments, BoardNetClassExtras, BoardPlotBuildProfile,
    BoardPlotDocument, BoardPlotFacts, BoardPlotFactsBuildProfile, BoardPlotLimits,
    BoardPlotRecord, BoardPlotSourceArtifact, BoardRenderFacts, BoardSegmentRecord,
    BoardTableOperation, BoardTableRecord, BoardTextBoxOperation, BoardTextBoxRecord,
    BoardTextHAlign, BoardTextOperation, BoardTextRecord, BoardTextRenderCache,
    BoardTextRenderCacheCoordinateSpace, BoardTextRenderCacheSource, BoardTextVAlign,
    BoardTextVariables, BoardTrackArcRecord, BoardViaFabrication, BoardViaOperation,
    BoardViaOperationKind, BoardViaRecord, BoardViaType, BoardZoneRecord,
    board_plot_artifact_with_sidecars, board_plot_artifact_with_text_cache_sidecar,
    board_plot_document, board_plot_document_with_net_classes, board_plot_document_with_sidecars,
    board_plot_document_with_text_cache_sidecar, board_plot_facts_with_sidecars,
    board_plot_facts_with_sidecars_profiled,
};
pub use compiled_schematic_graph::{
    CompiledGraphIdentityAllocator, CompiledGraphIdentityError, CompiledSchematicGraphLimits,
    IdentityMapping, build_compiled_schematic_graph, compiled_schematic_graph_design_scope,
    validate_compiled_schematic_graph,
};
pub use design_json::{
    KiCadDesignFacts, KiCadDesignFactsBuildProfile, KiCadDesignJsonBuildProfile,
    KiCadDesignJsonBytes, KiCadDesignJsonError, KiCadDesignJsonLimits, KiCadDesignJsonPaths,
    KiCadDesignPcb, KiCadDesignSourcePath, KiCadSchematicInstance, build_kicad_design_facts,
    build_kicad_design_facts_profiled, build_kicad_design_json, build_kicad_design_json_bytes,
    build_kicad_design_json_bytes_with_limits, build_kicad_design_json_profiled,
    build_kicad_design_json_with_limits, build_kicad_design_semantic_inputs,
};
pub use document_metadata::{KiCadPaper, KiCadTitleBlock};
pub use embedded_resource::{
    EmbeddedDataPresence, EmbeddedDecodeLimits, EmbeddedFile, EmbeddedFileOwner,
};
pub use font_outline::{
    FONT_OUTLINE_ENGINE, FontOutlineError, FontOutlineErrorKind, FontOutlineFace,
    FontOutlineFaceRequest, FontOutlineLimits, FontOutlineOutput, FontOutlineRequest,
    HINTED_FONT_OUTLINE_ENGINE, HintedFontOutlineFace, extract_font_outline_a0,
};
pub use footprint::{
    FootprintDocument, FootprintEdit, FootprintLimits, FootprintProperty, FootprintView,
};
pub use footprint_plot_contract::project_footprint_plot_document_a0;
pub use footprint_text::{FootprintGraphicalProperty, FootprintText, FootprintTextBox};
pub use kicad_netlist::{
    KiCadDesignSheet, KiCadLibPart, KiCadLibPartPin, KiCadNet, KiCadNetClass, KiCadNetlist,
    KiCadNetlistComponent, KiCadNetlistComponentUnit, KiCadNetlistEndpoint,
    KiCadNetlistGraphicalIds, KiCadNetlistJsonMetadata, KiCadNetlistLimits, KiCadNetlistTerminal,
    build_kicad_netlist, build_kicad_netlist_json, emit_kicad_netlist,
};
pub use newstroke::{
    NewstrokeError, NewstrokeErrorKind, NewstrokeLimits, NewstrokeOutput, NewstrokePoint,
    NewstrokePolyline, NewstrokeRequest, realize_newstroke_a0, realize_newstroke_kicad_a0,
};
pub use pcb::{
    PcbBarcode, PcbBoardMetadata, PcbBoardVariant, PcbComponentClassRef, PcbCounts, PcbDimension,
    PcbDocument, PcbDrillLayerSpan, PcbDrillProperties, PcbEdit, PcbEmbeddedFile, PcbFamily,
    PcbFootprint, PcbFootprintBarcode, PcbFootprintGraphic, PcbFootprintMemberOwner,
    PcbFootprintProperty, PcbFootprintText, PcbFootprintTextBox, PcbFootprintTransform,
    PcbFootprintZone, PcbFrontBackOptionalBool, PcbGeneratedItem, PcbGraphic, PcbGraphicKind,
    PcbGroup, PcbHole, PcbHoleOwner, PcbHoleShape, PcbImage, PcbLayer, PcbLimits,
    PcbModelReference, PcbNet, PcbNetRef, PcbPad, PcbPadCustomOptions, PcbPadCustomPrimitive,
    PcbPadDrill, PcbPadNameGroup, PcbPadPolygonPoint, PcbPadPrimitiveGeometry, PcbPadstack,
    PcbPadstackLayer, PcbPoint, PcbPolygonPoint, PcbPostMachiningProperties, PcbProfileOwner,
    PcbProfilePrimitive, PcbProperty, PcbResolvedPadCopperLayer, PcbRoutingArc, PcbSegment,
    PcbSelection, PcbSetup, PcbStackup, PcbStackupLayer, PcbStackupSublayer, PcbTable,
    PcbTableCell, PcbTeardropParameters, PcbVia, PcbViaStack, PcbViaStackLayer, PcbView, PcbZone,
    PcbZoneFilledPolygon, PcbZoneIdentity, PcbZoneKeepout, PcbZoneLayerConnections,
    PcbZoneLayerProperty, PcbZoneOutlineArc, PcbZonePlacement, PcbZonePlacementSource,
    PcbZonePolygon, kicad_rotate, resolve_pad_copper_layer,
};
pub use pcb_authoring::{
    AuthoredBackdrill, AuthoredBoardText, AuthoredChamferCorner, AuthoredColor,
    AuthoredCustomPadClearance, AuthoredDrill, AuthoredEmbeddedFile, AuthoredFootprint,
    AuthoredFootprintOccurrence, AuthoredFootprintProperty, AuthoredFootprintScalarProperty,
    AuthoredFootprintText, AuthoredFrontBackPolicy, AuthoredGraphic, AuthoredGraphicGeometry,
    AuthoredGroup, AuthoredKeepout, AuthoredLayer, AuthoredModel, AuthoredNet, AuthoredNetRef,
    AuthoredPad, AuthoredPadAnchor, AuthoredPadKind, AuthoredPadPolygonPoint, AuthoredPadPrimitive,
    AuthoredPadPrimitiveFill, AuthoredPadPrimitiveGeometry, AuthoredPadShape, AuthoredPadstack,
    AuthoredPadstackLayer, AuthoredPadstackLayerSelector, AuthoredPadstackMode,
    AuthoredPadstackZoneConnection, AuthoredPcb, AuthoredPlacementConstraint,
    AuthoredPlacementSource, AuthoredPoint, AuthoredPolygonPoint, AuthoredProperty,
    AuthoredResourceData, AuthoredRestriction, AuthoredRoutingArc, AuthoredRuleArea,
    AuthoredSegment, AuthoredSetup, AuthoredStackup, AuthoredStackupLayer,
    AuthoredStandaloneFootprint, AuthoredTextBox, AuthoredTextBoxGeometry, AuthoredTextEffects,
    AuthoredTextHorizontalJustification, AuthoredTextVerticalJustification, AuthoredVia,
    AuthoredViaKind, AuthoredViaStack, AuthoredViaStackLayer, AuthoredZone, AuthoredZoneConnection,
    AuthoredZoneFill, AuthoredZoneFilledPolygon, AuthoredZoneHatch, AuthoredZonePadConnection,
    AuthoredZonePolygon, KICAD_SOURCE_VERSION_2024_12_29, PcbAuthoringLimits,
};
pub use plot_document_contract::{
    PlotDocumentMetadata, PlotDocumentProjectionLimits, PlotProjectionError,
    PlotProjectionErrorKind,
};
pub use plotter_contract::contract_plotter_operation as project_plotter_operation_a0;
pub use plotter_ir::{FootprintPlotDocument, FootprintPlotLimits, footprint_plot_document};
pub use plotter_text_cache::{PlotterTextCacheLimits, PlotterTextCacheResources, PlotterTextFont};
pub use plotter_types::{
    ArcThreePoint, BezierCurve, FlashPadCircle, FlashPadCustom, FlashPadOval, FlashPadRect,
    FlashPadRoundRect, FlashPadTrapez, PlotterCircle, PlotterFill, PlotterImage, PlotterLineStyle,
    PlotterOperation, PlotterPoly, PlotterRect, PlotterText, PlotterTextHAlign, PlotterTextVAlign,
    ThickSegment,
};
pub use project::{
    ProjectBoardDesignSettings, ProjectBusAlias, ProjectDiffPairDimensions, ProjectDocument,
    ProjectError, ProjectErrorKind, ProjectLimits, ProjectNetClass, ProjectNetClassPattern,
    ProjectNetSettings, ProjectTuningDefaults, ProjectTuningSettings, ProjectVariant, ProjectView,
};
pub use schematic_bundle::{
    SchematicBundleIndex, SchematicBundleIndexBuildProfile, SchematicBundleLimits,
    SchematicDefinition, SchematicDocument, SchematicDocumentLimits, SchematicOccurrence,
    SchematicPageInstance, SchematicSheet,
};
pub use schematic_bus::{
    SchematicBusExpansionError, SchematicBusExpansionErrorKind, SchematicBusExpansionLimits,
    SchematicBusPattern, canonical_bus_member_name, expand_schematic_bus_label,
    is_schematic_bus_label, parse_schematic_bus_group, parse_schematic_bus_vector,
};
pub use schematic_bus_connectivity::{
    SchematicBusConnectivityLimits, SchematicBusDriver, SchematicBusDriverKind,
    SchematicBusSubgraph, SchematicDriverPriority, build_schematic_bus_subgraphs,
};
pub use schematic_connectivity::{
    SchematicGraphicalIds, SchematicLabelDriver, SchematicOccurrenceConnectivityLimits,
    SchematicPinDriver, SchematicSubpartSettings, SchematicWireDriverKind, SchematicWireSubgraph,
    build_schematic_occurrence_subgraphs, build_schematic_occurrence_subgraphs_with_settings,
};
pub use schematic_design::{
    SchematicDesignBusGroup, SchematicDesignNet, SchematicDesignNetLimits,
    SchematicDesignNetMember, SchematicDesignNetTerminal, SchematicDesignOccurrenceGraphical,
    SchematicHierarchyNetBinding, SchematicScalarDesignNetlist, build_schematic_scalar_design_nets,
    build_schematic_scalar_design_nets_with_settings,
};
pub use schematic_effective::SchematicEffectiveSymbol;
pub use schematic_netlist::{
    SchematicLocalNet, SchematicLocalNetLimits, SchematicLocalNetTerminal,
    build_schematic_occurrence_nets, build_schematic_occurrence_nets_with_settings,
};
pub use schematic_page_plot::{
    ProjectedSchematicPagePlotArtifact, SchematicOccurrenceSelector, SchematicPageContextOverrides,
    SchematicPagePlotError, SchematicPagePlotErrorKind, SchematicPagePlotRequest,
    SchematicPagePlotSourceArtifact, project_schematic_page_plot_artifact_a0,
    schematic_page_plot_document,
};
pub use schematic_plot_contract::{
    SchematicPlotContractBudget, SchematicPlotContractError, SchematicPlotContractLimits,
    schematic_plot_document_budget, schematic_plot_document_json,
};
pub use schematic_plot_projector::project_schematic_plot_document_a0;
pub use schematic_plotter_ir::worksheet_render::{
    DrawingSheetPage, default_drawing_sheet_operations,
};
pub use schematic_plotter_ir::{
    SchematicAnnotationRecord, SchematicAnnotationRecordKind, SchematicCanvas,
    SchematicConnectivityRecord, SchematicConnectivityRecordKind, SchematicDrawingSettings,
    SchematicGraphicRecord, SchematicGraphicRecordKind, SchematicImageRecord,
    SchematicPlotBuildProfile, SchematicPlotContext, SchematicPlotDocument, SchematicPlotLimits,
    SchematicPlotOperation, SchematicPlotRecord, SchematicPlotVariables, SchematicRuleAreaRecord,
    SchematicRuleAreaShape, SchematicSheetHeaderRecord, SchematicSheetPinAttrs,
    SchematicSheetPinBlock, SchematicSheetRecord, SchematicStyledThickSegment,
    SchematicSymbolInstanceRecord, SchematicSymbolOverplotRecord, SchematicSymbolPinAttrs,
    SchematicSymbolPinBlock, SchematicTableRecord, SchematicTextOperation, SchematicTitleBlock,
    schematic_plot_document, schematic_plot_document_with_annotations,
    schematic_plot_document_with_graphics, schematic_plot_document_with_sheets,
    schematic_plot_document_with_sheets_profiled, schematic_plot_document_with_symbols,
};
pub use schematic_source::library_symbols::parse_symbol_library_symbols;
pub use schematic_source::{
    SCHEMATIC_IU_PER_MM, SchematicBusAlias, SchematicBusEntry, SchematicConnectivity,
    SchematicJunction, SchematicLabel, SchematicLabelScope, SchematicLegacySymbolInstance,
    SchematicLibraryPin, SchematicLibrarySubsymbol, SchematicLibrarySymbol, SchematicNetclassFlag,
    SchematicNoConnect, SchematicPinShape, SchematicPlacedSymbol, SchematicPoint,
    SchematicPolyline, SchematicSheetPin, SchematicSymbolInstance,
    SchematicSymbolInstanceLookupError, SchematicSymbolInstanceVariant, SchematicSymbolPin,
    SchematicSymbolProperty, SchematicSymbolVariantField,
};
pub use schematic_terminals::SchematicSymbolTerminal;
pub use source_bundle::{
    SourceBundle, SourceBundleError, SourceBundleErrorKind, SourceBundleLimits, SourceFile,
};
pub use symbol_library::{
    SymbolBooleanField, SymbolLibraryEdit, SymbolLibraryLimits, SymbolLibraryView, SymbolSummary,
};
pub use symbol_plot_contract::project_symbol_plot_document_a0;
pub use symbol_plotter_ir::{
    SymbolPlotDocument, SymbolPlotLimits, SymbolPlotRecord, symbol_plot_document,
    symbol_plot_document_with_text_variables,
};
pub use symbol_text::SymbolTextVariables;
pub use text_bezier::{
    TextBezierError, TextBezierErrorKind, TextBezierLimits, TextBezierOutput, TextPoint,
    flatten_cubic_bezier, flatten_quadratic_bezier,
};
pub use text_block_layout::{
    KICAD_TEXT_INTERLINE_FACTOR, KICAD_TEXT_OVERBAR_HEIGHT_RATIO, KICAD_TEXT_TAB_WIDTH_FACTOR,
    TextBlockLayoutLimits, TextBlockLayoutOutput, TextBlockLayoutRequest,
    layout_text_block_hinted_a0,
};
pub use text_contours::{
    KICAD_OUTLINE_FACE_SCALER, KICAD_OUTLINE_SIZE_COMPENSATION, KICAD_SUBSCRIPT_FACE_SCALER,
    KICAD_SUBSCRIPT_SUPERSCRIPT_SIZE_RATIO, KICAD_SUBSCRIPT_VERTICAL_OFFSET_RATIO,
    KICAD_SUPERSCRIPT_VERTICAL_OFFSET_RATIO, KICAD_TEXT_BEZIER_ERROR, TextContour,
    TextContourError, TextContourErrorKind, TextContourLimits, TextContourOutput,
    TextContourRequest, shape_text_contours_a0, shape_text_contours_hinted_a0,
};
pub use text_layout::{
    KICAD_TEXT_HEIGHT_FUDGE_FACTOR, TextHorizontalAlignment, TextLayoutRequest,
    TextVerticalAlignment, layout_single_line_text_a0, layout_single_line_text_hinted_a0,
};
pub use text_linebreak::{TextLinebreakLimits, linebreak_text_block_hinted_a0};
pub use text_metadata::{KiCadColor, KiCadFont, KiCadTextEffects};
pub use text_render_cache::{
    TextRenderCache, TextRenderCacheError, TextRenderCacheErrorKind, TextRenderCacheLimits,
    TextRenderCachePolygon, generate_text_render_cache_a0,
    generate_text_render_cache_block_hinted_a0, generate_text_render_cache_hinted_a0,
    read_text_render_cache_a0, write_text_render_cache_a0,
};
pub use text_shaping::{
    TEXT_SHAPING_ENGINE, TextShapingError, TextShapingErrorKind, TextShapingLimits,
    TextShapingOutput, shape_text_a0,
};
pub use text_topology::{TextTopologyLimits, TextTopologyOutput, fracture_text_contours_a0};
pub use worksheet::{
    WorksheetBitmap, WorksheetColor, WorksheetCorner, WorksheetDocument, WorksheetFont,
    WorksheetFormat, WorksheetItem, WorksheetLimits, WorksheetLine, WorksheetMetadata,
    WorksheetPoint, WorksheetPolygon, WorksheetRect, WorksheetRepeat, WorksheetSetup,
    WorksheetText, WorksheetView,
};

pub use sexpr::{
    Error, ErrorKind, ErrorPhase, FormatOptions, Lexer, Limits, Patch, Position, Sexp, Token,
    TokenKind, apply_patches, apply_patches_with_limit, build, build_with_limit, format, lex,
    parse, parse_bytes, parse_with_limits, utf8_text,
};
pub use sexpr_mutation::{
    Walk, find_path, remove_all_elements, remove_element, replace_element, set_value,
    transform_descendants, walk,
};
pub use sexpr_projection::{
    FormSpan, ProjectionLimits, Selector, StructuralIndex, parse_form, read_form_bytes,
    scan_form_spans, scan_form_spans_with_limits, scan_reader_form_spans,
};
#[cfg(feature = "measurement")]
#[doc(hidden)]
pub use sexpr_projection::{measure_form_span_sort, measure_reader_form_span_sort};
