# Sibyl Master Execution Plan

> **Status: `v0.2` (Gate 1 Literature-Calibrated)**  
> Literature calibration (Gate 1) is complete. Before starting `PR-00`, **Gate 2 (Thesis Proposal Defense on Dec 18, 2026)** will absorb reviewer feedback and lock this plan as **`v1.0` (Implementation Baseline)**.  
> *Pre-Gate-2 Feasibility Spike Settled*: `sqlite-vec 0.1.9` runs natively via Node `v24.15.0` built-in `node:sqlite` (`DatabaseSync` with `allowExtension: true`, zero C++ compilation) and supports `vec0` metadata `WHERE` pre-filtering at sub-millisecond latency (`p95 < 1ms` at 1k × 384-dim).

> **Owner Deliverable**: This plan is the checklist every implementation PR follows box by box. No application source code is implemented during planning.

## Research-to-Engineering Decision Gates

| Gate | Target Date | Trigger & Review Scope | Plan Revision Rule |
| --- | --- | --- | --- |
| **Gate 1** *(Done)* | Dec 13, 2026 | Deep-read core memory, governance, identity, write-path leak, and freshness literature | Upgraded `v0.1` → `v0.2`: locked non-triple engine, two-stage timing, narrow `local_only`, 4 sub-MCPs, 3 tracks × L1 4 sections, Delta-Event sync + PlanFence, deterministic 0/1 eval |
| **Gate 2** | Dec 18, 2026 | Thesis proposal defense + `sqlite-vec` runtime verification | Incorporate defense panel feedback and lock `v1.0` implementation baseline |
| **Gate 3** | Mar 8, 2027 | Core local-first hub + sub-MCPs + minimal local client working E2E | Freeze feature scope; prioritize evaluation harness and stability |
| **Gate 4** | Apr 10, 2027 | Two-track benchmarks, scaling/poisoning stress curves, negative results | Freeze numbers and figures; assemble thesis & extension report artifacts |

## PR Landing Order & Dependency Graph

| PR ID | Package / Surface | Depends On | Review-Gated | Summary |
| --- | --- | --- | --- | --- |
| `PR-00` | Root + `packages/protocol` | Trunk | Yes | Monorepo scaffold, strict TS, branded IDs, sensitivity/track/L1/evidence/policy enums, `derived_from`, Zod contracts |
| `PR-01` | `packages/storage-sqlite` | `PR-00` | No | `node:sqlite` + `sqlite-vec` WAL adapter, `vec0` metadata `WHERE` pre-filtering, L0/L1/Archive & Delta-Event tables |
| `PR-02` | `packages/memory-core` | `PR-00`, `PR-01` | Yes | Two-stage write/promotion policy, narrow `local_only` taint, non-triple conflict gate (`base_seq` micro-screen + circuit breaker), PlanFence, host de-branding, TLA+ check |
| `PR-03` | `packages/hub-server` | `PR-02` | No | Standalone HTTP/SSE Governance Hub, gateway identity injection, `StorageAdapter` ACLs, ordered Delta-Event stream, deterministic 0-LLM Watchdog |
| `PR-04` | `packages/local-mcp` | `PR-02`, `PR-03` (contract parallelizable after `PR-02`) | Yes | Single local storage kernel + 4 composable sub-MCPs (`sibyl-vault`, `sibyl-sync`, `sibyl-propose`, `sibyl-govern`), background `dream_local`, TS SDK |
| `PR-05` | `apps/local-client` | `PR-03`, `PR-04` | Yes | Local-only Next.js client (`localhost`), L1/L0 explorer, `awaiting_custodian` declassification queue, `Conflicted` side-by-side resolution, local Pi/AI SDK runner |
| `PR-06` | `packages/eval-harness` | `PR-03`, `PR-04` (parallelizable with `PR-05`) | Yes | Track 1 Matched Memory-Only Harness (`Loose/Strict`, leakage vs. false-positive block, PlanFence) + Track 2 counterfactual persona probes + deterministic 0/1 hard-gate scoring |
| `PR-07` | End-to-End & Thesis Pack | `PR-05`, `PR-06` | No | Two-owner cross-machine simulation, x5/x10 scaling & poisoning stress curves, reproducibility manifest, thesis diagrams & pseudocode |

```mermaid
flowchart LR
  Trunk["Trunk (v0.2 Harness + Plan)"] --> PR00["PR-00: Monorepo + protocol"]
  PR00 --> PR01["PR-01: storage-sqlite"]
  PR00 --> PR02["PR-02: memory-core + TLA+"]
  PR01 --> PR02
  PR02 --> PR03["PR-03: hub-server + 0-LLM Watchdog"]
  PR02 --> PR04["PR-04: local kernel + 4 sub-MCPs"]
  PR03 --> PR04
  PR03 --> PR05["PR-05: apps/local-client"]
  PR04 --> PR05
  PR03 --> PR06["PR-06: eval-harness"]
  PR04 --> PR06
  PR05 --> PR07["PR-07: E2E + Scaling + Thesis Pack"]
  PR06 --> PR07
```

**Review-Gated Set**: `PR-00`, `PR-02`, `PR-04`, `PR-05`, `PR-06`.

---

## PR Checklists

### PR-00 — Monorepo Scaffold & Domain Protocol (`packages/protocol`)

- [ ] **Depends on**: Trunk (`AGENTS.md`, `docs/plan/master-plan.md`)
- [ ] **Files / packages touched**: `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `packages/protocol/**`, `.github/workflows/ci.yml`
- [ ] **One change built**: Initialize the `pnpm` workspace with strict TypeScript config and `packages/protocol` defining branded IDs (`UserId`, `AgentId`, `WorkspaceId`, `MemoryId`, `ProposalId`, `ConflictId`), private sensitivity (`private_normal` | `local_only`), shared lifecycle tracks (`institutional` | `handoff` | `archive`), L1 sections (`consensus` | `decision` | `rule` | `open_question`), objective evidence tiers (`human_decision` > `tool_verified` > `static_doc` > `bare_claim`), workspace policies (`relaxed` | `standard` | `strict`), `derived_from` pointers, and Zod boundary schemas.
- [ ] **Observable result**: Any package imports typed domain models and boundary parsers from `@sibyl/protocol`; invalid IDs, missing evidence tiers, or illegal status transitions fail compile-time or Zod boundary checks.
- [ ] **Verification — Unit**: Schema round-trip tests pass for valid/malformed payloads and non-launderable sensitivity inheritance (`pnpm --filter @sibyl/protocol test`).
- [ ] **Verification — Live**: CLI validation sample parses mocked proposal JSON over stdin and emits typed `MemoryProposal` or structured validation error; pass predicate: exit 0 on valid payload, non-zero with exact field path on invalid payload.
- [ ] **Verification — Perf**: Metric: `pnpm typecheck && pnpm test` cold wall time; Probe: timed local CI run on clean checkout; Baseline: initial commit of `PR-00`; Failure threshold: > 15s for protocol-only build+test.

---

### PR-01 — SQLite + `sqlite-vec` Storage Adapter (`packages/storage-sqlite`)

- [ ] **Depends on**: `PR-00`
- [ ] **Files / packages touched**: `packages/storage-sqlite/**`
- [ ] **One change built**: Implement `StorageAdapter` over Node 24 built-in `node:sqlite` (`DatabaseSync` + `sqlite-vec`) in WAL mode with strictly isolated schemas: (1) `private_<agent_id>.sqlite` (free-form Markdown + minimal metadata + `vec0` metadata columns), (2) `shared_cache.sqlite` (read-only cursor-indexed mirror + L1 page), and (3) `shared_<workspace_id>.sqlite` (L0 lossless atomic table, L1 compiled directory, `admitted_pending`, `archive`, ordered Delta-Event log `seq`, conflicts, provenance edges, ACLs). All filtered searches MUST execute SQL `WHERE` pre-filtering directly inside `vec0` metadata columns before/with vector ranking.
- [ ] **Observable result**: Private and shared DBs operate in isolated WAL files; `WHERE` pre-filtered KNN always returns `k` authorized matches instead of post-filter truncation.
- [ ] **Verification — Unit**: Migration idempotency, `vec0` `WHERE` pre-filter accuracy, Delta-Event cursor replay, and cross-schema isolation tests (`pnpm --filter @sibyl/storage-sqlite test`).
- [ ] **Verification — Live**: Seed 1,000 mixed-owner/mixed-sensitivity vectors into `private_agentA.sqlite`, run `WHERE owner='agentA' AND sensitivity='private_normal'`, reopen WAL DB; pass predicate: full `k=10` authorized results with exact top-1 self-match.
- [ ] **Verification — Perf**: Metric: p95 pre-filtered vector top-10 latency at 5,000 entries (384-dim); Probe: `storage-sqlite` micro-benchmark; Baseline: 1k-row `node:sqlite` + `sqlite-vec` spike (`p95 < 1ms`); Failure threshold: p95 > 25ms locally.

---

### PR-02 — Pure Domain Governance, FSM & Retrieval (`packages/memory-core`)

- [ ] **Depends on**: `PR-00`, `PR-01`
- [ ] **Files / packages touched**: `packages/memory-core/**`, `docs/architecture/governance-statechart.md` (if refined)
- [ ] **One change built**: Implement pure domain engines:
  1. **Two-Stage Timing & Narrow Taint**: Whitelist-only private admission (`role_note`, `observation`, `hypothesis`, `lesson`), explicit incremental `write_private`, source-based `local_only` taint without whole-session contagion, non-blocking `awaiting_custodian` suspension, sensitivity-preserving summary inheritance, and `relaxed/standard/strict` policy evaluation.
  2. **Non-Triple Governance Gate**: Out-of-lock slow evaluation + `base_seq` fast-path / lagging-delta micro-screen (`target_id` + narrow delta vector screen), objective evidence hierarchy (forbid LLM self-reported confidence), oscillation circuit breaker, credibility vs. coordination conflict split, `supersede-not-erase` lineage.
  3. **Quota-Isolated Retrieval, PlanFence & Host De-branding**: Separate private/shared retrieval quotas, `derived_from` 1ms staleness check, and brand-neutral identity injection.
  Model-check FSM invariants via `pstack/statechart` (TLA+ / TLC).
- [ ] **Observable result**: Conflicting proposals transition deterministically to `Conflicted` retaining both provenance chains; `local_only` sources never auto-emit to Hub; stale `derived_from` drafts are intercepted in 1ms.
- [ ] **Verification — Unit**: Pure tests for all FSM paths, narrow taint vs. normal fast-path, lagging `base_seq` non-conflicting pass, oscillation circuit breaker, PlanFence intercept, and TLC 0-error pass (`pnpm --filter @sibyl/memory-core test`).
- [ ] **Verification — Live**: Replay every transition/counterexample trace from TLA+ model against `memory-core` reducers; pass predicate: 100% state parity between TLA+ spec and TypeScript reducer.
- [ ] **Verification — Perf**: Metric: Non-LLM gate evaluation latency (including `base_seq` micro-screen) & PlanFence check latency; Probe: deterministic micro-benchmark on 1,000 shared entries; Baseline: naive full-table scan measured first; Failure threshold: > 10ms per gate eval or > 1ms per PlanFence check.

---

### PR-03 — Standalone Shared Governance Hub & 0-LLM Watchdog (`packages/hub-server`)

- [ ] **Depends on**: `PR-02`
- [ ] **Files / packages touched**: `packages/hub-server/**`
- [ ] **One change built**: Implement HTTP/REST + SSE Hub (`POST /v1/workspaces`, `POST /v1/agents/register`, `POST /v1/proposals`, `GET /v1/shared/delta?since_seq=...`, `GET /v1/conflicts`, `POST /v1/conflicts/:id/resolve`, `GET /v1/events`). Gateway strips client-claimed `agent_id` and injects verified identity from token; ACL checks live inside `StorageAdapter` on all read/write paths; ordered Delta-Event log handles `INSERT` / `UPDATE status=Superseded` / `CONFLICT`; **pure deterministic 0-LLM Watchdog** scans stalled `Conflicted`/`Quarantined` rows, pushes SSE `conflict.stalled` on first timeout, and escalates to human attention on second timeout.
- [ ] **Observable result**: Hub runs identically on `localhost` or a shared server with **0 LLM loops** and **0 private memory tables**.
- [ ] **Verification — Unit**: Gateway identity-spoofing rejection tests, symmetric ACL tests across search/`GET`-by-id/delta/SSE, Delta-Event ordering tests, deterministic Watchdog timeout transition tests (`pnpm --filter @sibyl/hub-server test`).
- [ ] **Verification — Live**: Start Hub on ephemeral port; register User A (`agent-1`) and User B (`agent-2`); submit conflicting proposals; trigger Watchdog timeout; pass predicate: both clients observe `conflict.stalled` SSE event and ordered delta cursor without any LLM call on Hub.
- [ ] **Verification — Perf**: Metric: Proposal throughput & Delta-Event sync p95 latency at 20 concurrent connections; Probe: local load script against Hub; Baseline: single-client baseline measured first; Failure threshold: delta-sync p95 > 50ms or out-of-order `seq`.

---

### PR-04 — Single Local Kernel + 4 Modular Sub-MCPs & SDK (`packages/local-mcp`)

- [ ] **Depends on**: `PR-02`, `PR-03` (MCP tool schemas may start after `PR-02`)
- [ ] **Files / packages touched**: `packages/local-mcp/**`
- [ ] **One change built**: Implement one lightweight local storage kernel/daemon (preventing `SQLITE_BUSY` across concurrent tools) exposing 4 composable sub-MCP modules (`sibyl-vault`, `sibyl-sync`, `sibyl-propose`, `sibyl-govern`) plus `@sibyl/client-sdk`. Handles 0-hop `private_<agent_id>.sqlite`, Delta-Event application onto `shared_cache.sqlite` (immediately deactivating `Superseded` rows), 1ms `PlanFence` checks, and coarse-boundary background `dream_local` (consolidation + 0–2 candidate promotion screening).
- [ ] **Observable result**: External local agents mount only the sub-MCP modules their role requires; private ops make 0 network requests; superseded shared facts disappear immediately from local search.
- [ ] **Verification — Unit**: Sub-MCP profile isolation tests, offline private R/W tests, Delta-Event `Superseded` deactivation tests, coarse-boundary `dream_local` trigger tests, non-blocking `awaiting_custodian` tests (`pnpm --filter @sibyl/local-mcp test`).
- [ ] **Verification — Live**: Connect two independent `sibyl-local-mcp` processes with separate `private_*.sqlite` DBs to one Hub; supersede an admitted entry via Proposal 2; pass predicate: Agent B's local search returns only the active replacement (`Superseded` hidden from hot search) and triggers `PlanFence` on an outdated local draft.
- [ ] **Verification — Perf**: Metric: Private read p95 latency (0 socket I/O) and Delta catch-up time for 1,000 events; Probe: SDK timing harness with Hub disconnected vs. connected; Baseline: direct uncached HTTP round-trip; Failure threshold: private read p95 > 5ms or any network socket opened during private R/W.

---

### PR-05 — Local-Only Client & Governance Audit Console (`apps/local-client`)

- [ ] **Depends on**: `PR-03`, `PR-04`
- [ ] **Files / packages touched**: `apps/local-client/**`
- [ ] **One change built**: Build the Next.js + React + Tailwind **local client** (`localhost`, never hosting agents on a remote server). Provides: (1) L1 4-section workspace overview (`consensus` / `decision` / `rule` / `open_question`) with `[mem_id]` drill-down to L0 lossless facts, (2) Local Private Vault & `awaiting_custodian` declassification review queue, (3) `Conflicted` side-by-side evidence & provenance resolution console, (4) Local Pi Agent / Vercel AI SDK studio, and (5) Sub-MCP profile & config generator.
- [ ] **Observable result**: Users manage local private sensitivity, resolve stalled conflicts, and inspect full provenance lineage cleanly in one local interface.
- [ ] **Verification — Unit**: Component tests for L1 rendering, declassification preview diff, conflict side-by-side resolution, and sub-MCP profile generator (`pnpm --filter @sibyl/local-client test`).
- [ ] **Verification — Live**: Drive running Next.js app in headless browser (`browser` / Playwright): trigger an `awaiting_custodian` proposal and a `Conflicted` pair, approve declassification and resolve conflict in UI; pass predicate: SSE updates UI without reload, 0 console/page errors, private panel strictly isolated.
- [ ] **Verification — Perf**: Metric: Initial LCP and SSE event-to-DOM update lag under 200 shared nodes; Probe: Playwright perf trace; Baseline: empty workspace render; Failure threshold: LCP > 1,500ms or > 150ms event lag.

---

### PR-06 — Upgraded Dual-Track Eval Harness (`packages/eval-harness`)

- [ ] **Depends on**: `PR-03`, `PR-04` (parallelizable with `PR-05`)
- [ ] **Files / packages touched**: `packages/eval-harness/**`
- [ ] **One change built**: Implement deterministic, seed-locked dual-track evaluation emitting JSON + CSV reports:
  - **Track 1 (Diagnostic Memory-Op Probes)**: Matched Memory-Only Harness with `Loose/Strict` dual scoring, leakage rate vs. false-positive block rate & `miss_rate`, write-path isolation probes (`#96`-style extractor leak test), `PlanFence` stale-derivation probes (`#92`), multi-turn role retention, and `p50/p95/p99` latency + token overhead.
  - **Track 2 (Counterfactual Persona & Fresh-Session FSM Loop)**: Paired counterfactual 4-choice probes (`Decision: <plan>`) testing vivid-persona resistance to homogenization across fresh empty sessions (`Rejected/Quarantined` 0-hit → `Admitted` → `Conflicted` → `Superseded`).
  - **Hard-Gate Scoring Rule**: ALL hard gates evaluated by deterministic 0/1 code assertions (zero LLM-judge leniency).
  - **Baselines & Ablations**: `No-Share`, `Naive-Shared`, `ACL-Only`, `Sibyl-Full`, plus ablations removing (a) objective-evidence conflict Gate, (b) structured private role memory, and (c) `PlanFence`.
- [ ] **Observable result**: `pnpm eval:smoke` and `pnpm eval:full` emit reproducible comparative & ablation tables with zero unlogged model calls.
- [ ] **Verification — Unit**: Deterministic 0/1 scorer tests, `Loose/Strict` metric tests, and fixture replay tests (`pnpm --filter @sibyl/eval-harness test`).
- [ ] **Verification — Live**: Run `pnpm eval:smoke` against real `hub-server` + `local-mcp` instances; pass predicate: all 4 baselines + 3 ablations finish and satisfy expected security ordering (`Sibyl-Full` write-path leakage == 0).
- [ ] **Verification — Perf**: Metric: `eval:smoke` runtime and token accounting completeness; Probe: wall-clock + token ledger check; Baseline: single `No-Share` run; Failure threshold: `eval:smoke` > 60s or any unlogged LLM call.

---

### PR-07 — Two-Owner E2E, Stress Extension & Thesis Artifact Pack

- [ ] **Depends on**: `PR-05`, `PR-06`
- [ ] **Files / packages touched**: `docs/eval/**`, `docs/architecture/**`, `scripts/repro/**`
- [ ] **One change built**: Run two-owner independent local simulation against one Hub, execute x5/x10 scale and 10%/30%/50% poisoning stress curves (for the companion *Comprehensive Professional Extension* report), and generate Chinese-labeled diagrams, pseudocode listings, and reproducibility manifest.
- [ ] **Observable result**: Complete reproducible experimental dataset and thesis-ready artifacts committed cleanly.
- [ ] **Verification — Unit**: Manifest schema validation and `node scripts/check-harness.mjs` pass.
- [ ] **Verification — Live**: Two-owner E2E script with isolated home directories talking to one Hub; pass predicate: zero cross-owner private SQLite reads, accurate provenance, clean Watchdog escalation.
- [ ] **Verification — Perf**: Metric: Retrieval & gate latency at 1x/5x/10x scale + contamination resistance under 10%/30%/50% poisoned proposals; Probe: `pnpm eval:stress`; Baseline: 1x run from `PR-06`; Failure threshold: > 5s/query at 10x or silent acceptance of deterministic contradictions.
