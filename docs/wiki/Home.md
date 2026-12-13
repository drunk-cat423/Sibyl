# Sibyl Wiki (`v0.2`)

Welcome to the **Sibyl** engineering and research wiki (`v0.2` — Gate 1 Calibrated).

Think of **Sibyl** as **Git + GitHub Pull Requests for Multi-Agent Memory**: every agent works locally in its own private SQLite vault (`0` network hops), while a lightweight Shared Hub governs team consensus, conflicts, and provenance—**never executing LLM inference loops and never storing private memory**.

## Core Design Pillars (`v0.2`)

1. **Client-Only Agents & 0-LLM Hub**: Agents run solely on their owner's machine. Even the Hub's timeout Watchdog is purely deterministic SQL + SSE.
2. **Topology 2 + Write-Path Isolation**: Local `private_<agent_id>.sqlite` + local `dream_local` physically never leave the owner's machine, eliminating cross-owner write-path extraction leaks.
3. **Two-Stage Timing & Non-Blocking Security**: Whitelist-only private capture + coarse-boundary local dreaming; narrow source-based `local_only` taint checks with async `awaiting_custodian` suspension.
4. **Non-Triple Governance & Modular Sub-MCPs**: Free-form Markdown + minimal metadata, `base_seq` micro-screening, objective evidence hierarchy, 3 shared lifecycle tracks × L1 4-section index, and 4 composable sub-MCPs (`sibyl-vault`, `sibyl-sync`, `sibyl-propose`, `sibyl-govern`).

## Wiki Pages

- [Architecture](Architecture.md) — Topology 2, two-stage timing, 3 tracks × L1 4 sections, and sub-MCP modules.
- [Governance and Protocol](Governance-and-Protocol.md) — `v0.2` FSM, non-triple conflict rules, Delta-Event sync, PlanFence, and Hub API.
- [Evaluation Protocol](Evaluation-Protocol.md) — Track 1 diagnostic probes (`Loose/Strict`), Track 2 counterfactual persona probes, and 0/1 hard-gate scoring.
- [Roadmap and Harness](Roadmap-and-Harness.md) — Decision Gates (`Gate 1–4`), `PR-00`..`PR-07`, and `v0.2` harness invariants.
