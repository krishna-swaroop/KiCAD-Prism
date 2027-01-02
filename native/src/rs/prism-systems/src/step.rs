//! The parts of a STEP assembly: what each is called, where it sits, and one of them as a file of its own.
//!
//! Reads the exchange structure only, never the geometry, so a satellite of several hundred
//! megabytes takes seconds. Paths are product names from the top down; the second and later
//! of several siblings with one name get `[2]`, `[3]`…, in file order.

use crate::pose::{Pose, Vec3};
use serde::Serialize;
use std::collections::{HashMap, HashSet};
use std::io::{self, Write};
use std::ops::Range;

/// More placements than this are not listed.
pub const MAX_PLACEMENTS: usize = 50_000;
const MAX_DEPTH: usize = 64;
/// The longest name kept, in characters.
const MAX_NAME: usize = 200;

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Unreadable(pub &'static str);

/// One placed part or assembly.
#[derive(Clone, Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Placement {
    pub path: String,
    pub name: String,
    /// The placement that holds it, by its position in the list; none at the top.
    pub parent: Option<usize>,
    /// Where it is in the whole assembly.
    #[serde(flatten)]
    pub pose: Pose,
    /// Where its first part with a shape is: an assembly's own place says little, since many are
    /// left at the origin and hold parts that are not.
    pub anchor: Pose,
    /// How many placements it holds itself.
    pub children: usize,
    /// It, or something in it, has a shape.
    pub shape: bool,
    #[serde(skip)]
    product: u32,
}

#[derive(Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Tree {
    /// The whole assembly's name.
    pub name: String,
    pub placements: Vec<Placement>,
}

struct Child {
    usage: u32,
    product: u32,
    pose: Pose,
    /// Its placement and shape records, to copy.
    records: Vec<u32>,
}

pub struct Step<'a> {
    text: &'a [u8],
    /// By id, sorted.
    records: Vec<(u32, Range<usize>)>,
    names: HashMap<u32, String>,
    children: HashMap<u32, Vec<Child>>,
    /// Product definition → the records that give it its shape, its own shape record first.
    shapes: HashMap<u32, Vec<u32>>,
    /// Products with geometry of their own.
    drawn: HashSet<u32>,
    styled_by_item: HashMap<u32, Vec<(usize, u32)>>,
    root: u32,
    tree: Vec<Placement>,
}

const EMPTY: Unreadable = Unreadable("no-parts");

/// Where the record that starts at `from` ends: its `;` outside strings and comments.
fn record_end(text: &[u8], from: usize) -> Option<usize> {
    let mut i = from;
    while i < text.len() {
        match text[i] {
            b';' => return Some(i),
            b'\'' => i += 1 + text[i + 1..].iter().position(|c| *c == b'\'')?,
            b'/' if text.get(i + 1) == Some(&b'*') => i += 2 + find(&text[i + 2..], b"*/")? + 1,
            _ => {}
        }
        i += 1;
    }
    None
}

fn find(text: &[u8], what: &[u8]) -> Option<usize> {
    text.windows(what.len()).position(|w| w == what)
}

/// A record's keyword, and what is between its outer brackets. A complex record has no keyword.
fn head(record: &[u8]) -> (&[u8], &[u8]) {
    let open = record
        .iter()
        .position(|c| *c == b'(')
        .unwrap_or(record.len());
    let close = record
        .iter()
        .rposition(|c| *c == b')')
        .unwrap_or(record.len());
    let inner = record.get(open + 1..close).unwrap_or_default();
    (record[..open].trim_ascii(), inner)
}

/// Arguments at the top level of a list.
fn arguments(list: &[u8]) -> Vec<&[u8]> {
    let (mut found, mut depth, mut quoted, mut from) = (Vec::new(), 0usize, false, 0);
    for (i, c) in list.iter().enumerate() {
        match c {
            b'\'' => quoted = !quoted,
            _ if quoted => {}
            b'(' => depth += 1,
            b')' => depth = depth.saturating_sub(1),
            b',' if depth == 0 => {
                found.push(list[from..i].trim_ascii());
                from = i + 1;
            }
            _ => {}
        }
    }
    found.push(list[from..].trim_ascii());
    found
}

/// The ids a record names, outside strings, with where each number is.
fn references(record: &[u8]) -> Vec<(u32, Range<usize>)> {
    let (mut found, mut quoted, mut i) = (Vec::new(), false, 0);
    while i < record.len() {
        match record[i] {
            b'\'' => quoted = !quoted,
            b'#' if !quoted => {
                let digits = record[i + 1..]
                    .iter()
                    .take_while(|c| c.is_ascii_digit())
                    .count();
                let at = i + 1..i + 1 + digits;
                if let Some(id) = number(&record[at.clone()]) {
                    found.push((id, at.clone()));
                }
                i = at.end;
                continue;
            }
            _ => {}
        }
        i += 1;
    }
    found
}

fn number<T: std::str::FromStr>(text: &[u8]) -> Option<T> {
    std::str::from_utf8(text).ok()?.trim().parse().ok()
}

fn id(argument: Option<&&[u8]>) -> Option<u32> {
    number(argument?.strip_prefix(b"#")?)
}

/// A string as people read it: doubled quotes and the `\X2\`, `\X\` and `\S\` escapes undone.
fn string(argument: Option<&&[u8]>) -> String {
    let Some(raw) = argument.and_then(|a| a.strip_prefix(b"'")?.strip_suffix(b"'")) else {
        return String::new();
    };
    let raw = String::from_utf8_lossy(raw).replace("''", "'");
    let (mut out, mut rest) = (String::new(), raw.as_str());
    while let Some(at) = rest.find('\\') {
        out.push_str(&rest[..at]);
        rest = &rest[at..];
        if let Some((hex, after)) = rest
            .strip_prefix("\\X2\\")
            .and_then(|r| r.split_once("\\X0\\"))
        {
            let units: Vec<u16> = hex
                .as_bytes()
                .chunks(4)
                .filter_map(|c| u16::from_str_radix(std::str::from_utf8(c).ok()?, 16).ok())
                .collect();
            out.push_str(&String::from_utf16_lossy(&units));
            rest = after;
        } else if let Some((byte, after)) = rest
            .strip_prefix("\\X\\")
            .and_then(|r| Some((u8::from_str_radix(r.get(..2)?, 16).ok()?, r.get(2..)?)))
        {
            out.push(char::from(byte));
            rest = after;
        } else if let Some(c) = rest
            .strip_prefix("\\S\\")
            .and_then(|r| r.chars().next())
            .filter(char::is_ascii)
        {
            out.push(char::from(c as u8 + 128));
            rest = &rest[4..];
        } else {
            out.push('\\');
            rest = &rest[1..];
        }
    }
    out.push_str(rest);
    out.split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .chars()
        .take(MAX_NAME)
        .collect()
}

/// The arguments of `keyword` inside a complex record.
fn part<'a>(record: &'a [u8], keyword: &[u8]) -> Option<Vec<&'a [u8]>> {
    let mut from = 0;
    loop {
        let at = from + find(&record[from..], keyword)?;
        let after = record[at + keyword.len()..].trim_ascii_start();
        let whole = at == 0 || !(record[at - 1].is_ascii_alphanumeric() || record[at - 1] == b'_');
        if whole && after.first() == Some(&b'(') {
            let (mut depth, mut quoted) = (0usize, false);
            for (i, c) in after.iter().enumerate() {
                match c {
                    b'\'' => quoted = !quoted,
                    b'(' if !quoted => depth += 1,
                    b')' if !quoted => {
                        depth -= 1;
                        if depth == 0 {
                            return Some(arguments(&after[1..i]));
                        }
                    }
                    _ => {}
                }
            }
            return None;
        }
        from = at + keyword.len();
    }
}

fn unit(v: Vec3) -> Option<Vec3> {
    let n = v.iter().map(|c| c * c).sum::<f64>().sqrt();
    (n.is_finite() && n > 1e-12).then(|| v.map(|c| c / n))
}

fn cross(a: Vec3, b: Vec3) -> Vec3 {
    [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ]
}

/// The frame whose Z is `z` and whose X is as near `x` as that allows.
fn frame(at: Vec3, z: Vec3, x: Option<Vec3>) -> Option<Pose> {
    let z = unit(z)?;
    let square = |x: Vec3| {
        let along: f64 = (0..3).map(|i| x[i] * z[i]).sum();
        unit([0, 1, 2].map(|i| x[i] - along * z[i]))
    };
    let x = x
        .and_then(square)
        .or_else(|| square([1.0, 0.0, 0.0]))
        .or_else(|| square([0.0, 1.0, 0.0]))?;
    let y = cross(z, x);
    // The columns are X, Y and Z; take the quaternion from its largest part.
    let (t, d) = (x[0] + y[1] + z[2], [x[0], y[1], z[2]]);
    let rotation = if t > 0.0 {
        let s = (t + 1.0).sqrt() * 2.0;
        [
            (y[2] - z[1]) / s,
            (z[0] - x[2]) / s,
            (x[1] - y[0]) / s,
            s / 4.0,
        ]
    } else if d[0] >= d[1] && d[0] >= d[2] {
        let s = (1.0 + d[0] - d[1] - d[2]).sqrt() * 2.0;
        [
            s / 4.0,
            (y[0] + x[1]) / s,
            (z[0] + x[2]) / s,
            (y[2] - z[1]) / s,
        ]
    } else if d[1] >= d[2] {
        let s = (1.0 + d[1] - d[0] - d[2]).sqrt() * 2.0;
        [
            (y[0] + x[1]) / s,
            s / 4.0,
            (z[1] + y[2]) / s,
            (z[0] - x[2]) / s,
        ]
    } else {
        let s = (1.0 + d[2] - d[0] - d[1]).sqrt() * 2.0;
        [
            (z[0] + x[2]) / s,
            (z[1] + y[2]) / s,
            s / 4.0,
            (x[1] - y[0]) / s,
        ]
    };
    Some(Pose {
        translation_mm: at,
        rotation,
    })
}

/// The records worth looking at, by keyword.
#[derive(Default)]
struct Kinds {
    products: Vec<u32>,
    formations: Vec<u32>,
    definitions: Vec<u32>,
    usages: Vec<u32>,
    property_shapes: Vec<u32>,
    shape_definitions: Vec<u32>,
    placed_shapes: Vec<u32>,
    related: Vec<u32>,
    styled: Vec<u32>,
}

impl<'a> Step<'a> {
    pub fn read(text: &'a [u8]) -> Result<Self, Unreadable> {
        if !text.trim_ascii_start().starts_with(b"ISO-10303-21") {
            return Err(Unreadable("not-step"));
        }
        let mut step = Step {
            text,
            records: Vec::new(),
            names: HashMap::new(),
            children: HashMap::new(),
            shapes: HashMap::new(),
            drawn: HashSet::new(),
            styled_by_item: HashMap::new(),
            root: 0,
            tree: Vec::new(),
        };
        let kinds = step.index()?;
        step.assemble(&kinds)?;
        let mut styled_by_item: HashMap<u32, Vec<(usize, u32)>> = HashMap::new();
        for (pos, &s) in kinds.styled.iter().enumerate() {
            if let Some(item) = id(step.arguments(s).get(2)) {
                styled_by_item.entry(item).or_default().push((pos, s));
            }
        }
        step.styled_by_item = styled_by_item;
        Ok(step)
    }

    fn index(&mut self) -> Result<Kinds, Unreadable> {
        let text = self.text;
        let mut at = find(text, b"DATA").ok_or(EMPTY)?;
        at = record_end(text, at).ok_or(EMPTY)? + 1;
        let mut kinds = Kinds::default();
        while let Some(end) = record_end(text, at) {
            let mut line = text[at..end].trim_ascii();
            while line.starts_with(b"/*") {
                line = line[2 + find(&line[2..], b"*/").ok_or(EMPTY)? + 2..].trim_ascii_start();
            }
            at = end + 1;
            let Some(own) = line.strip_prefix(b"#") else {
                continue;
            };
            let Some(eq) = own.iter().position(|c| *c == b'=') else {
                continue;
            };
            let Some(id) = number::<u32>(&own[..eq]) else {
                continue;
            };
            let body = own[eq + 1..].trim_ascii();
            let start = body.as_ptr() as usize - text.as_ptr() as usize;
            self.records.push((id, start..start + body.len()));
            let list = match head(body).0 {
                b"PRODUCT" => &mut kinds.products,
                b"PRODUCT_DEFINITION_FORMATION"
                | b"PRODUCT_DEFINITION_FORMATION_WITH_SPECIFIED_SOURCE" => &mut kinds.formations,
                b"PRODUCT_DEFINITION" | b"PRODUCT_DEFINITION_WITH_ASSOCIATED_DOCUMENTS" => {
                    &mut kinds.definitions
                }
                b"NEXT_ASSEMBLY_USAGE_OCCURRENCE" => &mut kinds.usages,
                b"PRODUCT_DEFINITION_SHAPE" => &mut kinds.property_shapes,
                b"SHAPE_DEFINITION_REPRESENTATION" => &mut kinds.shape_definitions,
                b"CONTEXT_DEPENDENT_SHAPE_REPRESENTATION" => &mut kinds.placed_shapes,
                b"SHAPE_REPRESENTATION_RELATIONSHIP" => &mut kinds.related,
                b"STYLED_ITEM" | b"OVER_RIDING_STYLED_ITEM" => &mut kinds.styled,
                _ => continue,
            };
            list.push(id);
        }
        self.records.sort_unstable_by_key(|r| r.0);
        self.records.dedup_by_key(|r| r.0);
        Ok(kinds)
    }

    fn record(&self, id: u32) -> Option<&'a [u8]> {
        let at = self.records.binary_search_by_key(&id, |r| r.0).ok()?;
        self.text.get(self.records[at].1.clone())
    }

    fn arguments(&self, id: u32) -> Vec<&'a [u8]> {
        self.record(id)
            .map_or_else(Vec::new, |r| arguments(head(r).1))
    }

    fn vector(&self, id: Option<u32>) -> Option<Vec3> {
        let list = *self.arguments(id?).get(1)?;
        let parts: Vec<f64> = arguments(list.strip_prefix(b"(")?.strip_suffix(b")")?)
            .into_iter()
            .filter_map(number)
            .collect();
        parts.try_into().ok()
    }

    fn axes(&self, id: u32, scale: f64) -> Option<Pose> {
        let args = self.arguments(id);
        let one = |i: usize| self::id(args.get(i));
        let at = self.vector(one(1))?.map(|c| c * scale);
        frame(
            at,
            self.vector(one(2)).unwrap_or([0.0, 0.0, 1.0]),
            self.vector(one(3)),
        )
    }

    /// How many millimetres the lengths of a representation are in.
    fn scale(&self, representation: u32) -> f64 {
        let context = self
            .arguments(representation)
            .get(2)
            .and_then(|a| id(Some(a)));
        let units = context
            .and_then(|c| part(self.record(c)?, b"GLOBAL_UNIT_ASSIGNED_CONTEXT"))
            .unwrap_or_default();
        let listed = units.first().copied().unwrap_or_default();
        references(listed)
            .into_iter()
            .find_map(|(u, _)| self.unit(u, 0))
            .unwrap_or(1.0)
    }

    fn unit(&self, id: u32, depth: usize) -> Option<f64> {
        let record = self.record(id)?;
        part(record, b"LENGTH_UNIT")?;
        if let Some(si) = part(record, b"SI_UNIT") {
            return Some(match *si.first()? {
                b".MILLI." => 1.0,
                b".CENTI." => 10.0,
                b".DECI." => 100.0,
                b".MICRO." => 0.001,
                b".KILO." => 1e6,
                _ => 1000.0,
            });
        }
        // An inch and the like: so many of another unit.
        let of = part(record, b"CONVERSION_BASED_UNIT")?;
        let args = self.arguments(self::id(of.get(1))?);
        let many = args.first()?;
        let open = many.iter().position(|c| *c == b'(')?;
        let many: f64 = number(many.get(open + 1..many.len() - 1)?)?;
        let base = (depth < 4).then(|| self.unit(self::id(args.get(1))?, depth + 1))??;
        Some(many * base)
    }

    fn assemble(&mut self, kinds: &Kinds) -> Result<(), Unreadable> {
        self.name(kinds);
        // What each shape property belongs to: a product, or the use of one in another.
        let owner: HashMap<u32, u32> = kinds
            .property_shapes
            .iter()
            .filter_map(|s| Some((*s, id(self.arguments(*s).get(2))?)))
            .collect();
        let represented = self.shape(kinds, &owner);
        let held = self.hold(kinds, &owner, &represented);
        let tops: Vec<u32> = kinds
            .definitions
            .iter()
            .copied()
            .filter(|d| self.names.contains_key(d) && !held.contains(d))
            .collect();
        // A loose part beside the assembly is not what the file is about.
        self.root = tops
            .into_iter()
            .max_by_key(|d| {
                (
                    self.children.get(d).map_or(0, Vec::len),
                    std::cmp::Reverse(*d),
                )
            })
            .ok_or(EMPTY)?;
        let mut list = Vec::new();
        self.walk(self.root, None, &Pose::IDENTITY, 0, &mut list)?;
        self.tree = list;
        Ok(())
    }

    /// The name of each product definition.
    fn name(&mut self, kinds: &Kinds) {
        let named: HashMap<u32, String> = kinds
            .products
            .iter()
            .map(|p| {
                let args = self.arguments(*p);
                let name = string(args.get(1));
                let name = if name.is_empty() {
                    string(args.first())
                } else {
                    name
                };
                (
                    *p,
                    if name.is_empty() {
                        "Part".to_owned()
                    } else {
                        name
                    },
                )
            })
            .collect();
        let formed: HashMap<u32, u32> = kinds
            .formations
            .iter()
            .filter_map(|f| Some((*f, id(self.arguments(*f).get(2))?)))
            .collect();
        for d in &kinds.definitions {
            let product = id(self.arguments(*d).get(2)).and_then(|f| formed.get(&f));
            if let Some(name) = product.and_then(|p| named.get(p)) {
                self.names.insert(*d, name.clone());
            }
        }
    }

    /// The records that draw each product. Returns the shape each is placed by.
    fn shape(&mut self, kinds: &Kinds, owner: &HashMap<u32, u32>) -> HashMap<u32, u32> {
        let mut related: HashMap<u32, Vec<u32>> = HashMap::new();
        for r in &kinds.related {
            let args = self.arguments(*r);
            for end in [id(args.get(2)), id(args.get(3))].into_iter().flatten() {
                related.entry(end).or_default().push(*r);
            }
        }
        let mut represented: HashMap<u32, u32> = HashMap::new();
        for s in &kinds.shape_definitions {
            let args = self.arguments(*s);
            let (Some(property), Some(shape)) = (id(args.first()), id(args.get(1))) else {
                continue;
            };
            let Some(product) = owner.get(&property).filter(|p| self.names.contains_key(p)) else {
                continue;
            };
            represented.entry(*product).or_insert(shape);
            let records = [*s]
                .into_iter()
                .chain(related.get(&shape).into_iter().flatten().copied());
            self.shapes.entry(*product).or_default().extend(records);
            let kin = related.get(&shape).into_iter().flatten().flat_map(|r| {
                let args = self.arguments(*r);
                [id(args.get(2)), id(args.get(3))]
            });
            if kin.flatten().chain([shape]).any(|r| self.has_geometry(r)) {
                self.drawn.insert(*product);
            }
        }
        represented
    }

    /// What each product holds, and where. Returns everything held.
    fn hold(
        &mut self,
        kinds: &Kinds,
        owner: &HashMap<u32, u32>,
        represented: &HashMap<u32, u32>,
    ) -> HashSet<u32> {
        let mut placed: HashMap<u32, (u32, u32)> = HashMap::new();
        for p in &kinds.placed_shapes {
            let args = self.arguments(*p);
            if let (Some(relation), Some(usage)) = (
                id(args.first()),
                id(args.get(1)).and_then(|s| owner.get(&s)),
            ) {
                placed.insert(*usage, (*p, relation));
            }
        }
        let mut held = HashSet::new();
        for u in &kinds.usages {
            let args = self.arguments(*u);
            let (Some(parent), Some(product)) = (id(args.get(3)), id(args.get(4))) else {
                continue;
            };
            if !(self.names.contains_key(&parent) && self.names.contains_key(&product)) {
                continue;
            }
            held.insert(product);
            let way = placed.get(u);
            let pose = way.and_then(|(_, r)| self.placed(*r, *represented.get(&product)?));
            self.children.entry(parent).or_default().push(Child {
                usage: *u,
                product,
                pose: pose.unwrap_or(Pose::IDENTITY),
                records: way.map(|(p, _)| vec![*p]).unwrap_or_default(),
            });
        }
        held
    }

    fn has_geometry(&self, representation: u32) -> bool {
        let args = self.arguments(representation);
        args.get(1).is_some_and(|items| {
            references(items).iter().any(|(i, _)| {
                self.record(*i)
                    .is_some_and(|r| head(r).0 != b"AXIS2_PLACEMENT_3D")
            })
        })
    }

    /// Where a child sits in its parent, from the relation between their shapes.
    fn placed(&self, relation: u32, child: u32) -> Option<Pose> {
        let record = self.record(relation)?;
        let ends = part(record, b"REPRESENTATION_RELATIONSHIP")?;
        let (first, second) = (id(ends.get(2))?, id(ends.get(3))?);
        let way = part(record, b"REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION")?;
        let items = self.arguments(id(way.first())?);
        let (mut one, mut two) = (id(items.get(2))?, id(items.get(3))?);
        let holds = |representation: u32, item: u32| {
            let args = self.arguments(representation);
            args.get(1)
                .is_some_and(|l| references(l).iter().any(|(i, _)| *i == item))
        };
        // The first item should be of the first shape. Some exporters write them the other way.
        if !(holds(first, one) && holds(second, two)) && holds(first, two) && holds(second, one) {
            std::mem::swap(&mut one, &mut two);
        }
        let one = self.axes(one, self.scale(first))?;
        let two = self.axes(two, self.scale(second))?;
        Some(if first == child {
            two.then(&one.inverse())
        } else {
            one.then(&two.inverse())
        })
    }

    fn walk(
        &self,
        product: u32,
        parent: Option<usize>,
        at: &Pose,
        depth: usize,
        list: &mut Vec<Placement>,
    ) -> Result<bool, Unreadable> {
        if depth > MAX_DEPTH {
            return Err(Unreadable("too-deep"));
        }
        let mut shape = self.drawn.contains(&product);
        let mut same: HashMap<String, usize> = HashMap::new();
        let mut used: HashSet<String> = HashSet::new();
        for child in self.children.get(&product).into_iter().flatten() {
            if list.len() >= MAX_PLACEMENTS {
                return Err(Unreadable("too-many-parts"));
            }
            let name = self.names[&child.product].as_str();
            let stem = name.replace('/', "_");
            let nth = same.entry(stem.clone()).or_default();
            // A name may itself end as a number of ours does.
            let own = loop {
                *nth += 1;
                let own = match *nth {
                    1 => stem.clone(),
                    n => format!("{stem}[{n}]"),
                };
                if used.insert(own.clone()) {
                    break own;
                }
            };
            let pose = at.then(&child.pose);
            let index = list.len();
            list.push(Placement {
                path: parent.map_or_else(|| own.clone(), |p| format!("{}/{own}", list[p].path)),
                name: name.to_owned(),
                parent,
                pose: pose.canonical(f64::MAX).unwrap_or(Pose::IDENTITY),
                anchor: pose.canonical(f64::MAX).unwrap_or(Pose::IDENTITY),
                children: self.children.get(&child.product).map_or(0, Vec::len),
                shape: false,
                product: child.product,
            });
            let drawn = self.walk(child.product, Some(index), &pose, depth + 1, list)?;
            list[index].shape = drawn;
            if !self.drawn.contains(&child.product)
                && let Some(first) = (index + 1..list.len()).find(|i| list[*i].shape)
            {
                list[index].anchor = list[first].anchor;
            }
            shape |= drawn;
        }
        Ok(shape)
    }

    pub fn tree(&self) -> Tree {
        Tree {
            name: self.names[&self.root].clone(),
            placements: self.tree.clone(),
        }
    }

    /// The placement a file is cut from: past every level that only wraps one part.
    fn core(&self, mut at: usize) -> usize {
        while !self.drawn.contains(&self.tree[at].product) {
            let mut inside = (at + 1..self.tree.len())
                .filter(|i| self.tree[*i].parent == Some(at) && self.tree[*i].shape);
            let (Some(only), None) = (inside.next(), inside.next()) else {
                break;
            };
            at = only;
        }
        at
    }

    /// Write one placement as a file of its own, in the frame of its `anchor`: a part that only
    /// moved gives the same shape. Equal parts give equal files, whatever their numbers in this
    /// one. False when there is no such path.
    pub fn extract(&self, path: &str, out: &mut impl Write) -> io::Result<bool> {
        let Some(at) = self.tree.iter().position(|p| p.path == path) else {
            return Ok(false);
        };
        let placement = &self.tree[self.core(at)];
        let mut kept = Kept::default();
        self.keep(placement.product, &mut kept);
        self.close(&mut kept);
        let mut styles: Vec<(usize, usize, u32)> = Vec::new();
        for (&item, &order) in &kept.number {
            if let Some(list) = self.styled_by_item.get(&item) {
                for &(pos, s) in list {
                    styles.push((order, pos, s));
                }
            }
        }
        styles.sort_by_key(|&(order, pos, _)| (order, pos));
        for &(_, _, s) in &styles {
            kept.add(s);
        }
        self.close(&mut kept);
        let shift = placement.anchor.inverse().then(&placement.pose);
        let around = if shift.canonical(f64::MAX) == Some(Pose::IDENTITY) {
            String::new()
        } else {
            // In the wrong frame it would be drawn in the wrong place.
            let Some(around) = self.around(placement.product, &shift, &kept, kept.order.len() + 2)
            else {
                return Ok(false);
            };
            around
        };
        out.write_all(
            b"ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION((''),'2;1');\nFILE_NAME('','',(''),(''),'','','');\nFILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));\nENDSEC;\nDATA;\n",
        )?;
        for (i, id) in kept.order.iter().enumerate() {
            let record = self.record(*id).unwrap_or_default();
            write!(out, "#{}=", i + 1)?;
            let mut from = 0;
            for (to, at) in references(record) {
                out.write_all(&record[from..at.start])?;
                // A record the file lacks keeps a number nothing has, as it did.
                match kept.number.get(&to) {
                    Some(n) => write!(out, "{n}")?,
                    None => write!(out, "{}", u32::MAX)?,
                }
                from = at.end;
            }
            out.write_all(&record[from..])?;
            out.write_all(b";\n")?;
        }
        let context = self
            .shapes
            .get(&placement.product)
            .and_then(|s| id(self.arguments(*s.first()?).get(1)))
            .and_then(|shape| id(self.arguments(shape).get(2)))
            .and_then(|c| kept.number.get(&c));
        if let (Some(context), false) = (context, styles.is_empty()) {
            let list: Vec<String> = styles
                .iter()
                .map(|(_, _, s)| format!("#{}", kept.number[s]))
                .collect();
            writeln!(
                out,
                "#{}=MECHANICAL_DESIGN_GEOMETRIC_PRESENTATION_REPRESENTATION('',({}),#{context});",
                kept.order.len() + 1,
                list.join(",")
            )?;
        }
        out.write_all(around.as_bytes())?;
        out.write_all(b"ENDSEC;\nEND-ISO-10303-21;\n")?;
        Ok(true)
    }

    /// The records, from number `n`, of an assembly that holds only `product`, at `shift`.
    fn around(&self, product: u32, shift: &Pose, kept: &Kept, n: usize) -> Option<String> {
        let number = |id: u32| kept.number.get(&id);
        let shape = id(self.arguments(*self.shapes.get(&product)?.first()?).get(1))?;
        let context = number(id(self.arguments(shape).get(2))?)?;
        let definition = self.arguments(product);
        // A file may leave these out; one that has them needs them here too.
        let named = |at: Option<u32>| {
            at.and_then(|i| number(i).copied())
                .map_or("$".to_owned(), |i| format!("#{i}"))
        };
        let use_context = named(id(definition.get(3)));
        let part_context = id(definition.get(2))
            .and_then(|f| id(self.arguments(f).get(2)))
            .and_then(|p| Some(references(self.arguments(p).get(3)?).first()?.0));
        let part_context = part_context.map_or(String::new(), |c| named(Some(c)));
        let (inner, shape_number, scale) = (number(product)?, number(shape)?, self.scale(shape));
        let real = |v: f64| format!("{:.9}", if v.abs() < 5e-10 { 0.0 } else { v });
        let triple = |v: [f64; 3]| format!("({})", v.map(real).join(","));
        let axes = |first: usize, pose: &Pose| {
            format!(
                "#{first}=CARTESIAN_POINT('',{});\n#{}=DIRECTION('',{});\n#{}=DIRECTION('',{});\n#{}=AXIS2_PLACEMENT_3D('',#{first},#{},#{});\n",
                triple(pose.translation_mm.map(|v| v / scale)),
                first + 1,
                triple(pose.vector([0.0, 0.0, 1.0])),
                first + 2,
                triple(pose.vector([1.0, 0.0, 0.0])),
                first + 3,
                first + 1,
                first + 2,
            )
        };
        let (own, there, p) = (n + 3, n + 7, n + 8);
        let mut text = axes(n, &Pose::IDENTITY) + &axes(n + 4, shift);
        for (i, record) in [
            format!("PRODUCT('PART','PART','',({part_context}))"),
            format!("PRODUCT_DEFINITION_FORMATION('','',#{p})"),
            format!("PRODUCT_DEFINITION('design','',#{},{use_context})", p + 1),
            format!("PRODUCT_DEFINITION_SHAPE('','',#{})", p + 2),
            format!("SHAPE_REPRESENTATION('',(#{own},#{there}),#{context})"),
            format!("SHAPE_DEFINITION_REPRESENTATION(#{},#{})", p + 3, p + 4),
            format!("NEXT_ASSEMBLY_USAGE_OCCURRENCE('1','','',#{},#{inner},$)", p + 2),
            format!("PRODUCT_DEFINITION_SHAPE('','',#{})", p + 6),
            format!("ITEM_DEFINED_TRANSFORMATION('','',#{own},#{there})"),
            format!("(REPRESENTATION_RELATIONSHIP('','',#{shape_number},#{})REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION(#{})SHAPE_REPRESENTATION_RELATIONSHIP())", p + 4, p + 8),
            format!("CONTEXT_DEPENDENT_SHAPE_REPRESENTATION(#{},#{})", p + 9, p + 7),
        ]
        .iter()
        .enumerate()
        {
            text += &format!("#{}={record};\n", p + i);
        }
        Some(text)
    }

    /// The records that make a product and everything in it.
    fn keep(&self, product: u32, kept: &mut Kept) {
        if !kept.products.insert(product) {
            return;
        }
        kept.add(product);
        for s in self.shapes.get(&product).into_iter().flatten() {
            kept.add(*s);
        }
        for child in self.children.get(&product).into_iter().flatten() {
            kept.add(child.usage);
            child.records.iter().for_each(|r| kept.add(*r));
            self.keep(child.product, kept);
        }
    }

    /// Add every record the kept ones name.
    fn close(&self, kept: &mut Kept) {
        while let Some(id) = kept.order.get(kept.closed).copied() {
            kept.closed += 1;
            for (to, _) in references(self.record(id).unwrap_or_default()) {
                if self.record(to).is_some() {
                    kept.add(to);
                }
            }
        }
    }
}

#[derive(Default)]
struct Kept {
    order: Vec<u32>,
    number: HashMap<u32, usize>,
    products: HashSet<u32>,
    closed: usize,
}

impl Kept {
    fn add(&mut self, id: u32) {
        if !self.number.contains_key(&id) {
            self.order.push(id);
            self.number.insert(id, self.order.len());
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A deck, a unit wrapped in an assembly that is at the origin, and two brackets alike.
    /// `swapped` writes each relation's items the other way round, as some exporters do.
    fn file(swapped: bool) -> String {
        let mut text = String::from(
            "ISO-10303-21;\nHEADER;\nFILE_NAME('a;b','',(''),(''),'','','');\nENDSEC;\nDATA;\n\
             #1=(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.));\n\
             #2=(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNIT_ASSIGNED_CONTEXT((#1))REPRESENTATION_CONTEXT('',''));\n\
             #3=CARTESIAN_POINT('',(0.,0.,0.));\n#4=DIRECTION('',(0.,0.,1.));\n#5=DIRECTION('',(1.,0.,0.));\n\
             #6=AXIS2_PLACEMENT_3D('',#3,#4,#5);\n/* a comment; with #9=PRODUCT( */\n",
        );
        let mut product = |n: u32, name: &str, items: &str| {
            text += &format!(
                "#{n}0=PRODUCT('{name}','{name}','',());\n#{n}1=PRODUCT_DEFINITION_FORMATION('','',#{n}0);\n\
                 #{n}2=PRODUCT_DEFINITION('','',#{n}1,$);\n#{n}3=PRODUCT_DEFINITION_SHAPE('','',#{n}2);\n\
                 #{n}4=SHAPE_REPRESENTATION('',(#6{items}),#2);\n#{n}5=SHAPE_DEFINITION_REPRESENTATION(#{n}3,#{n}4);\n"
            );
        };
        product(10, "SAT", ",#305");
        product(11, "TOP DECK", ",#315,#325,#335");
        product(12, "RADIO_A", ",#345");
        product(13, "RADIO \\X2\\00B5\\X0\\ it''s", "");
        product(14, "BRACKET 15/50", "");
        product(15, "BRACKET 15/50", "");
        let mut place = |n: u32, parent: u32, child: u32, at: &str, x: &str| {
            let (one, two) = if swapped { (n + 5, 6) } else { (6, n + 5) };
            text += &format!(
                "#{}=CARTESIAN_POINT('',({at}));\n#{}=DIRECTION('',({x}));\n#{}=AXIS2_PLACEMENT_3D('',#{},#4,#{});\n\
                 #{n}=NEXT_ASSEMBLY_USAGE_OCCURRENCE('','','',#{parent}2,#{child}2,$);\n#{}=PRODUCT_DEFINITION_SHAPE('','',#{n});\n\
                 #{}=ITEM_DEFINED_TRANSFORMATION('','',#{one},#{two});\n\
                 #{}=(REPRESENTATION_RELATIONSHIP('','',#{child}4,#{parent}4)REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION(#{})SHAPE_REPRESENTATION_RELATIONSHIP());\n\
                 #{}=CONTEXT_DEPENDENT_SHAPE_REPRESENTATION(#{},#{});\n",
                n + 3,
                n + 4,
                n + 5,
                n + 3,
                n + 4,
                n + 1,
                n + 6,
                n + 7,
                n + 6,
                n + 8,
                n + 7,
                n + 1
            );
        };
        place(300, 10, 11, "100.,0.,0.", "0.,1.,0.");
        place(310, 11, 12, "0.,0.,0.", "1.,0.,0.");
        place(320, 11, 14, "10.,0.,0.", "1.,0.,0.");
        place(330, 11, 15, "20.,0.,0.", "1.,0.,0.");
        place(340, 12, 13, "5.,0.,2.", "1.,0.,0.");
        for (n, rep) in [(40, 144), (50, 154), (60, 134)] {
            text += &format!(
                "#{n}=SHELL_BASED_SURFACE_MODEL('',(#{n}9));\n#{n}9=OPEN_SHELL('',());\n\
                 #{n}1=MANIFOLD_SURFACE_SHAPE_REPRESENTATION('',(#{n}),#2);\n#{n}2=SHAPE_REPRESENTATION_RELATIONSHIP('','',#{rep},#{n}1);\n\
                 #{n}3=STYLED_ITEM('',(),#{n});\n"
            );
        }
        text + "ENDSEC;\nEND-ISO-10303-21;\n"
    }

    fn listed(text: &str) -> Vec<(String, Vec3, bool)> {
        let tree = Step::read(text.as_bytes()).unwrap().tree();
        assert_eq!(tree.name, "SAT");
        tree.placements
            .into_iter()
            .map(|p| (p.path, p.pose.translation_mm, p.shape))
            .collect()
    }

    #[test]
    fn places_are_composed_from_the_top_whichever_way_the_items_are_written() {
        let expected = [
            ("TOP DECK", [100.0, 0.0, 0.0], true),
            ("TOP DECK/RADIO_A", [100.0, 0.0, 0.0], true),
            ("TOP DECK/RADIO_A/RADIO µ it's", [100.0, 5.0, 2.0], true),
            ("TOP DECK/BRACKET 15_50", [100.0, 10.0, 0.0], true),
            ("TOP DECK/BRACKET 15_50[2]", [100.0, 20.0, 0.0], true),
        ];
        for swapped in [false, true] {
            let found = listed(&file(swapped));
            let found: Vec<_> = found.iter().map(|(p, t, s)| (p.as_str(), *t, *s)).collect();
            assert_eq!(found, expected);
        }
    }

    #[test]
    fn every_part_has_a_path_of_its_own() {
        let names = |first: &str, second: &str| {
            let called = |n: u32, name: &str| format!("#{n}=PRODUCT('{name}','{name}'");
            let was = "BRACKET 15/50";
            let text = file(false)
                .replace(&called(140, was), &called(140, first))
                .replace(&called(150, was), &called(150, second));
            let found = listed(&text).into_iter().map(|(path, ..)| path);
            found.skip(3).collect::<Vec<_>>()
        };
        assert_eq!(names("A/B", "A_B"), ["TOP DECK/A_B", "TOP DECK/A_B[2]"]);
        assert_eq!(names("A[2]", "A"), ["TOP DECK/A[2]", "TOP DECK/A"]);
    }

    #[test]
    fn lengths_are_in_millimetres_whatever_the_file_uses() {
        let inches = file(false).replace(
            "#1=(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.));",
            "#1=(CONVERSION_BASED_UNIT('INCH',#7)LENGTH_UNIT()NAMED_UNIT(#9));\n#7=LENGTH_MEASURE_WITH_UNIT(LENGTH_MEASURE(25.4),#8);\n\
             #8=(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.));",
        );
        assert_eq!(listed(&inches)[0].1, [2540.0, 0.0, 0.0]);
        let metres = file(false).replace("SI_UNIT(.MILLI.,", "SI_UNIT($,");
        assert_eq!(listed(&metres)[0].1, [100_000.0, 0.0, 0.0]);
    }

    fn cut(text: &str, path: &str) -> String {
        let mut out = Vec::new();
        assert!(
            Step::read(text.as_bytes())
                .unwrap()
                .extract(path, &mut out)
                .unwrap()
        );
        String::from_utf8(out).unwrap()
    }

    #[test]
    fn a_part_is_cut_out_whole_and_equal_parts_are_equal_files() {
        let text = file(false);
        let one = cut(&text, "TOP DECK/BRACKET 15_50");
        assert_eq!(one, cut(&text, "TOP DECK/BRACKET 15_50[2]"));
        assert!(
            one.contains("OPEN_SHELL") && one.contains("STYLED_ITEM") && !one.contains("RADIO")
        );
        assert!(one.contains("MECHANICAL_DESIGN_GEOMETRIC_PRESENTATION_REPRESENTATION"));
        assert!(!one.contains(&u32::MAX.to_string()));
        // What only wraps a part is that part, and an assembly is where its first part is.
        assert_eq!(
            cut(&text, "TOP DECK/RADIO_A"),
            cut(&text, "TOP DECK/RADIO_A/RADIO µ it's")
        );
        let deck = cut(&text, "TOP DECK");
        let tree = Step::read(deck.as_bytes()).unwrap().tree();
        assert_eq!(tree.name, "PART");
        let whole = Step::read(text.as_bytes()).unwrap().tree().placements;
        let first = whole
            .iter()
            .find(|p| p.path == "TOP DECK")
            .unwrap()
            .anchor
            .inverse();
        for part in whole.iter().filter(|p| p.path.starts_with("TOP DECK/")) {
            let there = tree
                .placements
                .iter()
                .find(|p| p.path == part.path)
                .unwrap();
            let want = first.then(&part.pose);
            for (a, b) in there.pose.translation_mm.iter().zip(want.translation_mm) {
                assert!((a - b).abs() < 1e-6, "{} is at {:?}", part.path, there.pose);
            }
        }
        assert!(
            !Step::read(text.as_bytes())
                .unwrap()
                .extract("NOTHING", &mut Vec::new())
                .unwrap()
        );
    }

    #[test]
    fn what_is_not_an_assembly_says_so() {
        let why = |t: &str| Step::read(t.as_bytes()).err();
        assert_eq!(why("solid cube"), Some(Unreadable("not-step")));
        assert_eq!(
            why("ISO-10303-21;\nHEADER;\nENDSEC;\nDATA;\nENDSEC;"),
            Some(EMPTY)
        );
        assert_eq!(why("ISO-10303-21; DATA; #1=PRODUCT('it"), Some(EMPTY));
    }
}
