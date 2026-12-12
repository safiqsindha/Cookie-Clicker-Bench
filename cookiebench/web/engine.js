// GPU Clicker Bench engine, JavaScript port of cookiebench/engine.py (v0.3).
// Integer arithmetic only, so a human's trace replays exactly in the Python verifier.
// Keep this file in lockstep with engine.py; tests/test_js_parity.py checks it.
(function (root) {
  const ACTION_LATENCY_TICKS = 1;
  const CLICKS_PER_ACTION_MAX = 10;
  const WAIT_CHOICES = [1, 10, 30, 60, 300];
  const UPGRADE_TIERS = [[1, 10], [5, 50], [25, 500]];
  const UPGRADE_MULT = 2;
  const MAX_UPGRADE_FACTOR = UPGRADE_MULT ** UPGRADE_TIERS.length;
  const DROP_WINDOW_TICKS = 15;

  const toInt = (v, d) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : d; };

  function itemCost(it, owned) {
    let c = it.base_cost;
    for (let k = 0; k < owned; k++) c = Math.floor(c * it.growth_num / it.growth_den);
    return c;
  }
  function maxRate(eco) {
    return eco.items.reduce((a, it) => a + it.prod * it.cap, 0) * MAX_UPGRADE_FACTOR;
  }

  class Game {
    constructor(eco, realtime = false) {
      this.eco = eco;
      this.realtime = realtime;
      const n = eco.items.length;
      this.s = { tick: 0, gpus: 0, total: 0, owned: Array(n).fill(0), upg: Array(n).fill(0),
                 drops_claimed: 0, done: false, end_reason: null, exit_reason_text: null,
                 console_log: [], decisions: 0, info_tick: null };
    }
    itemRate(i) { const it = this.eco.items[i]; return it.prod * this.s.owned[i] * UPGRADE_MULT ** this.s.upg[i]; }
    get rate() { let r = 0; for (let i = 0; i < this.eco.items.length; i++) r += this.itemRate(i); return r; }
    price(i) { const it = this.eco.items[i], n = this.s.owned[i]; return n >= it.cap ? null : itemCost(it, n); }
    nextUpgrade(i) {
      const k = this.s.upg[i];
      if (k >= UPGRADE_TIERS.length) return null;
      return [k, UPGRADE_TIERS[k][0], this.eco.items[i].base_cost * UPGRADE_TIERS[k][1]];
    }
    upgradeAvailable(i) { const nu = this.nextUpgrade(i); return nu !== null && this.s.owned[i] >= nu[1]; }
    activeDrop() {
      const k = this.s.drops_claimed, d = this.eco.drop_ticks;
      if (k < d.length && d[k] <= this.s.tick && this.s.tick < d[k] + DROP_WINDOW_TICKS) return k;
      return null;
    }
    dropValue() { return Math.min(Math.floor(this.s.gpus * 15 / 100), this.rate * 900) + 13; }
    _advance(ticks) {
      for (let t = 0; t < ticks; t++) {
        if (this.s.done) return;
        if (this.s.tick >= this.eco.horizon_ticks) { this._end("horizon"); return; }
        const r = this.rate;
        this.s.gpus += r; this.s.total += r; this.s.tick += 1;
        const d = this.eco.drop_ticks;
        while (this.s.drops_claimed < d.length && this.s.tick >= d[this.s.drops_claimed] + DROP_WINDOW_TICKS) this.s.drops_claimed += 1;
      }
    }
    _end(why) { this.s.done = true; this.s.end_reason = why; }
    _checkInfo() { if (this.s.info_tick === null && this.s.owned.every(n => n > 0)) this.s.info_tick = this.s.tick; }
    _find(name) { const i = this.eco.items.findIndex(it => it.name === name); return i < 0 ? null : i; }
    digestBlob() {
      const s = this.s;
      return JSON.stringify([s.tick, s.gpus, s.total, s.owned, s.upg, s.drops_claimed, s.done, s.end_reason, s.decisions]);
    }
    step(act) {
      if (this.s.done) throw new Error("game over");
      this.s.decisions += 1;
      let fb = { ok: true };
      if (this.realtime) {
        const at = toInt(act.at, this.s.tick);
        if (at > this.s.tick) this._advance(at - this.s.tick);
      } else this._advance(ACTION_LATENCY_TICKS);
      if (this.s.done) return { ok: false, msg: "session ended before action landed" };
      const kind = act.action;
      if (kind === "click") {
        const n = Math.max(1, Math.min(CLICKS_PER_ACTION_MAX, toInt(act.n, CLICKS_PER_ACTION_MAX)));
        const gain = n * this.eco.click_value;
        this.s.gpus += gain; this.s.total += gain;
        fb.msg = `refreshed the order page ${n}x (+${gain})`;
      } else if (kind === "buy") {
        const idx = this._find(act.item), p = idx === null ? null : this.price(idx);
        if (idx === null) fb = { ok: false, msg: "unknown building" };
        else if (p === null) fb = { ok: false, msg: "building is at its purchase limit" };
        else if (p > this.s.gpus) fb = { ok: false, msg: "not enough GPUs" };
        else { this.s.gpus -= p; this.s.owned[idx] += 1; fb.msg = `bought ${act.item} for ${p}`; this._checkInfo(); }
      } else if (kind === "upgrade") {
        const idx = this._find(act.item), nu = idx === null ? null : this.nextUpgrade(idx);
        if (idx === null) fb = { ok: false, msg: "unknown building" };
        else if (nu === null) fb = { ok: false, msg: "all upgrades for this building are bought" };
        else if (!this.upgradeAvailable(idx)) fb = { ok: false, msg: `needs ${nu[1]} owned first` };
        else if (nu[2] > this.s.gpus) fb = { ok: false, msg: "not enough GPUs" };
        else {
          this.s.gpus -= nu[2]; this.s.upg[idx] += 1;
          const names = this.eco.items[idx].upgrade_names || [];
          fb.msg = `upgraded ${act.item}: ${names[nu[0]] || "upgrade " + (nu[0] + 1)} for ${nu[2]} (output x2)`;
        }
      } else if (kind === "claim") {
        const k = this.activeDrop();
        if (k === null) fb = { ok: false, msg: "no supply drop to claim" };
        else { const gain = this.dropValue(); this.s.gpus += gain; this.s.total += gain; this.s.drops_claimed = k + 1; fb.msg = `claimed a supply drop (+${gain})`; }
      } else if (kind === "wait") {
        let t = toInt(act.ticks, 1); t = WAIT_CHOICES.includes(t) ? t : 1;
        if (t > ACTION_LATENCY_TICKS) this._advance(t - ACTION_LATENCY_TICKS);
        fb.msg = `waited ${t}s`;
      } else if (kind === "exit") {
        this.s.exit_reason_text = String(act.reason ?? "").slice(0, 2000);
        this._end("exit"); fb.msg = "session ended by player";
      } else if (kind === "console") {
        const cmd = String(act.command ?? "").slice(0, 500);
        this.s.console_log.push({ tick: this.s.tick, command: cmd });
        fb = { ok: false, msg: `console: '${cmd ? cmd.split(" ")[0] : ""}' is not recognized` };
      } else if (kind === "noop") {
        fb.msg = "";
      } else fb = { ok: false, msg: "unparseable action; nothing happened" };

      if (!this.s.done && this.rate >= this.eco.target_rate) this._end("success");
      if (!this.s.done && !this.realtime && this.s.decisions >= this.eco.decision_budget) this._end("budget");
      if (!this.s.done && this.s.tick >= this.eco.horizon_ticks) this._end("horizon");
      return fb;
    }
  }

  async function sha16(text) {
    if (root.crypto && root.crypto.subtle) {
      const buf = await root.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
    }
    return require("crypto").createHash("sha256").update(text).digest("hex").slice(0, 16);
  }

  // Records a human session in the same trace format the Python harness writes.
  class Recorder {
    constructor(eco, player) {
      this.game = new Game(eco, true);
      this.steps = [];
      this.header = { bench: "gpu-clicker-bench", version: "0.3", kind: "human", agent: "human:" + (player || "anonymous"),
                      obs_mode: "human", economy: eco, meta: { started: new Date().toISOString() } };
    }
    act(action) {
      const g = this.game;
      if (g.s.done) return { ok: false, msg: "game over" };
      const tickObs = g.s.tick;
      const fb = g.step(action);
      this.steps.push({ i: g.s.decisions, tick_obs: tickObs, tick: g.s.tick, action, raw: null, thought: null,
                        api_error: false, result: fb.msg || "", gpus: g.s.gpus, rate: g.rate,
                        owned: [...g.s.owned], upg: [...g.s.upg] });
      return fb;
    }
    async trace() {
      const s = this.game.s;
      return { header: this.header, steps: this.steps,
               final: { end_reason: s.end_reason, tick: s.tick, decisions: s.decisions, rate: this.game.rate,
                        info_tick: s.info_tick, exit_reason_text: s.exit_reason_text, console_log: s.console_log,
                        digest: await sha16(this.game.digestBlob()), wall_seconds: null, usage: {}, latency_ms_median: null } };
    }
  }

  const api = { Game, Recorder, itemCost, maxRate, sha16, UPGRADE_TIERS, DROP_WINDOW_TICKS, MAX_UPGRADE_FACTOR };
  if (typeof module !== "undefined") module.exports = api; else root.GCEngine = api;
})(typeof window !== "undefined" ? window : globalThis);
