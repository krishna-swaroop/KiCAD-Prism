//! JSON Schema validation against the Prism contracts.
//!
//! The 35 Prism roots in `native/contracts/generated/schema/` are compiled
//! from TypeSpec and committed. This crate carries a byte-identical copy in
//! `schema/` (`scripts/contracts/build.mjs` writes both; a test checks them), because the
//! worker image builds `prism-kicad` from `native/src/rs` alone. Every schema
//! is registered under its `$id`, so the manifest's embedded generator and
//! effective-config roots resolve by id (bundle-format.md §9 step 3).
//!
//! The validator implements exactly the draft 2020-12 keywords these schemas
//! use: `$ref` (within a document and by `$id`), `type`, `const`, `enum`,
//! `properties`, `required`, `unevaluatedProperties` (only ever beside
//! `properties` at the same level, so it acts as `additionalProperties`),
//! `items`, `minItems`, `maxItems`, `uniqueItems`, `pattern`, `minLength`,
//! `maxLength`, `minimum`, `maximum`, `anyOf`, `oneOf` and `not`. A schema using any other
//! assertion keyword fails the registry test, so a new keyword cannot be
//! silently ignored.

use regex::Regex;
use serde_json::Value;
use std::collections::{BTreeMap, HashMap};
use std::sync::OnceLock;

/// The committed Prism schemas, `(file name, text)`.
pub const SCHEMA_FILES: [(&str, &str); 35] = [
    (
        "ArtworkConfigA0.json",
        include_str!("../schema/ArtworkConfigA0.json"),
    ),
    (
        "AssemblyHlrA0.json",
        include_str!("../schema/AssemblyHlrA0.json"),
    ),
    (
        "BoardObjectsA0.json",
        include_str!("../schema/BoardObjectsA0.json"),
    ),
    (
        "BundleManifestA3.json",
        include_str!("../schema/BundleManifestA3.json"),
    ),
    (
        "CliArtworkResultA0.json",
        include_str!("../schema/CliArtworkResultA0.json"),
    ),
    (
        "CliBuildResultA0.json",
        include_str!("../schema/CliBuildResultA0.json"),
    ),
    (
        "CliCompareResultA1.json",
        include_str!("../schema/CliCompareResultA1.json"),
    ),
    (
        "CliDiagnosticA0.json",
        include_str!("../schema/CliDiagnosticA0.json"),
    ),
    (
        "CliDrawingSheetResultA0.json",
        include_str!("../schema/CliDrawingSheetResultA0.json"),
    ),
    ("CliErrorA0.json", include_str!("../schema/CliErrorA0.json")),
    (
        "CliExtractResultA0.json",
        include_str!("../schema/CliExtractResultA0.json"),
    ),
    (
        "CliProjectAbsentA0.json",
        include_str!("../schema/CliProjectAbsentA0.json"),
    ),
    (
        "CliReuseResultA0.json",
        include_str!("../schema/CliReuseResultA0.json"),
    ),
    (
        "CliStrokeFontMetricsA0.json",
        include_str!("../schema/CliStrokeFontMetricsA0.json"),
    ),
    (
        "CliStrokeTextResultA0.json",
        include_str!("../schema/CliStrokeTextResultA0.json"),
    ),
    (
        "CliVendorListA0.json",
        include_str!("../schema/CliVendorListA0.json"),
    ),
    (
        "CliVendorRunResultA0.json",
        include_str!("../schema/CliVendorRunResultA0.json"),
    ),
    (
        "CliVerifyReportA0.json",
        include_str!("../schema/CliVerifyReportA0.json"),
    ),
    (
        "CliVersionA0.json",
        include_str!("../schema/CliVersionA0.json"),
    ),
    (
        "DesignCompareResultA1.json",
        include_str!("../schema/DesignCompareResultA1.json"),
    ),
    (
        "DrawingSheetRequestA0.json",
        include_str!("../schema/DrawingSheetRequestA0.json"),
    ),
    (
        "OccurrencesA0.json",
        include_str!("../schema/OccurrencesA0.json"),
    ),
    (
        "PlacementsA1.json",
        include_str!("../schema/PlacementsA1.json"),
    ),
    ("ProjectA0.json", include_str!("../schema/ProjectA0.json")),
    (
        "RevisionKeyEffectiveConfigA1.json",
        include_str!("../schema/RevisionKeyEffectiveConfigA1.json"),
    ),
    (
        "RevisionKeyRecordA1.json",
        include_str!("../schema/RevisionKeyRecordA1.json"),
    ),
    (
        "RevisionKeyVectorsA1.json",
        include_str!("../schema/RevisionKeyVectorsA1.json"),
    ),
    (
        "RouteMetricsA0.json",
        include_str!("../schema/RouteMetricsA0.json"),
    ),
    (
        "SemanticIndexA3.json",
        include_str!("../schema/SemanticIndexA3.json"),
    ),
    ("StackupA0.json", include_str!("../schema/StackupA0.json")),
    (
        "StrokeTextRequestA0.json",
        include_str!("../schema/StrokeTextRequestA0.json"),
    ),
    (
        "SystemEngineRequestA0.json",
        include_str!("../schema/SystemEngineRequestA0.json"),
    ),
    (
        "SystemEngineResultA0.json",
        include_str!("../schema/SystemEngineResultA0.json"),
    ),
    (
        "SystemInterfaceV1.json",
        include_str!("../schema/SystemInterfaceV1.json"),
    ),
    (
        "VendorJlcpcbConfigA0.json",
        include_str!("../schema/VendorJlcpcbConfigA0.json"),
    ),
];

/// Keywords that carry no assertion.
const ANNOTATIONS: [&str; 6] = ["$schema", "$id", "$defs", "description", "title", "default"];

/// Assertion keywords the validator implements.
pub const KEYWORDS: [&str; 21] = [
    "$ref",
    "type",
    "const",
    "enum",
    "properties",
    "required",
    "unevaluatedProperties",
    "items",
    "minItems",
    "maxItems",
    "uniqueItems",
    "pattern",
    "minLength",
    "maxLength",
    "minimum",
    "maximum",
    "exclusiveMinimum",
    "exclusiveMaximum",
    "anyOf",
    "oneOf",
    "not",
];

/// Where a document broke its schema.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Violation {
    /// RFC 6901 pointer into the instance.
    pub pointer: String,
    /// What failed.
    pub message: String,
}

const TYPE_STRING: u8 = 1 << 0;
const TYPE_OBJECT: u8 = 1 << 1;
const TYPE_ARRAY: u8 = 1 << 2;
const TYPE_BOOLEAN: u8 = 1 << 3;
const TYPE_NULL: u8 = 1 << 4;
const TYPE_NUMBER: u8 = 1 << 5;
const TYPE_INTEGER: u8 = 1 << 6;

#[derive(Default)]
enum Unevaluated {
    #[default]
    Allow,
    Deny,
    Schema(usize),
}

enum EnumConstraint {
    Strings {
        allowed: Vec<String>,
        display: String,
    },
    Values {
        allowed: Vec<Value>,
        display: String,
    },
}

#[derive(Default)]
struct NumberBounds {
    minimum: Option<(f64, String)>,
    maximum: Option<(f64, String)>,
    exclusive_minimum: Option<(f64, String)>,
    exclusive_maximum: Option<(f64, String)>,
}

#[derive(Default)]
struct CompiledNode {
    bool_schema: Option<bool>,
    ref_target: Option<usize>,
    unresolved_ref: Option<String>,
    unknown_keyword: Option<String>,
    type_mask: u8,
    type_display: Option<String>,
    const_value: Option<Value>,
    enum_constraint: Option<EnumConstraint>,
    properties: HashMap<String, usize>,
    has_properties: bool,
    required: Vec<String>,
    unevaluated: Unevaluated,
    items: Option<usize>,
    min_items: Option<u64>,
    max_items: Option<u64>,
    unique_items: bool,
    min_length: Option<u64>,
    max_length: Option<u64>,
    pattern: Option<(usize, String)>,
    bounds: Option<Box<NumberBounds>>,
    any_of: Option<Vec<usize>>,
    one_of: Option<Vec<usize>>,
    not: Option<usize>,
}

/// Every registered schema, by `$id`.
pub struct Registry {
    documents: BTreeMap<String, Value>,
    roots: HashMap<String, usize>,
    nodes: Vec<CompiledNode>,
    regexes: Vec<Regex>,
}

/// `urn:prism:schema:prism.<name>:<version>` for `prism.<name>.<version>`.
#[must_use]
pub fn urn_for(schema_id: &str) -> Option<String> {
    let (name, version) = schema_id.rsplit_once('.')?;
    name.starts_with("prism.")
        .then(|| format!("urn:prism:schema:{name}:{version}"))
}

struct Compiler<'d> {
    documents: &'d BTreeMap<String, Value>,
    nodes: Vec<CompiledNode>,
    regexes: Vec<Regex>,
    regex_ids: HashMap<String, usize>,
    ref_cache: HashMap<(String, String), usize>,
}

impl<'d> Compiler<'d> {
    fn new(documents: &'d BTreeMap<String, Value>) -> Self {
        Self {
            documents,
            nodes: Vec::new(),
            regexes: Vec::new(),
            regex_ids: HashMap::new(),
            ref_cache: HashMap::new(),
        }
    }

    fn resolve_value(&self, doc: &str, reference: &str) -> Option<(String, String, &'d Value)> {
        let (target, fragment) = match reference.split_once('#') {
            Some((target, fragment)) => (target, fragment),
            None => (reference, ""),
        };
        let urn = if target.is_empty() { doc } else { target };
        let (urn, mut node) = self.documents.get_key_value(urn)?;
        for token in fragment.split('/').filter(|token| !token.is_empty()) {
            node = if token.contains('~') {
                node.get(token.replace("~1", "/").replace("~0", "~"))?
            } else {
                node.get(token)?
            };
        }
        Some((urn.clone(), fragment.to_owned(), node))
    }

    fn compile_ref(&mut self, doc: &str, reference: &str) -> Result<Option<usize>, String> {
        let Some((urn, fragment, target)) = self.resolve_value(doc, reference) else {
            return Ok(None);
        };
        let key = (urn.clone(), fragment);
        if let Some(&id) = self.ref_cache.get(&key) {
            return Ok(Some(id));
        }
        let id = self.nodes.len();
        self.nodes.push(CompiledNode::default());
        self.ref_cache.insert(key, id);
        let compiled = self.compile_node(&urn, target)?;
        self.nodes[id] = compiled;
        Ok(Some(id))
    }

    fn compile_inline(&mut self, doc: &str, schema: &'d Value) -> Result<usize, String> {
        let id = self.nodes.len();
        self.nodes.push(CompiledNode::default());
        let compiled = self.compile_node(doc, schema)?;
        self.nodes[id] = compiled;
        Ok(id)
    }

    fn intern_regex(&mut self, pattern: &str) -> Result<usize, String> {
        if let Some(&id) = self.regex_ids.get(pattern) {
            return Ok(id);
        }
        let regex = Regex::new(pattern).map_err(|error| error.to_string())?;
        let id = self.regexes.len();
        self.regexes.push(regex);
        self.regex_ids.insert(pattern.to_owned(), id);
        Ok(id)
    }

    fn compile_node(&mut self, doc: &str, schema: &'d Value) -> Result<CompiledNode, String> {
        let Value::Object(keywords) = schema else {
            return Ok(CompiledNode {
                bool_schema: schema.as_bool(),
                ..CompiledNode::default()
            });
        };
        let mut node = CompiledNode::default();
        for (keyword, value) in keywords {
            if ANNOTATIONS.contains(&keyword.as_str()) {
                continue;
            }
            self.compile_keyword(doc, keyword, value, &mut node)?;
        }
        Ok(node)
    }

    fn compile_keyword(
        &mut self,
        doc: &str,
        keyword: &str,
        value: &'d Value,
        node: &mut CompiledNode,
    ) -> Result<(), String> {
        match keyword {
            "$ref" => {
                let reference = value.as_str().unwrap_or_default();
                match self.compile_ref(doc, reference)? {
                    Some(target) => node.ref_target = Some(target),
                    None => node.unresolved_ref = Some(reference.to_owned()),
                }
            }
            "type" => compile_type(value, node),
            "const" => node.const_value = Some(value.clone()),
            "enum" => node.enum_constraint = Some(compile_enum(value)),
            "properties" => self.compile_properties(doc, value, node)?,
            "required" => {
                node.required = value
                    .as_array()
                    .into_iter()
                    .flatten()
                    .filter_map(Value::as_str)
                    .map(str::to_owned)
                    .collect();
            }
            "unevaluatedProperties" => {
                node.unevaluated = if allows_nothing(value) {
                    Unevaluated::Deny
                } else {
                    Unevaluated::Schema(self.compile_inline(doc, value)?)
                };
            }
            "items" => node.items = Some(self.compile_inline(doc, value)?),
            "minItems" => node.min_items = value.as_u64(),
            "maxItems" => node.max_items = value.as_u64(),
            "uniqueItems" => node.unique_items = value.as_bool() == Some(true),
            "minLength" => node.min_length = value.as_u64(),
            "maxLength" => node.max_length = value.as_u64(),
            "pattern" => {
                let pattern = value.as_str().unwrap_or_default();
                let id = self.intern_regex(pattern)?;
                node.pattern = Some((id, pattern.to_owned()));
            }
            "minimum" | "maximum" | "exclusiveMinimum" | "exclusiveMaximum" => {
                compile_bound(keyword, value, node);
            }
            "anyOf" => node.any_of = Some(self.compile_branches(doc, value)?),
            "oneOf" => node.one_of = Some(self.compile_branches(doc, value)?),
            "not" => node.not = Some(self.compile_inline(doc, value)?),
            other => {
                node.unknown_keyword.get_or_insert_with(|| other.to_owned());
            }
        }
        Ok(())
    }

    fn compile_properties(
        &mut self,
        doc: &str,
        value: &'d Value,
        node: &mut CompiledNode,
    ) -> Result<(), String> {
        let Value::Object(properties) = value else {
            return Ok(());
        };
        node.has_properties = true;
        node.properties.reserve(properties.len());
        for (name, child) in properties {
            let id = self.compile_inline(doc, child)?;
            node.properties.insert(name.clone(), id);
        }
        Ok(())
    }

    fn compile_branches(&mut self, doc: &str, value: &'d Value) -> Result<Vec<usize>, String> {
        value
            .as_array()
            .map(Vec::as_slice)
            .unwrap_or_default()
            .iter()
            .map(|branch| self.compile_inline(doc, branch))
            .collect()
    }
}

fn type_bit(name: &str) -> u8 {
    match name {
        "string" => TYPE_STRING,
        "object" => TYPE_OBJECT,
        "array" => TYPE_ARRAY,
        "boolean" => TYPE_BOOLEAN,
        "null" => TYPE_NULL,
        "number" => TYPE_NUMBER,
        "integer" => TYPE_INTEGER,
        _ => 0,
    }
}

fn compile_type(value: &Value, node: &mut CompiledNode) {
    let mask = match value {
        Value::String(name) => type_bit(name),
        Value::Array(names) => names
            .iter()
            .filter_map(Value::as_str)
            .fold(0u8, |bits, name| bits | type_bit(name)),
        _ => return,
    };
    node.type_mask = mask;
    node.type_display = Some(value.to_string());
}

fn compile_enum(value: &Value) -> EnumConstraint {
    let allowed = value.as_array().map(Vec::as_slice).unwrap_or_default();
    let display = value.to_string();
    if allowed.iter().all(Value::is_string) {
        EnumConstraint::Strings {
            allowed: allowed
                .iter()
                .filter_map(Value::as_str)
                .map(str::to_owned)
                .collect(),
            display,
        }
    } else {
        EnumConstraint::Values {
            allowed: allowed.to_vec(),
            display,
        }
    }
}

fn compile_bound(keyword: &str, value: &Value, node: &mut CompiledNode) {
    let Some(bound) = value.as_f64() else {
        return;
    };
    let entry = Some((bound, value.to_string()));
    let bounds = node.bounds.get_or_insert_with(Box::default);
    match keyword {
        "minimum" => bounds.minimum = entry,
        "maximum" => bounds.maximum = entry,
        "exclusiveMinimum" => bounds.exclusive_minimum = entry,
        _ => bounds.exclusive_maximum = entry,
    }
}

impl Registry {
    fn from_documents(documents: BTreeMap<String, Value>) -> Result<Self, String> {
        let mut compiler = Compiler::new(&documents);
        let mut roots = HashMap::with_capacity(documents.len());
        for urn in documents.keys() {
            let Some(root_id) = compiler.compile_ref(urn, "")? else {
                return Err(format!("{urn} could not be compiled"));
            };
            roots.insert(urn.clone(), root_id);
        }
        Ok(Self {
            roots,
            nodes: compiler.nodes,
            regexes: compiler.regexes,
            documents,
        })
    }

    /// Build the registry from the embedded schemas.
    pub fn load() -> Result<Self, String> {
        let mut documents = BTreeMap::new();
        for (name, text) in SCHEMA_FILES {
            let document: Value =
                serde_json::from_str(text).map_err(|error| format!("{name}: {error}"))?;
            let id = document
                .get("$id")
                .and_then(Value::as_str)
                .ok_or_else(|| format!("{name} has no $id"))?
                .to_owned();
            documents.insert(id, document);
        }
        Self::from_documents(documents)
    }

    /// Whether a schema is registered for `schema_id` (`prism.stackup.a0`).
    #[must_use]
    pub fn knows(&self, schema_id: &str) -> bool {
        urn_for(schema_id).is_some_and(|urn| self.documents.contains_key(&urn))
    }

    /// The `$id`s of every registered schema.
    pub fn ids(&self) -> impl Iterator<Item = &str> {
        self.documents.keys().map(String::as_str)
    }

    /// The registered document with `$id` `urn`.
    #[must_use]
    pub fn document(&self, urn: &str) -> Option<&Value> {
        self.documents.get(urn)
    }

    /// Validate `instance` against the schema registered for `schema_id`.
    pub fn validate(&self, schema_id: &str, instance: &Value) -> Result<(), Violation> {
        let urn = urn_for(schema_id).ok_or_else(|| Violation {
            pointer: String::new(),
            message: format!("{schema_id} is not a Prism schema id"),
        })?;
        let Some(&root) = self.roots.get(&urn) else {
            return Err(Violation {
                pointer: String::new(),
                message: format!("no schema is registered for {schema_id}"),
            });
        };
        let mut path = Path {
            steps: Vec::new(),
            quiet: false,
        };
        Validation { registry: self }.check_node(root, instance, &mut path)
    }
}

/// The process-wide registry of the embedded schemas.
pub fn registry() -> &'static Registry {
    static REGISTRY: OnceLock<Registry> = OnceLock::new();
    REGISTRY.get_or_init(|| match Registry::load() {
        Ok(registry) => registry,
        // The schemas are compiled in and checked by the tests.
        Err(error) => panic!("embedded schemas do not load: {error}"),
    })
}

/// Validate `instance` against the Prism schema `schema_id`.
pub fn validate(schema_id: &str, instance: &Value) -> Result<(), Violation> {
    registry().validate(schema_id, instance)
}

fn escape_token(token: &str) -> String {
    token.replace('~', "~0").replace('/', "~1")
}

/// One step into the instance: an object key or an array index.
#[derive(Clone, Copy)]
enum Step<'i> {
    Key(&'i str),
    Index(usize),
}

/// Where the validator is in the instance. The RFC 6901 pointer is only
/// written out when a check fails, and not at all while `quiet`: inside the
/// branches of `anyOf`/`oneOf` and under `not`, where a failure is an answer,
/// not a report.
struct Path<'i> {
    steps: Vec<Step<'i>>,
    quiet: bool,
}

fn pointer(path: &[Step<'_>]) -> String {
    let mut out = String::new();
    for step in path {
        out.push('/');
        match step {
            Step::Key(key) if key.contains(['~', '/']) => out.push_str(&escape_token(key)),
            Step::Key(key) => out.push_str(key),
            Step::Index(index) => out.push_str(&index.to_string()),
        }
    }
    out
}

fn fail(path: &Path<'_>, message: impl FnOnce() -> String) -> Result<(), Violation> {
    if path.quiet {
        return Err(Violation {
            pointer: String::new(),
            message: String::new(),
        });
    }
    let pointer = pointer(&path.steps);
    let message = message();
    Err(Violation {
        message: if pointer.is_empty() {
            message
        } else {
            format!("{pointer}: {message}")
        },
        pointer,
    })
}

fn mask_matches(mask: u8, instance: &Value) -> bool {
    match instance {
        Value::Null => (mask & TYPE_NULL) != 0,
        Value::Bool(_) => (mask & TYPE_BOOLEAN) != 0,
        Value::String(_) => (mask & TYPE_STRING) != 0,
        Value::Array(_) => (mask & TYPE_ARRAY) != 0,
        Value::Object(_) => (mask & TYPE_OBJECT) != 0,
        Value::Number(_) => {
            (mask & TYPE_NUMBER) != 0 || ((mask & TYPE_INTEGER) != 0 && is_integer(instance))
        }
    }
}

fn is_integer(instance: &Value) -> bool {
    let Value::Number(number) = instance else {
        return false;
    };
    let whole = |value: f64| value.is_finite() && value.fract() == 0.0;
    number.is_i64() || number.is_u64() || number.as_f64().is_some_and(whole)
}

fn json_equal(left: &Value, right: &Value) -> bool {
    match (left, right) {
        (Value::Number(a), Value::Number(b)) => a.as_f64() == b.as_f64(),
        (Value::Array(a), Value::Array(b)) => {
            a.len() == b.len() && a.iter().zip(b).all(|(x, y)| json_equal(x, y))
        }
        (Value::Object(a), Value::Object(b)) => {
            a.len() == b.len()
                && a.iter()
                    .all(|(key, value)| b.get(key).is_some_and(|other| json_equal(value, other)))
        }
        _ => left == right,
    }
}

/// `{"not": {}}`: the schema that allows nothing.
fn allows_nothing(schema: &Value) -> bool {
    schema.as_object().is_some_and(|keywords| {
        keywords.len() == 1
            && keywords
                .get("not")
                .and_then(Value::as_object)
                .is_some_and(serde_json::Map::is_empty)
    })
}

struct Validation<'r> {
    registry: &'r Registry,
}

impl Validation<'_> {
    fn check_node<'i>(
        &self,
        node_id: usize,
        instance: &'i Value,
        path: &mut Path<'i>,
    ) -> Result<(), Violation> {
        let node = &self.registry.nodes[node_id];
        if let Some(allowed) = node.bool_schema {
            return if allowed {
                Ok(())
            } else {
                fail(path, || "no value is allowed here".to_owned())
            };
        }
        if let Some(target) = node.ref_target {
            self.check_node(target, instance, path)?;
        } else if let Some(reference) = &node.unresolved_ref {
            return Err(Violation {
                pointer: pointer(&path.steps),
                message: format!("unresolvable $ref {reference}"),
            });
        }
        if let Some(other) = &node.unknown_keyword {
            return fail(path, || {
                format!("the validator does not know keyword {other}")
            });
        }
        if let Some(display) = &node.type_display
            && !mask_matches(node.type_mask, instance)
        {
            return fail(path, || format!("must be of type {display}"));
        }
        if let Some(expected) = &node.const_value
            && !json_equal(expected, instance)
        {
            return fail(path, || format!("must be the constant {expected}"));
        }
        if let Some(constraint) = &node.enum_constraint {
            check_enum_compiled(constraint, instance, path)?;
        }
        self.check_typed(node, instance, path)?;
        self.check_combinators(node, instance, path)
    }

    fn check_typed<'i>(
        &self,
        node: &CompiledNode,
        instance: &'i Value,
        path: &mut Path<'i>,
    ) -> Result<(), Violation> {
        match instance {
            Value::Object(fields) => self.check_object(node, fields, path),
            Value::Array(items) => self.check_array(node, items, path),
            Value::String(text) => self.check_string(node, text, path),
            Value::Number(number) => check_number_bounds(node.bounds.as_deref(), number, path),
            _ => Ok(()),
        }
    }

    fn check_combinators<'i>(
        &self,
        node: &CompiledNode,
        instance: &'i Value,
        path: &mut Path<'i>,
    ) -> Result<(), Violation> {
        if let Some(branches) = &node.any_of {
            self.combination("anyOf", branches, instance, path)?;
        }
        if let Some(branches) = &node.one_of {
            self.combination("oneOf", branches, instance, path)?;
        }
        if let Some(negated) = node.not {
            let outer = std::mem::replace(&mut path.quiet, true);
            let matched = self.check_node(negated, instance, path).is_ok();
            path.quiet = outer;
            if matched {
                return fail(path, || "matches a schema it must not match".to_owned());
            }
        }
        Ok(())
    }

    fn check_object<'i>(
        &self,
        node: &CompiledNode,
        fields: &'i serde_json::Map<String, Value>,
        path: &mut Path<'i>,
    ) -> Result<(), Violation> {
        let check_extra = !matches!(node.unevaluated, Unevaluated::Allow);
        let mut first_unknown: Option<(&'i str, &'i Value)> = None;
        if node.has_properties || check_extra {
            for (name, child) in fields {
                if let Some(&schema_id) = node.properties.get(name.as_str()) {
                    self.child(schema_id, child, path, Step::Key(name))?;
                } else if check_extra && first_unknown.is_none() {
                    first_unknown = Some((name.as_str(), child));
                }
            }
        }
        for name in &node.required {
            if !fields.contains_key(name.as_str()) {
                return fail(path, || format!("missing required property {name}"));
            }
        }
        if let Some((first_name, _)) = first_unknown {
            match node.unevaluated {
                Unevaluated::Allow => {}
                Unevaluated::Deny => {
                    path.steps.push(Step::Key(first_name));
                    let result = fail(path, || format!("property {first_name} is not allowed"));
                    path.steps.pop();
                    return result;
                }
                Unevaluated::Schema(schema_id) => {
                    for (name, child) in fields {
                        if !node.properties.contains_key(name.as_str()) {
                            self.child(schema_id, child, path, Step::Key(name))?;
                        }
                    }
                }
            }
        }
        Ok(())
    }

    fn child<'i>(
        &self,
        schema_id: usize,
        instance: &'i Value,
        path: &mut Path<'i>,
        step: Step<'i>,
    ) -> Result<(), Violation> {
        path.steps.push(step);
        let result = self.check_node(schema_id, instance, path);
        path.steps.pop();
        result
    }

    fn check_array<'i>(
        &self,
        node: &CompiledNode,
        items: &'i [Value],
        path: &mut Path<'i>,
    ) -> Result<(), Violation> {
        let count = u64::try_from(items.len()).unwrap_or(u64::MAX);
        if let Some(min) = node.min_items
            && count < min
        {
            return fail(path, || format!("has fewer than {min} items"));
        }
        if let Some(max) = node.max_items
            && count > max
        {
            return fail(path, || format!("has more than {max} items"));
        }
        if node.unique_items {
            for (index, item) in items.iter().enumerate() {
                if items[..index]
                    .iter()
                    .any(|earlier| json_equal(earlier, item))
                {
                    return fail(path, || format!("item {index} repeats an earlier item"));
                }
            }
        }
        if let Some(item_schema) = node.items {
            for (index, item) in items.iter().enumerate() {
                self.child(item_schema, item, path, Step::Index(index))?;
            }
        }
        Ok(())
    }

    fn check_string(
        &self,
        node: &CompiledNode,
        text: &str,
        path: &Path<'_>,
    ) -> Result<(), Violation> {
        if node.min_length.is_some() || node.max_length.is_some() {
            let length = u64::try_from(text.chars().count()).unwrap_or(u64::MAX);
            if let Some(bound) = node.min_length
                && length < bound
            {
                return fail(path, || format!("is shorter than {bound} characters"));
            }
            if let Some(bound) = node.max_length
                && length > bound
            {
                return fail(path, || format!("is longer than {bound} characters"));
            }
        }
        if let Some((regex_id, pattern)) = &node.pattern
            && !self.registry.regexes[*regex_id].is_match(text)
        {
            return fail(path, || format!("does not match the pattern {pattern}"));
        }
        Ok(())
    }

    fn combination<'i>(
        &self,
        keyword: &str,
        branches: &[usize],
        instance: &'i Value,
        path: &mut Path<'i>,
    ) -> Result<(), Violation> {
        let mut matched = 0usize;
        let mut first_error = None;
        let outer = path.quiet;
        path.quiet |= branches.len() > 1;
        for &branch in branches {
            match self.check_node(branch, instance, path) {
                Ok(()) => {
                    matched += 1;
                    // For `anyOf`, a single matching branch suffices.
                    if keyword == "anyOf" {
                        break;
                    }
                    // For `oneOf`, once more than one branch matches, it can never be 1.
                    if matched > 1 {
                        break;
                    }
                }
                Err(error) => {
                    first_error.get_or_insert(error);
                }
            }
        }
        path.quiet = outer;
        match (keyword, matched) {
            ("anyOf", 0) | ("oneOf", 0) => match first_error {
                Some(error) if branches.len() == 1 => Err(error),
                _ => fail(path, || format!("matches none of the {keyword} branches")),
            },
            ("oneOf", 1) | ("anyOf", _) => Ok(()),
            _ => fail(path, || {
                format!("matches {matched} oneOf branches, not one")
            }),
        }
    }
}

fn check_enum_compiled(
    constraint: &EnumConstraint,
    instance: &Value,
    path: &Path<'_>,
) -> Result<(), Violation> {
    let (matched, display) = match constraint {
        EnumConstraint::Strings { allowed, display } => (
            instance
                .as_str()
                .is_some_and(|text| allowed.iter().any(|candidate| candidate == text)),
            display,
        ),
        EnumConstraint::Values { allowed, display } => (
            allowed
                .iter()
                .any(|candidate| json_equal(candidate, instance)),
            display,
        ),
    };
    if matched {
        Ok(())
    } else {
        fail(path, || format!("must be one of {display}"))
    }
}

fn check_number_bounds(
    bounds: Option<&NumberBounds>,
    number: &serde_json::Number,
    path: &Path<'_>,
) -> Result<(), Violation> {
    let Some(bounds) = bounds else {
        return Ok(());
    };
    let Some(value) = number.as_f64() else {
        return Ok(());
    };
    use std::cmp::Ordering;
    if let Some((bound, display)) = &bounds.minimum
        && !matches!(
            value.partial_cmp(bound),
            Some(Ordering::Greater | Ordering::Equal)
        )
    {
        return fail(path, || format!("must be minimum {display}"));
    }
    if let Some((bound, display)) = &bounds.exclusive_minimum
        && !matches!(value.partial_cmp(bound), Some(Ordering::Greater))
    {
        return fail(path, || format!("must be exclusiveMinimum {display}"));
    }
    if let Some((bound, display)) = &bounds.maximum
        && !matches!(
            value.partial_cmp(bound),
            Some(Ordering::Less | Ordering::Equal)
        )
    {
        return fail(path, || format!("must be maximum {display}"));
    }
    if let Some((bound, display)) = &bounds.exclusive_maximum
        && !matches!(value.partial_cmp(bound), Some(Ordering::Less))
    {
        return fail(path, || format!("must be exclusiveMaximum {display}"));
    }
    Ok(())
}

#[cfg(test)]
fn check_bound(
    keyword: &str,
    value: &Value,
    instance: &Value,
    path: &Path<'_>,
) -> Result<(), Violation> {
    let (Some(number), Some(bound)) = (instance.as_f64(), value.as_f64()) else {
        return Ok(());
    };
    let inside = match keyword {
        "minimum" => number >= bound,
        "exclusiveMinimum" => number > bound,
        "exclusiveMaximum" => number < bound,
        _ => number <= bound,
    };
    if inside {
        Ok(())
    } else {
        fail(path, || format!("must be {keyword} {value}"))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn keywords_of(node: &Value, inside_map: bool, found: &mut std::collections::BTreeSet<String>) {
        match node {
            Value::Object(map) => {
                for (key, child) in map {
                    if !inside_map {
                        found.insert(key.clone());
                    }
                    keywords_of(child, matches!(key.as_str(), "properties" | "$defs"), found);
                }
            }
            Value::Array(items) => items
                .iter()
                .for_each(|child| keywords_of(child, false, found)),
            _ => {}
        }
    }

    #[test]
    fn every_keyword_the_schemas_use_is_implemented() {
        let registry = Registry::load().unwrap();
        let mut found = std::collections::BTreeSet::new();
        for id in registry.ids() {
            keywords_of(registry.document(id).unwrap(), false, &mut found);
        }
        for keyword in found {
            assert!(
                KEYWORDS.contains(&keyword.as_str()) || ANNOTATIONS.contains(&keyword.as_str()),
                "unimplemented keyword {keyword}"
            );
        }
    }

    #[test]
    fn exclusive_bounds_refuse_the_bound_itself() {
        let schema = json!(0);
        let at = Path {
            steps: vec![Step::Key("x")],
            quiet: false,
        };
        assert!(check_bound("exclusiveMinimum", &schema, &json!(0.5), &at).is_ok());
        assert!(check_bound("exclusiveMinimum", &schema, &json!(0), &at).is_err());
        assert!(check_bound("minimum", &schema, &json!(0), &at).is_ok());
        assert!(check_bound("exclusiveMaximum", &schema, &json!(0), &at).is_err());
        assert!(check_bound("exclusiveMaximum", &schema, &json!(-1), &at).is_ok());
        assert_eq!(
            check_bound("minimum", &schema, &json!(-1), &at)
                .unwrap_err()
                .message,
            "/x: must be minimum 0"
        );
    }

    /// A failed branch of a choice is an answer, not a report: it builds no
    /// message, and the reported violation is the same as before.
    #[test]
    fn choices_report_as_before() {
        let registry = Registry::from_documents(BTreeMap::from([(
            "urn:test".to_owned(),
            json!({
                "properties": {
                    "pick": { "oneOf": [{ "const": 1 }, { "type": "string", "pattern": "^a" }] },
                    "lone": { "anyOf": [{ "type": "integer" }] },
                    "never": { "not": { "type": "integer" } }
                }
            }),
        )]))
        .unwrap();
        let root = registry.roots["urn:test"];
        let check = |instance: Value| {
            let mut path = Path {
                steps: Vec::new(),
                quiet: false,
            };
            Validation {
                registry: &registry,
            }
            .check_node(root, &instance, &mut path)
        };
        assert!(check(json!({ "pick": "abc", "lone": 2, "never": "x" })).is_ok());
        let error = check(json!({ "pick": "zzz" })).unwrap_err();
        assert_eq!(error.pointer, "/pick");
        assert_eq!(error.message, "/pick: matches none of the oneOf branches");
        let error = check(json!({ "lone": "x" })).unwrap_err();
        assert_eq!(error.message, "/lone: must be of type \"integer\"");
        let error = check(json!({ "never": 3 })).unwrap_err();
        assert_eq!(error.message, "/never: matches a schema it must not match");
    }

    #[test]
    fn the_embedded_schemas_are_the_committed_ones() {
        let committed = concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../../../contracts/generated/schema"
        );
        for (name, text) in SCHEMA_FILES {
            let path = std::path::Path::new(committed).join(name);
            let on_disk = std::fs::read_to_string(&path).unwrap();
            assert_eq!(
                on_disk, text,
                "{name} differs from contracts/generated/schema"
            );
        }
        let prism_roots = std::fs::read_dir(committed)
            .unwrap()
            .filter_map(Result::ok)
            .filter(|entry| {
                std::fs::read_to_string(entry.path())
                    .is_ok_and(|text| text.contains("\"$id\": \"urn:prism:schema:"))
            })
            .count();
        assert_eq!(
            prism_roots,
            SCHEMA_FILES.len(),
            "a Prism root is not embedded"
        );
    }

    #[test]
    fn every_example_validates() {
        let examples = concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../../../contracts/prism/examples"
        );
        let mut checked = 0;
        for entry in std::fs::read_dir(examples).unwrap() {
            let path = entry.unwrap().path();
            let value: Value = serde_json::from_slice(&std::fs::read(&path).unwrap()).unwrap();
            let schema = value["schema"].as_str().unwrap().to_owned();
            validate(&schema, &value)
                .unwrap_or_else(|error| panic!("{}: {error:?}", path.display()));
            checked += 1;
        }
        assert_eq!(checked, 35);
    }

    #[test]
    fn violations_carry_a_pointer() {
        let mut value: Value = serde_json::from_str(include_str!(
            "../../../../contracts/prism/examples/CliErrorA0.example.json"
        ))
        .unwrap();
        value["location"]["path"] = json!("../x");
        let error = validate("prism.cli.error.a0", &value).unwrap_err();
        assert_eq!(error.pointer, "/location/path");
        value["location"]["path"] = json!("sources/x");
        value["extra"] = json!(1);
        assert_eq!(
            validate("prism.cli.error.a0", &value).unwrap_err().pointer,
            "/extra"
        );
        assert!(validate("prism.nope.a0", &value).is_err());
        assert!(
            registry().knows("prism.stackup.a0") && !registry().knows("kicad_monkey.design.a0")
        );
    }
}
