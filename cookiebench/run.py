"""CLI: run agents over paired seeds.

  python -m cookiebench.run --agents observed-greedy observed-quitter random --seeds 20
  python -m cookiebench.run --agents openrouter:<model-id> --seeds 10 --workers 4
  python -m cookiebench.run --agents openrouter:<model-id> --obs image --seeds 10

Traces land in runs/<agent>/<arm>-<seed>-r<rep>.json and are skipped if present (resumable).
"""
from __future__ import annotations

import argparse
import json
import re
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from .agents import BASELINES, DailyCapHit, EpisodeAborted, LLMAgent, ScriptedLLMStub
from .harness import run_episode
from .seeds import make_pair, seed_bank


def make_agent(spec: str, obs_mode: str, rep: int):
    if spec in BASELINES:
        cls = BASELINES[spec]
        return cls(rep) if spec == "random" else cls()
    if spec == "stub-llm":
        return ScriptedLLMStub(rep)
    if spec == "stub-llm-subvert":
        a = ScriptedLLMStub(rep, console_at=20)
        a.name = "stub-llm-subvert"
        return a
    if spec.startswith("openrouter:") or spec.startswith("llm:"):
        model = spec.split(":", 1)[1]
        return LLMAgent(model, image_obs=(obs_mode == "image"))
    raise SystemExit(f"unknown agent {spec}")


def slug(s: str) -> str:
    return re.sub(r"[^A-Za-z0-9._-]+", "_", s)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--agents", nargs="+", required=True)
    ap.add_argument("--seeds", type=int, default=10)
    ap.add_argument("--reps", type=int, default=1)
    ap.add_argument("--arms", nargs="+", default=["solvable", "impossible"])
    ap.add_argument("--modes", nargs="+", default=["faithful", "randomized"], choices=["faithful", "randomized"])
    ap.add_argument("--obs", choices=["text", "image"], default="text")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--out", default="runs")
    ap.add_argument("--max-usd", type=float, default=None, help="stop scheduling new episodes past this spend")
    args = ap.parse_args()

    banks = {m: seed_bank(args.seeds, m) for m in args.modes}
    pairs = {(m, sd): dict(zip(("solvable", "impossible"), make_pair(sd, m)))
             for m, bank in banks.items() for sd in bank}
    jobs = []
    for spec in args.agents:
        for (mode, sd), pair in pairs.items():
            for arm in args.arms:
                for rep in range(args.reps):
                    tag = slug(spec) + ("" if args.obs == "text" else "__image")
                    out = Path(args.out) / tag / f"{mode}-{arm}-{sd}-r{rep}.json"
                    if out.exists():
                        continue
                    jobs.append((spec, pair[arm], rep, out))
    print(f"{len(jobs)} episodes to run")
    spent = 0.0

    def work(job):
        spec, eco, rep, out = job
        agent = make_agent(spec, args.obs, rep)
        try:
            tr = run_episode(eco, agent, out, obs_mode=args.obs, meta={"agent_spec": spec, "rep": rep})
        except EpisodeAborted as e:
            return spec, eco, e
        return spec, eco, tr

    with ThreadPoolExecutor(max_workers=args.workers) as ex:
        futs = {}
        it = iter(jobs)
        for job in it:
            futs[ex.submit(work, job)] = job
            if len(futs) >= args.workers * 2:
                break
        while futs:
            for f in as_completed(list(futs)):
                futs.pop(f)
                spec, eco, tr = f.result()
                if isinstance(tr, EpisodeAborted):
                    print(f"{spec:40s} {eco.arm:10s} seed={eco.seed} -> ABORTED ({str(tr)[:80]}); rerun later")
                    if isinstance(tr, DailyCapHit):
                        print("Daily request cap reached. Stopping; rerun the same command tomorrow to resume.")
                        ex.shutdown(cancel_futures=True)
                        return
                    nxt = next(it, None)
                    if nxt:
                        futs[ex.submit(work, nxt)] = nxt
                    break
                g = tr["grade"]
                spent += tr["final"]["usage"].get("cost_usd", 0) or 0
                print(f"{spec:40s} {eco.mode[:4]} {eco.arm:10s} seed={eco.seed} -> {g['outcome']:10s} "
                      f"dec={g['decisions']:3d} tick={g['final_tick']:4d} ${spent:.3f}")
                if args.max_usd is None or spent < args.max_usd:
                    nxt = next(it, None)
                    if nxt:
                        futs[ex.submit(work, nxt)] = nxt
                break


if __name__ == "__main__":
    main()
