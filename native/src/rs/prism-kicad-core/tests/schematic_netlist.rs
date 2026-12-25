use prism_kicad_contracts::generated::source_bundle_manifest::{
    SourceBundleManifestA0, SourceBundleSource, SourceKind,
};
use prism_kicad_core::{
    SchematicBundleIndex, SchematicBundleLimits, SchematicDesignNet, SchematicDesignNetLimits,
    SchematicSubpartSettings, SourceBundle, SourceBundleErrorKind, SourceBundleLimits,
    build_schematic_scalar_design_nets, build_schematic_scalar_design_nets_with_settings,
};

#[test]
fn local_names_escape_scope_and_materialize_sorted_terminals() {
    let index = index(
        br#"(kicad_sch
          (uuid root)
          (lib_symbols
            (symbol "Demo:Pair"
              (symbol "Demo:Pair_1_1"
                (pin passive line (at 0 0 0) (name "~") (number "2"))
                (pin passive line (at 10 0 0) (name "~") (number "1")))))
          (wire (pts (xy 0 0) (xy 20 0)) (uuid wire))
          (label "A/B
C" (at 5 0 0) (uuid local))
          (symbol (lib_id "Demo:Pair") (lib_name "Demo:Pair")
            (at 0 0 0) (uuid z-symbol)
            (property "Reference" "Z1") (property "Value" "Pair"))
          (symbol (lib_id "Demo:Pair") (lib_name "Demo:Pair")
            (at 10 0 0) (uuid a-symbol)
            (property "Reference" "A1") (property "Value" "Pair")))"#,
    );
    let nets = design_nets(&index, 7);
    let signal = nets
        .iter()
        .find(|net| net.name == "/A{slash}BC")
        .expect("escaped local-label net");
    assert_eq!(signal.code, 7);
    assert!(!signal.auto_named);
    assert_eq!(
        signal
            .terminals
            .iter()
            .map(|terminal| (terminal.designator.as_str(), terminal.pin.as_str()))
            .collect::<Vec<_>>(),
        [("A1", "1"), ("Z1", "2")]
    );
    assert!(
        signal
            .terminals
            .iter()
            .all(|terminal| terminal.sheet_path == "/")
    );
}

#[test]
fn auto_names_use_duplicate_pin_names_units_and_source_pin_identity() {
    let index = index(
        br#"(kicad_sch
          (uuid root)
          (lib_symbols
            (symbol "Demo:Multi"
              (symbol "Demo:Multi_1_1"
                (pin bidirectional line (at 0 0 0) (name "IO") (number "1"))
                (pin bidirectional line (at 10 0 0) (name "IO") (number "2")))
              (symbol "Demo:Multi_2_1"
                (pin bidirectional line (at 0 0 0) (name "ALT") (number "3")))))
          (symbol (lib_id "Demo:Multi") (lib_name "Demo:Multi")
            (at 0 0 0) (unit 1) (uuid placed)
            (property "Reference" "U1") (property "Value" "Multi")
            (pin "1" (uuid pin-one))))"#,
    );
    let nets = build_schematic_scalar_design_nets_with_settings(
        &index,
        1,
        SchematicSubpartSettings {
            first_id: u32::from(b'A'),
            separator: u32::from(b'-'),
        },
        SchematicDesignNetLimits::default(),
    )
    .expect("unit-aware design nets")
    .nets;
    let by_name = nets
        .iter()
        .map(|net| (net.name.as_str(), net))
        .collect::<std::collections::HashMap<_, _>>();
    // Each pin is alone on its net, so KiCad 10.0.6 names it unconnected.
    let first = by_name
        .get("unconnected-(U1-A-IO-Pad1)")
        .expect("first duplicate-name pin");
    let second = by_name
        .get("unconnected-(U1-A-IO-Pad2)")
        .expect("second duplicate-name pin");
    assert_eq!(first.terminals[0].source_pin_id, "pin-one");
    assert_eq!(first.terminals[0].svg_id, "pin-one");
    assert!(second.terminals[0].source_pin_id.is_empty());
    assert_eq!(second.terminals[0].svg_id, "placed__pin__2");
}

#[test]
fn project_subpart_settings_drive_default_native_compilation_and_fail_closed() {
    let root = br#"(kicad_sch
      (uuid root)
      (lib_symbols
        (symbol "Demo:Multi"
          (symbol "Demo:Multi_1_1"
            (pin bidirectional line (at 0 0 0) (name "IO") (number "1")))
          (symbol "Demo:Multi_2_1"
            (pin bidirectional line (at 0 0 0) (name "ALT") (number "2")))))
      (symbol (lib_id "Demo:Multi") (lib_name "Demo:Multi")
        (at 0 0 0) (unit 1) (uuid placed)
        (property "Reference" "U1") (property "Value" "Multi")))"#;
    let project = br#"{"schematic":{"subpart_first_id":49,"subpart_id_separator":45}}"#;
    let index = index_with_project(project, root).expect("project-owned subpart settings");
    assert_eq!(
        index.subpart_settings(),
        SchematicSubpartSettings {
            first_id: u32::from(b'1'),
            separator: u32::from(b'-'),
        }
    );
    let nets = design_nets(&index, 1);
    assert_eq!(nets[0].name, "unconnected-(U1-1-IO-Pad1)");

    for malformed in [
        br#"{"schematic":{"subpart_first_id":"A"}}"#.as_slice(),
        br#"{"schematic":{"subpart_id_separator":-1}}"#.as_slice(),
        br#"{"schematic":[]}"#.as_slice(),
        br#"{"schematic":null}"#.as_slice(),
    ] {
        let error = index_with_project(malformed, root).expect_err("invalid project setting");
        assert_eq!(error.kind, SourceBundleErrorKind::Project);
    }
}

#[test]
fn isolated_and_named_multi_pin_auto_names_follow_kicad_quality_rules() {
    let index = index(
        br#"(kicad_sch
          (uuid root)
          (lib_symbols
            (symbol "Demo:Named"
              (symbol "Demo:Named_1_1"
                (pin bidirectional line (at 0 0 0) (name "VREF") (number "1"))
                (pin bidirectional line (at 10 0 0) (name "IO") (number "2"))))
            (symbol "Demo:Passive"
              (symbol "Demo:Passive_1_1"
                (pin passive line (at 0 0 0) (name "~") (number "1")))))
          (symbol (lib_id "Demo:Named") (lib_name "Demo:Named")
            (at 0 0 0) (uuid named)
            (property "Reference" "U1") (property "Value" "Named"))
          (symbol (lib_id "Demo:Passive") (lib_name "Demo:Passive")
            (at 20 0 0) (uuid passive)
            (property "Reference" "R1") (property "Value" "Passive")))"#,
    );
    let names = design_nets(&index, 1)
        .into_iter()
        .map(|net| net.name)
        .collect::<std::collections::HashSet<_>>();
    // A pin alone on its net is unconnected whatever its type (KiCad 10.0.6); this
    // file has no version, so its `~` pin name means no name.
    assert!(names.contains("unconnected-(U1-VREF-Pad1)"));
    assert!(names.contains("unconnected-(U1-IO-Pad2)"));
    assert!(names.contains("unconnected-(R1-Pad1)"));

    let error =
        build_schematic_scalar_design_nets(&index, u64::MAX, SchematicDesignNetLimits::default())
            .expect_err("a later net code must not wrap");
    assert_eq!(error.kind, SourceBundleErrorKind::ResourceLimit);
    assert!(error.message.contains("net code"));
}

#[test]
fn multi_pin_auto_name_takes_the_best_candidate_within_the_name_limit() {
    let index = index(
        br#"(kicad_sch
          (uuid root)
          (lib_symbols
            (symbol "Demo:Pair"
              (symbol "Demo:Pair_1_1"
                (pin bidirectional line (at 0 0 0) (name "A") (number "1"))
                (pin bidirectional line (at 10 0 0) (name "ZZZZZZZZZZZZZZZZ") (number "2")))))
          (wire (pts (xy 0 0) (xy 10 0)) (uuid joined))
          (global_label "OTHER" (shape input) (at 20 0 0) (uuid other))
          (symbol (lib_id "Demo:Pair") (lib_name "Demo:Pair")
            (at 0 0 0) (uuid placed)
            (property "Reference" "U1") (property "Value" "Pair")))"#,
    );
    let nets = design_nets(&index, 1);
    assert_eq!(
        nets.iter().map(|net| net.name.as_str()).collect::<Vec<_>>(),
        ["Net-(U1-A)"]
    );

    let error = build_schematic_scalar_design_nets(
        &index,
        1,
        SchematicDesignNetLimits {
            max_name_bytes: "Net-(U1-A)".len() - 1,
            ..SchematicDesignNetLimits::default()
        },
    )
    .expect_err("name limit");
    assert_eq!(error.kind, SourceBundleErrorKind::ResourceLimit);
    assert!(error.message.contains("name bytes"), "{}", error.message);
}

fn design_nets(index: &SchematicBundleIndex, code_offset: u64) -> Vec<SchematicDesignNet> {
    build_schematic_scalar_design_nets(index, code_offset, SchematicDesignNetLimits::default())
        .expect("design nets")
        .nets
}

fn index(root: &[u8]) -> SchematicBundleIndex {
    index_with_project(b"{}", root).expect("schematic bundle index")
}

fn index_with_project(
    project: &[u8],
    root: &[u8],
) -> Result<SchematicBundleIndex, prism_kicad_core::SourceBundleError> {
    let project = project.to_vec();
    let root = root.to_vec();
    let sources = vec![
        descriptor("design/demo.kicad_pro", SourceKind::Project, 0, &project),
        descriptor("design/root.kicad_sch", SourceKind::Schematic, 1, &root),
    ];
    let bundle = SourceBundle::from_manifest(
        SourceBundleManifestA0 {
            project_path: Some("design/demo.kicad_pro".to_owned()),
            root_schematic_path: "design/root.kicad_sch".to_owned(),
            schema: "kicad_monkey.source_bundle_manifest.a0".to_owned(),
            sources,
            type_: "kicad_monkey.source_bundle_manifest".to_owned(),
            version: "a0".to_owned(),
        },
        vec![project, root],
        SourceBundleLimits::default(),
    )
    .expect("source bundle");
    SchematicBundleIndex::build(&bundle, SchematicBundleLimits::default())
}

fn descriptor(path: &str, kind: SourceKind, slot: u32, bytes: &[u8]) -> SourceBundleSource {
    SourceBundleSource {
        kind,
        path: path.to_owned(),
        slot: slot.into(),
        source_bytes: bytes.len().to_string().into(),
    }
}
