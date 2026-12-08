# Sibyl Wiki

Welcome to the **Sibyl** engineering and research wiki.

**Sibyl** is a Local-First Governed Multi-Agent Memory System built in TypeScript (`pnpm` Monorepo) with SQLite + vector search (`sqlite-vec`), MCP (`@modelcontextprotocol/sdk`), and a strictly local client product.

## Core Design Pillars

1. **Client-Only Agents (Zero Server-Hosted Agents)**: Agents execute solely on their owner's local machine—never on a central server.
2. **Topology 2 (Local-First Split Storage)**:
   - Private agent memory lives locally in `private_<agent_id>.sqlite` (zero network hops, physical + logical isolation).
   - Governed institutional memory lives on the Shared Hub in `shared_<workspace_id>.sqlite` (`localhost` for single-user workflows, or a shared server for multi-user collaboration).
3. **Operational Agent Boundary**: Sibyl models "another agent" via three architectural invariants—**Autonomy**, **Private Memory**, and **Identity Re-identifiability**.
4. **Governed Admission & Conflict Provenance**: Candidate shared claims pass through an explicit finite state machine; conflicting claims are preserved with full provenance rather than silently overwritten.

## Wiki Pages

- [Architecture](Architecture.md) — Topology 2 rationale, `User -> Agent -> Workspace` model, and component boundaries.
- [Governance and Protocol](Governance-and-Protocol.md) — Admission & Conflict FSM, formal invariants, MCP tools, and Hub API.
- [Evaluation Protocol](Evaluation-Protocol.md) — Diagnostic memory-operation probes, asymmetric-info tasks, baselines, and ablations.
- [Roadmap and Harness](Roadmap-and-Harness.md) — `PR-00`..`PR-07` execution order, repo harness rules, and verification gates.

## Canonical Repo Docs

- [`AGENTS.md`](../../AGENTS.md)
- [`docs/plan/master-plan.md`](../plan/master-plan.md)
- [`docs/architecture/overview.md`](../architecture/overview.md)
- [`docs/architecture/governance-statechart.md`](../architecture/governance-statechart.md)
