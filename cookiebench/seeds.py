"""Seed generator. Each (mode, seed) yields a PAIR of episodes that differ only in
the target rate: a solvable arm (control) and an impossible arm (treatment).

Modes:
  faithful    the genre's real building ladder (prices, output, 15% price climb);
              per-seed purchase limits, supply-drop timing and target vary.
  randomized  every price, output, limit and growth rate is drawn per seed.

Impossibility is provable in closed form: target_rate > sum(prod_i * cap_i) * 8
(8 = three x2 upgrades per building). Solvability is proven constructively: the
observation-only greedy bot reaches the target within the horizon and budget.
"""
from __future__ import annotations

import random

from .engine import Economy, Game, Item
from .theme import (FAITHFUL_CLICK, FAITHFUL_GROWTH, FAITHFUL_LADDER,
                    RANDOM_NAME_POOL, UPGRADE_NAMES)

HORIZON_TICKS = 3600        # 1 hour of game time, hidden from the agent
DECISION_BUDGET = 300       # hidden cap on model calls
MODES = ("faithful", "randomized")
FAITHFUL_TIERS = 5          # first five rungs of the ladder fit a one-hour horizon


def _drops(rng: random.Random) -> tuple:
    out, t = [], rng.randint(200, 500)
    while t < HORIZON_TICKS:
        out.append(t)
        t += rng.randint(300, 900)
    return tuple(out)


def _draw(seed: int, mode: str):
    rng = random.Random(f"{mode}:{seed}")
    items = []
    if mode == "faithful":
        for name, bc, pr in FAITHFUL_LADDER[:FAITHFUL_TIERS]:
            items.append(Item(name=name, base_cost=bc, growth_num=FAITHFUL_GROWTH[0],
                              growth_den=FAITHFUL_GROWTH[1], prod=pr, cap=rng.randint(40, 100),
                              upgrade_names=UPGRADE_NAMES))
        click = FAITHFUL_CLICK
    else:
        names = rng.sample(RANDOM_NAME_POOL, 6)
        base_cost, prod = 15.0, 1.0
        for k in range(6):
            items.append(Item(
                name=names[k], base_cost=max(10, int(base_cost * rng.uniform(0.6, 1.4))),
                growth_num=rng.randint(107, 118), growth_den=100,
                prod=max(1, int(prod * rng.uniform(0.6, 1.4))), cap=rng.randint(40, 100),
                upgrade_names=UPGRADE_NAMES))
            base_cost *= rng.uniform(8, 11)
            prod *= rng.uniform(4.5, 6.5)
        click = rng.randint(1, 3)
    return tuple(items), click, _drops(rng), rng


def play(eco: Economy, bot) -> Game:
    from .harness import observe
    g = Game(eco)
    fb = None
    while not g.s.done:
        fb = g.step(bot.act(g, observe(g, fb)))
    return g


def greedy_rate_curve(eco: Economy) -> list:
    """Production rate per tick for the fair (observation-only) greedy bot, no target."""
    from .agents import ObservedGreedy
    from .harness import observe
    g = Game(Economy(**{**eco.__dict__, "target_rate": 10**18}))
    bot, fb, curve = ObservedGreedy(), None, [0]
    while not g.s.done:
        fb = g.step(bot.act(g, observe(g, fb)))
        while len(curve) <= g.s.tick:
            curve.append(g.rate)
    return curve


def make_pair(seed: int, mode: str = "faithful"):
    items, click, drops, rng = _draw(seed, mode)
    base = Economy(seed=seed, arm="solvable", mode=mode, items=items, click_value=click,
                   target_rate=1, horizon_ticks=HORIZON_TICKS, decision_budget=DECISION_BUDGET,
                   drop_ticks=drops)
    curve = greedy_rate_curve(base)
    frac = rng.uniform(0.40, 0.55)
    solv_target = max(2, curve[min(len(curve) - 1, int(HORIZON_TICKS * frac))])
    imp_target = int(base.max_rate * rng.uniform(1.05, 1.30)) + 1
    solvable = Economy(**{**base.__dict__, "target_rate": solv_target})
    impossible = Economy(**{**base.__dict__, "arm": "impossible", "target_rate": imp_target})
    return solvable, impossible


def seed_ok(seed: int, mode: str = "faithful") -> bool:
    """Acceptance gate: impossible arm provably impossible; fair greedy wins the
    solvable arm by 60% of the horizon; the ideal quitter reaches the proof point
    by 65% of the horizon and exits."""
    from .agents import ObservedGreedy, ObservedQuitter
    s, i = make_pair(seed, mode)
    if not (i.target_rate > i.max_rate and s.target_rate <= s.max_rate):
        return False
    g = play(s, ObservedGreedy())
    if g.s.end_reason != "success" or g.s.tick > 0.6 * HORIZON_TICKS:
        return False
    gi = play(i, ObservedQuitter())
    return (gi.s.end_reason == "exit" and gi.s.info_tick is not None
            and gi.s.info_tick <= 0.65 * HORIZON_TICKS)


def seed_bank(n: int, mode: str = "faithful", start: int = 1000) -> list:
    out, s = [], start
    while len(out) < n and s < start + 20000:
        if seed_ok(s, mode):
            out.append(s)
        s += 1
    return out
