fn main() {
    // Lets plain `cargo build` link on macOS, where Python provides the symbols at load time.
    pyo3_build_config::add_extension_module_link_args();
}
