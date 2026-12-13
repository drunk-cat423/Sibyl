# Sibyl Repository Harness

This file defines the non-negotiable architectural invariants, development rules, and verification gates for agents and contributors working on **Sibyl**.

## 1. Non-Negotiable Architectural Invariants (`v0.2`)

1. **Zero Server-Hosted Agents (Client-Only Agents & 0-LLM Hub)**
   - Agents MUST execute exclusively on their owner's local machine.
   - NEVER add server-side LLM inference loops, server-side `Dreaming`, server-side LLM Watchdogs, or server-side private memory storage in `packages/hub-server`. The server Watchdog MUST remain purely deterministic SQL + SSE.
2. **Physical + Logical Memory Isolation & Write-Path Safety**
   - Every agent owns an isolated local `private_<agent_id>.sqlite` store (0 network hops for private R/W) plus local `dream_local`.
   - Shared Hub owns ONLY `shared_<workspace_id>.sqlite`.
   - Enforce Bell-LaPadula `No Write Down` via narrow source-based `local_only` tagging (never whole-conversation taint propagation) with non-blocking `awaiting_custodian` suspension; derived summaries inherit the lowest trust/sensitivity label of their sources.
3. **Non-Triple Governance & No Silent Overwrites**
   - Store free-form Markdown/semi-structured content with minimal metadata—NEVER rigid RDF triples.
   - NEVER reject writes via high vector similarity alone. Use `base_seq` fast-path + targeted lagging-delta micro-screening, objective evidence hierarchy (forbid LLM self-reported confidence), and oscillation circuit breakers.
   - Conflicting claims MUST transition to `Conflicted` with both claims and provenance preserved (`supersede-not-erase`).
4. **Retrieval & Sync Discipline**
   - Always apply SQL `WHERE` pre-filtering before/with vector ranking (`StorageAdapter`-level ACLs, gateway-injected identity).
   - Enforce separate retrieval quotas for local private memory vs. `shared_cache.sqlite`.
   - Sync via ordered Delta Events (`seq`) that explicitly deactivate superseded entries locally, guarded by `#92 PlanFence` (`derived_from`) checks before local action.
   - Strip host default brand wrappers when injecting identity profiles (`host de-branding`).
5. **Public Repository Hygiene**
   - This repository is **public**. NEVER commit secrets, API keys, OAuth tokens, `.sqlite` / `.db` files, local absolute machine paths, student/personal identifiers, or private external workspace links.

## 2. Technology Stack

- **Language & Monorepo**: Strict TypeScript (`strict: true`), `pnpm` workspace, Node 24+ (`node:sqlite` + `sqlite-vec` verified).
- **Storage & Vector Search**: SQLite (WAL mode) + `sqlite-vec` abstracted behind `StorageAdapter`.
- **Integration Protocols**: Modular composable sub-MCPs (`sibyl-vault`, `sibyl-sync`, `sibyl-propose`, `sibyl-govern`) over one shared local storage kernel (`@modelcontextprotocol/sdk`) + Hub REST/SSE.
- **Local Client & Agent Runtime**: Next.js + React + Tailwind CSS (strictly local client & governance audit console) + local Vercel AI SDK / Pi Agent runtime.

## 3. pstack Execution Contract

- **Mandatory Owner Co-Design for All Memory Logic**: NEVER silently invent, alter, or ship implementation details for ANY memory-related mechanism without first presenting concrete design choices and tradeoffs to the repository owner and obtaining explicit approval. This applies strictly to: storage schemas (`private`/`shared`/`cache`), memory categories and lifecycle tracks, write/distillation timing (`Chat -> Private`, `dream_local`), promotion/push timing (`Private -> Shared`), sensitivity/taint rules, conflict resolution thresholds, and retrieval scoring.
- **Plan Version Gate**: [`docs/plan/master-plan.md`](docs/plan/master-plan.md) is currently **`v0.2` (Gate 1 Calibrated)**. Until **Gate 2 (Proposal Defense Lock → `v1.0`)** completes and post-proposal engineering-blog choices are reviewed with the owner, keep engineering changes to small feasibility spikes and plan/harness refinement.
- **Master Plan Source of Truth**: [`docs/plan/master-plan.md`](docs/plan/master-plan.md) governs PR ordering (`PR-00` through `PR-07`), dependencies, and acceptance evidence.
- **Governing Engineering Principles**:
  1. *Separate Before Serializing Shared State*: Isolate per-agent private SQLite state + local dreaming first; serialize only workspace institutional writes through the Hub gate.
  2. *Model the Domain*: Encode lifecycle transitions in discriminated unions, two-stage write/promotion rules, and the governance FSM rather than scattered boolean flags.
  3. *Boundary Discipline*: Validate tokens, ACLs, sensitivity tags, and Zod payloads strictly at MCP/HTTP transport boundaries; keep `packages/memory-core` pure and framework-agnostic.
  4. *Sequence Work into Verifiable Units*: Every PR delivers one verifiable unit with **Unit + Live + Perf** checks green before advancing.
- **Formal Statechart Gate (`PR-02`)**: Before merging `PR-02`, model-check the `v0.2` Admission & Conflict FSM (`docs/architecture/governance-statechart.md`) using `pstack/statechart` (TLA+ / TLC).
- **Deterministic Eval Gate (`PR-06`)**: Hard evaluation assertions (leakage, false-positive block, counterfactual choice, conflict preservation, rejected-proposal non-retrieval) MUST use deterministic 0/1 code checks—never LLM-judge alone.
- **Review-Gated PRs**: `PR-00`, `PR-02`, `PR-04`, `PR-05`, and `PR-06` require explicit human review before merge.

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

[`docs/wiki/`](docs/wiki/Home.md) is the version-controlled source of truth for the GitHub Wiki. Update `docs/wiki/` in the same PR as any architecture/protocol/roadmap change and sync via:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/sync-wiki.ps1
```
