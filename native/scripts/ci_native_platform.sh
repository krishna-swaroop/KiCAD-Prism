#!/usr/bin/env bash
# CI entry: per-platform materializer & bundle tests on linux-arm64, macOS, and Windows.
# Linux amd64 runs the full workspace in native-workspace (including platform-independent
# prism-kicad-contracts). Consolidated integration targets keep linking fast.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
cargo test --locked -p prism-kicad-core --lib board_materialization
cargo test --locked -p prism-kicad-core --test board_materialization
cargo test --locked -p prism-kicad-materialization-pack -p prism-kicad-wasm -p prism-bundle -p prism-projections -p prism-gerber -p prism-layout -p prism-kicad-cli
