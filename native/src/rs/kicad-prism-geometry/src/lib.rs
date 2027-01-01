//! Python binding of the board materializer, for tools outside Prism.
//!
//! Prism's own Python uses the `prism-kicad` CLI, not this module (ADR
//! amendment G). One call: the text of a `.kicad_pcb` file in, a
//! `kicad_monkey.materialization` document out. No boolean operation or
//! tessellation is done here; the caller chooses its own accuracy.

use prism_kicad_contracts::generated::materialization_document::{
    DiagnosticSeverity, MaterializationDiagnostic,
};
use prism_kicad_contracts::generated::materialization_request::MaterialProduct;
use prism_kicad_core::board_materialization::{materialize_project, whole_board_request};
use prism_kicad_core::pcb::{PcbSelection, PcbView};
use pyo3::exceptions::PyValueError;
use pyo3::prelude::*;

const MAX_SOURCE_BYTES: u64 = 1 << 30;

/// The board formats of KiCad 7.0 and 10.0. The README promises these and
/// what is between them; `tests/` has a board of each major version.
const OLDEST_FORMAT: i64 = 20_221_018;
const NEWEST_FORMAT: i64 = 20_260_206;

pyo3::create_exception!(
    kicad_prism_geometry,
    BoardError,
    PyValueError,
    "The board or project text cannot be read."
);

/// A warning for a board that no supported KiCad version writes. It is read
/// as well as possible: most format changes do not touch the geometry.
fn format_warning(version: i64) -> Option<MaterializationDiagnostic> {
    let age = if version < OLDEST_FORMAT {
        "older than KiCad 7"
    } else if version > NEWEST_FORMAT {
        "newer than KiCad 10"
    } else {
        return None;
    };
    Some(MaterializationDiagnostic {
        severity: DiagnosticSeverity::Warning,
        code: "board_format_untested".to_owned(),
        message: format!(
            "board format {version} is {age}, which this version of kicad-prism-geometry is not \
             tested with; its geometry may be wrong"
        ),
        product: None,
        source_uid: None,
    })
}

/// Materialize `products` of `board`; returns the document as JSON text.
#[pyfunction]
fn materialize_json(
    py: Python<'_>,
    board: &str,
    project: Option<&str>,
    products: Vec<String>,
) -> PyResult<String> {
    if products.is_empty() {
        return Err(PyValueError::new_err("products is empty"));
    }
    let products = products
        .iter()
        .map(|name| {
            name.parse()
                .map_err(|_| PyValueError::new_err(format!("unknown product {name:?}")))
        })
        .collect::<PyResult<Vec<MaterialProduct>>>()?;
    let request = whole_board_request(products, 1_000_000_000, MAX_SOURCE_BYTES, u32::MAX);
    py.detach(|| {
        let mut document =
            materialize_project(board, project, &request).map_err(|error| error.to_string())?;
        let version = PcbView::parse_selected(board, Default::default(), PcbSelection::none())
            .and_then(|view| view.metadata())
            .map_err(|error| error.to_string())?
            .version;
        document.diagnostics.extend(format_warning(version));
        serde_json::to_string(&document).map_err(|error| error.to_string())
    })
    .map_err(BoardError::new_err)
}

#[pymodule]
fn _native(module: &Bound<'_, PyModule>) -> PyResult<()> {
    module.add("__version__", env!("CARGO_PKG_VERSION"))?;
    module.add("BoardError", module.py().get_type::<BoardError>())?;
    module.add_function(wrap_pyfunction!(materialize_json, module)?)
}
