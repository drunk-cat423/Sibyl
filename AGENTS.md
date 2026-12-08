# Sibyl Repository Harness

This file defines the non-negotiable architectural invariants, development rules, and verification gates for agents and contributors working on **Sibyl**.

## 1. Non-Negotiable Architectural Invariants

1. **Zero Server-Hosted Agents (Client-Only Agents)**
   - Agents MUST execute exclusively on their owner's local machine.
   - NEVER add server-side agent execution loops, server-side LLM orchestration for remote users, or server-side private memory storage in `packages/hub-server` or any server route.
2. **Physical + Logical Memory Isolation (Topology 2)**
   - Every agent owns an isolated local `private_<agent_id>.sqlite` store (0 network hops for private reads/writes).
   - The Shared Hub owns ONLY `shared_<workspace_id>.sqlite` (governed institutional entries, proposals, conflicts, provenance, ACLs, identity registry).
3. **Domain-Modeled Governance (No Silent Overwrites)**
   - Private entries NEVER enter shared institutional state without traversing the explicit Admission & Conflict State Machine (`LocalPrivate -> Proposed -> GateEvaluating -> Admitted | Quarantined | Rejected | Conflicted -> ResolvedAdmitted | Superseded`).
   - Conflicting claims MUST enter `Conflicted` with both claims and provenance chains preserved—never silently overwritten.
4. **Public Repository Hygiene**
   - This repository is **public**. NEVER commit secrets, API keys, OAuth tokens, `.sqlite` / `.db` files, local absolute machine paths, student/personal identifiers, or private external workspace links.

## 2. Technology Stack

- **Language & Monorepo**: Strict TypeScript (`strict: true`), `pnpm` workspace, Node 22+ / 24+.
- **Storage & Vector Search**: SQLite (WAL mode) + vector extension (`sqlite-vec`, abstracted behind `StorageAdapter`).
- **Integration Protocols**: `@modelcontextprotocol/sdk` (stdio / local MCP) + REST/SSE incremental sync.
- **Local Client & Agent Runtime**: Next.js + React + Tailwind CSS (strictly local client & read-only governance audit console) + Vercel AI SDK / Pi Agent running locally on the owner's machine.

## 3. pstack Execution Contract

- **Plan Version Gate**: [`docs/plan/master-plan.md`](docs/plan/master-plan.md) is currently **`v0.1 Hypothesis (Pre-Literature-Calibration)`**. Until revised after literature calibration (**Gate 1 → `v0.2`**) and proposal review (**Gate 2 → `v1.0`**) or explicitly overridden by the owner, do not implement feature PRs beyond small feasibility spikes.
- **Master Plan Source of Truth**: [`docs/plan/master-plan.md`](docs/plan/master-plan.md) governs PR ordering (`PR-00` through `PR-07`), dependencies, and acceptance evidence. Do not implement unsequenced features ahead of their prerequisite PRs.
- **Governing Engineering Principles**:
  1. *Separate Before Serializing Shared State*: Isolate per-agent private SQLite state first; serialize only workspace institutional writes through the Hub gate.
  2. *Model the Domain*: Encode lifecycle transitions in discriminated unions and the governance FSM rather than scattered boolean flags.
  3. *Boundary Discipline*: Validate tokens, ACLs, and Zod payloads strictly at MCP/HTTP transport boundaries; keep `packages/memory-core` pure and framework-agnostic.
  4. *Sequence Work into Verifiable Units*: Every PR delivers one verifiable unit with **Unit + Live + Perf** checks green before advancing.
- **Formal Statechart Gate (`PR-02`)**: Before merging `PR-02`, model and model-check the Admission & Conflict FSM (`docs/architecture/governance-statechart.md`) using `pstack/statechart` (TLA+ / TLC) to prove `NoPrivateLeakage`, `ProvenanceComplete`, `NoSilentOverwrite`, and `IdempotentProposal`.
- **Review-Gated PRs**: `PR-00`, `PR-02`, `PR-04`, `PR-05`, and `PR-06` require explicit human review before merge because they define public protocols, governance semantics, user interaction, or benchmark baselines.

## 4. Verification Commands

- **Active Harness Gate (run on every documentation/harness change)**:
  ```sh
  node scripts/check-harness.mjs
  ```
- **Planned Monorepo Gates (activated in `PR-00` and enforced on every subsequent PR)**:
  ```sh
  pnpm typecheck
  pnpm lint
  pnpm test
  pnpm eval:smoke
  ```

## 5. Wiki Synchronization Rule

[`docs/wiki/`](docs/wiki/Home.md) is the version-controlled source of truth for the GitHub Wiki. Whenever architecture, protocols, evaluation benchmarks, or roadmap milestones change, update `docs/wiki/` in the same PR and sync via:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/sync-wiki.ps1
```
