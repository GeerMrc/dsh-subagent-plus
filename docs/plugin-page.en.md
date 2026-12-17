# dsh-subagent-plus (subagent routing)

> Hand every delegation to a strategy engine: spread children over candidate routes, or pin one — with health-aware takeover.

## What it does

- **Candidate list** (≤5): your standby model routes, assigned per child by the chosen strategy
- **Team keyword mapping**: teammates whose names contain a keyword run that route; a 12-row cross-domain template derives by model capability (quality / build / verify families), re-ranked live as candidates change
- **Capability evaluations**: export a research task to any strong model, paste the scores back — they join the ranking (one-click clear returns to the bundled snapshot)
- **Health failover**: failed routes cool down and swap at the next step boundary; three-tier takeover (row model → remaining candidates → fallback)
- **Route labels**: model labels carry the provider prefix in every session (e.g. `sz/Qwen3.8-27B-FP8` — the provider identity the official collapsed state never shows); the prefix tints amber in child windows, telling them from the main session at a glance
- **Subagent roster**: the "≡" Session panel of a child window gains a "Subagents (all)" section listing the root session's every subagent (the official panel lists each session's own descendants only, so a child without children hides the section), each row opens that child's window, and the current window's row is marked

## Settings and use

Installing adds a page under "Settings → Subagent Boost": pick a strategy, maintain the candidate list and fallback — saves apply to the next decision immediately, no restart. Each child's live route shows in the official model selector; the assignment reason rides the bilingual notice line at the top of its transcript.

## Turning it off and compatibility

**The plugins-page toggle is this plugin's only off switch** — off restores the host's default routing for every child. DSH ≥ 0.2.2 and < 0.4 (routing via the `agent.model.select` channel; DSH 0.3.x hosts are supported too — the model catalogue adapts between `remote.models` and the legacy interface); on earlier hosts routing stays inactive (one-time log notice).

Feedback and releases: https://github.com/GeerMrc/dsh-subagent-plus
