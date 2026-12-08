# Architecture

Sibyl resolves the tension between **standalone reusable memory infrastructure** and a **complete multi-agent collaboration product** through a Local-First split architecture (**Topology 2**).

## Hard Invariant: Client-Only Agents

- Every agent runs exclusively on its owner's local machine.
- Users can either mount Sibyl as a **standalone memory component** (`sibyl-local-mcp` or `@sibyl/client-sdk`) for external local agents (Claude, Codex, Grok-bot, Pi Agent, custom bots), or interact through Sibyl's **local client product** (`apps/local-client`).
- The Shared Hub server (`packages/hub-server`) **never** executes LLM agent loops and **never** stores private agent memory.

## Physical Storage Split (SQLite + `sqlite-vec`)

| Store | Physical Location | Owner | Network Cost | Purpose |
| --- | --- | --- | --- | --- |
| `private_<agent_id>.sqlite` | Owner machine | Single Agent | **0 hops** | Role-specific intrinsic memory, hypotheses, private notes |
| `shared_cache.sqlite` | Owner machine | Local MCP proxy | Background / incremental | Read-only local mirror indexed by workspace version cursor |
| `shared_<workspace_id>.sqlite` | Sibyl Shared Hub (`localhost` or server) | Workspace | On propose / resolve / sync | Admitted institutional claims, proposal queue, conflicts, provenance DAG, ACLs |

## Unified Entity Model

`User (Owner) -> Agent (agent_id + role_manifest + private DB) -> Workspace (shared DB + governance policy)`

- **Mode 1 — Single-User × Multi-Agent**: One user runs multiple specialized agents locally and points them at a `localhost` Hub. Primary challenges: role perspective drift, premature draft pollution, and multi-turn handoff fidelity.
- **Mode 2 — Multi-User × Multi-Agent**: Multiple users each run local agents on their own machines connected to one shared Hub. Adds cross-owner privacy boundaries (ACL) and multi-party fact conflict resolution with provenance.

For full TypeScript domain interfaces and Mermaid data-flow diagrams, see [`docs/architecture/overview.md`](../architecture/overview.md).
