use crate::KiCadTitleBlock;
use crate::schematic_bundle_indexes::{
    index_bundle_legacy_instances, index_library_symbols, portable_file_stem,
    resolve_library_pin_owners,
};
use crate::schematic_effective::{SchematicEffectiveSymbol, resolve_effective_symbols};
use crate::schematic_project::{ProjectSchematicSettings, project_schematic_settings_with_limits};
use crate::schematic_source::{
    SchematicBusAlias, SchematicBusEntry, SchematicConnectivity, SchematicJunction, SchematicLabel,
    SchematicLegacySymbolInstance, SchematicLibrarySymbol, SchematicNetclassFlag,
    SchematicNoConnect, SchematicPlacedSymbol, SchematicPolyline, SchematicSheetPin,
    SchematicSymbolProperty, direct_scalars, parse_bus_aliases, parse_embedded_library_symbols,
    parse_legacy_symbol_instances, parse_placed_symbols, parse_sheet_pin, parse_source_carriers,
    property_scalars,
};
use crate::schematic_terminals::{SchematicSymbolTerminal, resolve_symbol_terminals};
use crate::sexpr::{Lexer, Token, TokenKind, decode_quoted};
use crate::sexpr_projection::{FormSpan, ProjectionLimits, Selector, scan_form_spans_with_limits};
use crate::source_bundle::{SourceBundle, SourceBundleError, SourceBundleErrorKind};
use prism_kicad_contracts::generated::source_bundle_manifest::SourceKind;
use std::borrow::Cow;
use std::collections::{BTreeSet, HashMap};
mod document;
mod hierarchy;
mod path_helpers;
mod sheet_parse;
mod title_block;
use hierarchy::{hierarchy_roots, realize_occurrences};
use path_helpers::{portable_file_name, portable_parent};
use sheet_parse::{SheetParseState, default_sheet};
use title_block::parse_title_block;

pub use crate::schematic_bundle_limits::SchematicBundleLimits;
pub use document::{SchematicDocument, SchematicDocumentLimits};
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SchematicSheet {
    pub uuid: String,
    pub sheet_name: String,
    pub sheet_file: String,
    pub in_bom: bool,
    pub on_board: bool,
    pub dnp: bool,
    pub exclude_from_sim: bool,
    pub properties: Vec<SchematicSymbolProperty>,
    pub pins: Vec<SchematicSheetPin>,
    pub page_instances: Vec<SchematicPageInstance>,
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SchematicPageInstance {
    pub path: String,
    pub page_number: usize,
}

#[derive(Clone, Debug, PartialEq)]
pub struct SchematicDefinition {
    pub source_path: String,
    pub version: Option<String>,
    pub generator: Option<String>,
    pub generator_version: Option<String>,
    pub uuid: Option<String>,
    pub title_block: Option<KiCadTitleBlock>,
    pub sheets: Vec<SchematicSheet>,
    pub root_page_instances: Vec<SchematicPageInstance>,
    pub symbols: Vec<SchematicPlacedSymbol>,
    pub library_symbols: Vec<SchematicLibrarySymbol>,
    pub legacy_symbol_instances: Vec<SchematicLegacySymbolInstance>,
    pub wires: Vec<SchematicPolyline>,
    pub buses: Vec<SchematicPolyline>,
    pub bus_entries: Vec<SchematicBusEntry>,
    pub bus_aliases: Vec<SchematicBusAlias>,
    pub junctions: Vec<SchematicJunction>,
    pub no_connects: Vec<SchematicNoConnect>,
    pub labels: Vec<SchematicLabel>,
    /// Netclass flags (amendment S); not connectivity drivers.
    pub flags: Vec<SchematicNetclassFlag>,
    pub connectivity: SchematicConnectivity,
    legacy_symbol_instance_by_path: HashMap<String, usize>,
    pub(crate) library_symbol_by_key: HashMap<String, usize>,
    pub(crate) library_pin_owner_by_symbol: Vec<Option<usize>>,
}

impl SchematicDefinition {
    pub fn legacy_symbol_instance(&self, path: &str) -> Option<&SchematicLegacySymbolInstance> {
        self.legacy_symbol_instance_by_path
            .get(path.trim_end_matches('/'))
            .map(|index| &self.legacy_symbol_instances[*index])
    }
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SchematicOccurrence {
    pub index: usize,
    pub source_path: String,
    pub parent_index: Option<usize>,
    pub parent_sheet_index: Option<usize>,
    pub sheet_uuid: Option<String>,
    pub sheet_name: String,
    pub sheet_file: String,
    pub occurrence_address: String,
    pub legacy_address: String,
    pub human_address: String,
    pub effective_in_bom: bool,
    pub effective_on_board: bool,
    pub effective_dnp: bool,
    pub effective_exclude_from_sim: bool,
}

impl SchematicOccurrence {
    /// The root schematic of a single-root project, which carries no sheet of
    /// its own and is named after its file. A KiCad 10 multi-root project's
    /// top-level sheets are top-level occurrences with a name and file.
    #[must_use]
    pub fn is_root_schematic(&self) -> bool {
        self.parent_index.is_none() && self.sheet_file.is_empty()
    }
}

#[derive(Clone, Debug)]
pub struct SchematicBundleIndex {
    limits: SchematicBundleLimits,
    project_name: String,
    project_file: String,
    source_anchor: String,
    project_settings: ProjectSchematicSettings,
    definitions: Vec<SchematicDefinition>,
    definition_by_path: HashMap<String, usize>,
    occurrences: Vec<SchematicOccurrence>,
    legacy_symbol_instance_by_path: HashMap<String, (usize, usize)>,
    bundle_identity_sha256: [u8; 32],
}

#[derive(Clone, Copy, Debug, Default, Eq, PartialEq)]
pub struct SchematicBundleIndexBuildProfile {
    pub parse_definitions_ns: u64,
    pub realize_occurrences_ns: u64,
    pub assemble_indexes_ns: u64,
}

impl SchematicBundleIndex {
    /// Scan every schematic source once, then realize the reachable hierarchy.
    pub fn build(
        bundle: &SourceBundle,
        limits: SchematicBundleLimits,
    ) -> Result<Self, SourceBundleError> {
        Self::build_internal(bundle, limits, false).map(|(index, _profile)| index)
    }

    pub fn build_profiled(
        bundle: &SourceBundle,
        limits: SchematicBundleLimits,
    ) -> Result<(Self, SchematicBundleIndexBuildProfile), SourceBundleError> {
        Self::build_internal(bundle, limits, true)
    }

    fn build_internal(
        bundle: &SourceBundle,
        limits: SchematicBundleLimits,
        profile: bool,
    ) -> Result<(Self, SchematicBundleIndexBuildProfile), SourceBundleError> {
        let definitions_started = profile.then(std::time::Instant::now);
        let root_path = bundle.root_schematic_path();
        let mut ordered_sources = Vec::with_capacity(bundle.sources().len());
        ordered_sources.push(bundle.root_schematic());
        for source in bundle.sources() {
            if source.kind() == SourceKind::Schematic && source.path() != root_path {
                ordered_sources.push(source);
            }
        }
        let parsed =
            crate::board_materialization::parallel::map_in_order(&ordered_sources, 4, |source| {
                parse_schematic_definition(source, limits)
            });
        let mut definitions = Vec::with_capacity(parsed.len());
        let mut definition_by_path = HashMap::with_capacity(parsed.len());
        for definition in parsed {
            let definition = definition?;
            definition_by_path.insert(definition.source_path.clone(), definitions.len());
            definitions.push(definition);
        }
        let parse_definitions_ns = elapsed_ns(definitions_started);
        let occurrences_started = profile.then(std::time::Instant::now);
        let project_settings = project_schematic_settings_with_limits(bundle.project(), limits)?;
        let project_name = bundle
            .project_path()
            .map_or_else(String::new, portable_file_stem);
        let variables = crate::sheet_file::Variables {
            project_name: &project_name,
            text: Some(&project_settings.text_variables),
        };
        let roots = hierarchy_roots(
            bundle,
            &project_settings.top_level_sheets,
            &definitions,
            &definition_by_path,
            limits,
        )?;
        let occurrences = realize_occurrences(
            bundle,
            roots,
            &definitions,
            &definition_by_path,
            variables,
            limits,
        )?;
        let realize_occurrences_ns = elapsed_ns(occurrences_started);
        let indexes_started = profile.then(std::time::Instant::now);
        let legacy_symbol_instance_by_path = index_bundle_legacy_instances(&definitions);
        let identity_path = bundle
            .project_path()
            .unwrap_or_else(|| bundle.root_schematic_path());
        let project_file = portable_file_name(identity_path).to_owned();
        let source_anchor = portable_parent(identity_path).to_owned();
        let bundle_identity_sha256 = bundle.bundle_identity_sha256();
        let assemble_indexes_ns = elapsed_ns(indexes_started);
        let index = Self {
            limits,
            project_name,
            project_file,
            source_anchor,
            project_settings,
            definitions,
            definition_by_path,
            occurrences,
            legacy_symbol_instance_by_path,
            bundle_identity_sha256,
        };
        Ok((
            index,
            SchematicBundleIndexBuildProfile {
                parse_definitions_ns,
                realize_occurrences_ns,
                assemble_indexes_ns,
            },
        ))
    }

    pub fn definitions(&self) -> impl ExactSizeIterator<Item = &SchematicDefinition> {
        self.definitions.iter()
    }
    pub fn subpart_settings(&self) -> crate::SchematicSubpartSettings {
        self.project_settings.subparts
    }
    pub fn project_bus_aliases(&self) -> &[crate::ProjectBusAlias] {
        &self.project_settings.bus_aliases
    }
    pub fn definition(&self, source_path: &str) -> Option<&SchematicDefinition> {
        self.definition_by_path
            .get(source_path)
            .map(|index| &self.definitions[*index])
    }

    pub fn occurrences(&self) -> impl ExactSizeIterator<Item = &SchematicOccurrence> {
        self.occurrences.iter()
    }

    pub fn occurrence(&self, occurrence_index: usize) -> Option<&SchematicOccurrence> {
        occurrence_index
            .checked_sub(1)
            .and_then(|index| self.occurrences.get(index))
            .filter(|occurrence| occurrence.index == occurrence_index)
    }

    pub fn project_name(&self) -> &str {
        &self.project_name
    }

    pub(crate) fn bundle_belongs_to(&self, bundle: &SourceBundle) -> bool {
        self.bundle_identity_sha256 == bundle.bundle_identity_sha256()
    }

    /// Portable filename used by the compiled-graph identity scope.
    pub fn project_file(&self) -> &str {
        &self.project_file
    }

    /// Return a source path relative to the project/top-schematic directory.
    pub fn portable_source_path<'a>(&self, source_path: &'a str) -> &'a str {
        if self.source_anchor.is_empty() {
            return source_path;
        }
        source_path
            .strip_prefix(&self.source_anchor)
            .and_then(|value| value.strip_prefix('/'))
            .unwrap_or(source_path)
    }

    pub fn effective_symbols(
        &self,
        occurrence_index: usize,
        variant_name: Option<&str>,
    ) -> Result<Vec<SchematicEffectiveSymbol>, SourceBundleError> {
        let occurrence = occurrence_index
            .checked_sub(1)
            .and_then(|index| self.occurrences.get(index))
            .filter(|occurrence| occurrence.index == occurrence_index)
            .ok_or_else(|| {
                SourceBundleError::new(
                    SourceBundleErrorKind::Schematic,
                    None,
                    "schematic occurrence index is out of range",
                )
            })?;
        let definition = self.definition(&occurrence.source_path).ok_or_else(|| {
            SourceBundleError::new(
                SourceBundleErrorKind::MissingSource,
                Some(&occurrence.source_path),
                "schematic occurrence definition is missing",
            )
        })?;
        resolve_effective_symbols(
            definition,
            occurrence,
            &self.project_name,
            variant_name,
            &self.definitions,
            &self.legacy_symbol_instance_by_path,
        )
    }

    pub fn symbol_terminals(
        &self,
        occurrence_index: usize,
    ) -> Result<Vec<SchematicSymbolTerminal>, SourceBundleError> {
        let occurrence = occurrence_index
            .checked_sub(1)
            .and_then(|index| self.occurrences.get(index))
            .filter(|occurrence| occurrence.index == occurrence_index)
            .ok_or_else(|| {
                SourceBundleError::new(
                    SourceBundleErrorKind::Schematic,
                    None,
                    "schematic occurrence index is out of range",
                )
            })?;
        let definition = self.definition(&occurrence.source_path).ok_or_else(|| {
            SourceBundleError::new(
                SourceBundleErrorKind::MissingSource,
                Some(&occurrence.source_path),
                "schematic occurrence definition is missing",
            )
        })?;
        let effective = self.effective_symbols(occurrence_index, None)?;
        resolve_symbol_terminals(definition, occurrence, &effective, self.limits)
    }
}

fn elapsed_ns(started: Option<std::time::Instant>) -> u64 {
    started.map_or(0, |started| {
        u64::try_from(started.elapsed().as_nanos()).unwrap_or(u64::MAX)
    })
}

fn parse_schematic_definition(
    source: &crate::SourceFile,
    limits: SchematicBundleLimits,
) -> Result<SchematicDefinition, SourceBundleError> {
    let text = source.text()?;
    parse_schematic_definition_text(text, source.path(), limits)
}

fn parse_schematic_definition_text(
    text: &str,
    source_path: &str,
    limits: SchematicBundleLimits,
) -> Result<SchematicDefinition, SourceBundleError> {
    let spans = scan_form_spans_with_limits(
        text,
        &schematic_selector(),
        ProjectionLimits {
            max_source_bytes: limits.max_source_bytes,
            max_depth: limits.max_depth,
            max_selected_forms: limits.max_selected_forms_per_source,
            ..ProjectionLimits::default()
        },
    )
    .map_err(|error| schematic_error(source_path, error))?;
    let roots = spans
        .iter()
        .filter(|span| span.depth == 0)
        .collect::<Vec<_>>();
    if roots.len() != 1 || roots[0].head.as_deref() != Some("kicad_sch") {
        return Err(SourceBundleError::new(
            SourceBundleErrorKind::Schematic,
            Some(source_path),
            "schematic source must contain exactly one kicad_sch root",
        ));
    }

    let mut definition = SchematicDefinition {
        source_path: source_path.to_owned(),
        version: None,
        generator: None,
        generator_version: None,
        uuid: None,
        title_block: None,
        sheets: Vec::new(),
        root_page_instances: Vec::new(),
        symbols: Vec::new(),
        library_symbols: Vec::new(),
        legacy_symbol_instances: Vec::new(),
        wires: Vec::new(),
        buses: Vec::new(),
        bus_entries: Vec::new(),
        bus_aliases: Vec::new(),
        junctions: Vec::new(),
        no_connects: Vec::new(),
        labels: Vec::new(),
        flags: Vec::new(),
        connectivity: SchematicConnectivity::default(),
        legacy_symbol_instance_by_path: HashMap::new(),
        library_symbol_by_key: HashMap::new(),
        library_pin_owner_by_symbol: Vec::new(),
    };
    populate_schematic_definition(&mut definition, text, &spans, source_path, limits)?;
    definition.title_block = parse_title_block(text, &spans, source_path, limits)?;
    definition.symbols = parse_placed_symbols(text, source_path, &spans, limits)?;
    definition.library_symbols = parse_embedded_library_symbols(text, source_path, &spans, limits)?;
    definition.library_symbol_by_key = index_library_symbols(
        &definition.library_symbols,
        source_path,
        limits.max_library_lookup_key_bytes_per_source,
    )?;
    definition.library_pin_owner_by_symbol = resolve_library_pin_owners(
        &definition.library_symbols,
        &definition.library_symbol_by_key,
    );
    definition.bus_aliases = parse_bus_aliases(text, source_path, &spans, limits)?;
    definition.legacy_symbol_instances =
        parse_legacy_symbol_instances(text, source_path, &spans, limits)?;
    for (index, instance) in definition.legacy_symbol_instances.iter().enumerate() {
        let path = instance.path.trim_end_matches('/');
        if !path.is_empty() {
            definition
                .legacy_symbol_instance_by_path
                .entry(path.to_owned())
                .or_insert(index);
        }
    }
    let carriers = parse_source_carriers(text, source_path, &spans, limits)?;
    definition.wires = carriers.wires;
    definition.buses = carriers.buses;
    definition.bus_entries = carriers.bus_entries;
    definition.junctions = carriers.junctions;
    definition.no_connects = carriers.no_connects;
    definition.labels = carriers.labels;
    definition.flags = carriers.flags;
    definition.connectivity = carriers.connectivity;
    if definition
        .sheets
        .iter()
        .any(|sheet| sheet.sheet_file.is_empty())
    {
        return Err(SourceBundleError::new(
            SourceBundleErrorKind::Schematic,
            Some(source_path),
            "hierarchical sheet is missing Sheetfile",
        ));
    }
    Ok(definition)
}

fn populate_schematic_definition(
    definition: &mut SchematicDefinition,
    text: &str,
    spans: &[FormSpan],
    source_path: &str,
    limits: SchematicBundleLimits,
) -> Result<(), SourceBundleError> {
    let mut current_sheet: Option<usize> = None;
    let mut sheet_states = Vec::new();
    let mut page_budget = PageInstanceBudget::default();
    for span in spans {
        match (span.depth, span.head.as_deref()) {
            (1, Some("version")) => {
                set_scalar(&mut definition.version, text, span, source_path, limits)?
            }
            (1, Some("generator")) => {
                set_scalar(&mut definition.generator, text, span, source_path, limits)?
            }
            (1, Some("generator_version")) => set_scalar(
                &mut definition.generator_version,
                text,
                span,
                source_path,
                limits,
            )?,
            (1, Some("uuid")) => set_scalar(&mut definition.uuid, text, span, source_path, limits)?,
            (1, Some("sheet")) => {
                if definition.sheets.len() >= limits.max_sheets_per_source {
                    return Err(schematic_limit(
                        source_path,
                        "sheet count exceeds its limit",
                    ));
                }
                definition.sheets.push(default_sheet());
                sheet_states.push(SheetParseState::default());
                current_sheet = Some(definition.sheets.len() - 1);
            }
            (1, Some("sheet_instances")) => {
                definition.root_page_instances =
                    page_instances(text, span, source_path, limits, &mut page_budget)?;
            }
            (2, head) if span.path.get(1).is_some_and(|part| part == "sheet") => {
                let Some(index) = current_sheet else {
                    return Err(SourceBundleError::new(
                        SourceBundleErrorKind::Schematic,
                        Some(source_path),
                        "selected sheet child has no owning sheet",
                    ));
                };
                parse_sheet_child(
                    &mut definition.sheets[index],
                    &mut sheet_states[index],
                    head,
                    text,
                    span,
                    source_path,
                    limits,
                    &mut page_budget,
                )?;
            }
            _ => {}
        }
    }
    Ok(())
}

#[allow(
    clippy::too_many_arguments,
    reason = "sheet parsing updates the owner, local state, and one source-wide page budget"
)]
fn parse_sheet_child(
    sheet: &mut SchematicSheet,
    state: &mut SheetParseState,
    head: Option<&str>,
    text: &str,
    span: &FormSpan,
    source_path: &str,
    limits: SchematicBundleLimits,
    page_budget: &mut PageInstanceBudget,
) -> Result<(), SourceBundleError> {
    match head {
        Some("uuid") => set_required_string(&mut sheet.uuid, text, span, source_path, limits)?,
        Some("property") => parse_sheet_property(sheet, state, text, span, source_path, limits)?,
        Some("pin") => {
            if sheet.pins.len() >= limits.max_sheet_pins_per_sheet {
                return Err(schematic_limit(
                    source_path,
                    "sheet pin count exceeds its limit",
                ));
            }
            sheet
                .pins
                .push(parse_sheet_pin(text, span, source_path, limits)?);
        }
        Some("instances") => {
            sheet.page_instances = page_instances(text, span, source_path, limits, page_budget)?;
        }
        Some(head) => parse_sheet_flag(sheet, state, head, text, span, source_path, limits)?,
        None => {}
    }
    Ok(())
}

fn parse_sheet_property(
    sheet: &mut SchematicSheet,
    state: &mut SheetParseState,
    text: &str,
    span: &FormSpan,
    source_path: &str,
    limits: SchematicBundleLimits,
) -> Result<(), SourceBundleError> {
    state.property_count = state.property_count.saturating_add(1);
    if state.property_count > limits.max_sheet_properties {
        return Err(schematic_limit(
            source_path,
            "sheet property count exceeds its limit",
        ));
    }
    let property = property_scalars(text, span, source_path, limits)?;
    if property.count < 2 {
        return Err(SourceBundleError::new(
            SourceBundleErrorKind::Schematic,
            Some(source_path),
            "sheet property requires a name and value",
        ));
    }
    let values = [property.key, property.value];
    sheet.properties.push(SchematicSymbolProperty {
        key: values[0].clone(),
        value: values[1].clone(),
        private: property.private,
    });
    match values[0].as_str() {
        "Sheetname" | "Sheet name" if !state.sheet_name_seen => {
            state.sheet_name_seen = true;
            sheet.sheet_name.clone_from(&values[1]);
        }
        "Sheetfile" | "Sheet file" if !state.sheet_file_seen => {
            state.sheet_file_seen = true;
            sheet.sheet_file.clone_from(&values[1]);
        }
        _ => {}
    }
    Ok(())
}

fn parse_sheet_flag(
    sheet: &mut SchematicSheet,
    state: &mut SheetParseState,
    head: &str,
    text: &str,
    span: &FormSpan,
    source_path: &str,
    limits: SchematicBundleLimits,
) -> Result<(), SourceBundleError> {
    match head {
        "in_bom" => set_first_boolean(
            &mut state.in_bom_seen,
            &mut sheet.in_bom,
            text,
            span,
            source_path,
            limits,
        ),
        "on_board" => set_first_boolean(
            &mut state.on_board_seen,
            &mut sheet.on_board,
            text,
            span,
            source_path,
            limits,
        ),
        "dnp" => set_first_boolean(
            &mut state.dnp_seen,
            &mut sheet.dnp,
            text,
            span,
            source_path,
            limits,
        ),
        "exclude_from_sim" => set_first_boolean(
            &mut state.exclude_from_sim_seen,
            &mut sheet.exclude_from_sim,
            text,
            span,
            source_path,
            limits,
        ),
        _ => Ok(()),
    }
}

fn set_first_boolean(
    seen: &mut bool,
    target: &mut bool,
    text: &str,
    span: &FormSpan,
    source_path: &str,
    limits: SchematicBundleLimits,
) -> Result<(), SourceBundleError> {
    if !*seen {
        *seen = true;
        *target = direct_yes_no(text, span, source_path, limits)?;
    }
    Ok(())
}

/// A repeated form overwrites the earlier one, as KiCad's parser assigns each in turn
/// (`SCH_IO_KICAD_SEXPR_PARSER::ParseSchematic`).
fn set_scalar(
    target: &mut Option<String>,
    source: &str,
    span: &FormSpan,
    source_path: &str,
    limits: SchematicBundleLimits,
) -> Result<(), SourceBundleError> {
    let values = direct_scalars(source, span, 1, source_path, limits)?;
    let value = values.into_iter().next().ok_or_else(|| {
        SourceBundleError::new(
            SourceBundleErrorKind::Schematic,
            Some(source_path),
            format!(
                "{} form is missing its value",
                span.head.as_deref().unwrap_or("scalar")
            ),
        )
    })?;
    *target = Some(value);
    Ok(())
}

/// As [`set_scalar`], for a value that must not be empty.
fn set_required_string(
    target: &mut String,
    source: &str,
    span: &FormSpan,
    source_path: &str,
    limits: SchematicBundleLimits,
) -> Result<(), SourceBundleError> {
    let values = direct_scalars(source, span, 1, source_path, limits)?;
    *target = values.into_iter().next().ok_or_else(|| {
        SourceBundleError::new(
            SourceBundleErrorKind::Schematic,
            Some(source_path),
            format!(
                "{} form is missing its value",
                span.head.as_deref().unwrap_or("scalar")
            ),
        )
    })?;
    Ok(())
}

fn schematic_selector() -> Selector {
    let paths = [
        &["kicad_sch"][..],
        &["kicad_sch", "version"],
        &["kicad_sch", "generator"],
        &["kicad_sch", "generator_version"],
        &["kicad_sch", "uuid"],
        &["kicad_sch", "title_block"],
        &["kicad_sch", "title_block", "title"],
        &["kicad_sch", "title_block", "date"],
        &["kicad_sch", "title_block", "rev"],
        &["kicad_sch", "title_block", "company"],
        &["kicad_sch", "title_block", "comment"],
        &["kicad_sch", "sheet"],
        &["kicad_sch", "sheet", "uuid"],
        &["kicad_sch", "sheet", "property"],
        &["kicad_sch", "sheet", "in_bom"],
        &["kicad_sch", "sheet", "on_board"],
        &["kicad_sch", "sheet", "dnp"],
        &["kicad_sch", "sheet", "exclude_from_sim"],
        &["kicad_sch", "sheet", "pin"],
        &["kicad_sch", "sheet", "instances"],
        &["kicad_sch", "sheet_instances"],
        &["kicad_sch", "wire"],
        &["kicad_sch", "bus"],
        &["kicad_sch", "bus_entry"],
        &["kicad_sch", "bus_alias"],
        &["kicad_sch", "junction"],
        &["kicad_sch", "no_connect"],
        &["kicad_sch", "label"],
        &["kicad_sch", "global_label"],
        &["kicad_sch", "hierarchical_label"],
        &["kicad_sch", "netclass_flag"],
        &["kicad_sch", "directive_label"],
        &["kicad_sch", "symbol"],
        &["kicad_sch", "lib_symbols"],
        &["kicad_sch", "symbol_instances"],
    ]
    .into_iter()
    .map(|path| path.iter().map(|part| (*part).to_owned()).collect())
    .collect::<BTreeSet<Vec<String>>>();
    Selector {
        paths: Some(paths),
        min_depth: Some(0),
        max_depth: Some(2),
        ..Selector::default()
    }
}

fn page_instances(
    text: &str,
    span: &FormSpan,
    source_path: &str,
    limits: SchematicBundleLimits,
    budget: &mut PageInstanceBudget,
) -> Result<Vec<SchematicPageInstance>, SourceBundleError> {
    let form = span
        .text(text)
        .map_err(|error| schematic_error(source_path, error))?;
    let mut lexer = Lexer::new(form);
    let mut expecting_head = false;
    let mut current_path = None;
    let mut expecting_path_value = false;
    let mut expecting_page_value = false;
    let mut instances = Vec::new();
    while let Some(token) = lexer
        .next()
        .transpose()
        .map_err(|error| schematic_error(source_path, error))?
    {
        match token.kind {
            TokenKind::Left => {
                expecting_head = true;
                expecting_path_value = false;
                expecting_page_value = false;
            }
            TokenKind::Right => {
                expecting_head = false;
                expecting_path_value = false;
                expecting_page_value = false;
            }
            _ if expecting_head => {
                let head = decoded(token);
                expecting_path_value = head == "path";
                expecting_page_value = head == "page";
                expecting_head = false;
            }
            _ if expecting_path_value => {
                current_path = Some(decoded(token).into_owned());
                expecting_path_value = false;
            }
            _ if expecting_page_value => {
                let value = decoded(token);
                expecting_page_value = false;
                let Some(page_number) = value.parse().ok() else {
                    continue;
                };
                let path = current_path.clone().unwrap_or_default();
                budget.charge(&path, source_path, limits)?;
                instances.push(SchematicPageInstance { path, page_number });
            }
            _ => {}
        }
    }
    Ok(instances)
}

#[derive(Default)]
struct PageInstanceBudget {
    count: usize,
    path_bytes: usize,
}

impl PageInstanceBudget {
    fn charge(
        &mut self,
        path: &str,
        source_path: &str,
        limits: SchematicBundleLimits,
    ) -> Result<(), SourceBundleError> {
        self.count = self
            .count
            .checked_add(1)
            .ok_or_else(|| schematic_limit(source_path, "sheet page instance count overflowed"))?;
        if self.count > limits.max_page_instances_per_source {
            return Err(schematic_limit(
                source_path,
                "sheet page instance count exceeds its limit",
            ));
        }
        self.path_bytes = self.path_bytes.checked_add(path.len()).ok_or_else(|| {
            schematic_limit(source_path, "sheet page instance path bytes overflowed")
        })?;
        if self.path_bytes > limits.max_page_instance_bytes_per_source {
            return Err(schematic_limit(
                source_path,
                "sheet page instance path bytes exceed their limit",
            ));
        }
        Ok(())
    }
}

fn direct_yes_no(
    source: &str,
    span: &FormSpan,
    source_path: &str,
    limits: SchematicBundleLimits,
) -> Result<bool, SourceBundleError> {
    match direct_scalars(source, span, 1, source_path, limits)?
        .first()
        .map(String::as_str)
    {
        Some("yes") => Ok(true),
        Some("no") => Ok(false),
        _ => Err(SourceBundleError::new(
            SourceBundleErrorKind::Schematic,
            Some(source_path),
            "schematic boolean requires yes or no",
        )),
    }
}

fn decoded(token: Token<'_>) -> Cow<'_, str> {
    if token.kind == TokenKind::QuotedString {
        Cow::Owned(decode_quoted(token.lexeme))
    } else {
        Cow::Borrowed(token.lexeme)
    }
}

fn schematic_error(path: &str, error: crate::Error) -> SourceBundleError {
    let kind = if error.kind == crate::ErrorKind::ResourceLimit {
        SourceBundleErrorKind::ResourceLimit
    } else {
        SourceBundleErrorKind::Schematic
    };
    SourceBundleError::new(kind, Some(path), error.to_string())
}

fn schematic_limit(path: &str, message: impl Into<String>) -> SourceBundleError {
    SourceBundleError::new(SourceBundleErrorKind::ResourceLimit, Some(path), message)
}
