use prism_gerber::{
    ApertureShape, OpKind, QPoint, compare_directories, diff_layer, parse_excellon, parse_gerber,
    render_compare_svg, render_view_svg, view_directory,
};

fn gerber_doc(apertures: &str, body: &str) -> String {
    format!(
        "%TF.GenerationSoftware,KiCad,Pcbnew,10.0.4*%\n\
         %FSLAX46Y46*%\n\
         %MOMM*%\n\
         %LPD*%\n\
         G01*\n\
         {apertures}\
         D10*\n\
         {body}\
         M02*\n"
    )
}

fn default_gerber(body: &str) -> String {
    gerber_doc("%ADD10C,0.250000*%\n", body)
}

fn excellon_doc(units: &str, tools: &str, body: &str) -> String {
    format!("M48\nFMAT,2\n{units}\n{tools}%\nG90\nG05\n{body}M30\n")
}

#[test]
fn parses_flashes_traces_and_renumbered_apertures() {
    let base = parse_gerber(&default_gerber(
        "X100000000Y100000000D02*\nX105000000Y100000000D01*\nX110000000Y110000000D03*\n",
    ))
    .unwrap();
    assert_eq!(base.ops.len(), 2);
    assert_eq!(base.ops[0].kind, OpKind::Draw);
    assert_eq!(base.ops[1].kind, OpKind::Flash);

    let head = parse_gerber(
        "%FSLAX46Y46*%\n%MOMM*%\n%LPD*%\nG01*\n%ADD11C,0.400000*%\n%ADD42C,0.250000*%\nD42*\n\
         X100000000Y100000000D02*\nX105000000Y100000000D01*\nX110000000Y110000000D03*\nM02*\n",
    )
    .unwrap();
    assert!(diff_layer(&base, &head).is_empty());
}

#[test]
fn direction_invariant_traces_do_not_produce_spurious_diffs() {
    let forward = parse_gerber(&default_gerber(
        "X010000000Y020000000D02*\nX015000000Y020000000D01*\n",
    ))
    .unwrap();
    let reversed = parse_gerber(&default_gerber(
        "X015000000Y020000000D02*\nX010000000Y020000000D01*\n",
    ))
    .unwrap();
    assert!(diff_layer(&forward, &reversed).is_empty());

    // Moving one endpoint IS still detected.
    let shifted = parse_gerber(&default_gerber(
        "X012000000Y020000000D02*\nX015000000Y020000000D01*\n",
    ))
    .unwrap();
    assert_eq!(diff_layer(&forward, &shifted).len(), 1);
}

#[test]
fn single_quadrant_g74_and_multi_quadrant_g75_arcs_match() {
    // 90-degree CCW arc from (10, 5) to (5, 10) with center at (5, 5):
    // In G75 (multi-quadrant): I = -5, J = 0.
    // In G74 (single-quadrant): I = +5, J = 0 (unsigned magnitude).
    let g75 = parse_gerber(&default_gerber(
        "G75*\nX010000000Y005000000D02*\nG03X005000000Y010000000I-005000000J0D01*\n",
    ))
    .unwrap();
    let g74 = parse_gerber(&default_gerber(
        "G74*\nX010000000Y005000000D02*\nG03X005000000Y010000000I005000000J0D01*\n",
    ))
    .unwrap();
    assert_eq!(g74.ops[0].offset, g75.ops[0].offset);
    assert!(diff_layer(&g75, &g74).is_empty());

    // Reversed arc (5, 10) -> (10, 5) CW around (5, 5) has I=0, J=-5 and represents identical copper.
    let reversed_cw = parse_gerber(&default_gerber(
        "G75*\nX005000000Y010000000D02*\nG02X010000000Y005000000I0J-005000000D01*\n",
    ))
    .unwrap();
    assert!(diff_layer(&g75, &reversed_cw).is_empty());

    // Opposite sweep between same endpoints around same center IS a different arc (270 deg vs 90 deg).
    // The 270 deg arc spans 10 mm across (0..10), exceeding MAX_REGION_MM (8 mm), so it stays a
    // distinct added region alongside the removed 90 deg arc.
    let complementary = parse_gerber(&default_gerber(
        "G75*\nX010000000Y005000000D02*\nG02X005000000Y010000000I-005000000J0D01*\n",
    ))
    .unwrap();
    let comp_diff = diff_layer(&g75, &complementary);
    assert_eq!(comp_diff.len(), 2);
    assert!(comp_diff.iter().any(|r| r.width > 9.0 && r.height > 9.0));
}

#[test]
fn region_winding_and_start_vertex_are_normalized() {
    let cw = parse_gerber(&default_gerber(
        "G36*\n\
         X000000000Y000000000D02*\n\
         X010000000Y000000000D01*\n\
         X010000000Y010000000D01*\n\
         X000000000Y010000000D01*\n\
         X000000000Y000000000D01*\n\
         G37*\n",
    ))
    .unwrap();
    // Same square wound CCW, starting at (10, 10), without repeating closing vertex.
    let ccw_rotated = parse_gerber(&default_gerber(
        "G36*\n\
         X010000000Y010000000D02*\n\
         X010000000Y000000000D01*\n\
         X000000000Y000000000D01*\n\
         X000000000Y010000000D01*\n\
         G37*\n",
    ))
    .unwrap();
    assert!(diff_layer(&cw, &ccw_rotated).is_empty());
}

#[test]
fn multi_contour_g36_splits_contours_on_d02_and_flattens_arcs() {
    let multi = parse_gerber(&default_gerber(
        "G36*\n\
         X000000000Y000000000D02*\n\
         X002000000Y000000000D01*\n\
         X002000000Y002000000D01*\n\
         X000000000Y002000000D01*\n\
         X020000000Y000000000D02*\n\
         X022000000Y000000000D01*\n\
         X022000000Y002000000D01*\n\
         X020000000Y002000000D01*\n\
         G37*\n",
    ))
    .unwrap();
    assert_eq!(multi.ops.len(), 2);

    // Same two contours in separate G36/G37 blocks in opposite order -> zero diff.
    let separate_reordered = parse_gerber(&default_gerber(
        "G36*\n\
         X020000000Y000000000D02*\n\
         X022000000Y000000000D01*\n\
         X022000000Y002000000D01*\n\
         X020000000Y002000000D01*\n\
         G37*\n\
         G36*\n\
         X000000000Y000000000D02*\n\
         X002000000Y000000000D01*\n\
         X002000000Y002000000D01*\n\
         X000000000Y002000000D01*\n\
         G37*\n",
    ))
    .unwrap();
    assert!(diff_layer(&multi, &separate_reordered).is_empty());

    // Arc inside G36/G37 region should produce flattened intermediate vertices (> 3 points).
    let arc_region = parse_gerber(&default_gerber(
        "G75*\nG36*\n\
         X010000000Y005000000D02*\n\
         G03X005000000Y010000000I-005000000J0D01*\n\
         G01X005000000Y005000000D01*\n\
         G37*\n",
    ))
    .unwrap();
    assert_eq!(arc_region.ops.len(), 1);
    assert!(arc_region.ops[0].points.len() > 6);
}

#[test]
fn polarity_ordering_detects_clear_over_dark_vs_dark_over_clear() {
    let dark_then_clear = parse_gerber(&gerber_doc(
        "%ADD10C,1.000000*%\n%ADD11C,0.500000*%\n",
        "%LPD*%\nD10*\nX010000000Y010000000D03*\n\
         %LPC*%\nD11*\nX010000000Y010000000D03*\n",
    ))
    .unwrap();
    let clear_then_dark = parse_gerber(&gerber_doc(
        "%ADD10C,1.000000*%\n%ADD11C,0.500000*%\n",
        "%LPC*%\nD11*\nX010000000Y010000000D03*\n\
         %LPD*%\nD10*\nX010000000Y010000000D03*\n",
    ))
    .unwrap();
    assert!(!diff_layer(&dark_then_clear, &clear_then_dark).is_empty());

    // Reordering ops within the same dark polarity run is still zero-diff.
    let dark_ab = parse_gerber(&default_gerber(
        "X010000000Y010000000D03*\nX020000000Y010000000D03*\n",
    ))
    .unwrap();
    let dark_ba = parse_gerber(&default_gerber(
        "X020000000Y010000000D03*\nX010000000Y010000000D03*\n",
    ))
    .unwrap();
    assert!(diff_layer(&dark_ab, &dark_ba).is_empty());
}

#[test]
fn step_and_repeat_expands_all_instances() {
    let sr = parse_gerber(&default_gerber(
        "%SRX2Y3I10.0J5.0*%\n\
         X001000000Y002000000D03*\n\
         %SR*%\n",
    ))
    .unwrap();
    assert_eq!(sr.ops.len(), 6);
    assert!(
        sr.ops
            .iter()
            .any(|op| op.points == vec![QPoint::from_mm(1.0, 2.0)])
    );
    assert!(
        sr.ops
            .iter()
            .any(|op| op.points == vec![QPoint::from_mm(11.0, 12.0)])
    );

    // Manually expanded equivalent must diff cleanly with SR version.
    let manual = parse_gerber(&default_gerber(
        "X001000000Y002000000D03*\n\
         X001000000Y007000000D03*\n\
         X001000000Y012000000D03*\n\
         X011000000Y002000000D03*\n\
         X011000000Y007000000D03*\n\
         X011000000Y012000000D03*\n",
    ))
    .unwrap();
    assert!(diff_layer(&sr, &manual).is_empty());
}

#[test]
fn macro_local_vars_imperial_scaling_and_standard_hole_mask() {
    // Imperial macro with local variable $2=$1/2 and center-line rotated 90 degrees.
    let inch_macro = parse_gerber(
        "%FSLAX24Y24*%\n\
         %MOIN*%\n\
         %AMRectVar*\n\
         $2=$1/2*\n\
         21,1,$1,$2,0,0,90*%\n\
         %ADD10RectVar,0.1*%\n\
         %LPD*%\n\
         D10*\n\
         X010000Y010000D03*\n\
         M02*\n",
    )
    .unwrap();
    assert!(inch_macro.warnings.is_empty());
    let ap = inch_macro.apertures.values().next().unwrap();
    assert!(!ap.approximate);
    // 0.1 inch = 2.54 mm width, 0.05 inch = 1.27 mm height.
    assert!((ap.primitives[0].values[1] - 2.54).abs() < 1e-4);
    assert!((ap.primitives[0].values[2] - 1.27).abs() < 1e-4);

    // Standard circular aperture with hole triggers mask in view SVG.
    let with_hole = parse_gerber(&gerber_doc(
        "%ADD10C,2.0X1.0*%\n",
        "X010000000Y-005000000D03*\n",
    ))
    .unwrap();
    let svg = render_view_svg(&with_hole, (0.0, 0.0, 20.0, 20.0), "#c83434", false);
    assert!(svg.contains("<mask id=\"layer\""));
    assert!(svg.contains("r=\"0.5\" fill=\"#000000\""));
}

#[test]
fn gerber_trailing_zero_suppression_and_incremental_coords() {
    // FST (trailing zeros omitted) in 4.6 format: X1 = 1000.000000 mm, X001 = 10.000000 mm.
    let fst =
        parse_gerber("%FSTAX46Y46*%\n%MOMM*%\n%LPD*%\n%ADD10C,0.5*%\nD10*\nX001Y002D03*\nM02*\n")
            .unwrap();
    assert_eq!(fst.ops[0].points, vec![QPoint::from_mm(10.0, 20.0)]);

    // FSI (incremental): move +10, +5 then +2, -3 -> (10, 5) then (12, 2).
    let fsi = parse_gerber(
        "%FSLIX46Y46*%\n%MOMM*%\n%LPD*%\n%ADD10C,0.5*%\nD10*\n\
         X010000000Y005000000D03*\n\
         X002000000Y-003000000D03*\nM02*\n",
    )
    .unwrap();
    assert_eq!(fsi.ops[0].points, vec![QPoint::from_mm(10.0, 5.0)]);
    assert_eq!(fsi.ops[1].points, vec![QPoint::from_mm(12.0, 2.0)]);
}

#[test]
fn excellon_lz_vs_tz_and_routed_slot_g00_no_phantom_hole() {
    // METRIC,LZ (leading zeros kept, trailing zeros suppressed, 3.3 format): X010 -> 10.000 mm.
    let lz = parse_excellon(&excellon_doc("METRIC,LZ", "T1C0.300\n", "T1\nX010Y-020\n"));
    let tz = parse_excellon(&excellon_doc(
        "METRIC,TZ",
        "T1C0.300\n",
        "T1\nX010000Y-020000\n",
    ));
    assert_eq!(lz.ops[0].points, vec![QPoint::from_mm(10.0, -20.0)]);
    assert!(diff_layer(&lz, &tz).is_empty());

    // Routed slot: G00 positions without drilling a phantom hole; M15..G01..M16 cuts one draw op.
    let routed = parse_excellon(&excellon_doc(
        "METRIC",
        "; #@! TA.AperFunction,Plated,PTH,ViaDrill\nT1C0.800\n",
        "T1\nG00X10.0Y-20.0\nM15\nG01X14.0Y-20.0\nM16\n",
    ));
    assert_eq!(routed.ops.len(), 1);
    assert_eq!(routed.ops[0].kind, OpKind::Draw);
    assert_eq!(
        routed.ops[0].points,
        vec![QPoint::from_mm(10.0, -20.0), QPoint::from_mm(14.0, -20.0)]
    );

    // G85 canned slot reversed produces zero diff.
    let slot_fwd = parse_excellon(&excellon_doc(
        "METRIC",
        "T1C0.800\n",
        "T1\nX10.0Y-20.0G85X14.0Y-20.0\n",
    ));
    let slot_rev = parse_excellon(&excellon_doc(
        "METRIC",
        "T1C0.800\n",
        "T1\nX14.0Y-20.0G85X10.0Y-20.0\n",
    ));
    assert!(diff_layer(&slot_fwd, &slot_rev).is_empty());
    assert_eq!(
        slot_fwd.apertures.values().next().unwrap().shape,
        ApertureShape::Drill
    );
}

#[test]
fn compare_and_view_directories_end_to_end() {
    let tmp = std::env::temp_dir().join(format!("prism-gerber-test-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&tmp);
    let base_dir = tmp.join("base");
    let head_dir = tmp.join("head");
    let render_dir = tmp.join("render");
    let view_render_dir = tmp.join("view-render");
    std::fs::create_dir_all(&base_dir).unwrap();
    std::fs::create_dir_all(&head_dir).unwrap();

    let outline = default_gerber(
        "X0Y0D02*\nX20000000Y0D01*\nX20000000Y10000000D01*\nX0Y10000000D01*\nX0Y0D01*\n",
    );
    let pad1 = default_gerber("X5000000Y5000000D03*\n");
    let pad2 = default_gerber("X15000000Y5000000D03*\n");
    let job = r#"{"FilesAttributes":[{"Path":"board-Edge_Cuts.gm1","FileFunction":"Profile"},{"Path":"board-F_Cu.gtl","FileFunction":"Copper,L1,Top"}]}"#;

    std::fs::write(base_dir.join("board-Edge_Cuts.gm1"), &outline).unwrap();
    std::fs::write(base_dir.join("board-F_Cu.gtl"), &pad1).unwrap();
    std::fs::write(base_dir.join("board-job.gbrjob"), job).unwrap();

    std::fs::write(head_dir.join("board-Edge_Cuts.gm1"), &outline).unwrap();
    std::fs::write(head_dir.join("board-F_Cu.gtl"), &pad2).unwrap();
    std::fs::write(head_dir.join("board-job.gbrjob"), job).unwrap();

    let cmp = compare_directories(&base_dir, &head_dir, Some(&render_dir), 4).unwrap();
    assert!(cmp.present);
    assert_eq!(cmp.summary.changed_layers, 1);
    assert_eq!(cmp.summary.regions, 2);
    assert!(render_dir.join("F.Cu.base.svg").is_file());
    assert!(render_dir.join("F.Cu.compare.svg").is_file());

    let view = view_directory(&base_dir, Some(&view_render_dir), &[], 4).unwrap();
    assert_eq!(view.render_version, 5);
    assert_eq!(view.copper_layers, 1);
    assert_eq!(view.size.as_ref().unwrap().width, 20.0);
    assert_eq!(view.size.as_ref().unwrap().height, 10.0);
    let edge_svg = std::fs::read_to_string(view_render_dir.join("edge.cuts.svg")).unwrap();
    assert!(edge_svg.contains("stroke-width:max(0.25px,var(--m,0px))"));
    let cmp_svg = render_compare_svg(
        &parse_gerber(&pad1).unwrap(),
        (0.0, -10.0, 20.0, 0.0),
        "#3fb950",
        "#0b0f14",
    );
    assert!(cmp_svg.contains("fill=\"#3fb950\""));

    let _ = std::fs::remove_dir_all(&tmp);
}

#[test]
fn huge_step_and_repeat_is_bounded_with_warning() {
    let huge_sr = parse_gerber(&default_gerber(
        "%SRX100000Y100000I1.0J1.0*%\nX001000000Y002000000D03*\n%SR*%\n",
    ))
    .unwrap();
    assert_eq!(huge_sr.ops.len(), 1);
    assert!(
        huge_sr
            .warnings
            .iter()
            .any(|w| w.contains("step-and-repeat"))
    );

    let overflow_sr = parse_gerber(&default_gerber(
        "%SRX4294967295Y2I1.0J1.0*%\nX001000000Y002000000D03*\n%SR*%\n",
    ))
    .unwrap();
    assert_eq!(overflow_sr.ops.len(), 1);
    assert!(
        overflow_sr
            .warnings
            .iter()
            .any(|w| w.contains("step-and-repeat"))
    );
}

#[test]
fn huge_macro_variable_index_is_rejected_without_oom() {
    for raw_idx in ["999999999", "999999999999999999999999999999"] {
        let doc = gerber_doc(
            &format!("%AMEvil*\n${raw_idx}=1.0*\n1,1,0.5,0,0*%\n%ADD10Evil,1.0*%\n"),
            "X001000000Y001000000D03*\n",
        );
        let layer = parse_gerber(&doc).unwrap();
        let ap = layer.apertures.values().next().unwrap();
        assert!(ap.approximate, "expected approximate for ${raw_idx}");
        assert!(!layer.warnings.is_empty());
    }
}

#[test]
fn imperial_post_scale_overflow_is_sanitized() {
    let doc = "%FSLAX24Y24*%\n\
               %MOIN*%\n\
               %AMHuge*\n\
               1,1,$1,0,0*%\n\
               %ADD10C,1e308*%\n\
               %ADD11Huge,1e308*%\n\
               %LPD*%\n\
               D10*\nX010000Y010000D03*\n\
               D11*\nX020000Y010000D03*\n\
               M02*\n";
    let layer = parse_gerber(doc).unwrap();
    for ap in layer.apertures.values() {
        assert!(ap.params.iter().all(|v| v.is_finite()));
        assert!(ap.half_extent.0.is_finite() && ap.half_extent.1.is_finite());
        for prim in &ap.primitives {
            assert!(prim.values.iter().all(|v| v.is_finite()));
        }
    }
}

#[test]
fn oversized_diff_box_completes_without_grid_dos() {
    let huge_trace = parse_gerber(&default_gerber(
        "X0Y0D02*\nX9999999999999Y9999999999999D01*\n",
    ))
    .unwrap();
    let empty = parse_gerber(&default_gerber("")).unwrap();
    let regions = diff_layer(&empty, &huge_trace);
    assert_eq!(regions.len(), 1);
    assert!(regions[0].width > 1_000_000.0);
}

#[test]
fn g74_zero_length_arc_in_region_does_not_expand_to_full_circle() {
    let layer = parse_gerber(&default_gerber(
        "G74*\nG36*\n\
         X000000000Y000000000D02*\n\
         X010000000Y000000000D01*\n\
         G03X010000000Y000000000I005000000J0D01*\n\
         G01X010000000Y010000000D01*\n\
         X000000000Y010000000D01*\n\
         G37*\n",
    ))
    .unwrap();
    assert_eq!(layer.ops.len(), 1);
    // Only the 4 distinct rectangle vertices — no 49-vertex 360-degree circle injected.
    assert_eq!(layer.ops[0].points.len(), 4);
}

#[test]
fn non_finite_floats_are_sanitized_in_gerber_and_excellon() {
    let g = parse_gerber(&gerber_doc(
        "%ADD10C,NaNXinf*%\n",
        "%SRX2Y1IinfJNaN*%\nX001000000Y001000000D03*\n%SR*%\n",
    ))
    .unwrap();
    let ap = g.apertures.values().next().unwrap();
    assert!(ap.params.iter().all(|v| v.is_finite()));
    assert_eq!(ap.params, vec![0.0, 0.0]);

    let drl = parse_excellon(&excellon_doc("METRIC", "T1C0.300\n", "T1\nX10.0Y-20.0\n"));
    assert_eq!(drl.ops.len(), 1);
}

#[test]
fn excellon_g05_inline_m71_explicit_format_and_body_tool_def() {
    // 1) G05X10.0Y-20.0 must NOT be misread as G0 rapid move; it drills a hit.
    // 2) ;FILE_FORMAT=3:4 followed by M71 preserves 3:4 format (X0100000 -> 10.0 mm).
    // 3) Inline body tool definition T02C0.800 registers & selects tool 2.
    let drl = parse_excellon(
        "M48\n\
         ;FILE_FORMAT=3:4\n\
         FMAT,2\n\
         METRIC,TZ\n\
         T1C0.300\n\
         %\n\
         G90\n\
         M71\n\
         T1\n\
         G05X0100000Y-0200000\n\
         T02C0.800\n\
         X0150000Y-0250000\n\
         M30\n",
    );
    assert_eq!(drl.ops.len(), 2);
    assert_eq!(drl.ops[0].kind, OpKind::Flash);
    assert_eq!(drl.ops[0].points, vec![QPoint::from_mm(10.0, -20.0)]);
    assert_eq!(drl.ops[1].kind, OpKind::Flash);
    assert_eq!(drl.ops[1].points, vec![QPoint::from_mm(15.0, -25.0)]);
    let ap2 = drl.apertures.get(drl.ops[1].aperture.as_ref()).unwrap();
    assert!((ap2.params[0] - 0.8).abs() < 1e-6);
}

#[test]
fn clear_polarity_holed_aperture_does_not_invert_hole_to_dark_and_colours_sanitized() {
    let layer = parse_gerber(&gerber_doc(
        "%ADD10C,2.0X1.0*%\n",
        "%LPD*%\nX005000000Y-005000000D03*\n%LPC*%\nX010000000Y-005000000D03*\n",
    ))
    .unwrap();
    let svg = render_compare_svg(&layer, (0.0, 0.0, 20.0, 20.0), "#3fb950", "#0b0f14");
    // Dark flash at (5,5) draws dark outer (r=1) + clear hole (r=0.5).
    assert!(svg.contains("<circle cx=\"5\" cy=\"5\" r=\"1\" fill=\"#3fb950\"/>"));
    assert!(svg.contains("<circle cx=\"5\" cy=\"5\" r=\"0.5\" fill=\"#0b0f14\"/>"));
    // Clear flash at (10,5) draws clear outer (r=1) and must NOT invert hole back to dark (#3fb950).
    assert!(svg.contains("<circle cx=\"10\" cy=\"5\" r=\"1\" fill=\"#0b0f14\"/>"));
    assert!(!svg.contains("<circle cx=\"10\" cy=\"5\" r=\"0.5\" fill=\"#3fb950\"/>"));

    // Malformed colour strings cannot inject SVG attributes.
    let safe_svg = render_view_svg(
        &layer,
        (0.0, 0.0, 20.0, 20.0),
        "\" onclick=\"alert(1)",
        false,
    );
    assert!(!safe_svg.contains("onclick"));
    assert!(safe_svg.contains("#afafaf"));
}

fn assert_bounds_near(actual: (f64, f64, f64, f64), expected: (f64, f64, f64, f64), tol: f64) {
    assert!(
        (actual.0 - expected.0).abs() < tol,
        "x0: {actual:?} vs {expected:?}"
    );
    assert!(
        (actual.1 - expected.1).abs() < tol,
        "y0: {actual:?} vs {expected:?}"
    );
    assert!(
        (actual.2 - expected.2).abs() < tol,
        "x1: {actual:?} vs {expected:?}"
    );
    assert!(
        (actual.3 - expected.3).abs() < tol,
        "y1: {actual:?} vs {expected:?}"
    );
}

#[test]
fn circular_edge_cuts_from_two_half_arcs_keeps_full_bounds() {
    use prism_gerber::types::{FabricationLayer, LayerKind};

    // Circular Edge.Cuts built from two 180° arcs with collinear horizontal endpoints
    // at (0, 0) and (20, 0) around center (10, 0), radius 10 mm.
    let circle_gerber = gerber_doc(
        "%ADD10C,0.1*%\n",
        "G75*\nX0Y0D02*\nG02X20000000Y0I10000000J0D01*\nG02X0Y0I-10000000J0D01*\n",
    );
    let parsed = parse_gerber(&circle_gerber).unwrap();
    let layer_bounds = parsed.bounds().expect("circular layer has bounds");
    // Includes 0.05 mm aperture half-extent on all sides.
    assert_bounds_near(layer_bounds, (-0.05, -10.05, 20.05, 10.05), 1e-4);

    let outline = prism_gerber::board_outline(&[FabricationLayer {
        function: "Profile,NP".to_owned(),
        name: "Edge.Cuts".to_owned(),
        filename: "board-Edge_Cuts.gm1".to_owned(),
        text: circle_gerber,
        kind: LayerKind::Gerber,
    }])
    .expect("circular Edge.Cuts produces outline");
    assert_eq!(outline.bounds, [0.0, -10.0, 20.0, 10.0]);
}

#[test]
fn partial_and_full_arc_bounds_include_swept_cardinal_axes() {
    use prism_gerber::types::{GerberOp, OpKind, QPoint, Sweep};
    use std::sync::Arc;

    let arc = |start: (f64, f64), end: (f64, f64), off: (f64, f64), sweep: Sweep| GerberOp {
        kind: OpKind::Arc,
        aperture: Arc::from("C:0.2"),
        points: vec![
            QPoint::from_mm(start.0, start.1),
            QPoint::from_mm(end.0, end.1),
        ],
        dark: true,
        offset: Some(QPoint::from_mm(off.0, off.1)),
        sweep: Some(sweep),
    };

    // Partial CCW arc from -30° to +30° on radius 10 about (0, 0) crosses only East (0 rad).
    assert_bounds_near(
        arc((8.6603, -5.0), (8.6603, 5.0), (-8.6603, 5.0), Sweep::Ccw).bounds((0.0, 0.0)),
        (8.6603, -5.0, 10.0, 5.0),
        1e-3,
    );
    // Partial CW arc from -30° to -150° crosses only South (3π/2).
    assert_bounds_near(
        arc((8.6603, -5.0), (-8.6603, -5.0), (-8.6603, 5.0), Sweep::Cw).bounds((0.0, 0.0)),
        (-8.6603, -10.0, 8.6603, -5.0),
        1e-3,
    );
    // Partial CCW arc from 60° to 210° crosses North (π/2) and West (π) only.
    assert_bounds_near(
        arc((5.0, 8.6603), (-8.6603, -5.0), (-5.0, -8.6603), Sweep::Ccw).bounds((0.0, 0.0)),
        (-10.0, -5.0, 5.0, 10.0),
        1e-3,
    );
    // Full 360° arc (start == end) in G75 includes all four cardinal extrema.
    assert_bounds_near(
        arc((10.0, 0.0), (10.0, 0.0), (-10.0, 0.0), Sweep::Ccw).bounds((0.0, 0.0)),
        (-10.0, -10.0, 10.0, 10.0),
        1e-4,
    );
}
