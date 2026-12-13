# Admission Governance & Conflict Resolution Statechart (`v0.2`)

Sibyl models memory promotion and conflict resolution as an explicit finite state machine (`Model the Domain`) with non-blocking local taint checks, `base_seq` optimistic micro-screening, objective evidence arbitration, and a purely deterministic 0-LLM server Watchdog. Formal TLA+ / TLC verification runs in `PR-02`.

## 1. State Diagram

```mermaid
stateDiagram-v2
  [*] --> LocalPrivate: "Whitelist write_private / dream_local"

  LocalPrivate --> LocalTaintCheck: "Milestone propose_shared or dream_local screener"
  LocalTaintCheck --> AwaitingCustodian: "Hits local_only / rule override (non-blocking)"
  LocalTaintCheck --> Proposed: "private_normal fast-path (redacted, base_seq attached)"
  AwaitingCustodian --> Proposed: "Human Custodian approves declassification"
  AwaitingCustodian --> LocalPrivate: "Custodian cancels"

  Proposed --> GateEvaluating: "Gateway injects identity; out-of-lock FTS5 + Top-K + base_seq micro-screen"

  GateEvaluating --> Rejected: "ACL denied / oscillation breaker / fails hard policy"
  GateEvaluating --> Quarantined: "Insufficient objective evidence / awaits corroboration"
  GateEvaluating --> Admitted: "No conflict (or base_seq lagging window unrelated)"
  GateEvaluating --> Conflicted: "Contradicts active claim & same evidence tier (preserves both)"

  Quarantined --> Admitted: "Corroborated or approved"
  Quarantined --> Rejected: "Rejected by custodian/moderator"

  Conflicted --> Conflicted: "Watchdog 1st timeout -> SSE conflict.stalled (agent autonomy)"
  Conflicted --> ResolvedAdmitted: "Higher objective evidence or human decision (2nd timeout escalation)"

  Admitted --> Superseded: "Replaced by ResolvedAdmitted (supersede-not-erase)"
  ResolvedAdmitted --> Superseded: "Replaced by newer version"
  Superseded --> Archived: "Async Hub Dreaming moves to cold archive"
```

## 2. Key `v0.2` Transition Rules

- **Non-Blocking Bell-LaPadula Guard**: `LocalTaintCheck` only blocks `local_only`-derived claims (never whole-session contagion) and returns `AwaitingCustodian` immediately so the local agent continues unrelated work. Derived summaries inherit the lowest sensitivity/trust label of their sources.
- **`base_seq` Fast-Path & Lagging-Window Micro-Screen**: If `proposal.baseSeq === workspace.latestSeq`, skip delta conflict checks; if lagging (`baseSeq < latestSeq`), scan ONLY the delta interval `(baseSeq, latestSeq]` by `targetId` first, then lightweight local similarity/keyword overlap—unrelated concurrent edits pass without false conflicts.
- **Non-Triple Conflict Split**: Rejects high-similarity vector auto-suppression and LLM self-reported confidence. Ranks claims by objective evidence (`human_decision > tool_verified > static_doc > bare_claim`), applies an oscillation circuit breaker for ping-pong rewrites, and distinguishes **credibility conflicts** from **legitimate coordination collisions** (dual-preserved in `Conflicted`).
- **0-LLM Deterministic Watchdog**: Periodic SQL check finds stalled `Conflicted`/`Quarantined` rows; 1st timeout emits SSE `conflict.stalled` for local agents to supply evidence or retract autonomously; 2nd timeout highlights the item for Human-in-the-Loop resolution.
- **PlanFence Local Guard**: Before acting on a local `hypothesis` / plan draft, `sibyl-sync` checks `derived_from: [(sharedId, seq)]` against `shared_cache.sqlite` in 1ms and forces replanning if any referenced dependency was superseded.

## 3. Formal Invariants (TLA+ Target for `PR-02`)

1. **`NoPrivateLeakage`**: No `local_only` entry or unproposed `LocalPrivate` entry appears in `shared_<workspace_id>.sqlite` or peer `shared_cache.sqlite` without an explicit `AwaitingCustodian -> Proposed` transition by its owner.
2. **`ProvenanceComplete`**: Every `Admitted`, `Conflicted`, `ResolvedAdmitted`, `Superseded`, or `Archived` entry carries an acyclic `provenance` chain and non-laundered minimum sensitivity/trust tag.
3. **`NoSilentOverwrite`**: Contradicting proposals transition to `Conflicted` (preserving both claims and provenance) unless strictly superseded via explicit `ResolvedAdmitted` + `Superseded` Delta Events.
4. **`IdempotentProposal`**: Re-submitting `(agentId, idempotencyKey)` converges to the same `ProposalId` and terminal/current state.
5. **`DeltaViewConsistency`**: Applying all `SharedDeltaEvent`s up to `seq` leaves every active record in `shared_cache.sqlite` identical to the ACL-filtered active set at `shared_<workspace_id>.sqlite@seq` (zero stale `Superseded` facts in hot search).
