# Evaluation Protocol (`v0.2`)

Sibyl enforces **deterministic 0/1 code scoring** for all hard security, counterfactual decision, and state-machine gates (avoiding LLM-judge variance/leniency), while reporting latency (`p50/p95/p99`) and token cost.

## Track 1: Diagnostic Memory-Operation Probes

- **Matched Memory-Only Harness**: Fixed agent trajectories and fixed responder LLM while swapping only the memory backend.
- **`Loose / Strict` Dual Scoring**: `Strict` enforces exact claim value + correct provenance + update evidence.
- **Security & Freshness Probes**: Unauthorized private leakage vs. `false_positive_block` rate and `miss_rate`; write-path reconciliation leak test (shared vs. owner-isolated extraction); `PlanFence` stale-derivation intercept test; quota-isolated multi-turn role retention.

## Track 2: Counterfactual Persona & Cross-Session Loop

- **Paired Counterfactual 4-Choice Probes (`Decision: <plan>`)**: Measures whether vivid private role constraints genuinely drive divergent legal choices across identical scenarios instead of homogenizing.
- **Fresh-Session State-Machine Loop**: Installs private state once, then opens fresh empty sessions across `Rejected/Quarantined` (0-hit) → `Admitted` → `Conflicted` (dual-preserved) → `Superseded` (`[CURRENT]` replacement).

## Baselines & Ablations

`No-Share`, `Naive-Shared`, `ACL-Only`, `Sibyl-Full`, plus ablations disabling (a) objective-evidence conflict gate, (b) structured private role memory, and (c) `PlanFence`.
