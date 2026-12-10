# Canonical local checks for humans and coding agents.

set shell := ["bash", "-euo", "pipefail", "-c"]

# Fast static checks across Python, TypeScript, and Rust
lint:
    ruff check
    cd frontend && npm run lint
    cd native && cargo fmt --all --check && cargo clippy --workspace --exclude prism-docs-lab --lib --bins --tests --locked -- -D warnings

# Auto-fix safe Python lint issues
lint-fix:
    ruff check --fix

# Run root scripts unit tests
test-scripts:
    python3 -m unittest discover -s scripts -p 'test_*.py' -q

# Run backend unit/integration suite
test-backend *ARGS:
    cd backend && AUTH_ENABLED=false DEV_GUEST_ROLE=admin uv run --no-project --python venv/bin/python --with-requirements ../requirements/test.txt pytest -n auto -q {{ARGS}}

# Run frontend unit tests and production builds
test-frontend *ARGS:
    cd frontend && npx vitest run {{ARGS}}

build-frontend:
    cd frontend && npm run build && npm run build:panel

# Run KiCad plugin & tray agent tests
test-tools *ARGS:
    pytest tools/tests -n auto -q {{ARGS}}

# Run Rust workspace tests (excluding prototype lab)
test-native *ARGS:
    cd native && cargo test --workspace --exclude prism-docs-lab --lib --bins --tests --locked {{ARGS}}

# Rebuild analytic WASM and sync into frontend/public/
build-wasm:
    cd kicad-prism-viewer && npm run build:analytic-wasm && npm run build
