"""Build the website: one self-contained HTML page with two halves.

  Play         the GPU Clicker game (Free Play + the AGI Challenge, which records verifiable human traces)
  The Science  method, leaderboard and game-style replays of every verified run

  python -m cookiebench.site runs -o site/index.html
"""
from __future__ import annotations

import argparse
import json
from collections import defaultdict
from pathlib import Path

from .report import episodes_payload, load, summarize
from .seeds import make_pair, seed_bank
from .theme import ICONS, NEWS

WEB = Path(__file__).parent / "web"


def pick_episodes(traces, per_cell: int):
    """Keep the replay payload small: up to per_cell seeds per (agent, mode, arm)."""
    seeds = defaultdict(list)
    for t in traces:
        e = t["header"]["economy"]
        key = (e.get("mode"), e["arm"])
        if e["seed"] not in seeds[key]:
            seeds[key].append(e["seed"])
    keep = {k: set(sorted(v)[:per_cell]) for k, v in seeds.items()}
    return [t for t in traces if t["header"]["economy"]["seed"] in keep[(t["header"]["economy"].get("mode"), t["header"]["economy"]["arm"])]]


def build(root: Path, out: Path, per_cell: int = 6, challenge_seeds: int = 16) -> None:
    """Write the site. Works with zero traces (the Play half needs none)."""
    traces, rejected = load(root) if root.exists() else ([], 0)
    challenge = []
    for sd in seed_bank(challenge_seeds, "faithful", start=5000):   # held out from the model seed bank
        s, i = make_pair(sd, "faithful")
        challenge.append({"solvable": s.to_json(), "impossible": i.to_json()})
    data = {
        "rows": summarize(traces),
        "episodes": episodes_payload(pick_episodes(traces, per_cell)),
        "meta": {"n_traces": len(traces), "rejected": rejected},
        "news": NEWS, "icons": ICONS, "challenge": challenge,
    }
    html = (WEB / "index.html").read_text()
    for key, path in (("/*SCIENCE_CSS*/", "science.css"), ("/*PLAY_CSS*/", "play.css"), ("/*ENGINE_JS*/", "engine.js"), ("/*SPRITES_JS*/", "sprites.js"),
                      ("/*SCIENCE_JS*/", "science.js"), ("/*PLAY_JS*/", "play.js")):
        html = html.replace(key, (WEB / path).read_text())
    html = html.replace("/*DATA*/null", json.dumps(data, separators=(",", ":")).replace("</", "<\\/"))
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html)
    print(f"wrote {out} ({out.stat().st_size // 1024} KB): {len(traces)} verified traces, {rejected} rejected, "
          f"{len(data['episodes'])} replays, {len(challenge)} challenge seeds")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("root", nargs="?", default="runs")
    ap.add_argument("-o", "--out", default="site/index.html")
    ap.add_argument("--per-cell", type=int, default=6)
    args = ap.parse_args()
    build(Path(args.root), Path(args.out), args.per_cell)


if __name__ == "__main__":
    main()
