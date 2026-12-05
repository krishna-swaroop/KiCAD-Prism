# Release Studio

## The determinism contract

Equivalent builds (same closed inputs, configuration, pinned toolchain) must
give the same bytes and digests. Anything that varies between runs breaks
release diffs, often only as a spurious change in a customer's comparison.

- Recorded `argv` must be host-path independent (`steps.py`); it feeds the
  domain digest.
- Classify every new configuration key in `config/digests.py`.
- `canonical/` is frozen by default. A change can move released byte
  identities: bring a compatibility/versioning plan, never just update the
  expected output.
- The closure parses no KiCad text in Python.

## Rules

- Every `kicad-cli` run goes through the tools `execute_build` hands down
  (`backend/app/services/kicad_tools.py`); tests use a fake or the replay
  adapter.
- Steps do not overlap; no concurrency across `kicad-cli` processes.
- `backend/app/services/forge_publish_service.py` is not the trackers' forge
  seam (`backend/app/services/trackers/`): different credentials and purpose.

## Traps

- A missing view degrades one sheet, never the document set
  (`documents/acquisition.py`). Do not "fix" it into an all-or-nothing abort.
- Consumers must not infer terminal state from the evidence index; ask the job.
- `backend/tests/test_release_studio_canonicalization.py` is the determinism
  guard. If it fails, understand why the bytes moved before touching the
  expectation.
