//! The golden boards: parity with the route-metrics projection, and answers
//! that must hold on real layouts.

use crate::support::{ask, cynthion, usb_pd};
use prism_layout::board::Board;
use prism_layout::query::route::{track_length, via_count};
use serde_json::{Value, json};

/// Every net's routed length and via count, against the committed golden of
/// `projections/route-metrics.json`.
fn route_metrics_agree(board: &Board, name: &str) {
    let path =
        crate::support::repo().join(format!("native/parity/goldens/{name}/route-metrics.json"));
    let golden: Value = serde_json::from_slice(&std::fs::read(path).unwrap()).unwrap();
    let rows = golden["nets"].as_array().unwrap();
    assert!(rows.len() > 20, "{} nets", rows.len());
    for row in rows {
        let name = row["netName"].as_str().unwrap();
        let Some(net) = board.net(name) else {
            panic!("{name} is not on the board");
        };
        let expected = row["routeLengthNm"].as_f64().unwrap() / 1e6;
        let length = track_length(board, net);
        assert!(
            (length - expected).abs() < 1e-5,
            "{name}: {length} is not {expected}"
        );
        assert_eq!(row["viaCount"], json!(via_count(board, net)), "{name}");
    }
}

#[test]
fn route_lengths_match_route_metrics_on_usb_pd() {
    route_metrics_agree(usb_pd(), "rs-usb-pd");
}

#[test]
fn route_lengths_match_route_metrics_on_cynthion() {
    route_metrics_agree(cynthion(), "rs-cynthion");
}

#[test]
fn ground_is_found_by_pin_types() {
    for board in [usb_pd(), cynthion()] {
        let digest = ask(board, "digest", &json!({}));
        let ground = digest["nets"]["ground"].as_array().unwrap();
        assert_eq!(ground.len(), 1);
        assert_eq!(ground[0]["net"], "GND");
    }
}

#[test]
fn every_routed_net_is_whole() {
    for board in [usb_pd(), cynthion()] {
        let row = ask(
            board,
            "route-topology",
            &json!({"nets": ["*"], "report": ["islands"]}),
        );
        for net in row["nets"].as_array().unwrap() {
            assert_eq!(net["islands"], json!([]), "{}", net["net"]);
        }
    }
}

#[test]
fn every_query_answers_on_a_dense_board() {
    let board = cynthion();
    for (command, request) in [
        (
            "geometry",
            json!({"op": "near", "around": {"component": "U11"}, "radius": 2}),
        ),
        ("geometry", json!({"op": "coupling", "nets": ["*"]})),
        (
            "reference-plane",
            json!({"nets": ["/AUX Port/AUX_D*"], "reference": {"nets": ["GND"]}, "sides": "nearest-one", "guard": 0.1}),
        ),
        (
            "plane-voids",
            json!({"under": {"components": ["IC1"]}, "reference": {"nets": ["GND"]}}),
        ),
        ("render-copper", json!({"region": "board", "layers": "all"})),
    ] {
        let first = ask(board, command, &request).to_string();
        assert_eq!(first, ask(board, command, &request).to_string());
    }
}
