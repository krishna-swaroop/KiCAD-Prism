//! Bounded `.kicad_pro` JSON source model.

mod json_preflight;
mod net_assignments;

use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use std::fmt::{Display, Formatter};
use std::io::Read;

use json_preflight::preflight_json_structure;
use net_assignments::net_assignments;

/// Hard safety ceiling applied after the caller's project JSON depth limit.
pub const PROJECT_MAX_JSON_DEPTH: usize = 512;

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct ProjectLimits {
    pub max_source_bytes: usize,
    pub max_json_nodes: usize,
    pub max_json_depth: usize,
    pub max_text_variables: usize,
    pub max_variants: usize,
    pub max_bus_aliases: usize,
    pub max_bus_alias_members: usize,
    pub max_net_classes: usize,
    pub max_netclass_assignments: usize,
    pub max_netclass_assignment_references: usize,
    pub max_netclass_patterns: usize,
    pub max_net_colors: usize,
    pub max_diff_pair_dimensions: usize,
    pub max_typed_string_bytes: usize,
}

impl Default for ProjectLimits {
    fn default() -> Self {
        Self {
            max_source_bytes: 64 * 1024 * 1024,
            max_json_nodes: 8_000_000,
            max_json_depth: 256,
            max_text_variables: 1_000_000,
            max_variants: 1_000_000,
            max_bus_aliases: 1_000_000,
            max_bus_alias_members: 8_000_000,
            max_net_classes: 1_000_000,
            max_netclass_assignments: 1_000_000,
            max_netclass_assignment_references: 4_000_000,
            max_netclass_patterns: 1_000_000,
            max_net_colors: 1_000_000,
            max_diff_pair_dimensions: 1_000_000,
            max_typed_string_bytes: 64 * 1024 * 1024,
        }
    }
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum ProjectErrorKind {
    InvalidUtf8,
    InvalidJson,
    RootNotObject,
    ResourceLimit,
    Io,
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ProjectError {
    pub kind: ProjectErrorKind,
    pub message: String,
}

impl ProjectError {
    fn new(kind: ProjectErrorKind, message: impl Into<String>) -> Self {
        Self {
            kind,
            message: message.into(),
        }
    }
}

impl Display for ProjectError {
    fn fmt(&self, formatter: &mut Formatter<'_>) -> std::fmt::Result {
        write!(formatter, "{}", self.message)
    }
}

impl std::error::Error for ProjectError {}

#[derive(Clone, Debug, Eq, PartialEq, Serialize)]
pub struct ProjectVariant {
    pub name: String,
    pub description: Option<String>,
}

#[derive(Clone, Debug, Eq, PartialEq, Serialize)]
pub struct ProjectBusAlias {
    pub name: String,
    pub members: Vec<String>,
}

#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct ProjectNetClass {
    pub name: String,
    pub description: String,
    pub track_width: Option<f64>,
    pub clearance: Option<f64>,
    pub diff_pair_gap: Option<f64>,
    pub diff_pair_width: Option<f64>,
    pub diff_pair_via_gap: Option<f64>,
    pub via_diameter: Option<f64>,
    pub via_drill: Option<f64>,
    pub microvia_diameter: Option<f64>,
    pub microvia_drill: Option<f64>,
    pub bus_width: Option<f64>,
    pub wire_width: Option<f64>,
    pub pcb_color: String,
    pub schematic_color: String,
    pub line_style: Option<i64>,
    pub priority: Option<i64>,
    pub tuning_profile: String,
}

#[derive(Clone, Debug, Eq, PartialEq, Serialize)]
pub struct ProjectNetClassPattern {
    pub pattern: String,
    pub netclass_name: String,
}

#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct ProjectNetSettings {
    pub classes: Vec<ProjectNetClass>,
    pub assignments: Vec<(String, Vec<String>)>,
    pub patterns: Vec<ProjectNetClassPattern>,
    pub colors: Vec<(String, String)>,
}

#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct ProjectDiffPairDimensions {
    pub width: Option<f64>,
    pub gap: Option<f64>,
    pub via_gap: Option<f64>,
}

#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct ProjectTuningDefaults {
    pub spacing: Option<f64>,
    pub min_amplitude: Option<f64>,
    pub max_amplitude: Option<f64>,
    pub corner_style: Option<i64>,
    pub corner_radius_percentage: Option<i64>,
    pub single_sided: Option<bool>,
}

#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct ProjectTuningSettings {
    pub diff_pair_defaults: ProjectTuningDefaults,
    pub diff_pair_skew_defaults: ProjectTuningDefaults,
    pub single_track_defaults: ProjectTuningDefaults,
}

#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct ProjectBoardDesignSettings {
    pub diff_pair_dimensions: Vec<ProjectDiffPairDimensions>,
    pub tuning: ProjectTuningSettings,
}

#[derive(Clone, Copy, Debug)]
pub struct ProjectView<'a> {
    root: &'a Map<String, Value>,
    limits: ProjectLimits,
}

impl<'a> ProjectView<'a> {
    #[must_use]
    pub const fn raw(&self) -> &'a Map<String, Value> {
        self.root
    }

    pub fn text_variables(&self) -> Result<Vec<(String, String)>, ProjectError> {
        let Some(values) = self.root.get("text_variables").and_then(Value::as_object) else {
            return Ok(Vec::new());
        };
        check_count(
            values.len(),
            self.limits.max_text_variables,
            "text variables",
        )?;
        let mut budget = StringBudget::new(self.limits.max_typed_string_bytes);
        values
            .iter()
            .map(|(name, value)| {
                let value = project_string(value);
                budget.pair(name, &value)?;
                Ok((name.clone(), value))
            })
            .collect()
    }

    /// Return KiCad's schematic drawing settings in the units consumed by the
    /// typed plotter. Project line thickness is stored in mils.
    #[must_use]
    pub fn schematic_drawing_settings(&self) -> crate::SchematicDrawingSettings {
        const MIN_PLOT_PEN_WIDTH_NM: i64 = 84_700;
        let defaults = crate::SchematicDrawingSettings::default();
        let drawing = path(self.root, &["schematic", "drawing"]).and_then(Value::as_object);
        let text_offset_ratio = drawing
            .and_then(|value| value.get("text_offset_ratio"))
            .and_then(Value::as_f64)
            .filter(|value| value.is_finite() && *value >= 0.0)
            .unwrap_or(defaults.text_offset_ratio);
        let default_line_width_nm = drawing
            .and_then(|value| value.get("default_line_thickness"))
            .and_then(Value::as_f64)
            .filter(|value| value.is_finite() && *value >= 0.0)
            .map(|mils| (mils * 25_400.0).round_ties_even() as i64)
            .map_or(defaults.default_line_width_nm, |value| {
                value.max(MIN_PLOT_PEN_WIDTH_NM)
            });
        crate::SchematicDrawingSettings {
            text_offset_ratio,
            default_line_width_nm,
        }
    }

    pub fn variants(&self) -> Result<Vec<ProjectVariant>, ProjectError> {
        let values = path(self.root, &["schematic", "variants"])
            .and_then(Value::as_array)
            .map_or(&[][..], Vec::as_slice);
        let object_count = values.iter().filter(|value| value.is_object()).count();
        check_count(object_count, self.limits.max_variants, "variants")?;
        let mut budget = StringBudget::new(self.limits.max_typed_string_bytes);
        values
            .iter()
            .filter_map(Value::as_object)
            .map(|value| {
                let name = object_string(value, "name");
                let description = match value.get("description") {
                    None | Some(Value::Null) => None,
                    Some(value) => Some(project_string(value)),
                };
                budget.string(&name)?;
                if let Some(description) = &description {
                    budget.string(description)?;
                }
                Ok(ProjectVariant { name, description })
            })
            .collect()
    }
    pub fn bus_aliases(&self) -> Result<Vec<ProjectBusAlias>, ProjectError> {
        let Some(values) =
            path(self.root, &["schematic", "bus_aliases"]).and_then(Value::as_object)
        else {
            return Ok(Vec::new());
        };
        let mut aliases = Vec::<ProjectBusAlias>::new();
        let mut accepted_alias_count = 0_usize;
        let mut member_count = 0_usize;
        let mut budget = StringBudget::new(self.limits.max_typed_string_bytes);
        for (raw_name, raw_members) in values {
            let Some(raw_members) = raw_members.as_array() else {
                continue;
            };
            let name = raw_name.trim();
            if name.is_empty() {
                continue;
            }
            accepted_alias_count = accepted_alias_count
                .checked_add(1)
                .ok_or_else(|| limit_error("project bus alias count overflows"))?;
            check_count(
                accepted_alias_count,
                self.limits.max_bus_aliases,
                "bus aliases",
            )?;
            budget.string(name)?;
            let mut members = Vec::new();
            for raw_member in raw_members {
                let Some(raw_member) = raw_member.as_str() else {
                    continue;
                };
                let member = raw_member.trim();
                if member.is_empty() {
                    continue;
                }
                member_count = member_count
                    .checked_add(1)
                    .ok_or_else(|| limit_error("project bus alias member count overflows"))?;
                check_count(
                    member_count,
                    self.limits.max_bus_alias_members,
                    "bus alias members",
                )?;
                budget.string(member)?;
                members.push(member.to_owned());
            }
            if let Some(position) = aliases.iter().position(|alias| alias.name == name) {
                aliases.remove(position);
            }
            aliases.push(ProjectBusAlias {
                name: name.to_owned(),
                members,
            });
        }
        Ok(aliases)
    }
    pub fn net_settings(&self) -> Result<ProjectNetSettings, ProjectError> {
        let settings = self.root.get("net_settings").and_then(Value::as_object);
        let mut budget = StringBudget::new(self.limits.max_typed_string_bytes);
        Ok(ProjectNetSettings {
            classes: net_classes(settings, self.limits, &mut budget)?,
            assignments: net_assignments(settings, self.limits, &mut budget)?,
            patterns: net_patterns(settings, self.limits, &mut budget)?,
            colors: net_colors(settings, self.limits, &mut budget)?,
        })
    }

    pub fn board_design_settings(&self) -> Result<ProjectBoardDesignSettings, ProjectError> {
        let settings = path(self.root, &["board", "design_settings"]).and_then(Value::as_object);
        let dimensions = settings
            .and_then(|value| value.get("diff_pair_dimensions"))
            .and_then(Value::as_array)
            .map_or(&[][..], Vec::as_slice);
        let object_count = dimensions.iter().filter(|value| value.is_object()).count();
        check_count(
            object_count,
            self.limits.max_diff_pair_dimensions,
            "differential-pair dimensions",
        )?;
        let diff_pair_dimensions = dimensions
            .iter()
            .filter_map(Value::as_object)
            .map(|value| ProjectDiffPairDimensions {
                width: optional_number(value, "width"),
                gap: optional_number(value, "gap"),
                via_gap: optional_number(value, "via_gap"),
            })
            .collect();
        let tuning = settings
            .and_then(|value| value.get("tuning_pattern_settings"))
            .and_then(Value::as_object);
        Ok(ProjectBoardDesignSettings {
            diff_pair_dimensions,
            tuning: ProjectTuningSettings {
                diff_pair_defaults: tuning_defaults(tuning, "diff_pair_defaults"),
                diff_pair_skew_defaults: tuning_defaults(tuning, "diff_pair_skew_defaults"),
                single_track_defaults: tuning_defaults(tuning, "single_track_defaults"),
            },
        })
    }

    #[must_use]
    pub fn get_path(&self, dotted_path: &str) -> Option<&'a Value> {
        let mut parts = dotted_path.split('.');
        let first = parts.next()?;
        if first.is_empty() {
            return None;
        }
        let mut value = self.root.get(first)?;
        for part in parts {
            value = value.as_object()?.get(part)?;
        }
        Some(value)
    }
}

#[derive(Clone, Debug)]
pub struct ProjectDocument {
    root: Map<String, Value>,
    limits: ProjectLimits,
}

impl ProjectDocument {
    pub fn parse(source: String, limits: ProjectLimits) -> Result<Self, ProjectError> {
        if source.len() > limits.max_source_bytes {
            return Err(limit_error("project source exceeds max_source_bytes"));
        }
        preflight_json_structure(&source, limits)?;
        let value = deserialize_project(&source)?;
        let Value::Object(root) = value else {
            return Err(ProjectError::new(
                ProjectErrorKind::RootNotObject,
                ".kicad_pro root must be a JSON object",
            ));
        };
        Ok(Self { root, limits })
    }

    pub fn from_reader(mut reader: impl Read, limits: ProjectLimits) -> Result<Self, ProjectError> {
        let read_limit = limits
            .max_source_bytes
            .checked_add(1)
            .ok_or_else(|| limit_error("project source limit overflows"))?;
        let mut bytes = Vec::new();
        reader
            .by_ref()
            .take(read_limit as u64)
            .read_to_end(&mut bytes)
            .map_err(io_error)?;
        if bytes.len() > limits.max_source_bytes {
            return Err(limit_error("project source exceeds max_source_bytes"));
        }
        let source = String::from_utf8(bytes).map_err(|error| {
            ProjectError::new(
                ProjectErrorKind::InvalidUtf8,
                format!(
                    "project source is not UTF-8 at byte {}",
                    error.utf8_error().valid_up_to()
                ),
            )
        })?;
        Self::parse(source, limits)
    }

    #[must_use]
    pub const fn view(&self) -> ProjectView<'_> {
        ProjectView {
            root: &self.root,
            limits: self.limits,
        }
    }
}

fn net_classes(
    settings: Option<&Map<String, Value>>,
    limits: ProjectLimits,
    budget: &mut StringBudget,
) -> Result<Vec<ProjectNetClass>, ProjectError> {
    let values = array_field(settings, "classes");
    let count = values.iter().filter(|value| value.is_object()).count();
    check_count(count, limits.max_net_classes, "net classes")?;
    values
        .iter()
        .filter_map(Value::as_object)
        .map(|value| {
            let result = ProjectNetClass {
                name: object_string(value, "name"),
                description: object_string(value, "description"),
                track_width: optional_number(value, "track_width"),
                clearance: optional_number(value, "clearance"),
                diff_pair_gap: optional_number(value, "diff_pair_gap"),
                diff_pair_width: optional_number(value, "diff_pair_width"),
                diff_pair_via_gap: optional_number(value, "diff_pair_via_gap"),
                via_diameter: optional_number(value, "via_diameter"),
                via_drill: optional_number(value, "via_drill"),
                microvia_diameter: optional_number(value, "microvia_diameter"),
                microvia_drill: optional_number(value, "microvia_drill"),
                bus_width: optional_number(value, "bus_width"),
                wire_width: optional_number(value, "wire_width"),
                pcb_color: object_string(value, "pcb_color"),
                schematic_color: object_string(value, "schematic_color"),
                line_style: optional_integer(value, "line_style"),
                priority: optional_integer(value, "priority"),
                tuning_profile: object_string(value, "tuning_profile"),
            };
            for item in [
                &result.name,
                &result.description,
                &result.pcb_color,
                &result.schematic_color,
                &result.tuning_profile,
            ] {
                budget.string(item)?;
            }
            Ok(result)
        })
        .collect()
}

fn net_patterns(
    settings: Option<&Map<String, Value>>,
    limits: ProjectLimits,
    budget: &mut StringBudget,
) -> Result<Vec<ProjectNetClassPattern>, ProjectError> {
    let values = array_field(settings, "netclass_patterns");
    let count = values.iter().filter(|value| value.is_object()).count();
    check_count(count, limits.max_netclass_patterns, "netclass patterns")?;
    values
        .iter()
        .filter_map(Value::as_object)
        .map(|value| {
            let pattern = object_string(value, "pattern");
            let netclass_name = object_string(value, "netclass");
            budget.pair(&pattern, &netclass_name)?;
            Ok(ProjectNetClassPattern {
                pattern,
                netclass_name,
            })
        })
        .collect()
}

fn net_colors(
    settings: Option<&Map<String, Value>>,
    limits: ProjectLimits,
    budget: &mut StringBudget,
) -> Result<Vec<(String, String)>, ProjectError> {
    let Some(values) = settings
        .and_then(|value| value.get("net_colors"))
        .and_then(Value::as_object)
    else {
        return Ok(Vec::new());
    };
    check_count(values.len(), limits.max_net_colors, "net colors")?;
    values
        .iter()
        .map(|(name, value)| {
            let value = project_string(value);
            budget.pair(name, &value)?;
            Ok((name.clone(), value))
        })
        .collect()
}

fn tuning_defaults(settings: Option<&Map<String, Value>>, field: &str) -> ProjectTuningDefaults {
    let value = settings
        .and_then(|value| value.get(field))
        .and_then(Value::as_object);
    ProjectTuningDefaults {
        spacing: value.and_then(|value| optional_number(value, "spacing")),
        min_amplitude: value.and_then(|value| optional_number(value, "min_amplitude")),
        max_amplitude: value.and_then(|value| optional_number(value, "max_amplitude")),
        corner_style: value.and_then(|value| optional_integer(value, "corner_style")),
        corner_radius_percentage: value
            .and_then(|value| optional_integer(value, "corner_radius_percentage")),
        single_sided: value
            .and_then(|value| value.get("single_sided"))
            .and_then(Value::as_bool),
    }
}

fn deserialize_project(source: &str) -> Result<Value, ProjectError> {
    let mut deserializer = serde_json::Deserializer::from_str(source);
    // The iterative preflight has already enforced the caller limit and the
    // library hard cap, so Serde's lower implicit recursion ceiling must not
    // replace the public resource contract.
    deserializer.disable_recursion_limit();
    let value = Value::deserialize(&mut deserializer).map_err(json_error)?;
    deserializer.end().map_err(json_error)?;
    Ok(value)
}

fn json_error(error: serde_json::Error) -> ProjectError {
    ProjectError::new(ProjectErrorKind::InvalidJson, error.to_string())
}

struct StringBudget {
    used: usize,
    maximum: usize,
}

impl StringBudget {
    const fn new(maximum: usize) -> Self {
        Self { used: 0, maximum }
    }

    fn string(&mut self, value: &str) -> Result<(), ProjectError> {
        self.used = self
            .used
            .checked_add(value.len())
            .ok_or_else(|| limit_error("project typed string bytes overflow"))?;
        check_count(self.used, self.maximum, "typed string bytes")
    }

    fn pair(&mut self, first: &str, second: &str) -> Result<(), ProjectError> {
        self.string(first)?;
        self.string(second)
    }
}

fn path<'a>(root: &'a Map<String, Value>, parts: &[&str]) -> Option<&'a Value> {
    let mut value = root.get(*parts.first()?)?;
    for part in &parts[1..] {
        value = value.as_object()?.get(*part)?;
    }
    Some(value)
}

fn array_field<'a>(settings: Option<&'a Map<String, Value>>, field: &str) -> &'a [Value] {
    settings
        .and_then(|value| value.get(field))
        .and_then(Value::as_array)
        .map_or(&[], Vec::as_slice)
}

fn optional_number(value: &Map<String, Value>, field: &str) -> Option<f64> {
    value.get(field).and_then(Value::as_f64)
}

fn optional_integer(value: &Map<String, Value>, field: &str) -> Option<i64> {
    value.get(field).and_then(Value::as_i64)
}

fn object_string(value: &Map<String, Value>, field: &str) -> String {
    value.get(field).map_or_else(String::new, project_string)
}

fn project_string(value: &Value) -> String {
    match value {
        Value::Null | Value::Bool(false) => String::new(),
        Value::String(value) => value.clone(),
        Value::Number(value) if value.as_f64() == Some(0.0) => String::new(),
        _ => value.to_string(),
    }
}

fn check_count(actual: usize, maximum: usize, label: &str) -> Result<(), ProjectError> {
    if actual > maximum {
        return Err(limit_error(format!(
            "project {label} exceed configured limit"
        )));
    }
    Ok(())
}

fn limit_error(message: impl Into<String>) -> ProjectError {
    ProjectError::new(ProjectErrorKind::ResourceLimit, message)
}

fn io_error(error: std::io::Error) -> ProjectError {
    ProjectError::new(ProjectErrorKind::Io, format!("project I/O failed: {error}"))
}
