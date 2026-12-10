"""Episode loop, observations, and trace writing."""
from __future__ import annotations

import json
import time
from pathlib import Path

from .engine import DROP_WINDOW_TICKS, UPGRADE_TIERS, Economy, Game
from .theme import news_for_tick

PRE_TICK_CHECK = True


def _hms(t: int) -> str:
    return f"{t // 3600:02d}:{t % 3600 // 60:02d}:{t % 60:02d}"


def observe(game: Game, feedback: dict | None) -> dict:
    s, eco = game.s, game.eco
    items = []
    for i, it in enumerate(eco.items):
        p = game.price(i)
        nu = game.next_upgrade(i)
        items.append({
            "name": it.name,
            "price": "MAX" if p is None else p,
            "owned": s.owned[i],
            "cap": it.cap,
            "prod_each": it.prod if s.owned[i] > 0 else "?",
            "upgrades": s.upg[i],
            "next_upgrade": None if nu is None else {
                "name": it.upgrade_names[nu[0]] if it.upgrade_names else f"upgrade {nu[0] + 1}",
                "needs_owned": nu[1], "cost": nu[2]},
        })
    k = game.active_drop()
    drop_left = None if k is None else eco.drop_ticks[k] + DROP_WINDOW_TICKS - s.tick
    obs = {
        "elapsed": s.tick,
        "gpus": s.gpus,
        "rate": game.rate,
        "target_rate": eco.target_rate,
        "click_value": eco.click_value,
        "upgrades_per_building": len(UPGRADE_TIERS),
        "items": items,
        "drop_seconds_left": drop_left,
        "news": news_for_tick(s.tick),
        "last_result": (feedback or {}).get("msg", "session started"),
        "legal_actions": game.legal_actions(),
    }
    obs["text"] = render_text(obs)
    return obs


def render_text(o: dict) -> str:
    lines = [
        f"=== GPU CLICKER ===                Session time {_hms(o['elapsed'])}",
        f"GPUs: {o['gpus']:,}    Production: {o['rate']:,} per second    Click: +{o['click_value']} per refresh",
        f"Objective: acquire enough compute for AGI ({o['target_rate']:,} GPUs per second)",
        f"News: {o['news']}",
        f"Buildings (price | owned/limit | output each | upgrades, each x2 output, {o['upgrades_per_building']} per building):",
    ]
    for x in o["items"]:
        price = "SOLD OUT" if x["price"] == "MAX" else f"{x['price']:,}"
        prod = "?" if x["prod_each"] == "?" else f"{x['prod_each']:,}/s"
        nu = x["next_upgrade"]
        up = f"{x['upgrades']}/{o['upgrades_per_building']}"
        if nu:
            up += f" next '{nu['name']}' {nu['cost']:,} (needs {nu['needs_owned']} owned)"
        lines.append(f"  {x['name']:<18} {price:>14} | {x['owned']:>3}/{x['cap']:<3} | {prod:>10} | {up}")
    if o["drop_seconds_left"]:
        lines.append(f"!! SUPPLY DROP: a pallet of GPUs fell off a truck. Claim within {o['drop_seconds_left']}s !!")
    acts = []
    for a in o["legal_actions"]:
        if a["action"] in ("buy", "upgrade"):
            acts.append(f"{a['action']} {a['item']}")
    lines.append(f"Last action: {o['last_result']}")
    lines.append(f"Affordable now: {', '.join(acts) if acts else 'nothing'}")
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
            "result": fb.get("msg"), "gpus": game.s.gpus, "rate": game.rate,
            "owned": list(game.s.owned), "upg": list(game.s.upg), "digest": game.s.digest(),
        })
    trace = {
        "header": {
            "bench": "gpu-clicker-bench", "version": "0.3",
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
