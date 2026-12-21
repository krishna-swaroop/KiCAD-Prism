//! Boards for the tests: a bundle built in process from KiCad sources, and a
//! small board whose every answer can be worked out by hand.

use prism_bundle::manifest::{a3, member_schemas};
use prism_bundle::reader::BundleReader;
use prism_bundle::stages::board::{BoardRequest, Refilled};
use prism_bundle::stages::parse::{ParseOutcome, ParseRequest};
use prism_bundle::stages::{Built, Generator, Reporter, chain};
use prism_bundle::zip::FileSource;
use prism_bundle::{Finding, Limits, Work};
use prism_layout::board::Board;
use prism_layout::board::load::Source;
use serde_json::{Value, json};
use std::collections::BTreeMap;
use std::fmt::Write;
use std::fs::File;
use std::path::{Path, PathBuf};
use std::sync::OnceLock;

struct Silent;

impl Reporter for Silent {
    fn info(&self, _: &str, _: &str) {}
    fn warning(&self, _: &Finding) {}
    fn error(&self, _: &Finding) {}
}

fn generator() -> Generator {
    let members: Vec<Value> = member_schemas()
        .into_iter()
        .map(|(path, schema)| json!({"path": path, "schema": schema}))
        .collect();
    let document: a3::CliVersionA0 = serde_json::from_value(json!({
        "schema": "prism.cli.version.a0",
        "crate_version": "0.0.1",
        "engine_version": "0.0.1",
        "hlr_procedure": {"geometer_version": prism_bundle::stages::models::GEOMETER_RELEASE, "options": prism_bundle::stages::models::OPTIONS_TOKEN},
        "kicad_file_formats": {
            "board": prism_bundle::stages::BOARD_FORMAT,
            "schematic": prism_bundle::stages::SCHEMATIC_FORMAT,
        },
        "kicad_version": "10.0.6",
        "member_schemas": members,
        "models_procedure": "kicad-cli-glb-a0",
        "pack_format_version": 1,
        "refill_procedure": "pcbnew-zone-filler-a0",
        "upgrade_procedure": "kicad-seeded-upgrade-a0",
    }))
    .unwrap();
    Generator::new(document).unwrap()
}

fn write(built: &Built, path: &Path, limits: &Limits) {
    built.write(File::create(path).unwrap(), limits).unwrap();
}

/// Build `project` through the board stage, its refilled board being
/// `refilled`, into `out`.
fn build(project: &Path, refilled: Vec<u8>, out: &Path) {
    let generator = generator();
    let limits = Limits::defaults(Work::Parse);
    let outcome = prism_bundle::stages::parse::run(&ParseRequest {
        project,
        source_root: None,
        config: None,
        revision_key: None,
        key_record: None,
        upgraded: BTreeMap::new(),
        generator: &generator,
        limits: &limits,
        reporter: &Silent,
        projections: None,
        in_memory: false,
    })
    .unwrap();
    let ParseOutcome::Built(parsed) = outcome else {
        panic!("no project at {}", project.display());
    };
    let first = out.with_extension("parse");
    write(&parsed, &first, &limits);
    let limits = Limits::defaults(Work::Board);
    let source = FileSource::new(File::open(&first).unwrap()).unwrap();
    let input = chain::load(&BundleReader::open(source, &limits).unwrap()).unwrap();
    let built = prism_bundle::stages::board::run(&BoardRequest {
        input: &input,
        refilled: Some(Refilled {
            bytes: refilled,
            tool: "10.0.6".to_owned(),
        }),
        revision_key: None,
        config: None,
        generator: &generator,
        limits: &limits,
        reporter: &Silent,
    })
    .unwrap();
    write(&built, out, &limits);
}

fn scratch(name: &str) -> PathBuf {
    let dir = std::env::temp_dir().join(format!("prism-layout-{name}-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

pub fn repo() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../..")
}

/// A golden board of `fixtures/release-studio`, with its recorded refill.
fn golden(dir: &str, stem: &str) -> Board {
    let recording = repo()
        .join("native/src/rs/prism-kicad-cli/tests/fixtures/recordings/fixtures/release-studio")
        .join(dir)
        .join(format!("{stem}.kicad_pcb.zlib"));
    let refilled =
        miniz_oxide::inflate::decompress_to_vec_zlib(&std::fs::read(recording).unwrap()).unwrap();
    let project = repo()
        .join("fixtures/release-studio")
        .join(dir)
        .join(format!("{stem}.kicad_pro"));
    let out = scratch(dir).join("bundle.prism");
    build(&project, refilled, &out);
    Source::open(&out).unwrap().board().unwrap()
}

pub fn usb_pd() -> &'static Board {
    static BOARD: OnceLock<Board> = OnceLock::new();
    BOARD.get_or_init(|| golden("usb-pd", "USB-PD-Trigger-Board"))
}

pub fn cynthion() -> &'static Board {
    static BOARD: OnceLock<Board> = OnceLock::new();
    BOARD.get_or_init(|| golden("cynthion", "cynthion"))
}

/// Numbers the items of the hand-made board.
struct Pcb {
    text: String,
    serial: u32,
}

impl Pcb {
    fn uuid(&mut self) -> String {
        self.serial += 1;
        format!("(uuid \"00000000-0000-4000-8000-{:012x}\")", self.serial)
    }

    fn track(&mut self, net: &str, layer: &str, from: [f64; 2], to: [f64; 2]) {
        let uuid = self.uuid();
        let ([x0, y0], [x1, y1]) = (from, to);
        let _ = writeln!(
            self.text,
            "(segment (start {x0} {y0}) (end {x1} {y1}) (width 0.2) (layer \"{layer}\") (net \"{net}\") {uuid})"
        );
    }

    fn via(&mut self, net: &str, at: [f64; 2]) {
        let uuid = self.uuid();
        let _ = writeln!(
            self.text,
            "(via (at {} {}) (size 0.6) (drill 0.3) (layers \"F.Cu\" \"B.Cu\") (net \"{net}\") {uuid})",
            at[0], at[1]
        );
    }

    fn pour(&mut self, net: &str, layer: &str, [x0, y0, x1, y1]: [f64; 4]) {
        let uuid = self.uuid();
        let ring = format!("(pts (xy {x0} {y0}) (xy {x1} {y0}) (xy {x1} {y1}) (xy {x0} {y1}))");
        let _ = writeln!(
            self.text,
            "(zone (net \"{net}\") (layer \"{layer}\") {uuid} (hatch edge 0.5) (connect_pads (clearance 0.2)) (min_thickness 0.2) (filled_areas_thickness no) (fill yes (thermal_gap 0.5) (thermal_bridge_width 0.5)) (polygon {ring}) (filled_polygon (layer \"{layer}\") {ring}))"
        );
    }

    /// A part whose square pads are `pads`: name, x offset, net.
    fn part(&mut self, refdes: &str, side: &str, at: [f64; 2], pads: &[(&str, f64, &str)]) {
        let ids: Vec<String> = (0..4).map(|_| self.uuid()).collect();
        let mut body = String::new();
        for (name, offset, net) in pads {
            let uuid = self.uuid();
            let _ = write!(
                body,
                "(pad \"{name}\" smd rect (at {offset} 0) (size 1 1) (layers \"{side}.Cu\" \"{side}.Mask\") (net \"{net}\") {uuid})"
            );
        }
        let font = "(effects (font (size 1 1) (thickness 0.15)))";
        let _ = writeln!(
            self.text,
            "(footprint \"Test:{refdes}\" (layer \"{side}.Cu\") {} (at {} {}) (property \"Reference\" \"{refdes}\" (at 0 0 0) (layer \"{side}.SilkS\") {} {font}) (property \"Value\" \"SILKTEXT\" (at 0 0 0) (layer \"{side}.Fab\") {} {font}) (attr smd) {body})",
            ids[0], at[0], at[1], ids[1], ids[2]
        );
    }
}

const HEAD: &str = r#"(kicad_pcb (version 20260206) (generator "pcbnew") (generator_version "10.0")
(general (thickness 1.6) (legacy_teardrops no)) (paper "A4")
(layers (0 "F.Cu" signal) (4 "In1.Cu" signal) (6 "In2.Cu" signal) (2 "B.Cu" signal)
(5 "F.SilkS" user "F.Silkscreen") (7 "B.SilkS" user "B.Silkscreen") (1 "F.Mask" user) (3 "B.Mask" user) (25 "Edge.Cuts" user) (35 "F.Fab" user) (33 "B.Fab" user))
(setup (stackup
(layer "F.Cu" (type "copper") (thickness 0.035))
(layer "dielectric 1" (type "prepreg") (thickness 0.1) (material "FR4") (epsilon_r 4) (loss_tangent 0))
(layer "In1.Cu" (type "copper") (thickness 0.035))
(layer "dielectric 2" (type "core") (thickness 1) (material "FR4") (epsilon_r 4.4) (loss_tangent 0))
(layer "In2.Cu" (type "copper") (thickness 0.035))
(layer "dielectric 3" (type "prepreg") (thickness 0.1) (material "FR4") (epsilon_r 4) (loss_tangent 0))
(layer "B.Cu" (type "copper") (thickness 0.035))) (pad_to_mask_clearance 0))
"#;

/// A 40 x 20 mm board of four copper layers.
///
/// `SIG` runs along y = 5 on the front from U1.1 (5, 5) to a via at (25, 5)
/// and on the back to U2.1 (35, 5), with a dead branch 2 mm long at x = 10.
/// `AGG` runs beside it for 15 mm, 0.3 mm away. In1 is split at x = 15..16
/// between `GND` and `PWR`; In2 is all `GND`. C1 joins the two nets at
/// (28, 8), and `GND` has vias at (10, 10) and (12, 10).
fn bench_text() -> String {
    let mut pcb = Pcb {
        text: HEAD.to_owned(),
        serial: 0,
    };
    let edge = pcb.uuid();
    let _ = writeln!(
        pcb.text,
        "(gr_rect (start 0 0) (end 40 20) (stroke (width 0.05) (type default)) (fill no) (layer \"Edge.Cuts\") {edge})"
    );
    pcb.part(
        "U1",
        "F",
        [5.0, 5.0],
        &[("1", 0.0, "SIG"), ("2", -2.0, "LONE")],
    );
    pcb.part("U2", "B", [35.0, 5.0], &[("1", 0.0, "SIG")]);
    pcb.part("U3", "F", [20.0, 15.0], &[("1", 0.0, "LONE")]);
    pcb.part(
        "C1",
        "F",
        [28.0, 8.0],
        &[("1", -1.0, "PWR"), ("2", 1.0, "GND")],
    );
    pcb.track("SIG", "F.Cu", [5.0, 5.0], [10.0, 5.0]);
    pcb.track("SIG", "F.Cu", [10.0, 5.0], [25.0, 5.0]);
    pcb.track("SIG", "F.Cu", [10.0, 5.0], [10.0, 3.0]);
    pcb.track("SIG", "B.Cu", [25.0, 5.0], [35.0, 5.0]);
    pcb.via("SIG", [25.0, 5.0]);
    pcb.via("GND", [10.0, 10.0]);
    pcb.via("GND", [12.0, 10.0]);
    pcb.track("AGG", "F.Cu", [6.0, 5.5], [21.0, 5.5]);
    pcb.pour("GND", "In1.Cu", [0.5, 0.5, 15.0, 19.5]);
    pcb.pour("PWR", "In1.Cu", [16.0, 0.5, 39.5, 19.5]);
    pcb.pour("GND", "In2.Cu", [0.5, 0.5, 39.5, 19.5]);
    pcb.text.push_str("(embedded_fonts no)\n)\n");
    pcb.text
}

/// The project: `SIG` is in a class with a KiCad 10 tuning profile when
/// `profile` is set (6 ps/mm in front, 7 ps/mm behind, 0.5 ps/mm in vias).
fn project_text(profile: bool) -> Value {
    if !profile {
        return json!({"meta": {"filename": "bench.kicad_pro", "version": 3}});
    }
    let layer = |name: &str, delay: u64| {
        json!({"signal_layer": name, "top_reference_layer": "In1.Cu", "bottom_reference_layer": "In1.Cu",
               "width": 200_000, "diff_pair_gap": 0, "delay": delay})
    };
    json!({
        "meta": {"filename": "bench.kicad_pro", "version": 3},
        "net_settings": {
            "classes": [
                {"name": "Default"},
                {"name": "Fast", "tuning_profile": "P50"}
            ],
            "netclass_patterns": [{"netclass": "Fast", "pattern": "SIG"}],
        },
        "tuning_profiles": {"tuning_profiles_impedance_geometric": [{
            "profile_name": "P50", "enable_time_domain_tuning": true, "type": 0,
            "layer_entries": [layer("F.Cu", 6_000_000), layer("B.Cu", 7_000_000)],
            "via_prop_delay": 500_000, "via_overrides": [],
        }]},
    })
}

fn bench_bundle(profile: bool) -> PathBuf {
    let name = if profile { "bench-profile" } else { "bench" };
    bundle_of(name, bench_text(), profile)
}

fn bundle_of(name: &str, text: String, profile: bool) -> PathBuf {
    let dir = scratch(name);
    std::fs::write(dir.join("bench.kicad_pcb"), &text).unwrap();
    let project = dir.join("bench.kicad_pro");
    std::fs::write(&project, project_text(profile).to_string()).unwrap();
    let out = dir.join("bundle.prism");
    build(&project, text.into_bytes(), &out);
    out
}

/// The hand-made board's bundle.
pub fn bench_path() -> &'static Path {
    static PATH: OnceLock<PathBuf> = OnceLock::new();
    PATH.get_or_init(|| bench_bundle(false))
}

pub fn bench() -> &'static Board {
    static BOARD: OnceLock<Board> = OnceLock::new();
    BOARD.get_or_init(|| Source::open(bench_path()).unwrap().board().unwrap())
}

pub fn bench_with_profile() -> Board {
    Source::open(&bench_bundle(true)).unwrap().board().unwrap()
}

/// The board with a via in each pad of `LONE`, both with one UID. Nothing
/// else joins the pads.
pub fn bench_with_twin_vias() -> Board {
    let twin = |at: &str| {
        format!(
            "(via (at {at}) (size 0.6) (drill 0.3) (layers \"F.Cu\" \"B.Cu\") (net \"LONE\") (uuid \"00000000-0000-4000-9000-000000000001\"))\n"
        )
    };
    let end = "(embedded_fonts no)";
    let vias = format!("{}{}{end}", twin("3 5"), twin("20 15"));
    let bundle = bundle_of("bench-twins", bench_text().replace(end, &vias), false);
    Source::open(&bundle).unwrap().board().unwrap()
}

/// The name the net `LONE` has on [`bench_with_odd_name`].
pub const ODD_NAME: &str = "/A+ [0] {x}(y{slash}z)*";

/// The board whose net `LONE` has a name full of pattern characters.
pub fn bench_with_odd_name() -> Board {
    let text = bench_text().replace("\"LONE\"", &format!("\"{ODD_NAME}\""));
    let bundle = bundle_of("bench-odd", text, false);
    Source::open(&bundle).unwrap().board().unwrap()
}

/// Ask `board`; panic on an error.
pub fn ask(board: &Board, command: &str, request: &Value) -> Value {
    try_ask(board, command, request).unwrap_or_else(|e| panic!("{command} {request}: {e}"))
}

pub fn try_ask(
    board: &Board,
    command: &str,
    request: &Value,
) -> Result<Value, prism_layout::LayoutError> {
    let command = prism_layout::Command::from_word(command).unwrap();
    prism_layout::answer(board, command, request)
}
