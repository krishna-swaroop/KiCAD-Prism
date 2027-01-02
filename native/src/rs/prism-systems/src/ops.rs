//! The ops that edit a system document, all or nothing.
//!
//! A refused op names its index and a reason code, so a client can repair its
//! plan. Refusals cover only what cannot be stored: unknown or
//! reused ids, ends that name nothing, an unknown kind. What the
//! derivation can judge is left to its findings. Ids are chosen by the client
//!, lowercase, unique in the system and never reused: every removed id
//! goes to `retiredIds`, from where only putting the same item back (`restore`)
//! takes it.

use crate::document::{
    AcceptedFinding, Body, Connection, Document, End, Export, Kind, Occurrence, Section, Source,
    Subport,
};
use crate::harness::Harness;
use crate::patch::Patch;
use crate::sources::Sources;
use crate::text::py_str;
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};

/// Connection kinds a document may hold.
pub const CONNECTION_KINDS: [&str; 2] = ["mate", "link"];
/// The longest name, in characters.
pub const MAX_NAME: usize = 120;
/// The longest acceptance note, in characters.
pub const MAX_NOTE: usize = 2000;
/// A stored document larger than this is refused, in characters of ASCII-escaped compact JSON.
pub const MAX_DOCUMENT_CHARS: usize = 2 * 1024 * 1024;

/// Op `index` of the batch cannot be applied, for `reason`. `index` is −1 for an empty batch.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct Refusal {
    pub index: i64,
    pub op: String,
    pub reason: String,
    pub detail: String,
}

/// Why one op is refused, before the batch adds the op's index and name.
#[derive(Debug)]
pub(crate) struct Reject {
    reason: &'static str,
    detail: String,
}

fn reject(reason: &'static str, detail: impl Into<String>) -> Reject {
    Reject {
        reason,
        detail: detail.into(),
    }
}

type Step<T = ()> = Result<T, Reject>;
type Op = Map<String, Value>;

/// Where the edited system sits among revisions: its id, and every revision
/// (`systemId@number`) that contains it at any depth. A package of either is a cycle.
#[derive(Clone, Debug, Default, Deserialize)]
pub struct Nesting {
    pub system: String,
    #[serde(default)]
    pub containing: Vec<String>,
}

/// The document after every op in `ops`, in order. The first op that cannot be applied refuses the batch.
pub fn apply(
    document: &Document,
    ops: &[Value],
    actor: &str,
    now: &str,
) -> Result<Document, Refusal> {
    apply_nested(document, ops, actor, now, None)
}

/// [`apply`], refusing a package that would make the system contain itself.
pub fn apply_nested(
    document: &Document,
    ops: &[Value],
    actor: &str,
    now: &str,
    nesting: Option<&Nesting>,
) -> Result<Document, Refusal> {
    apply_checked(document, ops, actor, now, nesting, None)
}

/// [`apply_nested`]; with `sources`, a mate to a connector whose mount is `cable` is refused.
pub fn apply_checked(
    document: &Document,
    ops: &[Value],
    actor: &str,
    now: &str,
    nesting: Option<&Nesting>,
    sources: Option<&Sources>,
) -> Result<Document, Refusal> {
    let mut batch = Batch {
        doc: document.clone(),
        actor,
        now,
        nesting,
        sources,
    };
    for (index, raw) in ops.iter().enumerate() {
        let index = i64::try_from(index).unwrap_or(i64::MAX);
        let refuse = |name: &str, reason: &str, detail: String| Refusal {
            index,
            op: name.to_owned(),
            reason: reason.to_owned(),
            detail,
        };
        let Some((op, name)) = raw
            .as_object()
            .and_then(|op| op.get("op")?.as_str().map(|n| (op, n)))
        else {
            let name = raw.as_object().map_or_else(
                || "None".to_owned(),
                |op| py_str(op.get("op").unwrap_or(&Value::Null)),
            );
            return Err(refuse(
                &name,
                "invalid",
                "each op is an object with an 'op' name".to_owned(),
            ));
        };
        let Some(handler) = handler(name) else {
            return Err(refuse(name, "unknown-op", format!("unknown op {name}")));
        };
        handler(&mut batch, op).map_err(|r| refuse(name, r.reason, r.detail))?;
    }
    if document_chars(&batch.doc) > MAX_DOCUMENT_CHARS {
        let last = i64::try_from(ops.len()).unwrap_or(i64::MAX) - 1;
        return Err(Refusal {
            index: last,
            op: "batch".to_owned(),
            reason: "too-large".to_owned(),
            detail: "the system document would exceed 2 MB".to_owned(),
        });
    }
    Ok(batch.doc)
}

type Handler = fn(&mut Batch<'_>, &Op) -> Step;

/// Every op this engine applies, by name.
const HANDLERS: [(&str, Handler); 51] = [
    ("add-occurrence", add_occurrence),
    ("remove-occurrence", remove_occurrence),
    ("rename-occurrence", rename_occurrence),
    ("set-follow", set_follow),
    ("accept-change", accept_change),
    ("connect", connect),
    ("disconnect", disconnect),
    ("set-mapping", mapping::set_mapping),
    ("set-mate", stack::set_mate),
    ("set-stack-through", stack::set_stack_through),
    ("add-subport", add_subport),
    ("rename-subport", rename_subport),
    ("set-subport-pins", set_subport_pins),
    ("delete-subport", delete_subport),
    ("accept-subport-suggestion", accept_subport_suggestion),
    ("dismiss-subport-suggestion", dismiss_subport_suggestion),
    ("export", export),
    ("rename-export", rename_export),
    ("unexport", unexport),
    ("accept-suggestions", accept_suggestions),
    ("dismiss-suggestion", dismiss_suggestion),
    ("restore-suggestion", restore_suggestion),
    ("accept-finding", accept_finding),
    ("unaccept-finding", unaccept_finding),
    ("set-layout", set_layout),
    ("set-poses", place::set_poses),
    ("add-section", assembly::add_section),
    ("rename-section", assembly::rename_section),
    ("remove-section", assembly::remove_section),
    ("put-in-section", assembly::put_in_section),
    ("set-assembly", assembly::set_assembly),
    ("set-assembly-parts", assembly::set_assembly_parts),
    ("set-connectors", assembly::set_connectors),
    ("add-body", place::add_body),
    ("set-body", place::set_body),
    ("remove-body", place::remove_body),
    ("add-patch", patch::add_patch),
    ("set-patch", patch::set_patch),
    ("remove-patch", patch::remove_patch),
    ("set-patch-pins", patch::set_pins),
    ("move-patch-pins", patch::move_pins),
    ("set-through", patch::set_through),
    ("set-link", patch::set_link),
    ("set-savers", patch::set_savers),
    ("add-harness", harness::add_harness),
    ("set-harness", harness::set_harness),
    ("remove-harness", harness::remove_harness),
    ("add-harness-items", harness::add_items),
    ("set-harness-items", harness::set_items),
    ("remove-harness-items", harness::remove_items),
    ("move-wires", harness::move_wires),
];

mod assembly;
mod harness;
mod mapping;
mod patch;
mod place;
mod stack;

/// The name of every op this engine applies.
pub fn names() -> impl Iterator<Item = &'static str> {
    HANDLERS.iter().map(|(name, _)| *name)
}

fn handler(name: &str) -> Option<Handler> {
    HANDLERS
        .iter()
        .find(|(known, _)| *known == name)
        .map(|(_, found)| *found)
}

/// Python's `len(json.dumps(doc, separators=(",", ":")))`: non-ASCII characters count as `\uXXXX` escapes.
fn document_chars(doc: &Document) -> usize {
    let text = serde_json::to_string(doc).unwrap_or_default();
    text.chars()
        .map(|c| if c.is_ascii() { 1 } else { 6 * c.len_utf16() })
        .sum()
}

// ------------------------------------------------------------------ field checks

fn text(value: Option<&Value>, field: &str, limit: usize) -> Step<String> {
    let trimmed = value
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|t| !t.is_empty());
    let Some(text) = trimmed else {
        return Err(reject("invalid", format!("{field} must be non-empty text")));
    };
    if text.chars().count() > limit {
        return Err(reject(
            "invalid",
            format!("{field} is longer than {limit} characters"),
        ));
    }
    Ok(text.to_owned())
}

fn name(op: &Op, field: &str) -> Step<String> {
    text(op.get(field), field, MAX_NAME)
}

fn flag(value: Option<&Value>, field: &str) -> Step<bool> {
    value
        .and_then(Value::as_bool)
        .ok_or_else(|| reject("invalid", format!("{field} must be true or false")))
}

/// `^[a-z]+(?:[.-][a-z0-9]+)*:\S{1,400}$`
fn is_key(value: &str) -> bool {
    let Some((head, tail)) = value.split_once(':') else {
        return false;
    };
    let mut parts = head.split(['.', '-']);
    let first_ok = parts
        .next()
        .is_some_and(|p| !p.is_empty() && p.bytes().all(|b| b.is_ascii_lowercase()));
    let rest_ok = parts.all(|p| {
        !p.is_empty()
            && p.bytes()
                .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit())
    });
    let count = tail.chars().count();
    first_ok && rest_ok && (1..=400).contains(&count) && !tail.chars().any(char::is_whitespace)
}

fn key(op: &Op) -> Step<String> {
    match op.get("key").and_then(Value::as_str) {
        Some(value) if is_key(value) => Ok(value.to_owned()),
        _ => Err(reject(
            "invalid",
            "key must be a finding or suggestion key such as sug:a/J1~b/J2",
        )),
    }
}

/// `^[a-z][a-z0-9-]{0,47}$`
fn is_id(value: &str) -> bool {
    let bytes = value.as_bytes();
    !bytes.is_empty()
        && bytes.len() <= 48
        && bytes[0].is_ascii_lowercase()
        && bytes
            .iter()
            .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || *b == b'-')
}

/// `^[0-9a-f]{7,64}$`
pub(crate) fn is_commit(value: &str) -> bool {
    (7..=64).contains(&value.len())
        && value
            .bytes()
            .all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b))
}

/// A JSON integer of at least 1 (not a float, not a boolean).
fn revision_number(value: Option<&Value>) -> Option<i64> {
    value
        .filter(|v| v.is_i64() || v.is_u64())
        .and_then(Value::as_i64)
        .filter(|n| *n >= 1)
}

fn source(kind: Kind, value: Option<&Value>) -> Step<Source> {
    let Some(value) = value.and_then(Value::as_object) else {
        return Err(reject("invalid", "source must be an object"));
    };
    match kind {
        Kind::Board => {
            let commit = value
                .get("commit")
                .and_then(Value::as_str)
                .filter(|c| is_commit(c));
            let Some(commit) = commit else {
                return Err(reject(
                    "invalid",
                    "a board source pins a commit: 7-64 lowercase hex characters",
                ));
            };
            let project = text(value.get("projectId"), "source.projectId", MAX_NAME)?;
            let follow = flag(
                Some(value.get("follow").unwrap_or(&Value::Bool(false))),
                "source.follow",
            )?;
            Ok(Source {
                project_id: Some(project),
                commit: Some(commit.to_owned()),
                follow: Some(follow),
                ..Source::default()
            })
        }
        Kind::Device => Ok(Source {
            component_id: Some(text(
                value.get("componentId"),
                "source.componentId",
                MAX_NAME,
            )?),
            revision_id: Some(text(
                value.get("revisionId"),
                "source.revisionId",
                MAX_NAME,
            )?),
            ..Source::default()
        }),
        Kind::Package => {
            let Some(revision) = revision_number(value.get("revision")) else {
                return Err(reject("invalid", "a package source pins a revision number"));
            };
            let system = text(value.get("systemId"), "source.systemId", MAX_NAME)?;
            Ok(Source {
                system_id: Some(system),
                revision: Some(revision),
                ..Source::default()
            })
        }
    }
}

fn pins(value: Option<&Value>) -> Step<Vec<String>> {
    let invalid = || reject("invalid", "pins must be a non-empty list of pin numbers");
    let items = value
        .and_then(Value::as_array)
        .filter(|a| !a.is_empty())
        .ok_or_else(invalid)?;
    let mut found: Vec<String> = Vec::with_capacity(items.len());
    for item in items {
        let pin = item
            .as_str()
            .map(str::trim)
            .filter(|p| !p.is_empty())
            .ok_or_else(invalid)?;
        found.push(pin.to_owned());
    }
    let mut unique = found.clone();
    unique.sort();
    unique.dedup();
    if unique.len() != found.len() {
        return Err(reject("invalid", "a pin is listed twice"));
    }
    Ok(found)
}

// ------------------------------------------------------------------ the batch

trait Item {
    fn id(&self) -> &str;
}

macro_rules! item {
    ($($t:ty),*) => { $(impl Item for $t { fn id(&self) -> &str { &self.id } })* };
}
item!(
    Occurrence, Connection, Subport, Export, Harness, Body, Patch, Section
);

fn position<T: Item>(items: &[T], id: Option<&Value>, label: &str) -> Step<usize> {
    let wanted = id.and_then(Value::as_str);
    items
        .iter()
        .position(|item| Some(item.id()) == wanted)
        .ok_or_else(|| {
            reject(
                "not-found",
                format!("no {label} {}", py_str(id.unwrap_or(&Value::Null))),
            )
        })
}

struct Batch<'a> {
    doc: Document,
    actor: &'a str,
    now: &'a str,
    nesting: Option<&'a Nesting>,
    sources: Option<&'a Sources>,
}

impl Batch<'_> {
    /// Refuse a mate end on a connector whose mount is `cable`. Unread mounts pass.
    fn rigid(&self, ends: [&End; 2]) -> Step {
        let Some(sources) = self.sources else {
            return Ok(());
        };
        let interfaces = crate::sources::interfaces(&self.doc, sources);
        for end in ends {
            let Some(conn) = interfaces
                .get(&end.occ)
                .and_then(|i| i.connector(&end.conn))
            else {
                continue;
            };
            let mount = conn.mount.clone().filter(|m| !m.is_empty()).or_else(|| {
                crate::derive::part(conn, &sources.catalog).and_then(|p| p.mount.clone())
            });
            if mount.as_deref() == Some("cable") {
                return Err(reject(
                    "cable-connector",
                    format!(
                        "{}/{} ends a cable; a mate joins two rigid connectors",
                        end.occ, end.conn
                    ),
                ));
            }
        }
        Ok(())
    }

    /// Refuse a package of `system` at `revision` that contains, at any depth, this system.
    fn nest(&self, system: &str, revision: i64) -> Step {
        let Some(nesting) = self.nesting else {
            return Ok(());
        };
        if system == nesting.system {
            return Err(reject("cycle", "a system cannot contain itself"));
        }
        let key = format!("{system}@{revision}");
        if nesting.containing.contains(&key) {
            return Err(reject(
                "cycle",
                format!("revision {revision} of {system} contains this system"),
            ));
        }
        Ok(())
    }

    fn live_ids(&self) -> Vec<&str> {
        let d = &self.doc;
        d.occurrences
            .iter()
            .map(Item::id)
            .chain(d.connections.iter().map(Item::id))
            .chain(d.subports.iter().map(Item::id))
            .chain(d.exports.iter().map(Item::id))
            .chain(d.harnesses.iter().map(Item::id))
            .chain(d.bodies.iter().map(Item::id))
            .chain(d.patches.iter().map(Item::id))
            .chain(d.sections.iter().map(Item::id))
            .collect()
    }

    /// The id an op gives its new item. `restore: true` puts a removed item back
    /// under the id it had, so undoing a removal keeps every reference to it.
    fn new_id(&mut self, op: &Op) -> Step<String> {
        let Some(id) = op.get("id").and_then(Value::as_str).filter(|v| is_id(v)) else {
            return Err(reject(
                "invalid-id",
                "ids are lowercase letters, digits and '-', starting with a letter",
            ));
        };
        if self.live_ids().contains(&id) {
            return Err(reject(
                "id-taken",
                format!("{id} is already used in this system"),
            ));
        }
        let retired = self.doc.retired_ids.iter().position(|r| r == id);
        let restore = match op.get("restore") {
            None => false,
            restore => flag(restore, "restore")?,
        };
        match (retired, restore) {
            (Some(at), true) => {
                self.doc.retired_ids.remove(at);
            }
            (Some(_), false) => {
                return Err(reject(
                    "id-retired",
                    format!("{id} was used before; ids are never reused"),
                ));
            }
            (None, true) => {
                return Err(reject(
                    "not-found",
                    format!("nothing removed from this system had the id {id}"),
                ));
            }
            (None, false) => {}
        }
        Ok(id.to_owned())
    }

    /// The first `<prefix><N>` from 1 that is neither live nor retired.
    fn free_id(&self, prefix: &str) -> String {
        let live = self.live_ids();
        (1..)
            .map(|n| format!("{prefix}{n}"))
            .find(|id| !live.contains(&id.as_str()) && !self.doc.retired_ids.contains(id))
            .expect("an unused id")
    }

    fn retire(&mut self, id: String) {
        self.doc.layout.shift_remove(&id);
        self.doc.poses.remove(&id);
        self.doc.in_section.remove(&id);
        self.doc.assembly_parts.remove(&id);
        self.doc.retired_ids.push(id);
    }

    /// `{occ, conn, subport?}`; `whole` refuses a sub-port (a mate joins whole connectors).
    fn end(&self, value: Option<&Value>, field: &str, whole: bool) -> Step<End> {
        let Some(value) = value.and_then(Value::as_object) else {
            return Err(reject(
                "invalid",
                format!("{field} must be an object {{occ, conn}}"),
            ));
        };
        let occ = self.doc.occurrences
            [position(&self.doc.occurrences, value.get("occ"), "occurrence")?]
        .id
        .clone();
        let conn = text(value.get("conn"), &format!("{field}.conn"), MAX_NAME)?;
        let subport = match value.get("subport") {
            None | Some(Value::Null) => None,
            Some(id) => {
                if whole {
                    return Err(reject(
                        "subport-not-allowed",
                        "a mate joins whole connectors",
                    ));
                }
                let subport =
                    &self.doc.subports[position(&self.doc.subports, Some(id), "sub-port")?];
                if (subport.occ.as_str(), subport.conn.as_str()) != (occ.as_str(), conn.as_str()) {
                    return Err(reject(
                        "subport-mismatch",
                        format!(
                            "sub-port {} is on {}/{}",
                            subport.id, subport.occ, subport.conn
                        ),
                    ));
                }
                Some(subport.id.clone())
            }
        };
        Ok(End { occ, conn, subport })
    }

    /// Connections and exports that use the occurrence or the sub-port.
    fn users(&self, occ: Option<&str>, subport: Option<&str>) -> Vec<String> {
        let uses = |end: &End| {
            Some(end.occ.as_str()) == occ
                || (subport.is_some() && end.subport.as_deref() == subport)
        };
        let connections = self
            .doc
            .connections
            .iter()
            .filter(|c| uses(&c.a) || uses(&c.b))
            .map(|c| c.id.clone());
        let exports = self
            .doc
            .exports
            .iter()
            .filter(|e| uses(&e.end))
            .map(|e| e.id.clone());
        connections.chain(exports).collect()
    }
}

fn in_use(used: &[String]) -> Step {
    if used.is_empty() {
        Ok(())
    } else {
        Err(reject("in-use", format!("in use by {}", used.join(", "))))
    }
}

// ------------------------------------------------------------------ ops

fn add_occurrence(b: &mut Batch<'_>, op: &Op) -> Step {
    let kind = match op.get("kind").and_then(Value::as_str) {
        Some("board") => Kind::Board,
        Some("device") => Kind::Device,
        Some("package") => Kind::Package,
        _ => {
            return Err(reject(
                "invalid",
                "kind must be one of board, device, package",
            ));
        }
    };
    let id = b.new_id(op)?;
    let name = name(op, "name")?;
    let typed = kind == Kind::Device
        && op
            .get("source")
            .is_none_or(|s| s.as_object().is_some_and(Map::is_empty));
    let connectors = typed
        .then(|| assembly::connectors(op.get("connectors")))
        .transpose()?;
    if !typed && op.contains_key("connectors") {
        return Err(reject("not-typed", "its connectors come from its source"));
    }
    let source = if typed {
        Source::default()
    } else {
        source(kind, op.get("source"))?
    };
    if let (Some(system), Some(revision)) = (&source.system_id, source.revision) {
        b.nest(system, revision)?;
    }
    b.doc.occurrences.push(Occurrence {
        id,
        name,
        kind,
        source,
        connectors,
    });
    Ok(())
}

fn remove_occurrence(b: &mut Batch<'_>, op: &Op) -> Step {
    let id = b.doc.occurrences[position(&b.doc.occurrences, op.get("id"), "occurrence")?]
        .id
        .clone();
    in_use(&b.users(Some(&id), None))?;
    let subports: Vec<String> = b
        .doc
        .subports
        .iter()
        .filter(|s| s.occ == id)
        .map(|s| s.id.clone())
        .collect();
    for subport in subports {
        b.doc.subports.retain(|s| s.id != subport);
        b.retire(subport);
    }
    b.doc.occurrences.retain(|o| o.id != id);
    let own = format!("{id}/");
    b.doc.savers.retain(|key, _| !key.starts_with(&own));
    b.doc.stack_through.retain(|key| !key.starts_with(&own));
    b.retire(id);
    Ok(())
}

fn rename_occurrence(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.occurrences, op.get("id"), "occurrence")?;
    b.doc.occurrences[at].name = name(op, "name")?;
    Ok(())
}

fn set_follow(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.occurrences, op.get("id"), "occurrence")?;
    if b.doc.occurrences[at].kind != Kind::Board {
        return Err(reject("not-a-board", "only a board follows a branch"));
    }
    b.doc.occurrences[at].source.follow = Some(flag(op.get("follow"), "follow")?);
    Ok(())
}

/// Move the occurrence's pin to the reviewed source: a commit, a catalog revision or a revision.
fn accept_change(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.occurrences, op.get("id"), "occurrence")?;
    let to = op.get("to");
    let kind = b.doc.occurrences[at].kind;
    let source = &mut b.doc.occurrences[at].source;
    match kind {
        Kind::Board => {
            let commit = to.and_then(Value::as_str).filter(|c| is_commit(c));
            let commit = commit.ok_or_else(|| {
                reject(
                    "invalid",
                    "to must be a commit: 7-64 lowercase hex characters",
                )
            })?;
            source.commit = Some(commit.to_owned());
        }
        Kind::Device if source.component_id.is_none() => {
            return Err(reject("not-in-catalog", "the device has no catalog part"));
        }
        Kind::Device => source.revision_id = Some(text(to, "to", MAX_NAME)?),
        Kind::Package => {
            let revision = revision_number(to)
                .ok_or_else(|| reject("invalid", "to must be a revision number"))?;
            let system = source.system_id.clone().unwrap_or_default();
            b.nest(&system, revision)?;
            b.doc.occurrences[at].source.revision = Some(revision);
        }
    }
    Ok(())
}

fn connect(b: &mut Batch<'_>, op: &Op) -> Step {
    let kind = op
        .get("kind")
        .and_then(Value::as_str)
        .filter(|k| CONNECTION_KINDS.contains(k));
    let Some(kind) = kind else {
        return Err(reject("invalid", "kind must be one of mate, link"));
    };
    let is_mate = kind == "mate";
    let id = b.new_id(op)?;
    let a = b.end(op.get("a"), "a", is_mate)?;
    let z = b.end(op.get("b"), "b", is_mate)?;
    if (&a.occ, &a.conn) == (&z.occ, &z.conn) {
        return Err(reject(
            "same-connector",
            "a connection joins two different connectors",
        ));
    }
    if is_mate {
        b.rigid([&a, &z])?;
    }
    let faces = stack::faces(op.get("faces"))?;
    let gap_mm = stack::gap(op.get("gapMm"))?;
    if !is_mate && (faces.is_some() || gap_mm.is_some()) {
        return Err(reject("not-a-mate", "only a mate has sides and a gap"));
    }
    let wanted = pair(&a, &z);
    if let Some(existing) = b
        .doc
        .connections
        .iter()
        .find(|c| pair(&c.a, &c.b) == wanted)
    {
        return Err(reject(
            "duplicate",
            format!("{} already joins these connectors", existing.id),
        ));
    }
    let mapping = mapping::authored(op.get("mapping"))?;
    let through = op
        .get("through")
        .cloned()
        .unwrap_or_else(|| Value::Array(Vec::new()));
    let through = serde_json::from_value::<Vec<crate::patch::Through>>(through)
        .map_err(|e| reject("invalid", format!("through: {e}")))?;
    patch::through_checked(b, kind, &through)?;
    let test_only = op
        .get("testOnly")
        .map_or(Ok(false), |v| flag(Some(v), "testOnly"))?;
    let placed = id.clone();
    b.doc.connections.push(Connection {
        id,
        kind: kind.to_owned(),
        a,
        b: z,
        mapping,
        through,
        faces,
        gap_mm,
        test_only: test_only && !is_mate,
    });
    if is_mate {
        stack::settle(b, &placed);
    }
    Ok(())
}

/// The two ends of a connection as an unordered pair (including optional sub-ports).
fn pair<'e>(x: &'e End, y: &'e End) -> [(&'e str, &'e str, Option<&'e str>); 2] {
    let mut ends = [
        (x.occ.as_str(), x.conn.as_str(), x.subport.as_deref()),
        (y.occ.as_str(), y.conn.as_str(), y.subport.as_deref()),
    ];
    ends.sort_unstable();
    ends
}

fn disconnect(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.connections, op.get("id"), "connection")?;
    if let Some(harness) = b.doc.harnesses_of(&b.doc.connections[at].id).next() {
        return Err(reject("in-use", format!("in use by {}", harness.name)));
    }
    let id = b.doc.connections.remove(at).id;
    for patch in &mut b.doc.patches {
        patch.clear(&id);
    }
    b.retire(id);
    Ok(())
}

fn add_subport(b: &mut Batch<'_>, op: &Op) -> Step {
    let id = b.new_id(op)?;
    let occ = b.doc.occurrences[position(&b.doc.occurrences, op.get("occ"), "occurrence")?]
        .id
        .clone();
    let conn = name(op, "conn")?;
    let name = name(op, "name")?;
    let pins = pins(op.get("pins"))?;
    b.doc.subports.push(Subport {
        id,
        occ,
        conn,
        name,
        pins,
    });
    Ok(())
}

/// A suggested sub-port, as the view's `accept` op gives it plus the client's `id`.
/// The key must be a sub-port suggestion of that connector; a dismissed one is restored.
fn accept_subport_suggestion(b: &mut Batch<'_>, op: &Op) -> Step {
    let key = key(op)?;
    let occ = op.get("occ").and_then(Value::as_str).unwrap_or("");
    let conn = op.get("conn").and_then(Value::as_str).unwrap_or("");
    let prefix = format!("sps:{occ}/{}/", crate::text::token(conn));
    if !key.starts_with(&prefix) || key.len() == prefix.len() {
        return Err(reject(
            "invalid",
            format!("key must be a sub-port suggestion of {occ}/{conn}"),
        ));
    }
    add_subport(b, op)?;
    b.doc.dismissed_subport_suggestions.retain(|k| *k != key);
    Ok(())
}

fn rename_subport(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.subports, op.get("id"), "sub-port")?;
    b.doc.subports[at].name = name(op, "name")?;
    Ok(())
}

fn set_subport_pins(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.subports, op.get("id"), "sub-port")?;
    b.doc.subports[at].pins = pins(op.get("pins"))?;
    Ok(())
}

fn delete_subport(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.subports, op.get("id"), "sub-port")?;
    let id = b.doc.subports[at].id.clone();
    in_use(&b.users(None, Some(&id)))?;
    b.doc.subports.remove(at);
    b.retire(id);
    Ok(())
}

fn export(b: &mut Batch<'_>, op: &Op) -> Step {
    let id = b.new_id(op)?;
    let name = name(op, "name")?;
    let end = b.end(op.get("end"), "end", false)?;
    b.doc.exports.push(Export { id, name, end });
    Ok(())
}

fn rename_export(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.exports, op.get("id"), "export")?;
    b.doc.exports[at].name = name(op, "name")?;
    Ok(())
}

fn unexport(b: &mut Batch<'_>, op: &Op) -> Step {
    let at = position(&b.doc.exports, op.get("id"), "export")?;
    let id = b.doc.exports.remove(at).id;
    b.retire(id);
    Ok(())
}

fn dismiss(list: &mut Vec<String>, op: &Op) -> Step {
    let key = key(op)?;
    if !list.contains(&key) {
        list.push(key);
    }
    Ok(())
}

/// Accept mate suggestions: `keys`, or `all` for every unambiguous one. Each
/// becomes a mate with the matching entry of `ids`, else the next free `m<N>`.
fn accept_suggestions(b: &mut Batch<'_>, op: &Op) -> Step {
    let Some(sources) = b.sources else {
        return Err(reject(
            "invalid",
            "accept-suggestions needs the system's sources; send it through the ops endpoint",
        ));
    };
    let offered = crate::view(&b.doc, sources).suggestions;
    let all = op.get("all").and_then(Value::as_bool).unwrap_or(false);
    let keys: Vec<String> = match op.get("keys") {
        Some(Value::Array(keys)) if !all => keys
            .iter()
            .map(|k| k.as_str().map(str::to_owned))
            .collect::<Option<_>>()
            .ok_or_else(|| reject("invalid", "keys must be suggestion keys"))?,
        None if all => offered
            .iter()
            .filter(|s| !s.ambiguous)
            .map(|s| s.key.clone())
            .collect(),
        _ => return Err(reject("invalid", "give keys, or all: true")),
    };
    if keys.is_empty() {
        return Err(reject("invalid", "no suggestion to accept"));
    }
    let ids: Vec<Value> = match op.get("ids") {
        None => Vec::new(),
        Some(Value::Array(ids)) if ids.len() == keys.len() => ids.clone(),
        Some(_) => {
            return Err(reject(
                "invalid",
                "ids must be a list with one id per accepted key",
            ));
        }
    };
    for (i, key) in keys.iter().enumerate() {
        let first = offered.iter().find(|s| s.key == *key).cloned();
        // An earlier one may have taken a rival's connector; one with no rival still stands.
        let s = if i == 0 || first.as_ref().is_some_and(|s| !s.ambiguous) {
            first
        } else {
            let now = crate::view(&b.doc, sources).suggestions;
            now.into_iter().find(|s| s.key == *key)
        };
        let Some(s) = s else {
            return Err(reject(
                "not-found",
                format!("{key} is not a current suggestion"),
            ));
        };
        let id = ids
            .get(i)
            .cloned()
            .unwrap_or_else(|| Value::String(b.free_id("m")));
        connect(
            b,
            serde_json::json!({ "op": "connect", "id": id, "kind": "mate",
                                "a": { "occ": s.a.occ, "conn": s.a.conn },
                                "b": { "occ": s.b.occ, "conn": s.b.conn } })
            .as_object()
            .expect("an object"),
        )?;
    }
    Ok(())
}

fn dismiss_suggestion(b: &mut Batch<'_>, op: &Op) -> Step {
    dismiss(&mut b.doc.dismissed_suggestions, op)
}

fn dismiss_subport_suggestion(b: &mut Batch<'_>, op: &Op) -> Step {
    dismiss(&mut b.doc.dismissed_subport_suggestions, op)
}

fn restore_suggestion(b: &mut Batch<'_>, op: &Op) -> Step {
    let key = key(op)?;
    b.doc.dismissed_suggestions.retain(|k| *k != key);
    b.doc.dismissed_subport_suggestions.retain(|k| *k != key);
    Ok(())
}

fn accept_finding(b: &mut Batch<'_>, op: &Op) -> Step {
    let key = key(op)?;
    let note = text(op.get("note"), "note", MAX_NOTE)?;
    let explicit_fp = match op.get("fingerprint") {
        None | Some(Value::Null) => None,
        Some(v) => Some(text(Some(v), "fingerprint", 64)?),
    };
    // Kept with what it accepts, so that it opens again when that changes.
    let fingerprint = match (explicit_fp, b.sources) {
        (None, Some(sources)) => {
            let now = crate::view(&b.doc, sources).findings;
            let found = now.into_iter().find(|f| f.key == key);
            found
                .ok_or_else(|| reject("not-found", format!("there is no problem {key}")))?
                .fingerprint
        }
        (given, _) => given,
    };
    b.doc.accepted_findings.retain(|f| f.key != key);
    b.doc.accepted_findings.push(AcceptedFinding {
        key,
        note,
        by: b.actor.to_owned(),
        at: b.now.to_owned(),
        fingerprint,
    });
    Ok(())
}

fn unaccept_finding(b: &mut Batch<'_>, op: &Op) -> Step {
    let key = key(op)?;
    b.doc.accepted_findings.retain(|f| f.key != key);
    Ok(())
}

/// `items`: id → layout object, or null to drop it; `h1/c1` is an item of a harness. Layout is the sheet, not design data.
fn set_layout(b: &mut Batch<'_>, op: &Op) -> Step {
    let items = op
        .get("items")
        .and_then(Value::as_object)
        .filter(|i| !i.is_empty());
    let items =
        items.ok_or_else(|| reject("invalid", "items must map ids to layout objects or null"))?;
    let mut live: Vec<String> = b.live_ids().into_iter().map(str::to_owned).collect();
    for h in &b.doc.harnesses {
        live.extend(h.ids().map(|(id, _)| format!("{}/{id}", h.id)));
    }
    for (id, value) in items {
        if !live.contains(id) {
            return Err(reject("not-found", format!("no item {id}")));
        }
        match value {
            Value::Null => {
                b.doc.layout.shift_remove(id);
            }
            Value::Object(place) => {
                let numbers = ["x", "y", "lx", "ly", "turn"];
                if let Some(key) = numbers
                    .iter()
                    .find(|key| place.get(**key).is_some_and(|v| !v.is_number()))
                {
                    let message = format!("layout of {id}: {key} must be a number");
                    return Err(reject("invalid", message));
                }
                b.doc.layout.insert(id.clone(), value.clone());
            }
            _ => {
                return Err(reject(
                    "invalid",
                    format!("layout of {id} must be an object or null"),
                ));
            }
        }
    }
    Ok(())
}
