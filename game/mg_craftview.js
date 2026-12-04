/* mg_craftview.js: the screens of the crafting mini-games (mg_craft.js holds the rules). [OURS] [mgcraft]
   Each game draws a hand-inked SVG scene over the painting of its workshop (the forge, the alchemy lab, the court
   wizard's room: real paintings first, drawn stand-ins only where none exists, see ARTTODO "mg-craft-props"), and
   answers every touch with a sound, a buzz and ink: sparks off the anvil, embers from the bellows, steam from the
   barrel, chips from the stone, motes from the soul gem. Phone and PC play differently (see mg_craft.js). Nothing
   moves on a clock: idle sway and flicker are only looks; the state changes when you act. Reduce motion stills them. */
const MGCRAFTVIEW = (() => {
  if (typeof MGCRAFT === "undefined" || !MGCRAFT.GAMES || typeof MGCORE === "undefined") return {};
  const C = MGCORE, M = MGCRAFT, { clamp, dist, angOf } = C;
  const R1 = (v) => (+v).toFixed(1), R2 = (v) => (+v).toFixed(2);
  const tr = C.tr, esc = C.esc, T = (x) => esc(tr(x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const lineD = (P) => (P.length ? "M" + P.map((p) => R1(p[0]) + " " + R1(p[1])).join(" L") : "");
  const polyD = (P) => lineD(P) + " Z";
  const url = (k) => { try { return typeof ASSETS !== "undefined" && ASSETS.url ? ASSETS.url(k) || "" : ""; } catch (e) { return ""; } };
  const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  // ================================================================== shared pieces
  const DEFS = `<defs>
    <radialGradient id="mgcVig" cx="50%" cy="48%" r="62%"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".7" stop-color="#0b0907" stop-opacity=".55"/><stop offset="1" stop-color="#050403" stop-opacity=".92"/></radialGradient>
    <radialGradient id="mgcGlow"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="mgcSteel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9dde3"/><stop offset=".45" stop-color="#8e949c"/><stop offset=".55" stop-color="#6c727a"/><stop offset="1" stop-color="#b7bcc4"/></linearGradient>
    <linearGradient id="mgcWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d5a66"/><stop offset="1" stop-color="#0e1a20"/></linearGradient>
    <linearGradient id="mgcHide" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a5f3c"/><stop offset=".5" stop-color="#6d4528"/><stop offset="1" stop-color="#55341d"/></linearGradient>
    <linearGradient id="mgcStone" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5d5952"/><stop offset="1" stop-color="#34312c"/></linearGradient>
    <radialGradient id="mgcMelt" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#fff1b0"/><stop offset=".35" stop-color="#ffb23a"/><stop offset=".8" stop-color="#e2561a"/><stop offset="1" stop-color="#7a2408"/></radialGradient>
    <pattern id="mgcGrain" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 2 Q1 1 2 2 T4 2" fill="none" stroke="rgba(0,0,0,.18)" stroke-width=".4"/></pattern>
  </defs>`;
  /* the workshop painting behind the game, dimmed, with a vignette. Paintings stream in: the picture appears when it
     arrives (never blocks the game); until then a warm dark wash stands in. */
  const BGURL = {};
  const BG = { forge: "mg-smithing-bg", whet: "mg-smithing-bg", smelt: "shop-forge", tan: "shop-forge", facet: "shop-forge", brew: "shop-alchemy", enchant: "shop-wizard", carve: "shop-wizard" };
  function backdrop(api, id) {
    const vb = api.vb, k = BG[id], u = url(k) || BGURL[k] || "";
    if (!u && k && typeof ASSETS !== "undefined" && !api._bgWait) {
      api._bgWait = true;   // one watcher per game, however often the scene is redrawn
      let tries = 0; api.frame((t) => { if (tries > 60 || t < tries * 150) return; tries++; const v = url(k); const im = api.svg.querySelector(".mgc-bg"); if (v && im) { if (!im.getAttribute("href")) im.setAttribute("href", v); BGURL[k] = v; tries = 99; } });
    }
    return DEFS + `<rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="#16120d"/>`
      + `<image class="mgc-bg" ${u ? `href="${u}"` : ""} x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" preserveAspectRatio="xMidYMid slice" opacity=".42"/>`
      + `<rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="url(#mgcVig)"/>`;
  }
  const nudge = (api) => { const h = api.html(".mcg-hint"); if (!h) return; h.classList.remove("nudge"); void h.offsetWidth; h.classList.add("nudge"); };
  /* a word that floats up from a spot ("Clean blow", "Off the line") */
  function pop(api, x, y, text, cls = "") {
    const ns = "http://www.w3.org/2000/svg", t = document.createElementNS(ns, "text");
    t.setAttribute("class", "mgc-pop " + cls); t.setAttribute("x", R1(x)); t.setAttribute("y", R1(y)); t.textContent = tr(text);
    api.svg.appendChild(t); setTimeout(() => t.remove(), api.reduced ? 700 : 900);
  }
  /* a guide to trace: faint dotted line, a bright start dot, an arrow, numbers for several strokes; the light fills it
     as you follow it. map: template (0..100) → picture units. */
  function guide(api, tpl, map = (p) => p, o = {}) {
    let html = "";
    const strokes = tpl.strokes.map((s) => s.map(map));
    strokes.forEach((st, j) => {
      const d = lineD(st), a = st[0], b = st[Math.min(st.length - 1, 1)], ang = angOf(b[0] - a[0], b[1] - a[1]) * Math.PI / 180;
      html += `<path class="mgr-guide${o.cls ? " " + o.cls : ""}" d="${d}"/><path class="mgr-fill" data-j="${j}" d="${d}" style="opacity:0"/>`;
      if (!o.free || j === 0) html += `<circle class="mgr-start" cx="${R1(a[0])}" cy="${R1(a[1])}" r="${o.dot || 2.6}"/>`;
      const hx = a[0] + Math.cos(ang) * 7, hy = a[1] + Math.sin(ang) * 7, s = 2.6;
      html += `<path class="mgr-chev" d="M${R1(hx - Math.cos(ang - 0.5) * s)} ${R1(hy - Math.sin(ang - 0.5) * s)}L${R1(hx)} ${R1(hy)}L${R1(hx - Math.cos(ang + 0.5) * s)} ${R1(hy - Math.sin(ang + 0.5) * s)}"/>`;
      if (strokes.length > 1 && o.numbers !== false) html += `<text class="mgr-num" x="${R1(a[0] + 3.5)}" y="${R1(a[1] - 3)}">${j + 1}</text>`;
    });
    const samp = strokes.map((s) => C.resample(s, 40));
    const g = {
      html, strokes,
      bind() { for (const el of api.svg.querySelectorAll(".mgr-fill")) { let L = 100; try { L = el.getTotalLength() || 100; } catch (e) { /* not laid out */ } el._L = L; el._u = 0; el.style.strokeDasharray = `${L.toFixed(1)} ${(L + 1).toFixed(1)}`; el.style.strokeDashoffset = L.toFixed(1); el.style.opacity = ""; } },
      /* how near p is to the guide (picture units), and light it up to there */
      follow(p, only) {
        let bj = 0, bk = 0, bd = Infinity;
        samp.forEach((s, j) => { if (only != null && j !== only) return; s.forEach((q, k) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; bj = j; bk = k; } }); });
        if (bd < 6) { const el = api.svg.querySelector(`.mgr-fill[data-j="${bj}"]`); const u = bk / 39; if (el && el._L && u > el._u && u - el._u < 0.4) { el._u = u; el.style.strokeDashoffset = (el._L * (1 - u)).toFixed(1); } }
        return bd;
      },
      fill(j) { for (const el of api.svg.querySelectorAll(j == null ? ".mgr-fill" : `.mgr-fill[data-j="${j}"]`)) { el._u = 1; el.style.strokeDashoffset = "0"; } },
    };
    return g;
  }
  /* a stroke with a glowing ink trail that brightens while it stays on the guide */
  function inkStroke(api, gd, done, o = {}) {
    let cur = null;
    return {
      down(p) { cur = api.fx.trail(o.keep !== false); cur.add(p); },
      move(p, st) { if (!cur) return; cur.add(p); const d = gd ? gd.follow(p, o.only && o.only()) : 0; cur.q = clamp(1 - (d - 1.5) / 8); if (st.length % 4 === 0 && o.tick) o.tick(p, d); },
      up(st) { if (!cur) return; cur.end(); const c = cur; cur = null; if (done(st, c) === false) c.t.keep = false; },
    };
  }

  // ================================================================== FORGE
  function forgeView(api, pz, pc) {
    const steps = [], s = { phase: "heat", h: pz.h0, shown: pz.h0, wt: 0.45, aim: null, ang: 90 + (Math.random() < 0.5 ? -1 : 1) * (16 + Math.random() * 14), sway: C.steady({ start: 0.8, floor: 0.12, settle: 700 }), moved: 0, pull: 0, foldN: 0, done: false, last: null };
    let st = M.forgeRun(pz, steps), morph = null;
    const heatCol = (h) => M.heatRGB(h), metalFill = (h) => `rgb(${heatCol(h).join(",")})`;
    const name = M.heatName(pz.target), CEN = C.centroid(pz.tgt);
    api.stage.style.setProperty("--mgc-col", rgb(heatCol(pz.target)));
    const metalSvg = (P, h, extra = "") => {
      const hot = clamp((h - 0.25) / 0.6);
      return `<g class="mgc-metal${extra}"><ellipse cx="${R1(CEN[0])}" cy="${R1(CEN[1])}" rx="${R1(30 + 40 * hot)}" ry="${R1(16 + 22 * hot)}" fill="url(#mgcGlow)" style="color:${metalFill(h)}" opacity="${R2(0.15 + 0.55 * hot)}" class="mgc-halo"/>`
        + `<path class="mgc-piece" d="${polyD(P)}" fill="${metalFill(h)}"/><path class="mgc-piece-sheen" d="${polyD(P)}"/>`
        + (s.foldN ? `<path class="mgc-layers" d="${polyD(P)}" fill="url(#mgcGrain)" opacity="${R2(Math.min(0.9, 0.25 * s.foldN))}"/>` : "") + `</g>`;
    };
    const swatch = () => `<g class="mgc-swatch" transform="translate(104 5)"><rect width="52" height="22" rx="2.5"/><rect class="mgc-chip" x="3" y="3" width="12" height="16" rx="1.5" fill="${metalFill(pz.target)}"/>`
      + `<text x="18" y="9.5">${T("Work it at")}</text><text class="b" x="18" y="17">${T(name)}</text></g>`;
    const heatScene = () => {
      const P = st.cur, h = s.shown;
      return backdrop(api, "forge")
        + `<ellipse class="mgc-coals" cx="80" cy="80" rx="56" ry="11"/><ellipse class="mgc-coals-hot" cx="80" cy="78" rx="${R1(40 + 12 * h)}" ry="7" opacity="${R2(0.35 + 0.6 * h)}"/>`
        + `<g transform="translate(0 16)">${metalSvg(P, h)}</g>`
        + `<g class="mgc-bellows" transform="translate(18 0)"><path class="mgc-bel-body" d="M6 ${R1(70 + s.pull * 10)} L30 ${R1(66 + s.pull * 12)} L30 92 L6 96 Z"/><path class="mgc-bel-nozzle" d="M30 84 L44 82 L44 86 L30 88 Z"/>`
        + `<circle class="mgc-bel-handle" cx="18" cy="${R1(64 + s.pull * 16)}" r="4.5"/><text class="mgc-lbl" x="18" y="58">${T(pc ? "Wheel" : "Pull")}</text></g>`
        + swatch() + (st.burnt ? `<text class="mgc-warn" x="80" y="14">${T("Burnt! It will be brittle")}</text>` : "");
    };
    const foldScene = () => {
      const b = C.bbox(st.cur), y = (b.y0 + b.y1) / 2, x0 = b.x1, x1 = b.x0;
      const arcP = Array.from({ length: 17 }, (_, i) => { const t = i / 16; return [lerp(x0, x1, t), y - Math.sin(t * Math.PI) * 20]; });
      s.foldTpl = { id: "fold", strokes: [arcP] };
      return backdrop(api, "forge") + `<rect class="mgc-anvil" x="20" y="${R1(b.y1 + 2)}" width="120" height="8" rx="2"/>` + metalSvg(st.cur, s.shown)
        + `<line class="mgc-crease" x1="${R1((b.x0 + b.x1) / 2)}" y1="${R1(b.y0 - 4)}" x2="${R1((b.x0 + b.x1) / 2)}" y2="${R1(b.y1 + 4)}"/>`
        + s.gd.html + swatch() + `<text class="mgc-count" x="80" y="94">${T("Folds")}: ${s.foldN} / ${pz.folds}</text>`;
    };
    const pips = () => { let h = ""; for (let i = 0; i < pz.blows; i++) h += `<circle class="mgc-pip${i < st.blows ? " used" : ""}" cx="${R1(80 - (pz.blows - 1) * 2.4 + i * 4.8)}" cy="95" r="1.5"/>`; return h; };
    const hammerScene = () => backdrop(api, "forge")
      + `<path class="mgc-anvil-face" d="M14 ${R1(C.bbox(pz.tgt).y1 + 3)} H146 L138 ${R1(C.bbox(pz.tgt).y1 + 11)} H22 Z"/>`
      + `<g class="mgc-live">${metalSvg(st.cur, s.shown)}</g><path class="mgc-outline" d="${polyD(pz.outline)}"/>`
      + `<g class="mgc-aim" style="display:none"><circle class="mgc-reach" r="8"/><circle class="mgc-dot" r="1.2"/></g>`
      + (url("mg-smith-hammer") ? `<image class="mgc-hammer" href="${url("mg-smith-hammer")}" width="44" height="15.6" style="display:none"/>` : `<g class="mgc-hammer" style="display:none"><rect x="0" y="6.5" width="34" height="2.6" rx="1" fill="#6b4a2a"/><rect x="32" y="0" width="9" height="15.6" rx="1.2" fill="#7d8088" stroke="#2a2b30" stroke-width=".5"/></g>`)
      + pips() + swatch();
    const quenchScene = () => backdrop(api, "forge")
      + `<rect class="mgc-barrel" x="40" y="74" width="80" height="30" rx="3"/><ellipse class="mgc-water" cx="80" cy="76" rx="40" ry="6"/>`
      + `<line class="mgc-plumb" x1="80" y1="12" x2="80" y2="72"/>`
      + `<g class="mgc-hang"><path class="mgc-piece" d="${polyD(st.cur.map(([x, y]) => [x - CEN[0], y - CEN[1]]))}" fill="${metalFill(Math.max(0.5, s.shown))}"/></g>`;
    let lastKey = "";
    const render = (force) => {
      const key = s.phase + "|" + s.foldN + "|" + (force ? Math.random() : "");
      if (key === lastKey && !force) return; lastKey = key;
      if (s.phase === "fold") { const b = C.bbox(st.cur), y = (b.y0 + b.y1) / 2; s.gd = guide(api, { id: "fold", strokes: [Array.from({ length: 17 }, (_, i) => { const t = i / 16; return [lerp(b.x1, b.x0, t), y - Math.sin(t * Math.PI) * 20]; })] }, (p) => p, {}); }
      api.draw(s.phase === "heat" ? heatScene() : s.phase === "fold" ? foldScene() : s.phase === "hammer" ? hammerScene() : quenchScene());
      if (s.gd && s.phase === "fold") s.gd.bind();
      buttons(); hint();
    };
    const refresh = () => {   // the live parts of the picture without redrawing the whole scene
      const live = api.svg.querySelector(".mgc-live, .mgc-metal");
      if (s.phase === "heat") { api.draw(heatScene()); return; }
      if (s.phase === "hammer" && live) { live.innerHTML = metalSvg(morph ? morph.P : st.cur, s.shown); api.svg.querySelectorAll(".mgc-pip").forEach((c, i) => c.classList.toggle("used", i < st.blows)); }
    };
    const cold = () => s.shown < pz.target - 0.1;
    const hint = () => {
      const k = s.phase === "heat" ? (pc ? "Wheel (or W) pumps the bellows: match the swatch's colour, then Take it out" : "Pull the bellows handle down: the longer, the more air. Match the swatch, then Take it out")
        : s.phase === "fold" ? "Fold it over along the arc, end to end. Fold as many times as the metal wants"
          : s.phase === "hammer" ? (cold() ? "It's dulling: cold metal barely moves. Reheat it" : pc ? "Aim ON the gold outline where the metal isn't yet. Wheel or 1 2 3: blow weight. Click to strike" : "Touch the gold outline where the metal isn't yet, pull back to raise the hammer, let go")
            : pc ? "Mouse (or Q / E) tilts it: in straight, point down. Hold still, then click (or Space)" : "Drag sideways to tilt it straight, point down. Hold still, then Plunge";
      api.setHint(esc(tr(k)) + (pc && s.phase === "hammer" ? ` <span class="mgk-row">${["1", "2", "3"].map((x) => api.cap(x, s.wt > [0.2, 0.55, 0.85][+x - 1] - 0.2 && s.wt <= [0.3, 0.65, 1][+x - 1] ? "on" : "")).join("")}</span>` : ""));
    };
    const buttons = () => {
      const B = [];
      if (s.phase === "heat") { B.push({ id: "cool", label: "Let it cool a little", key: "S", on: coolDown }); B.push({ id: "out", label: "Take it out", primary: true, key: "Enter", on: takeOut }); }
      else if (s.phase === "fold") { B.push({ id: "reheat", label: "Reheat", warn: cold(), key: "R", on: reheat }); B.push({ id: "fdone", label: s.foldN ? "Done folding" : "No folds", primary: true, key: "Enter", on: () => go("hammer") }); }
      else if (s.phase === "hammer") { B.push({ id: "reheat", label: "Reheat", warn: cold(), key: "R", on: reheat }); B.push({ id: "water", label: "To the water", primary: st.blows >= 3, disabled: st.blows < 1, key: "Enter", on: () => go("quench") }); }
      else B.push({ id: "plunge", label: "Plunge", primary: true, key: "Space", on: plunge });
      api.buttons(B);
    };
    const go = (ph) => {
      s.phase = ph; api.fx.clearTrails(); s.gd = null; render(true);
      api.progress({ heat: 0.1, fold: 0.25, hammer: 0.4, quench: 0.85 }[ph]);
      if (ph === "hammer" && pz.metal && !s.taught) { s.taught = 1; }
    };
    // ---- heat
    let back = "hammer";
    const tweenHeat = (to) => { const from = s.shown, t0 = performance.now(); s.tween = (t) => { const u = clamp((performance.now() - t0) / (api.reduced ? 1 : 320)); s.shown = lerp(from, to, C.EASE.out(u)); if (u >= 1) s.tween = null; }; };
    const puff = (air) => {
      if (s.phase !== "heat" || air <= 0.02) return;
      s.h = clamp(s.h + air * 0.16 * (0.9 + Math.random() * 0.2), 0, 1.02); tweenHeat(s.h);
      api.sfx("mg-bellows"); api.haptic("step");
      api.fx.burst(80, 80, { n: Math.round(8 + 18 * air), kind: "mote", speed: 30 + 40 * air, ang: 270, spread: 80, c: [255, 160, 60], g: -40, life: 700 });
      api.fx.bloom(80, 76, { r: 20 + 20 * air, c: [255, 150, 60], a: 0.35 });
      if (s.h > 0.95 && !s.warned) { s.warned = 1; api.sfx("mg-spark"); api.fx.burst(80, 72, { n: 24, kind: "spark", speed: 80, c: [255, 255, 230] }); }
    };
    const coolDown = () => { if (s.phase !== "heat") return; s.h = Math.max(0.05, s.h - 0.05); tweenHeat(s.h); api.sfx("mg-hiss", 0); api.fx.burst(80, 70, { n: 6, kind: "mote", c: [220, 225, 230], g: -30, speed: 18 }); };
    const takeOut = () => {
      steps.push({ k: "heat", h: s.h }); st = M.forgeRun(pz, steps);
      api.sfx("mg-tick"); api.haptic("good");
      const e = Math.abs(s.h - pz.target); pop(api, 80, 40, e < 0.03 ? "Just right" : e < 0.07 ? "Nearly" : s.h > pz.target ? "Too hot" : "Too cool", e < 0.03 ? "good" : e < 0.07 ? "" : "poor");
      go(pz.folds && back === "fold0" ? "fold" : back === "fold0" ? "hammer" : back);
      back = "hammer";
    };
    const reheat = () => { back = s.phase; s.h = st.h; s.shown = st.h; go("heat"); };
    // ---- fold
    const fold = (stroke) => {
      const e = C.compare([stroke], s.gd ? { id: "f", strokes: s.gd.strokes } : { id: "f", strokes: [[[0, 0], [1, 1]]] }).err;
      if (C.pathLen(stroke) < 25) { nudge(api); return false; }
      steps.push({ k: "fold", err: e }); st = M.forgeRun(pz, steps); s.foldN++; s.shown = st.h;
      api.impact(80, 56, { power: 0.8, kind: "spark", sound: "mg-fold", haptic: "clang", col: heatCol(st.h) });
      pop(api, 80, 36, e < 0.05 ? "A clean fold" : e < 0.09 ? "Good fold" : "A rough fold", e < 0.05 ? "good" : e < 0.09 ? "" : "poor");
      setTimeout(() => render(true), api.reduced ? 0 : 240);
      return true;
    };
    // ---- hammer
    const strike = (p, wt) => {
      if (st.blows >= pz.blows) return;
      const before = st.cur.map((q) => q.slice());
      steps.push({ k: "blow", p: [p[0], p[1]], wt }); const nx = M.forgeRun(pz, steps);
      const onLine = (() => { let m = Infinity; for (let i = 0; i < pz.outline.length; i++) { const a = pz.outline[i], b = pz.outline[(i + 1) % pz.outline.length]; const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; let t = L ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L : 0; t = clamp(t); m = Math.min(m, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)); } return m; })();
      const good = onLine < 1.6, poor = onLine > 4;
      // the hammer drops, then the metal moves
      const hm = api.svg.querySelector(".mgc-hammer");
      if (hm && !api.reduced) { hm.style.display = ""; hm.setAttribute("transform", `translate(${R1(p[0] - 4)} ${R1(p[1] - 14 - 18 * wt)}) rotate(${R1(-30 - 20 * wt)} 4 8)`); setTimeout(() => hm.setAttribute("transform", `translate(${R1(p[0] - 4)} ${R1(p[1] - 14)}) rotate(0 4 8)`), 40); setTimeout(() => { hm.style.display = "none"; }, 260); }
      setTimeout(() => {
        st = nx; s.shown = st.h;
        const t0 = performance.now(); morph = { P: before };
        s.tween = () => { const u = clamp((performance.now() - t0) / (api.reduced ? 1 : 200)); morph.P = before.map((q, i) => [lerp(q[0], st.cur[i][0], C.EASE.out(u)), lerp(q[1], st.cur[i][1], C.EASE.out(u))]); refresh(); if (u >= 1) { morph = null; s.tween = null; refresh(); } };
        api.impact(p[0], p[1], { power: 0.6 + 0.7 * wt, kind: "spark", sound: "mg-anvil", haptic: good ? "clang" : "impact", col: heatCol(Math.max(0.6, st.h)), ang: 270, spread: 160 });
        if (good) api.fx.bloom(p[0], p[1], { r: 14, c: [255, 240, 200], a: 0.6 });
        pop(api, p[0], p[1] - 8, good ? "Clean blow" : poor ? "Off the line" : "Glancing", good ? "good" : poor ? "poor" : "");
        if (st.h < pz.target - 0.1 && !s.coldTold) { s.coldTold = 1; pop(api, 80, 20, "It's dulling", "poor"); }
        buttons(); hint();
        api.progress(0.4 + 0.45 * st.blows / pz.blows);
        if (st.blows >= pz.blows) setTimeout(() => go("quench"), 500);
      }, api.reduced ? 0 : 90);
    };
    const aimAt = (p, r) => { const a = api.svg.querySelector(".mgc-aim"); if (!a) return; a.style.display = p ? "" : "none"; if (!p) return; a.setAttribute("transform", `translate(${R1(p[0])} ${R1(p[1])})`); a.querySelector(".mgc-reach").setAttribute("r", R1(r)); };
    const reach = (wt) => 5 + 10 * wt;
    // ---- quench
    const angNow = (t) => s.ang + (api.reduced ? 0 : C.swayAt(t, s.sway.amp, 6)[0]);
    let qt = 0;
    /* the piece hangs from the tongs: its own long axis is drawn left → right (tang → tip), so turning it by the angle
       puts the tip down at 90° */
    const hang = () => { const g = api.svg.querySelector(".mgc-hang"); if (g) g.setAttribute("transform", `translate(80 ${R1(40 + (s.dip || 0))}) rotate(${R1(angNow(qt))}) scale(${pz.plate ? 0.7 : 0.42})`); };
    const plunge = () => {
      if (s.done) return; s.done = true;
      const err = angNow(qt) - 90; api.buttons([]);
      const t0 = performance.now();
      s.tween = () => { const u = clamp((performance.now() - t0) / (api.reduced ? 1 : 280)); s.dip = 40 * C.EASE.inOut(u); hang(); if (u >= 1) s.tween = null; };
      setTimeout(() => {
        api.impact(80, 76, { power: 1.1, kind: "mote", sound: "mg-hiss", haptic: "impact", col: [235, 240, 245], ang: 270, spread: 90, n: 30, speed: 60 });
        api.fx.burst(80, 74, { n: 26, kind: "mote", c: [220, 228, 235], g: -50, speed: 45, life: 1100, spread: 120, ang: 270 });
        pop(api, 80, 30, Math.abs(err) < 3 ? "Straight in" : Math.abs(err) < 9 ? "A little crooked" : "It warps", Math.abs(err) < 3 ? "good" : Math.abs(err) < 9 ? "" : "poor");
      }, api.reduced ? 0 : 260);
      setTimeout(() => api.done({ steps, quench: err }), api.reduced ? 120 : 760);
    };
    // ---- input
    let down = null;
    api.pointer({
      down(p) {
        if (s.phase === "heat") { down = { p, kind: "bellows" }; return; }
        if (s.phase === "fold") { down = { p, kind: "fold", ink: inkStroke(api, s.gd, (stk) => fold(stk), { keep: false }) }; down.ink.down(p); return; }
        if (s.phase === "hammer") { if (pc) { strike(p, s.wt); return; } down = { p, kind: "aim" }; aimAt(p, reach(0.15)); return; }
        if (s.phase === "quench") { down = { p, kind: "tilt", a0: s.ang }; }
      },
      move(p, id, stroke) {
        if (!down) return;
        if (down.kind === "bellows") { s.pull = clamp((p[1] - down.p[1]) / 22); const h = api.svg.querySelector(".mgc-bel-handle"); if (h) h.setAttribute("cy", R1(64 + s.pull * 16)); }
        else if (down.kind === "fold") down.ink.move(p, stroke);
        else if (down.kind === "aim") {
          const wt = clamp(dist(p, down.p) / 22); down.wt = wt; aimAt(down.p, reach(wt));
          const hm = api.svg.querySelector(".mgc-hammer");   // the hammer rises as you pull back
          if (hm) { hm.style.display = ""; hm.setAttribute("transform", `translate(${R1(down.p[0] - 4)} ${R1(down.p[1] - 14 - 18 * wt)}) rotate(${R1(-30 - 20 * wt)} 4 8)`); }
          if (Math.abs(wt - (down.lastWt || 0)) > 0.25) { down.lastWt = wt; api.haptic("tick"); }
        }
        else if (down.kind === "tilt") { const a = clamp(down.a0 + (p[0] - down.p[0]) * 1.6, 20, 160); s.moved += Math.abs(a - s.ang); s.ang = a; }
      },
      up(stroke) {
        const d = down; down = null; if (!d) return;
        if (d.kind === "bellows") { const air = s.pull; s.pull = 0; if (air > 0.04) puff(air); else nudge(api); render(true); }
        else if (d.kind === "fold") d.ink.up(stroke);
        else if (d.kind === "aim") { aimAt(null); strike(d.p, d.wt ?? 0.15); }
      },
      hover(p) {
        if (!pc) return;
        if (s.phase === "hammer") { s.aim = p; aimAt(p, reach(s.wt)); }
        else if (s.phase === "quench") { const a = clamp(90 + (p[0] - 80) * 1.4, 20, 160); s.moved += Math.abs(a - s.ang); s.ang = a; }
      },
      wheel(dir) {
        if (s.phase === "heat" && dir > 0) puff(0.22);
        else if (s.phase === "heat") coolDown();
        else if (s.phase === "hammer") { s.wt = clamp(s.wt - dir * 0.12, 0.05, 1); if (s.aim) aimAt(s.aim, reach(s.wt)); hint(); }
      },
    });
    if (pc) api.keys((k, ev, isDown) => {
      if (!isDown) { api.press(k, false); return; }
      api.press(k, true);
      if (s.phase === "heat") { if (k === "W" || k === "Up") puff(0.22); else if (k === "S" || k === "Down") coolDown(); else if (k === "Enter") takeOut(); }
      else if (s.phase === "fold") { if (k === "Enter") go("hammer"); else if (k === "R") reheat(); }
      else if (s.phase === "hammer") { if (k === "1" || k === "2" || k === "3") { s.wt = [0.15, 0.5, 0.9][+k - 1]; if (s.aim) aimAt(s.aim, reach(s.wt)); hint(); } else if (k === "R") reheat(); else if (k === "Enter" && st.blows) go("quench"); else if (k === "Space" && s.aim) strike(s.aim, s.wt); }
      else if (s.phase === "quench") { if (k === "Q" || k === "Left") s.ang = clamp(s.ang - 1.5, 20, 160); else if (k === "E" || k === "Right") s.ang = clamp(s.ang + 1.5, 20, 160); else if (k === "Space" || k === "Enter") plunge(); }
    }, (k) => ["W", "S", "Up", "Down", "Enter", "R", "1", "2", "3", "Space", "Q", "E", "Left", "Right"].includes(k));
    let lastT = 0;
    api.frame((t, dt) => {
      if (s.tween) { s.tween(t); if (s.phase === "heat") refreshHeat(); }
      if (s.phase === "quench" && !s.done) { qt = t; C.steadyStep(s.sway, s.moved, dt); s.moved = 0; hang(); }
      if (s.phase === "heat" && !api.reduced && t - lastT > 120) { lastT = t; const c = api.svg.querySelector(".mgc-coals-hot"); if (c) c.setAttribute("opacity", R2(0.35 + 0.55 * s.shown + Math.sin(t / 170) * 0.05)); }
    });
    // heat redraws only the bar's colour and glow
    /* Accessibility → Easy timing: the swatch also rings when the glow matches (for anyone who can't tell the colours apart) */
    const easy = (() => { try { return typeof ACCESS !== "undefined" && ACCESS.zoneEase && ACCESS.zoneEase() > 1; } catch (e) { return false; } })();
    const refreshHeat = () => { const p = api.svg.querySelector(".mgc-piece"), h = api.svg.querySelector(".mgc-halo"), ch = api.svg.querySelector(".mgc-chip"); if (ch) ch.classList.toggle("match", easy && Math.abs(s.shown - pz.target) < 0.035); if (p) p.setAttribute("fill", metalFill(s.shown)); if (h) { const hot = clamp((s.shown - 0.25) / 0.6); h.setAttribute("opacity", R2(0.15 + 0.55 * hot)); h.style.color = metalFill(s.shown); } };
    back = pz.folds ? "fold0" : "hammer";
    api.el._view = () => ({ phase: s.phase, h: s.h, ang: s.ang, sway: s.sway.amp, blows: st.blows, err: st.err, cur: st.cur, folds: s.foldN, fold: s.gd ? s.gd.strokes[0] : null });   // screen tests read the live state
    render(true);
    api.progress(0.05);
  }

  // ================================================================== SMELT
  function smeltView(api, pz, pc) {
    const dips = [], P = M.POT;
    let st = M.smeltRun(pz, dips), live = null, kb = null;
    const draw = () => {
      const pos = live ? live.held : [];
      api.draw(backdrop(api, "smelt")
        + `<ellipse class="mgc-pot-out" cx="${P.c[0]}" cy="${P.c[1] + 4}" rx="${P.r + 5}" ry="${P.r + 5}"/>`
        + `<circle class="mgc-melt" cx="${P.c[0]}" cy="${P.c[1]}" r="${P.r}" fill="url(#mgcMelt)"/><circle class="mgc-rim" cx="${P.c[0]}" cy="${P.c[1]}" r="${P.r}"/>`
        + `<g class="mgc-slag">${st.left.filter((b) => !b.gone).map((b, i) => `<path class="mgc-crust" data-i="${i}" d="${crust(b)}"/>`).join("")}</g>`
        + `<rect class="mgc-bucket" x="84" y="84" width="14" height="12" rx="2"/><text class="mgc-lbl" x="91" y="82">${T("Slag")}</text>`
        + `<g class="mgc-dips">${Array.from({ length: pz.dips }, (_, i) => `<circle class="mgc-pip${i < st.used ? " used" : ""}" cx="${R1(8 + i * 5)}" cy="8" r="1.8"/>`).join("")}<text class="mgc-lbl l" x="${R1(10 + pz.dips * 5)}" y="9.4">${T("dips")}</text></g>`
        + `<g class="mgc-skim" style="display:none"><circle r="3.6"/><path d="M0 0 L10 -10"/></g>`);
      api.setHint(esc(tr(pc ? "Drag through the slag and out over the rim (or the direction keys, Space to dip)" : "Drag the skimmer through the slag and out over the rim")) + ` · ${st.taken}/${pz.slag.length}`);
    };
    const crust = (b) => { const n = 7, pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = b.r * (0.8 + 0.25 * Math.sin(i * 2.3 + b.r * 7)); pts.push([b.x + Math.cos(a) * r, b.y + Math.sin(a) * r]); } return polyD(pts); };
    const skim = (p, on) => { const g = api.svg.querySelector(".mgc-skim"); if (!g) return; g.style.display = on ? "" : "none"; if (on) g.setAttribute("transform", `translate(${R1(p[0])} ${R1(p[1])})`); };
    /* the live dip: crusts the skimmer touches stick to it (two at a time) */
    const start = (p) => { if (st.used >= pz.dips) { nudge(api); return false; } live = { path: [p], held: [] }; skim(p, true); api.sfx("mg-skim"); return true; };
    const along = (p) => {
      if (!live) return;
      live.path.push(p); skim(p, true);
      st.left.forEach((b, i) => { if (!b.gone && !live.held.includes(i) && live.held.length < M.CARRY && Math.hypot(p[0] - b.x, p[1] - b.y) < b.r + 2) { live.held.push(i); api.haptic("tick"); api.sfx("mg-tick"); } });
      for (const i of live.held) { const el = api.svg.querySelector(`.mgc-crust[data-i="${i}"]`); if (el) el.setAttribute("transform", `translate(${R1(p[0] - st.left[i].x)} ${R1(p[1] - st.left[i].y)})`); }
      if (Math.hypot(p[0] - P.c[0], p[1] - P.c[1]) < P.r && live.path.length % 3 === 0) api.fx.burst(p[0], p[1], { n: 2, kind: "spark", speed: 20, c: [255, 200, 90], life: 300 });
    };
    const finish = () => {
      if (!live) return;
      dips.push(live.path); const was = st.taken; st = M.smeltRun(pz, dips);
      const got = st.taken - was, end = live.path[live.path.length - 1];
      live = null; skim(null, false);
      if (got) { api.impact(end[0], end[1], { power: 0.5 + 0.3 * got, kind: "fleck", sound: "mg-skim", col: [90, 90, 96], haptic: "good" }); pop(api, end[0], end[1] - 6, got > 1 ? "Two at once!" : "Skimmed", "good"); }
      else if (Math.hypot(end[0] - P.c[0], end[1] - P.c[1]) > P.r - 1) { pop(api, end[0], end[1] - 6, "Only metal on it", "poor"); api.sfx("mg-drip"); }
      draw();
      api.progress(st.taken / pz.slag.length);
      if (st.taken >= pz.slag.length || st.used >= pz.dips) setTimeout(() => api.done({ dips }), api.reduced ? 100 : 450);
    };
    api.el._view = () => ({ left: st.left.filter((b) => !b.gone).map((b) => [b.x, b.y, b.r]), used: st.used, taken: st.taken });
    draw();
    api.buttons([{ id: "pour", label: "Pour the ingot", primary: false, key: "Enter", on: () => api.done({ dips }) }]);
    api.pointer({ down(p) { start(p); }, move(p) { along(p); }, up() { finish(); } });
    if (pc) {
      api.keys((k, ev, d) => {
        if (!d) { api.press(k, false); return; }
        api.press(k, true);
        if (k === "Enter") return api.done({ dips });
        if (k === "Space") { if (kb && live) { finish(); kb = null; } else { kb = kb || [P.c[0], P.c[1]]; start(kb.slice()); } return; }
        const dir = C.DIR_KEYS[k]; if (!dir) return;
        const a = C.DIR_ANG[dir] * Math.PI / 180; kb = kb || [P.c[0], P.c[1]]; kb = [clamp(kb[0] + Math.cos(a) * 3, 4, 96), clamp(kb[1] + Math.sin(a) * 3, 4, 96)];
        if (live) along(kb.slice()); else skim(kb, true);
      }, (k) => !!C.DIR_KEYS[k] || k === "Space" || k === "Enter");
    }
  }

  // ================================================================== TAN / CUT
  function tanView(api, pz, pc) {
    let steady = false;
    const gd = guide(api, pz.tpl, (p) => p, { cls: "chalk" });
    api.stage.style.setProperty("--mgc-col", "#f3ead8");
    const hide = pz.wood ? `<path class="mgc-wood" d="M6 80 Q30 26 92 22 L96 34 Q36 44 14 90 Z"/>` : `<path class="mgc-hide" d="M10 22 Q24 6 50 10 Q78 4 92 20 Q98 50 90 80 Q74 96 50 92 Q22 98 8 78 Q2 50 10 22 Z"/>`;
    api.draw(backdrop(api, "tan") + hide + `<path class="mgc-hidegrain" d="M14 30 Q50 26 88 34 M12 52 Q50 48 90 56 M16 74 Q50 70 86 78"/>` + gd.html);
    gd.bind();
    api.setHint(esc(tr(pc ? "Hold the left button and cut along the chalk line (Shift steadies the knife)" : "Cut along the chalk line in one stroke, from the bright end")));
    let last = null;
    const ink = inkStroke(api, gd, (stk) => {
      if (C.pathLen(stk) < C.pathLen(pz.tpl.strokes[0]) * 0.4) { nudge(api); return false; }
      gd.fill(); api.sfx("mg-cut"); api.haptic("good");
      api.fx.bloom(50, 50, { r: 40, c: [255, 240, 210], a: 0.3 });
      setTimeout(() => api.done({ strokes: [stk] }), api.reduced ? 80 : 300);
    }, { tick: (p, d) => { if (d < 3) { api.sfx("mg-cut"); api.haptic("draw"); api.fx.burst(p[0], p[1], { n: 2, kind: "fleck", c: [120, 80, 50], speed: 12, life: 300 }); } } });
    api.pointer({
      down(p) { last = p; ink.down(p); },
      move(p, id, stk) { if (pc && steady && last) { p = [lerp(last[0], p[0], 0.45), lerp(last[1], p[1], 0.45)]; stk[stk.length - 1] = p; } last = p; ink.move(p, stk); },
      up(stk) { ink.up(stk); },
    });
    if (pc) api.keys((k, ev, d) => { if (k === "Shift") { steady = d; api.press("Shift", d); } }, (k) => k === "Shift");
  }

  // ================================================================== FACET
  function facetView(api, pz, pc) {
    const cuts = [], col = rgb(pz.col);
    api.stage.style.setProperty("--mgc-col", col);
    const draw = () => {
      api.draw(backdrop(api, "facet")
        + `<path class="mgc-gem" d="${polyD(pz.rim)}" style="fill:${rgb(pz.col, 0.28)}"/>`
        + cuts.map((c) => `<line class="mgc-facet" x1="${R1(c[0][0])}" y1="${R1(c[0][1])}" x2="${R1(c[c.length - 1][0])}" y2="${R1(c[c.length - 1][1])}"/>`).join("")
        + `<path class="mgc-gemstar" d="${pz.rim.map((p, i) => `M50 52 L${R1(p[0])} ${R1(p[1])}`).join(" ")}"/>`
        + pz.pts.map((p, i) => { const first = pz.pts.findIndex((q) => q === p); if (first !== i) return ""; const nums = pz.pts.map((q, k) => (q === p ? k + 1 : 0)).filter(Boolean); const on = nums.some((n) => n - 1 === cuts.length || (!pc && n - 1 === cuts.length + 1)), done = nums.every((n) => n - 1 < cuts.length);
          return `<g class="mgc-mark${on ? " next" : done ? " done" : ""}"><circle cx="${R1(p[0])}" cy="${R1(p[1])}" r="2.6"/><text x="${R1(p[0] + (p[0] < 50 ? -6 : p[0] > 50 ? 6 : 0))}" y="${R1(p[1] + (p[1] < 52 ? -4 : 7))}">${nums.join("·")}</text></g>`; }).join(""));
      api.setHint(esc(tr(pc ? "Click the marks in order: each click cuts a facet" : "Swipe straight from mark to mark, in order")) + ` · ${cuts.length}/${pz.pts.length - 1}`);
    };
    draw();
    const add = (c) => {
      cuts.push(c);
      const b = c[c.length - 1], want = pz.pts[cuts.length], m = dist(b, want);
      api.impact(b[0], b[1], { power: 0.5, kind: "spark", sound: "mg-chisel", col: pz.col, haptic: m < 2 ? "good" : "tick", n: 10 });
      api.fx.bloom(b[0], b[1], { r: 10, c: pz.col, a: 0.5 });
      if (m > 4) pop(api, b[0], b[1] - 5, "Off the mark", "poor");
      draw(); api.progress(cuts.length / (pz.pts.length - 1));
      if (cuts.length >= pz.pts.length - 1) { api.fx.burst(50, 52, { n: 30, kind: "mote", c: pz.col, speed: 50, life: 900 }); setTimeout(() => api.done({ cuts }), api.reduced ? 100 : 400); }
    };
    if (pc) {
      let from = null;
      api.pointer({ down(p) { if (!from) { from = p; api.sfx("mg-tick"); api.fx.bloom(p[0], p[1], { r: 6, c: pz.col, a: 0.6 }); return; } add([from, p]); from = p; } });
    } else {
      const ink = inkStroke(api, null, (stk) => { if (C.pathLen(stk) < 8) { nudge(api); return false; } add(stk); return false; }, { keep: false });
      api.pointer({ down(p) { ink.down(p); }, move(p, id, stk) { ink.move(p, stk); }, up(stk) { ink.up(stk); } });
    }
  }

  // ================================================================== BREW
  function brewView(api, pz, pc) {
    const s = { phase: "grind", grind: [], drops: [], order: [], squeeze: 0, held: null }, MO = { c: [50, 50], r: 30, r0: 9 };
    const lumpsAt = (turns) => Math.max(0, 6 - Math.floor((turns / pz.turns) * 6 + 1e-9));
    const items = () => pz.ids.map((id) => ({ id, name: (typeof D !== "undefined" && D.ITEMS[id] && D.ITEMS[id].name) || id }));
    const icon = (id, sz) => { try { return typeof ICONART !== "undefined" && ICONART.item ? ICONART.item(id, sz) : ""; } catch (e) { return ""; } };
    const grindScene = () => {
      const g = M.grindOf(s.grind), n = lumpsAt(g.turns), over = clamp((g.turns - pz.turns) / 1.2), lumps = [];
      for (let i = 0; i < n; i++) { const a = i * 1.9 + 0.4, r = 10 + (i % 3) * 5; lumps.push(`<circle class="mgc-lump" cx="${R1(50 + Math.cos(a) * r)}" cy="${R1(50 + Math.sin(a) * r)}" r="${R1(2.2 + (i % 2))}"/>`); }
      return backdrop(api, "brew")
        + `<circle class="mgc-mortar" cx="50" cy="52" r="36"/><circle class="mgc-bowl" cx="50" cy="50" r="${MO.r}"/>`
        + `<circle class="mgc-powder" cx="50" cy="50" r="${R1(14 + 10 * Math.min(1, g.turns / pz.turns))}" style="fill:${rgb(pz.col.map((v) => Math.round(v * (1 - 0.55 * over))), 0.55 + 0.35 * over)}"/>`
        + lumps.join("") + `<circle class="mgc-ring" cx="50" cy="50" r="${(MO.r + MO.r0) / 2}"/>`
        + `<text class="mgc-count" x="50" y="95">${n ? `${T("Lumps left")}: ${n}` : over > 0.15 ? T("Turning to paste!") : T("Fine powder")}</text>`;
    };
    const flaskScene = () => {
      const v = s.drops.reduce((a, d) => a + M.squeeze(d), 0), maxV = pz.line * 1.6, lvl = (x) => 86 - (x / maxV) * 48;
      return backdrop(api, "brew")
        + `<path class="mgc-flask" d="M38 20 H62 V34 Q80 44 80 66 Q80 90 50 90 Q20 90 20 66 Q20 44 38 34 Z"/>`
        + `<clipPath id="mgcFl"><path d="M38 20 H62 V34 Q80 44 80 66 Q80 90 50 90 Q20 90 20 66 Q20 44 38 34 Z"/></clipPath>`
        + `<rect class="mgc-liquid" clip-path="url(#mgcFl)" x="18" y="${R1(lvl(v))}" width="64" height="90" style="fill:${rgb(pz.col, 0.75)}"/>`
        + `<line class="mgc-line" x1="22" y1="${R1(lvl(pz.line))}" x2="78" y2="${R1(lvl(pz.line))}"/><text class="mgc-lbl" x="84" y="${R1(lvl(pz.line) + 1.4)}">${T("fill line")}</text>`
        + `<g class="mgc-dropper" transform="translate(50 ${R1(-2 + s.squeeze * 4)})"><rect x="-2" y="2" width="4" height="14" rx="1"/><ellipse class="mgc-bulb" cx="0" cy="0" rx="${R1(5.5 - s.squeeze * 2.4)}" ry="6"/></g>`
        + `<text class="mgc-lbl" x="12" y="12">${T(pc ? "Wheel" : "Pull the bulb down")}</text>`;
    };
    const mixScene = () => {
      const k = s.order.length, h = s.held, right = pz.order && h != null && pz.order[k] === h;
      const read = h == null ? "" : right ? `<path class="mgc-swirl" d="${lineD(Array.from({ length: 40 }, (_, i) => { const a = i * 0.45, r = 2 + i * 0.42; return [50 + Math.cos(a) * r, 60 + Math.sin(a) * r * 0.45]; }))}"/>` : `<g class="mgc-spit">${[0, 1, 2, 3, 4].map((i) => `<path d="M${40 + i * 5} 56 l${i % 2 ? 2 : -2} -8"/>`).join("")}</g>`;
      return backdrop(api, "brew")
        + `<path class="mgc-flask" d="M38 20 H62 V34 Q80 44 80 66 Q80 90 50 90 Q20 90 20 66 Q20 44 38 34 Z"/><ellipse class="mgc-surface" cx="50" cy="60" rx="22" ry="5" style="fill:${rgb(pz.col, 0.8)}"/>`
        + read
        + items().map((it, i) => { const used = s.order.includes(it.id), x = 12 + i * (76 / Math.max(1, pz.ids.length - 1)), cue = pz.read && !used && pz.order && pz.order[k] === it.id; return `<g class="mgc-ingr${used ? " used" : ""}${h === it.id ? " held" : ""}${cue ? " cue" : ""}" data-id="${esc(it.id)}" transform="translate(${R1(x)} 10)"><circle r="7"/><text y="12">${esc(tr(it.name)).slice(0, 18)}</text></g>`; }).join("");
    };
    const draw = () => { api.draw(s.phase === "grind" ? grindScene() : s.phase === "drops" ? flaskScene() : mixScene()); hint(); };
    const hint = () => {
      const k = s.phase === "grind" ? (pc ? "Grind with round mouse strokes until the last lump is gone" : "Grind round and round until the last lump is gone. Don't make paste")
        : s.phase === "drops" ? (pc ? "Wheel down squeezes the dropper, one notch a drop: fill to the line" : "Pull the bulb down and let go: deeper lets out more. Fill to the line")
          : pc ? "Hold an ingredient over the flask (hover) and read it: a calm swirl means now" : "Touch an ingredient and hold it over the flask: a calm swirl means now. Let go over the flask to add it";
      api.setHint(esc(tr(k)));
      api.buttons(s.phase === "grind" ? [{ id: "next", label: "Into the flask", primary: true, key: "Enter", on: () => next() }]
        : s.phase === "drops" ? [{ id: "next", label: pz.order ? "Next: the order" : "Finish the brew", primary: true, disabled: !s.drops.length, key: "Enter", on: () => next() }] : []);
    };
    const finish = () => api.done({ grind: s.grind, drops: s.drops, order: s.order });
    const next = () => {
      if (s.phase === "grind") { s.phase = "drops"; api.sfx("mg-pour"); api.progress(0.35); draw(); }
      else if (s.phase === "drops") { if (pz.order) { s.phase = "mix"; api.progress(0.7); draw(); } else finish(); }
    };
    let lastLumps = lumpsAt(0), gStroke = null, pull = null;
    const drop = (d) => {
      if (d < 0.03) return;
      s.drops.push(d); const n = Math.max(1, Math.round(M.squeeze(d)));
      for (let i = 0; i < n; i++) setTimeout(() => { api.sfx("mg-drip"); api.haptic("tick"); api.fx.burst(50, 30, { n: 3, kind: "mote", c: pz.col, speed: 10, g: 80, ang: 90, spread: 20, life: 500 }); }, i * (api.reduced ? 0 : 110));
      s.squeeze = 0; draw();
    };
    api.pointer({
      down(p) {
        if (s.phase === "grind") { gStroke = api.fx.trail(false); gStroke.add(p); s.grind.push([p]); api.sfx("mg-grind"); }
        else if (s.phase === "drops") pull = p;
        else { const el = [...api.svg.querySelectorAll(".mgc-ingr")].find((g) => { const m = /translate\(([\d.]+) ([\d.]+)\)/.exec(g.getAttribute("transform")); return m && Math.hypot(p[0] - +m[1], p[1] - +m[2]) < 9; }); if (el && !el.classList.contains("used")) { s.held = el.dataset.id; draw(); } }
      },
      move(p) {
        if (s.phase === "grind" && gStroke) {
          const cur = s.grind[s.grind.length - 1]; cur.push(p); gStroke.add(p);
          const g = M.grindOf(s.grind), n = lumpsAt(g.turns);
          if (cur.length % 5 === 0) { api.haptic("draw"); if (!api.reduced) api.fx.burst(p[0], p[1], { n: 1, kind: "mote", c: pz.col, speed: 6, life: 300 }); }
          if (cur.length % 14 === 0) api.sfx("mg-grind");
          if (n !== lastLumps) { lastLumps = n; api.sfx(n ? "mg-tick" : "mg-chime"); api.haptic(n ? "tick" : "good"); if (!n) pop(api, 50, 20, "Fine powder", "good"); draw(); }
          else if (g.turns > pz.turns + 0.5 && cur.length % 20 === 0) draw();
        } else if (s.phase === "drops" && pull) { s.squeeze = clamp((p[1] - pull[1]) / 20); const g = api.svg.querySelector(".mgc-dropper"); if (g) { g.setAttribute("transform", `translate(50 ${R1(-2 + s.squeeze * 4)})`); g.querySelector(".mgc-bulb").setAttribute("rx", R1(5.5 - s.squeeze * 2.4)); } }
        else if (s.phase === "mix" && s.held) { const g = api.svg.querySelector(".mgc-ingr.held"); if (g) g.setAttribute("transform", `translate(${R1(p[0])} ${R1(p[1])})`); }
      },
      up(stk) {
        if (s.phase === "grind") { if (gStroke) gStroke.end(); gStroke = null; }
        else if (s.phase === "drops" && pull) { pull = null; drop(s.squeeze); }
        else if (s.phase === "mix" && s.held) { const p = stk[stk.length - 1]; if (Math.hypot(p[0] - 50, p[1] - 60) < 24) add(s.held); s.held = null; draw(); }
      },
      hover(p) {
        if (!pc || s.phase !== "mix") return;
        const el = [...api.svg.querySelectorAll(".mgc-ingr")].find((g) => { const m = /translate\(([\d.]+) ([\d.]+)\)/.exec(g.getAttribute("transform")); return m && Math.hypot(p[0] - +m[1], p[1] - +m[2]) < 9; });
        const id = el && !el.classList.contains("used") ? el.dataset.id : null; if (id !== s.held) { s.held = id; draw(); }
      },
      wheel(dir) { if (s.phase === "drops" && dir > 0) drop(0.3); },
    });
    const add = (id) => {
      const right = pz.order[s.order.length] === id; s.order.push(id);
      api.impact(50, 60, { power: 0.6, kind: "mote", sound: right ? "mg-bubble" : "mg-hiss", col: right ? pz.col : [200, 200, 200], haptic: right ? "good" : "poor" });
      pop(api, 50, 44, right ? "It settles" : "It spits!", right ? "good" : "poor");
      api.progress(0.7 + 0.3 * s.order.length / pz.ids.length);
      if (s.order.length >= pz.ids.length) setTimeout(finish, api.reduced ? 100 : 450);
    };
    api.el._view = () => ({ phase: s.phase, turns: M.grindOf(s.grind).turns, drops: s.drops.reduce((a, d) => a + M.squeeze(d), 0), order: s.order.slice() });
    if (pc) api.keys((k, ev, d) => { if (!d) { api.press(k, false); return; } api.press(k, true); if (k === "Enter") { if (s.phase === "mix" && s.held) add(s.held); else next(); } else if (k === "S" && s.phase === "drops") drop(0.3); else if ((k === "Space") && s.phase === "mix" && s.held) { add(s.held); s.held = null; draw(); } }, (k) => k === "Enter" || k === "S" || k === "Space");
    draw();
  }

  // ================================================================== ENCHANT
  function enchantView(api, pz, pc) {
    const s = { phase: "trace", i: 0, traces: pz.glyphs.map(() => []), link: [], charge: pz.want.map(() => 0), gd: null };
    const col = rgb(pz.col);
    api.stage.style.setProperty("--mgc-col", col);
    const item = pz.kind === "jewel" ? `<circle class="mgc-item" cx="50" cy="44" r="22"/><circle class="mgc-item-in" cx="50" cy="44" r="14"/>`
      : pz.kind === "armor" ? `<path class="mgc-item" d="M28 22 L42 18 L50 26 L58 18 L72 22 L80 40 L72 50 L74 74 L26 74 L28 50 L20 40 Z"/>`
        : `<path class="mgc-item" d="M20 78 L26 72 L76 24 L84 18 L80 28 L32 78 Z"/><path class="mgc-item-in" d="M18 70 L30 82"/>`;
    const left = () => pz.motes - s.charge.reduce((a, b) => a + b, 0);
    const slotSvg = () => pz.slots.map((p, i) => {
      const w = pz.want[i], c = s.charge[i], ticks = Array.from({ length: w }, (_, k) => { const a = (-90 + (k + 0.5) * (360 / Math.max(w, 1))) * Math.PI / 180; return `<circle class="mgc-tick${k < c ? " on" : ""}" cx="${R1(p[0] + Math.cos(a) * 8.6)}" cy="${R1(p[1] + Math.sin(a) * 8.6)}" r="1.1"/>`; }).join("");
      const g = pz.glyphs[i], tr0 = s.traces[i].length;
      return `<g class="mgc-slot${tr0 ? " lit" : ""}${c > w ? " over" : ""}" data-i="${i}"><circle cx="${R1(p[0])}" cy="${R1(p[1])}" r="6.4"/>`
        + (tr0 ? `<path class="mgc-glyph-s" d="${g.strokes.map((st) => lineD(st.map(([x, y]) => [p[0] + (x - 50) * 0.11, p[1] + (y - 50) * 0.11]))).join(" ")}"/>` : `<text x="${R1(p[0])}" y="${R1(p[1] + 1.6)}">${i + 1}</text>`)
        + ticks + (c > w ? `<path class="mgc-crackle" d="M${R1(p[0] - 5)} ${R1(p[1] - 7)} l3 3 l-2 2 l4 3"/>` : "") + `</g>`;
    }).join("");
    const gem = () => `<g class="mgc-soul"><path d="M50 82 L58 88 L50 98 L42 88 Z"/><text x="62" y="92">${left()}</text></g>`;
    const draw = () => {
      let h = backdrop(api, "enchant") + `<g class="mgc-itemg">${item}</g>` + (pz.slots.length > 1 ? `<path class="mgc-linkguide" d="${lineD(pz.slots)}"/>` : "") + `<path class="mgc-link" d="${lineD(s.link)}"/>` + slotSvg() + gem();
      if (s.phase === "trace") {
        s.gd = guide(api, pz.glyphs[s.i], (p) => [50 + (p[0] - 50) * 0.62, 46 + (p[1] - 50) * 0.62], { numbers: true });
        h += `<rect class="mgc-veil" x="0" y="0" width="100" height="100"/><circle class="mgc-zoom" cx="50" cy="46" r="34"/>` + s.gd.html + `<text class="mgc-count" x="50" y="88">${T("Glyph")} ${s.i + 1}/${pz.glyphs.length}</text>`;
      }
      api.draw(h); if (s.gd && s.phase === "trace") s.gd.bind();
      const k = s.phase === "trace" ? "Trace the glyph from the bright dot" : s.phase === "link" ? "Link the slots in order: one stroke through 1, 2" + (pz.slots.length > 2 ? ", 3" : "")
        : pc ? "Click a slot to give it light, right click to take it back. The ticks show what each wants" : "Drag light from the soul gem onto a slot (tap a slot to take one back). The ticks show what each wants";
      api.setHint(esc(tr(k)));
      api.buttons(s.phase === "charge" ? [{ id: "bind", label: "Bind it", primary: !left(), key: "Enter", on: () => finish() }] : []);
    };
    const finish = () => { api.fx.bloom(50, 46, { r: 50, c: pz.col, a: 0.6 }); api.sfx("mg-rune"); setTimeout(() => api.done({ traces: s.traces, link: s.link, charge: s.charge }), api.reduced ? 100 : 380); };
    const afterTrace = () => {
      s.i++;
      if (s.i < pz.glyphs.length) { draw(); return; }
      s.phase = pz.slots.length > 1 ? "link" : "charge"; api.progress(0.5); draw();
    };
    const slotAt = (p) => pz.slots.findIndex((q) => dist(p, q) < 8);
    const give = (i, d) => { if (i < 0) return; if (d > 0 && (!left() || (pz.snap && s.charge[i] >= pz.want[i]))) { nudge(api); return; } if (d < 0 && !s.charge[i]) return; s.charge[i] += d; const p = pz.slots[i]; api.impact(p[0], p[1], { power: 0.4, kind: "mote", sound: d > 0 ? "mg-hum" : "mg-tick", col: pz.col, haptic: "tick", n: 8, shake: 0 }); draw(); api.progress(0.6 + 0.35 * (1 - left() / pz.motes)); };
    let ink = null, drag = null;
    api.pointer({
      right: pc,
      down(p, id, ev) {
        if (s.phase === "trace") { const tgt = s.i; ink = inkStroke(api, s.gd, (stk) => { if (tgt !== s.i || s.traces[tgt].length >= pz.glyphs[tgt].strokes.length) return false; const need = C.pathLen(s.gd.strokes[s.traces[tgt].length] || s.gd.strokes[0]); if (C.pathLen(stk) < need * 0.35) { nudge(api); return false; } s.traces[tgt].push(stk.map(([x, y]) => [50 + (x - 50) / 0.62, 50 + (y - 46) / 0.62])); s.gd.fill(s.traces[tgt].length - 1); api.sfx("mg-ink"); if (s.traces[tgt].length >= pz.glyphs[tgt].strokes.length) { api.sfx("mg-rune"); api.haptic("good"); const q = pz.slots[tgt]; api.fx.burst(50, 46, { n: 20, kind: "mote", c: pz.col, speed: 40, life: 700 }); setTimeout(afterTrace, api.reduced ? 60 : 300); } return true; }, { keep: true }); ink.down(p); return; }
        if (s.phase === "link") { ink = api.fx.trail(true); ink.add(p); s.link = [p]; return; }
        if (s.phase === "charge") {
          const i = slotAt(p);
          if (pc) { give(i, ev && ev.button === 2 ? -1 : 1); return; }
          if (i >= 0) { give(i, -1); return; }
          if (dist(p, [50, 89]) < 10) drag = api.fx.trail(false), drag.add(p);
        }
      },
      move(p, id, stk) {
        if (s.phase === "trace" && ink) ink.move(p, stk);
        else if (s.phase === "link" && ink) { ink.add(p); s.link.push(p); const i = slotAt(p); if (i >= 0) { const el = api.svg.querySelector(`.mgc-slot[data-i="${i}"]`); if (el && !el.classList.contains("hit")) { el.classList.add("hit"); api.sfx("mg-ink"); api.haptic("tick"); } } }
        else if (drag) drag.add(p);
      },
      up(stk) {
        if (s.phase === "trace" && ink) { ink.up(stk); ink = null; }
        else if (s.phase === "link" && ink) { ink.end(); ink = null; if (C.pathLen(s.link) < 15) { s.link = []; nudge(api); return; } s.phase = "charge"; api.sfx("mg-rune"); api.progress(0.6); draw(); }
        else if (drag) { drag.end(); drag = null; give(slotAt(stk[stk.length - 1]), 1); }
      },
    });
    if (pc) api.keys((k, ev, d) => { if (d && k === "Enter" && s.phase === "charge") finish(); }, (k) => k === "Enter");
    api.el._view = () => ({ phase: s.phase, i: s.i, charge: s.charge.slice(), left: left(), map: [0.62, 50, 46] });
    draw();
  }

  // ================================================================== CARVE
  function carveView(api, pz, pc) {
    const s = { i: 0, runes: pz.tpls.map(() => []), typed: pz.tpls.map(() => []) };
    api.stage.style.setProperty("--mgc-col", rgb(pz.col));
    let gd = null;
    const draw = () => {
      gd = guide(api, pz.tpls[s.i], (p) => [50 + (p[0] - 50) * 0.8, 48 + (p[1] - 50) * 0.8], { cls: "stone" });
      api.draw(backdrop(api, "carve") + `<path class="mgc-slab" d="M14 10 L86 8 L90 88 L10 90 Z"/><path class="mgc-slabedge" d="M14 10 L86 8 L90 88 L10 90 Z"/>`
        + pz.tpls.map((t, i) => (i < s.i ? `<path class="mgc-done-rune" d="${t.strokes.map((st) => lineD(st.map(([x, y]) => [8 + i * 10 + x * 0.08, 92 + y * 0.06]))).join(" ")}"/>` : "")).join("")
        + gd.html + `<text class="mgc-count" x="50" y="98">${T("Rune")} ${s.i + 1}/${pz.tpls.length}</text>`);
      gd.bind();
      api.setHint(esc(tr(pc ? "Carve each stroke with the mouse, or type it: a direction key, Space between strokes, Enter" : "Carve stroke 1, then 2… each in its arrow's direction")));
    };
    const next = () => { s.i++; api.progress(s.i / pz.tpls.length); if (s.i >= pz.tpls.length) { setTimeout(() => api.done(s.typed.some((x) => x.length) ? { typed: s.typed } : { runes: s.runes }), api.reduced ? 80 : 320); return; } setTimeout(() => { if (s.i < pz.tpls.length) { api.fx.clearTrails(); draw(); } }, api.reduced ? 0 : 260); };
    const chips = (p) => api.fx.burst(p[0], p[1], { n: 3, kind: "fleck", c: [150, 145, 135], speed: 22, life: 380 });
    const ink = inkStroke(api, { follow: (p) => gd.follow(p), html: "" }, (stk) => {
      if (s.i >= pz.tpls.length || s.runes[s.i].length >= pz.tpls[s.i].strokes.length) return false;
      const t = pz.tpls[s.i], j = s.runes[s.i].length, need = C.pathLen(t.strokes[j] || t.strokes[0]) * 0.8;
      if (C.pathLen(stk) < need * 0.4) { nudge(api); return false; }
      s.runes[s.i].push(stk.map(([x, y]) => [50 + (x - 50) / 0.8, 50 + (y - 48) / 0.8]));
      gd.fill(j); api.impact(stk[stk.length - 1][0], stk[stk.length - 1][1], { power: 0.45, kind: "fleck", sound: "mg-chisel", col: [170, 165, 150], haptic: "step", n: 8 });
      if (s.runes[s.i].length >= t.strokes.length) { api.sfx("mg-rune"); api.fx.bloom(50, 48, { r: 40, c: pz.col, a: 0.5 }); next(); }
      return true;
    }, { tick: (p, d) => { chips(p); if (d < 3) api.haptic("draw"); } });
    api.pointer({ down(p) { ink.down(p); }, move(p, id, stk) { ink.move(p, stk); }, up(stk) { ink.up(stk); } });
    api.el._view = () => ({ i: s.i, map: [0.8, 50, 48] });
    if (pc) {
      let pen = null;
      api.keys((k, ev, d) => {
        if (!d) { api.press(k, false); return; }
        api.press(k, true);
        const ty = s.typed[s.i], want = pz.glyphs[s.i];
        if (k === "Backspace") { ty.pop(); pen = null; }
        else if (k === "Space") { ty.push("|"); pen = null; }
        else if (k === "Enter") { while (ty.length < want.length) ty.push("·"); }
        else { const dir = C.DIR_KEYS[k]; if (!dir) return; ty.push(dir); const a = C.DIR_ANG[dir] * Math.PI / 180, st = pz.tpls[s.i].strokes[ty.filter((x) => x === "|").length] || pz.tpls[s.i].strokes[0], from = pen || [50 + (st[0][0] - 50) * 0.8, 48 + (st[0][1] - 50) * 0.8], to = [from[0] + Math.cos(a) * 18, from[1] + Math.sin(a) * 18]; const tl = api.fx.trail(true); tl.add(from); tl.add(to); tl.q = ty[ty.length - 1] === want[ty.length - 1] ? 1 : 0.25; tl.end(); pen = to; api.sfx("mg-chisel"); chips(to); }
        api.setHint(`<span class="mgr-tseq">${want.map((x, q) => `<i class="${q < ty.length ? (ty[q] === x ? "ok" : "bad") : q === ty.length ? "next" : ""}">${q < ty.length ? C.ARROW[ty[q]] || "·" : "·"}</i>`).join("")}</span> ${api.cap("Backspace")} ${api.cap("Enter")}`);
        if (ty.length >= want.length) { pen = null; api.sfx("mg-rune"); next(); }
      }, (k) => !!C.DIR_KEYS[k] || k === "Space" || k === "Enter" || k === "Backspace");
    }
    draw();
  }

  // ================================================================== WHET
  function whetView(api, pz, pc) {
    const passes = [];
    const blade = pz.armor ? `<path class="mgc-plate" d="M8 80 Q30 40 60 38 Q84 38 94 60 L92 86 Q60 70 30 82 Z" fill="url(#mgcSteel)"/>` : `<path class="mgc-blade" d="M6 74 L10 60 Q46 54 76 44 L96 30 L90 48 Q60 66 12 78 Z" fill="url(#mgcSteel)"/>`;
    const gd = guide(api, { id: "bevel", strokes: [pz.bevel] }, (p) => p, {});
    const draw = () => {
      api.draw(backdrop(api, "whet") + `<rect class="mgc-stone" x="4" y="86" width="92" height="10" rx="2" fill="url(#mgcStone)"/>` + blade + `<path class="mgc-shine" d="${lineD(pz.bevel)}" style="opacity:${R2(0.15 + 0.28 * passes.length)}"/>` + gd.html
        + Array.from({ length: pz.passes }, (_, i) => `<circle class="mgc-pip${i < passes.length ? " used" : ""}" cx="${R1(50 - (pz.passes - 1) * 3 + i * 6)}" cy="8" r="1.8"/>`).join(""));
      gd.bind();
      api.setHint(esc(tr(pc ? "Drag along the bevel from the heel to the tip" : "Stroke along the bevel, heel to tip")) + ` · ${passes.length}/${pz.passes}`);
    };
    const ink = inkStroke(api, gd, (stk) => {
      if (C.pathLen(stk) < C.pathLen(pz.bevel) * 0.4) { nudge(api); return false; }
      passes.push(stk); api.sfx("mg-whet"); api.haptic("good");
      const end = stk[stk.length - 1]; api.fx.burst(end[0], end[1], { n: 14, kind: "spark", c: [255, 240, 210], speed: 50, life: 400 });
      api.progress(passes.length / pz.passes);
      if (passes.length >= pz.passes) { api.fx.bloom(60, 50, { r: 40, c: [255, 250, 235], a: 0.6 }); setTimeout(() => api.done({ passes }), api.reduced ? 80 : 340); return true; }
      setTimeout(() => { api.fx.clearTrails(); draw(); }, api.reduced ? 0 : 220);
      return true;
    }, { tick: (p, d) => { if (d < 3) { api.haptic("draw"); if (!api.reduced) api.fx.burst(p[0], p[1], { n: 2, kind: "spark", c: [255, 230, 190], speed: 25, life: 250 }); } } });
    api.pointer({ down(p) { ink.down(p); api.sfx("mg-whet"); }, move(p, id, stk) { ink.move(p, stk); }, up(stk) { ink.up(stk); } });
    draw();
  }

  /* missing art: the props are drawn in code for now, tagged "to replace" (the workshop paintings behind them are real) */
  if (typeof ARTTODO !== "undefined") {
    ARTTODO.add("mg-craft-crucible", { size: "1024×1024, transparent", file: "mg-craft-crucible.webp", what: "Top-down: an iron crucible of glowing molten ore, a few grey slag crusts floating, a long-handled skimmer beside it (hand-painted, warm forge light)", where: "mg_craftview.js (the crafting mini-games, over the workshop painting)" });
    ARTTODO.add("mg-craft-mortar", { size: "1024×1024, transparent", file: "mg-craft-mortar.webp", what: "Top-down: a stone mortar and pestle with half-ground herbs, and a glass flask with a rubber-bulb dropper (hand-painted, alchemy lab light)", where: "mg_craftview.js (the crafting mini-games, over the workshop painting)" });
    ARTTODO.add("mg-craft-hide", { size: "1024×1024, transparent", file: "mg-craft-hide.webp", what: "A wolf hide stretched flat on a tanning frame, seen from the front, room for a chalk line (hand-painted)", where: "mg_craftview.js (the crafting mini-games, over the workshop painting)" });
    ARTTODO.add("mg-craft-runestone", { size: "1024×1024, transparent", file: "mg-craft-runestone.webp", what: "A smooth grey rune slab on the Rune table, front view, a chisel and mallet beside it (hand-painted)", where: "mg_craftview.js (the crafting mini-games, over the workshop painting)" });
    ARTTODO.add("mg-craft-whetstone", { size: "1536×512, transparent", file: "mg-craft-whetstone.webp", what: "A steel blade lying across a long whetstone, edge up, side view (hand-painted)", where: "mg_craftview.js (the crafting mini-games, over the workshop painting)" });
  }
  const VIEWS = { forge: forgeView, smelt: smeltView, tan: tanView, facet: facetView, brew: brewView, enchant: enchantView, carve: carveView, whet: whetView };
  for (const [k, f] of Object.entries(VIEWS)) { M.GAMES[k].view = (api, pz) => f(api, pz, false); M.GAMES[k].viewPC = (api, pz) => f(api, pz, true); }
  return { VIEWS, backdrop, guide };
})();
