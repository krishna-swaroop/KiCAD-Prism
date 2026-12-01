//! Pass 4: schematic nets and their terminals from `design.json`, a port of
//! the netlist loop (semantic_index_service.py:929-1023) and
//! `_group_schematic_refs` (:721-781).
//!
//! Every named `design.json` net, in `design["nets"]` order, appends one
//! `nets` entry with its `schematicRefs` grouped by sheet instance. Each net's
//! terminals follow: the netlist's own terminal records in their order, then
//! the graphical-only pins that the netlist omitted (the stable union at
//! :968-987). The a1 additions (`pinName`, `pinType`, `schematicNetName`) are
//! from the field map's "How a golden is produced", step 1.

use super::{Placement, Placements, State, stable_uid, string};
use serde_json::{Map, Value, json};
use std::collections::BTreeMap;

/// Append every named `design.json` net and its terminals to `state.nets` and
/// `state.terminals`, and fill `netByName`, `netBySchematicUuid`,
/// `terminalByReferencePin`, `terminalBySchematicPinUuid`,
/// `state.net_index_by_name` and `state.terminal_index_by_pair`
/// (semantic_index_service.py:929-1023).
pub(super) fn project(design: &Value, placements: &Placements, state: &mut State) {
    let nets = design
        .get("nets")
        .and_then(Value::as_array)
        .map_or(&[][..], Vec::as_slice);
    for raw in nets {
        let name = string(raw.get("name"));
        if name.is_empty() {
            continue;
        }
        let empty = Map::new();
        let graphical = raw
            .get("graphical")
            .and_then(Value::as_object)
            .unwrap_or(&empty);

        let net_index = state.nets.len();
        let mut schematic_refs = group_schematic_refs(raw, &state.placement_by_legacy);
        order_like_a2(&mut schematic_refs, graphical, placements);
        // `indexes["netBySchematicUuid"]` from every placed or unplaced
        // wire/label/junction uuid, before the pins (:958-961).
        index_net_items(state, &schematic_refs, net_index);

        let pins_by_pair = pins_by_pair(graphical);
        let terminals_by_pair = terminals_by_pair(raw, &pins_by_pair);
        let net_uid = stable_uid("net", &[&name]);
        append_terminals(
            state,
            &mut schematic_refs,
            placements,
            &NetTerminals {
                pins_by_pair: &pins_by_pair,
                terminals_by_pair: &terminals_by_pair,
                net_uid: &net_uid,
                name: &name,
                net_index,
            },
        );

        let net_entry = json!({
            "netUid": net_uid,
            "name": name,
            "netClass": string(raw.get("net_class")),
            "aliases": sorted_strings(raw.get("aliases")),
            "sourceSheets": sorted_strings(raw.get("source_sheets")),
            "schematicRefs": schematic_refs,
            "pcbRefs": [{"trackUuids": [], "arcUuids": [], "viaUuids": [], "zoneUuids": [], "padUuids": []}],
            "webgpuRefs": [],
        });
        state.nets.push(net_entry);
        state.net_index_by_name.insert(name.clone(), net_index);
        state.indexes.net_by_name.insert(name, net_index);
    }
}

/// `indexes["netBySchematicUuid"]` for a net's wire, label and junction uuids
/// (semantic_index_service.py:958-961).
fn index_net_items(state: &mut State, schematic_refs: &[Value], net_index: usize) {
    for schematic_ref in schematic_refs {
        for bucket in [
            "wireUuids",
            "labelUuids",
            "junctionUuids",
            "busEntryUuids",
            "flagUuids",
        ] {
            let Some(uuids) = schematic_ref.get(bucket).and_then(Value::as_array) else {
                continue;
            };
            for source_uuid in uuids {
                state
                    .indexes
                    .net_by_schematic_uuid
                    .insert(string(Some(source_uuid)), net_index);
            }
        }
    }
}

/// `pins_by_pair`: graphical pins keyed `<designator>:<pin>`
/// (semantic_index_service.py:963-967). A pin without a designator or a
/// number (a library pin KiCad writes as `(pin "")`, such as a mounting hole's)
/// has no terminal, as in the netlist pass below.
fn pins_by_pair(graphical: &Map<String, Value>) -> OrderedMap {
    let mut pins = OrderedMap::default();
    for pin in object_list(graphical, "pins") {
        let reference = string(pin.get("designator"));
        let number = string(pin.get("pin"));
        if !reference.is_empty() && !number.is_empty() {
            pins.insert(format!("{reference}:{number}"), pin.clone());
        }
    }
    pins
}

/// `terminals_by_pair`: the netlist's terminal records, then a graphical-only
/// entry for each pin the netlist omitted (semantic_index_service.py:974-987).
fn terminals_by_pair(raw: &Value, pins_by_pair: &OrderedMap) -> OrderedMap {
    let mut terminals = OrderedMap::default();
    for raw_terminal in value_list(raw, "terminals") {
        let reference = string(raw_terminal.get("designator"));
        let pin_number = string(raw_terminal.get("pin"));
        if reference.is_empty() || pin_number.is_empty() {
            continue;
        }
        let pair = format!("{reference}:{pin_number}");
        terminals.insert(pair, raw_terminal.clone());
    }
    for (pair, _) in pins_by_pair.iter() {
        terminals.entry_or_insert_with(pair, || {
            let (reference, pin_number) = pair.split_once(':').unwrap_or(("", ""));
            json!({"designator": reference, "pin": pin_number})
        });
    }
    terminals
}

/// One net's terminals and the context [`append_terminals`] needs.
struct NetTerminals<'a> {
    pins_by_pair: &'a OrderedMap,
    terminals_by_pair: &'a OrderedMap,
    net_uid: &'a str,
    name: &'a str,
    net_index: usize,
}

/// Append one net's terminals, in `terminals_by_pair` order, to
/// `state.terminals` and fill the terminal indexes
/// (semantic_index_service.py:989-1023).
fn append_terminals(
    state: &mut State,
    schematic_refs: &mut [Value],
    placements: &Placements,
    net: &NetTerminals<'_>,
) {
    for (pair, raw_terminal) in net.terminals_by_pair.iter() {
        let reference = string(raw_terminal.get("designator"));
        let pin_number = string(raw_terminal.get("pin"));
        let pin_graphic = net.pins_by_pair.get(pair);
        // `pin_graphic.get("source_pin_id") or pin_graphic.get("svg_id")`
        // (:993).
        let pin_uuid = pin_graphic.map_or_else(String::new, |pin| {
            let source = pin.get("source_pin_id").filter(|value| truthy(value));
            string(source.or_else(|| pin.get("svg_id")))
        });

        let mut terminal = Map::new();
        terminal.insert(
            "terminalUid".to_owned(),
            Value::String(stable_uid("term", &[&reference, &pin_number])),
        );
        terminal.insert(
            "componentUid".to_owned(),
            Value::String(state.component_uid_for(&reference)),
        );
        terminal.insert("reference".to_owned(), Value::String(reference.clone()));
        terminal.insert("pin".to_owned(), Value::String(pin_number.clone()));
        // a1: the pin record's name and type, only when the netlist listed
        // the pin (`"pin_type" in raw_terminal`); a graphical-only
        // terminal has neither (D6).
        if raw_terminal.get("pin_type").is_some() {
            terminal.insert(
                "pinName".to_owned(),
                Value::String(string(raw_terminal.get("pin_name"))),
            );
            terminal.insert(
                "pinType".to_owned(),
                Value::String(string(raw_terminal.get("pin_type"))),
            );
        }
        terminal.insert("netUid".to_owned(), Value::String(net.net_uid.to_owned()));
        terminal.insert("netName".to_owned(), Value::String(net.name.to_owned()));
        // a1: the schematic netlist net's name, before the board pass and
        // the reconciliation rewrite `netName` (D7).
        terminal.insert(
            "schematicNetName".to_owned(),
            Value::String(net.name.to_owned()),
        );
        terminal.insert(
            "schematicPinUuid".to_owned(),
            Value::String(pin_uuid.clone()),
        );

        let terminal_index = state.terminals.len();
        state.terminals.push(Value::Object(terminal));
        state
            .terminal_index_by_pair
            .insert(pair.clone(), terminal_index);
        state
            .indexes
            .terminal_by_reference_pin
            .insert(pair.clone(), terminal_index);

        if !pin_uuid.is_empty() {
            append_pin_uuid(schematic_refs, placements.get(&pin_uuid), &pin_uuid);
            state
                .indexes
                .terminal_by_schematic_pin_uuid
                .insert(pin_uuid.clone(), terminal_index);
            state
                .indexes
                .net_by_schematic_uuid
                .insert(pin_uuid, net.net_index);
        }
    }
}

/// a3 (ADR amendment S §2.2): the net's items grouped by sheet instance,
/// from `design.json`'s per-occurrence lists, so an instance lists only its
/// own items. Instances in the order the net meets them; items whose
/// occurrence is unknown go to the unplaced entry, last.
fn group_schematic_refs(raw: &Value, by_legacy: &BTreeMap<String, Placement>) -> Vec<Value> {
    let mut refs: Vec<SchematicRef> = Vec::new();
    let mut unplaced = SchematicRef::unplaced();
    for occurrence in value_list(raw, "graphical_occurrences") {
        // As a2: an instance where the net has only pins adds no ref.
        let mut items = SchematicRef::unplaced();
        items.add_occurrence(occurrence);
        if items.is_empty() {
            continue;
        }
        let target = match by_legacy.get(&string(occurrence.get("sheet"))) {
            Some(placement) => {
                let slot = refs
                    .iter()
                    .position(|item| item.placement.as_ref() == Some(placement))
                    .unwrap_or_else(|| {
                        refs.push(SchematicRef::placed(placement));
                        refs.len() - 1
                    });
                &mut refs[slot]
            }
            None => &mut unplaced,
        };
        target.add_occurrence(occurrence);
    }
    let mut out: Vec<Value> = refs.iter().map(ref_to_value).collect();
    if !unplaced.is_empty() || out.is_empty() {
        out.push(ref_to_value(&unplaced));
    }
    out
}

/// Keep a2's ref order (semantic_index_service.py:748-774): the order the
/// walk over the net's wires, then labels, then junctions first meets each
/// instance, each uuid's instances in placement order. A ref only flags or
/// bus entries reach keeps its place after them; the unplaced entry stays last.
fn order_like_a2(refs: &mut [Value], graphical: &Map<String, Value>, placements: &Placements) {
    let walk = [
        "wires",
        "labels",
        "ports",
        "power_ports",
        "junctions",
        "sheet_entries",
    ]
    .into_iter()
    .flat_map(|key| object_list(graphical, key))
    .map(|uuid| string(Some(uuid)));
    let mut rank = BTreeMap::<String, usize>::new();
    for uuid in walk {
        for placement in placements.get(&uuid).into_iter().flatten() {
            let next = rank.len();
            rank.entry(placement.sheet_instance_path.clone())
                .or_insert(next);
        }
    }
    let key = |item: &Value| match item.get("sheetInstancePath").and_then(Value::as_str) {
        Some(path) => (0, rank.get(path).copied().unwrap_or(usize::MAX)),
        None => (1, 0),
    };
    refs.sort_by_key(key);
}

/// a3: every pinless schematic net (`design.json` `pinless_nets`), in order.
pub(super) fn project_pinless(design: &Value, state: &mut State) {
    for raw in value_list(design, "pinless_nets") {
        let name = string(raw.get("name"));
        if name.is_empty() {
            continue;
        }
        let schematic_refs = group_schematic_refs(raw, &state.placement_by_legacy);
        state.pinless_nets.push(json!({
            "name": name,
            "netClass": string(raw.get("net_class")),
            "schematicRefs": schematic_refs,
        }));
    }
}

/// a3: each bus wire's class (`design.json` `schematic_buses`), matched by
/// sheet instance and source uuid.
pub(super) fn project_bus_classes(design: &Value, state: &mut State) {
    let mut classes = BTreeMap::<(String, String), String>::new();
    for raw in value_list(design, "schematic_buses") {
        let Some(placement) = state.placement_by_legacy.get(&string(raw.get("sheet"))) else {
            continue;
        };
        for uuid in value_list(raw, "bus_uuids") {
            classes.insert(
                (placement.sheet_instance_path.clone(), string(Some(uuid))),
                string(raw.get("net_class")),
            );
        }
    }
    for bus in state.buses.iter_mut().filter(|bus| bus["kind"] == "bus") {
        let key = (
            string(bus.get("sheetInstancePath")),
            string(bus.get("sourceUuid")),
        );
        if let Some(class) = classes.remove(&key) {
            bus["netClass"] = Value::String(class);
        }
    }
}

/// A terminal's pin uuid is appended to the refs whose `sheetInstancePath`
/// matches one of the pin's placements, or to the first ref when none matches;
/// it never repeats (semantic_index_service.py:1008-1021).
fn append_pin_uuid(
    schematic_refs: &mut [Value],
    pin_placements: Option<&Vec<Placement>>,
    pin_uuid: &str,
) {
    let matches = |item: &Value| -> bool {
        let Some(path) = item.get("sheetInstancePath").and_then(Value::as_str) else {
            return false;
        };
        pin_placements.is_some_and(|placements| {
            placements
                .iter()
                .any(|placement| placement.sheet_instance_path == path)
        })
    };
    let matching: Vec<usize> = schematic_refs
        .iter()
        .enumerate()
        .filter(|(_, item)| matches(item))
        .map(|(index, _)| index)
        .collect();
    let targets = if matching.is_empty() {
        if schematic_refs.is_empty() {
            Vec::new()
        } else {
            vec![0]
        }
    } else {
        matching
    };
    for index in targets {
        if let Some(uuids) = schematic_refs[index]
            .get_mut("pinUuids")
            .and_then(Value::as_array_mut)
            && !uuids.iter().any(|value| value.as_str() == Some(pin_uuid))
        {
            uuids.push(Value::String(pin_uuid.to_owned()));
        }
    }
}

/// `sorted(_string(value) for value in values if _string(value))`
/// (semantic_index_service.py:939-948): the non-empty string forms, in code
/// point order.
fn sorted_strings(value: Option<&Value>) -> Vec<String> {
    let mut values: Vec<String> = value
        .and_then(Value::as_array)
        .map(|items| {
            items
                .iter()
                .map(|item| string(Some(item)))
                .filter(|item| !item.is_empty())
                .collect()
        })
        .unwrap_or_default();
    values.sort();
    values
}

/// `list(container.get(key) or ())` for the `graphical.pins` and
/// `net.terminals` arrays, whose elements stay whole `Value`s
/// (semantic_index_service.py:964, :975).
fn value_list<'a>(container: &'a Value, key: &str) -> &'a [Value] {
    container
        .get(key)
        .and_then(Value::as_array)
        .map_or(&[][..], Vec::as_slice)
}

/// `list(graphical.get(key) or ())` for the object-typed `graphical` map.
fn object_list<'a>(graphical: &'a Map<String, Value>, key: &str) -> &'a [Value] {
    graphical
        .get(key)
        .and_then(Value::as_array)
        .map_or(&[][..], Vec::as_slice)
}

/// Python truthiness of a `design.json` value, for the `a or b` form at
/// semantic_index_service.py:993.
fn truthy(value: &Value) -> bool {
    match value {
        Value::Null => false,
        Value::Bool(flag) => *flag,
        Value::Number(number) => number.as_f64().is_some_and(|number| number != 0.0),
        Value::String(text) => !text.is_empty(),
        Value::Array(items) => !items.is_empty(),
        Value::Object(object) => !object.is_empty(),
    }
}

/// One `schematicRefs` bucket before serialization; `placement` is `None` for
/// the single unplaced entry (semantic_index_service.py:741-747, :760-770).
struct SchematicRef {
    placement: Option<Placement>,
    wire_uuids: Vec<String>,
    label_uuids: Vec<String>,
    junction_uuids: Vec<String>,
    bus_entry_uuids: Vec<String>,
    flag_uuids: Vec<String>,
    pin_uuids: Vec<String>,
    label_instance_count: u64,
}

impl SchematicRef {
    fn placed(placement: &Placement) -> Self {
        Self {
            placement: Some(placement.clone()),
            ..Self::unplaced()
        }
    }

    fn unplaced() -> Self {
        Self {
            placement: None,
            wire_uuids: Vec::new(),
            label_uuids: Vec::new(),
            junction_uuids: Vec::new(),
            bus_entry_uuids: Vec::new(),
            flag_uuids: Vec::new(),
            pin_uuids: Vec::new(),
            label_instance_count: 0,
        }
    }

    fn is_empty(&self) -> bool {
        self.wire_uuids.is_empty()
            && self.label_uuids.is_empty()
            && self.junction_uuids.is_empty()
            && self.bus_entry_uuids.is_empty()
            && self.flag_uuids.is_empty()
    }

    /// One occurrence's lists: labels, then ports, then power ports; junctions,
    /// then sheet entries; each local label counted once per instance.
    fn add_occurrence(&mut self, occurrence: &Value) {
        let list = |key: &str| {
            value_list(occurrence, key)
                .iter()
                .map(|item| string(Some(item)))
        };
        let before = self.label_uuids.len();
        extend_unique(&mut self.label_uuids, list("labels"));
        self.label_instance_count += (self.label_uuids.len() - before) as u64;
        extend_unique(&mut self.wire_uuids, list("wires"));
        extend_unique(
            &mut self.label_uuids,
            list("ports").chain(list("power_ports")),
        );
        extend_unique(
            &mut self.junction_uuids,
            list("junctions").chain(list("sheet_entries")),
        );
        extend_unique(&mut self.bus_entry_uuids, list("bus_entries"));
        extend_unique(&mut self.flag_uuids, list("flags"));
    }
}

fn extend_unique(target: &mut Vec<String>, values: impl Iterator<Item = String>) {
    for value in values {
        if !value.is_empty() && !target.contains(&value) {
            target.push(value);
        }
    }
}

/// The ref as today's `{**placement, wireUuids, labelUuids, junctionUuids,
/// pinUuids, labelInstanceCount}` (semantic_index_service.py:760-770); the
/// unplaced entry carries no `sheetInstancePath`, `sheetPath` or `page`.
fn ref_to_value(item: &SchematicRef) -> Value {
    let mut object = Map::new();
    if let Some(placement) = &item.placement {
        object.insert(
            "sheetInstancePath".to_owned(),
            Value::String(placement.sheet_instance_path.clone()),
        );
        object.insert(
            "sheetPath".to_owned(),
            Value::String(placement.sheet_path.clone()),
        );
        object.insert("page".to_owned(), Value::String(placement.page.clone()));
    }
    object.insert("wireUuids".to_owned(), uuid_array(&item.wire_uuids));
    object.insert("labelUuids".to_owned(), uuid_array(&item.label_uuids));
    object.insert("junctionUuids".to_owned(), uuid_array(&item.junction_uuids));
    object.insert(
        "busEntryUuids".to_owned(),
        uuid_array(&item.bus_entry_uuids),
    );
    object.insert("flagUuids".to_owned(), uuid_array(&item.flag_uuids));
    object.insert("pinUuids".to_owned(), uuid_array(&item.pin_uuids));
    object.insert(
        "labelInstanceCount".to_owned(),
        json!(item.label_instance_count),
    );
    Value::Object(object)
}

fn uuid_array(values: &[String]) -> Value {
    Value::Array(
        values
            .iter()
            .map(|value| Value::String(value.clone()))
            .collect(),
    )
}

/// A Python `dict` for `pins_by_pair` and `terminals_by_pair`: keys in
/// first-insertion order, a later write replacing the value in place
/// (semantic_index_service.py:963-987).
#[derive(Default)]
struct OrderedMap(Vec<(String, Value)>);

impl OrderedMap {
    fn insert(&mut self, key: String, value: Value) {
        match self.0.iter_mut().find(|(name, _)| *name == key) {
            Some(entry) => entry.1 = value,
            None => self.0.push((key, value)),
        }
    }

    fn get(&self, key: &str) -> Option<&Value> {
        self.0
            .iter()
            .find(|(name, _)| name == key)
            .map(|(_, value)| value)
    }

    fn entry_or_insert_with(&mut self, key: &str, value: impl FnOnce() -> Value) {
        if self.get(key).is_none() {
            self.insert(key.to_owned(), value());
        }
    }

    fn iter(&self) -> impl Iterator<Item = (&String, &Value)> {
        self.0.iter().map(|(key, value)| (key, value))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn placement(instance_path: &str, sheet_path: &str, page: &str) -> Placement {
        Placement {
            sheet_instance_path: instance_path.to_owned(),
            sheet_path: sheet_path.to_owned(),
            page: page.to_owned(),
        }
    }

    fn by_legacy(rows: &[(&str, Placement)]) -> BTreeMap<String, Placement> {
        rows.iter()
            .map(|(legacy, placement)| ((*legacy).to_owned(), placement.clone()))
            .collect()
    }

    #[test]
    fn an_empty_net_gets_one_unplaced_entry() {
        // `if not refs: refs.append(unplaced)` (semantic_index_service.py:779-780).
        let refs = group_schematic_refs(&json!({}), &BTreeMap::new());
        assert_eq!(
            refs,
            vec![json!({
                "wireUuids": [],
                "labelUuids": [],
                "junctionUuids": [],
                "busEntryUuids": [],
                "flagUuids": [],
                "pinUuids": [],
                "labelInstanceCount": 0,
            })]
        );
    }

    #[test]
    fn refs_group_by_occurrence_in_the_order_the_net_meets_them() {
        // a3 (amendment S §2.2): each occurrence's own lists, so a sheet used
        // twice lists a net only under the instance it is on.
        let raw = json!({"graphical_occurrences": [
            {"sheet": "/A/", "wires": ["w1"], "labels": ["l1"], "flags": ["f1"]},
            {"sheet": "/B/", "wires": ["w2"], "sheet_entries": ["s1"], "bus_entries": ["e1"]},
            {"sheet": "/A/", "ports": ["p1"]},
        ]});
        let rows = [
            ("/A/", placement("/r/a", "/A/", "a.kicad_sch")),
            ("/B/", placement("/r/b", "/B/", "a.kicad_sch")),
        ];
        let refs = group_schematic_refs(&raw, &by_legacy(&rows));
        assert_eq!(refs.len(), 2);
        assert_eq!(refs[0]["sheetInstancePath"], "/r/a");
        assert_eq!(refs[0]["wireUuids"], json!(["w1"]));
        assert_eq!(refs[0]["labelUuids"], json!(["l1", "p1"]));
        assert_eq!(refs[0]["flagUuids"], json!(["f1"]));
        assert_eq!(refs[0]["labelInstanceCount"], 1);
        assert_eq!(refs[1]["sheetInstancePath"], "/r/b");
        assert_eq!(refs[1]["wireUuids"], json!(["w2"]));
        assert_eq!(refs[1]["junctionUuids"], json!(["s1"]));
        assert_eq!(refs[1]["busEntryUuids"], json!(["e1"]));
    }

    #[test]
    fn an_unknown_occurrence_goes_to_a_last_unplaced_entry() {
        let raw = json!({"graphical_occurrences": [
            {"sheet": "/A/", "wires": ["w1"]},
            {"sheet": "/gone/", "labels": ["l1", "l2"]},
        ]});
        let rows = [("/A/", placement("/r/a", "/A/", "a.kicad_sch"))];
        let refs = group_schematic_refs(&raw, &by_legacy(&rows));
        assert_eq!(refs.len(), 2);
        assert_eq!(refs[1]["wireUuids"], json!([]));
        assert_eq!(refs[1]["labelUuids"], json!(["l1", "l2"]));
        assert_eq!(refs[1]["labelInstanceCount"], 2);
        assert!(refs[1].get("sheetInstancePath").is_none());
    }

    #[test]
    fn a_pin_uuid_lands_on_the_matching_instance_or_the_first_ref() {
        // The matching refs by `sheetInstancePath`, else `schematic_refs[:1]`
        // (semantic_index_service.py:1008-1021).
        let mut refs = vec![
            ref_to_value(&SchematicRef::placed(&placement(
                "/a",
                "/A/",
                "a.kicad_sch",
            ))),
            ref_to_value(&SchematicRef::placed(&placement(
                "/b",
                "/B/",
                "b.kicad_sch",
            ))),
        ];
        let pin = vec![placement("/b", "/B/", "b.kicad_sch")];
        append_pin_uuid(&mut refs, Some(&pin), "pin-1");
        assert_eq!(refs[0]["pinUuids"], json!([]));
        assert_eq!(refs[1]["pinUuids"], json!(["pin-1"]));

        // No matching placement: the first ref.
        let mut refs = vec![
            ref_to_value(&SchematicRef::placed(&placement(
                "/a",
                "/A/",
                "a.kicad_sch",
            ))),
            ref_to_value(&SchematicRef::placed(&placement(
                "/b",
                "/B/",
                "b.kicad_sch",
            ))),
        ];
        append_pin_uuid(&mut refs, None, "pin-2");
        assert_eq!(refs[0]["pinUuids"], json!(["pin-2"]));

        // Never repeats.
        append_pin_uuid(&mut refs, None, "pin-2");
        assert_eq!(refs[0]["pinUuids"], json!(["pin-2"]));
    }

    #[test]
    fn the_ordered_map_keeps_first_insertion_order() {
        // `terminals_by_pair[pair] = raw_terminal` overwrites in place, and
        // `setdefault` appends new pairs (semantic_index_service.py:975-987).
        let mut map = OrderedMap::default();
        map.insert("A:1".to_owned(), json!(1));
        map.insert("B:2".to_owned(), json!(2));
        map.insert("A:1".to_owned(), json!(3));
        map.entry_or_insert_with("C:3", || json!(4));
        map.entry_or_insert_with("A:1", || json!(5));
        let keys: Vec<_> = map.iter().map(|(key, _)| key.as_str()).collect();
        assert_eq!(keys, ["A:1", "B:2", "C:3"]);
        assert_eq!(map.get("A:1"), Some(&json!(3)));
    }
}
