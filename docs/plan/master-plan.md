# Sibyl Master Execution Plan

> **Status: `v0.1 Hypothesis` (Pre-Literature-Calibration)**  
> This engineering sequence is an initial working hypothesis. Before heavy feature implementation begins, **Gate 1** (deep reading of core literature) will revise this plan to `v0.2`, and **Gate 2** (proposal defense feedback + `sqlite-vec` feasibility spike) will lock the implementation baseline `v1.0`.

> **Owner Deliverable**: This plan is the checklist every implementation PR follows box by box. No application source code is implemented during planning.

## Research-to-Engineering Decision Gates

| Gate | Target Window | Trigger & Review Scope | Plan Revision Rule |
| --- | --- | --- | --- |
| **Gate 1** | Dec 2026 (Post-Reading) | Deep-read core papers (intrinsic memory, governed collaborative memory, dynamic ACL, diagnostic benchmarks) | Upgrade `v0.1` → `v0.2`: adjust FSM, baselines, or retrieval scope based on verified literature gaps |
| **Gate 2** | Late Dec 2026 (Proposal Defense) | Thesis proposal review + `sqlite-vec` Node compatibility spike | Lock `v1.0` implementation baseline and incorporate reviewer feedback |
| **Gate 3** | Early Mar 2027 (Midterm Check) | Core local-first hub + MCP + minimal local client working E2E | Freeze feature scope; prioritize evaluation harness and stability |
| **Gate 4** | Early Apr 2027 (Eval Audit) | Two-track benchmarks, scaling/poisoning stress curves, negative results | Freeze numbers and figures; assemble thesis & extension report artifacts |

## What Changes

Sibyl delivers a **Local-First Governed Multi-Agent Memory System** in TypeScript (`pnpm` Monorepo) using SQLite + vector search (`sqlite-vec`), MCP (`@modelcontextprotocol/sdk`), and a strictly local client product (Next.js + Vercel AI SDK / Pi Agent). Every agent runs exclusively on its owner's local machine; the Shared Hub stores only governed workspace institutional memory (`shared_<workspace_id>.sqlite`) and never executes agents or stores private memory.

## PR Landing Order & Dependency Graph

| PR ID | Package / Surface | Depends On | Review-Gated | Summary |
| --- | --- | --- | --- | --- |
| `PR-00` | Root + `packages/protocol` | Trunk | Yes | Monorepo scaffold, strict TS, branded domain IDs, Zod boundary contracts, CI gates |
| `PR-01` | `packages/storage-sqlite` | `PR-00` | No | `sqlite-vec` compatibility prototype, SQLite WAL adapter, separate private & shared schemas |
| `PR-02` | `packages/memory-core` | `PR-00`, `PR-01` | Yes | Private intrinsic memory, Admission & Conflict FSM, provenance DAG, identity-aware retrieval, TLA+ check |
| `PR-03` | `packages/hub-server` | `PR-02` | No | Standalone HTTP/SSE Governance Hub (ACL, identity registry, proposal gate, incremental delta stream) |
| `PR-04` | `packages/local-mcp` | `PR-02`, `PR-03` (contract parallelizable after `PR-02`) | Yes | `sibyl-local-mcp` stdio MCP server + TS SDK, 0-hop private SQLite, incremental `shared_cache.sqlite` |
| `PR-05` | `apps/local-client` | `PR-03`, `PR-04` | Yes | Local-only Next.js client workspace, local Pi/AI SDK agent runtime, read-only Governance Audit Console |
| `PR-06` | `packages/eval-harness` | `PR-03`, `PR-04` (parallelizable with `PR-05`) | Yes | 5 diagnostic memory-op probes, 2 asymmetric-info tasks, 4 baselines (`No-Share`, `Naive-Shared`, `ACL-Only`, `Sibyl-Full`) + ablations |
| `PR-07` | End-to-End & Thesis Pack | `PR-05`, `PR-06` | No | Multi-machine smoke verification, x5/x10 scaling & poisoning curves, reproducibility manifest, thesis diagrams |

```mermaid
flowchart LR
  Trunk["Trunk (Harness + Plan)"] --> PR00["PR-00: Monorepo + protocol"]
  PR00 --> PR01["PR-01: storage-sqlite"]
  PR00 --> PR02["PR-02: memory-core + TLA+"]
  PR01 --> PR02
  PR02 --> PR03["PR-03: hub-server"]
  PR02 --> PR04["PR-04: local-mcp + SDK"]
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
- [ ] **One change built**: Initialize the `pnpm` workspace with strict TypeScript config and `packages/protocol` defining branded IDs (`UserId`, `AgentId`, `WorkspaceId`, `MemoryId`, `ProposalId`, `ConflictId`), discriminated-union governance states, Zod boundary schemas, and workspace scripts (`typecheck`, `lint`, `test`).
- [ ] **Observable result**: Any package can import validated domain types and boundary parsers from `@sibyl/protocol`; illegal ID mixing fails `tsc --noEmit`.
- [ ] **Verification — Unit**: Schema round-trip tests pass for valid and malformed payloads, rejecting unbranded/invalid IDs and missing provenance fields (`pnpm --filter @sibyl/protocol test`).
- [ ] **Verification — Live**: Run a sample script parsing a mocked multi-user proposal JSON over stdin and printing a typed `MemoryProposal` or structured validation error; pass predicate: exit 0 on valid payload, exit non-zero with field path on invalid payload.
- [ ] **Verification — Perf**: Metric: `pnpm typecheck && pnpm test` cold wall time; Probe: timed local CI command on clean checkout; Baseline: measured on initial commit of `PR-00`; Failure threshold: > 15s for protocol-only build+test.

---

### PR-01 — SQLite + Vector Storage Adapter (`packages/storage-sqlite`)

- [ ] **Depends on**: `PR-00`
- [ ] **Files / packages touched**: `packages/storage-sqlite/**`
- [ ] **One change built**: Prototype `sqlite-vec` on target Node/OS first; then implement `StorageAdapter` with strictly separate schema/migration paths for `private_<agent_id>.sqlite` (agent intrinsic memories + local vector index), `shared_cache.sqlite` (read-only cursor-indexed mirror), and `shared_<workspace_id>.sqlite` (institutional memories, proposals, conflicts, provenance edges, ACLs, agent registry).
- [ ] **Observable result**: Creating a private store and a shared store produces independent SQLite WAL files with working vector KNN queries and zero cross-schema table coupling.
- [ ] **Verification — Unit**: Migration idempotency tests, CRUD + vector top-K retrieval tests, and isolation tests confirming private tables cannot be initialized inside a shared DB path (`pnpm --filter @sibyl/storage-sqlite test`).
- [ ] **Verification — Live**: CLI smoke script seeds 1,000 synthetic embeddings into `private_agentA.sqlite`, runs top-5 cosine search, closes and reopens DB; pass predicate: exact top-1 self-match returned with WAL cleanly checkpointed.
- [ ] **Verification — Perf**: Metric: p95 private vector top-10 query latency at 5,000 entries (384/1536-dim); Probe: `packages/storage-sqlite` micro-benchmark script; Baseline: measured on pure brute-force scan in the same prototype; Failure threshold: p95 > 25ms locally.

---

### PR-02 — Pure Domain Governance, FSM & Retrieval (`packages/memory-core`)

- [ ] **Depends on**: `PR-00`, `PR-01`
- [ ] **Files / packages touched**: `packages/memory-core/**`, `docs/architecture/governance-statechart.md` (if refined), scratch TLA+ verification output in PR description
- [ ] **One change built**: Implement framework-free domain engines: (1) Private Intrinsic Memory updater preserving role perspective, (2) Admission Governance & Conflict Resolution FSM (`LocalPrivate -> Proposed -> GateEvaluating -> Admitted | Quarantined | Rejected | Conflicted -> ResolvedAdmitted | Superseded`), (3) Provenance DAG builder, and (4) Identity- & ACL-aware hybrid retrieval scorer. Verify FSM invariants (`NoPrivateLeakage`, `ProvenanceComplete`, `NoSilentOverwrite`, `IdempotentProposal`) with `pstack/statechart` (TLA+ / TLC).
- [ ] **Observable result**: Given two conflicting proposals from distinct agents, the gate deterministically transitions to `Conflicted` retaining both claims and provenance chains rather than overwriting.
- [ ] **Verification — Unit**: Pure deterministic unit tests covering all FSM transitions, duplicate idempotency keys, ACL denial, conflict detection, and perspective-anchoring retrieval (`pnpm --filter @sibyl/memory-core test`) plus TLC 0-error check.
- [ ] **Verification — Live**: Replay every counterexample / transition trace from the TLA+ model against `memory-core` transition functions via test runner; pass predicate: 100% state parity between TLA+ spec and TS reducer.
- [ ] **Verification — Perf**: Metric: Pure admission-gate decision latency (excluding LLM call) and hybrid scoring latency on 1,000 candidate memories; Probe: deterministic benchmark script in `memory-core`; Baseline: naive linear scan baseline measured first; Failure threshold: > 10ms per gate evaluation (non-LLM portion).

---

### PR-03 — Standalone Shared Governance Hub (`packages/hub-server`)

- [ ] **Depends on**: `PR-02`
- [ ] **Files / packages touched**: `packages/hub-server/**`
- [ ] **One change built**: Build the HTTP/REST + SSE Governance Hub (`POST /v1/workspaces`, `POST /v1/agents/register`, `POST /v1/proposals`, `GET /v1/shared/delta`, `GET /v1/conflicts`, `POST /v1/conflicts/:id/resolve`, `GET /v1/events`). Enforce agent token authentication and workspace ACLs at the boundary. Contains **zero** agent execution loops and **zero** private memory tables.
- [ ] **Observable result**: Hub runs identically on `localhost` (single-user mode) or a shared LAN/cloud host (multi-user mode), accepting proposals from registered external agents and streaming admitted/conflict deltas via SSE.
- [ ] **Verification — Unit**: Route boundary validation tests, unauthorized token 401/403 tests, concurrent conflicting proposal serialization tests, and static check ensuring no private-memory imports (`pnpm --filter @sibyl/hub-server test`).
- [ ] **Verification — Live**: Start `hub-server` on an ephemeral port; register User A (`agent-1`) and User B (`agent-2`) into Workspace W; submit conflicting proposals from two separate HTTP clients; pass predicate: both clients observe the `Conflicted` event over SSE with distinct `provenance_chain` owners and no private payload stored on Hub.
- [ ] **Verification — Perf**: Metric: Proposal ingestion throughput & delta-sync p95 latency with 20 concurrent client connections; Probe: local autocannon/Node load script against Hub; Baseline: single-client baseline measured first; Failure threshold: delta-sync p95 > 50ms or any lost/out-of-order workspace version cursor.

---

### PR-04 — Local MCP Server & Client SDK (`packages/local-mcp`)

- [ ] **Depends on**: `PR-02`, `PR-03` (MCP tool schemas may start in parallel after `PR-02`)
- [ ] **Files / packages touched**: `packages/local-mcp/**`
- [ ] **One change built**: Implement `sibyl-local-mcp` (stdio MCP server via `@modelcontextprotocol/sdk`) and the embeddable `@sibyl/client-sdk`. Manages `private_<agent_id>.sqlite` locally with 0 network hops, maintains incrementally synced `shared_cache.sqlite`, and bridges `propose_shared` / `resolve_conflict` to the Hub using the agent's local credentials.
- [ ] **Observable result**: Any external local agent (Claude, Codex, Grok-bot, Pi Agent, custom script) can mount `sibyl-local-mcp` via JSON config and immediately use private memory offline and collaborate over shared institutional memory online.
- [ ] **Verification — Unit**: MCP tool schema/handler tests, offline private read/write tests when Hub is unreachable, and incremental cursor catch-up tests on reconnect (`pnpm --filter @sibyl/local-mcp test`).
- [ ] **Verification — Live**: Launch two independent `sibyl-local-mcp` stdio processes with separate `private_*.sqlite` files pointed at one running `hub-server`; invoke `memory_write_private`, `memory_propose_shared`, and `memory_query_shared` via MCP client inspector; pass predicate: Agent B never sees Agent A's unproposed private entries and receives Agent A's admitted entry after incremental sync.
- [ ] **Verification — Perf**: Metric: Private read/write p95 latency (must hit 0 network I/O) and cold-reconnect delta sync time for 1,000 shared entries; Probe: SDK timing harness with Hub disconnected vs. connected; Baseline: direct uncached Hub HTTP call measured first; Failure threshold: private read p95 > 5ms or unexpected outbound socket call during private ops.

---

### PR-05 — Local-Only Client & Governance Audit Console (`apps/local-client`)

- [ ] **Depends on**: `PR-03`, `PR-04`
- [ ] **Files / packages touched**: `apps/local-client/**`
- [ ] **One change built**: Build the Next.js + React + Tailwind **local client** (runs on the user's machine—never hosts agents on a remote server). Integrates (1) Local Agent Studio powered by local Pi Agent / Vercel AI SDK connecting via `@sibyl/client-sdk`, (2) Workspace Room view for collaborating with local and peer users' remote-machine agents through Hub events, (3) Split Memory Explorer (local private vault vs. shared institutional store), (4) Admission Queue & Conflict Lineage Inspector (manual or policy-assisted resolution), and (5) External MCP Connect Wizard (generates MCP config JSON + token).
- [ ] **Observable result**: User opens `http://localhost:3000`, attaches local roles + an external MCP bot, runs a multi-agent discussion, and visually traces private reads, proposals, gate rejections, and conflict resolutions.
- [ ] **Verification — Unit**: React component tests for governance state badges, provenance tree rendering, and client-side config generator (`pnpm --filter @sibyl/local-client test`).
- [ ] **Verification — Live**: Drive the running Next.js app in headless browser (`browser` / Playwright): create a local agent, trigger a private write + shared proposal + deliberate conflict, resolve the conflict in the Audit Console; pass predicate: UI updates via SSE without reload, zero console/page errors, and private panel remains isolated per local agent.
- [ ] **Verification — Perf**: Metric: Initial page load (LCP) and SSE event-to-DOM render latency under 200 shared memory nodes; Probe: Playwright performance trace on `localhost:3000`; Baseline: empty workspace render measured first; Failure threshold: > 1,500ms LCP or > 150ms UI update lag on conflict events.

---

### PR-06 — Diagnostic Benchmark & Comparative Eval Harness (`packages/eval-harness`)

- [ ] **Depends on**: `PR-03`, `PR-04` (parallelizable with `PR-05`)
- [ ] **Files / packages touched**: `packages/eval-harness/**`
- [ ] **One change built**: Implement reproducible evaluation suites outputting JSON + CSV tables:
  - **Track 1 — Diagnostic Memory-Op Probes**: (1) Unauthorized private leakage rate, (2) Poisoned/noisy memory contamination rate, (3) Conflict detection & resolution accuracy, (4) Multi-turn role perspective retention, (5) Sync latency & token overhead.
  - **Track 2 — Asymmetric-Info Collaborative Tasks**: Mode 1 (single-user multi-role investigation/review) and Mode 2 (multi-user cross-owner collaborative synthesis with private constraints & stale/conflicting premises).
  - **Baselines & Ablations**: `No-Share`, `Naive-Shared`, `ACL-Only`, `Sibyl-Full`, plus ablations removing (a) admission conflict detection and (b) private intrinsic role memory.
- [ ] **Observable result**: Single deterministic CLI command (`pnpm eval:smoke` for CI, `pnpm eval:full` for thesis runs) produces baseline comparison and ablation tables with fixed seeds and logged parameters.
- [ ] **Verification — Unit**: Deterministic scorer tests, metric calculation tests, and mock-LLM fixture replay tests (`pnpm --filter @sibyl/eval-harness test`).
- [ ] **Verification — Live**: Execute `pnpm eval:smoke` end-to-end against real `hub-server` + `local-mcp` instances using deterministic fixture/local model; pass predicate: all 4 baselines + 2 ablations complete and emit non-empty CSV/JSON summary matching expected monotonicity (`Sibyl-Full` leakage <= `ACL-Only` <= `Naive-Shared`).
- [ ] **Verification — Perf**: Metric: Total `eval:smoke` runtime and token/call budget accounting accuracy; Probe: wall-clock + token counter log; Baseline: single-run `No-Share` baseline measured first; Failure threshold: `eval:smoke` > 60s or unlogged model/embedding calls.

---

### PR-07 — Multi-Machine E2E, Scaling Extension & Thesis Artifact Pack

- [ ] **Depends on**: `PR-05`, `PR-06`
- [ ] **Files / packages touched**: `docs/eval/**`, `docs/architecture/**`, `scripts/repro/**`
- [ ] **One change built**: Execute full multi-machine / two-process owner simulation (two independent user directories + one Hub), run x5/x10 memory-scale and high-noise-injection stress curves (supporting the companion *Comprehensive Professional Extension* report), and export clean Chinese-labeled SVG/Mermaid diagrams, pseudocode listings, and reproducibility manifest.
- [ ] **Observable result**: Complete reproducible experimental dataset, stress degradation curves, and thesis-ready diagrams/pseudocode committed without private local paths or secrets.
- [ ] **Verification — Unit**: Manifest schema check and `node scripts/check-harness.mjs` pass.
- [ ] **Verification — Live**: Run two-owner cross-workspace E2E script simulating User A and User B on separate local homes talking to one Hub; pass predicate: zero cross-owner private SQLite reads, accurate provenance attribution, and clean conflict resolution log.
- [ ] **Verification — Perf**: Metric: Gate & retrieval latency scaling at 1x, 5x, and 10x entry counts + contamination resistance under 10%/30%/50% poisoned proposals; Probe: `pnpm eval:stress`; Baseline: 1x clean run from `PR-06`; Failure threshold: non-linear timeout (> 5s/query at 10x) or silent acceptance of deterministic contradictions.

---

## Unproven / Prototype-First Questions

These items are **explicitly unproven** at planning time and MUST be settled via small prototypes in their owning PRs before locking implementation:

1. **`sqlite-vec` on Windows Node 24 (`PR-01`)**: Verify prebuilt native extension ABI compatibility with Node `v24.15.0` on Windows x64 first; if unavailable, evaluate `better-sqlite3` + JS/WASM HNSW fallback behind `StorageAdapter`.
2. **Offline / Deterministic Embeddings (`PR-01` / `PR-06`)**: Decide whether `eval-harness` and offline demos use a local lightweight ONNX embedding model or pre-recorded deterministic embedding caches alongside live API embeddings.
3. **Conflict Detection Calibration (`PR-02` / `PR-06`)**: Calibrate the two-stage conflict detector (fast vector candidate retrieval + structured NLI/LLM contradiction check) to keep false-positive quarantine rate acceptable without missing subtle semantic contradictions.
4. **Local Client Ergonomics (`PR-05`)**: Confirm whether the primary personal-studio interaction feels best purely in the local Next.js UI or paired with a lightweight CLI/TUI launcher.
