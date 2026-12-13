# Sibyl Architecture Overview (`v0.2`)

## 1. Two-Shape Design Comparison

| Dimension | Shape 1: Central Server DB (Logical Isolation) | Shape 2 (Chosen): Local-First Split Storage (Topology 2) |
| --- | --- | --- |
| **Private Memory & Dreaming Location** | Central server (`agent_id` column / shared extractor) | Owner's local machine (`private_<agent_id>.sqlite` + `dream_local`) |
| **Write-Path Leakage Risk** | Shared extraction reconciliation leaks private facts across owners | Physical owner isolation prevents cross-owner extractor mixing |
| **Agent Execution** | Often tempted to host bots/watchdogs server-side | Strictly on owner's machine; Hub runs **0 LLM loops** |
| **Private Read/Write Latency** | 1 network round-trip per memory access | **0 network hops** (local `node:sqlite` + `sqlite-vec`) |
| **Single-User vs. Multi-User** | Requires separate multi-tenant story | Isomorphic: `localhost` Hub vs. shared host Hub |
| **State Ownership** | Central DB owns both private & shared state | **Single owner per state piece**: Agent owns private DB; Hub owns shared DB |

---

## 2. System Component & Data Flow

```mermaid
flowchart LR
  subgraph OwnerA["User A Local Machine (Physical Isolation)"]
    AgentA["Local Agent A (External or Local Client)"]
    KernelA["Single Local Storage Kernel + 4 Sub-MCPs (vault / sync / propose / govern)"]
    PrivA["private_agentA.sqlite + vec0 + dream_local"]
    CacheA["shared_cache_A.sqlite (Delta RO + PlanFence)"]
    AgentA -->|"stdio MCP / TS SDK (de-branded)"| KernelA
    KernelA -->|"0-hop R/W"| PrivA
    KernelA -->|"0-hop RO + WHERE pre-filter"| CacheA
  end

  subgraph OwnerB["User B Local Machine (Physical Isolation)"]
    AgentB["Local Agent B"]
    KernelB["Local Storage Kernel + Sub-MCPs"]
    PrivB["private_agentB.sqlite + vec0"]
    CacheB["shared_cache_B.sqlite (Delta RO + PlanFence)"]
    AgentB --> KernelB
    KernelB --> PrivB
    KernelB --> CacheB
  end

  subgraph Hub["Sibyl Shared Hub (0 LLM Loops, 0 Private DB)"]
    API["Gateway (Inject Verified Identity) + REST/SSE"]
    Gate["Write-Before-Admit Gate (base_seq micro-screen + Evidence)"]
    SharedDB["shared_workspace.sqlite (3 Tracks + L0/L1/Archive + Delta Log)"]
    Watchdog["Deterministic Timeout Watchdog (0 LLM)"]
    API --> Gate --> SharedDB
    Watchdog -->|"conflict.stalled SSE"| API
  end

  KernelA -->|"HTTPS: propose / resolve"| API
  API -->|"Ordered Delta Events (seq)"| CacheA
  KernelB -->|"HTTPS: propose / resolve"| API
  API -->|"Ordered Delta Events (seq)"| CacheB
```

---

## 3. Two-Stage Memory Formation & Promotion Timing

Sibyl decouples **Chat Transcript ≠ Private Memory ≠ Shared Institutional Memory**:

### Stage 1: Transcript → `private_<agent_id>.sqlite`
- **Admission Whitelist (4 high-signal kinds only)**: `role_note` (role rules/preferences), `observation` (sourced facts), `hypothesis` (multi-turn plan drafts with optional `derived_from`), `lesson` (verified pitfalls). Raw conversation turns never dump verbatim into `private.sqlite`.
- **Dual Timing**:
  1. **On-demand incremental `write_private`** during a task when one of the 4 kinds emerges (forbids per-turn full-JSON rewrites).
  2. **Background async `dream_local`** triggered strictly on coarse boundaries (task/session end, 15–30 min idle, N new raw turns, or explicit user trigger) to deduplicate and consolidate locally.

### Stage 2: `private_<agent_id>.sqlite` → `shared_<workspace_id>.sqlite`
- **Impact Criterion**: Promote only claims that change how peer agents/users act (consensus, decisions, rules, task handoffs).
- **3 Discrete Timings**: (1) Milestone `propose_shared` call, (2) lightweight end-of-`dream_local` screener emitting 0–2 team-level candidates, or (3) explicit user publish / Custodian declassification approval.
- **Anti-Stall Narrow `local_only` & Policy Presets**:
  - ~95% of workspace notes default to `private_normal` and pass `propose_shared` with **0 blocking popups**.
  - `local_only` (~5%) attaches structurally by source (configured sensitive directories, user-pinned lock, or ultra-narrow secret/path regex—never whole-conversation taint propagation).
  - Hitting `local_only` or high-risk rule overrides triggers Bell-LaPadula `No Write Down`: `sibyl-propose` returns `{ status: "awaiting_custodian", proposalId }` asynchronously without stalling the agent loop. Derived summaries inherit the lowest sensitivity/trust label of their sources.
  - Workspace policies: `relaxed` (single-user default), `standard` (multi-user default), `strict` (high-sensitivity / eval control).

---

## 4. Shared Store Orthogonal Axes & Core Data Shapes

Inside `shared_<workspace_id>.sqlite`, records sit on two orthogonal axes:
1. **3 Lifecycle Tracks**:
   - `institutional`: Long-lived consensus/rules/decisions; passes full Write Gate; conflicts dual-preserved; compiled into L1.
   - `handoff`: Short-lived coordination progress with TTL; passes lightweight ACL/redaction only; excluded from L1 institutional directory.
   - `archive`: Cold read-only storage for `Superseded`, `Rejected`, and expired `handoff` records; removed from hot vector search while keeping full provenance.
2. **L0 / L1 Hot-Cold Split**:
   - **L0**: 100% lossless Markdown/semi-structured atomic entries + minimal metadata (`supersede-not-erase`, no rigid RDF triples).
   - **L1**: Recomputable 1-page directory compiled asynchronously from active `institutional` items into **4 fixed drift-free sections** (`consensus`, `decision`, `rule`, `open_question` exposing `Conflicted`/`Quarantined` with `[mem_id]` drill-down pointers).

```ts
export type SensitivityLevel = "private_normal" | "local_only";
export type SharedTrack = "institutional" | "handoff" | "archive";
export type L1Section = "consensus" | "decision" | "rule" | "open_question";
export type EvidenceTier = "human_decision" | "tool_verified" | "static_doc" | "bare_claim";
export type WorkspacePolicy = "relaxed" | "standard" | "strict";

export interface DerivedFromRef {
  readonly sharedId: MemoryId;
  readonly seqVersion: number;
}

export interface PrivateMemoryEntry {
  readonly id: MemoryId;
  readonly agentId: AgentId;
  readonly kind: "role_note" | "observation" | "hypothesis" | "lesson";
  readonly sensitivity: SensitivityLevel;
  readonly contentMarkdown: string;
  readonly derivedFrom?: readonly DerivedFromRef[];
  readonly sourceIds?: readonly MemoryId[];
  readonly updatedAt: string;
}

export interface SharedDeltaEvent {
  readonly seq: number;
  readonly op: "INSERT" | "SUPERSEDE" | "CONFLICT" | "ARCHIVE";
  readonly targetId: MemoryId;
  readonly entry?: SharedMemoryEntry;
  readonly supersededBy?: MemoryId;
}
```

---

## 5. Modular Sub-MCP Architecture & Hub Endpoints

Locally, **one lightweight storage kernel/daemon** owns the SQLite WAL connections (preventing `SQLITE_BUSY` across concurrent tools) and exposes **4 composable sub-MCPs**:
- `sibyl-vault` (offline): `memory_read_private`, `memory_write_private`, `memory_dream_local`, `memory_pin_local_only`
- `sibyl-sync` (shared RO + freshness): `memory_read_l1_index`, `memory_query_shared`, `memory_check_plan_fence`, `memory_sync_status`
- `sibyl-propose` (write path): `memory_propose_shared`, `memory_propose_handoff`, `memory_request_declassify`
- `sibyl-govern` (arbitration): `memory_list_conflicts`, `memory_submit_evidence`, `memory_resolve_conflict`

Hub REST + SSE endpoints (`packages/hub-server`, gateway injects verified identity & `StorageAdapter` enforces `WHERE` ACLs):
- `POST /v1/workspaces`, `POST /v1/agents/register`
- `POST /v1/proposals`
- `GET /v1/shared/delta?workspaceId=...&sinceSeq=...`
- `GET /v1/conflicts?workspaceId=...`, `POST /v1/conflicts/:id/resolve`
- `GET /v1/events?workspaceId=...` (SSE for deltas + deterministic `conflict.stalled` alerts)
