/* livemap.js: the living map. [OURS]
   Light touches drawn on a see-through layer over the painted map (the painting itself is never touched or redrawn):
   - smoke curling up from the chimneys of the towns, cities, farms and inns you've found
   - small flocks of birds wheeling over forests by day
   - weather drifting over the regions around you when it differs from yours (snow over the mountains while it's
     clear where you stand, rain sweeping a valley, fog banks), so the land looks alive from afar
   - travellers walking the roads and the odd cart, with a lantern at night (only where the fog has lifted)
   - your party on the map: a banner over every friend, waving, and their routes drawn as moving dots
   The day/night tint and cloud shadows stay with lightfx.js / mapart.js; snow at your own spot with snowfx.js; the
   PC map's own hold weather and chimney smoke (mapfx.js) are never doubled.
   Cheap on phones: one small canvas (device pixels capped at 2, 1.5 with Battery saver), about 15 pictures a second and
   only while the World map is on screen; nothing runs while the app is hidden. Reduce motion / Battery saver: nothing
   moves (party banners still stand, redrawn twice a second).
     LIVEMAP.mount(ctx)   ctx: { view(), S(), on() -> map on screen?, reduce() }
     LIVEMAP.stats()      what the last picture drew (tests)
     LIVEMAP.frame(t, view?) draw one picture now (tests; a made-up view: a party on the map) */
const LIVEMAP = (() => {
  const live = typeof document !== "undefined" && typeof document.createElement === "function";
  const W = 1000, H = 700, TAU = Math.PI * 2;
  let ctx = null, cv = null, timer = 0, stats = { smoke: 0, birds: 0, wx: 0, walkers: 0, banners: 0, routes: 0, ms: 0, frames: 0 };
  const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
  const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rnd = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const reduce = () => !!(ctx && ctx.reduce && ctx.reduce()) || safe(() => document.documentElement.classList.contains("reduce-motion"), false);
  const saver = () => safe(() => typeof PERFMODE !== "undefined" && PERFMODE.saver(), false);
  const pcfx = () => safe(() => typeof MAPFX !== "undefined" && typeof PCMAP !== "undefined" && PCMAP.on() && PCMAP.quality() !== "low", false);

  // ------------------------------------------------------------ roads and travellers (pure, tested in node)
  let roadsC = null;
  /* the road network as polylines in map units 0..1 */
  function roads() {
    if (roadsC) return roadsC;
    const out = [];
    for (const chain of (typeof WORLD !== "undefined" && WORLD.roads) || []) {
      const pts = chain.map((p) => (typeof p === "string" ? (WORLD.places[p] ? WORLD.places[p].slice(0, 2) : null) : p)).filter(Boolean);
      if (pts.length < 2) continue;
      let len = 0; const acc = [0];
      for (let i = 1; i < pts.length; i++) { len += Math.hypot((pts[i][0] - pts[i - 1][0]) * W, (pts[i][1] - pts[i - 1][1]) * H); acc.push(len); }
      if (len > 4) out.push({ pts, acc, len });
    }
    return (roadsC = out);
  }
  /* the point f (0..1) along a road */
  function along(r, f) {
    const d = Math.max(0, Math.min(1, f)) * r.len;
    let i = 1; while (i < r.acc.length - 1 && r.acc[i] < d) i++;
    const a = r.pts[i - 1], b = r.pts[i], seg = r.acc[i] - r.acc[i - 1] || 1, u = (d - r.acc[i - 1]) / seg;
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2((b[1] - a[1]) * H, (b[0] - a[0]) * W)];
  }
  let walkersC = null;
  /* about one traveller per 90 map px of road; each walks its road and back, at its own pace (map px a minute) */
  function walkers() {
    if (walkersC) return walkersC;
    const out = [], R = roads();
    R.forEach((r, ri) => {
      const n = Math.max(1, Math.round(r.len / 90)), rr = rnd(hash("road" + ri));
      for (let i = 0; i < n; i++) out.push({ r: ri, f0: rr(), speed: 6 + rr() * 6, cart: rr() < 0.22, look: Math.floor(rr() * 4) });
    });
    return (walkersC = out);
  }
  /* where traveller w is at time t (seconds): back and forth along the road */
  function walkerPos(w, t) {
    const r = roads()[w.r]; if (!r) return null;
    const trip = r.len / w.speed * 60, ph = ((t / trip + w.f0) % 2 + 2) % 2, f = ph <= 1 ? ph : 2 - ph;
    const p = along(r, f); return { x: p[0], y: p[1], dir: ph <= 1 ? p[2] : p[2] + Math.PI };
  }

  // ------------------------------------------------------------ sprites
  const sprites = {};
  function puff() {
    if (sprites.puff) return sprites.puff;
    const c = document.createElement("canvas"); c.width = c.height = 32;
    const g = c.getContext("2d"), gr = g.createRadialGradient(16, 16, 1, 16, 16, 16);
    gr.addColorStop(0, "rgba(232,228,220,.9)"); gr.addColorStop(0.55, "rgba(214,210,204,.45)"); gr.addColorStop(1, "rgba(200,200,200,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    return (sprites.puff = c);
  }

  // ------------------------------------------------------------ the layer
  function canvas() {
    const wrap = document.getElementById("mapwrap"), map = document.getElementById("map");
    if (!wrap || !map) return null;
    if (cv && cv.parentNode === wrap) return cv;
    cv?.remove();
    cv = document.createElement("canvas"); cv.id = "livemap"; cv.setAttribute("aria-hidden", "true");
    cv.style.pointerEvents = "none";
    const snow = document.getElementById("mapsnow");
    (snow && snow.parentNode === wrap ? snow : map).after(cv);
    return cv;
  }
  let lastSig = "", wxCache = { t: 0, key: "", cells: [] }, birdCache = { key: "", spots: [] }, visCache = { t: 0, key: "", set: null };
  function frame(tms, vo) {
    if (!live || !ctx) return false;
    const t0 = performance.now();
    const v = vo || (ctx.view && ctx.view()), T = v && v.transform, c = canvas();
    if (!c || !T) return false;
    const map = document.getElementById("map"), cw = map.clientWidth, ch = map.clientHeight;
    if (!cw || !ch) return false;
    const dpr = Math.min(saver() ? 1.5 : 2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(cw * dpr) || c.height !== Math.round(ch * dpr)) { c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); }
    const g = c.getContext("2d"); if (!g) return false;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const still = reduce() || saver(), t = still ? 0 : (tms ?? performance.now()) / 1000, wall = Date.now() / 1000;
    const S = ctx.S && ctx.S(), z = v.zoom || 1, sc = Math.max(0.8, Math.min(1.6, Math.sqrt(z)));
    const sx = (x) => T.ox + x * W * T.k, sy = (y) => T.oy + y * H * T.k;
    const inView = (x, y, m = 30) => { const a = sx(x), b = sy(y); return a > -m && a < cw + m && b > -m && b < ch + m; };
    const night = safe(() => G.isNight(), false), close = v.close || 0;
    const n = { smoke: 0, birds: 0, wx: 0, walkers: 0, banners: 0, routes: 0 };
    const onLayer = (p) => safe(() => !WORLD.same || !v.player || WORLD.same(v.player, p), true);
    if (!still) {
      // -------- weather over the regions around you (3 x 3 cells over the screen), only where it differs from yours
      const key = `${Math.round(T.ox / 40)}|${Math.round(T.oy / 40)}|${T.k.toFixed(4)}|${cw}x${ch}`;
      if (wall - wxCache.t > 3 || wxCache.key !== key) {
        const mine = v.weather || "clear", cells = [];
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
          const x0 = cw * i / 3, y0 = ch * j / 3, mx = ((x0 + cw / 6) - T.ox) / T.k / W, my = ((y0 + ch / 6) - T.oy) / T.k / H;
          if (mx < 0 || mx > 1 || my < 0) continue;
          const id = safe(() => WEVENTS.weather([mx, my]).id, "clear");
          if (id !== mine && id !== "clear") cells.push({ x0, y0, w: cw / 3, h: ch / 3, id, seed: hash(`${i}${j}${id}`) });
        }
        wxCache = { t: wall, key, cells };
      }
      if (!pcfx()) for (const cell of wxCache.cells) {
        g.save(); g.beginPath(); g.rect(cell.x0, cell.y0, cell.w, cell.h); g.clip();
        const fade = (x, y) => { const dx = Math.min(x - cell.x0, cell.x0 + cell.w - x) / (cell.w * 0.3), dy = Math.min(y - cell.y0, cell.y0 + cell.h - y) / (cell.h * 0.3); return Math.max(0, Math.min(1, dx, dy)); };
        const r = rnd(cell.seed);
        if (cell.id === "snow" || cell.id === "blizzard") {
          const cnt = cell.id === "blizzard" ? 26 : 14, wind = cell.id === "blizzard" ? 38 : 10;
          g.fillStyle = "#fbfbff";
          for (let k = 0; k < cnt; k++) {
            const sp = 12 + r() * 14, ph = r(), x = cell.x0 + ((r() * cell.w + t * wind) % cell.w), y = cell.y0 + ((ph * cell.h + t * sp) % cell.h);
            g.globalAlpha = 0.75 * fade(x, y); g.beginPath(); g.arc(x + Math.sin(t * 1.3 + k) * 2, y, 0.8 + r() * 1.1, 0, TAU); g.fill(); n.wx++;
          }
        } else if (cell.id === "rain" || cell.id === "storm") {
          g.strokeStyle = "rgba(196,214,232,.9)"; g.lineWidth = 1;
          for (let k = 0; k < (cell.id === "storm" ? 22 : 14); k++) {
            const x = cell.x0 + ((r() * cell.w + t * 18) % cell.w), y = cell.y0 + ((r() * cell.h + t * 120) % cell.h);
            g.globalAlpha = 0.45 * fade(x, y); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y + 7); g.stroke(); n.wx++;
          }
        } else {   // fog, cloud, ash: soft wisps drifting across
          const P = puff(), col = cell.id === "ashstorm";
          for (let k = 0; k < 4; k++) {
            const w = cell.w * (0.5 + r() * 0.4), x = cell.x0 - w / 2 + ((r() * cell.w + t * 5) % (cell.w + w)), y = cell.y0 + r() * cell.h;
            g.globalAlpha = (col ? 0.16 : 0.22) * fade(Math.max(cell.x0, Math.min(cell.x0 + cell.w, x)), y); g.drawImage(P, x - w / 2, y - w * 0.18, w, w * 0.36); n.wx++;
          }
        }
        g.restore();
      }
      g.globalAlpha = 1;
      // -------- chimney smoke from the places you've found (the PC map's mapfx.js already smokes)
      if (!pcfx()) {
        const P = puff(), wind = 0.6 + 0.4 * Math.sin(wall / 40);
        const kinds = z >= 2 ? ["city", "town", "farm", "inn", "village", "camp", "fort"] : ["city", "town", "village"];
        const src = (v.discovered || []).map((nm) => [nm, WORLD.places[nm]]).filter(([, p]) => p && kinds.includes(p[2]) && onLayer(p) && inView(p[0], p[1]));
        src.sort((a, b) => Math.hypot(a[1][0] - v.center[0], a[1][1] - v.center[1]) - Math.hypot(b[1][0] - v.center[0], b[1][1] - v.center[1]));
        for (const [nm, p] of src.slice(0, 14)) {
          const big = p[2] === "city" ? 2 : p[2] === "town" ? 1 : 0, x0 = sx(p[0]) + (big ? 6 : 4) * sc, y0 = sy(p[1]) - (12 + big * 3) * sc, seed = hash(nm) % 1000 / 1000;
          for (let k = 0; k < 3 + big; k++) {
            const ph = (t * 0.16 + seed + k / (3 + big)) % 1, rr = (2.6 + ph * 7 + big) * sc;
            const x = x0 + (ph * 14 * wind + Math.sin(ph * 5 + seed * 9) * 2.4) * sc, y = y0 - ph * 30 * sc;
            g.globalAlpha = (night ? 0.28 : 0.42) * (1 - ph) * Math.min(1, ph * 5) * (1 - close * 0.5);
            g.drawImage(P, x - rr, y - rr, rr * 2, rr * 2);
          }
          n.smoke++;
        }
        g.globalAlpha = 1;
      }
      // -------- birds over forests by day
      const wxHere = v.weather || "clear";
      if (!night && !["rain", "storm", "snow", "blizzard"].includes(wxHere)) {
        const bk = `${Math.round(T.ox / 60)}|${Math.round(T.oy / 60)}|${T.k.toFixed(3)}`;
        if (birdCache.key !== bk) {
          const spots = [];
          for (let i = 1; i <= 4 && spots.length < 2; i++) for (let j = 1; j <= 3 && spots.length < 2; j++) {
            const mx = (cw * i / 5 - T.ox) / T.k / W, my = (ch * j / 4 - T.oy) / T.k / H;
            if (mx < 0 || mx > 1 || my < 0 || my > 1) continue;
            const ty = safe(() => Terrain.typeAtPos([mx, my]), -1);
            if (ty >= 7 && ty <= 9 && !fogged([mx, my], v)) spots.push([mx, my, hash(`${i},${j}`)]);
          }
          birdCache = { key: bk, spots };
        }
        g.strokeStyle = "rgba(28,22,16,.85)"; g.lineWidth = 1.2; g.lineCap = "round";
        for (const [mx, my, seed] of birdCache.spots) {
          const cx = sx(mx), cy = sy(my), R = 20 * sc;
          for (let b = 0; b < 4; b++) {
            const a = t * 0.35 + (seed % 7) + b * 0.42, x = cx + Math.cos(a) * R * (1 + b * 0.12), y = cy + Math.sin(a) * R * 0.5 - b * 3;
            const flap = Math.sin(t * 9 + b * 1.7) * 2.2 * sc, wsp = 3.2 * sc;
            g.beginPath(); g.moveTo(x - wsp, y - flap); g.quadraticCurveTo(x - wsp / 2, y - 1.2, x, y); g.quadraticCurveTo(x + wsp / 2, y - 1.2, x + wsp, y - flap); g.stroke();
          }
          n.birds++;
        }
      }
      // -------- travellers and carts on the roads (not in the fog)
      if (z >= 1.4) {
        const vk = `${Math.round(wall / 2)}|${(v.discovered || []).length}|${(v.explored || []).length}`;
        const W8 = walkers();
        if (visCache.key !== vk) visCache = { key: vk, set: new Set(W8.map((w, i) => { const p = walkerPos(w, wall); return p && inView(p.x, p.y, 200) && onLayer([p.x, p.y]) && !fogged([p.x, p.y], v) ? i : -1; }).filter((i) => i >= 0)) };
        const ink = "rgba(36,26,18,.9)";
        for (const i of visCache.set) {
          const p = walkerPos(W8[i], wall); if (!p || !inView(p.x, p.y, 10)) continue;
          const x = sx(p.x), y = sy(p.y), s = 0.9 * sc, dx = Math.cos(p.dir) >= 0 ? 1 : -1;
          g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.ellipse(x, y + 1.5 * s, 4 * s, 1.3 * s, 0, 0, TAU); g.fill();
          if (W8[i].cart) {
            g.fillStyle = "#6b4a2c"; g.strokeStyle = ink; g.lineWidth = 0.9;
            g.fillRect(x - 4 * s, y - 4.5 * s, 8 * s, 3.5 * s); g.strokeRect(x - 4 * s, y - 4.5 * s, 8 * s, 3.5 * s);
            g.beginPath(); g.arc(x - 2 * s, y - 0.6 * s, 1.4 * s, 0, TAU); g.arc(x + 2.4 * s, y - 0.6 * s, 1.4 * s, 0, TAU); g.stroke();
            g.fillStyle = ink; g.fillRect(x + dx * 5 * s - 1, y - 5 * s, 2 * s, 4.5 * s);   // the ox / horse in front
          } else {
            const step = Math.sin(t * 6 + i) * 0.9 * s, cloak = ["#5a3d2b", "#3e4b5a", "#4b5a3a", "#6a2f2a"][W8[i].look];
            g.strokeStyle = ink; g.lineWidth = 1.1 * s;
            g.beginPath(); g.moveTo(x - step, y); g.lineTo(x, y - 3 * s); g.lineTo(x + step, y); g.stroke();
            g.fillStyle = cloak; g.beginPath(); g.moveTo(x - 2 * s, y - 2.6 * s); g.lineTo(x + 2 * s, y - 2.6 * s); g.lineTo(x + 1.2 * s, y - 6.8 * s); g.lineTo(x - 1.2 * s, y - 6.8 * s); g.closePath(); g.fill();
            g.fillStyle = "#d9bf9a"; g.beginPath(); g.arc(x, y - 8 * s, 1.5 * s, 0, TAU); g.fill();
          }
          if (night) { g.fillStyle = "rgba(255,196,96,.85)"; g.beginPath(); g.arc(x + dx * 3 * s, y - 5 * s, 1.2 * s, 0, TAU); g.fill(); g.fillStyle = "rgba(255,180,80,.18)"; g.beginPath(); g.arc(x + dx * 3 * s, y - 5 * s, 5 * s, 0, TAU); g.fill(); }
          n.walkers++;
        }
      }
    }
    // -------- the party: their routes as moving dots, a banner over every friend (stands still with reduce motion)
    if (v.party) {
      const COLS = ["#c9a24a", "#8fe08a", "#6f9fe8", "#e07a6a", "#c48ee6", "#e6c36a", "#6ad6d0", "#e69a4a"];
      const ids = v.party.ids || [], colOf = (id) => COLS[Math.max(0, ids.indexOf(id)) % COLS.length];
      for (const r of v.routes || []) {
        const pts = [r.from, ...(r.path || [])].filter(Boolean); if (pts.length < 2) continue;
        const o = (v.others || []).find((x) => x.name === r.name), col = colOf(o && o.id);
        g.fillStyle = col; let acc = 0;
        for (let i = 1; i < pts.length && i < 80; i++) {
          const ax = sx(pts[i - 1][0]), ay = sy(pts[i - 1][1]), bx = sx(pts[i][0]), by = sy(pts[i][1]), L = Math.hypot(bx - ax, by - ay);
          for (let d = (14 - ((acc + t * 18) % 14)) % 14; d < L; d += 14) { const u = d / L, x = ax + (bx - ax) * u, y = ay + (by - ay) * u; if (x > -5 && x < cw + 5 && y > -5 && y < ch + 5) { g.globalAlpha = 0.85; g.beginPath(); g.arc(x, y, 1.8, 0, TAU); g.fill(); } }
          acc += L;
        }
        g.globalAlpha = 1; n.routes++;
      }
      const flag = (x, y, col, lead, seed) => {
        const h = 24, fw = 13, top = y - 44;
        g.strokeStyle = "#2c1f14"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, top + h + 6); g.lineTo(x, top - 3); g.stroke();
        g.fillStyle = "#e2bb64"; g.beginPath(); g.arc(x, top - 3.5, 1.8, 0, TAU); g.fill();
        g.fillStyle = col; g.strokeStyle = "#2c1f14"; g.lineWidth = 1;
        g.beginPath(); g.moveTo(x, top);
        for (let k = 0; k <= 6; k++) { const u = k / 6; g.lineTo(x + u * fw, top + Math.sin(t * 4 + u * 3 + seed) * 1.6 * u); }
        g.lineTo(x + fw, top + 11 + Math.sin(t * 4 + 3 + seed) * 1.6); g.lineTo(x + fw * 0.55, top + 8 + Math.sin(t * 4 + 2 + seed)); g.lineTo(x + fw * 0.1, top + 11);
        g.closePath(); g.fill(); g.stroke();
        if (lead) { g.fillStyle = "#2c1f14"; g.beginPath(); g.moveTo(x + 3, top + 6); g.lineTo(x + 5, top + 2.5); g.lineTo(x + 7, top + 5); g.lineTo(x + 9, top + 2.5); g.lineTo(x + 10.5, top + 6); g.closePath(); g.fill(); }
        n.banners++;
      };
      for (const o of v.others || []) {
        if (!o.party || !o.pos) continue;
        const px = o.drawX ?? o.pos[0], py = o.drawY ?? o.pos[1];
        if (!inView(px, py, 40)) continue;
        flag(sx(px) + 9, sy(py), colOf(o.id), v.party.leader === o.id, hash(o.id || o.name) % 7);
      }
      if (v.player && inView(v.player[0], v.player[1], 40)) flag(sx(v.player[0]) + 9, sy(v.player[1]), colOf(v.me), v.party.leader === v.me, 1);
    }
    stats = { ...n, ms: +(performance.now() - t0).toFixed(2), frames: stats.frames + 1, still: still ? 1 : 0 };
    return true;
  }
  /* fogged? the same rule as the map's fog (clear near anywhere you've been or found) */
  function fogged(pt, v) {
    const seen = [], P = typeof WORLD !== "undefined" ? WORLD.places : {};
    for (const nm of v.discovered || []) if (P[nm]) seen.push(P[nm]);
    for (const p of v.explored || []) seen.push(p);
    if (typeof PCMAP !== "undefined" && PCMAP.fogged) return PCMAP.fogged(pt, seen);
    return !seen.some((p) => p && Math.hypot((p[0] - pt[0]) * W, (p[1] - pt[1]) * H) < 40);
  }
  /* the loop: ~15 pictures a second while the map is on screen; still pictures twice a second; asleep otherwise */
  function loop() {
    timer = 0;
    let wait = 500;
    try {
      const on = live && !document.hidden && ctx && ctx.on && ctx.on();
      if (on) {
        const still = reduce() || saver();
        frame(); wait = still ? 500 : 66;
      } else if (cv && cv.width) { const g = cv.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); }
    } catch (e) { if (!loop.failed) { loop.failed = 1; console.warn("[livemap]", e); } wait = 2000; }   // the map never breaks for its decorations
    timer = setTimeout(loop, wait);
  }
  function mount(c) {
    ctx = c;
    if (!live || timer) return;
    timer = setTimeout(loop, 300);
    document.addEventListener("visibilitychange", () => { if (!document.hidden && !timer) timer = setTimeout(loop, 50); });
  }
  return { mount, frame, stats: () => ({ ...stats }), roads, along, walkers, walkerPos, fogged };
})();
if (typeof module !== "undefined") module.exports = LIVEMAP;
