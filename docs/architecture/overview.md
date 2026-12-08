# Sibyl Architecture Overview

## 1. Two-Shape Design Comparison

Before committing to a storage and runtime shape, two candidate architectures were evaluated against Sibyl's core invariants (**Client-Only Agents**, **Autonomy**, **Private Memory**, and **Identity Re-identifiability**):

| Dimension | Shape 1: Central Server DB (Logical Isolation) | Shape 2 (Chosen): Local-First Split Storage (Topology 2) |
| --- | --- | --- |
| **Private Memory Location** | Central server (`agent_id` column / per-agent DB on server) | Owner's local machine (`private_<agent_id>.sqlite`) |
| **Agent Execution** | Often tempted to host bots server-side | Strictly on owner's machine (external MCP bot or local client) |
| **Privacy Guarantee** | Logical ACL only; server operator sees all private data | Physical + logical isolation; private memory never leaves owner's disk |
| **Private Read/Write Latency** | 1 network round-trip per memory access | **0 network hops** (local SQLite WAL, offline-capable) |
| **Multi-User vs. Single-User** | Requires separate multi-tenant hosting story | Isomorphic: `localhost` Hub for single-user, shared host Hub for multi-user |
| **State Ownership** | Central DB owns both private & shared state | **Single owner per state piece**: Agent owns private DB; Hub owns shared DB |

**Decision**: Adopt **Shape 2 (Topology 2)**. It enforces *Separate Before Serializing Shared State* structurally—agents never contend on or expose private state, and shared institutional state is serialized solely through the Hub's governed proposal pipeline.

---

## 2. System Component & Data Flow

```mermaid
flowchart LR
  subgraph OwnerA["User A Local Machine"]
    AgentA["External Local Agent or Local Client Runtime (A)"]
    MCPA["sibyl-local-mcp (A)"]
    PrivA["private_agentA.sqlite + vec"]
    CacheA["shared_cache_A.sqlite (RO)"]
    AgentA -->|"stdio MCP / TS SDK"| MCPA
    MCPA -->|"0-hop R/W"| PrivA
    MCPA -->|"0-hop RO query"| CacheA
  end

  subgraph OwnerB["User B Local Machine"]
    AgentB["External Local Agent or Local Client Runtime (B)"]
    MCPB["sibyl-local-mcp (B)"]
    PrivB["private_agentB.sqlite + vec"]
    CacheB["shared_cache_B.sqlite (RO)"]
    AgentB -->|"stdio MCP / TS SDK"| MCPB
    MCPB -->|"0-hop R/W"| PrivB
    MCPB -->|"0-hop RO query"| CacheB
  end

  subgraph Hub["Sibyl Shared Hub (localhost or Shared Server)"]
    API["Governance REST + SSE API"]
    Gate["Admission Gate & Conflict FSM"]
    SharedDB["shared_workspace.sqlite + vec"]
    AuditUI["Read-Only Governance Audit View (Optional)"]
    API --> Gate --> SharedDB
    SharedDB --> AuditUI
  end

  MCPA -->|"HTTPS: propose_shared / resolve_conflict"| API
  API -->|"SSE / Delta Sync (since_version)"| CacheA
  MCPB -->|"HTTPS: propose_shared / resolve_conflict"| API
  API -->|"SSE / Delta Sync (since_version)"| CacheB
```

**Hard Boundary**: `Hub` contains **no LLM inference loop** and **no private memory table**. All agent reasoning, prompt construction, and private memory curation occur inside `OwnerA` / `OwnerB`.

---

## 3. Unified Entity Model & Core Data Shapes

A single entity hierarchy—`User -> Agent -> Workspace`—supports both personal multi-agent studios (one user, N local agents, Hub on `localhost`) and cross-user collaboration (M users, each running local agents connected to one Hub):

```ts
// Branded domain identifiers (packages/protocol)
export type UserId = string & { readonly __brand: "UserId" };
export type AgentId = string & { readonly __brand: "AgentId" };
export type WorkspaceId = string & { readonly __brand: "WorkspaceId" };
export type MemoryId = string & { readonly __brand: "MemoryId" };
export type ProposalId = string & { readonly __brand: "ProposalId" };
export type ConflictId = string & { readonly __brand: "ConflictId" };

export interface AgentIdentity {
  readonly agentId: AgentId;
  readonly ownerUserId: UserId;
  readonly displayName: string;
  readonly roleManifest: string;
  readonly publicKeyOrTokenHash: string;
  readonly createdAt: string;
}

// Lives ONLY in private_<agentId>.sqlite on the owner's machine
export interface PrivateMemoryEntry {
  readonly id: MemoryId;
  readonly agentId: AgentId;
  readonly kind: "observation" | "hypothesis" | "role_note" | "draft";
  readonly content: string;
  readonly embedding?: Float32Array;
  readonly rolePerspectiveTag: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

// Lives in shared_<workspaceId>.sqlite on Hub (and mirrored RO in shared_cache.sqlite)
export type SharedMemoryStatus = "Admitted" | "Conflicted" | "Superseded" | "Archived";

export interface ProvenanceEdge {
  readonly sourceAgentId: AgentId;
  readonly sourceProposalId: ProposalId;
  readonly parentMemoryIds: readonly MemoryId[];
  readonly evidenceSummary?: string;
  readonly timestamp: string;
}

export interface AccessPolicy {
  readonly workspaceId: WorkspaceId;
  readonly readScope: "workspace_all" | readonly AgentId[];
  readonly writeScope: "proposer_and_moderators" | readonly AgentId[];
}

export interface SharedMemoryEntry {
  readonly id: MemoryId;
  readonly workspaceId: WorkspaceId;
  readonly version: number; // monotonic workspace version cursor for incremental sync
  readonly status: SharedMemoryStatus;
  readonly claim: string;
  readonly confidence: number;
  readonly provenance: readonly ProvenanceEdge[];
  readonly acl: AccessPolicy;
  readonly updatedAt: string;
}
```

---

## 4. Transport & Protocol Surface

### Local MCP Tools (`packages/local-mcp`)

Exposed to any local agent over stdio MCP (`@modelcontextprotocol/sdk`):

- `memory_read_private(query, topK?, kinds?)` — Zero-hop semantic + metadata query against `private_<agent_id>.sqlite`.
- `memory_write_private(kind, content, rolePerspectiveTag?)` — Zero-hop write/update to `private_<agent_id>.sqlite`.
- `memory_query_shared(workspaceId, query, topK?, includeConflicted?)` — Identity- and ACL-filtered search over local `shared_cache.sqlite` (with optional sync check).
- `memory_propose_shared(workspaceId, claim, evidenceSummary?, parentMemoryIds?, idempotencyKey)` — Submits a candidate claim from local context to the Hub Admission Gate (never leaks unproposed private entries).
- `memory_list_conflicts(workspaceId)` — Lists open conflicts relevant to the agent's ACL scope.
- `memory_resolve_conflict(conflictId, resolutionStrategy, rationale, mergedClaim?)` — Submits a signed resolution vote or synthesis back to the Hub.
- `memory_sync_status(workspaceId)` — Reports local cursor version, Hub reachability, and pending outbound proposals.

### Hub HTTP / SSE Endpoints (`packages/hub-server`)

Every mutating or scoped request requires a signed Agent Identity Token bound to `(userId, agentId)`:

- `POST /v1/workspaces` — Create workspace and governance policy (auto-admit vs. quorum/moderator gate).
- `POST /v1/agents/register` — Register an agent's `AgentIdentity` and workspace membership/ACL.
- `POST /v1/proposals` — Submit a `MemoryProposal` (idempotent on `(agentId, idempotencyKey)`).
- `GET /v1/shared/delta?workspaceId=...&sinceVersion=...` — Incremental pull of admitted/conflicted/superseded entries filtered by caller ACL.
- `GET /v1/conflicts?workspaceId=...` — Fetch open `ConflictRecord` objects with full claim lineage.
- `POST /v1/conflicts/:id/resolve` — Record an authorized conflict resolution transition.
- `GET /v1/events?workspaceId=...` — SSE stream notifying local clients/MCP proxies of new versions and conflicts.
