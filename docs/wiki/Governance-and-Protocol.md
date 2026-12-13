# Governance and Protocol (`v0.2`)

## Two-Stage Formation & Promotion Timing

1. **Chat → Private**: Raw transcripts do not dump into `private.sqlite`. Only 4 whitelisted kinds (`role_note`, `observation`, `hypothesis`, `lesson`) enter via on-demand incremental `write_private` or coarse-boundary background `dream_local` (task/session end, idle timeout, batch threshold, or manual trigger).
2. **Private → Shared**: Triggered at task milestones (`propose_shared`), end-of-`dream_local` candidate screening (0–2 items), or explicit user publish. Source-based `local_only` hits trigger non-blocking `awaiting_custodian` suspension (Bell-LaPadula `No Write Down`).

## Non-Triple Write Gate & Deterministic Watchdog

- **Markdown + Minimal Metadata**: No rigid RDF triples and no high-similarity vector auto-rejection.
- **Out-of-Lock Slow Eval + `base_seq` Micro-Screen**: Lagging proposals scan only `(base_seq, latest_seq]` by `targetId` + local overlap to avoid false conflicts.
- **Objective Evidence & Circuit Breaker**: `human_decision > tool_verified > static_doc > bare_claim` (forbids LLM self-reported confidence); ping-pong rewrites trip an oscillation circuit breaker; credible disagreements enter `Conflicted`.
- **0-LLM Watchdog**: Emits SSE `conflict.stalled` on 1st timeout (agents act autonomously) and highlights for human arbitration on 2nd timeout.

## Delta-Event Sync & PlanFence

Hub emits ordered Delta Events (`INSERT`, `SUPERSEDE`, `CONFLICT`, `ARCHIVE`) by `seq` so `shared_cache.sqlite` immediately deactivates `Superseded` rows. Local drafts track `derived_from: [(sharedId, seq)]` and verify freshness in 1ms via `PlanFence` before acting.

See [`docs/architecture/governance-statechart.md`](../architecture/governance-statechart.md) for the full statechart and TLA+ invariants.
