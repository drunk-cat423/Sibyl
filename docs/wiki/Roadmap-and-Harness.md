# Roadmap and Harness (`v0.2`)

> **Status: `v0.2` (Gate 1 Calibrated)** — Gate 1 literature calibration is complete. **Gate 2 (Thesis Proposal Defense, Dec 18, 2026)** will incorporate panel feedback and lock `v1.0` before launching `PR-00`.

All engineering work is sequenced in [`docs/plan/master-plan.md`](../plan/master-plan.md) and governed by [`AGENTS.md`](../../AGENTS.md).

## Research-to-Engineering Decision Gates

- **Gate 1 *(Done — Dec 13, 2026)* → `v0.2`**: Settled non-triple storage, two-stage write/promotion timing, narrow `local_only` + async `awaiting_custodian`, 4 sub-MCPs, 3 tracks × L1 4 sections, Delta-Event sync + PlanFence, and deterministic 0/1 eval rules.
- **Gate 2 *(Dec 18, 2026)* → `v1.0`**: Thesis proposal defense review + `sqlite-vec` Node 24 verification (`p95 < 1ms` verified in pre-PR spike).
- **Gate 3 *(Mar 8, 2027)***: Midterm feature freeze after core E2E works.
- **Gate 4 *(Apr 10, 2027)***: Final evaluation audit & stress curves.

## Execution Order (`PR-00` .. `PR-07`)

1. `PR-00` *(review-gated)* — Monorepo scaffold & `@sibyl/protocol` (`v0.2` domain schemas).
2. `PR-01` — `@sibyl/storage-sqlite` (`node:sqlite` + `sqlite-vec` WAL, `vec0` `WHERE` pre-filtering, L0/L1/Archive & Delta Log).
3. `PR-02` *(review-gated)* — `@sibyl/memory-core` (two-stage timing, narrow taint, non-triple conflict gate, PlanFence, host de-branding, TLA+ check).
4. `PR-03` — `@sibyl/hub-server` (REST/SSE Hub, gateway identity injection, `StorageAdapter` ACLs, deterministic 0-LLM Watchdog).
5. `PR-04` *(review-gated)* — `@sibyl/local-mcp` (1 local storage kernel + 4 sub-MCPs + background `dream_local` + TS SDK).
6. `PR-05` *(review-gated)* — `apps/local-client` (L1/L0 explorer, declassification queue, conflict console, local Pi/AI SDK runner).
7. `PR-06` *(review-gated, parallelizable with `PR-05`)* — `@sibyl/eval-harness` (Track 1 + Track 2 with deterministic 0/1 hard-gate scoring).
8. `PR-07` — Two-owner cross-machine E2E, x5/x10 scaling & poisoning stress curves, and thesis artifact pack.
