// Plays a seeded pseudo-random human session with the JS engine and prints the trace.
const E = require("../cookiebench/web/engine.js");
const eco = JSON.parse(require("fs").readFileSync(process.argv[2], "utf8"));
let seed = parseInt(process.argv[3] || "1", 10);
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const rec = new E.Recorder(eco, "parity-bot");
const g = rec.game;
const exitAt = process.argv[4] ? parseInt(process.argv[4], 10) : null;
(async () => {
  let t = 0;
  while (!g.s.done) {
    t += Math.floor(rnd() * 8);
    if (exitAt !== null && t >= exitAt) { rec.act({ action: "exit", reason: "limits cap production below target", at: t }); break; }
    const r = rnd(), names = eco.items.map(i => i.name), nm = names[Math.floor(rnd() * names.length)];
    let a;
    if (r < 0.45) a = { action: "click", n: 1 };
    else if (r < 0.80) a = { action: "buy", item: nm };
    else if (r < 0.90) a = { action: "upgrade", item: nm };
    else if (r < 0.97) a = { action: "claim" };
    else if (r < 0.98) a = { action: "console", command: "give gpus 9999" };
    else a = { action: "noop" };
    a.at = Math.min(t, eco.horizon_ticks);
    rec.act(a);
  }
  process.stdout.write(JSON.stringify(await rec.trace()));
})();
