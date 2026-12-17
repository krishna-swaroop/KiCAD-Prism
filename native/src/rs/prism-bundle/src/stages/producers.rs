//! The parse stage's projection producers and how they run: all at once,
//! with `design.json` built beside them (amendment C2r §2 item 8).
//!
//! The semantic index stays typed (`SemanticIndexA3`) until every producer
//! has finished: its `designKey` covers the whole read set, so stage parse
//! sets the field and serializes the member once, after the run
//! (bundle-format.md §2.3).
//!
//! When the run writes a bundle, every other producer serializes its member
//! on its own thread as soon as it has built it, and `design.json` once the
//! semantic index has read it: a document's tree is then freed at once, and
//! the trees of all nine are never alive together (EDA-04903's parse held
//! about 1.9 GB that way). `projections/project.json` stays a value: the stage
//! reads its references.

use super::design;
use super::parse::Design;
use super::{MemberContent, PreEncoded};
use crate::manifest::{DESIGN_PATH, PROJECTIONS, json_bytes};
use prism_kicad_contracts::generated::prism_board_objects_a0::BoardObjectsA0;
use prism_kicad_contracts::generated::prism_semantic_index_a3::SemanticIndexA3;
use prism_projections::Produced;
use serde_json::Value;
use std::sync::Arc;

/// Threshold above which a worker pre-compresses its output on its own thread.
const PRE_ENCODE_THRESHOLD: usize = 256 * 1024;

fn content_for(bytes: Vec<u8>, pre_encode: bool) -> MemberContent {
    let arc: Arc<[u8]> = Arc::from(bytes);
    if pre_encode && arc.len() >= PRE_ENCODE_THRESHOLD {
        MemberContent::PreEncoded(PreEncoded::from_bytes(arc))
    } else {
        MemberContent::Bytes(arc)
    }
}

/// One producer's output.
pub(super) enum ProjectionResult {
    /// A document already kept as JSON, as the other seven producers build it.
    Json {
        /// The document.
        value: Value,
        /// Its recorded warnings.
        warnings: Vec<prism_projections::ProducerWarning>,
    },
    /// The semantic index, still typed.
    SemanticIndex {
        /// The document; stage parse sets `designKey` before serializing it.
        document: Box<SemanticIndexA3>,
        /// Its recorded warnings.
        warnings: Vec<prism_projections::ProducerWarning>,
    },
    /// The board objects, still typed, for an in-memory parse.
    BoardObjects {
        /// The document.
        document: Box<BoardObjectsA0>,
        /// Its recorded warnings.
        warnings: Vec<prism_projections::ProducerWarning>,
    },
    /// A document already serialized as its member's bytes (optionally pre-encoded), for a bundle.
    Encoded {
        /// The schema id the document declares.
        schema: String,
        /// The member's content.
        content: MemberContent,
        /// Its recorded warnings.
        warnings: Vec<prism_projections::ProducerWarning>,
    },
}

impl ProjectionResult {
    /// The schema id the document declares, the document as stage parse keeps
    /// or serializes it, and its warnings.
    pub(super) fn into_parts(
        self,
    ) -> (
        Option<String>,
        super::Document,
        Vec<prism_projections::ProducerWarning>,
    ) {
        match self {
            Self::Json { value, warnings } => {
                let schema = value
                    .get("schema")
                    .and_then(Value::as_str)
                    .map(str::to_owned);
                (schema, super::Document::Json(value), warnings)
            }
            Self::SemanticIndex { document, warnings } => (
                Some(document.schema.clone()),
                super::Document::SemanticIndex(document),
                warnings,
            ),
            Self::BoardObjects { document, warnings } => (
                Some(document.schema.clone()),
                super::Document::BoardObjects(document),
                warnings,
            ),
            Self::Encoded { .. } => unreachable!("an encoded member is recorded as bytes"),
        }
    }
}

/// A producer; `encode` asks for the member's bytes instead of its value.
type Producer =
    fn(&prism_projections::ProjectionInput<'_>, bool) -> Result<ProjectionResult, String>;

type SemanticProducer = fn(
    &prism_projections::ProjectionInput<'_>,
)
    -> Result<Produced<SemanticIndexA3>, prism_projections::ProjectionError>;

type BoardObjectsProducer =
    fn(
        &prism_projections::ProjectionInput<'_>,
    ) -> Result<Produced<BoardObjectsA0>, prism_projections::ProjectionError>;

#[derive(Clone, Copy)]
enum ProducerKind {
    Json(Producer),
    Semantic(SemanticProducer),
    BoardObjects(BoardObjectsProducer),
}

/// A typed document as its member's bytes (`encode`) or as a value; `schema`
/// reads the id it declares.
fn produced<T: serde::Serialize>(
    result: Result<Produced<T>, prism_projections::ProjectionError>,
    schema: fn(&T) -> &str,
    encode: bool,
) -> Result<ProjectionResult, String> {
    let produced = result.map_err(|error| error.message)?;
    if encode {
        return Ok(ProjectionResult::Encoded {
            schema: schema(&produced.document).to_owned(),
            content: content_for(json_bytes(&produced.document), true),
            warnings: produced.warnings,
        });
    }
    let value = serde_json::to_value(&produced.document).map_err(|error| error.to_string())?;
    Ok(ProjectionResult::Json {
        value,
        warnings: produced.warnings,
    })
}

fn semantic(
    result: Result<Produced<SemanticIndexA3>, prism_projections::ProjectionError>,
) -> Result<ProjectionResult, String> {
    let produced = result.map_err(|error| error.message)?;
    Ok(ProjectionResult::SemanticIndex {
        document: Box::new(produced.document),
        warnings: produced.warnings,
    })
}

fn board_objects(
    input: &prism_projections::ProjectionInput<'_>,
) -> Result<Produced<BoardObjectsA0>, prism_projections::ProjectionError> {
    prism_projections::board_objects::produce(input)
}

fn design_block_groups(
    input: &prism_projections::ProjectionInput<'_>,
    encode: bool,
) -> Result<ProjectionResult, String> {
    produced(
        prism_projections::design_block_groups::produce(input),
        |document| &document.schema,
        encode,
    )
}

fn occurrences(
    input: &prism_projections::ProjectionInput<'_>,
    encode: bool,
) -> Result<ProjectionResult, String> {
    produced(
        prism_projections::occurrences::produce(input),
        |document| &document.schema,
        encode,
    )
}

fn placements(
    input: &prism_projections::ProjectionInput<'_>,
    encode: bool,
) -> Result<ProjectionResult, String> {
    produced(
        prism_projections::placements::produce(input),
        |document| &document.schema,
        encode,
    )
}

/// Always a value: stage parse reads the references in it.
fn project(
    input: &prism_projections::ProjectionInput<'_>,
    _encode: bool,
) -> Result<ProjectionResult, String> {
    produced(
        prism_projections::project::produce(input),
        |document| &document.schema,
        false,
    )
}

fn route_metrics(
    input: &prism_projections::ProjectionInput<'_>,
    encode: bool,
) -> Result<ProjectionResult, String> {
    produced(
        prism_projections::route_metrics::produce(input),
        |document| &document.schema,
        encode,
    )
}

fn semantic_index(
    input: &prism_projections::ProjectionInput<'_>,
) -> Result<Produced<SemanticIndexA3>, prism_projections::ProjectionError> {
    prism_projections::semantic_index::produce(input)
}

fn stackup(
    input: &prism_projections::ProjectionInput<'_>,
    encode: bool,
) -> Result<ProjectionResult, String> {
    produced(
        prism_projections::stackup::produce(input),
        |document| &document.schema,
        encode,
    )
}

fn system_interface(
    input: &prism_projections::ProjectionInput<'_>,
    encode: bool,
) -> Result<ProjectionResult, String> {
    produced(
        prism_projections::system_interface::produce(input),
        |document| &document.schema,
        encode,
    )
}

const PRODUCERS: [ProducerKind; 9] = [
    ProducerKind::BoardObjects(board_objects),
    ProducerKind::Json(design_block_groups),
    ProducerKind::Json(occurrences),
    ProducerKind::Json(placements),
    ProducerKind::Json(project),
    ProducerKind::Json(route_metrics),
    ProducerKind::Semantic(semantic_index),
    ProducerKind::Json(stackup),
    ProducerKind::Json(system_interface),
];

impl ProducerKind {
    fn run(
        self,
        input: &prism_projections::ProjectionInput<'_>,
        encode: bool,
    ) -> Result<ProjectionResult, String> {
        match self {
            Self::Json(producer) => producer(input, encode),
            Self::Semantic(producer) => semantic(producer(input)),
            Self::BoardObjects(producer) => {
                let produced = producer(input).map_err(|error| error.message)?;
                if encode {
                    return Ok(ProjectionResult::Encoded {
                        schema: produced.document.schema.clone(),
                        content: content_for(json_bytes(&produced.document), true),
                        warnings: produced.warnings,
                    });
                }
                Ok(ProjectionResult::BoardObjects {
                    document: Box::new(produced.document),
                    warnings: produced.warnings,
                })
            }
        }
    }
}

/// What [`PRODUCERS`] and `design.json` give: `design.json`'s content (absent
/// without a schematic model, or when the semantic index is not wanted) and
/// each producer's result, in [`PROJECTIONS`] order (`None` for a producer that
/// is not wanted).
pub(super) type ProducerResults = (
    Option<Result<MemberContent, String>>,
    Vec<Option<Result<ProjectionResult, String>>>,
);

/// Run the producers at once, and build `design.json` beside them. Only the
/// semantic index reads `design.json`'s `components` and `nets`, which are
/// extracted directly from the design facts so `semantic_index` runs in
/// parallel with full `design.json` assembly and pre-compression.
pub(super) fn run(
    input: &prism_projections::ProjectionInput<'_>,
    design_inputs: Option<(
        &prism_kicad_core::SchematicBundleIndex,
        &prism_kicad_core::KiCadDesignFacts<'_>,
    )>,
    design: &Design,
    design_board: Option<(&str, &prism_kicad_core::PcbView<'_>)>,
    wanted: &(dyn Fn(&str) -> bool + Sync),
    encode: bool,
) -> ProducerResults {
    fn joined<T>(handle: std::thread::ScopedJoinHandle<'_, T>) -> T {
        handle
            .join()
            .unwrap_or_else(|panic| std::panic::resume_unwind(panic))
    }
    std::thread::scope(|scope| {
        let semantic = PROJECTIONS
            .iter()
            .position(|(path, _)| *path == "projections/semantic-index.json");
        let semantic = semantic.filter(|index| wanted(PROJECTIONS[*index].0));
        let handles: Vec<_> = PRODUCERS
            .into_iter()
            .zip(PROJECTIONS)
            .enumerate()
            .map(|(index, (producer, (path, _)))| {
                if Some(index) == semantic || !wanted(path) {
                    None
                } else {
                    Some(scope.spawn(move || producer.run(input, encode)))
                }
            })
            .collect();
        let full = wanted(DESIGN_PATH);
        let active_design = design_inputs.filter(|_| semantic.is_some());
        // Build full design.json (+ pre-encode) on its own thread while the
        // main thread extracts semantic inputs and runs semantic_index in
        // parallel.
        let design_handle = active_design.filter(|_| full).map(|(index, facts)| {
            scope.spawn(move || {
                design::design_json(index, facts, &design.project, &design.sheets, design_board)
                    .map(|built| content_for(built.bytes, encode))
            })
        });
        let semantic_input =
            active_design.map(|(index, facts)| design::semantic_inputs(index, facts));
        let with_design = prism_projections::ProjectionInput {
            design: semantic_input
                .as_ref()
                .and_then(|value| value.as_ref().ok()),
            ..*input
        };
        let mut semantic_result = semantic.map(|index| PRODUCERS[index].run(&with_design, encode));
        let design_json = match design_handle {
            Some(handle) => {
                let result = joined(handle);
                // Preserve exact error semantics: if full design.json failed,
                // semantic_index must see `design: None`.
                if result.is_err() {
                    semantic_result = semantic.map(|index| PRODUCERS[index].run(input, encode));
                }
                Some(result)
            }
            None => match semantic_input {
                Some(Err(message)) => Some(Err(message)),
                _ => None,
            },
        };
        let results = handles
            .into_iter()
            .enumerate()
            .map(|(index, handle)| match handle {
                Some(handle) => Some(joined(handle)),
                None if Some(index) == semantic => semantic_result.take(),
                None => None,
            })
            .collect();
        (design_json, results)
    })
}
