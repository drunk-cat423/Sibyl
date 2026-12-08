# Admission Governance & Conflict Resolution Statechart

Sibyl models shared institutional memory governance as an explicit finite state machine (`Model the Domain`) rather than ad-hoc boolean flags or silent last-write-wins overwrites. In `PR-02`, this statechart will be formalized in TLA+ and model-checked via `pstack/statechart` (TLC) before implementation sign-off.

## 1. State Diagram

```mermaid
stateDiagram-v2
  [*] --> LocalPrivate: "Agent writes local private_<agent_id>.sqlite"

  LocalPrivate --> Proposed: "Agent invokes memory_propose_shared"

  Proposed --> GateEvaluating: "Hub validates identity, ACL & idempotency_key"

  GateEvaluating --> Rejected: "ACL denied or policy/quality check fails"
  GateEvaluating --> Quarantined: "Low confidence or unverified source (awaits review)"
  GateEvaluating --> Admitted: "Novel & consistent with active shared entries"
  GateEvaluating --> Conflicted: "Contradicts active shared entry (preserves both)"

  Quarantined --> Admitted: "Authorized approval / corroboration"
  Quarantined --> Rejected: "Moderator or consensus rejects"

  Conflicted --> ResolvedAdmitted: "Explicit conflict resolution (merge or winner selected)"
  Admitted --> Superseded: "Replaced by newer ResolvedAdmitted or explicit update"
  ResolvedAdmitted --> Superseded: "Replaced by newer version"

  Admitted --> Archived: "Retention / TTL archival"
  ResolvedAdmitted --> Archived: "Retention / TTL archival"
```

## 2. Transition & Ownership Table

| From | Event / Trigger | Guard Condition | To | State Owner |
| --- | --- | --- | --- | --- |
| `*` | `WritePrivate` | Local `agentId` matches local DB owner | `LocalPrivate` | Owner Machine |
| `LocalPrivate` | `ProposeShared` | Valid `idempotencyKey`, non-empty claim | `Proposed` | Owner → Hub |
| `Proposed` | `AuthenticateAndCheckACL` | Valid signed `agentToken` & write permission | `GateEvaluating` | Hub |
| `Proposed` | `AuthenticateAndCheckACL` | Invalid token or unauthorized workspace | `Rejected` | Hub |
| `GateEvaluating` | `EvaluateAdmission` | Fails novelty/schema or violates policy | `Rejected` | Hub |
| `GateEvaluating` | `EvaluateAdmission` | Ambiguous / requires quorum or human gate | `Quarantined` | Hub |
| `GateEvaluating` | `EvaluateAdmission` | Consistent with active claims in vector neighborhood | `Admitted` | Hub |
| `GateEvaluating` | `EvaluateAdmission` | Contradicts an active `Admitted` / `ResolvedAdmitted` claim | `Conflicted` | Hub |
| `Quarantined` | `CorroborateOrApprove` | Authorized approver or quorum threshold met | `Admitted` | Hub |
| `Conflicted` | `ResolveConflict` | Authorized agent/owner supplies rationale & provenance | `ResolvedAdmitted` | Hub |
| `Admitted` / `ResolvedAdmitted` | `SupersedeByResolution` | New version explicitly references prior `MemoryId` | `Superseded` | Hub |

## 3. Formal Invariants (TLA+ Target for `PR-02`)

Every implementation PR touching `memory-core` or `hub-server` MUST preserve these four invariants:

1. **`NoPrivateLeakage`**: No record in `LocalPrivate` ever appears in `shared_<workspace_id>.sqlite` or any other agent's `shared_cache.sqlite` unless its owning agent explicitly issued a `ProposeShared` transition for that derived claim.
2. **`ProvenanceComplete`**: Every entry in `Admitted`, `Conflicted`, `ResolvedAdmitted`, or `Superseded` carries a non-empty, acyclic `provenance` chain tracing back to `(agentId, proposalId)` and any `parentMemoryIds`.
3. **`NoSilentOverwrite`**: Whenever an incoming proposal semantically contradicts an active shared entry, the prior entry is never overwritten in place; a `ConflictRecord` linking both entries is persisted and surfaced to workspace members.
4. **`IdempotentProposal`**: Re-submitting `(agentId, idempotencyKey)` after a network timeout returns the existing `ProposalId` and current state without creating duplicate shared entries or spurious conflicts.
