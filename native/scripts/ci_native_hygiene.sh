#!/usr/bin/env bash
# CI entry: native/'s non-compiler contract and corpus checks.
# Runs in parallel with Rust compilation jobs.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "${here}/.."
python3 "${here}/parity_corpus.py" check
npm ci --no-audit --no-fund --ignore-scripts
npm run check:prism-contracts
