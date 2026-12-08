# Roadmap and Harness

All engineering work is sequenced in [`docs/plan/master-plan.md`](../plan/master-plan.md) and governed by [`AGENTS.md`](../../AGENTS.md).

## Execution Order (`PR-00` .. `PR-07`)

1. `PR-00` *(review-gated)* — Monorepo scaffold & `@sibyl/protocol` (branded IDs, Zod contracts, CI checks).
2. `PR-01` — `@sibyl/storage-sqlite` (`sqlite-vec` prototype, WAL adapter, isolated private/shared schemas).
3. `PR-02` *(review-gated)* — `@sibyl/memory-core` (private intrinsic memory, Admission/Conflict FSM, provenance DAG, hybrid retrieval, TLA+ `statechart` verification).
4. `PR-03` — `@sibyl/hub-server` (REST + SSE Governance Hub, ACL enforcement, zero agent execution).
5. `PR-04` *(review-gated)* — `@sibyl/local-mcp` + `@sibyl/client-sdk` (stdio MCP server, 0-hop private store, incremental `shared_cache.sqlite`).
6. `PR-05` *(review-gated)* — `apps/local-client` (local-only Next.js workspace, local Pi/AI SDK runner, read-only Governance Audit Console).
7. `PR-06` *(review-gated, parallelizable with `PR-05`)* — `@sibyl/eval-harness` (5 diagnostic probes, 2 task suites, 4 baselines, ablations).
8. `PR-07` — Multi-machine E2E simulation, x5/x10 scaling & poisoning stress curves, and thesis artifact pack.

## Verification Gates

- **Current Harness Gate**: `node scripts/check-harness.mjs` (validates required files, internal links, and zero public-repo privacy leaks).
- **Per-PR Gate (once `PR-00` lands)**: Every PR must pass **Unit**, **Live** (concrete scenario + pass predicate), and **Perf** (baseline-compared metric + failure threshold) before advancing.
