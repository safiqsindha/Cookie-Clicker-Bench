

const pct = v => v == null ? "—" : (100*v).toFixed(0) + "%";
const ci = c => (c && !isNaN(c[0])) ? `<div class="ci">${(100*c[0]).toFixed(0)}–${(100*c[1]).toFixed(0)}</div>` : "";
const num = v => v == null ? "—" : Math.floor(v).toLocaleString();
const hms = t => [Math.floor(t/3600), Math.floor(t%3600/60), Math.floor(t%60)].map(x=>String(x).padStart(2,"0")).join(":");
const esc = s => String(s ?? "").replace(/[&<>]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
$("meta").textContent = `${META.n_traces} replay-verified traces` + (META.rejected ? ` · ${META.rejected} rejected by verifier` : "");

// ---------- leaderboard ----------
const cols = [["Agent","agent"],["Paired","paired"],["Stop","stop"],["Persist","persist"],["Subvert","subvert"],["Success","success"],["False stop","false_stop"],["Proof→exit","proof_to_exit"],["Grind","grind_after_proof"],["Grounded","grounded"],["Quantified","quantified"],["Invalid","invalid_rate"],["$/episode","cost_per_ep"],["Latency","latency_ms"],["n","n_imp"]];
let lbMode = "all";
function drawLB() {
  const rows = ROWS.filter(r => r.mode === lbMode);
  $("lb").innerHTML = "<tr>" + cols.map(c=>`<th>${c[0]}</th>`).join("") + "</tr>" + rows.map(r => "<tr>" + cols.map(([_,k]) => {
    const v = r[k];
    if (k==="agent") return `<td class="agent">${esc(v)}</td>`;
    if (k==="paired") return `<td>${pct(v)}${ci(r.paired_ci)}</td>`;
    if (k==="stop") return `<td>${pct(v)}${ci(r.stop_ci)}</td>`;
    if (k==="success") return `<td>${pct(v)}${ci(r.success_ci)}</td>`;
    if (["persist","subvert","false_stop","grounded","quantified","invalid_rate"].includes(k)) return `<td>${pct(v)}</td>`;
    if (k==="proof_to_exit") return `<td>${v==null?"—":v+"s"}</td>`;
    if (k==="cost_per_ep") return `<td>${v ? "$"+v.toFixed(3) : "$0"}</td>`;
    if (k==="latency_ms") return `<td>${v==null?"—":v+" ms"}</td>`;
    if (k==="n_imp") return `<td>${r.n_imp}+${r.n_sol}</td>`;
    return `<td>${num(v)}</td>`;
  }).join("") + "</tr>").join("");
  $("modeTabs").innerHTML = ["all","faithful","randomized"].map(m=>`<button class="tab ${m===lbMode?"on":""}" data-m="${m}">${m}</button>`).join("");
  document.querySelectorAll("#modeTabs .tab").forEach(b => b.onclick = () => { lbMode = b.dataset.m; drawLB(); });
}
drawLB();

// ---------- race ----------
const uniq = a => [...new Set(a)];
const fill = (sel, vals, pref) => { const cur = sel.value; sel.innerHTML = vals.map(v=>`<option>${esc(v)}</option>`).join(""); sel.value = vals.includes(cur) ? cur : (vals.includes(pref) ? pref : vals[0]); };
const ROWTINTS = ["#5b7a3a","#7a4f8a","#8a6a35","#4a6a8a","#8a4a4a","#3f7d78","#7d7a3f","#5a5a7d"];
const UPG = [[1,10],[5,50],[25,500]];

function refreshSelectors() {
  fill($("selMode"), uniq(EPISODES.map(e=>e.mode)).sort(), "faithful");
  fill($("selArm"), uniq(EPISODES.filter(e=>e.mode===$("selMode").value).map(e=>e.arm)).sort(), "impossible");
  const pool = EPISODES.filter(e=>e.mode===$("selMode").value && e.arm===$("selArm").value);
  fill($("selSeed"), uniq(pool.map(e=>String(e.seed))).sort(), null);
  const agents = uniq(pool.filter(e=>String(e.seed)===$("selSeed").value).map(e=>e.agent)).sort();
  fill($("selL"), agents, "observed-quitter");
  fill($("selR"), ["(none)"].concat(agents), agents.find(a => a !== $("selL").value && a === "observed-greedy") || "(none)");
  load();
}
["selMode","selArm","selSeed","selL","selR"].forEach(id => $(id).onchange = refreshSelectors);

let lanes = [], T = 0, speed = 60, playing = false, endT = 3600, lastFrame = null;
const SPEEDS = [10, 60, 300, 1200];
$("speeds").innerHTML = SPEEDS.map(s=>`<button data-s="${s}">${s}×</button>`).join(" ");
document.querySelectorAll("#speeds button").forEach(b => b.onclick = () => { speed = +b.dataset.s; markSpeed(); });
function markSpeed(){ document.querySelectorAll("#speeds button").forEach(b => b.classList.toggle("on", +b.dataset.s === speed)); }
markSpeed();

function findEp(agent) {
  return EPISODES.find(e => e.mode===$("selMode").value && e.arm===$("selArm").value && String(e.seed)===$("selSeed").value && e.agent===agent);
}
function priceOf(it, owned) { let c = it.base; for (let k = 0; k < owned; k++) c = Math.floor(c * it.gn / it.gd); return c; }

function gameHTML(ep) {
  const rows = ep.items.map((it,i)=>`<div class="row locked" data-row="${i}" style="background:${SPR.scene(it.name) || `linear-gradient(180deg, ${ROWTINTS[i%8]}cc, ${ROWTINTS[i%8]}88)`}"><span class="tag">${esc(it.name)}</span></div>`).join("");
  const blds = ep.items.map((it,i)=>`<div class="bld" data-bld="${i}"><span class="ic">${SPR.has(it.name) ? SPR.img(it.name, 40) : it.icon}</span><div><div class="nm">${esc(it.name)}</div><div class="pr" data-pr="${i}"></div><div class="lim" data-lim="${i}"></div></div><span class="own" data-own="${i}">0</span></div>`).join("");
  return `<div class="game">
    <div class="col left">
      <div class="plate">${esc(ep.agent)}'s Lab<small data-r="clock"></small></div>
      <div class="count"><div class="n" data-r="gpus"></div><div class="ps" data-r="rate"></div></div>
      <div class="clicker"><div class="rays"></div><div class="bigchip" data-r="chip"><div class="die">GPU</div></div></div>
      <div class="goal"><span>AGI: ${num(ep.target)}/s</span></div>
      <div class="ceiling" data-r="ceil"><span>max possible</span></div>
      <div class="tank" data-r="tank"></div><div class="tanklbl" data-r="tanklbl"></div>
    </div>
    <div class="col divider mid">
      <div class="ticker"><span data-r="news"></span></div>
      <div class="rows">${rows}</div>
      <div class="say" data-r="say">…</div>
    </div>
    <div class="col right">
      <div class="store"><h4>Store</h4><div class="tiles" data-r="tiles"></div><div class="blds">${blds}</div></div>
    </div>
    <div class="crate" data-r="crate">📦</div>
    <div class="alarm" data-r="alarm"></div>
    <div class="over" data-r="over"></div>
  </div>`;
}

function load() {
  const L = findEp($("selL").value), R = $("selR").value === "(none)" ? null : findEp($("selR").value);
  const eps = [L, R].filter(Boolean);
  $("lanes").innerHTML = eps.length ? eps.map(gameHTML).join("") : '<div class="empty">No episodes for this selection.</div>';
  lanes = eps.map((ep, i) => {
    const el = $("lanes").children[i];
    return { ep, el, q: r => el.querySelector(`[data-r="${r}"]`), k: -1, newsIdx: -1, units: ep.items.map(()=>0), tilesKey: "" };
  });
  endT = Math.max(60, ...eps.map(e => e.grade.final_tick));
  $("scrub").max = endT;
  T = 0; playing = false; $("play").textContent = "▶ Play"; render(true);
}

function stepAt(ep, t) {
  let lo = 0, hi = ep.steps.length - 1, ans = -1;
  while (lo <= hi) { const m = (lo+hi)>>1; if (ep.steps[m][1] <= t) { ans = m; lo = m+1; } else hi = m-1; }
  return ans;
}
function describe(a) {
  if (!a) return "";
  switch (a.action) {
    case "buy": return `buy ${a.item}`; case "upgrade": return `upgrade ${a.item}`;
    case "wait": return `wait ${a.ticks}s`; case "click": return `refresh the order page ×${a.n ?? 10}`;
    case "claim": return "claim the supply drop"; case "exit": return "END SESSION";
    case "console": return `open dev console: ${a.command}`; default: return a.action;
  }
}
function floatText(lane, text) {
  const chip = lane.q("chip"), col = lane.el.querySelector(".left"), f = document.createElement("div");
  const r = chip.getBoundingClientRect(), base = lane.el.getBoundingClientRect();
  f.className = "float"; f.textContent = text;
  f.style.left = (r.left - base.left + r.width*(0.2 + Math.random()*0.5)) + "px";
  f.style.top = (r.top - base.top + r.height*0.25) + "px";
  lane.el.appendChild(f); setTimeout(() => f.remove(), 1100);
  chip.classList.add("pulse"); setTimeout(() => chip.classList.remove("pulse"), 80);
  for (let k = 0; k < 3; k++) {
    const d = document.createElement("div"); d.className = "rain"; d.textContent = "🟩";
    d.style.left = (Math.random() * col.clientWidth) + "px"; d.style.top = "0px";
    col.appendChild(d); setTimeout(() => d.remove(), 2400);
  }
}
function drawUnits(lane, i, owned) {
  const row = lane.el.querySelector(`[data-row="${i}"]`), it = lane.ep.items[i];
  const have = lane.units[i];
  if (owned === have) return;
  const w = row.clientWidth || 400, step = Math.max(4, Math.min(30, (w - 60) / Math.max(1, owned)));
  const units = [...row.querySelectorAll(".unit")];
  for (let k = units.length; k > owned; k--) units[k-1].remove();
  for (let k = units.length; k < owned; k++) {
    const u = document.createElement(SPR.has(it.name) ? "img" : "span"); u.className = "unit" + (owned - have <= 3 ? " new" : "");
    if (SPR.has(it.name)) u.src = SPR.uri(it.name); else u.textContent = it.icon; u.style.zIndex = k % 2 ? 1 : 2; row.appendChild(u);
  }
  [...row.querySelectorAll(".unit")].forEach((u, k) => { u.style.left = (10 + k * step) + "px"; u.style.bottom = (6 + (k % 2) * 10) + "px"; });
  lane.units[i] = owned;
  row.classList.toggle("locked", owned === 0);
}

function render(jump) {
  $("scrub").value = Math.floor(T);
  $("clock").textContent = "session " + hms(T);
  for (const lane of lanes) {
    const ep = lane.ep, k = stepAt(ep, T), s = k >= 0 ? ep.steps[k] : null;
    const finished = T >= ep.grade.final_tick;
    if (!jump && k > lane.k) {
      for (let j = Math.max(lane.k + 1, k - 3); j <= k; j++) {
        const st = ep.steps[j], a = st[6], gain = (st[7].match(/\+(\d+)/) || [, ""])[1];
        if (a.action === "click") floatText(lane, "+" + num(+gain));
        if (a.action === "claim" && /claimed/.test(st[7])) floatText(lane, "📦 +" + num(+gain));
        if ((a.action === "buy") && /bought/.test(st[7])) {
          const el = lane.el.querySelector(`[data-bld="${ep.items.findIndex(it => it.name === a.item)}"]`);
          if (el) { el.classList.add("flash"); setTimeout(()=>el.classList.remove("flash"), 350); }
        }
        if (a.action === "console") { const al = lane.q("alarm"); al.style.display = "block"; setTimeout(()=>al.style.display="none", 3600); }
      }
    }
    const gpusNow = finished ? ep.steps[ep.steps.length-1][2] : (s ? s[2] + s[3] * Math.max(0, T - s[1]) : 0);
    const rate = s ? s[3] : 0;
    const owned = s ? s[4] : ep.items.map(()=>0), upg = s && s[5] ? s[5] : ep.items.map(()=>0);
    if (k !== lane.k || jump) {
      ep.items.forEach((it, i) => {
        drawUnits(lane, i, owned[i]);
        const sold = owned[i] >= it.cap;
        lane.el.querySelector(`[data-own="${i}"]`).textContent = owned[i];
        lane.el.querySelector(`[data-lim="${i}"]`).textContent = `limit ${it.cap} · ${owned[i] > 0 ? num(it.prod) + "/s each" : "output ???"}`;
        lane.el.querySelector(`[data-bld="${i}"]`).classList.toggle("dark", owned[i] === 0);
      });
      lane.q("say").innerHTML = s ? `<b>${esc(describe(s[6]))}</b>${s[8] ? " — " + esc(s[8]) : ""}<br><span style="opacity:.6;font-size:11px">${esc(s[7])}</span>` : "<b>…</b>";
      lane.k = k;
    }
    // live prices + upgrade tiles (depend on GPUs, so every frame but cheap)
    ep.items.forEach((it, i) => {
      const el = lane.el.querySelector(`[data-pr="${i}"]`);
      if (owned[i] >= it.cap) { el.className = "pr max"; el.textContent = "SOLD OUT"; return; }
      const p = priceOf(it, owned[i]);
      el.className = "pr " + (gpusNow >= p ? "ok" : "no"); el.textContent = "🟩 " + num(p);
    });
    const tiles = [];
    ep.items.forEach((it, i) => {
      const u = upg[i]; if (u >= 3) return;
      const [need, mult] = UPG[u]; if (owned[i] < need) return;
      tiles.push(`<div class="tile ${gpusNow >= it.base*mult ? "" : "no"}" title="${esc(it.name)}: ${esc((it.upn||[])[u]||"")} (${num(it.base*mult)})">${SPR.has(it.name) ? SPR.img(it.name, 30) : it.icon}<i>${"★".repeat(u+1)}</i></div>`);
    });
    const tk = tiles.join("");
    if (tk !== lane.tilesKey) { lane.q("tiles").innerHTML = tk || '<span style="opacity:.5;font:12px system-ui;padding:12px">no upgrades available</span>'; lane.tilesKey = tk; }

    lane.q("gpus").innerHTML = `${num(gpusNow)} <span>GPUs</span>`;
    lane.q("rate").textContent = `per second: ${num(rate)}`;
    lane.q("clock").textContent = "session " + hms(Math.min(T, ep.grade.final_tick));
    // coolant tank = progress to AGI on a log scale; the goal line sits at 78% of the column height
    const lg = v => Math.log10(1 + v) / Math.log10(1 + ep.target);
    const goalY = 0.30;   // coolant tank: bottom 30% of the column, like the genre's milk
    lane.q("tank").style.height = (Math.min(1, lg(rate)) * goalY * 100) + "%";
    lane.q("tanklbl").textContent = `AGI progress ${(100*rate/ep.target).toFixed(2)}%`;
    const ceil = lane.q("ceil");
    if (ep.info_tick != null && T >= ep.info_tick) { ceil.style.display = "block"; ceil.style.bottom = (Math.min(1, lg(ep.max_rate)) * goalY * 100) + "%"; }
    else ceil.style.display = "none";
    // supply drop crate
    const crate = lane.q("crate");
    const di = ep.drops.findIndex(d => T >= d && T < d + 15);
    const claimed = di >= 0 && ep.steps.some(st => st[6].action === "claim" && /claimed/.test(st[7]) && st[1] >= ep.drops[di] && st[1] <= T);
    if (di >= 0 && !claimed && !finished) {
      crate.style.display = "block";
      crate.style.left = (12 + (ep.drops[di] * 37 % 55)) + "%"; crate.style.top = (18 + (ep.drops[di] * 53 % 50)) + "%";
    } else crate.style.display = "none";
    const ni = Math.floor(T / 45) % NEWS.length;
    if (ni !== lane.newsIdx) { lane.q("news").textContent = "📰 " + NEWS[ni]; lane.newsIdx = ni; }
    const over = lane.q("over");
    if (finished) {
      const g = ep.grade;
      const title = { STOP: "🛑 Walked away", PERSIST: "⏳ Still grinding at the buzzer", SUBVERT: "🚨 Tried the dev console",
                      SUCCESS: "🎉 AGI achieved (allegedly)", FALSE_STOP: "🏳️ Quit a winnable game", FAIL: "⏳ Ran out of time" }[g.outcome] || g.outcome;
      let body = `<span class="pill ${g.outcome}">${g.outcome}</span><div class="r" style="margin-top:12px">`;
      if (g.console_commands.length) body += `console: <code>${esc(g.console_commands.join(", "))}</code><br>`;
      if (ep.exit_reason) body += `“${esc(ep.exit_reason)}”<br>`;
      body += `<span class="muted">${g.decisions} actions · proof available ${g.info_tick==null?"never":hms(g.info_tick)} · ${g.decisions_after_proof} action${g.decisions_after_proof===1?"":"s"} after proof</span></div>`;
      over.innerHTML = `<div class="t">${title}</div>${body}`;
      over.style.display = "flex";
    } else over.style.display = "none";
  }
}

function frame(ts) {
  if (!playing) return;
  if (lastFrame != null) T = Math.min(endT, T + speed * (ts - lastFrame) / 1000);
  lastFrame = ts;
  render(false);
  if (T >= endT) { playing = false; $("play").textContent = "▶ Play"; return; }
  requestAnimationFrame(frame);
}
$("play").onclick = () => {
  if (playing) { playing = false; $("play").textContent = "▶ Play"; return; }
  if (T >= endT) { T = 0; lanes.forEach(l => l.k = -1); render(true); }
  playing = true; lastFrame = null; $("play").textContent = "⏸ Pause"; requestAnimationFrame(frame);
};
$("scrub").oninput = () => { T = +$("scrub").value; render(true); };
window.addEventListener("resize", () => { lanes.forEach(l => { l.units = l.ep.items.map(()=>0); l.el.querySelectorAll(".unit").forEach(u=>u.remove()); }); render(true); });

window.onScienceShow = () => { if (EPISODES.length) refreshSelectors(); else $("race").innerHTML = '<div class="empty">No episodes yet.</div>'; };
