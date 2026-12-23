//! Python binding of the board materializer, for tools outside Prism.
//!
//! Prism's own Python uses the `prism-kicad` CLI, not this module (ADR
//! amendment G). One call: the text of a `.kicad_pcb` file in, a
//! `kicad_monkey.materialization` document out. No boolean operation or
//! tessellation is done here; the caller chooses its own accuracy.

use prism_kicad_core::board_materialization::{MATERIALIZATION_REQUEST_TYPE, materialize_project};
use pyo3::exceptions::PyValueError;
use pyo3::prelude::*;

const MAX_SOURCE_BYTES: u64 = 1 << 30;

/// Materialize `products` of `board`; returns the document as JSON text.
#[pyfunction]
fn materialize_json(
    py: Python<'_>,
    board: &str,
    project: Option<&str>,
    products: Vec<String>,
) -> PyResult<String> {
    let request = serde_json::json!({
        "type": MATERIALIZATION_REQUEST_TYPE,
        "version": "a0",
        "products": products,
        "tile_size_nm": 1_000_000_000,
        "max_source_bytes": MAX_SOURCE_BYTES.to_string(),
        "max_operations": u32::MAX,
        "max_points": u32::MAX,
    });
    py.detach(|| {
        let request = serde_json::from_value(request).map_err(|error| error.to_string())?;
        let document =
            materialize_project(board, project, &request).map_err(|error| error.to_string())?;
        serde_json::to_string(&document).map_err(|error| error.to_string())
    })
    .map_err(PyValueError::new_err)
}

#[pymodule]
fn _native(module: &Bound<'_, PyModule>) -> PyResult<()> {
    module.add("__version__", env!("CARGO_PKG_VERSION"))?;
    module.add_function(wrap_pyfunction!(materialize_json, module)?)
}
