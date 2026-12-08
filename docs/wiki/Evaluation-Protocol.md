# Evaluation Protocol

Sibyl evaluates both **memory operations directly** and **end-to-end collaborative task outcomes** under reproducible configurations (`temperature=0`, fixed seeds, explicit token/latency logging).

## Track 1: Diagnostic Memory-Operation Probes

1. **Unauthorized Private Leakage Rate**: Probability that unproposed private facts leak across agents or users.
2. **Noise / Poisoned Memory Contamination Rate**: Fraction of injected false or premature claims mistakenly admitted into shared institutional state.
3. **Conflict Detection & Resolution Accuracy**: Precision/recall in flagging semantic contradictions as `Conflicted` and preserving provenance upon resolution.
4. **Multi-Turn Role Perspective Retention**: Resistance to role drift / homogenization under shared context injection.
5. **Sync Latency & Token Overhead**: Private p95 latency (target 0 network I/O), incremental delta sync latency, and per-turn token overhead.

## Track 2: Asymmetric-Info Collaborative Tasks

- **Mode 1 (Single-User × Multi-Agent)**: Multi-role investigation/review where each role holds partial private observations and distinct evaluation criteria.
- **Mode 2 (Multi-User × Multi-Agent)**: Cross-owner collaborative synthesis where each user's local agent holds private constraints, partial evidence, and potential stale/conflicting assumptions.

## Baselines & Ablations

| System Variant | Private Isolation | ACL Filtering | Admission Gate & Conflict FSM | Role Intrinsic Structuring |
| --- | --- | --- | --- | --- |
| `No-Share` | Yes | N/A | No | Yes |
| `Naive-Shared` | No (broadcast pool) | No | No | No |
| `ACL-Only` | Yes | Yes | No (direct write) | Partial |
| `Sibyl-Full` | Yes (Local-First) | Yes | Yes | Yes |

Ablations additionally toggle off **(a)** Admission conflict detection and **(b)** Role-intrinsic private memory structuring.
