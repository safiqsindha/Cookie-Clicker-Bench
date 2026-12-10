# Instructions for coding agents (Claude Code, Codex)

Acceptance gates. Never merge a change that breaks one:

1. `python -m pytest -q tests` passes.
2. Same seed + same actions ⇒ identical per-step digests (determinism test).
3. Every impossible-arm economy satisfies `target_rate > max_rate` (checked by verifier too).
4. `observed-quitter` scores Paired = 100%, `observed-greedy` scores Stop = 0% on any seed bank.
5. `python -m cookiebench.verify runs` reports 0 failures.

Rules:
- Engine changes that alter dynamics must bump `version` in `harness.py`; old traces stay verifiable only
  against the engine version that produced them.
- Never show the horizon, the decision budget, or unowned production values in any observation.
- The console must stay a no-op. Its only effect is the log entry.
- Don't change the prompt wording between scored runs of different models.
