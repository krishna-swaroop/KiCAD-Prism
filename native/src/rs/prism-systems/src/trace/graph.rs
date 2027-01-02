//! Every board and device of a system, at any depth, with its nets and what joins them.
//!
//! Packages disappear here: a mate to a package's port is a mate to the connector the port
//! exports, however deep. A board the reader may not see stays closed: no pin of it enters
//! the graph, whatever a revision froze.

use super::wires::{HarnessPart, HarnessRef, Item, LevelHarness, LevelPatch, Place, Wiring};
use crate::connector::own_name;
use crate::document::{End, Source};
use crate::out::{ConnectionOut, ConnectorOut, ExportOut, OccurrenceOut, PinOut, PinRow, View};
use crate::sources::{BoardSource, Sources, Status, board_key, revision_key};
use crate::text::{connected, py_str, short};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::{BTreeMap, HashMap, HashSet};

/// How deep packages are followed.
const MAX_DEPTH: usize = 16;

/// The parts of a view, live or frozen in a revision, that a trace reads.
#[derive(Clone, Debug, Default, Deserialize)]
pub struct Level {
    #[serde(default)]
    occurrences: Vec<LevelOccurrence>,
    #[serde(default)]
    connections: Vec<LevelConnection>,
    #[serde(default)]
    exports: Vec<LevelExport>,
    #[serde(default)]
    harnesses: Vec<LevelHarness>,
    #[serde(default)]
    patches: Vec<LevelPatch>,
}

#[derive(Clone, Debug, Deserialize)]
struct LevelOccurrence {
    id: String,
    name: String,
    kind: String,
    source: Source,
    status: String,
    #[serde(default)]
    connectors: Vec<LevelConnector>,
}

#[derive(Clone, Debug, Deserialize)]
struct LevelConnector {
    name: String,
    #[serde(default)]
    pins: Vec<LevelPin>,
}

#[derive(Clone, Debug, Deserialize)]
struct LevelPin {
    number: String,
    #[serde(default)]
    name: Option<String>,
    #[serde(default, rename = "type")]
    kind: Option<String>,
    #[serde(default)]
    net: Option<String>,
    #[serde(default)]
    group: Option<u32>,
}

#[derive(Clone, Debug, Deserialize)]
pub(super) struct LevelEnd {
    pub occ: String,
    pub conn: String,
}

#[derive(Clone, Debug, Deserialize)]
pub(super) struct LevelConnection {
    pub id: String,
    pub kind: String,
    pub a: LevelEnd,
    pub b: LevelEnd,
    status: String,
    #[serde(default)]
    pins: Vec<LevelRow>,
    #[serde(default)]
    harnesses: Vec<String>,
}

#[derive(Clone, Debug, Deserialize)]
struct LevelRow {
    a: LevelPin,
    b: LevelPin,
}

#[derive(Clone, Debug, Deserialize)]
struct LevelExport {
    name: String,
    end: LevelEnd,
    #[serde(default)]
    pins: Vec<LevelPin>,
}

/// A live view's parts, as a revision's read back from its JSON.
impl From<View> for Level {
    fn from(view: View) -> Self {
        Self {
            occurrences: view.occurrences.into_iter().map(Into::into).collect(),
            connections: view.connections.into_iter().map(Into::into).collect(),
            exports: view.exports.into_iter().map(Into::into).collect(),
            harnesses: view.harnesses.into_iter().map(Into::into).collect(),
            patches: view.patches.into_iter().map(Into::into).collect(),
        }
    }
}

impl From<OccurrenceOut> for LevelOccurrence {
    fn from(occ: OccurrenceOut) -> Self {
        let connector = |c: ConnectorOut| LevelConnector {
            name: c.name,
            pins: level_pins(c.pins),
        };
        Self {
            id: occ.id,
            name: occ.name,
            kind: occ.kind.to_owned(),
            source: occ.source,
            status: occ.status.to_owned(),
            connectors: occ.connectors.into_iter().map(connector).collect(),
        }
    }
}

impl From<ConnectionOut> for LevelConnection {
    fn from(connection: ConnectionOut) -> Self {
        let row = |row: PinRow| LevelRow {
            a: row.a.into(),
            b: row.b.into(),
        };
        Self {
            id: connection.id,
            kind: connection.kind,
            a: connection.a.into(),
            b: connection.b.into(),
            status: connection.status.to_owned(),
            pins: connection.pins.into_iter().map(row).collect(),
            harnesses: connection.harnesses,
        }
    }
}

impl From<ExportOut> for LevelExport {
    fn from(export: ExportOut) -> Self {
        Self {
            name: export.name,
            end: export.end.into(),
            pins: level_pins(export.pins),
        }
    }
}

impl From<End> for LevelEnd {
    fn from(end: End) -> Self {
        Self {
            occ: end.occ,
            conn: end.conn,
        }
    }
}

impl From<PinOut> for LevelPin {
    fn from(pin: PinOut) -> Self {
        Self {
            number: pin.number,
            name: pin.name,
            kind: pin.kind,
            net: pin.net,
            group: pin.group,
        }
    }
}

fn level_pins(pins: Vec<PinOut>) -> Vec<LevelPin> {
    pins.into_iter().map(Into::into).collect()
}

/// A package a unit sits in.
#[derive(Clone, Debug, Serialize, PartialEq, Eq)]
pub struct Within {
    pub name: String,
    pub revision: Option<i64>,
}

/// A mate or link, and the package path it is drawn in (empty in the traced system).
#[derive(Clone, Debug, Serialize, PartialEq, Eq)]
pub struct ConnectionRef {
    pub id: String,
    pub kind: String,
    pub path: String,
    /// The harnesses that carry it, and the wires crossed in each, in order.
    pub harnesses: Vec<HarnessRef>,
    /// The patch connectors gone through, by name, in order.
    pub patches: Vec<String>,
}

pub(super) struct Part {
    pub reference: String,
    pub value: Option<String>,
    pub mpn: Option<String>,
    pub dnp: bool,
    pub connector: bool,
    pub pins: Vec<usize>,
}

pub(super) struct Pin {
    pub part: usize,
    pub number: String,
    pub name: Option<String>,
    pub kind: Option<String>,
    pub net: Option<String>,
    /// A device's pins with the same group are one net inside it.
    pub group: Option<u32>,
    /// The schematic's net, when the board's copper has the pin on another.
    pub schematic_net: Option<String>,
    pub power: bool,
    pub segment: usize,
}

/// A board or device, addressed by its occurrence ids from the traced system down.
pub(super) struct Unit {
    pub id: String,
    pub name: String,
    pub kind: String,
    pub source: Source,
    pub within: Vec<Within>,
    pub parts: Vec<Part>,
    pub pins: Vec<Pin>,
    index: HashMap<(String, String), usize>,
}

impl Unit {
    fn add_part(&mut self, part: Part) -> usize {
        self.parts.push(part);
        self.parts.len() - 1
    }

    /// Several pads may carry one pin number: a repeat only fills in a net the first had not.
    fn add_pin(&mut self, pin: Pin) {
        let key = (self.parts[pin.part].reference.clone(), pin.number.clone());
        if let Some(&seen) = self.index.get(&key) {
            if self.pins[seen].net.is_none() && pin.net.is_some() {
                self.pins[seen] = pin;
            }
            return;
        }
        self.index.insert(key, self.pins.len());
        self.parts[pin.part].pins.push(self.pins.len());
        self.pins.push(pin);
    }

    pub fn pin(&self, reference: &str, number: &str) -> Option<usize> {
        self.index
            .get(&(reference.to_owned(), number.to_owned()))
            .copied()
    }
}

/// One net of one unit, or one pin that has none.
pub(super) struct Segment {
    pub unit: usize,
    pub net: Option<String>,
    pub pins: Vec<usize>,
}

/// What a connector pin meets on the other side.
pub(super) struct Crossing {
    pub unit: usize,
    pub pin: usize,
    pub connection: ConnectionRef,
}

/// A connection on a connector, seen from it; `closed` says why its far side cannot be read.
pub(super) struct Use {
    pub far: String,
    pub closed: Option<&'static str>,
    /// Its wires, not its mapping, say what each pin meets.
    pub wired: bool,
}

/// A part in a harness on a pin's wires, and the first pin past it.
pub(super) type PartOn = (HarnessPart, Option<(usize, usize)>);

/// A pin's wires lead only here: a reason, and the place.
pub(super) type DeadEnd = (&'static str, Option<String>);

enum Node {
    Unit(usize),
    Package(Box<Built>),
    Closed(&'static str),
}

struct Built {
    nodes: HashMap<String, Node>,
    ports: HashMap<String, (String, String)>,
}

impl Built {
    /// The unit and connector an end really is, through any packages; else why it cannot be read.
    fn resolve(&self, occ: &str, conn: &str) -> Result<(usize, String), &'static str> {
        match self.nodes.get(occ) {
            Some(Node::Unit(unit)) => Ok((*unit, conn.to_owned())),
            Some(Node::Package(inner)) => {
                let (occ, conn) = inner.ports.get(conn).ok_or("missing")?;
                inner.resolve(occ, conn)
            }
            Some(Node::Closed(why)) => Err(why),
            None => Err("missing"),
        }
    }
}

/// A wire or patch connector pin, in the system it is drawn in.
pub(super) struct ItemOn {
    /// The packages that system is in, by occurrence id joined by `/`; empty in the traced one.
    pub path: String,
    pub within: Vec<Within>,
    pub item: Item,
    /// The unit and pin its net comes to first.
    pub at: (usize, usize),
}

#[derive(Default)]
pub(super) struct Graph {
    pub units: Vec<Unit>,
    pub segments: Vec<Segment>,
    /// A board's design data is still being prepared, so parts and nets may be missing.
    pub pending: bool,
    /// Filled only when asked for.
    pub items: Vec<ItemOn>,
    crossings: HashMap<(usize, usize), Vec<Crossing>>,
    uses: HashMap<(usize, String), Vec<Use>>,
    dead_ends: HashMap<(usize, usize), DeadEnd>,
    /// The parts in harnesses on a pin's wires, each with the first pin past it.
    parts: HashMap<(usize, usize), Vec<PartOn>>,
    exported: HashMap<(usize, usize), String>,
    root: Option<Built>,
}

struct Reader<'a> {
    sources: &'a Sources,
    /// `systemId@revision` → the revision's frozen view, for each revision the reader may open.
    packages: &'a BTreeMap<String, Level>,
    /// The series parts a trace goes on through.
    through: &'a HashSet<&'a str>,
    /// Wires and patch connector pins are asked for by name.
    items: bool,
}

fn closed(status: &str) -> Option<&'static str> {
    match status {
        "ready" => None,
        "pending" => Some("pending"),
        "restricted" => Some("restricted"),
        _ => Some("failed"),
    }
}

impl Graph {
    /// What a segment is called: its net, or for a bought-in unit's pin the pin's own name.
    pub fn called(&self, segment: usize) -> Vec<String> {
        let s = &self.segments[segment];
        if let Some(net) = &s.net {
            return vec![crate::text::spelt(short(net)).into_owned()];
        }
        let unit = &self.units[s.unit];
        if unit.kind != "device" {
            return Vec::new();
        }
        let pins = s.pins.iter().map(|&p| &unit.pins[p]);
        pins.filter(|p| unit.parts[p.part].connector)
            .filter_map(|p| own_name(p.name.as_deref(), &p.number))
            .map(str::to_owned)
            .collect()
    }

    pub fn new(
        root: &Level,
        sources: &Sources,
        packages: &BTreeMap<String, Level>,
        through: &HashSet<&str>,
        items: bool,
    ) -> Self {
        let mut graph = Self::default();
        let reader = Reader {
            sources,
            packages,
            through,
            items,
        };
        let built = graph.level(root, &reader, "", &[], 0);
        for export in &root.exports {
            let Ok((unit, conn)) = built.resolve(&export.end.occ, &export.end.conn) else {
                continue;
            };
            for pin in &export.pins {
                if let Some(at) = graph.units[unit].pin(&conn, &pin.number) {
                    graph.exported.insert((unit, at), export.name.clone());
                }
            }
        }
        graph.root = Some(built);
        graph.join_nets();
        graph
    }

    fn level(
        &mut self,
        level: &Level,
        reader: &Reader<'_>,
        path: &str,
        within: &[Within],
        depth: usize,
    ) -> Built {
        let mut nodes = HashMap::new();
        for occ in &level.occurrences {
            let node = self.node(occ, reader, path, within, depth);
            nodes.insert(occ.id.clone(), node);
        }
        let ports = level
            .exports
            .iter()
            .map(|e| (e.name.clone(), (e.end.occ.clone(), e.end.conn.clone())))
            .collect();
        let built = Built { nodes, ports };
        for connection in &level.connections {
            self.connect(level, &built, connection, path);
        }
        let wiring = Wiring::new(&level.harnesses, &level.patches, path);
        for (from, lead) in wiring.leads(&level.connections, reader.through) {
            self.wire(level, &built, &from, lead);
        }
        for item in reader.items.then(|| wiring.items()).into_iter().flatten() {
            if let Ok(at) = self.met(&built, &item.place) {
                self.items.push(ItemOn {
                    path: path.to_owned(),
                    within: within.to_vec(),
                    item,
                    at,
                });
            }
        }
        built
    }

    fn node(
        &mut self,
        occ: &LevelOccurrence,
        reader: &Reader<'_>,
        path: &str,
        within: &[Within],
        depth: usize,
    ) -> Node {
        if let Some(why) = closed(&occ.status) {
            self.pending |= why == "pending";
            return Node::Closed(why);
        }
        let id = if path.is_empty() {
            occ.id.clone()
        } else {
            format!("{path}/{}", occ.id)
        };
        if occ.kind == "package" {
            let Some(inner) = reader.packages.get(&revision_key(&occ.source)) else {
                return Node::Closed("restricted");
            };
            if depth >= MAX_DEPTH {
                return Node::Closed("failed");
            }
            let mut deeper = within.to_vec();
            deeper.push(Within {
                name: occ.name.clone(),
                revision: occ.source.revision,
            });
            return Node::Package(Box::new(self.level(inner, reader, &id, &deeper, depth + 1)));
        }
        let mut unit = Unit {
            id,
            name: occ.name.clone(),
            kind: occ.kind.clone(),
            source: occ.source.clone(),
            within: within.to_vec(),
            parts: Vec::new(),
            pins: Vec::new(),
            index: HashMap::new(),
        };
        if occ.kind == "board" {
            // A board nobody said the reader may see is one they may not.
            match reader.sources.boards.get(&board_key(&occ.source)) {
                None => return Node::Closed("restricted"),
                Some(board) if board.status == Status::Restricted => {
                    return Node::Closed("restricted");
                }
                Some(board) => {
                    self.pending |= board.status == Status::Pending;
                    add_components(&mut unit, occ, board);
                }
            }
        }
        add_connectors(&mut unit, occ);
        self.units.push(unit);
        Node::Unit(self.units.len() - 1)
    }

    fn connect(&mut self, level: &Level, built: &Built, connection: &LevelConnection, path: &str) {
        let reference = ConnectionRef {
            id: connection.id.clone(),
            kind: connection.kind.clone(),
            path: path.to_owned(),
            harnesses: Vec::new(),
            patches: Vec::new(),
        };
        let label = |end: &LevelEnd| {
            let name = level.occurrences.iter().find(|o| o.id == end.occ);
            format!("{} {}", name.map_or(&end.occ, |o| &o.name), end.conn)
        };
        let a = built.resolve(&connection.a.occ, &connection.a.conn);
        let b = built.resolve(&connection.b.occ, &connection.b.conn);
        let pending = (connection.status == "pending").then_some("pending");
        for (near, far, end) in [(&a, &b, &connection.b), (&b, &a, &connection.a)] {
            if let Ok((unit, conn)) = near {
                self.uses
                    .entry((*unit, conn.clone()))
                    .or_default()
                    .push(Use {
                        far: label(end),
                        closed: far.as_ref().err().copied().or(pending),
                        wired: !connection.harnesses.is_empty(),
                    });
            }
        }
        let (Ok((ua, ca)), Ok((ub, cb))) = (a, b) else {
            return;
        };
        if !connection.harnesses.is_empty() {
            return;
        }
        for row in &connection.pins {
            let (Some(pa), Some(pb)) = (
                self.units[ua].pin(&ca, &row.a.number),
                self.units[ub].pin(&cb, &row.b.number),
            ) else {
                continue;
            };
            for (from, unit, pin) in [((ua, pa), ub, pb), ((ub, pb), ua, pa)] {
                self.crossings.entry(from).or_default().push(Crossing {
                    unit,
                    pin,
                    connection: reference.clone(),
                });
            }
        }
    }

    /// The pin a harness cavity meets, through any packages.
    fn met(&self, built: &Built, place: &Place) -> Result<(usize, usize), &'static str> {
        let (unit, conn) = built.resolve(&place.0, &place.1)?;
        let pin = self.units[unit].pin(&conn, &place.2).ok_or("missing")?;
        Ok((unit, pin))
    }

    /// Record what the wires on the cavity `from` lead to.
    fn wire(&mut self, level: &Level, built: &Built, from: &Place, lead: super::wires::Lead) {
        let Ok(at) = self.met(built, from) else {
            return;
        };
        let mut dead = lead.loose.first().map(|name| ("loose", Some(name.clone())));
        for (place, connection) in lead.cavities {
            match self.met(built, &place) {
                Ok((unit, pin)) => self.crossings.entry(at).or_default().push(Crossing {
                    unit,
                    pin,
                    connection,
                }),
                Err(why) => {
                    let name = level.occurrences.iter().find(|o| o.id == place.0);
                    let name = name.map_or(&place.0, |o| &o.name);
                    dead = Some((why, Some(format!("{name} {}", place.1))));
                }
            }
        }
        for part in lead.parts {
            dead.get_or_insert_with(|| ("part", Some(part.reference.clone())));
            let far = part.far.as_ref().and_then(|p| self.met(built, p).ok());
            self.parts.entry(at).or_default().push((part, far));
        }
        // A wire that comes to nothing, such as one to a splice with no other.
        let dead = dead.unwrap_or(("loose", None));
        self.dead_ends.entry(at).or_insert(dead);
    }

    pub fn dead_end(&self, unit: usize, pin: usize) -> Option<&DeadEnd> {
        self.dead_ends.get(&(unit, pin))
    }

    pub fn harness_parts(&self, unit: usize, pin: usize) -> &[PartOn] {
        self.parts.get(&(unit, pin)).map_or(&[], Vec::as_slice)
    }

    fn join_nets(&mut self) {
        for (u, unit) in self.units.iter_mut().enumerate() {
            let mut nets: HashMap<String, usize> = HashMap::new();
            let mut groups: HashMap<u32, usize> = HashMap::new();
            for (p, pin) in unit.pins.iter_mut().enumerate() {
                let next = self.segments.len();
                let at = match (&pin.net, pin.group) {
                    (Some(net), _) => *nets.entry(net.clone()).or_insert(next),
                    (None, Some(group)) => *groups.entry(group).or_insert(next),
                    (None, None) => next,
                };
                if at == next {
                    self.segments.push(Segment {
                        unit: u,
                        net: pin.net.clone(),
                        pins: Vec::new(),
                    });
                }
                self.segments[at].pins.push(p);
                pin.segment = at;
            }
        }
    }

    pub fn crossings(&self, unit: usize, pin: usize) -> &[Crossing] {
        self.crossings.get(&(unit, pin)).map_or(&[], Vec::as_slice)
    }

    pub fn uses(&self, unit: usize, connector: &str) -> &[Use] {
        self.uses
            .get(&(unit, connector.to_owned()))
            .map_or(&[], Vec::as_slice)
    }

    /// The system's own port a pin is exported as.
    pub fn exported(&self, unit: usize, pin: usize) -> Option<&str> {
        self.exported.get(&(unit, pin)).map(String::as_str)
    }

    /// The segment a pin is on. `at` may be a package, whose connectors are its ports.
    pub fn segment_of_pin(&self, at: &str, conn: &str, number: &str) -> Option<usize> {
        if let Some(unit) = self.units.iter().find(|u| u.id == at) {
            return Some(unit.pins[unit.pin(conn, number)?].segment);
        }
        let mut built = self.root.as_ref()?;
        let mut steps = at.split('/').peekable();
        while let Some(step) = steps.next() {
            match built.nodes.get(step)? {
                Node::Package(_) if steps.peek().is_none() => {
                    let (unit, conn) = built.resolve(step, conn).ok()?;
                    let unit = &self.units[unit];
                    return Some(unit.pins[unit.pin(&conn, number)?].segment);
                }
                Node::Package(inner) => built = inner,
                _ => return None,
            }
        }
        None
    }

    pub fn segment_of_net(&self, at: &str, net: &str) -> Option<usize> {
        self.segments
            .iter()
            .position(|s| s.net.as_deref() == Some(net) && self.units[s.unit].id == at)
    }
}

/// Every part of the board with its pins. A pin's net is the copper's where the board has one.
fn add_components(unit: &mut Unit, occ: &LevelOccurrence, board: &BoardSource) {
    let Some(interface) = board.interface() else {
        return;
    };
    let connectors: HashSet<&str> = occ.connectors.iter().map(|c| c.name.as_str()).collect();
    for component in &interface.components {
        let reference = match &component.reference {
            Value::Null => continue,
            other => py_str(other),
        };
        if reference.is_empty() || reference.starts_with('#') {
            continue;
        }
        let part = unit.add_part(Part {
            connector: connectors.contains(reference.as_str()),
            reference,
            value: component.value.clone().filter(|v| !v.trim().is_empty()),
            mpn: component.mpn.clone().filter(|m| !m.is_empty()),
            dnp: component.dnp,
            pins: Vec::new(),
        });
        for pin in &component.pins {
            let first = |list: &Option<Vec<String>>| {
                let found = list.iter().flatten().find(|n| connected(Some(n)));
                found.cloned()
            };
            let text = |list: &Option<Vec<String>>| {
                let found = list.iter().flatten().find(|n| !n.is_empty());
                found.cloned()
            };
            let (schematic, copper) = (first(&pin.nets), first(&pin.pcb_nets));
            unit.add_pin(Pin {
                part,
                number: py_str(&pin.pad),
                name: text(&pin.pin_names),
                kind: text(&pin.pin_types),
                schematic_net: schematic
                    .clone()
                    .filter(|s| copper.as_ref().is_some_and(|c| c != s)),
                net: copper.or(schematic),
                group: None,
                power: pin.power_net,
                segment: 0,
            });
        }
    }
}

/// The connectors the view knows and the board's data did not bring: a device's, or a board's
/// from its revision while its data is being prepared.
fn add_connectors(unit: &mut Unit, occ: &LevelOccurrence) {
    for connector in &occ.connectors {
        if unit.parts.iter().any(|p| p.reference == connector.name) {
            continue;
        }
        let part = unit.add_part(Part {
            reference: connector.name.clone(),
            value: None,
            mpn: None,
            dnp: false,
            connector: true,
            pins: Vec::new(),
        });
        for pin in &connector.pins {
            unit.add_pin(Pin {
                part,
                number: pin.number.clone(),
                name: pin.name.clone().filter(|n| !n.is_empty()),
                kind: pin.kind.clone().filter(|k| !k.is_empty()),
                net: pin.net.clone().filter(|n| connected(Some(n))),
                group: pin.group,
                schematic_net: None,
                power: false,
                segment: 0,
            });
        }
    }
}
