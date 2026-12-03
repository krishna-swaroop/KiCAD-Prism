"""System Builder V4: systems of boards, catalog devices and nested packages.

Phase 1 is described in the design note (approved 2026-12-03). This package holds
the stored system documents and the bridge to the engine, ``prism-kicad system``
(``native/src/rs/prism-systems``), which applies ops and derives views. Routes
live in ``app/api``.
"""
