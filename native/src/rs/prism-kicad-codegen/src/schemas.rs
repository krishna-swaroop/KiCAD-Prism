//! Every schema the codegen turns into Rust: `(<schema file>, <generated module file>)`.

pub const SCHEMAS: [(&str, &str); 75] = [
    ("BoardPlotDocument.json", "board_plot_document.rs"),
    ("BoardPlotRequest.json", "board_plot_request.rs"),
    ("BoardPlotResult.json", "board_plot_result.rs"),
    ("BuildRequest.json", "build_request.rs"),
    ("BuildResult.json", "build_result.rs"),
    ("ScanRequest.json", "scan_request.rs"),
    ("ScanResult.json", "scan_result.rs"),
    ("FootprintEditRequest.json", "footprint_edit_request.rs"),
    ("FootprintEditResult.json", "footprint_edit_result.rs"),
    ("FootprintReadRequest.json", "footprint_read_request.rs"),
    ("FootprintReadResult.json", "footprint_read_result.rs"),
    ("FootprintPlotDocument.json", "footprint_plot_document.rs"),
    ("FootprintPlotRequest.json", "footprint_plot_request.rs"),
    ("FootprintPlotResult.json", "footprint_plot_result.rs"),
    ("SymbolPlotDocument.json", "symbol_plot_document.rs"),
    ("SymbolPlotRequest.json", "symbol_plot_request.rs"),
    ("SymbolPlotResult.json", "symbol_plot_result.rs"),
    ("SchematicPlotDocument.json", "schematic_plot_document.rs"),
    ("SchematicPlotRequest.json", "schematic_plot_request.rs"),
    ("SchematicPlotResult.json", "schematic_plot_result.rs"),
    (
        "SymbolLibraryEditRequest.json",
        "symbol_library_edit_request.rs",
    ),
    (
        "SymbolLibraryEditResult.json",
        "symbol_library_edit_result.rs",
    ),
    (
        "SymbolLibraryReadRequest.json",
        "symbol_library_read_request.rs",
    ),
    (
        "SymbolLibraryReadResult.json",
        "symbol_library_read_result.rs",
    ),
    ("CompiledSchematicGraph.json", "compiled_schematic_graph.rs"),
    ("SourceBundleManifest.json", "source_bundle_manifest.rs"),
    ("FontBundleManifest.json", "font_bundle_manifest.rs"),
    ("FontResolutionRequest.json", "font_resolution_request.rs"),
    ("ShapingRecord.json", "shaping_record.rs"),
    ("OutlineVector.json", "outline_vector.rs"),
    ("NativeHandshake.json", "native_handshake.rs"),
    ("NativeHandshakeA1.json", "native_handshake_a1.rs"),
    ("NativeHandshakeA2.json", "native_handshake_a2.rs"),
    (
        "NativeDesignFactsRequest.json",
        "native_design_facts_request.rs",
    ),
    (
        "NativeDesignFactsResult.json",
        "native_design_facts_result.rs",
    ),
    (
        "NativeDesignFactsRequestA1.json",
        "native_design_facts_request_a1.rs",
    ),
    (
        "NativeDesignFactsResultA1.json",
        "native_design_facts_result_a1.rs",
    ),
    (
        "NativeSvgRenderRequest.json",
        "native_svg_render_request.rs",
    ),
    ("NativeSvgRenderResult.json", "native_svg_render_result.rs"),
    ("NativeError.json", "native_error.rs"),
    ("ArtworkConfigA0.json", "prism_artwork_config_a0.rs"),
    ("AssemblyHlrA0.json", "prism_assembly_hlr_a0.rs"),
    ("BoardObjectsA0.json", "prism_board_objects_a0.rs"),
    ("BundleManifestA3.json", "prism_bundle_manifest_a3.rs"),
    ("CliArtworkResultA0.json", "prism_cli_artwork_result_a0.rs"),
    ("CliBuildResultA0.json", "prism_cli_build_result_a0.rs"),
    ("CliCompareResultA1.json", "prism_cli_compare_result_a1.rs"),
    ("CliDiagnosticA0.json", "prism_cli_diagnostic_a0.rs"),
    (
        "CliDrawingSheetResultA0.json",
        "prism_cli_drawing_sheet_result_a0.rs",
    ),
    ("CliErrorA0.json", "prism_cli_error_a0.rs"),
    ("CliExtractResultA0.json", "prism_cli_extract_result_a0.rs"),
    ("CliReuseResultA0.json", "prism_cli_reuse_result_a0.rs"),
    ("CliProjectAbsentA0.json", "prism_cli_project_absent_a0.rs"),
    (
        "CliStrokeFontMetricsA0.json",
        "prism_cli_stroke_font_metrics_a0.rs",
    ),
    (
        "CliStrokeTextResultA0.json",
        "prism_cli_stroke_text_result_a0.rs",
    ),
    ("CliVendorListA0.json", "prism_cli_vendor_list_a0.rs"),
    (
        "CliVendorRunResultA0.json",
        "prism_cli_vendor_run_result_a0.rs",
    ),
    ("CliVerifyReportA0.json", "prism_cli_verify_report_a0.rs"),
    ("CliVersionA0.json", "prism_cli_version_a0.rs"),
    (
        "DesignCompareResultA1.json",
        "prism_design_compare_result_a1.rs",
    ),
    (
        "DrawingSheetRequestA0.json",
        "prism_drawing_sheet_request_a0.rs",
    ),
    ("OccurrencesA0.json", "prism_occurrences_a0.rs"),
    ("PlacementsA1.json", "prism_placements_a1.rs"),
    ("ProjectA0.json", "prism_project_a0.rs"),
    (
        "RevisionKeyEffectiveConfigA1.json",
        "prism_revision_key_effective_config_a1.rs",
    ),
    (
        "RevisionKeyRecordA1.json",
        "prism_revision_key_record_a1.rs",
    ),
    (
        "RevisionKeyVectorsA1.json",
        "prism_revision_key_vectors_a1.rs",
    ),
    ("RouteMetricsA0.json", "prism_route_metrics_a0.rs"),
    ("SemanticIndexA3.json", "prism_semantic_index_a3.rs"),
    ("StackupA0.json", "prism_stackup_a0.rs"),
    (
        "StrokeTextRequestA0.json",
        "prism_stroke_text_request_a0.rs",
    ),
    (
        "SystemEngineRequestA0.json",
        "prism_system_engine_request_a0.rs",
    ),
    (
        "SystemEngineResultA0.json",
        "prism_system_engine_result_a0.rs",
    ),
    ("SystemInterfaceV1.json", "prism_system_interface_v1.rs"),
    (
        "VendorJlcpcbConfigA0.json",
        "prism_vendor_jlcpcb_config_a0.rs",
    ),
];

/// The generated root struct of a fork schema: its title's name, which is
/// the file stem plus the version, `A0` unless the stem already ends in one
/// (`MaterializationDocumentA1.json`).
pub(crate) fn root_struct_name(schema_name: &str) -> String {
    let stem = schema_name.trim_end_matches(".json");
    let versioned = stem.rsplit_once('A').is_some_and(|(head, digits)| {
        !head.is_empty() && !digits.is_empty() && digits.bytes().all(|b| b.is_ascii_digit())
    });
    if versioned {
        stem.to_owned()
    } else {
        stem.to_owned() + "A0"
    }
}
