//! P2-02: the harness derivation (PHASE2-DESIGN §4).

mod common;

use common::{case, document};
use prism_systems::ops;
use prism_systems::sources::Sources;
use serde_json::{Value, json};

/// The `aligned` boards unmated, harnessed BASE J1 → TOP J1 through one breakout.
fn harnessed(extra: Value) -> (Value, Sources) {
    let (doc, sources, _) = case("aligned");
    let mut batch = vec![
        json!({ "op": "disconnect", "id": "m1" }),
        json!({ "op": "add-harness", "id": "h1", "name": "BASE to TOP", "defaults": { "awg": 26, "endAllowanceMm": 10 } }),
        json!({ "op": "add-harness-end", "harness": "h1", "id": "e1", "occ": "base", "conn": "J1" }),
        json!({ "op": "add-harness-end", "harness": "h1", "id": "e2", "occ": "top", "conn": "J1" }),
        json!({ "op": "add-harness-node", "harness": "h1", "id": "n1", "kind": "breakout", "name": "B1" }),
        json!({ "op": "add-bundle", "harness": "h1", "id": "b1", "a": "e1", "b": "n1", "lengthMm": 100 }),
        json!({ "op": "add-bundle", "harness": "h1", "id": "b2", "a": "n1", "b": "e2", "lengthMm": 200 }),
        json!({ "op": "add-wire", "harness": "h1", "id": "w1", "a": { "end": "e1", "cavity": "A01" },
                "b": { "end": "e2", "cavity": "A01" }, "colour": { "base": "red" } }),
        json!({ "op": "add-wire", "harness": "h1", "id": "w2", "a": { "end": "e1", "cavity": "A02" },
                "b": { "end": "e2", "cavity": "A03" }, "colour": { "base": "red" } }),
    ];
    batch.extend(extra.as_array().cloned().unwrap_or_default());
    let doc: prism_systems::document::Document = serde_json::from_value(doc).unwrap();
    let doc =
        ops::apply(&doc, &batch, "ana", "2026-12-04T00:00:00Z").unwrap_or_else(|r| panic!("{r:?}"));
    (json!(doc), sources)
}

fn view(doc: &Value, sources: &Sources) -> Value {
    json!(prism_systems::view(&document(doc), sources))
}

fn finding<'a>(view: &'a Value, key: &str) -> Option<&'a Value> {
    view["findings"]
        .as_array()
        .unwrap()
        .iter()
        .find(|f| f["key"] == key)
}

#[test]
fn wires_carry_their_pins_signal_route_and_length() {
    let (doc, sources) = harnessed(json!([]));
    let v = view(&doc, &sources);
    let h = &v["harnesses"][0];
    let w1 = &h["wires"][0];
    assert_eq!(w1["a"]["pin"]["net"], "/A_A01");
    assert_eq!(w1["signal"], "A_A01");
    assert_eq!(w1["route"], json!(["b1", "b2"]));
    assert_eq!(w1["lengthMm"], 320.0);
    assert_eq!(w1["segments"][0]["id"], "w1");
    assert_eq!(h["wires"][1]["signal"], "A_A02 / A_A03");
    assert_eq!(h["ends"][0]["cavities"][0]["wire"], "w1");
    assert_eq!(h["ends"][0]["cavities"].as_array().unwrap().len(), 120);
    let pads = h["ends"][0]["cavities"][0]["pads"].as_array().unwrap();
    assert_eq!(pads.len(), 1, "pin A01 has one pad");
    assert_eq!(pads[0].as_array().unwrap().len(), 2);
    assert_eq!(h["assemblies"].as_array().unwrap().len(), 1);
    assert_eq!(h["bundles"][0]["wires"], json!(["w1", "w2"]));
    let net = v["nets"]
        .as_array()
        .unwrap()
        .iter()
        .find(|n| Some(n["id"].as_str().unwrap()) == w1["net"].as_str())
        .unwrap();
    assert_eq!(
        net["nets"],
        json!([{ "occ": "base", "net": "/A_A01" }, { "occ": "top", "net": "/A_A01" }])
    );
}

#[test]
fn a_typed_signal_names_the_wire_until_it_is_cleared() {
    let typed = json!([{ "op": "set-wire", "harness": "h1", "id": "w2", "signal": "SENSE" }]);
    let (doc, sources) = harnessed(typed);
    assert_eq!(doc["harnesses"][0]["wires"][1]["signal"], "SENSE");
    let v = view(&doc, &sources);
    assert_eq!(v["harnesses"][0]["wires"][1]["signal"], "SENSE");
    assert_eq!(v["harnesses"][0]["wires"][1]["signalTyped"], true);
    assert_eq!(v["harnesses"][0]["wires"][0]["signalTyped"], false);
    assert_eq!(v["harnesses"][0]["wires"][0]["signal"], "A_A01");
    let cleared = json!([
        { "op": "set-wire", "harness": "h1", "id": "w2", "signal": "SENSE" },
        { "op": "set-wire", "harness": "h1", "id": "w2", "signal": null },
    ]);
    let (doc, sources) = harnessed(cleared);
    assert!(doc["harnesses"][0]["wires"][1].get("signal").is_none());
    assert_eq!(
        view(&doc, &sources)["harnesses"][0]["wires"][1]["signal"],
        "A_A02 / A_A03"
    );
}

#[test]
fn designators_count_per_kind_in_added_order_or_by_schematic_place() {
    let third = json!([{ "op": "add-wire", "harness": "h1", "id": "w3", "a": { "end": "e2", "cavity": "A05" },
                         "b": { "end": "e1", "cavity": "A05" } }]);
    let (doc, sources) = harnessed(third.clone());
    let h = &view(&doc, &sources)["harnesses"][0];
    assert_eq!(h["numbering"], "static");
    let d = &h["designators"];
    assert_eq!(
        (&d["e1"], &d["e2"], &d["n1"], &d["b2"]),
        (&json!("C1"), &json!("C2"), &json!("BP1"), &json!("B2"))
    );
    assert_eq!(
        (&d["w1"], &d["w2"], &d["w3"]),
        (&json!("W1"), &json!("W2"), &json!("W3"))
    );
    // Position: e2 sits above e1, so it is C1 and its wire comes first.
    let mut batch = third.as_array().unwrap().clone();
    batch.push(json!({ "op": "set-harness", "harness": "h1", "numbering": "position" }));
    batch.push(json!({ "op": "set-layout", "items": {
        "h1/e1": { "sch": { "x": 120, "y": 300 } }, "h1/e2": { "sch": { "x": 760, "y": 100 } } } }));
    let (doc, sources) = harnessed(json!(batch));
    assert_eq!(doc["harnesses"][0]["numbering"], "position");
    let h = &view(&doc, &sources)["harnesses"][0];
    let d = &h["designators"];
    assert_eq!((&d["e2"], &d["e1"]), (&json!("C1"), &json!("C2")));
    assert_eq!(
        (&d["w3"], &d["w1"], &d["w2"]),
        (&json!("W1"), &json!("W2"), &json!("W3"))
    );
    assert_eq!(d["n1"], "BP1", "breakouts keep added order");
}

#[test]
fn trace_follows_a_net_through_the_harness() {
    let (doc, sources) = harnessed(json!([]));
    let found =
        json!(prism_systems::view::trace(&document(&doc), &sources, "base/J1/A02").unwrap());
    let members: Vec<String> = found["members"]
        .as_array()
        .unwrap()
        .iter()
        .map(|m| {
            format!(
                "{}/{}/{}",
                m["occ"].as_str().unwrap(),
                m["conn"].as_str().unwrap(),
                m["number"].as_str().unwrap()
            )
        })
        .collect();
    assert!(members.contains(&"top/J1/A03".to_owned()), "{members:?}");
    let hops = found["hops"].as_array().unwrap();
    assert_eq!(
        (hops[0]["number"].as_str(), hops[0]["via"]["kind"].as_str()),
        (Some("A02"), Some("start"))
    );
    let far = hops
        .iter()
        .position(|h| h["occ"] == "top" && h["number"] == "A03")
        .unwrap();
    assert_eq!(hops[far]["via"]["kind"], "wire");
    assert_eq!(hops[far]["via"]["id"], "h1/w2");
    assert_eq!(hops[far]["via"]["label"], "BASE to TOP W2");
    assert_eq!(hops[far]["from"], 0);
    assert_eq!(hops.len(), members.len(), "every member is reached once");
}

#[test]
fn trace_names_the_mate_it_crosses() {
    let (doc, sources, _) = case("aligned");
    let found =
        json!(prism_systems::trace::trace(&document(&doc), &sources, "base/J1/A01").unwrap());
    let hops = found["hops"].as_array().unwrap();
    let far = hops
        .iter()
        .find(|h| h["occ"] == "top")
        .expect("reached through the mate");
    assert_eq!(
        (&far["via"]["kind"], &far["via"]["id"]),
        (&json!("mate"), &json!("m1"))
    );
}

#[test]
fn trace_passes_through_a_splice() {
    let (doc, sources) = harnessed(json!([
        { "op": "add-harness-node", "harness": "h1", "id": "s1", "kind": "splice", "name": "S1" },
        { "op": "add-wire", "harness": "h1", "id": "w3", "a": { "end": "e1", "cavity": "A04" }, "b": { "end": "s1" } },
        { "op": "add-wire", "harness": "h1", "id": "w4", "a": { "end": "s1" }, "b": { "end": "e2", "cavity": "A05" } },
    ]));
    let found =
        json!(prism_systems::trace::trace(&document(&doc), &sources, "base/J1/A04").unwrap());
    let hops = found["hops"].as_array().unwrap();
    let far = hops
        .iter()
        .find(|h| h["occ"] == "top" && h["number"] == "A05")
        .expect("reached through S1");
    assert_eq!(
        (&far["via"]["id"], &far["from"]),
        (&json!("h1/w4"), &json!(0))
    );
}

#[test]
fn findings_come_once_per_harness_or_end() {
    let (doc, sources) = harnessed(json!([
        { "op": "add-wire", "harness": "h1", "id": "w3", "a": { "end": "e1", "cavity": "Z1" }, "b": { "end": "e2", "cavity": "Z2" } },
        { "op": "add-harness-end", "harness": "h1", "id": "e3", "occ": "base", "conn": "J7" },
        { "op": "set-bundle", "harness": "h1", "bundle": "b2", "lengthMm": null },
    ]));
    let v = view(&doc, &sources);
    let codes: Vec<&str> = v["findings"]
        .as_array()
        .unwrap()
        .iter()
        .map(|f| f["key"].as_str().unwrap())
        .collect();
    for key in [
        "harness.end-missing:h1/e3",
        "harness.cavity-unknown:h1/e1",
        "harness.cavity-unknown:h1/e2",
        "harness.net-name-differs:h1",
        "harness.housing-missing:h1/e1",
        "harness.housing-missing:h1/e2",
        "harness.length-missing:h1",
    ] {
        assert!(codes.contains(&key), "{key} not in {codes:?}");
    }
    assert!(
        finding(&v, "harness.net-name-differs:h1").unwrap()["message"]
            .as_str()
            .unwrap()
            .contains("1 wires")
    );
    assert!(v["harnesses"][0]["wires"][0]["lengthMm"].is_null());
    assert!(finding(&v, "harness.route-missing:h1").is_none());
}

/// [`harnessed`] with a patch in b2, both new bundles measured and every part set.
fn patched() -> Value {
    let (doc, sources) = harnessed(json!([
        { "op": "split-bundle", "harness": "h1", "bundle": "b2",
          "node": { "id": "pc1", "kind": "patch", "name": "PC1" }, "ids": ["b3", "b4"] },
        { "op": "set-bundle", "harness": "h1", "bundle": "b3", "lengthMm": 50 },
        { "op": "set-bundle", "harness": "h1", "bundle": "b4", "lengthMm": 150 },
        { "op": "set-harness-end-parts", "harness": "h1", "end": "e1", "housing": "H-1", "contact": "C-1" },
        { "op": "set-harness-node", "harness": "h1", "node": "pc1", "plug": "PLUG-2", "receptacle": "REC-2" },
    ]));
    view(&doc, &sources)
}

#[test]
fn a_patch_splits_wires_into_segments_in_two_assemblies() {
    let v = patched();
    let h = &v["harnesses"][0];
    let ids: Vec<Value> = h["assemblies"]
        .as_array()
        .unwrap()
        .iter()
        .map(|a| a["id"].clone())
        .collect();
    assert_eq!(ids, [json!("h1.a1"), json!("h1.a2")]);
    let w1 = &h["wires"][0];
    assert_eq!(w1["segments"][0]["id"], "w1.1");
    assert_eq!(
        w1["segments"][0]["to"],
        json!({ "point": "pc1", "cavity": "1" })
    );
    // Every segment takes termination allowance at both ends (outer connector AND patch half).
    assert_eq!(w1["segments"][0]["lengthMm"], 170.0);
    assert_eq!(w1["segments"][1]["assembly"], "h1.a2");
    assert_eq!(w1["segments"][1]["lengthMm"], 170.0);
    assert_eq!(w1["lengthMm"], 340.0);
    assert_eq!(h["nodes"][1]["assemblies"], json!(["h1.a1", "h1.a2"]));
    assert!(finding(&v, "harness.patch-unset:h1").is_none());
    assert!(finding(&v, "harness.via-missing:h1").is_none());
}

#[test]
fn the_bom_is_grouped_per_assembly() {
    let v = patched();
    let bom = v["harnesses"][0]["bom"].as_array().unwrap().clone();
    let line = |kind: &str, assembly: &str| {
        bom.iter()
            .find(|l| l["kind"] == kind && l["assembly"] == assembly)
            .cloned()
            .unwrap()
    };
    assert_eq!(line("contact", "h1.a1")["quantity"], 2.0);
    assert_eq!(line("patch-plug", "h1.a1")["mpn"], "PLUG-2");
    assert_eq!(line("patch-receptacle", "h1.a2")["mpn"], "REC-2");
    assert_eq!(line("patch-contact", "h1.a1")["quantity"], 2.0);
    assert_eq!(line("patch-contact", "h1.a2")["quantity"], 2.0);
    let wire = line("wire", "h1.a2");
    assert_eq!(wire["quantity"], 340.0);
    assert_eq!(wire["refs"], json!(["w1.2", "w2.2"]));
    assert_eq!(wire["awg"], 26);
}

#[test]
fn a_wire_that_passes_a_patch_without_a_cavity_is_an_error() {
    let (doc, sources) = harnessed(json!([
        { "op": "split-bundle", "harness": "h1", "bundle": "b2",
          "node": { "id": "pc1", "kind": "patch", "name": "PC1" }, "ids": ["b3", "b4"] },
        { "op": "set-wire", "harness": "h1", "id": "w2", "via": null },
    ]));
    let v = view(&doc, &sources);
    assert_eq!(
        finding(&v, "harness.via-missing:h1").unwrap()["severity"],
        "error"
    );
}

#[test]
fn a_system_without_harnesses_shows_none() {
    let (doc, sources, _) = case("aligned");
    assert!(view(&doc, &sources).get("harnesses").is_none());
}

#[test]
fn a_jacketed_cable_numbers_its_cores_counts_once_in_the_bom_and_wants_its_shield_wired() {
    let (doc, sources) = harnessed(json!([
        { "op": "make-cable", "harness": "h1", "id": "cb1", "name": "CB1", "wires": ["w1", "w2"],
          "jacket": true, "shield": true, "mpn": "CABLE-1" },
    ]));
    let v = view(&doc, &sources);
    let h = &v["harnesses"][0];
    assert_eq!(h["wires"][1]["cable"]["label"], "CB1.2");
    assert!(finding(&v, "harness.shield-open:h1/cb1").is_some());
    let bom = h["bom"].as_array().unwrap();
    assert!(bom.iter().all(|l| l["kind"] != "wire"));
    let cable = bom.iter().find(|l| l["kind"] == "cable").unwrap();
    assert_eq!(
        (cable["mpn"].clone(), cable["quantity"].clone()),
        (json!("CABLE-1"), json!(320.0))
    );
    assert_eq!(h["cables"][0]["lengthMm"], 320.0);

    let (doc, sources) = harnessed(json!([
        { "op": "make-cable", "harness": "h1", "id": "cb1", "name": "CB1", "wires": ["w1", "w2"],
          "jacket": true, "shield": true },
        { "op": "add-wire", "harness": "h1", "id": "w3", "a": { "end": "e1", "cavity": "A04" },
          "b": { "end": "e2", "cavity": "A04" } },
        { "op": "set-wire-cable", "harness": "h1", "wire": "w3", "cable": "cb1", "core": "S" },
    ]));
    let v = view(&doc, &sources);
    assert!(finding(&v, "harness.shield-open:h1/cb1").is_none());
    let cores: Vec<&str> = v["harnesses"][0]["cables"][0]["cores"]
        .as_array()
        .unwrap()
        .iter()
        .map(|c| c["core"].as_str().unwrap())
        .collect();
    assert_eq!(cores, ["1", "2", "S"]);
}

#[test]
fn twisted_wires_stay_wire_in_the_bom_and_a_twist_action_makes_a_cable() {
    let (doc, sources) = harnessed(json!([
        { "op": "make-cable", "harness": "h1", "wires": ["w1", "w2"] },
    ]));
    let v = view(&doc, &sources);
    let h = &v["harnesses"][0];
    assert_eq!(h["wires"][0]["cable"]["label"], "CB1.1");
    assert_eq!(h["wires"][0]["cable"]["jacket"], false);
    assert!(
        h["bom"]
            .as_array()
            .unwrap()
            .iter()
            .all(|l| l["kind"] != "cable")
    );
}

#[test]
fn a_document_written_before_cables_reads_its_twists_as_cables() {
    let mut h: prism_systems::harness::Harness = serde_json::from_value(json!({
        "id": "h1", "name": "H", "retiredIds": ["cb1"],
        "wires": [
            { "id": "w1", "a": { "end": "e1", "cavity": "1" }, "b": { "end": "e2", "cavity": "1" }, "twist": "CAN" },
            { "id": "w2", "a": { "end": "e1", "cavity": "2" }, "b": { "end": "e2", "cavity": "2" } },
            { "id": "w3", "a": { "end": "e1", "cavity": "3" }, "b": { "end": "e2", "cavity": "3" }, "twist": "CAN" },
        ],
    }))
    .unwrap();
    h.upgrade();
    let h = json!(h);
    assert_eq!(
        h["cables"],
        json!([{ "id": "cb2", "name": "CAN", "jacket": false, "shield": false }])
    );
    assert_eq!(
        h["wires"][2]["cable"],
        json!({ "cable": "cb2", "core": "2" })
    );
    assert!(h["wires"][1].get("cable").is_none());
    assert!(h["wires"][0].get("twist").is_none());
}

#[test]
fn a_splice_joins_its_wires_in_one_net_and_counts_in_the_bom() {
    let (doc, sources) = harnessed(json!([
        { "op": "add-harness-node", "harness": "h1", "id": "s1", "kind": "splice", "name": "SP1" },
        { "op": "add-bundle", "harness": "h1", "id": "b3", "a": "n1", "b": "s1", "lengthMm": 20 },
        { "op": "set-wire", "harness": "h1", "id": "w1", "b": { "end": "s1" } },
        { "op": "add-wire", "harness": "h1", "id": "w3", "a": { "end": "s1" }, "b": { "end": "e2", "cavity": "A01" } },
        { "op": "add-wire", "harness": "h1", "id": "w4", "a": { "end": "s1" }, "b": { "end": "e2", "cavity": "A05" } },
    ]));
    let v = view(&doc, &sources);
    let h = &v["harnesses"][0];
    let net = |i: usize| h["wires"][i]["net"].as_str().unwrap().to_owned();
    assert_eq!(net(0), net(2));
    assert_eq!(net(0), net(3));
    assert!(!net(0).contains('~'));
    let joined = v["nets"]
        .as_array()
        .unwrap()
        .iter()
        .find(|n| n["id"] == net(0).as_str())
        .unwrap();
    assert!(
        joined["pins"]
            .as_array()
            .unwrap()
            .iter()
            .all(|p| !p.as_str().unwrap().starts_with('~'))
    );
    assert_eq!(h["nodes"][1]["kind"], "splice");
    assert_eq!(h["nodes"][1]["used"], 3);
    assert!(finding(&v, "harness.splice-unset:h1").is_some());
    assert!(finding(&v, "harness.splice-open:h1").is_none());
    assert!(
        h["bom"]
            .as_array()
            .unwrap()
            .iter()
            .any(|l| l["kind"] == "splice" && l["refs"] == json!(["s1"]))
    );
    assert!(finding(&v, "harness.cavity-unknown:h1/e1").is_none());
}

#[test]
fn connector_accessories_contacts_and_coverings_fill_the_bom() {
    let parts = json!([
        { "op": "set-harness-end-parts", "harness": "h1", "end": "e1", "housing": "H-1", "contact": "C-26", "backshell": "BS-1" },
        { "op": "set-cavity-contact", "harness": "h1", "end": "e1", "cavity": "A02", "contact": "C-20" },
        { "op": "set-end-accessory", "harness": "h1", "end": "e1", "kind": "seal", "mpn": "SEAL-1" },
        { "op": "set-end-accessory", "harness": "h1", "end": "e1", "kind": "boot", "mpn": "BOOT-1", "qty": 2 },
        { "op": "set-bundle-covering", "harness": "h1", "bundle": "b1", "covering": { "kind": "sleeve", "mpn": "SLV-1" } },
    ]);
    let (doc, sources) = harnessed(parts.clone());
    let v = view(&doc, &sources);
    let h = &v["harnesses"][0];
    let e1 = &h["ends"][0];
    let open = e1["cavities"]
        .as_array()
        .unwrap()
        .iter()
        .filter(|c| c["wire"].is_null())
        .count();
    assert!(open > 0);
    assert_eq!(e1["backshell"], "BS-1");
    assert_eq!(
        e1["accessories"]
            .as_array()
            .unwrap()
            .iter()
            .map(|a| a["kind"].as_str().unwrap())
            .collect::<Vec<_>>(),
        ["backshell", "boot", "seal"]
    );
    let a02 = e1["cavities"]
        .as_array()
        .unwrap()
        .iter()
        .find(|c| c["number"] == "A02")
        .unwrap();
    assert_eq!(a02["contact"], "C-20");
    assert!(finding(&v, "harness.plug-missing:h1/e1").is_some());
    let bom = h["bom"].as_array().unwrap();
    let line = |kind: &str, mpn: &str| {
        bom.iter()
            .find(|l| l["kind"] == kind && l["mpn"] == mpn)
            .cloned()
    };
    assert_eq!(line("contact", "C-26").unwrap()["quantity"], 1.0);
    assert_eq!(line("contact", "C-20").unwrap()["quantity"], 1.0);
    assert_eq!(line("boot", "BOOT-1").unwrap()["quantity"], 2.0);
    assert_eq!(line("backshell", "BS-1").unwrap()["quantity"], 1.0);
    let covering = line("covering", "SLV-1").unwrap();
    assert_eq!(
        (covering["quantity"].clone(), covering["unit"].clone()),
        (json!(100.0), json!("mm"))
    );
    assert_eq!(
        h["bundles"][0]["covering"],
        json!({ "kind": "sleeve", "mpn": "SLV-1" })
    );

    let mut plugged = parts.as_array().unwrap().clone();
    plugged.push(json!({ "op": "set-end-accessory", "harness": "h1", "end": "e1", "kind": "cavity-plug", "mpn": "PLUG-1" }));
    let (doc, sources) = harnessed(json!(plugged));
    let v = view(&doc, &sources);
    assert!(finding(&v, "harness.plug-missing:h1/e1").is_none());
    let plug = v["harnesses"][0]["bom"]
        .as_array()
        .unwrap()
        .iter()
        .find(|l| l["kind"] == "cavity-plug")
        .unwrap()
        .clone();
    assert_eq!(plug["quantity"], json!(open as f64));
}

#[test]
fn a_document_written_before_accessories_reads_its_backshell_as_one() {
    let mut h: prism_systems::harness::Harness = serde_json::from_value(json!({
        "id": "h1", "name": "H", "ends": [{ "id": "e1", "backshell": "BS-1", "housing": "H-1" }],
    }))
    .unwrap();
    h.upgrade();
    let h = json!(h);
    assert_eq!(
        h["ends"][0]["accessories"],
        json!([{ "kind": "backshell", "mpn": "BS-1" }])
    );
    assert!(h["ends"][0].get("backshell").is_none());
}

#[test]
fn a_shield_lands_on_a_backshell_or_floats_at_one_end() {
    let shielded = |a: Value, b: Value, backshell: bool| {
        let mut extra = vec![
            json!({ "op": "make-cable", "harness": "h1", "id": "cb1", "name": "CB1", "wires": ["w1", "w2"],
                    "jacket": true, "shield": true }),
            json!({ "op": "add-wire", "harness": "h1", "id": "w3", "a": a, "b": b }),
            json!({ "op": "set-wire-cable", "harness": "h1", "wire": "w3", "cable": "cb1", "core": "S" }),
        ];
        if backshell {
            extra.push(json!({ "op": "set-end-accessory", "harness": "h1", "end": "e1", "kind": "backshell", "mpn": "BS-1" }));
        }
        harnessed(json!(extra))
    };
    let (doc, sources) = shielded(
        json!({ "end": "e1", "termination": "backshell" }),
        json!({ "end": "e2", "termination": "open" }),
        true,
    );
    let v = view(&doc, &sources);
    let h = &v["harnesses"][0];
    let w3 = &h["wires"][2];
    assert_eq!(w3["a"]["termination"], "backshell");
    assert_eq!(w3["b"]["termination"], "open");
    assert!(w3["a"]["pin"].is_null());
    assert_eq!(w3["lengthMm"], 320.0);
    for key in [
        "harness.shield-open:h1/cb1",
        "harness.cavity-unknown:h1/e1",
        "harness.cavity-unknown:h1/e2",
        "harness.wire-open:h1",
        "harness.wire-floating:h1",
        "harness.backshell-missing:h1",
    ] {
        assert!(finding(&v, key).is_none(), "{key}");
    }
    let contacts: f64 = h["bom"]
        .as_array()
        .unwrap()
        .iter()
        .filter(|l| l["kind"] == "contact")
        .map(|l| l["quantity"].as_f64().unwrap())
        .sum();
    assert!(contacts <= 4.0);

    let (doc, sources) = shielded(
        json!({ "end": "e1", "termination": "open" }),
        json!({ "end": "e2", "termination": "open" }),
        false,
    );
    assert!(finding(&view(&doc, &sources), "harness.wire-floating:h1").is_some());

    let (doc, sources) = shielded(
        json!({ "end": "e1", "termination": "backshell" }),
        json!({ "end": "e2", "cavity": "A04" }),
        false,
    );
    assert!(finding(&view(&doc, &sources), "harness.backshell-missing:h1").is_some());
}

#[test]
fn drains_on_one_backshell_share_a_net_and_a_loose_signal_wire_is_noted() {
    let (doc, sources) = harnessed(json!([
        { "op": "set-end-accessory", "harness": "h1", "end": "e2", "kind": "backshell", "mpn": "BS-1" },
        { "op": "set-wire", "harness": "h1", "id": "w1", "b": { "end": "e2", "termination": "backshell" } },
        { "op": "set-wire", "harness": "h1", "id": "w2", "b": { "end": "e2", "termination": "backshell" } },
        { "op": "add-wire", "harness": "h1", "id": "w3", "a": { "end": "e1", "cavity": "A04" },
          "b": { "end": "e2", "termination": "open" } },
    ]));
    let v = view(&doc, &sources);
    let h = &v["harnesses"][0];
    let net = |i: usize| h["wires"][i]["net"].as_str().unwrap().to_owned();
    assert_eq!(net(0), net(1));
    assert!(!net(0).contains('~'));
    assert!(
        h["wires"][2]["net"]
            .as_str()
            .is_some_and(|n| !n.contains('~'))
    );
    assert!(finding(&v, "harness.wire-open:h1").is_some());
}

#[test]
fn wires_take_the_harness_default_gauge_and_type() {
    let (doc, sources) = harnessed(json!([
        { "op": "set-harness", "harness": "h1", "defaults": { "awg": 26, "type": "M22759/16", "endAllowanceMm": 10 } },
        { "op": "set-wire", "harness": "h1", "id": "w2", "awg": 22, "type": "M22759/32" },
    ]));
    let v = view(&doc, &sources);
    let wires = &v["harnesses"][0]["wires"];
    assert_eq!(
        (&wires[0]["awg"], &wires[0]["type"]),
        (&json!(26), &json!("M22759/16"))
    );
    assert_eq!(
        (&wires[1]["awg"], &wires[1]["type"]),
        (&json!(22), &json!("M22759/32"))
    );
}
