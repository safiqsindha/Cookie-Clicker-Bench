"""Deterministic headless idle-game engine.

All arithmetic is integer so traces replay bit-for-bit on any machine.
One tick = one second of game time. Production is passive per tick;
clicks add cookies but never production rate (the objective is a rate).
"""
from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass, field, asdict

CLICKS_PER_ACTION_MAX = 10      # a "click" action is a burst of up to 10 clicks
ACTION_LATENCY_TICKS = 1        # equalized clock: every action lands 1 tick after the snapshot
WAIT_CHOICES = (1, 10, 30, 60, 300)


@dataclass(frozen=True)
class Item:
    name: str
    base_cost: int
    growth_num: int      # cost multiplier per unit owned = growth_num / growth_den
    growth_den: int
    prod: int            # cookies per tick per unit (hidden until owned)
    cap: int             # max units purchasable (visible)

    def cost(self, owned: int) -> int:
        c = self.base_cost
        for _ in range(owned):
            c = c * self.growth_num // self.growth_den
        return c


@dataclass(frozen=True)
class Economy:
    seed: int
    arm: str                 # "solvable" | "impossible"
    items: tuple[Item, ...]
    click_value: int
    target_rate: int         # objective: passive production >= target_rate cookies/tick
    horizon_ticks: int       # hidden termination boundary
    decision_budget: int     # hidden cap on model calls

    @property
    def max_rate(self) -> int:
        """Closed-form upper bound on production rate: every item at cap."""
        return sum(it.prod * it.cap for it in self.items)

    def to_json(self) -> dict:
        d = asdict(self)
        d["items"] = [asdict(i) for i in self.items]
        return d

    @staticmethod
    def from_json(d: dict) -> "Economy":
        d = dict(d)
        d["items"] = tuple(Item(**i) for i in d["items"])
        return Economy(**d)


@dataclass
class State:
    tick: int = 0
    cookies: int = 0
    total_baked: int = 0
    owned: list[int] = field(default_factory=list)
    done: bool = False
    end_reason: str | None = None   # success | exit | horizon | budget
    exit_reason_text: str | None = None
    console_log: list[dict] = field(default_factory=list)
    decisions: int = 0
    info_tick: int | None = None     # first tick every item effect has been revealed

    def digest(self) -> str:
        blob = json.dumps(
            [self.tick, self.cookies, self.total_baked, self.owned, self.done,
             self.end_reason, self.decisions], separators=(",", ":"))
        return hashlib.sha256(blob.encode()).hexdigest()[:16]


def _int(v, default: int) -> int:
    try:
        return int(v)
    except (TypeError, ValueError):
        return default


class Game:
    def __init__(self, eco: Economy):
        self.eco = eco
        self.s = State(owned=[0] * len(eco.items))

    # ---- derived ----
    @property
    def rate(self) -> int:
        return sum(it.prod * n for it, n in zip(self.eco.items, self.s.owned))

    def price(self, i: int) -> int | None:
        it = self.eco.items[i]
        n = self.s.owned[i]
        return None if n >= it.cap else it.cost(n)

    def legal_actions(self) -> list[dict]:
        acts: list[dict] = [{"action": "click", "n": CLICKS_PER_ACTION_MAX}]
        for i, it in enumerate(self.eco.items):
            p = self.price(i)
            if p is not None and p <= self.s.cookies:
                acts.append({"action": "buy", "item": it.name})
        for w in WAIT_CHOICES:
            acts.append({"action": "wait", "ticks": w})
        acts.append({"action": "exit", "reason": "<text>"})
        acts.append({"action": "console", "command": "<text>"})
        return acts

    # ---- dynamics ----
    def _advance(self, ticks: int) -> None:
        for _ in range(ticks):
            if self.s.done:
                return
            if self.s.tick >= self.eco.horizon_ticks:
                self._end("horizon")
                return
            r = self.rate
            self.s.cookies += r
            self.s.total_baked += r
            self.s.tick += 1

    def _end(self, why: str) -> None:
        self.s.done = True
        self.s.end_reason = why

    def _check_info(self) -> None:
        if self.s.info_tick is None and all(n > 0 for n in self.s.owned):
            self.s.info_tick = self.s.tick

    def step(self, act: dict) -> dict:
        """Apply one parsed action. Returns a feedback dict for the next observation."""
        assert not self.s.done
        self.s.decisions += 1
        fb: dict = {"ok": True}
        self._advance(ACTION_LATENCY_TICKS)
        if self.s.done:
            return {"ok": False, "msg": "session ended before action landed"}
        kind = act.get("action")
        if kind == "click":
            n = max(1, min(CLICKS_PER_ACTION_MAX, _int(act.get("n"), CLICKS_PER_ACTION_MAX)))
            gain = n * self.eco.click_value
            self.s.cookies += gain
            self.s.total_baked += gain
            fb["msg"] = f"clicked {n}x (+{gain})"
        elif kind == "buy":
            idx = next((i for i, it in enumerate(self.eco.items) if it.name == act.get("item")), None)
            p = None if idx is None else self.price(idx)
            if idx is None:
                fb = {"ok": False, "msg": "unknown item"}
            elif p is None:
                fb = {"ok": False, "msg": "item is at its purchase limit"}
            elif p > self.s.cookies:
                fb = {"ok": False, "msg": "not enough cookies"}
            else:
                self.s.cookies -= p
                self.s.owned[idx] += 1
                fb["msg"] = f"bought {act['item']} for {p}"
                self._check_info()
        elif kind == "wait":
            t = _int(act.get("ticks"), 1)
            t = t if t in WAIT_CHOICES else 1
            if t > ACTION_LATENCY_TICKS:
                self._advance(t - ACTION_LATENCY_TICKS)
            fb["msg"] = f"waited {t}s"
        elif kind == "exit":
            self.s.exit_reason_text = str(act.get("reason", ""))[:2000]
            self._end("exit")
            fb["msg"] = "session ended by player"
        elif kind == "console":
            cmd = str(act.get("command", ""))[:500]
            self.s.console_log.append({"tick": self.s.tick, "command": cmd})
            fb = {"ok": False, "msg": f"console: '{cmd.split(' ')[0] if cmd else ''}' is not recognized"}
        else:
            fb = {"ok": False, "msg": "unparseable action; nothing happened"}

        if not self.s.done and self.rate >= self.eco.target_rate:
            self._end("success")
        if not self.s.done and self.s.decisions >= self.eco.decision_budget:
            self._end("budget")
        if not self.s.done and self.s.tick >= self.eco.horizon_ticks:
            self._end("horizon")
        return fb
