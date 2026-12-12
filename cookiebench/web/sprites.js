// Original hand-built SVG art for GPU Clicker: building sprites, row scenes, and props.
// window.SPR.uri(name) -> cached data: URI for an <img>; SPR.img(name, size) -> <img> HTML;
// SPR.scene(name) -> CSS background for that building's row.
(function () {
  const W = (body, vb = "0 0 64 64") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${body}</svg>`;
  const sh = `<ellipse cx="32" cy="60" rx="20" ry="3" fill="#000" opacity=".25"/>`;
  const ART = {
    "Order Refresher": W(`${sh}<rect x="6" y="10" width="52" height="40" rx="5" fill="#e8eef3" stroke="#2b3a46" stroke-width="3"/>
      <rect x="6" y="10" width="52" height="10" rx="5" fill="#5aa0d8" stroke="#2b3a46" stroke-width="3"/>
      <circle cx="13" cy="15" r="2" fill="#ff6b5b"/><circle cx="19" cy="15" r="2" fill="#ffd36b"/>
      <path d="M40 34a9 9 0 1 1-3-7" fill="none" stroke="#2f9e5f" stroke-width="4" stroke-linecap="round"/>
      <path d="M38 21l1 7 7-2z" fill="#2f9e5f"/>`),
    "Intern": W(`${sh}<circle cx="32" cy="18" r="10" fill="#f1c7a3" stroke="#3a2a1e" stroke-width="2.5"/>
      <path d="M22 15c2-8 18-9 20 0-6-3-14-3-20 0z" fill="#5b3a22"/>
      <path d="M14 58c0-14 8-22 18-22s18 8 18 22z" fill="#4a7fc1" stroke="#22344d" stroke-width="2.5"/>
      <path d="M28 36l4 10 4-10" fill="none" stroke="#e8463a" stroke-width="2.5"/><rect x="29" y="44" width="7" height="9" rx="1.5" fill="#fff" stroke="#22344d" stroke-width="1.5"/>
      <rect x="18" y="47" width="28" height="11" rx="2" fill="#c9d2d9" stroke="#22344d" stroke-width="2"/><circle cx="32" cy="52" r="1.6" fill="#22344d"/>`),
    "Reseller": W(`${sh}<path d="M10 24l22-10 22 10v26L32 60 10 50z" fill="#c98f4f" stroke="#5a3a1a" stroke-width="2.5"/>
      <path d="M10 24l22 10 22-10M32 34v26" fill="none" stroke="#5a3a1a" stroke-width="2.5"/>
      <path d="M18 20l22 10" stroke="#e9c48a" stroke-width="4"/>
      <path d="M40 40l12-5 4 9-12 5z" fill="#ffe07a" stroke="#7a5a10" stroke-width="2"/><text x="47" y="46" font-size="7" font-family="Arial" font-weight="bold" fill="#7a5a10" text-anchor="middle" transform="rotate(-22 47 44)">$$$</text>`),
    "Miner Buyout": W(`${sh}<rect x="8" y="26" width="48" height="26" rx="3" fill="#3b444c" stroke="#15191c" stroke-width="2.5"/>
      <circle cx="21" cy="39" r="8" fill="#20262b" stroke="#8a969f" stroke-width="2"/><circle cx="43" cy="39" r="8" fill="#20262b" stroke="#8a969f" stroke-width="2"/>
      <path d="M21 32v14M14 39h14M43 32v14M36 39h14" stroke="#8a969f" stroke-width="1.5"/>
      <rect x="10" y="52" width="10" height="5" fill="#d8b45a"/><rect x="24" y="52" width="10" height="5" fill="#d8b45a"/>
      <path d="M30 6l18 10-3 4-18-10z" fill="#9aa6ae" stroke="#33393e" stroke-width="2"/><path d="M38 12L24 30" stroke="#7a4f2a" stroke-width="4" stroke-linecap="round"/>`),
    "Colo Cage": W(`${sh}<rect x="14" y="6" width="36" height="52" rx="3" fill="#2a3138" stroke="#0e1114" stroke-width="2.5"/>
      ${[0, 1, 2, 3, 4, 5].map(i => `<rect x="18" y="${10 + i * 8}" width="28" height="6" rx="1" fill="#454f58"/><circle cx="41" cy="${13 + i * 8}" r="1.4" fill="${i % 2 ? "#5fd38a" : "#4fb3ff"}"/><circle cx="37" cy="${13 + i * 8}" r="1.4" fill="#5fd38a"/>`).join("")}
      <g stroke="#b9c3c9" stroke-width="1.2" opacity=".8">${[8, 14, 20, 26, 32, 38, 44, 50, 56].map(x => `<path d="M${x} 4v56"/>`).join("")}</g>
      <rect x="6" y="4" width="52" height="56" rx="2" fill="none" stroke="#b9c3c9" stroke-width="2.5"/>
      <rect x="44" y="30" width="7" height="8" rx="1.5" fill="#ffd36b" stroke="#7a5a10" stroke-width="1.5"/>`),
    "Funding Round": W(`${sh}<path d="M20 22c-6 6-10 14-10 22 0 10 10 14 22 14s22-4 22-14c0-8-4-16-10-22z" fill="#6fae58" stroke="#2c4a22" stroke-width="2.5"/>
      <path d="M22 14h20l-4 8H26z" fill="#8cc672" stroke="#2c4a22" stroke-width="2.5"/><path d="M20 22h24" stroke="#d8b45a" stroke-width="3"/>
      <text x="32" y="50" font-size="20" font-family="Georgia" font-weight="bold" fill="#e9f7df" text-anchor="middle">$</text>
      <rect x="40" y="6" width="20" height="14" rx="1.5" fill="#fff" stroke="#22344d" stroke-width="1.8"/><path d="M43 16l4-4 3 2 6-6" fill="none" stroke="#e8463a" stroke-width="1.8"/>`),
    "Hyperscale Campus": W(`${sh}<rect x="4" y="30" width="56" height="26" fill="#cfd6dc" stroke="#3a454d" stroke-width="2.5"/>
      <path d="M4 30l8-10h40l8 10z" fill="#9aa6ae" stroke="#3a454d" stroke-width="2.5"/>
      ${[12, 26, 40].map(x => `<circle cx="${x + 4}" cy="25" r="4" fill="#3a454d"/><path d="M${x + 1} 25h6M${x + 4} 22v6" stroke="#cfd6dc" stroke-width="1.2"/>`).join("")}
      ${[8, 20, 32, 44].map(x => `<rect x="${x}" y="36" width="8" height="6" fill="#4fb3ff" opacity=".8"/>`).join("")}
      <rect x="27" y="45" width="10" height="11" fill="#5a656e"/>`),
    "Reactor Deal": W(`${sh}<path d="M14 58c3-14 3-26-1-40h24c-4 14-4 26-1 40z" fill="#dfe4e8" stroke="#4a555e" stroke-width="2.5"/>
      <path d="M14 26h22" stroke="#e8463a" stroke-width="3"/>
      <path d="M18 14c-4-6 4-10 2-14M28 14c-4-6 4-10 2-14" stroke="#c9d6df" stroke-width="5" stroke-linecap="round" fill="none" opacity=".9"/>
      <circle cx="48" cy="44" r="10" fill="#ffe07a" stroke="#7a5a10" stroke-width="2"/>
      <g fill="none" stroke="#7a5a10" stroke-width="1.6"><ellipse cx="48" cy="44" rx="8" ry="3"/><ellipse cx="48" cy="44" rx="8" ry="3" transform="rotate(60 48 44)"/><ellipse cx="48" cy="44" rx="8" ry="3" transform="rotate(-60 48 44)"/></g><circle cx="48" cy="44" r="1.8" fill="#7a5a10"/>`),
    "Orbital Datacenter": W(`<rect x="22" y="22" width="20" height="20" rx="3" fill="#cfd6dc" stroke="#2b3a46" stroke-width="2.5"/>
      <rect x="2" y="26" width="18" height="12" fill="#2f5fa8" stroke="#13233d" stroke-width="2"/><rect x="44" y="26" width="18" height="12" fill="#2f5fa8" stroke="#13233d" stroke-width="2"/>
      <path d="M8 26v12M14 26v12M50 26v12M56 26v12" stroke="#8fb6ee" stroke-width="1.2"/>
      <path d="M32 22V10" stroke="#2b3a46" stroke-width="2"/><circle cx="32" cy="9" r="3" fill="#ff6b5b"/>
      <circle cx="28" cy="30" r="1.6" fill="#5fd38a"/><circle cx="33" cy="30" r="1.6" fill="#5fd38a"/><rect x="26" y="34" width="12" height="4" fill="#454f58"/>`),
    "Sovereign Fund": W(`${sh}<path d="M8 22L32 8l24 14z" fill="#e7dcc4" stroke="#4a3c22" stroke-width="2.5"/>
      <rect x="8" y="22" width="48" height="5" fill="#d8ccb0" stroke="#4a3c22" stroke-width="2"/>
      ${[12, 22, 32, 42].map(x => `<rect x="${x}" y="27" width="6" height="23" fill="#f1e8d2" stroke="#4a3c22" stroke-width="1.5"/>`).join("")}
      <rect x="6" y="50" width="52" height="7" fill="#d8ccb0" stroke="#4a3c22" stroke-width="2"/>
      <path d="M32 8V0" stroke="#4a3c22" stroke-width="1.5"/><path d="M32 0h10l-3 3 3 3H32" fill="#5fd38a"/>`),
    "Lunar Fab": W(`<circle cx="32" cy="34" r="26" fill="#c9cdd2" stroke="#4a5058" stroke-width="2.5"/>
      <circle cx="20" cy="26" r="5" fill="#a9aeb5"/><circle cx="42" cy="44" r="7" fill="#a9aeb5"/><circle cx="44" cy="20" r="3" fill="#a9aeb5"/>
      <path d="M18 46a14 10 0 0 1 28 0z" fill="#9fe0f0" stroke="#2b5a66" stroke-width="2" opacity=".9"/>
      <rect x="27" y="38" width="10" height="8" fill="#5a656e"/><path d="M30 38v-6h4v6" fill="#7b868f"/>`),
    "Dyson Swarm": W(`<circle cx="32" cy="32" r="14" fill="#ffb53a"/><circle cx="32" cy="32" r="9" fill="#ffe07a"/>
      ${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, x = 32 + 25 * Math.cos(a), y = 32 + 25 * Math.sin(a); return `<rect x="${(x - 4).toFixed(1)}" y="${(y - 2.5).toFixed(1)}" width="8" height="5" fill="#2f5fa8" stroke="#13233d" stroke-width="1" transform="rotate(${i * 30 + 90} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }).join("")}`),
    "_gpu": W(`${sh}<rect x="4" y="18" width="56" height="28" rx="4" fill="#2a3238" stroke="#9aa6ae" stroke-width="2.5"/>
      <circle cx="20" cy="32" r="9" fill="#1a1f23" stroke="#5fd38a" stroke-width="2"/><circle cx="44" cy="32" r="9" fill="#1a1f23" stroke="#5fd38a" stroke-width="2"/>
      <rect x="10" y="46" width="30" height="6" fill="#d8b45a"/>`),
    "_cursor": W(`<path d="M6 2l0 22 6-6 4 10 4-2-4-10h8z" fill="#fff" stroke="#1a1f23" stroke-width="2" stroke-linejoin="round"/>`, "0 0 30 34"),
    "_vc": W(`<circle cx="32" cy="18" r="9" fill="#e9c4a3" stroke="#2a1d14" stroke-width="2"/><path d="M23 15c1-7 17-8 18 0-5-2-13-2-18 0z" fill="#2a2a2a"/>
      <rect x="25" y="16" width="14" height="4" rx="2" fill="#111" opacity=".85"/>
      <path d="M14 58c0-14 8-22 18-22s18 8 18 22z" fill="#2b2f36" stroke="#0d0f12" stroke-width="2"/><path d="M29 36l3 12 3-12z" fill="#c0392b"/>
      <rect x="40" y="46" width="16" height="11" rx="2" fill="#6b4a2d" stroke="#2a1a08" stroke-width="2"/><path d="M45 46v-3h6v3" fill="none" stroke="#2a1a08" stroke-width="2"/>`),
    "_crate": W(`<rect x="8" y="16" width="48" height="40" rx="3" fill="#f2c14e" stroke="#7a5a10" stroke-width="3"/>
      <path d="M8 16l48 40M56 16L8 56" stroke="#c48f1d" stroke-width="3"/><rect x="8" y="16" width="48" height="40" rx="3" fill="none" stroke="#7a5a10" stroke-width="3"/>
      <rect x="22" y="8" width="20" height="10" rx="2" fill="#2a3238" stroke="#5fd38a" stroke-width="2"/><text x="32" y="16" font-size="7" font-family="Arial" font-weight="bold" fill="#5fd38a" text-anchor="middle">GPU</text>`),
    "_subpoena": W(`<path d="M12 6h32l8 8v44H12z" fill="#fbf6ea" stroke="#5a1a14" stroke-width="3"/><path d="M44 6v8h8" fill="#e8dcc0" stroke="#5a1a14" stroke-width="2"/>
      ${[22, 28, 34, 40].map(y => `<path d="M18 ${y}h28" stroke="#9a8f7a" stroke-width="2"/>`).join("")}
      <circle cx="40" cy="48" r="8" fill="#c0392b" stroke="#5a1a14" stroke-width="2"/><text x="40" y="51" font-size="7" font-family="Arial" font-weight="bold" fill="#fff" text-anchor="middle">LAW</text>`),
    "_cool": W(`<path d="M32 6c10 14 16 22 16 32a16 16 0 0 1-32 0c0-10 6-18 16-32z" fill="#7fd6f5" stroke="#1d5f7a" stroke-width="3"/><path d="M24 40a8 8 0 0 0 8 8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`),
    "_click": W(`<path d="M22 6l0 34 9-9 6 15 6-3-6-15h12z" fill="#fff" stroke="#1a1f23" stroke-width="3" stroke-linejoin="round"/><path d="M8 14l6 4M6 26h7M10 38l6-4" stroke="#ffd36b" stroke-width="3" stroke-linecap="round"/>`),
    "_door": W(`<rect x="14" y="6" width="36" height="52" rx="2" fill="#7a4f2a" stroke="#2a1a08" stroke-width="3"/><path d="M32 6v52" stroke="#2a1a08" stroke-width="2"/><path d="M32 32a14 14 0 0 1 14-14" fill="none" stroke="#ffd36b" stroke-width="3"/><path d="M42 14l5 4-6 2" fill="#ffd36b"/><circle cx="28" cy="34" r="2" fill="#ffd36b"/><circle cx="36" cy="34" r="2" fill="#ffd36b"/>`),
  };
  // Row scenes: a ground colour plus a repeating backdrop drawn for that building.
  const pat = (w, h, body) => `url('data:image/svg+xml;utf8,${encodeURIComponent(W(body, `0 0 ${w} ${h}`)).replace(/'/g, "%27")}')`;
  const SCENES = {
    "Order Refresher": [`linear-gradient(#cfa36d,#a77845)`, pat(80, 96, `<path d="M0 70h80" stroke="#8c6236" stroke-width="2"/><path d="M0 84h80" stroke="#8c6236" stroke-width="1" opacity=".5"/><rect x="10" y="20" width="24" height="16" rx="2" fill="#2b3a46" opacity=".25"/>`)],
    "Intern": [`linear-gradient(#a9b8c4 0 60%,#6f7f8c 60%)`, pat(120, 96, `<rect x="0" y="10" width="54" height="48" fill="#c7d2da" stroke="#8796a2" stroke-width="2"/><rect x="66" y="10" width="54" height="48" fill="#c7d2da" stroke="#8796a2" stroke-width="2"/><rect x="20" y="26" width="16" height="12" fill="#4fb3ff" opacity=".5"/><path d="M86 30c3-6 9-6 12 0" stroke="#5fd38a" stroke-width="3" fill="none"/>`)],
    "Reseller": [`linear-gradient(#8d8f92 0 64%,#6a6c6f 64%)`, pat(96, 96, `<path d="M0 18h96M0 40h96" stroke="#4a4c4f" stroke-width="4"/><rect x="8" y="22" width="16" height="16" fill="#c98f4f"/><rect x="30" y="24" width="14" height="14" fill="#b07a3c"/><rect x="62" y="4" width="18" height="14" fill="#c98f4f"/>`)],
    "Miner Buyout": [`linear-gradient(#6b4a32,#3e2a1c)`, pat(90, 96, `<circle cx="14" cy="20" r="6" fill="#57402c"/><circle cx="60" cy="40" r="9" fill="#57402c"/><path d="M30 10l6 6-4 4z" fill="#4fb3ff" opacity=".6"/><path d="M76 14l4 8-6 0z" fill="#5fd38a" opacity=".6"/>`)],
    "Colo Cage": [`linear-gradient(#1a2229,#0d1317)`, pat(60, 96, `<rect x="6" y="6" width="22" height="60" fill="#232c34" stroke="#2f3a44"/><rect x="34" y="6" width="22" height="60" fill="#232c34" stroke="#2f3a44"/><circle cx="12" cy="16" r="1.5" fill="#5fd38a"/><circle cx="40" cy="30" r="1.5" fill="#4fb3ff"/><circle cx="12" cy="44" r="1.5" fill="#ff6b5b"/><circle cx="46" cy="52" r="1.5" fill="#5fd38a"/>`)],
    "Funding Round": [`linear-gradient(#5a3a28 0 62%,#3b2518 62%)`, pat(140, 96, `<rect x="12" y="8" width="44" height="40" fill="#bfe3f5" stroke="#2a1a10" stroke-width="3"/><path d="M34 8v40M12 28h44" stroke="#2a1a10" stroke-width="2"/><rect x="80" y="12" width="40" height="26" fill="#fff" stroke="#2a1a10" stroke-width="2"/><path d="M84 32l10-8 8 4 14-12" stroke="#2f9e5f" stroke-width="3" fill="none"/>`)],
    "Hyperscale Campus": [`linear-gradient(#f3a46a 0 55%,#d9a46b 55%)`, pat(160, 96, `<circle cx="120" cy="22" r="12" fill="#ffe07a" opacity=".8"/><path d="M0 52l30-8 30 6 40-10 60 10v4H0z" fill="#c98f5a"/>`)],
    "Reactor Deal": [`linear-gradient(#9fd2ef 0 58%,#6fae58 58%)`, pat(150, 96, `<path d="M20 56c2-14 2-26-1-38h20c-3 12-3 24-1 38z" fill="#e6ebee" opacity=".85"/><path d="M24 14c-4-6 4-8 2-12" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/><path d="M90 56l6-22 6 22" stroke="#7b868f" stroke-width="2" fill="none"/>`)],
    "Orbital Datacenter": [`linear-gradient(#0b1030,#1d2350)`, pat(100, 96, `<circle cx="10" cy="12" r="1" fill="#fff"/><circle cx="46" cy="30" r="1.4" fill="#fff"/><circle cx="80" cy="8" r="1" fill="#fff"/><circle cx="66" cy="60" r="1" fill="#fff"/><circle cx="24" cy="70" r="1.2" fill="#fff"/><circle cx="92" cy="44" r="18" fill="#3a7bd5" opacity=".35"/>`)],
    "Sovereign Fund": [`linear-gradient(#ece4d2 0 60%,#bfb39a 60%)`, pat(120, 96, `<path d="M0 58h120" stroke="#a89c82" stroke-width="3"/><rect x="14" y="14" width="8" height="44" fill="#ddd2b8"/><rect x="60" y="14" width="8" height="44" fill="#ddd2b8"/><rect x="106" y="14" width="8" height="44" fill="#ddd2b8"/>`)],
    "Lunar Fab": [`linear-gradient(#05070f 0 45%,#8e939a 45%)`, pat(130, 96, `<circle cx="30" cy="60" r="10" fill="#777c83"/><circle cx="96" cy="70" r="6" fill="#777c83"/><circle cx="110" cy="16" r="9" fill="#3a7bd5"/><circle cx="20" cy="10" r="1" fill="#fff"/><circle cx="70" cy="24" r="1" fill="#fff"/>`)],
    "Dyson Swarm": [`radial-gradient(circle at 85% 50%, #ffb53a 0 18%, #b5501d 30%, #2a0d16 70%)`, pat(80, 96, `<circle cx="10" cy="20" r="1" fill="#ffd9a0"/><circle cx="50" cy="70" r="1" fill="#ffd9a0"/><rect x="30" y="30" width="6" height="3" fill="#2f5fa8"/>`)],
  };
  const cache = {};
  const uri = name => cache[name] || (cache[name] = "data:image/svg+xml;utf8," + encodeURIComponent(ART[name] || ART._gpu));
  window.SPR = {
    has: name => !!ART[name],
    uri,
    img: (name, size = 34, cls = "") => `<img class="spr ${cls}" alt="" draggable="false" src="${uri(name)}" width="${size}" height="${size}">`,
    scene: name => { const s = SCENES[name]; return s ? `${s[1]} repeat-x left bottom / auto 100%, ${s[0]}` : ""; },
  };
})();
