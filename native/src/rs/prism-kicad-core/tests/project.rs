use prism_kicad_core::{ProjectDocument, ProjectErrorKind, ProjectLimits, ProjectView};
use serde_json::json;
use std::io::Cursor;

const PROJECT: &str = r##"{
  "meta": {
    "filename": "demo.kicad_pro"
  },
  "text_variables": {
    "TITLE": "Demo",
    "REV": "A"
  },
  "schematic": {
    "subpart_first_id": 65,
    "subpart_id_separator": 46,
    "variants": [
      {
        "name": "Production",
        "description": "Loaded"
      },
      {
        "name": "No RF"
      }
    ]
  },
  "net_settings": {
    "classes": [
      {
        "name": "Default",
        "description": "General signals",
        "track_width": 0.25,
        "clearance": 0.2,
        "diff_pair_gap": 0.3,
        "diff_pair_width": 0.2,
        "diff_pair_via_gap": 0.4,
        "via_diameter": 0.8,
        "via_drill": 0.4,
        "microvia_diameter": 0.3,
        "microvia_drill": 0.1,
        "bus_width": 12.0,
        "wire_width": 6.0,
        "pcb_color": "#ff0000",
        "schematic_color": "#00ff00",
        "line_style": 2,
        "priority": 1,
        "tuning_profile": "fast"
      }
    ],
    "netclass_assignments": {
      "GND": [
        "Power"
      ]
    },
    "netclass_patterns": [
      {
        "pattern": "USB*",
        "netclass": "Diff"
      }
    ],
    "net_colors": {
      "GND": "#000000"
    }
  },
  "board": {
    "design_settings": {
      "diff_pair_dimensions": [
        {
          "width": 0.2,
          "gap": 0.25,
          "via_gap": 0.3
        }
      ],
      "tuning_pattern_settings": {
        "diff_pair_defaults": {
          "spacing": 0.6,
          "min_amplitude": 0.2,
          "max_amplitude": 1.0,
          "corner_style": 1,
          "corner_radius_percentage": 80,
          "single_sided": true
        },
        "diff_pair_skew_defaults": {},
        "single_track_defaults": {}
      }
    }
  }
}
"##;

#[test]
fn typed_project_fields_cover_compiler_and_board_settings() {
    let document =
        ProjectDocument::parse(PROJECT.to_owned(), ProjectLimits::default()).expect("project");
    let view = document.view();
    assert_project_metadata(view);
    assert_net_settings(view);
    assert_board_settings(view);
}

#[test]
fn project_bus_aliases_match_kicad_normalization_and_monkey_collision_policy() {
    let document = ProjectDocument::parse(
        r#"{"schematic":{"bus_aliases":{" CTRL ":[" A ","",12," A "],"EMPTY":["   "],"CTRL":["B","B"],"IGNORED":"not-an-array","   ":["X"]}}}"#
            .to_owned(),
        ProjectLimits::default(),
    )
    .expect("project");
    assert_eq!(
        document.view().bus_aliases().expect("aliases"),
        [
            prism_kicad_core::ProjectBusAlias {
                name: "EMPTY".to_owned(),
                members: Vec::new(),
            },
            prism_kicad_core::ProjectBusAlias {
                name: "CTRL".to_owned(),
                members: vec!["B".to_owned(), "B".to_owned()],
            },
        ]
    );
}

#[test]
fn project_bus_alias_limits_accept_exact_and_reject_one_under() {
    let source = r#"{"schematic":{"bus_aliases":{"A":["B","C"],"D":["E"]}}}"#;
    let exact = ProjectLimits {
        max_bus_aliases: 2,
        max_bus_alias_members: 3,
        max_typed_string_bytes: 5,
        ..ProjectLimits::default()
    };
    assert_eq!(
        ProjectDocument::parse(source.to_owned(), exact)
            .expect("source")
            .view()
            .bus_aliases()
            .expect("exact aliases")
            .len(),
        2
    );
    for limits in [
        ProjectLimits {
            max_bus_aliases: 1,
            ..exact
        },
        ProjectLimits {
            max_bus_alias_members: 2,
            ..exact
        },
        ProjectLimits {
            max_typed_string_bytes: 4,
            ..exact
        },
    ] {
        assert_eq!(
            ProjectDocument::parse(source.to_owned(), limits)
                .expect("source")
                .view()
                .bus_aliases()
                .expect_err("one under")
                .kind,
            ProjectErrorKind::ResourceLimit
        );
    }
}

#[test]
fn missing_or_wrong_shaped_project_bus_aliases_are_ignored() {
    for source in [
        r#"{}"#,
        r#"{"schematic":null}"#,
        r#"{"schematic":{"bus_aliases":[]}}"#,
        r#"{"schematic":{"bus_aliases":{"A":null}}}"#,
    ] {
        let aliases = ProjectDocument::parse(source.to_owned(), ProjectLimits::default())
            .expect("project")
            .view()
            .bus_aliases()
            .expect("aliases");
        assert!(aliases.is_empty(), "{source}");
    }
}

#[test]
fn schematic_drawing_settings_convert_mils_and_enforce_the_plot_pen_floor() {
    let project = ProjectDocument::parse(
        r#"{"schematic":{"drawing":{"text_offset_ratio":0.08,"default_line_thickness":10.0}}}"#
            .to_owned(),
        ProjectLimits::default(),
    )
    .expect("project");
    let settings = project.view().schematic_drawing_settings();
    assert_eq!(settings.text_offset_ratio, 0.08);
    assert_eq!(settings.default_line_width_nm, 254_000);

    let project = ProjectDocument::parse(
        r#"{"schematic":{"drawing":{"default_line_thickness":0.0}}}"#.to_owned(),
        ProjectLimits::default(),
    )
    .expect("project");
    assert_eq!(
        project
            .view()
            .schematic_drawing_settings()
            .default_line_width_nm,
        84_700
    );
}

fn assert_project_metadata(view: ProjectView<'_>) {
    assert_eq!(
        view.text_variables().expect("variables"),
        [
            ("TITLE".to_owned(), "Demo".to_owned()),
            ("REV".to_owned(), "A".to_owned())
        ]
    );
    let variants = view.variants().expect("variants");
    assert_eq!(variants[0].name, "Production");
    assert_eq!(variants[0].description.as_deref(), Some("Loaded"));
    assert_eq!(variants[1].description, None);
    assert_eq!(
        view.get_path("meta.filename"),
        Some(&json!("demo.kicad_pro"))
    );
}

fn assert_net_settings(view: ProjectView<'_>) {
    let nets = view.net_settings().expect("net settings");
    assert_eq!(nets.classes.len(), 1);
    assert_eq!(nets.classes[0].name, "Default");
    assert_eq!(nets.classes[0].description, "General signals");
    assert_eq!(nets.classes[0].track_width, Some(0.25));
    assert_eq!(nets.classes[0].line_style, Some(2));
    assert_eq!(
        nets.assignments,
        [("GND".to_owned(), vec!["Power".to_owned()])]
    );
    assert_eq!(nets.patterns[0].pattern, "USB*");
    assert_eq!(nets.colors, [("GND".to_owned(), "#000000".to_owned())]);
}

fn assert_board_settings(view: ProjectView<'_>) {
    let board = view.board_design_settings().expect("board settings");
    assert_eq!(board.diff_pair_dimensions[0].via_gap, Some(0.3));
    assert_eq!(board.tuning.diff_pair_defaults.spacing, Some(0.6));
    assert_eq!(board.tuning.diff_pair_defaults.single_sided, Some(true));
}

#[test]
fn exact_promoted_collection_limits_are_accepted() {
    let document = ProjectDocument::from_reader(
        Cursor::new(PROJECT.as_bytes()),
        ProjectLimits {
            max_source_bytes: PROJECT.len(),
            max_text_variables: 2,
            max_variants: 2,
            max_net_classes: 1,
            max_netclass_assignments: 1,
            max_netclass_assignment_references: 1,
            max_netclass_patterns: 1,
            max_net_colors: 1,
            max_diff_pair_dimensions: 1,
            ..ProjectLimits::default()
        },
    )
    .expect("exact limits");
    assert_eq!(
        document.view().text_variables().expect("variables").len(),
        2
    );
    assert_eq!(document.view().variants().expect("variants").len(), 2);
    assert_eq!(
        document.view().net_settings().expect("nets").classes.len(),
        1
    );
    assert_eq!(
        document
            .view()
            .board_design_settings()
            .expect("board")
            .diff_pair_dimensions
            .len(),
        1
    );
}

#[test]
fn null_variant_description_matches_python_none() {
    let document = ProjectDocument::parse(
        r#"{"schematic":{"variants":[{"name":"Null","description":null}]}}"#.to_owned(),
        ProjectLimits::default(),
    )
    .expect("project");
    assert_eq!(
        document.view().variants().expect("variants"),
        [prism_kicad_core::ProjectVariant {
            name: "Null".to_owned(),
            description: None,
        }]
    );
}

#[test]
fn json_node_and_depth_preflight_accept_exact_and_reject_one_over() {
    let dense = r#"{"values":[0,1,{"x":"y"}]}"#;
    ProjectDocument::parse(
        dense.to_owned(),
        ProjectLimits {
            max_json_nodes: 6,
            max_json_depth: 3,
            ..ProjectLimits::default()
        },
    )
    .expect("exact dense and nested limits");

    for limits in [
        ProjectLimits {
            max_json_nodes: 5,
            ..ProjectLimits::default()
        },
        ProjectLimits {
            max_json_depth: 2,
            ..ProjectLimits::default()
        },
    ] {
        assert_eq!(
            ProjectDocument::parse(dense.to_owned(), limits)
                .expect_err("one over")
                .kind,
            ProjectErrorKind::ResourceLimit
        );
    }
}

#[test]
fn configurable_json_depth_governs_valid_input_beyond_serde_default() {
    const DEPTH: usize = 160;
    let source = format!("{}0{}", "{\"value\":".repeat(DEPTH), "}".repeat(DEPTH));
    ProjectDocument::parse(
        source.clone(),
        ProjectLimits {
            max_json_depth: DEPTH,
            ..ProjectLimits::default()
        },
    )
    .expect("valid JSON above Serde's former implicit ceiling");
    assert_eq!(
        ProjectDocument::parse(
            source,
            ProjectLimits {
                max_json_depth: DEPTH - 1,
                ..ProjectLimits::default()
            },
        )
        .expect_err("one over caller depth")
        .kind,
        ProjectErrorKind::ResourceLimit
    );
}

#[test]
fn netclass_assignment_and_reference_limits_are_independent() {
    let source = r#"{"net_settings":{"netclass_assignments":{"A":["One","Two"],"B":[]}}}"#;
    let exact = ProjectLimits {
        max_netclass_assignments: 2,
        max_netclass_assignment_references: 2,
        ..ProjectLimits::default()
    };
    assert_eq!(
        ProjectDocument::parse(source.to_owned(), exact)
            .expect("exact")
            .view()
            .net_settings()
            .expect("settings")
            .assignments
            .len(),
        2
    );
    for limits in [
        ProjectLimits {
            max_netclass_assignments: 1,
            max_netclass_assignment_references: 2,
            ..ProjectLimits::default()
        },
        ProjectLimits {
            max_netclass_assignments: 2,
            max_netclass_assignment_references: 1,
            ..ProjectLimits::default()
        },
    ] {
        assert_eq!(
            ProjectDocument::parse(source.to_owned(), limits)
                .expect("source")
                .view()
                .net_settings()
                .expect_err("one over")
                .kind,
            ProjectErrorKind::ResourceLimit
        );
    }
}

#[test]
fn source_and_typed_collection_limits_fail_closed() {
    assert_eq!(
        ProjectDocument::from_reader(
            Cursor::new(PROJECT.as_bytes()),
            ProjectLimits {
                max_source_bytes: PROJECT.len() - 1,
                ..ProjectLimits::default()
            },
        )
        .expect_err("source")
        .kind,
        ProjectErrorKind::ResourceLimit
    );
    let limits = [
        ProjectLimits {
            max_text_variables: 1,
            ..ProjectLimits::default()
        },
        ProjectLimits {
            max_variants: 1,
            ..ProjectLimits::default()
        },
        ProjectLimits {
            max_net_classes: 0,
            ..ProjectLimits::default()
        },
        ProjectLimits {
            max_netclass_assignments: 0,
            ..ProjectLimits::default()
        },
        ProjectLimits {
            max_netclass_assignment_references: 0,
            ..ProjectLimits::default()
        },
        ProjectLimits {
            max_netclass_patterns: 0,
            ..ProjectLimits::default()
        },
        ProjectLimits {
            max_net_colors: 0,
            ..ProjectLimits::default()
        },
        ProjectLimits {
            max_diff_pair_dimensions: 0,
            ..ProjectLimits::default()
        },
        ProjectLimits {
            max_typed_string_bytes: 1,
            ..ProjectLimits::default()
        },
    ];
    for (index, limits) in limits.into_iter().enumerate() {
        let document = ProjectDocument::parse(PROJECT.to_owned(), limits).expect("source");
        let result = match index {
            0 => document.view().text_variables().map(|_| ()),
            1 | 8 => document.view().variants().map(|_| ()),
            2..=6 => document.view().net_settings().map(|_| ()),
            _ => document.view().board_design_settings().map(|_| ()),
        };
        assert_eq!(
            result.expect_err("typed limit").kind,
            ProjectErrorKind::ResourceLimit
        );
    }
}

#[test]
fn invalid_input_is_structured() {
    assert_eq!(
        ProjectDocument::from_reader(Cursor::new([0xff]), ProjectLimits::default())
            .expect_err("UTF-8")
            .kind,
        ProjectErrorKind::InvalidUtf8
    );
    assert_eq!(
        ProjectDocument::parse("{".to_owned(), ProjectLimits::default())
            .expect_err("JSON")
            .kind,
        ProjectErrorKind::InvalidJson
    );
    assert_eq!(
        ProjectDocument::parse("[]".to_owned(), ProjectLimits::default())
            .expect_err("root")
            .kind,
        ProjectErrorKind::RootNotObject
    );
}
