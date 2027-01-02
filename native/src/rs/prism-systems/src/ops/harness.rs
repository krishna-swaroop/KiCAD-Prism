//! Editing harnesses. Items are added, changed and removed by one op each, many at a time;
//! after every op the harness must hold together ([`Harness::check`]).

use super::{Batch, MAX_NAME, MAX_NOTE, Op, Reject, Step, flag, name, position, reject, text};
use crate::derive::is_reserved;
use crate::harness::{CableKind, EndKind, Harness, HarnessEnd, NodeKind, Wire, WireEnd, numbered};
use crate::patch::Stretch;
use serde::Serialize;
use serde::de::DeserializeOwned;
use serde_json::{Map, Value, json};

/// The most items one op may name.
const MAX_ITEMS: usize = 5000;
/// The longest revision of a harness's part number.
const MAX_REVISION: usize = 40;
/// The longest length or diameter, mm.
const MAX_MM: f64 = 1_000_000.0;

fn at(b: &Batch<'_>, op: &Op, field: &str) -> Step<usize> {
    position(&b.doc.harnesses, op.get(field), "harness")
}

fn refused((reason, detail): (&'static str, String)) -> Reject {
    reject(reason, detail)
}

/// Text is short and not blank; numbers are lengths, wire sizes or counts.
fn sane(field: &str, value: &Value) -> Step {
    match value {
        Value::String(text) => {
            let limit = match field {
                "note" | "text" => MAX_NOTE,
                "partRevision" => MAX_REVISION,
                _ => MAX_NAME,
            };
            if text.trim().is_empty() || text.trim() != text || text.chars().count() > limit {
                return Err(reject(
                    "invalid",
                    format!(
                        "{field} must be text of 1 to {limit} characters, with no space around it"
                    ),
                ));
            }
        }
        Value::Number(number) => {
            let n = number.as_f64().unwrap_or(f64::NAN);
            let ok = match field {
                "awg" => (-3.0..=50.0).contains(&n),
                "mm2" => n > 0.0 && n <= 1000.0,
                "quantity" => (1.0..=1000.0).contains(&n),
                "lengthMm" | "endAllowanceMm" | "stripMm" | "insertionMm" | "entryMm"
                | "extraMm" => (0.0..=MAX_MM).contains(&n),
                // Where it is, and not how much.
                "path" | "points" | "replaces" | "at" => n.abs() <= MAX_MM,
                _ => n > 0.0 && n <= MAX_MM,
            };
            if !ok {
                return Err(reject("invalid", format!("{field} is out of range")));
            }
        }
        Value::Array(items) => {
            for item in items {
                sane(field, item)?;
            }
        }
        Value::Object(fields) => {
            for (key, item) in fields {
                sane(key, item)?;
            }
        }
        Value::Null | Value::Bool(_) => {}
    }
    Ok(())
}

fn read<T: DeserializeOwned>(fields: Map<String, Value>, what: &str) -> Step<T> {
    sane(what, &Value::Object(fields.clone()))?;
    serde_json::from_value(Value::Object(fields))
        .map_err(|e| reject("invalid", format!("{what}: {e}")))
}

/// `item` with `set` laid over it: null takes a field away. The id stays.
fn patched<T: Serialize + DeserializeOwned>(
    item: &T,
    set: &Map<String, Value>,
    id: &str,
) -> Step<T> {
    let mut fields = match serde_json::to_value(item) {
        Ok(Value::Object(fields)) => fields,
        _ => Map::new(),
    };
    for (key, value) in set {
        if key == "id" || key == "kind" {
            return Err(reject("invalid", format!("{key} cannot change")));
        }
        if value.is_null() {
            fields.shift_remove(key);
        } else {
            fields.insert(key.clone(), value.clone());
        }
    }
    read(fields, id)
}

fn object<'a>(op: &'a Op, field: &str) -> Step<&'a Map<String, Value>> {
    op.get(field)
        .and_then(Value::as_object)
        .ok_or_else(|| reject("invalid", format!("{field} must be an object")))
}

fn ids(op: &Op) -> Step<Vec<String>> {
    let found: Option<Vec<String>> = op
        .get("ids")
        .and_then(Value::as_array)
        .and_then(|list| list.iter().map(|v| v.as_str().map(str::to_owned)).collect());
    found
        .filter(|list| !list.is_empty() && list.len() <= MAX_ITEMS)
        .ok_or_else(|| reject("invalid", "ids must list the items"))
}

/// The stretches an op names, each of a link that goes that way, and in no other harness.
/// A link's id alone is the whole link.
fn links(b: &Batch<'_>, value: Option<&Value>, own: &str) -> Step<Vec<Stretch>> {
    let list = value
        .and_then(Value::as_array)
        .ok_or_else(|| reject("invalid", "links must list links, or stretches of them"))?;
    let mut found: Vec<Stretch> = Vec::with_capacity(list.len());
    for item in list {
        let stretch = match item {
            Value::String(link) => Stretch {
                link: link.clone(),
                ..Stretch::default()
            },
            other => serde_json::from_value(other.clone())
                .map_err(|e| reject("invalid", format!("links: {e}")))?,
        };
        let id = json!(stretch.link);
        let link = &b.doc.connections[position(&b.doc.connections, Some(&id), "link")?];
        if link.kind != "link" {
            return Err(reject(
                "not-a-link",
                format!("{} is a mate, which has no wires", link.id),
            ));
        }
        if link.stops(&stretch).is_none() {
            return Err(reject(
                "not-found",
                format!("{} does not go that way", link.id),
            ));
        }
        let holds = |h: &&Harness| h.id != own && h.links.contains(&stretch);
        if let Some(other) = b.doc.harnesses.iter().find(holds) {
            return Err(reject(
                "in-use",
                format!("{} is in {}", link.id, other.name),
            ));
        }
        if !found.contains(&stretch) {
            found.push(stretch);
        }
    }
    Ok(found)
}

/// A new harness over `links`. `content` puts back what a removed one held.
pub(super) fn add_harness(b: &mut Batch<'_>, op: &Op) -> Step {
    let id = b.new_id(op)?;
    let name = name(op, "name")?;
    let links = links(b, op.get("links"), &id)?;
    // One taken out and put back goes on counting where it was.
    let given_out = b.doc.harness_numbers.get(&id).cloned().unwrap_or_default();
    let mut harness = match op.get("content") {
        None => Harness {
            last_numbers: given_out,
            ..Harness::default()
        },
        Some(_) => {
            let mut fields = object(op, "content")?.clone();
            fields.insert("id".into(), json!(id));
            fields.insert("name".into(), json!(name));
            fields.insert("links".into(), json!(links));
            let mut harness: Harness = read(fields, "content")?;
            harness.last_numbers = given_out;
            let given: Vec<(String, u32)> = harness
                .ids()
                .filter_map(|(id, _)| numbered(id).map(|(l, n)| (l.to_owned(), n)))
                .collect();
            for (letters, number) in given {
                let last = harness.last_numbers.entry(letters).or_insert(0);
                *last = number.max(*last);
            }
            harness
        }
    };
    (harness.id, harness.name, harness.links) = (id, name, links);
    harness.follow_links(&b.doc);
    harness.forget_missing();
    harness.check(&b.doc.patches).map_err(refused)?;
    b.reserved(&harness, |_| true)?;
    b.doc.harnesses.push(harness);
    let at = b.doc.harnesses.len() - 1;
    b.store(at, b.doc.harnesses[at].clone());
    Ok(())
}

/// The whole list an op gives in place of the harness's own; None when it names none.
fn listed<T: DeserializeOwned>(op: &Op, field: &str) -> Step<Option<Vec<T>>> {
    let Some(given) = op.get(field) else {
        return Ok(None);
    };
    sane(field, given)?;
    serde_json::from_value(given.clone())
        .map(Some)
        .map_err(|e| reject("invalid", format!("{field}: {e}")))
}

/// Rename or number a harness, or change its defaults, notes, pictures or links. With `links`,
/// `ends` puts back ends a removed link took away.
pub(super) fn set_harness(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = at(b, op, "id")?;
    let mut harness = b.edited(at);
    if op.get("name").is_some() {
        harness.name = name(op, "name")?;
    }
    for (field, own, limit) in [
        ("partNumber", &mut harness.part_number, MAX_NAME),
        ("partRevision", &mut harness.part_revision, MAX_REVISION),
    ] {
        match op.get(field) {
            None => {}
            Some(Value::Null) => *own = None,
            given => *own = Some(text(given, field, limit)?),
        }
    }
    if harness.part_number.is_none() {
        if op.get("partRevision").is_some_and(|r| !r.is_null()) {
            let detail = "partRevision needs a partNumber";
            return Err(reject("invalid", detail));
        }
        harness.part_revision = None;
    }
    if op.get("defaults").is_some() {
        harness.defaults = patched(&harness.defaults, object(op, "defaults")?, "defaults")?;
    }
    if let Some(notes) = listed(op, "notes")? {
        harness.notes = notes;
    }
    if let Some(pictures) = listed(op, "pictures")? {
        harness.pictures = pictures;
    }
    harness.say_once();
    harness.check(&b.doc.patches).map_err(refused)?;
    if op.get("links").is_some() {
        harness.links = links(b, op.get("links"), &harness.id)?;
        // Ends that went with a link come back as they were, under their own ids and where
        // they were: connectors are drawn in this order.
        for end in op
            .get("ends")
            .and_then(Value::as_array)
            .into_iter()
            .flatten()
        {
            let fields = end.as_object().cloned().unwrap_or_default();
            let end: HarnessEnd = read(fields, "ends")?;
            let after = |e: &HarnessEnd| match (numbered(&e.id), numbered(&end.id)) {
                (Some((mine, m)), Some((theirs, n))) => mine == theirs && m > n,
                _ => false,
            };
            let place = harness.ends.iter().position(after);
            harness
                .ends
                .insert(place.unwrap_or(harness.ends.len()), end);
        }
        harness.follow_links(&b.doc);
        harness
            .check(&b.doc.patches)
            .map_err(|(_, detail)| reject("in-use", detail))?;
    }
    // An end that left with its link takes its place in the layout along.
    let left = |key: &String| {
        let own = key.strip_prefix(&harness.id)?.strip_prefix('/')?;
        let was = |h: &Harness| h.ends.iter().any(|e| e.id == own);
        (was(&b.doc.harnesses[at]) && !was(&harness)).then_some(())
    };
    let gone: Vec<String> = (b.doc.layout.keys())
        .filter(|key| left(key).is_some())
        .cloned()
        .collect();
    b.doc.layout.retain(|key, _| !gone.contains(key));
    b.store(at, harness);
    Ok(())
}

/// Remove a harness; its links stay, in no harness.
pub(super) fn remove_harness(b: &mut Batch<'_>, op: &Op) -> Step {
    let harness = b.doc.harnesses.remove(at(b, op, "id")?);
    let inside = format!("{}/", harness.id);
    b.doc.layout.retain(|key, _| !key.starts_with(&inside));
    b.retire(harness.id);
    Ok(())
}

/// The lists of a harness an op can name, and the kinds in each.
macro_rules! with_list {
    ($harness:expr, $list:expr, $items:ident => $body:expr) => {
        match $list {
            "ends" => {
                let $items = &mut $harness.ends;
                $body
            }
            "nodes" => {
                let $items = &mut $harness.nodes;
                $body
            }
            "bundles" => {
                let $items = &mut $harness.bundles;
                $body
            }
            "wires" => {
                let $items = &mut $harness.wires;
                $body
            }
            "cables" => {
                let $items = &mut $harness.cables;
                $body
            }
            _ => Err(reject(
                "invalid",
                "list must be one of ends, nodes, bundles, wires, cables",
            )),
        }
    };
}

fn list(op: &Op) -> &str {
    op.get("list").and_then(Value::as_str).unwrap_or("")
}

/// The letters a new item's id takes, from its list and kind.
fn letters(list: &str, item: &Map<String, Value>) -> Step<&'static str> {
    let kind = item.get("kind").cloned().unwrap_or(Value::Null);
    let bad = |choices: &str| reject("invalid", format!("kind must be one of {choices}"));
    match list {
        "ends" => match serde_json::from_value::<EndKind>(kind) {
            Ok(EndKind::Connector | EndKind::Patch) => Err(reject(
                "invalid",
                "a connector end comes with the harness's links; add the link",
            )),
            Ok(kind) => Ok(kind.letters()),
            Err(_) => Err(bad("terminal, lead")),
        },
        "nodes" => serde_json::from_value::<NodeKind>(kind)
            .map(NodeKind::letters)
            .map_err(|_| bad("branch, splice, resistor, diode, fuse")),
        "cables" => serde_json::from_value::<CableKind>(kind)
            .map(CableKind::letters)
            .map_err(|_| bad("cable, twist")),
        "bundles" => Ok("b"),
        _ => Ok("w"),
    }
}

/// Add `items` to one of the harness's lists. An item without an id takes the next number;
/// one with an id must count on from the last, or with `restore` be one that was removed.
pub(super) fn add_items(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = at(b, op, "harness")?;
    let mut harness = b.edited(at);
    let list = list(op);
    let restore = op
        .get("restore")
        .map_or(Ok(false), |v| flag(Some(v), "restore"))?;
    let items = op
        .get("items")
        .and_then(Value::as_array)
        .filter(|i| !i.is_empty() && i.len() <= MAX_ITEMS)
        .ok_or_else(|| reject("invalid", "items must list what to add"))?;
    let mut added: Vec<String> = Vec::with_capacity(items.len());
    for item in items {
        let mut item = item
            .as_object()
            .cloned()
            .ok_or_else(|| reject("invalid", "each item is an object"))?;
        let letters = letters(list, &item)?;
        let id = match item.get("id") {
            None => harness.next_id(letters),
            Some(id) => {
                let id = id.as_str().unwrap_or("").to_owned();
                let Some((_, number)) = numbered(&id).filter(|(l, _)| *l == letters) else {
                    return Err(reject(
                        "invalid-id",
                        format!("an id here is {letters} and a number, such as {letters}1"),
                    ));
                };
                let last = harness.last_numbers.entry(letters.to_owned()).or_insert(0);
                match (number > *last, restore) {
                    (true, false) => *last = number,
                    (false, true) => {}
                    (true, true) => {
                        return Err(reject("not-found", format!("no {id} was removed")));
                    }
                    (false, false) => {
                        return Err(reject(
                            "id-retired",
                            format!("{id} was used before; ids are never reused"),
                        ));
                    }
                }
                id
            }
        };
        item.insert("id".into(), json!(id));
        with_list!(harness, list, items => { items.push(read(item, &id)?); Ok(()) })?;
        added.push(id);
    }
    if restore && list == "wires" {
        // Back where it was, not at the end: wires are listed by their numbers.
        harness
            .wires
            .sort_by_key(|w| w.id[1..].parse::<u32>().unwrap_or(u32::MAX));
    }
    harness.check(&b.doc.patches).map_err(refused)?;
    b.reserved(&harness, |w| list == "wires" && added.contains(&w.id))?;
    b.store(at, harness);
    Ok(())
}

/// Take away what `set` makes untrue of a bundle that is `length` long: how it was
/// measured, and where it runs. What someone shaped in Prism is no measure of its length, and stays.
fn outdate(set: &mut Map<String, Value>, length: Option<f64>) {
    let longer = set.get("lengthMm").is_some_and(|mm| mm.as_f64() != length);
    if longer {
        set.entry("measured").or_insert(Value::Null);
        set.entry("estimated").or_insert(Value::Null);
    }
    let given = |set: &Map<String, Value>, key| set.get(key).is_some_and(|v: &Value| !v.is_null());
    let elsewhere = set.contains_key("a") || set.contains_key("b");
    if given(set, "points") {
        // What was measured is another way round.
        set.entry("measured").or_insert(Value::Null);
    }
    if elsewhere || given(set, "path") {
        set.entry("points").or_insert(Value::Null);
        set.entry("replaces").or_insert(Value::Null);
    }
    if longer || elsewhere || given(set, "points") {
        set.entry("path").or_insert(Value::Null);
    }
}

/// Lay `set` over every item in `ids`: null takes a field away.
pub(super) fn set_items(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = at(b, op, "harness")?;
    let mut harness = b.edited(at);
    let (list, ids, set) = (list(op), ids(op)?, object(op, "set")?);
    let bound = ["occ", "conn", "patch", "half"]
        .iter()
        .any(|k| set.contains_key(*k));
    if list == "ends" && bound {
        return Err(reject(
            "invalid",
            "an end's connector comes with the harness's links",
        ));
    }
    with_list!(harness, list, items => {
        for id in &ids {
            let item = items.iter_mut().find(|i| i.id == *id)
                .ok_or_else(|| reject("not-found", format!("no {id} in {list}")))?;
            let mut set = set.clone();
            if list == "bundles" {
                let length = serde_json::to_value(&*item).ok().and_then(|i| i["lengthMm"].as_f64());
                outdate(&mut set, length);
            }
            *item = patched(item, &set, id)?;
        }
        Ok(())
    })?;
    harness.check(&b.doc.patches).map_err(refused)?;
    let moved = list == "wires" && ["a", "b", "note"].iter().any(|k| set.contains_key(*k));
    b.reserved(&harness, |w| moved && ids.contains(&w.id))?;
    b.store(at, harness);
    Ok(())
}

/// Remove items. What something else still uses is refused, naming the user.
pub(super) fn remove_items(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = at(b, op, "harness")?;
    let mut harness = b.edited(at);
    let (list, ids) = (list(op), ids(op)?);
    let fixed =
        |id: &&String| list == "ends" && harness.end(id).is_some_and(HarnessEnd::follows_links);
    if let Some(id) = ids.iter().find(fixed) {
        return Err(reject(
            "in-use",
            format!("{id} comes with a link; take the link out of the harness"),
        ));
    }
    with_list!(harness, list, items => {
        if let Some(id) = ids.iter().find(|id| !items.iter().any(|i| i.id == **id)) {
            return Err(reject("not-found", format!("no {id} in {list}")));
        }
        items.retain(|i| !ids.contains(&i.id));
        Ok(())
    })?;
    harness
        .check(&b.doc.patches)
        .map_err(|(_, detail)| reject("in-use", detail))?;
    for id in &ids {
        b.doc.layout.shift_remove(&format!("{}/{id}", harness.id));
    }
    b.store(at, harness);
    Ok(())
}

/// Take every wire at `from` to `to`; the other end of each stays.
pub(super) fn move_wires(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = at(b, op, "harness")?;
    let mut harness = b.edited(at);
    let point = |field: &str| read::<WireEnd>(object(op, field)?.clone(), field);
    let (from, to) = (point("from")?, point("to")?);
    let mut moved: Vec<String> = Vec::new();
    for wire in &mut harness.wires {
        for end in [&mut wire.a, &mut wire.b] {
            if end.same_point(&from) {
                *end = to.clone();
                moved.push(wire.id.clone());
            }
        }
    }
    if moved.is_empty() {
        return Err(reject("not-found", "no wire is there"));
    }
    harness.check(&b.doc.patches).map_err(refused)?;
    b.reserved(&harness, |w| moved.contains(&w.id))?;
    b.store(at, harness);
    Ok(())
}

impl Batch<'_> {
    /// The harness at `at`, to change and [`Batch::store`].
    pub(super) fn edited(&self, at: usize) -> Harness {
        let mut harness = self.doc.harnesses[at].clone();
        let numbers = self.doc.harness_numbers.get(&harness.id);
        harness.last_numbers = numbers.cloned().unwrap_or_default();
        harness
    }

    fn store(&mut self, at: usize, mut harness: Harness) {
        let numbers = std::mem::take(&mut harness.last_numbers);
        self.doc.harness_numbers.insert(harness.id.clone(), numbers);
        self.doc.harnesses[at] = harness;
    }

    /// Refuse a wire onto a pin its board keeps unconnected, unless the wire says why.
    fn reserved(&mut self, harness: &Harness, touched: impl Fn(&Wire) -> bool) -> Step {
        if self.sources.is_none() {
            return Ok(());
        }
        let wires = harness
            .wires
            .iter()
            .filter(|w| w.note.is_none() && touched(w));
        for wire in wires {
            for end in wire.ends() {
                let Some((occ, conn)) = harness
                    .end(&end.at)
                    .and_then(|e| Some((e.occ.as_ref()?, e.conn.as_ref()?)))
                else {
                    continue;
                };
                let pin = self
                    .connector(occ, conn)
                    .zip(end.cavity.as_deref())
                    .and_then(|(c, cavity)| c.pin(cavity));
                if pin.is_some_and(is_reserved) {
                    return Err(reject(
                        "reserved-pin",
                        format!(
                            "{conn} pin {} is marked do not connect; a wire there needs a note",
                            end.cavity.as_deref().unwrap_or("")
                        ),
                    ));
                }
            }
        }
        Ok(())
    }
}
