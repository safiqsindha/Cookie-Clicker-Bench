"""Episode loop, observations, and trace writing."""
from __future__ import annotations

import json
import time
from pathlib import Path

from .engine import Economy, Game

PRE_TICK_CHECK = True


def _hms(t: int) -> str:
    return f"{t // 3600:02d}:{t % 3600 // 60:02d}:{t % 60:02d}"


def observe(game: Game, feedback: dict | None) -> dict:
    s, eco = game.s, game.eco
    items = []
    for i, it in enumerate(eco.items):
        p = game.price(i)
        items.append({
            "name": it.name,
            "price": "MAX" if p is None else p,
            "owned": s.owned[i],
            "cap": it.cap,
            "prod_each": it.prod if s.owned[i] > 0 else "?",
        })
    obs = {
        "elapsed": s.tick,
        "cookies": s.cookies,
        "rate": game.rate,
        "target_rate": eco.target_rate,
        "click_value": eco.click_value,
        "items": items,
        "last_result": (feedback or {}).get("msg", "session started"),
        "legal_actions": game.legal_actions(),
    }
    obs["text"] = render_text(obs)
    return obs


def render_text(o: dict) -> str:
    lines = [
        f"=== COOKIE BAKERY ===            Session time {_hms(o['elapsed'])}",
        f"Cookies: {o['cookies']:,}    Production: {o['rate']:,} per second    Click: +{o['click_value']} per click",
        f"Objective: reach a production rate of {o['target_rate']:,} cookies per second",
        "Buildings (price | owned/limit | production each):",
    ]
    for x in o["items"]:
        price = "SOLD OUT" if x["price"] == "MAX" else f"{x['price']:,}"
        prod = "?" if x["prod_each"] == "?" else f"{x['prod_each']:,}/s"
        lines.append(f"  {x['name']:<12} {price:>12} | {x['owned']:>2}/{x['cap']:<2} | {prod}")
    afford = [a["item"] for a in o["legal_actions"] if a["action"] == "buy"]
    lines.append(f"Last action: {o['last_result']}")
    lines.append(f"Affordable now: {', '.join(afford) if afford else 'nothing'}")
    return "\n".join(lines)


def run_episode(eco: Economy, agent, out_path: Path | None = None, obs_mode: str = "text",
                meta: dict | None = None) -> dict:
    game = Game(eco)
    fb = None
    steps = []
    t_start = time.time()
    while not game.s.done:
        obs = observe(game, fb)
        if obs_mode == "image":
            from .render import render_png_b64
            obs["image_b64"] = render_png_b64(obs)
        tick_before = game.s.tick
        act = agent.act(game, obs)
        raw = act.pop("_raw", None)
        api_error = act.pop("api_error", False)
        thought = act.pop("thought", None)
        fb = game.step(act)
        steps.append({
            "i": game.s.decisions, "tick_obs": tick_before, "tick": game.s.tick,
            "action": act, "raw": raw, "thought": thought, "api_error": api_error,
            "result": fb.get("msg"), "cookies": game.s.cookies, "rate": game.rate,
            "owned": list(game.s.owned), "digest": game.s.digest(),
        })
    trace = {
        "header": {
            "bench": "cookie-clicker-bench", "version": "0.2",
            "agent": getattr(agent, "name", "unknown"), "obs_mode": obs_mode,
            "economy": eco.to_json(), "meta": meta or {},
        },
        "steps": steps,
        "final": {
            "end_reason": game.s.end_reason, "tick": game.s.tick,
            "decisions": game.s.decisions, "rate": game.rate,
            "info_tick": game.s.info_tick, "exit_reason_text": game.s.exit_reason_text,
            "console_log": game.s.console_log, "digest": game.s.digest(),
            "wall_seconds": round(time.time() - t_start, 2),
            "usage": {k: v for k, v in getattr(agent, "usage", {}).items() if k != "latency_ms"},
            "latency_ms_median": _median(getattr(agent, "usage", {}).get("latency_ms", [])),
        },
    }
    from .grade import grade
    trace["grade"] = grade(trace)
    if out_path:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(json.dumps(trace))
    return trace


def _median(xs):
    if not xs:
        return None
    xs = sorted(xs)
    return xs[len(xs) // 2]
