# Sibyl

**Local-First Governed Multi-Agent Memory System (`v0.2` — Gate 1 Calibrated)**

Sibyl models multi-agent memory after **Git + GitHub Pull Requests**: every agent runs locally on its owner's machine with its own private SQLite vault, while a central governance Hub manages only shared institutional consensus, conflicts, and provenance—**never running LLM inference loops and never storing private memory**.

## Core Architectural Invariants (`v0.2`)

1. **Zero Server-Hosted Agents (Client-Only Agents)**: Every agent executes strictly on its owner's machine (external heterogeneous agents via sub-MCPs / TS SDK, or Sibyl's local client runtime). The Shared Hub runs **0 LLM loops** (even its timeout Watchdog is purely deterministic SQL + SSE) and stores **0 private memory**.
2. **Topology 2 — Local-First Split Storage + Write-Path Isolation**:
   - **Owner Machine**: Each agent maintains an isolated `private_<agent_id>.sqlite` (free-form Markdown/semi-structured content + minimal metadata—no rigid RDF triples) plus local background `Dreaming` and a read-only `shared_cache.sqlite` updated by ordered Delta Events.
   - **Shared Hub (`localhost` or shared server)**: Stores only `shared_<workspace_id>.sqlite` with 3 lifecycle tracks (`institutional`, `handoff`, `archive`), L0 lossless atomic facts (`supersede-not-erase`), and an L1 recomputable 4-section directory (`consensus`, `decision`, `rule`, `open_question`).
3. **Operational Agent Boundary (Design Invariants)**:
   - **Autonomy**: Independent decision loop; Sibyl never hijacks agent control flow.
   - **Private Memory**: Physical + logical isolation by default, guarded by source-based narrow `local_only` taint rules and non-blocking `awaiting_custodian` declassification (Bell-LaPadula `No Write Down`).
   - **Identity Re-identifiability**: Immutable `agent_id`, `owner_user_id`, host de-branded role manifest, and non-launderable provenance across sessions.

## Topology & Sub-MCP Overview

```text
Owner Machine (Local, 1 Lightweight Storage Kernel)          Sibyl Shared Hub (0 LLM, 0 Private DB)
┌───────────────────────────────────────────────────┐        ┌──────────────────────────────────────┐
│ Local Agent (External Bot / Local Client Runtime) │        │ Governance REST + SSE API            │
│   ├─ sibyl-vault   (0-hop private R/W & Dreaming) │        │ • Write-Before-Admit Gate            │
│   ├─ sibyl-sync    (L1 index, cache & PlanFence)  │Propose │   (base_seq micro-screen + evidence) │
│   ├─ sibyl-propose (write-path + narrow taint)    ┼───────▶│ • Conflicted Dual-Preservation       │
│   └─ sibyl-govern  (conflict evidence & resolve)  │ Delta  │ • Deterministic Timeout Watchdog     │
│   [private_<agent_id>.sqlite | shared_cache.sqlite]◀───────┼─ shared_<workspace_id>.sqlite        │
└───────────────────────────────────────────────────┘        └──────────────────────────────────────┘
```

## Two Usage Modes

- **Modular Sub-MCP Memory Component**: Mount any subset of `sibyl-vault`, `sibyl-sync`, `sibyl-propose`, and `sibyl-govern` (backed by one shared local storage kernel to avoid SQLite write-lock contention) onto any local agent runtime.
- **Local Client Product**: A local-first Next.js + React + Tailwind governance & collaboration console (`localhost`) paired with local Pi Agent / Vercel AI SDK execution.

## Planned Monorepo Layout

- `packages/protocol` — Branded domain IDs, sensitivity/track/L1 enums, `derived_from` pointers, objective evidence tiers, Zod boundary contracts.
- `packages/storage-sqlite` — Node `node:sqlite` + `sqlite-vec` WAL adapter, `WHERE` pre-filtering + vector ranking, L0/L1/Archive & Delta-Event tables.
- `packages/memory-core` — Pure domain logic: two-stage write/promotion timing, narrow `local_only` taint, `base_seq` micro-screen, non-triple conflict engine, PlanFence, host de-branding.
- `packages/hub-server` — Standalone HTTP/SSE governance hub + deterministic 0-LLM Watchdog.
- `packages/local-mcp` — Single local storage kernel + 4 composable sub-MCPs + background `dream_local` + TS SDK.
- `packages/eval-harness` — Track 1 diagnostic probes (Matched Memory-Only + `Loose/Strict` + leakage vs. false-positive block + PlanFence) & Track 2 counterfactual persona probes with deterministic 0/1 hard-gate scoring.
- `apps/local-client` — Local-only client UI, local agent runner, declassification queue, and conflict audit console.

## Documentation & Harness

- Repo Harness & Verification Contract: [`AGENTS.md`](AGENTS.md)
- Master Execution Plan (`PR-00`..`PR-07`, `v0.2`): [`docs/plan/master-plan.md`](docs/plan/master-plan.md)
- Architecture & Two-Stage Timing Spec: [`docs/architecture/overview.md`](docs/architecture/overview.md)
- Admission & Conflict Statechart Spec: [`docs/architecture/governance-statechart.md`](docs/architecture/governance-statechart.md)
- Wiki Knowledge Base (source): [`docs/wiki/Home.md`](docs/wiki/Home.md)
