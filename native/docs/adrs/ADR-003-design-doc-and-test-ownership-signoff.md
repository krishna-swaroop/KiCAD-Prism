# ADR-003: Design Documentation And Test Ownership Signoff

Status: accepted
Date: 2026-05-31

> **Amendment (Wave 3 PR 3.4, 2026-12-25):** the Python package, its
> `docs/design/api/` pages, `docs/design/quality-signoff-status.md`, the
> interface design manifest and the `L99_signoff` gate this ADR describes were
> removed from this repository. This ADR remains the historical record of that
> signoff policy.

## Context

`kicad-monkey` is being released as a public library package. Downstream tools,
including `kicad-cruncher`, need a stable parser/model/rendering surface with
clear intent before depending on it.

The package intentionally keeps a broad package-root export surface while early
downstream integration proves what should become durable public API. The
promoted public contract is the narrower, reviewable set recorded in
`kicad_monkey.kicad_api_contract`.

## Decision

Design documentation is part of release signoff.

Every promoted public class in `kicad_monkey.kicad_api_contract` had to have a
machine-readable design section under the removed `docs/design/api/*.html` pages:

- section attribute: `data-interface="<ClassName>"`;
- section attributes for Rack stratum, test file, and test target;
- rationale, purpose, test requirements, and working definition.

Major public interfaces that were not sufficiently described by class export
status were listed in the removed `docs/contracts/interface_design_manifest.v0.json`.
The manifest was explicit because major-interface ownership is a design decision,
not only an AST property.

`docs/design/index.html` is the master human and machine entry point.
`docs/design/styles.css` is the shared style file. Design HTML stays simple and
easy to inspect with text tooling.

Stable machine-readable contracts that leave the package boundary belong under
`docs/contracts/` and need conformance tests before release.

Planning notes and research notes are local working artifacts, not public
release artifacts. When a plan or research spike completes, the relevant
durable decisions, API intent, status, and test ownership move into ADRs,
design docs, release notes, or contracts as appropriate. `docs/plans/` and
`docs/research/` are ignored to keep future scratch work out of public commits.

## Consequences

`L99_signoff` fails when promoted public classes, major interfaces, design-doc
entry points, or Rack test ownership links are missing.

The broad package-root `__all__` remains available as a provisional discovery
surface for early `kicad-cruncher` work. Moving a provisional export into the
promoted public contract requires design docs and tests in the same change.
