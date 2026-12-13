# Agent text: checks first, then an ablation (December 2026)

## Decision

Agent-facing text is a root `AGENTS.md` of rules no check can enforce, and a
`CLAUDE.md` pointer to it. Everything a check can enforce lives in
`backend/tests/test_code_rules.py`, `frontend/eslint.config.js`,
`scripts/check_agent_docs.py` and CI. There are no nested `AGENTS.md`/`CLAUDE.md`
maps and no task skills. To add text back, show it raises a blinded score by the
margin below.

## Audit

183 KB of agent text in 39 files: 708 claims. 357 restated code or an existing
check, 112 were pointers a search finds, 104 were mechanically enforceable, 102
were judgment and 33 were stale or false (for example a latest tag two releases
old, a manifest version one behind, and a rule that contradicted the code).
The enforceable rules with no check became tests or lint (exact allow-lists where
the tree already breaks a rule). Restated, stale and pointer text was deleted,
leaving 38 KB before the ablation and 2 KB after. 22 superseded plans, reviews
and milestone notes were deleted from `docs/`.

## Ablation

Pre-registered before any run. Two real tasks, each a merged PR reverted on `dev`
with its tests withheld: T1 two catalog MCP tools (#941), T2 an archive bug in
the catalog release workflow (#1202). Three conditions on commits that differ
only in agent text: A full (root, nested maps, skills), B without skills, C root
hard rules only. 3 fresh headless runs per task and condition (18), Opus, no
user settings or MCP servers, a one-commit export so history could not reveal
the fix. Score out of 20: hidden probes 12 (calibrated: base fails, reference
passes) plus 8 from a separate model (codex) grading blinded diffs.

Rule: drop the larger text set unless its median, averaged over both tasks,
beats the smaller by 2 points.

| | A full | B no skills | C minimal |
| --- | --- | --- | --- |
| T1 runs | 15, 18, 19 | 19, 18, 18 | 19, 18, 19 |
| T2 runs | 13.2 ×3 | 13.2 ×3 | 13.2 ×3 |
| Aggregate median | 15.6 | 15.6 | 16.1 |
| Mean cost (T1 / T2, USD) | 2.00 / 1.03 | 2.68 / 1.12 | 2.95 / 0.91 |

Skills (A − B = 0) and the domain maps (B − C = −0.5) both failed and were
deleted. The one weak run (T1, 15: unused assets left attached) had the full text.

Transcripts: every T1 run read the root `AGENTS.md`; A runs loaded the MCP skill
and B runs the MCP and services maps. In T2, B and C runs opened no agent text at
all, and A runs loaded only the catalog skill. 13 of 16 nested maps, 8 of 9
nested `CLAUDE.md` files and 3 of 6 skills were never opened.

Limits: two backend tasks, n = 3, a strong model; areas the tasks did not touch
(supply, Release Studio, native, viewers) follow the verdict by extrapolation. Two
T2 probes checked details beyond the task (archiving the old release and auditing
it); every run missed them, in every condition. The T1 base still listed the new
tools in the user docs, so no run edited them; that affected all conditions alike.
