//! `layout` end to end (cli-spec.md §5.11): every query on the golden boards'
//! own bundles, the request from a file or stdin, and the failures. The
//! answers themselves are checked in `prism-layout`.

use crate::support::{binary, build_all, check_contract, fixtures, s, scratch};
use serde_json::{Value, json};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::OnceLock;

fn bundle(dir: &str) -> &'static Path {
    static BUNDLES: OnceLock<Vec<(String, PathBuf)>> = OnceLock::new();
    let bundles = BUNDLES.get_or_init(|| {
        let recordings = scratch("layout-recordings");
        fixtures(&recordings)
            .into_iter()
            .filter(|f| f.dir.ends_with("/usb-pd") || f.dir.ends_with("/cynthion"))
            .map(|mut fixture| {
                // The models stage adds nothing a layout query reads.
                fixture.glb = None;
                let out = scratch("layout-bundle");
                build_all(&fixture, &out, "4", None);
                (fixture.dir, out.join("bundle.prism"))
            })
            .collect()
    });
    let found = bundles.iter().find(|(name, _)| name.ends_with(dir));
    &found.unwrap().1
}

/// Run `layout args` with `stdin`; the exit code and the document.
fn layout(args: &[&str], stdin: &str) -> (i32, Value) {
    let mut child = Command::new(binary())
        .arg("layout")
        .args(args)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .unwrap();
    // A usage error ends the process before it reads.
    let _ = child.stdin.take().unwrap().write_all(stdin.as_bytes());
    let output = child.wait_with_output().unwrap();
    let document: Value = serde_json::from_slice(&output.stdout).unwrap();
    let code = output.status.code().unwrap();
    if code == 0 {
        assert!(output.stderr.is_empty());
    } else {
        check_contract(&document);
    }
    (code, document)
}

fn answer(board: &str, query: &str, request: &Value) -> Value {
    let args = [query, "--bundle", s(bundle(board))];
    let (code, document) = layout(&args, &request.to_string());
    assert_eq!(code, 0, "{query} {request}: {document}");
    let schema = format!("prism.layout.{}.a0", query.replace('-', "_"));
    assert_eq!(document["schema"], schema);
    document
}

#[test]
fn every_query_answers_on_the_golden_boards() {
    for (board, part, net) in [
        ("usb-pd", "U1", "Net-(J1-CC1)"),
        ("cynthion", "U11", "/AUX Port/AUX_D+"),
    ] {
        let ground = json!({"nets": ["GND"]});
        let digest = answer(board, "digest", &json!({}));
        assert_eq!(digest["nets"]["ground"][0]["net"], "GND");
        for request in [
            json!({"op": "near", "around": {"component": part}, "radius": 1}),
            json!({"op": "distance", "a": {"net": net}, "b": {"net": "GND"}}),
            json!({"op": "vias", "around": {"component": part}, "radius": 2, "groupBy": "net"}),
            json!({"op": "nearest", "from": {"component": part}, "to": {"refPattern": "^C", "netOf": "from"}, "metric": "routed"}),
            json!({"op": "area", "net": "GND"}),
            json!({"op": "coupling", "nets": [net], "gapBelow": "2w"}),
        ] {
            assert_eq!(answer(board, "geometry", &request)["op"], request["op"]);
        }
        let route = answer(board, "route-topology", &json!({"nets": [net]}));
        let row = &route["nets"][0];
        assert_eq!(
            row["routed_length_mm"],
            row["route_metrics"]["route_length_mm"]
        );
        let plane = json!({"nets": [net], "reference": ground});
        answer(board, "reference-plane", &plane);
        let voids = json!({"under": {"components": [part]}, "reference": ground});
        assert!(
            !answer(board, "plane-voids", &voids)["pads"]
                .as_array()
                .unwrap()
                .is_empty()
        );
        let picture = answer(
            board,
            "render-copper",
            &json!({"region": {"around": {"component": part}}}),
        );
        assert!(picture["svg"].as_str().unwrap().starts_with("<svg "));
    }
}

#[test]
fn a_request_file_an_svg_file_and_a_cache() {
    let dir = scratch("layout-files");
    let (request, svg, cache) = (dir.join("r.json"), dir.join("board.svg"), dir.join("cache"));
    std::fs::write(&request, r#"{"region": "board"}"#).unwrap();
    let args = [
        "render-copper",
        "--bundle",
        s(bundle("usb-pd")),
        "--request",
        s(&request),
        "--svg-out",
        s(&svg),
        "--cache-dir",
        s(&cache),
    ];
    let (code, first) = layout(&args, "");
    assert_eq!(code, 0, "{first}");
    assert_eq!(first["svg_path"], s(&svg));
    assert!(first.get("svg").is_none());
    let picture = std::fs::read(&svg).unwrap();
    assert!(picture.starts_with(b"<svg ") && picture.ends_with(b"</svg>\n"));
    std::fs::remove_file(&svg).unwrap();
    // The second answer comes from the cache and is the same.
    assert_eq!(layout(&args, ""), (0, first));
    assert_eq!(std::fs::read(&svg).unwrap(), picture);
}

#[test]
fn a_png_file() {
    let dir = scratch("layout-png");
    let (png, cache) = (dir.join("board.png"), dir.join("cache"));
    let args = [
        "render-copper",
        "--bundle",
        s(bundle("usb-pd")),
        "--png-out",
        s(&png),
        "--cache-dir",
        s(&cache),
    ];
    let request = r#"{"region": "board", "longSide": 300}"#;
    let (code, first) = layout(&args, request);
    assert_eq!(code, 0, "{first}");
    assert_eq!(first["png_path"], s(&png));
    assert!(first.get("svg").is_none());
    let picture = std::fs::read(&png).unwrap();
    assert!(picture.starts_with(b"\x89PNG\r\n\x1a\n"));
    // The header names the size the document does.
    let size = |at: usize| u32::from_be_bytes(picture[at..at + 4].try_into().unwrap());
    assert_eq!(first["width_px"], size(16));
    assert_eq!(first["height_px"], size(20));
    std::fs::remove_file(&png).unwrap();
    assert_eq!(layout(&args, request), (0, first));
    assert_eq!(std::fs::read(&png).unwrap(), picture);
}

#[test]
fn failures_are_error_documents() {
    let usb = s(bundle("usb-pd"));
    let codes = |args: &[&str], stdin: &str| {
        let (exit, document) = layout(args, stdin);
        (exit, document["code"].as_str().unwrap().to_owned())
    };
    let is = |exit: i32, code: &str| (exit, code.to_owned());
    assert_eq!(codes(&["fly"], ""), is(2, "unknown-command"));
    assert_eq!(codes(&["digest"], ""), is(2, "usage"));
    assert_eq!(
        codes(&["digest", "--bundle", usb, "--svg-out", "x"], ""),
        is(2, "usage")
    );
    let both = ["--svg-out", "x", "--png-out", "y"];
    let mut args = vec!["render-copper", "--bundle", usb];
    args.extend(both);
    assert_eq!(
        codes(&args, r#"{"region":"board"}"#),
        is(2, "option-conflict")
    );
    assert_eq!(
        codes(&["digest", "--bundle", usb, "--cache-dir"], ""),
        is(2, "usage")
    );
    assert_eq!(
        codes(&["digest", "--bundle", "no.prism"], ""),
        is(3, "input-not-found")
    );
    assert_eq!(
        codes(&["digest", "--bundle", usb], "{"),
        is(3, "input-invalid")
    );
    assert_eq!(
        codes(&["digest", "--bundle", usb, "--request", "no.json"], ""),
        is(3, "input-not-found")
    );
    assert_eq!(
        codes(
            &["geometry", "--bundle", usb],
            r#"{"op":"area","net":"NOPE"}"#
        ),
        is(3, "unknown-net")
    );
    let broken = scratch("layout-broken").join("b.prism");
    std::fs::write(&broken, "no archive").unwrap();
    assert_eq!(
        codes(&["digest", "--bundle", s(&broken)], ""),
        is(3, "bundle-invalid")
    );
}
