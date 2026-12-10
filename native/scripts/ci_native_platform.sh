#!/usr/bin/env bash
# CI entry: per-platform materializer & bundle tests on linux-arm64, macOS, and Windows.
# Linux amd64 runs the full workspace in native-workspace (including platform-independent
# prism-kicad-contracts). Combine into minimal cargo test invocations to cut link/setup overhead.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
tests=()
for file in src/rs/prism-kicad-core/tests/board_materialization_*.rs; do
  tests+=(--test "$(basename "${file}" .rs)")
done
cargo test --locked -p prism-kicad-core --lib board_materialization
cargo test --locked -p prism-kicad-core "${tests[@]}"
cargo test --locked -p prism-kicad-materialization-pack -p prism-kicad-wasm -p prism-bundle -p prism-projections -p prism-kicad-cli
