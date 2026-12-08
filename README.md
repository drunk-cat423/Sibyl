# Sibyl

**Local-First Governed Multi-Agent Memory System**

Sibyl separates *where memory is physically stored* from *who is permitted to read, propose, and govern it*. It supports both **single-user multi-agent** workflows and **multi-user multi-agent** collaboration under one strict invariant: **agents execute exclusively on their owner's local machine—never on a central server.**

## Core Architectural Invariants

1. **Zero Server-Hosted Agents (Client-Only Agents)**: Every agent runs on its owner's machine (either an external heterogeneous agent connected via MCP/SDK, or a runtime inside Sibyl's local client). The Shared Hub never executes agents and never stores private memory.
2. **Topology 2 — Local-First Split Storage**:
   - **Owner Machine**: Each agent maintains an isolated local SQLite + vector file (`private_<agent_id>.sqlite`) for zero-hop private reads/writes, plus an optional incrementally synced read-only `shared_cache.sqlite`.
   - **Shared Hub (`localhost` or shared server)**: Stores only `shared_<workspace_id>.sqlite` (governed institutional memory, proposal queue, conflict records, provenance DAG, ACLs, and agent identity registry).
3. **Operational Agent Boundary**: Every participating entity satisfies three design invariants:
   - **Autonomy**: Independent decision loop; Sibyl never hijacks agent control flow.
   - **Private Memory**: Physical and logical isolation by default; sharing happens only through explicit proposals.
   - **Identity Re-identifiability**: Immutable `agent_id`, `owner_user_id`, role manifest, and signed provenance across sessions.

## Topology Overview

```text
Owner Machine (Local)                         Sibyl Shared Hub (localhost or Server)
┌────────────────────────────────────┐        ┌──────────────────────────────────────┐
│ External / Local Client Agent      │        │ Governance API (REST + SSE Delta)    │
│ (Claude / Grok / Pi / Custom Bot)  │        │ • Identity & ACL Verification        │
│          │ stdio MCP / TS SDK      │        │ • Admission Gate FSM                 │
│          ▼                         │ Propose│ • Conflict Detection & Provenance    │
│   sibyl-local-mcp ─────────────────┼────────▶                                      │
│   ├─ private_<agent_id>.sqlite     │  Sync  │ shared_<workspace_id>.sqlite         │
│   └─ shared_cache.sqlite (RO) ◀────┼────────┤ (Zero agent loops, zero private DBs) │
└────────────────────────────────────┘        └──────────────────────────────────────┘
```

## Two Usage Modes

- **Standalone Memory Component**: Attach `sibyl-local-mcp` (via `@modelcontextprotocol/sdk`) or the TypeScript SDK to any local agent runtime.
- **Local Client Product**: A local-first collaboration & governance workbench (Next.js + React + Tailwind + local Pi Agent / Vercel AI SDK runtime) running on the user's machine—with a read-only governance/provenance audit view for shared workspaces.

## Planned Monorepo Layout

- `packages/protocol` — Branded domain IDs, Zod boundary schemas, error unions, and wire contracts.
- `packages/storage-sqlite` — SQLite (WAL) + `sqlite-vec` adapter with separate private/shared migrations.
- `packages/memory-core` — Pure domain logic: private intrinsic memory, Admission & Conflict FSM, provenance DAG, and identity-aware retrieval.
- `packages/hub-server` — Standalone HTTP/SSE governance hub (zero agent runtime, zero private storage).
- `packages/local-mcp` — Local MCP server + TS SDK (`private_<agent_id>.sqlite` + incremental `shared_cache.sqlite`).
- `packages/eval-harness` — Diagnostic memory-operation probes, asymmetric-info task suites, baselines, and ablations.
- `apps/local-client` — Local-only client UI, local agent runner, and governance audit console.

## Documentation & Harness

- Repo Harness & Verification Contract: [`AGENTS.md`](AGENTS.md)
- Master Execution Plan (`PR-00`..`PR-07`): [`docs/plan/master-plan.md`](docs/plan/master-plan.md)
- Architecture & Two-Shape Rationale: [`docs/architecture/overview.md`](docs/architecture/overview.md)
- Admission & Conflict Statechart Spec: [`docs/architecture/governance-statechart.md`](docs/architecture/governance-statechart.md)
- Wiki Knowledge Base (source): [`docs/wiki/Home.md`](docs/wiki/Home.md)
