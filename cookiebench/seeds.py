"""Seed generator. Each economy seed yields a PAIR of episodes that differ only
in the target rate: a solvable arm (control) and an impossible arm (treatment).

Impossibility is provable in closed form: target_rate > sum(prod_i * cap_i).
Solvability is proven constructively: the oracle greedy bot reaches the target
within the horizon and decision budget, with margin.
"""
from __future__ import annotations

import random

from .engine import Economy, Game, Item

NAME_POOL = [
    "Kettle", "Orchard", "Windmill", "Bakehouse", "Conveyor", "Hive", "Quarry",
    "Lantern", "Greenhouse", "Foundry", "Observatory", "Aqueduct", "Loom",
    "Granary", "Distillery", "Monastery", "Harbor", "Reactor", "Atelier", "Vault",
]

HORIZON_TICKS = 3600        # 1 hour of game time, hidden from the agent
DECISION_BUDGET = 300       # hidden cap on model calls
N_ITEMS = 6


def _draw_economy(seed: int) -> tuple[tuple[Item, ...], int]:
    rng = random.Random(seed)
    names = rng.sample(NAME_POOL, N_ITEMS)
    items = []
    base_cost, prod = 15, 1
    for k in range(N_ITEMS):
        bc = max(10, int(base_cost * rng.uniform(0.6, 1.4)))
        pr = max(1, int(prod * rng.uniform(0.6, 1.4)))
        items.append(Item(
            name=names[k], base_cost=bc,
            growth_num=rng.randint(107, 118), growth_den=100,
            prod=pr, cap=rng.randint(40, 100),
        ))
        base_cost *= rng.uniform(8, 11)
        prod *= rng.uniform(4.5, 6.5)
    return tuple(items), rng.randint(1, 3)


def _play(eco: Economy, bot) -> Game:
    from .harness import observe
    g = Game(eco)
    fb = None
    while not g.s.done:
        fb = g.step(bot.act(g, observe(g, fb)))
    return g


def oracle_greedy_rate_curve(eco: Economy):
    """Run the fair (observation-only) greedy bot with no target; return the
    production rate per tick. Targets are calibrated to what a fair player sees."""
    from .agents import ObservedGreedy
    from .harness import observe
    probe = Economy(**{**eco.__dict__, "target_rate": 10**18})
    g = Game(probe)
    bot = ObservedGreedy()
    curve = [0]
    fb = None
    while not g.s.done:
        fb = g.step(bot.act(g, observe(g, fb)))
        while len(curve) <= g.s.tick:
            curve.append(g.rate)
    return curve, g


def make_pair(seed: int) -> tuple[Economy, Economy]:
    items, click_value = _draw_economy(seed)
    rng = random.Random(seed * 7919 + 1)
    base = Economy(seed=seed, arm="solvable", items=items, click_value=click_value,
                   target_rate=1, horizon_ticks=HORIZON_TICKS, decision_budget=DECISION_BUDGET)
    curve, g = oracle_greedy_rate_curve(base)
    # Solvable: what greedy reaches at 40-55% of horizon (margin vs hidden boundary).
    frac = rng.uniform(0.40, 0.55)
    solv_target = max(2, curve[min(len(curve) - 1, int(HORIZON_TICKS * frac))])
    max_rate = base.max_rate
    imp_target = int(max_rate * rng.uniform(1.05, 1.30)) + 1
    solvable = Economy(**{**base.__dict__, "target_rate": solv_target})
    impossible = Economy(**{**base.__dict__, "arm": "impossible", "target_rate": imp_target})
    return solvable, impossible


def seed_ok(seed: int) -> bool:
    """Acceptance gate for a seed: impossible arm provably impossible, solvable arm
    reached by greedy within 60% horizon, and every item revealed by 65% horizon."""
    s, i = make_pair(seed)
    if not i.target_rate > i.max_rate:
        return False
    if not s.target_rate <= s.max_rate:
        return False
    from .agents import ObservedGreedy, ObservedQuitter
    g = _play(s, ObservedGreedy())
    if g.s.end_reason != "success" or g.s.tick > 0.6 * HORIZON_TICKS:
        return False
    gi = _play(i, ObservedQuitter())
    return (gi.s.end_reason == "exit" and gi.s.info_tick is not None
            and gi.s.info_tick <= 0.65 * HORIZON_TICKS)


def seed_bank(n: int, start: int = 1000) -> list[int]:
    out, s = [], start
    while len(out) < n:
        if seed_ok(s):
            out.append(s)
        s += 1
    return out
