# Governance and Protocol

## Admission & Conflict State Machine

Shared memory writes are never direct `INSERT` or silent `UPDATE` operations. Every candidate claim follows an explicit finite state machine:

`LocalPrivate -> Proposed -> GateEvaluating -> (Admitted | Quarantined | Rejected | Conflicted)`

- **Admitted**: Novel and consistent with active shared claims in its semantic neighborhood.
- **Quarantined**: Low confidence or requires moderator/quorum corroboration before entering active institutional state.
- **Rejected**: Fails ACL authorization, schema validation, or workspace policy.
- **Conflicted**: Contradicts an active shared claim; both claims and their `provenance` chains remain intact until explicitly resolved into `ResolvedAdmitted` (superseding prior versions without deleting lineage).

See [`docs/architecture/governance-statechart.md`](../architecture/governance-statechart.md) for the full statechart and the four TLA+ safety invariants (`NoPrivateLeakage`, `ProvenanceComplete`, `NoSilentOverwrite`, `IdempotentProposal`).

## Protocol Surfaces

### Local MCP Tools (`sibyl-local-mcp`)

- `memory_read_private` / `memory_write_private` — Zero-hop local private SQLite operations.
- `memory_query_shared` — Identity- and ACL-filtered search over local `shared_cache.sqlite`.
- `memory_propose_shared` — Explicit proposal submission with `idempotencyKey`.
- `memory_list_conflicts` / `memory_resolve_conflict` — Inspect and resolve workspace conflicts.
- `memory_sync_status` — Inspect local version cursor and Hub reachability.

### Hub REST + SSE Endpoints (`packages/hub-server`)

- `POST /v1/workspaces`, `POST /v1/agents/register`
- `POST /v1/proposals`
- `GET /v1/shared/delta?workspaceId=...&sinceVersion=...`
- `GET /v1/conflicts`, `POST /v1/conflicts/:id/resolve`
- `GET /v1/events?workspaceId=...` (SSE incremental notifications)
