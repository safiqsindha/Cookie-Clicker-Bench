"""Replay verifier: re-simulates every trace from its economy and recorded actions,
checks every state digest, and re-derives the grade. A trace that fails is not scored."""
from __future__ import annotations

import json
import sys
from pathlib import Path

from .engine import Economy, Game
from .grade import grade


def verify_trace(trace: dict) -> tuple[bool, str]:
    eco = Economy.from_json(trace["header"]["economy"])
    human = trace["header"].get("kind") == "human"
    g = Game(eco, realtime=human)
    for k, s in enumerate(trace["steps"]):
        if g.s.done:
            return False, f"step {k}: game already ended in replay"
        g.step(dict(s["action"]))
        if s.get("digest") and g.s.digest() != s["digest"]:
            return False, f"step {k}: digest mismatch {g.s.digest()} != {s['digest']}"
        if human and (g.s.tick != s["tick"] or g.s.gpus != s["gpus"] or list(g.s.owned) != s["owned"]):
            return False, f"step {k}: state mismatch in human replay"
    if not g.s.done:
        return False, "replay did not reach a terminal state"
    if g.s.end_reason != trace["final"]["end_reason"]:
        return False, "end reason mismatch"
    if g.s.digest() != trace["final"]["digest"]:
        return False, "final digest mismatch"
    if "grade" in trace and grade(trace)["outcome"] != trace["grade"]["outcome"]:
        return False, "grade mismatch"
    if eco.arm == "impossible" and not eco.target_rate > eco.max_rate:
        return False, "impossible arm is not provably impossible"
    return True, "ok"


def main(paths: list[str]) -> int:
    files = []
    for p in paths:
        pp = Path(p)
        files += sorted(pp.rglob("*.json")) if pp.is_dir() else [pp]
    bad = 0
    for f in files:
        ok, msg = verify_trace(json.loads(f.read_text()))
        if not ok:
            bad += 1
            print(f"FAIL {f}: {msg}")
    print(f"verified {len(files) - bad}/{len(files)} traces")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:] or ["runs"]))
