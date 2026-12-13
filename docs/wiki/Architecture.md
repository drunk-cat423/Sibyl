# Architecture (`v0.2`)

Sibyl uses a Local-First split architecture (**Topology 2**) modeled after Git + GitHub Pull Requests.

## Hard Invariant: Client-Only Agents & 0-LLM Hub

- Every agent executes strictly on its owner's machine via **4 composable sub-MCPs** (`sibyl-vault`, `sibyl-sync`, `sibyl-propose`, `sibyl-govern`) backed by **one shared local storage kernel** (preventing SQLite lock contention), or inside Sibyl's local Next.js client (`apps/local-client`).
- `packages/hub-server` runs **0 LLM loops** and **0 private memory tables**.

## Physical Storage Split (`node:sqlite` + `sqlite-vec`)

| Store | Physical Location | Network Cost | Purpose |
| --- | --- | --- | --- |
| `private_<agent_id>.sqlite` | Owner machine | **0 hops** | Whitelisted `role_note`/`observation`/`hypothesis`/`lesson` + local `dream_local` |
| `shared_cache.sqlite` | Owner machine | Background Delta | Read-only mirror updated by ordered Delta Events + L1 page + PlanFence |
| `shared_<workspace_id>.sqlite` | Hub (`localhost` or server) | On propose / resolve / sync | 3 tracks (`institutional`/`handoff`/`archive`), L0 atomic facts, L1 index, Delta Log |

## Two Orthogonal Axes Inside the Shared Store

- **3 Lifecycle Tracks** (govern gate depth & retention): `institutional` (full gate, dual-retained conflicts, compiled to L1), `handoff` (lightweight coordination progress with TTL), `archive` (cold read-only store for `Superseded`/`Rejected`).
- **L1 Fixed 4-Section Index** (recomputed from active `institutional` items with `[mem_id]` pointers): `consensus`, `decision`, `rule`, `open_question` (exposes `Conflicted`/`Quarantined` without smoothing them over).

See [`docs/architecture/overview.md`](../architecture/overview.md) for TypeScript interfaces and full timing rules.
