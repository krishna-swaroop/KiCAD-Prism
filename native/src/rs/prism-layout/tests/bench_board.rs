//! Every query on the hand-made board of `support`, against answers worked
//! out by hand.

use crate::support::{
    ODD_NAME, ask, bench, bench_path, bench_with_odd_name, bench_with_profile,
    bench_with_twin_vias, try_ask,
};
use prism_layout::{Cache, Command};
use serde_json::{Value, json};

fn near(value: &Value, expected: f64, tolerance: f64) {
    let number = value
        .as_f64()
        .unwrap_or_else(|| panic!("{value} is no number"));
    assert!(
        (number - expected).abs() <= tolerance,
        "{number} is not {expected}"
    );
}

#[test]
fn digest_counts_the_board() {
    let digest = ask(bench(), "digest", &json!({}));
    near(&digest["board"]["area_mm2"], 800.0, 1e-6);
    near(&digest["board"]["bbox_mm"]["width"], 40.0, 1e-6);
    let layers = digest["stackup"]["copper_layers"].as_array().unwrap();
    let names: Vec<_> = layers
        .iter()
        .map(|l| l["layer"].as_str().unwrap())
        .collect();
    assert_eq!(names, ["F.Cu", "In1.Cu", "In2.Cu", "B.Cu"]);
    assert_eq!(
        layers[0]["below"],
        json!({"layer": "In1.Cu", "dielectric_mm": 0.1, "eps_r": 4.0})
    );
    near(
        &layers[2]["copper_coverage_estimate"],
        39.0 * 19.0 / 800.0,
        0.01,
    );
    assert_eq!(digest["components"]["count"], 4);
    assert_eq!(digest["components"]["back"], 1);
    assert_eq!(digest["vias"], 3);
    assert_eq!(digest["nets"]["count"], 5);
}

#[test]
fn distance_is_edge_to_edge_with_witnesses() {
    let request = json!({"op": "distance", "a": {"net": "SIG"}, "b": {"net": "AGG"}});
    let row = ask(bench(), "geometry", &request);
    // U1.1 reaches y = 5.5 at x = 5.5; AGG starts at (6, 5.5), 0.1 round.
    near(&row["distance_mm"], 0.3, 1e-6);
    assert_eq!(row["layer_a"], "F.Cu");
    let pads =
        json!({"op": "distance", "a": {"pad": "U1.1"}, "b": {"pad": "U2.1"}, "layers": "any"});
    near(&ask(bench(), "geometry", &pads)["distance_mm"], 29.0, 1e-6);
    let same = json!({"op": "distance", "a": {"pad": "U1.1"}, "b": {"pad": "U2.1"}});
    assert_eq!(ask(bench(), "geometry", &same)["distance_mm"], Value::Null);
    let adjacent =
        json!({"op": "distance", "a": {"pad": "U1.1"}, "b": {"net": "PWR"}, "layers": "adjacent"});
    near(
        &ask(bench(), "geometry", &adjacent)["distance_mm"],
        10.5,
        1e-6,
    );
}

#[test]
fn near_at_vias_and_area() {
    let request = json!({"op": "near", "around": {"component": "C1"}, "radius": 5});
    let row = ask(bench(), "geometry", &request);
    assert_eq!(row["components"].as_array().unwrap().len(), 0, "{row}");
    assert_eq!(row["vias"][0]["net"], "SIG");
    // C1.1's corner (26.5, 7.5) to the via's 0.3 land at (25, 5).
    near(
        &row["vias"][0]["distance_mm"],
        1.5f64.hypot(2.5) - 0.3,
        1e-6,
    );
    let row = ask(bench(), "geometry", &json!({"op": "at", "point": [25, 5]}));
    assert_eq!(row["holes"][0]["net"], "SIG");
    let nets = |row: &Value| -> Vec<String> {
        let copper = row["copper"].as_array().unwrap();
        copper
            .iter()
            .map(|c| c["net"].as_str().unwrap().to_owned())
            .collect()
    };
    assert!(nets(&row).contains(&"PWR".to_owned()));
    let gap = json!({"op": "at", "point": [15.5, 10], "layers": ["In1.Cu"]});
    assert!(nets(&ask(bench(), "geometry", &gap)).is_empty());
    let row = ask(
        bench(),
        "geometry",
        &json!({"op": "vias", "region": [0, 0, 20, 20]}),
    );
    assert_eq!(row["total"], 2);
    assert_eq!(row["nets"][0]["net"], "GND");
    assert_eq!(row["nets"][0]["size_drill_mm"]["0.6/0.3"], 2);
    let area = ask(bench(), "geometry", &json!({"op": "area", "net": "PWR"}));
    near(
        &area["nets"][0]["per_layer_mm2"]["In1.Cu"],
        23.5 * 19.0,
        1e-3,
    );
    near(&area["nets"][0]["per_layer_mm2"]["F.Cu"], 1.0, 1e-6);
}

#[test]
fn nearest_by_line_and_along_copper() {
    let line = json!({"op": "nearest", "from": {"pad": "U1.1"}, "to": {"refPattern": "^U", "netOf": "from"}});
    let row = ask(bench(), "geometry", &line);
    assert_eq!(row["pins"][0]["nearest"][0]["ref"], "U2");
    near(&row["pins"][0]["nearest"][0]["distance_mm"], 29.0, 1e-6);
    let routed = json!({"op": "nearest", "from": {"pad": "U1.1"}, "to": {"refPattern": "^U", "netOf": "from"}, "metric": "routed"});
    let row = ask(bench(), "geometry", &routed);
    near(&row["pins"][0]["nearest"][0]["length_mm"], 30.0, 1e-6);
    assert_eq!(row["pins"][0]["nearest"][0]["via_count"], 1);
}

#[test]
fn coupling_measures_the_shared_run() {
    let request = json!({"op": "coupling", "nets": ["SIG"], "gapBelow": 0.5, "minOverlap": 1});
    let row = ask(bench(), "geometry", &request);
    let runs = row["runs"].as_array().unwrap();
    assert_eq!(runs.len(), 1, "{row}");
    assert_eq!(runs[0]["aggressor"], "AGG");
    near(&runs[0]["overlap_mm"], 15.0, 1e-6);
    near(&runs[0]["min_gap_mm"], 0.3, 1e-6);
    // 0.3 mm is 1.5 track widths.
    let tight = json!({"op": "coupling", "nets": ["SIG"], "gapBelow": "1w"});
    assert_eq!(ask(bench(), "geometry", &tight)["runs"], json!([]));
}

#[test]
fn topology_finds_path_stub_and_open_net() {
    let row = ask(
        bench(),
        "route-topology",
        &json!({"nets": ["SIG"], "from": {"pad": "U1.1"}}),
    );
    let net = &row["nets"][0];
    let path = &net["paths"][0];
    assert_eq!(path["to"], "U2.1");
    near(&path["length_mm"], 30.0, 1e-6);
    near(&path["per_layer_mm"]["F.Cu"], 20.0, 1e-6);
    near(&path["per_layer_mm"]["B.Cu"], 10.0, 1e-6);
    assert_eq!(path["via_count"], 1);
    assert_eq!(path["viaPour"], false);
    let source = path["delaySource"].as_str().unwrap();
    assert!(source.starts_with("computed:microstrip"), "{source}");
    let stubs = net["stubs"].as_array().unwrap();
    assert_eq!(stubs.len(), 1, "{net}");
    near(&stubs[0]["length_mm"], 2.0, 1e-6);
    assert_eq!(stubs[0]["termination"], "open");
    let lone = ask(bench(), "route-topology", &json!({"nets": ["LONE"]}));
    assert_eq!(
        lone["nets"][0]["islands"].as_array().unwrap().len(),
        1,
        "{lone}"
    );
    assert_eq!(
        lone["nets"][0]["unrouted"].as_array().unwrap().len(),
        2,
        "{lone}"
    );
}

#[test]
fn vias_that_share_a_uid_do_not_join_a_net() {
    let board = bench_with_twin_vias();
    assert_eq!(board.barrels.iter().filter(|b| b.via).count(), 5);
    let row = ask(
        &board,
        "route-topology",
        &json!({"nets": ["LONE"], "from": {"pad": "U1.2"}}),
    );
    let net = &row["nets"][0];
    assert_eq!(net["islands"][0]["pads"], json!(["U3.1"]), "{net}");
    assert_eq!(net["paths"][0]["connected"], false, "{net}");
}

#[test]
fn a_tuning_profile_decides_the_delay() {
    let board = bench_with_profile();
    let row = ask(
        &board,
        "route-topology",
        &json!({"nets": ["SIG"], "from": {"pad": "U1.1"}}),
    );
    let path = &row["nets"][0]["paths"][0];
    assert_eq!(path["delaySource"], "tuning-profile", "{path}");
    let barrel = path["barrel_mm"].as_f64().unwrap();
    near(
        &path["delayPs"],
        20.0 * 6.0 + 10.0 * 7.0 + barrel * 0.5,
        1e-2,
    );
}

#[test]
fn reference_plane_finds_the_split() {
    let request = json!({"nets": ["SIG"], "reference": {"nets": ["GND", "PWR"]}});
    let row = ask(bench(), "reference-plane", &request);
    let uncovered = row["uncovered"].as_array().unwrap();
    assert_eq!(uncovered.len(), 1, "{row}");
    near(&uncovered[0]["length_mm"], 1.0, 1e-3);
    assert_eq!(uncovered[0]["reference_layers"][0]["layer"], "In1.Cu");
    let mut ends = [&uncovered[0]["start"], &uncovered[0]["end"]].map(|p| p[0].as_f64().unwrap());
    ends.sort_by(f64::total_cmp);
    assert!((ends[0] - 15.0).abs() < 1e-3 && (ends[1] - 16.0).abs() < 1e-3);
    assert_eq!(row["splits"].as_array().unwrap().len(), 1);
    assert_eq!(row["splits"][0]["between"], json!(["GND", "PWR"]));
    let change = &row["layerChanges"][0];
    assert_eq!(
        change["reference_before"],
        json!({"layer": "In1.Cu", "net": "PWR"})
    );
    assert_eq!(
        change["reference_after"],
        json!({"layer": "In2.Cu", "net": "GND"})
    );
    assert_eq!(change["return"], "bridging-part");
    assert_eq!(change["bridging_part"]["ref"], "C1");
    let edge = &row["edgeProximity"][0];
    assert_eq!(edge["overhangs"], true);
}

#[test]
fn the_reference_is_the_callers_choice() {
    let request = json!({"nets": ["SIG"], "reference": {"nets": ["GND"]}, "report": ["uncovered", "layerChanges"]});
    let row = ask(bench(), "reference-plane", &request);
    // Without PWR, the front track is bare from the split to the via's land.
    near(&row["uncovered"][0]["length_mm"], 10.0 - 0.3, 0.31);
    assert!(row.get("splits").is_none());
    let missing = json!({"nets": ["SIG"]});
    let error = try_ask(bench(), "reference-plane", &missing).unwrap_err();
    assert!(error.message.contains("reference"), "{error}");
}

#[test]
fn voids_under_pads_and_in_regions() {
    let request = json!({"region": {"x": 14, "y": 8, "width": 3, "height": 4}, "layers": ["In1.Cu"], "reference": {"nets": ["GND", "PWR"]}});
    let layer = &ask(bench(), "plane-voids", &request)["layers"][0];
    near(&layer["open_fraction"], 1.0 / 3.0, 1e-3);
    near(&layer["largest_void"]["area_mm2"], 4.0, 1e-3);
    let under = |net: &str| {
        let request = json!({"under": {"components": ["C1"]}, "reference": {"nets": [net]}});
        ask(bench(), "plane-voids", &request)["pads"].clone()
    };
    assert_eq!(under("PWR")[0]["coverage"], 1.0);
    assert_eq!(under("GND")[0]["coverage"], 0.0);
    near(&under("GND")[0]["voids"][0]["area_mm2"], 1.0, 1e-3);
}

#[test]
fn the_picture_holds_copper_and_nothing_else() {
    let request = json!({
        "region": {"around": {"component": "U1", "margin_mm": 4}},
        "layers": ["In1.Cu", "F.Cu"], "nets": {"list": ["SIG"]},
        "marks": [{"at": [10, 3], "label": "dead end"}], "width": 800,
    });
    let row = ask(bench(), "render-copper", &request);
    // U1 spans 2.5..5.5 by 4.5..5.5, and 4 mm around.
    assert_eq!(
        row["region_mm"],
        json!({"x": -1.5, "y": 0.5, "width": 11.0, "height": 9.0})
    );
    assert_eq!(
        (row["width_px"].as_u64(), row["height_px"].as_u64()),
        (Some(800), Some(655))
    );
    near(&row["scale_mm_per_px"], 11.0 / 800.0, 1e-9);
    let svg = row["svg"].as_str().unwrap();
    assert!(svg.starts_with("<svg ") && svg.ends_with("</svg>\n"));
    assert!(svg.contains("dead end") && svg.contains("U1.1"));
    assert!(!svg.contains("SILKTEXT"));
    assert_eq!(
        svg,
        ask(bench(), "render-copper", &request)["svg"]
            .as_str()
            .unwrap()
    );
    let legend = row["legend"].as_array().unwrap();
    let signal = legend.iter().find(|l| l["net"] == "SIG").unwrap();
    assert!(svg.contains(signal["color"].as_str().unwrap()));
    // The same net has the same colour in another picture.
    let other = json!({"region": "board", "nets": {"list": ["SIG"], "show": "listed"}});
    let board = ask(bench(), "render-copper", &other);
    assert_eq!(board["legend"].as_array().unwrap().len(), 1);
    assert_eq!(board["legend"][0]["color"], signal["color"]);
    let label = &row["labels"].as_array().unwrap()[0];
    assert_eq!(
        (&label["label"], &label["net"]),
        (&json!("U1.1"), &json!("SIG"))
    );
}

#[test]
fn every_region_form_and_query_row_draws() {
    let rows = ask(
        bench(),
        "reference-plane",
        &json!({"nets": ["SIG"], "reference": {"nets": ["GND"]}}),
    );
    let distance = ask(
        bench(),
        "geometry",
        &json!({"op": "distance", "a": {"net": "SIG"}, "b": {"net": "AGG"}}),
    );
    let voids = ask(
        bench(),
        "plane-voids",
        &json!({"under": {"components": ["C1"]}, "reference": {"nets": ["GND"]}}),
    );
    let marks = json!([
        rows["uncovered"][0],
        rows["layerChanges"][0],
        rows["edgeProximity"][0],
        distance,
        voids["pads"][0]
    ]);
    for region in [
        json!("board"),
        json!({"box": [0, 0, 10, 10]}),
        json!({"around": {"net": "SIG", "margin_mm": 1}}),
        json!({"around": {"component": "C1"}, "margin": 4}),
    ] {
        for color in ["net", "layer", "netClass"] {
            let request = json!({"region": region, "colorBy": color, "marks": marks, "zones": "fill", "theme": "light", "labels": {"pads": "pinName"}});
            ask(bench(), "render-copper", &request);
        }
    }
}

#[test]
fn bad_requests_say_what_is_wrong() {
    for (command, request, code) in [
        (
            "geometry",
            json!({"op": "near", "around": {"component": "X9"}, "radius": 1}),
            "unknown-component",
        ),
        (
            "geometry",
            json!({"op": "area", "net": "NOPE*"}),
            "unknown-net",
        ),
        ("geometry", json!({"op": "fly"}), "invalid-request"),
        (
            "geometry",
            json!({"op": "near", "around": {"point": [0, 0]}, "radius": -1}),
            "invalid-request",
        ),
        (
            "route-topology",
            json!({"nets": ["SIG"], "colour": 1}),
            "invalid-request",
        ),
        (
            "render-copper",
            json!({"region": "board", "layers": ["In9.Cu"]}),
            "unknown-layer",
        ),
        (
            "render-copper",
            json!({"region": "board", "marks": [{"label": "x"}]}),
            "invalid-mark",
        ),
        (
            "render-copper",
            json!({"region": {"box": [0, 0, 0, 5]}}),
            "invalid-request",
        ),
        (
            "render-copper",
            json!({"region": "board", "width": 10}),
            "invalid-request",
        ),
        (
            "render-copper",
            json!({"region": "board", "longSide": 9000}),
            "invalid-request",
        ),
        ("digest", json!([]), "invalid-request"),
    ] {
        let error = try_ask(bench(), command, &request).unwrap_err();
        assert_eq!(error.code, code, "{command} {request}: {error}");
    }
}

/// The pixels of a PNG file: width, height, RGB rows.
fn decode(png: &[u8]) -> (usize, usize, Vec<u8>) {
    let mut reader = png::Decoder::new(std::io::Cursor::new(png))
        .read_info()
        .unwrap();
    let mut pixels = vec![0; reader.output_buffer_size().unwrap()];
    let info = reader.next_frame(&mut pixels).unwrap();
    assert_eq!(info.color_type, png::ColorType::Rgb);
    pixels.truncate(info.buffer_size());
    (info.width as usize, info.height as usize, pixels)
}

fn rgb(color: &Value) -> [u8; 3] {
    let hex = color.as_str().unwrap().trim_start_matches('#');
    std::array::from_fn(|i| u8::from_str_radix(&hex[2 * i..2 * i + 2], 16).unwrap())
}

#[test]
fn a_png_shows_copper_and_labels() {
    // Ten pixels a millimetre, from the board's corner.
    let request = |labels: &str, marks: Value| {
        json!({
            "region": {"box": [0, 0, 40, 20]}, "layers": ["F.Cu"], "zones": "off",
            "nets": {"exact": ["SIG"], "show": "listed"}, "width": 400,
            "labels": {"pads": labels, "parts": "none"}, "marks": marks,
        })
    };
    let draw = |request: &Value| prism_layout::render::run_png(bench(), request).unwrap();
    let (row, png) = draw(&request("none", json!([])));
    assert!(row.get("svg").is_none());
    let (width, height, pixels) = decode(&png);
    assert_eq!((width, height), (400, 200));
    let at = |pixels: &[u8], x: usize, y: usize| {
        let start = (y * width + x) * 3;
        [pixels[start], pixels[start + 1], pixels[start + 2]]
    };
    let signal = rgb(&row["legend"][0]["color"]);
    // On the track and on the dead branch; a pad is a shade lighter.
    for (x, y) in [(150, 50), (100, 40)] {
        assert_eq!(at(&pixels, x, y), signal, "{x}, {y}");
    }
    // The other net's track is not drawn.
    assert_eq!(at(&pixels, 150, 55), at(&pixels, 150, 120));
    assert_eq!(png, draw(&request("none", json!([]))).1);
    // A label's text changes pixels where nothing else is drawn.
    let mark = |text: &str| request("none", json!([{"at": [30, 14], "label": text}]));
    let (_, _, short) = decode(&draw(&mark("|")).1);
    let (_, _, long) = decode(&draw(&mark("MMMM")).1);
    let changed = short.iter().zip(&long).filter(|(a, b)| a != b).count();
    assert!(changed > 100, "{changed}");
}

#[test]
fn a_picture_has_a_bounded_size() {
    let request = |size: Value| {
        let mut request = json!({"region": {"box": [0, 0, 40, 10]}});
        request
            .as_object_mut()
            .unwrap()
            .extend(size.as_object().unwrap().clone());
        request
    };
    let size = |r: &Value| {
        let row = ask(bench(), "render-copper", r);
        (
            row["width_px"].as_u64().unwrap(),
            row["height_px"].as_u64().unwrap(),
        )
    };
    assert_eq!(size(&request(json!({"longSide": 800}))), (800, 200));
    let tall = json!({"region": {"box": [0, 0, 5, 20]}, "longSide": 800});
    assert_eq!(size(&tall), (200, 800));
    let large = request(json!({"width": 8192}));
    assert_eq!(size(&large), (8192, 2048));
    let error = prism_layout::render::run_png(bench(), &large).unwrap_err();
    assert_eq!(error.code, "picture-too-large");
}

#[test]
fn exact_names_are_no_patterns_and_may_have_no_copper() {
    let board = bench_with_odd_name();
    let draw = |names: &[&str]| {
        let request = json!({"region": "board", "nets": {"show": "listed", "exact": names}});
        ask(&board, "render-copper", &request)
    };
    let row = draw(&[ODD_NAME, "SI*", "/A+ [0] {x}(y{slash}z)", "NOPE"]);
    let drawn: Vec<&Value> = row["legend"]
        .as_array()
        .unwrap()
        .iter()
        .map(|l| &l["net"])
        .collect();
    assert_eq!(drawn, [ODD_NAME]);
    // The name as KiCad prints it finds the net too.
    let printed = draw(&["/A+ [0] {x}(y/z)*"]);
    assert_eq!(printed["legend"][0]["net"], ODD_NAME);
    // An empty list draws no net, where an absent one is a mistake.
    assert_eq!(draw(&[])["legend"], json!([]));
    let absent = json!({"region": "board", "nets": {"show": "listed"}});
    let error = try_ask(&board, "render-copper", &absent).unwrap_err();
    assert_eq!(error.code, "invalid-request");
    assert_eq!(
        row["nets_without_copper"],
        json!(["SI*", "/A+ [0] {x}(y{slash}z)", "NOPE"])
    );
}

#[test]
fn a_window_frames_the_listed_nets() {
    let region = |nets: &[&str], around: Value| {
        let request = json!({"region": {"around": around, "margin": 1}, "nets": {"show": "listed", "exact": nets}});
        try_ask(bench(), "render-copper", &request).map(|row| row["region_mm"].clone())
    };
    let listed = || json!({"listed": true});
    // AGG alone: a 0.2 mm track from (6, 5.5) to (21, 5.5).
    let track = region(&["AGG"], listed()).unwrap();
    near(&track["x"], 4.9, 1e-6);
    near(&track["width"], 17.2, 1e-6);
    // With U2, whose pad ends at x = 35.5.
    let part = region(&["AGG"], json!({"listed": true, "component": "U2"})).unwrap();
    near(&part["x"], 4.9, 1e-6);
    near(&part["width"], 36.5 - 4.9, 1e-6);
    // GND's pours cover the board; its vias and its pad do not.
    let ground = region(&["GND"], listed()).unwrap();
    near(&ground["x"], 8.7, 1e-6);
    // Nothing to frame: the board, 40 mm wide and 2 % more on each side.
    near(&region(&["NOPE"], listed()).unwrap()["width"], 41.6, 1e-6);
}

#[test]
fn the_cache_returns_the_same_answer() {
    let dir = bench_path().with_file_name("cache");
    let request = json!({"op": "area", "net": "GND"});
    let ask = |build: &[u8]| {
        let cache = Some(Cache { dir: &dir, build });
        let answer =
            prism_layout::answer_bundle(bench_path(), Command::Geometry, &request, false, cache);
        answer.unwrap().document
    };
    let run = || ask(b"one");
    let first = run();
    let entry = std::fs::read_dir(&dir)
        .unwrap()
        .next()
        .unwrap()
        .unwrap()
        .path();
    assert_eq!(first, run());
    // It is read, and a damaged entry is made again.
    std::fs::write(&entry, "{\"kept\":1}").unwrap();
    assert_eq!(run(), json!({"kept": 1}));
    // Another build never reads it.
    assert_eq!(first, ask(b"two"));
    std::fs::write(&entry, "{").unwrap();
    assert_eq!(first, run());
    assert_eq!(first, run());
}

#[test]
fn a_cached_picture_is_whole_and_a_hit_renews_it() {
    let dir = bench_path().with_file_name("cache-png");
    let request = json!({"region": "board", "width": 200});
    let run = |png: bool| {
        let cache = Some(Cache {
            dir: &dir,
            build: b"one",
        });
        prism_layout::answer_bundle(bench_path(), Command::RenderCopper, &request, png, cache)
            .unwrap()
    };
    let first = run(true);
    let files = |ending: &str| -> Vec<std::path::PathBuf> {
        let all = std::fs::read_dir(&dir).unwrap().map(|e| e.unwrap().path());
        all.filter(|p| p.extension().is_some_and(|e| e == ending))
            .collect()
    };
    let (documents, pictures) = (files("json"), files("png"));
    assert_eq!((documents.len(), pictures.len()), (1, 1));
    let old = std::time::SystemTime::UNIX_EPOCH + std::time::Duration::from_secs(1_000_000);
    for path in documents.iter().chain(&pictures) {
        let file = std::fs::File::options().append(true).open(path).unwrap();
        file.set_modified(old).unwrap();
    }
    assert_eq!(first, run(true));
    for path in documents.iter().chain(&pictures) {
        assert!(std::fs::metadata(path).unwrap().modified().unwrap() > old);
    }
    // A document without its picture is no answer.
    std::fs::remove_file(&pictures[0]).unwrap();
    assert_eq!(first, run(true));
    // The SVG of the same request is another entry.
    let svg = run(false);
    assert!(svg.png.is_none() && svg.document["svg"].is_string());
    assert_eq!(files("json").len(), 2);
}
