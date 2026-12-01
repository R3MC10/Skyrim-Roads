/* mg_pc.js: the fight mini-games made for a PC: mouse and keyboard. [OURS] [mgpc]
   Owner (1 Dec 2026): "Minigames should be different on PC and phone." Survey: PC = mouse + keyboard controls,
   different mini-games per device, same difficulty on both (fair in mixed parties).
   - The phone games (mg_games.js) stay as they are. On a PC (a real mouse: hover + fine pointer, or Settings → Fights →
     Mini-game controls: PC) minigame.js plays the twin registered here (MINIGAME.registerPC) instead.
   - Same difficulty: every twin reads the SAME timing table as its phone game (MGGAMES.PRM: beat times, windows in ms,
     widths, hold times) and scores with the same tscore() into the same grade thresholds. Only the input changes:
     keys to press (Q W E R, A/D, arrows, Shift, Space, number keys) and mouse buttons (left/right, drag, aim).
     tests/test_mg_pc.js checks the tables are shared and runs a player model on both: grades match within a few %.
   - Every close path goes through K.finish (sets el._fin, drops FIGHTHOLD), exactly like the phone games.
   - Key caps and the mouse picture are drawn in code (placeholder art, ARTTODO "mg-keycaps").
     dagger: press the key shown on each beat (Q W E R) · sword: drag along the arc with the glint, let go at the end
     axe: hold right mouse (or Space) to wind up, let go at the top · mace: A or D, the way the mace swings, at the bottom
     greatsword: hold right mouse into the gold, then left click on the mark · battleaxe: hold Space to charge
     warhammer: F as the hammer meets the ring · spear: W to thrust when the gap lines up
     bow: aim with the mouse at the swaying target, hold left to draw, let go on the gold ring
     crossbow: the crosshair follows your mouse and shakes; click when it settles on the mark
     fists: left / right mouse button for the side that lights up · two blades: left mouse, then right mouse
     guard: the arrow key for the side the blow comes from · shield bash: Shift as the foe meets your shield
     shout: Space on every word · sneak: keep the mouse still, E while the foe looks away
     runes (fire, shock, Restoration, Illusion, staves): number keys in order · frost: hold Space, keep the mouse on the crystal
     Alteration: 1 2 3 turn the pieces · Conjuration: 1-5 the star, then hold Space · Mysticism: the key on the mirror point
     dual cast: left mouse for the left orb, right mouse for the right */
const MGPC = (() => {
  if (typeof MINIGAME === "undefined" || !MINIGAME.registerPC || typeof MGGAMES === "undefined" || !MGGAMES.PRM) return {};
  const { PRM, RUNES, tscore, pow, clamp } = MGGAMES;
  const R = (n) => (+n).toFixed(1);
  const rnd = () => (typeof VRAND === "function" ? VRAND() : Math.random());
  const sfx = (n) => { try { if (typeof SOUND !== "undefined" && SOUND.fx) SOUND.fx(n); } catch (e) { /* ignore */ } };
  if (typeof ARTTODO !== "undefined") ARTTODO.add("mg-keycaps", { size: "64×64 each (keys) · 64×80 (mouse L/R)", file: "mg-key-<name>.webp, mg-mouse-l.webp, mg-mouse-r.webp", what: "Painted key caps (Q W E R A D W F E Shift Space 1-5, arrows) and a mouse with the left/right button lit, hand-drawn Nordic style", where: "mg_pc.js (PC fight mini-games: the hint row under each game)" });

  /* ---- key caps: <kbd> drawn in CSS, the mouse as a small SVG with the pressed button lit */
  const MOUSE = (side) => `<svg viewBox="0 0 20 28" class="mgk-ms"><rect x="1.5" y="1.5" width="17" height="25" rx="8.5" class="mgk-body"/><path d="M10 1.5V11" class="mgk-split"/><path d="${side === "L" ? "M10 1.5A8.5 8.5 0 0 0 1.5 10V11H10z" : side === "R" ? "M10 1.5A8.5 8.5 0 0 1 18.5 10V11H10z" : ""}" class="mgk-btn"/>${side === "M" ? '<path d="M6 18l4 4 4-4M6 14l4-4 4 4" class="mgk-mv"/>' : ""}</svg>`;
  const NAMES = { LMB: "Left click", RMB: "Right click", MOVE: "Mouse", Left: "←", Right: "→", Up: "↑", Space: "Space", Shift: "Shift" };
  const cap = (k) => {
    if (k === "LMB" || k === "RMB" || k === "MOVE") return `<kbd class="mgk mgk-m" data-k="${k}" title="${MINIGAME.KIT.tr(NAMES[k])}">${MOUSE(k === "LMB" ? "L" : k === "RMB" ? "R" : "M")}</kbd>`;
    return `<kbd class="mgk${k.length > 1 ? " wide" : ""}" data-k="${k}">${NAMES[k] ? MINIGAME.KIT.tr(NAMES[k]) : k}</kbd>`;
  };
  /* key names from a KeyboardEvent: "Q", "1", "Space", "Shift", "Left" ... (by code first, so another layout still works) */
  function keyName(ev) {
    const c = ev.code || "";
    if (/^Key[A-Z]$/.test(c)) return c.slice(3);
    if (/^Digit\d$/.test(c)) return c.slice(5);
    if (/^Numpad\d$/.test(c)) return c.slice(6);
    if (c === "Space") return "Space";
    if (c === "ShiftLeft" || c === "ShiftRight") return "Shift";
    if (c === "ArrowLeft") return "Left"; if (c === "ArrowRight") return "Right"; if (c === "ArrowUp") return "Up"; if (c === "ArrowDown") return "Down";
    if (c === "Enter" || c === "NumpadEnter") return "Enter";
    const k = ev.key || "";
    if (k === " ") return "Space"; if (k === "Shift") return "Shift";
    if (k.startsWith("Arrow")) return k.slice(5);
    return k.length === 1 ? k.toUpperCase() : k;
  }

  /* ---- one PC game: picture, clock, keys + mouse buttons + mouse position → score */
  function pcgame(host, g, o, w, K, spec) {
    return new Promise((done) => {
      const el = K.shell(host, g, o, `<svg class="mgx mgpc" viewBox="0 0 100 100" aria-hidden="true">${spec.svg}</svg>`, spec.hint);
      el.classList.add("mg-pc");
      const inn = el.querySelector(".mg-in");
      if (inn) inn.insertAdjacentHTML("beforeend", `<div class="mgk-row" aria-hidden="true">${(spec.caps || []).map((k) => (k === "/" ? '<i class="mgk-or">/</i>' : cap(k))).join("")}</div>`);
      const t0 = K.now(); let raf = 0;
      const memo = new Map(), look = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
      const keys = new Set(spec.keys || []);
      const c = {
        el, w, g, svg: el.querySelector("svg"),
        t: () => K.now() - t0,
        q: (sel) => look("1" + sel, () => el.querySelector(sel)), qa: (sel) => look("*" + sel, () => [...el.querySelectorAll(sel)]),
        end: (score) => { if (el._fin) return; const gr = K.grade(clamp(score), g); if (gr.cls !== "poor") sfx(spec.sound || "swoosh"); K.finish(el, gr, done, stop); },
        progress: (p) => { if (o.onProgress) try { o.onProgress(clamp(p)); } catch (e) { /* ignore */ } },
        lit: (k, on) => { const kb = el.querySelector(`.mgk[data-k="${k}"]`); if (kb) kb.classList.toggle("on", !!on); },
        st: { mouse: null, btn: new Set() },
      };
      const safe = (fn, ...a) => { if (el._fin || !fn) return; try { fn(c, ...a); } catch (e) { console.error("minigame pc", g.id, e); c.end(0.5); } };
      const pt = (ev) => { const r = c.svg.getBoundingClientRect(); return { x: ((ev.clientX - r.left) / r.width) * 100, y: ((ev.clientY - r.top) / r.height) * 100 }; };
      const kd = (ev) => {
        if (el._fin) return;
        const k = keyName(ev);
        if (!keys.has(k)) return;
        ev.preventDefault(); ev.stopPropagation();
        if (ev.repeat) return;
        c.lit(k, true); safe(spec.key, k);
      };
      const ku = (ev) => {
        if (el._fin) return;
        const k = keyName(ev);
        if (!keys.has(k)) return;
        ev.preventDefault(); ev.stopPropagation();
        c.lit(k, false); safe(spec.keyup, k);
      };
      const btnOf = (ev) => (ev.button === 2 ? "RMB" : "LMB");
      const pd = (ev) => {
        ev.preventDefault(); ev.stopPropagation();
        try { el.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
        const b = btnOf(ev); c.st.btn.add(b); c.st.mouse = pt(ev); c.lit(b, true); safe(spec.mdown, c.st.mouse, b);
      };
      const pu = (ev) => { ev.preventDefault(); ev.stopPropagation(); const b = btnOf(ev); if (!c.st.btn.has(b)) return; c.st.btn.delete(b); c.st.mouse = pt(ev); c.lit(b, false); safe(spec.mup, c.st.mouse, b); };
      const pc = () => { for (const b of [...c.st.btn]) { c.st.btn.delete(b); c.lit(b, false); safe(spec.mup, null, b); } };
      const pm = (ev) => { const p = pt(ev); if (c.st.mouse) c.st.moved = (c.st.moved || 0) + Math.hypot(p.x - c.st.mouse.x, p.y - c.st.mouse.y); c.st.mouse = p; safe(spec.hover, p); };
      const cm = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
      el.addEventListener("pointerdown", pd);
      el.addEventListener("pointerup", pu);
      el.addEventListener("pointercancel", pc);
      el.addEventListener("pointermove", pm);
      el.addEventListener("contextmenu", cm);
      el.addEventListener("click", cm);
      addEventListener("keydown", kd, true); addEventListener("keyup", ku, true);
      function stop() { cancelAnimationFrame(raf); removeEventListener("keydown", kd, true); removeEventListener("keyup", ku, true); }
      if (spec.init) spec.init(c);
      const tick = () => {
        if (el._fin) return;
        if (c.t() > spec.limit) return c.end(spec.timeout ? spec.timeout(c) : 0);
        try { if (spec.frame) spec.frame(c); } catch (e) { console.error("minigame pc frame", g.id, e); return c.end(0.5); }
        if (!el._fin) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
  }
  const reg = (id, f) => MINIGAME.registerPC(id, f);
  const label = (x, y, t, cls = "mgx-t") => `<text class="${cls}" x="${x}" y="${y}">${t}</text>`;
  const avg = (a, n) => a.reduce((s, v) => s + v, 0) / n;

  // ------------------------------------------------------------------ weapons
  /* dagger: a key on every beat (Q W E R); the wrong key is a miss for that beat */
  reg("dagger", (host, g, o, w, K) => {
    const { beats, tol } = PRM.dagger(g, w), P = pow(g), POOL = ["Q", "W", "E", "R"];
    const seq = beats.map(() => POOL[Math.floor(rnd() * POOL.length)]);
    const xs = beats.map((_, i) => 25 + (50 / Math.max(1, beats.length - 1)) * i);
    return pcgame(host, g, o, w, K, {
      hint: P ? "Press each key on its beat: three quick ones" : "Press each key on its beat",
      limit: beats[beats.length - 1] + 450, keys: POOL, caps: POOL,
      svg: `<path class="mgx-line" d="M15 70H85"/>${xs.map((x, i) => `<g class="mgx-beat" data-i="${i}"><circle cx="${x}" cy="45" r="9"/>${label(x, 49, seq[i], "mgx-kt")}</g>`).join("")}<path class="mgx-blade" d="M50 92l-4-14h8z"/>`,
      init: (c) => { c.st.hits = []; },
      frame: (c) => { const t = c.t(); c.qa(".mgx-beat").forEach((d, i) => { const k = Math.abs(t - beats[i]); d.classList.toggle("on", k < 140); d.firstChild.setAttribute("r", R(9 + Math.max(0, 1 - k / 300) * 5)); }); },
      key: (c, k) => {
        const t = c.t(), i = c.st.hits.length; if (i >= beats.length) return;
        c.st.hits.push(k === seq[i] ? tscore(Math.abs(t - beats[i]), tol) : 0);
        c.q(`.mgx-beat[data-i="${i}"]`)?.classList.add(k === seq[i] ? "done" : "bad"); c.progress(c.st.hits.length / beats.length);
        if (c.st.hits.length >= beats.length) c.end(avg(c.st.hits, beats.length));
      },
      timeout: (c) => avg(c.st.hits, beats.length),
    });
  });
  /* sword: press on the start of the arc, drag along it with the glint, let go as it reaches the end */
  reg("sword", (host, g, o, w, K) => {
    const { D, T, tol } = PRM.sword(g, w);
    const at = (u) => { const a = 1 - u; return [a * a * 15 + 2 * a * u * 50 + u * u * 85, a * a * 75 + 2 * a * u * 12 + u * u * 75]; };
    const glint = (t) => at(Math.max(0, Math.min(1, (t - 300) / D)));
    return pcgame(host, g, o, w, K, {
      hint: "Hold the left button and drag along the arc with the glint, let go at the end",
      limit: T + 700, caps: ["LMB", "MOVE"],
      svg: `<path class="mgx-arc" d="M15 75Q50 12 85 75"/><circle class="mgx-end" cx="85" cy="75" r="8"/><circle class="mgx-glint" cx="15" cy="75" r="5"/><circle class="mgx-cur" cx="-20" cy="-20" r="3.5"/>`,
      init: (c) => { c.st.d = 0; c.st.n = 0; },
      frame: (c) => { const [x, y] = glint(c.t()); const gl = c.q(".mgx-glint"); gl.setAttribute("cx", R(x)); gl.setAttribute("cy", R(y)); c.q(".mgx-end").classList.toggle("on", Math.abs(c.t() - T) < tol); },
      mdown: (c, p, b) => { if (b === "LMB") { c.st.down = p; c.st.d = 0; c.st.n = 0; } },
      hover: (c, p) => { const m = c.q(".mgx-cur"); m.setAttribute("cx", R(p.x)); m.setAttribute("cy", R(p.y)); if (!c.st.down) return; const [x, y] = glint(c.t()); c.st.d += Math.hypot(p.x - x, p.y - y); c.st.n++; },
      mup: (c, p, b) => {
        if (b !== "LMB" || !c.st.down) return;
        const moved = p ? Math.hypot(p.x - c.st.down.x, p.y - c.st.down.y) > 14 : false, off = c.st.n ? c.st.d / c.st.n : 99;
        const follow = moved ? 1 - 0.15 * clamp((off - 14) / 16) : 0.85;   // the same 0.85..1 the phone's swipe gives
        c.end(tscore(Math.abs(c.t() - T), tol) * follow);
      },
    });
  });
  /* war axe: hold the right button (or Space) to wind up, let go at the very top */
  reg("axe", (host, g, o, w, K) => {
    const { Pd, tol } = PRM.axe(g, w);
    const start = (c) => { if (!c.st.h) c.st.h = c.t(); };
    const stopAt = (c) => { if (!c.st.h) return; c.end(tscore(Math.abs(c.t() - c.st.h - Pd / 2), tol)); };
    return pcgame(host, g, o, w, K, {
      hint: "Hold the right button (or Space) to wind up, let go at the top",
      limit: 3200, keys: ["Space"], caps: ["RMB", "/", "Space"],
      svg: `<path class="mgx-line" d="M50 88V14"/><path class="mgx-peak" d="M38 14H62"/><g class="mgx-head" transform="translate(0 0)"><path d="M50 82l-12-6v12z M50 82l12-6v12z"/></g>`,
      init: (c) => { c.st.h = 0; },
      frame: (c) => { if (!c.st.h) return; const u = (c.t() - c.st.h) / Pd, y = -68 * Math.sin(Math.PI * Math.min(1, u)); c.q(".mgx-head").setAttribute("transform", `translate(0 ${R(y)})`); c.q(".mgx-peak").classList.toggle("on", Math.abs(c.t() - c.st.h - Pd / 2) < tol); c.progress(Math.min(1, u * 2)); if (u > 1.05) c.end(0); },
      mdown: (c, p, b) => { if (b === "RMB") start(c); }, mup: (c, p, b) => { if (b === "RMB") stopAt(c); },
      key: start, keyup: stopAt,
      timeout: () => 0,
    });
  });
  /* mace: press A or D, the way the mace is swinging, as it goes through the bottom */
  reg("mace", (host, g, o, w, K) => {
    const { T, tol } = PRM.mace(g, w);
    const ang = (t) => 62 * Math.cos((2 * Math.PI * t) / T);
    return pcgame(host, g, o, w, K, {
      sound: "hit", hint: "Press A or D (the way it swings) as the mace goes through the bottom",
      limit: T * 2.3, keys: ["A", "D", "Left", "Right"], caps: ["A", "D"],
      svg: `<circle class="mgx-zone" cx="50" cy="84" r="10"/><g class="mgx-pend"><path class="mgx-line" d="M50 12V78"/><circle class="mgx-ball" cx="50" cy="82" r="8"/></g><circle class="mgx-pin" cx="50" cy="12" r="3"/><path class="mgx-dir" d="M40 94H60l-5-4M60 94l-5 4"/>`,
      frame: (c) => {
        const t = c.t(), a = ang(t); c.q(".mgx-pend").setAttribute("transform", `rotate(${R(a)} 50 12)`); c.q(".mgx-zone").classList.toggle("on", Math.abs(a) < 12);
        const right = Math.sin((2 * Math.PI * t) / T) > 0;   // the angle falling: the ball moves left to right
        c.q(".mgx-dir").setAttribute("transform", right ? "" : "rotate(180 50 94)");
      },
      key: (c, k) => {
        const t = c.t(), kk = Math.round((t - T / 4) / (T / 2)), near = T / 4 + kk * (T / 2), right = kk % 2 === 0;
        const want = right ? ["D", "Right"] : ["A", "Left"];
        c.end(tscore(Math.abs(t - near), tol) * (want.includes(k) ? 1 : 0.5));
      },
    });
  });
  /* greatsword: hold the right button into the gold, then a left click as the follow-through crosses the mark */
  reg("greatsword", (host, g, o, w, K) => {
    const { D1, D2, tol } = PRM.greatsword(g, w);
    const second = (c) => { const target = c.st.r + D2 * (74 - 32) / 60; c.end((c.st.s1 + tscore(Math.abs(c.t() - target), tol)) / 2); };
    return pcgame(host, g, o, w, K, {
      hint: "Hold the right button, let go in the gold, then left click on the mark",
      limit: 3600, caps: ["RMB", "LMB"],
      svg: `<rect class="mgx-tube" x="10" y="15" width="12" height="70" rx="5"/><rect class="mgx-band" x="8" y="22" width="16" height="9"/><rect class="mgx-fill" x="12" y="85" width="8" height="0"/><path class="mgx-line" d="M32 60H92"/><rect class="mgx-band b2" x="70" y="52" width="8" height="16"/><circle class="mgx-sweep" cx="32" cy="60" r="5"/>`,
      init: (c) => { c.st.h = 0; c.st.r = 0; c.st.s1 = null; },
      frame: (c) => {
        const t = c.t();
        if (c.st.h && c.st.s1 == null) { const u = Math.min(1.25, (t - c.st.h) / D1); const v = Math.min(1, u); c.q(".mgx-fill").setAttribute("y", R(85 - 70 * v)); c.q(".mgx-fill").setAttribute("height", R(70 * v)); c.el.classList.toggle("overheat", u > 1); if (u >= 1.25) { c.st.s1 = 0; c.st.r = t; } c.progress(u * 0.5); }
        if (c.st.s1 != null) { const u = (t - c.st.r) / D2; c.q(".mgx-sweep").setAttribute("cx", R(32 + 60 * Math.min(1, u))); if (u > 1.15) c.end(c.st.s1 / 2); }
      },
      mdown: (c, p, b) => { if (b === "RMB" && !c.st.h) c.st.h = c.t(); else if (b === "LMB" && c.st.s1 != null) second(c); },
      mup: (c, p, b) => { if (b === "RMB" && c.st.h && c.st.s1 == null) { const target = c.st.h + D1 * (85 - 26.5) / 70; c.st.s1 = tscore(Math.abs(c.t() - target), tol); c.st.r = c.t(); } },
      timeout: (c) => (c.st.s1 || 0) / 2,
    });
  });
  /* battleaxe: hold Space to charge, let go in the sweet spot; hold too long and it overheats */
  reg("battleaxe", (host, g, o, w, K) => {
    const { D, tol, spot } = PRM.battleaxe(g, w);
    return pcgame(host, g, o, w, K, {
      hint: "Hold Space to charge, let go in the sweet spot (not too long!)",
      limit: 3200, keys: ["Space"], caps: ["Space"],
      svg: `<rect class="mgx-tube" x="12" y="40" width="76" height="20" rx="8"/><rect class="mgx-band" x="${R(12 + 76 * (spot - tol))}" y="38" width="${R(76 * tol * 2)}" height="24"/><rect class="mgx-hot" x="${R(12 + 76 * 0.97)}" y="40" width="${R(76 * 0.03)}" height="20"/><rect class="mgx-fill" x="12" y="44" width="0" height="12" rx="5"/>`,
      init: (c) => { c.st.h = 0; },
      frame: (c) => { if (!c.st.h) return; const m = (c.t() - c.st.h) / D; c.q(".mgx-fill").setAttribute("width", R(76 * Math.min(1, m))); c.el.classList.toggle("overheat", m > 0.97); c.progress(Math.min(1, m)); if (m >= 1) c.end(0); },
      key: (c) => { if (!c.st.h) c.st.h = c.t(); },
      keyup: (c) => { if (!c.st.h) return; const m = (c.t() - c.st.h) / D; c.end(tscore(Math.abs(m - spot), tol)); },
      timeout: () => 0,
    });
  });
  /* warhammer: F as the falling hammer meets the ring */
  reg("warhammer", (host, g, o, w, K) => {
    const { D, tol, ring, tr } = PRM.warhammer(g, w);
    return pcgame(host, g, o, w, K, {
      sound: "hit", hint: "Press F as the hammer hits the ring",
      limit: 250 + D + 300, keys: ["F"], caps: ["F"],
      svg: `<ellipse class="mgx-zone" cx="50" cy="${ring + 6}" rx="22" ry="6"/><g class="mgx-ham"><rect x="38" y="0" width="24" height="12" rx="2"/><path class="mgx-line" d="M50 12V30"/></g>`,
      frame: (c) => { const u = Math.max(0, (c.t() - 250) / D), y = 8 + 80 * u * u - 6; c.q(".mgx-ham").setAttribute("transform", `translate(0 ${R(Math.min(90, y))})`); c.q(".mgx-zone").classList.toggle("on", Math.abs(c.t() - tr) < tol); },
      key: (c) => c.end(tscore(Math.abs(c.t() - tr), tol)),
    });
  });
  /* spear: W to thrust when the gap in the shields lines up with your point */
  reg("spear", (host, g, o, w, K) => {
    const { T, tol } = PRM.spear(g, w);
    const gx = (t) => 50 + 34 * Math.sin((2 * Math.PI * t) / T + 1.2);
    return pcgame(host, g, o, w, K, {
      hint: "Press W to thrust when the gap lines up",
      limit: T * 2, keys: ["W", "Up"], caps: ["W"],
      svg: `<rect class="mgx-wall l" x="0" y="22" width="40" height="14"/><rect class="mgx-wall r" x="60" y="22" width="40" height="14"/><path class="mgx-spear" d="M50 92V48l-4 6h8l-4-6"/>`,
      frame: (c) => { const x = gx(c.t()); c.q(".mgx-wall.l").setAttribute("width", R(Math.max(0, x - 10))); c.q(".mgx-wall.r").setAttribute("x", R(x + 10)); c.el.classList.toggle("lined", Math.abs(x - 50) < tol); },
      key: (c) => c.end(tscore(Math.abs(gx(c.t()) - 50), tol)),
    });
  });
  /* bow: aim with the mouse at the swaying target, hold the left button to draw, let go on the gold ring.
     The phone's score is cut by up to 30% by where the wind has the target; here by how far off your aim is.
     The PC sway (SWAY) is tuned so an average aim costs the same on average (tests/test_mg_pc.js). */
  const SWAY = { ax: 16, ay: 7, fx: 380, fy: 610, k: 17.5, s: 0.5 };   // k, s: the aim penalty, fitted so the bow is as hard as on a phone (tests/test_mg_pc.js)
  const swayPC = (t) => [SWAY.ax * Math.sin(t / SWAY.fx) * Math.cos(t / 900), SWAY.ay * Math.sin(t / SWAY.fy)];
  reg("bow", (host, g, o, w, K) => {
    const { draw, target, tol } = PRM.bow(g, w);
    const rad = (u) => (u <= 1 ? 46 - 38 * u : 8 + Math.min(38, (u - 1) * 60 + Math.sin(u * 20) * 3));
    return pcgame(host, g, o, w, K, {
      hint: "Aim with the mouse, hold the left button to draw, let go on the gold ring",
      limit: 4000, caps: ["MOVE", "LMB"],
      svg: `<g class="mgx-tgt"><circle class="mg-tg" cx="50" cy="50" r="${target}"/><circle class="mg-tgw" cx="50" cy="50" r="${target}" style="stroke-width:${R(tol * 2)}"/></g><g class="mgx-aim"><circle class="mg-ret" cx="50" cy="50" r="46"/><path class="mg-x" d="M50 44v12M44 50h12"/></g><path class="mgx-wind" d="M8 14h20M12 20h14"/>`,
      init: (c) => { c.st.h = 0; c.st.aim = { x: 50, y: 50 }; },
      hover: (c, p) => { c.st.aim = p; c.q(".mgx-aim").setAttribute("transform", `translate(${R(p.x - 50)} ${R(p.y - 50)})`); },
      frame: (c) => {
        const t = c.t(), [sx, sy] = swayPC(t);
        c.q(".mgx-tgt").setAttribute("transform", `translate(${R(sx)} ${R(sy)})`); c.q(".mgx-wind").setAttribute("transform", `translate(${R(sx * 1.5 + 13)} 0)`);
        if (!c.st.h) return;
        const u = (t - c.st.h) / draw; c.q(".mg-ret").setAttribute("r", R(rad(u))); c.progress(Math.min(1, u)); if (u > 2.4) c.end(0);
      },
      mdown: (c, p, b) => { if (b === "LMB" && !c.st.h) { c.st.h = c.t(); c.el.classList.add("drawing"); } },
      mup: (c, p, b) => {
        if (b !== "LMB" || !c.st.h) return;
        const t = c.t(), u = (t - c.st.h) / draw, r = u <= 1 ? 46 - 38 * u : 8 + Math.min(38, (u - 1) * 60), d = Math.abs(r - target);
        const base = d <= tol ? 1 - (d / tol) * 0.25 : Math.max(0, 0.6 - (d - tol) / 20);
        const [sx, sy] = swayPC(t), a = p || c.st.aim, off = Math.hypot(a.x - 50 - sx, a.y - 50 - sy);
        c.end(base * (1 - 0.3 * Math.min(1, (SWAY.s * Math.hypot(sx, sy) + off) / SWAY.k)));
      },
      timeout: () => 0,
    });
  });
  /* crossbow: the crosshair follows your mouse and shakes, settles, shakes again; click as it sits on the mark.
     Within 5 of the mark your aim counts as dead on, so steady hands score just like the phone. */
  reg("crossbow", (host, g, o, w, K) => {
    const { cyc, tol } = PRM.crossbow(g, w);
    const off = (t) => { const ph = (t % cyc) / cyc, amp = 2 + 22 * Math.abs(Math.cos(Math.PI * ph)); return [amp * Math.sin(t / 70), amp * Math.cos(t / 95)]; };
    const aimOf = (c) => { const a = c.st.aim || { x: 50, y: 50 }; return Math.hypot(a.x - 50, a.y - 50) <= 5 ? { x: 50, y: 50 } : a; };
    return pcgame(host, g, o, w, K, {
      hint: "Keep the mouse on the mark, click when the crosshair settles",
      limit: cyc * 2, caps: ["MOVE", "LMB"],
      svg: `<circle class="mgx-zone" cx="50" cy="50" r="${R(tol + 2)}"/><path class="mgx-mark" d="M50 46v8M46 50h8"/><g class="mgx-cross"><circle cx="50" cy="50" r="10" class="mgx-ring"/><path class="mg-x" d="M50 36v28M36 50h28"/></g>`,
      init: (c) => { c.st.aim = null; },
      hover: (c, p) => { c.st.aim = p; },
      frame: (c) => { const [x, y] = off(c.t()), a = aimOf(c), dx = a.x - 50 + x, dy = a.y - 50 + y; c.q(".mgx-cross").setAttribute("transform", `translate(${R(dx)} ${R(dy)})`); c.q(".mgx-zone").classList.toggle("on", Math.hypot(dx, dy) < tol); },
      mdown: (c, p, b) => { if (b !== "LMB") return; c.st.aim = p || c.st.aim; const [x, y] = off(c.t()), a = aimOf(c); c.end(tscore(Math.hypot(a.x - 50 + x, a.y - 50 + y), tol)); },
    });
  });
  /* fists: left or right mouse button for the side that lights up, on time */
  reg("fist", (host, g, o, w, K) => {
    const { n, win, start } = PRM.fist(g, w);
    const seq = Array.from({ length: n }, (_, i) => ((i === 0 ? rnd() < 0.5 : rnd() < 0.6) ? "L" : "R"));
    return pcgame(host, g, o, w, K, {
      hint: "Left or right click as each side lights up",
      limit: start + n * win + 300, caps: ["LMB", "RMB"],
      svg: `<rect class="mgx-side l" x="4" y="20" width="44" height="60" rx="8"/><rect class="mgx-side r" x="52" y="20" width="44" height="60" rx="8"/>${label(26, 55, "L")}${label(74, 55, "R")}`,
      init: (c) => { c.st.sc = []; },
      frame: (c) => { const i = Math.floor((c.t() - start) / win); c.q(".mgx-side.l").classList.toggle("on", seq[i] === "L"); c.q(".mgx-side.r").classList.toggle("on", seq[i] === "R"); if (i > c.st.sc.length && i <= n) while (c.st.sc.length < Math.min(n, i)) c.st.sc.push(0); if (c.st.sc.length >= n) c.end(avg(c.st.sc, n)); },
      mdown: (c, p, b) => {
        const t = c.t(), i = Math.floor((t - start) / win); if (i < 0 || i >= n || c.st.sc.length !== i) return;
        const side = b === "RMB" ? "R" : "L", mid = start + i * win + win / 2;
        c.st.sc.push(tscore(Math.abs(t - mid), win * 0.28) * (side === seq[i] ? 1 : 0.75));   // the wrong hand still lands, glancing c.progress(c.st.sc.length / n);
        if (c.st.sc.length >= n) c.end(avg(c.st.sc, n));
      },
      timeout: (c) => avg(c.st.sc, n),
    });
  });
  /* two blades: left click for the left blade, right click for the right, as each hits the line */
  const lanes = (P) => (host, g, o, w, K) => {
    const p = P(g, w), cast = !!p.band;
    const tl = cast ? null : 200 + p.D * p.at, trr = cast ? null : 200 + p.lag + p.D * p.at;
    const y = (t) => 90 - 80 * Math.min(1.2, Math.max(0, t / p.D));   // dual cast: the orbs rise
    return pcgame(host, g, o, w, K, {
      sound: cast ? "spell" : "swoosh", hint: cast ? "Left click for the left orb, right click for the right, on the line" : "Left click, then right click, as each blade hits the line",
      limit: cast ? p.D * 1.25 + p.lag : trr + 500, caps: ["LMB", "RMB"],
      svg: cast
        ? `<rect class="mgx-tube" x="18" y="8" width="20" height="84" rx="9"/><rect class="mgx-tube" x="62" y="8" width="20" height="84" rx="9"/><path class="mgx-zoneh" d="M10 ${p.band}H90"/><circle class="mgx-orbd l" cx="28" cy="90" r="7"/><circle class="mgx-orbd r" cx="72" cy="90" r="7"/>`
        : `<path class="mgx-line" d="M50 8V92"/><path class="mgx-zoneh" d="M6 ${R(10 + 80 * p.at)}H94"/><circle class="mgx-mk l" cx="27" cy="10" r="6"/><circle class="mgx-mk r" cx="73" cy="10" r="6"/>`,
      init: (c) => { c.st.L = null; c.st.R = null; },
      frame: (c) => {
        const t = c.t();
        if (cast) { c.q(".mgx-orbd.l").setAttribute("cy", R(Math.max(12, y(t)))); c.q(".mgx-orbd.r").setAttribute("cy", R(Math.max(12, y(t - p.lag)))); return; }
        c.q(".mgx-mk.l").setAttribute("cy", R(10 + 80 * Math.min(1.1, Math.max(0, (t - 200) / p.D)))); c.q(".mgx-mk.r").setAttribute("cy", R(10 + 80 * Math.min(1.1, Math.max(0, (t - 200 - p.lag) / p.D))));
      },
      mdown: (c, pt, b) => {
        const t = c.t(), side = b === "RMB" ? "R" : "L";
        if (c.st[side] != null) return;
        c.st[side] = cast ? tscore(Math.abs(y(side === "L" ? t : t - p.lag) - p.band), p.tol) : tscore(Math.abs(t - (side === "L" ? tl : trr)), p.tol);
        c.progress(((c.st.L != null) + (c.st.R != null)) / 2);
        if (c.st.L != null && c.st.R != null) c.end((c.st.L + c.st.R) / 2);
      },
      timeout: (c) => ((c.st.L || 0) + (c.st.R || 0)) / 2,
    });
  };
  reg("dual", (host, g, o, w, K) => lanes(() => PRM.dual(g, w))(host, g, o, w, K));
  reg("dualcast", (host, g, o, w, K) => { const pr = lanes(() => PRM.dualcast(g, w))(host, g, o, w, K); const el = host.lastElementChild; const col = (K.SCHOOLS[g.school] || {}).col; if (el && col) el.style.setProperty("--mgc", col); return pr; });

  // ------------------------------------------------------------------ moves
  /* guard: the blow comes from the left, the right or above; press that arrow as it meets your shield.
     The wrong side still catches half of it. */
  reg("guard", (host, g, o, w, K) => {
    const { kind, D, Rs, tol } = PRM.guard(g, w), sides = ["Left", "Right", "Up"], side = sides[Math.floor(rnd() * 3)];
    const rot = { Left: 0, Right: 180, Up: 90 }[side];
    const pic = {
      arrow: `<path d="M-10 0H6M6 0l-5-4M6 0l-5 4" class="mgx-arrow"/>`,
      claw: `<path d="M-8 -8l12 6M-9 0l13 2M-8 8l12 -2" class="mgx-claw"/>`,
      spell: `<circle r="6" class="mgx-orb"/>`,
      blade: `<path d="M-12 -2H6l4 2-4 2H-12z" class="mgx-bl"/>`,
    }[kind];
    const dist = (t) => 46 * (1 - Math.min(1.2, t / D));
    const dAt = (t) => Math.max(Rs, dist(t) + Rs * (1 - Math.min(1, t / D)));
    const tip = kind === "arrow" ? "Press the arrow key for the side the arrow comes from, as it arrives" : kind === "claw" ? "Press the arrow key for the side the claws come from" : kind === "spell" ? "Press the arrow key for the side the spell comes from" : "Press the arrow key for the side the blow comes from";
    return pcgame(host, g, o, w, K, {
      sound: "shield", hint: tip,
      limit: D * 1.2, keys: ["Left", "Right", "Up", "A", "D", "W"], caps: ["Left", "Up", "Right"],
      svg: `<circle class="mg-shield" cx="50" cy="50" r="${Rs}"/><circle class="mgx-zonering" cx="50" cy="50" r="${R(Rs + tol)}"/><g transform="rotate(${rot} 50 50)"><g class="mgx-in">${pic}</g></g>`,
      frame: (c) => { const d = Math.max(Rs - 6, dist(c.t()) + Rs * (1 - Math.min(1, c.t() / D))), y = kind === "spell" ? Math.sin(c.t() / 90) * 4 : 0; c.q(".mgx-in").setAttribute("transform", `translate(${R(50 - Math.max(Rs, d))} ${R(50 + y)})`); },
      key: (c, k) => { const s = { A: "Left", D: "Right", W: "Up" }[k] || k; c.end(tscore(Math.abs(dAt(c.t()) - Rs), tol) * (s === side ? 1 : 0.5)); },
    });
  });
  /* shield bash: Shift as the foe meets your shield */
  reg("bash", (host, g, o, w, K) => {
    const { D, contact, tol } = PRM.bash(g, w);
    const fx = (t) => 92 - (92 - 40) * Math.min(1.2, t / D);
    return pcgame(host, g, o, w, K, {
      sound: "shield", hint: "Press Shift to shove as the foe meets your shield",
      limit: D * 1.15, keys: ["Shift"], caps: ["Shift"],
      svg: `<path class="mgx-zoneh" d="M${contact} 20V80"/><rect class="mgx-shieldb" x="${contact - 10}" y="30" width="8" height="40" rx="3"/><g class="mgx-foe"><circle cx="0" cy="38" r="7"/><path d="M-6 46h12v26h-12z"/></g>`,
      frame: (c) => { const x = fx(c.t()); c.q(".mgx-foe").setAttribute("transform", `translate(${R(x)} 0)`); c.q(".mgx-zoneh").classList.toggle("on", Math.abs(x - contact) < tol); },
      key: (c) => c.end(tscore(Math.abs(fx(c.t()) - contact), tol)),
    });
  });
  /* shout: Space on the first word and on the last (one word: on the word and on its echo). In between, a word you
     skip costs a little; it's the first and the last beat that score, like the phone's hold-and-let-go. */
  reg("shout", (host, g, o, w, K) => {
    const { n, gap, b1, bEnd, tol } = PRM.shout(g, w), W = ["FUS", "RO", "DAH"];
    const beats = n > 1 ? Array.from({ length: n }, (_, i) => b1 + gap * i) : [b1, bEnd];
    const xs = Array.from({ length: n }, (_, i) => (n === 1 ? 50 : 20 + (60 / (n - 1)) * i));
    return pcgame(host, g, o, w, K, {
      sound: "shout", hint: n > 1 ? "Press Space on every word" : "Press Space as the word glows, and again on its echo",
      limit: bEnd + 600, keys: ["Space"], caps: ["Space"],
      svg: `${xs.map((x, i) => `<g class="mgx-word" data-i="${i}"><circle cx="${x}" cy="48" r="13"/>${label(x, 52, W[i] || "", "mgx-wt")}</g>`).join("")}${n === 1 ? `<circle class="mgx-echo" cx="50" cy="48" r="13"/>` : ""}`,
      init: (c) => { c.st.p = []; },
      frame: (c) => { const t = c.t(); c.qa(".mgx-word").forEach((d, i) => d.classList.toggle("on", Math.abs(t - (b1 + gap * i)) < 160)); const e = c.q(".mgx-echo"); if (e) { const u = Math.max(0, (t - b1) / (bEnd - b1)); e.setAttribute("r", R(13 + 20 * Math.min(1.3, u))); e.classList.toggle("on", Math.abs(t - bEnd) < tol); } },
      key: (c) => {
        const t = c.t(), i = c.st.p.length; if (i >= beats.length) return;
        const last = i === beats.length - 1; c.st.p.push(tscore(Math.abs(t - beats[i]), last ? tol * 1.15 : tol)); c.progress(c.st.p.length / beats.length);
        if (!last) return;
        const mid = c.st.p.slice(1, -1), skip = mid.filter((v) => v < 0.35).length;   // a middle word way off: -0.05 each
        c.end((c.st.p[0] + c.st.p[c.st.p.length - 1]) / 2 - skip * 0.05);
      },
      timeout: (c) => (c.st.p[0] || 0) / 2,
    });
  });
  /* sneak strike: keep the mouse still (a fidgety hand gets noticed) and press E while the foe looks away */
  reg("sneak", (host, g, o, w, K) => {
    const { wins, T, half } = PRM.sneak(g, w);
    const away = (t) => wins.find(([a, b]) => t >= a && t <= b);
    return pcgame(host, g, o, w, K, {
      sound: "dodge", hint: "Keep the mouse still, press E while the foe looks away",
      limit: T, keys: ["E"], caps: ["E"],
      svg: `<g class="mgx-eye"><path d="M20 40Q50 16 80 40Q50 64 20 40z" class="mgx-lid"/><circle cx="50" cy="40" r="8" class="mgx-iris"/></g><rect class="mgx-tube" x="15" y="76" width="70" height="8" rx="4"/><rect class="mgx-fill" x="15" y="76" width="0" height="8" rx="4"/>`,
      init: (c) => { c.st.noise = 0; },
      hover: (c, p) => { if (!away(c.t()) && c.st.last) { c.st.noise += Math.hypot(p.x - c.st.last.x, p.y - c.st.last.y); c.el.classList.toggle("noisy", c.st.noise > 25); } c.st.last = p; },
      frame: (c) => { const t = c.t(), a = away(t); c.el.classList.toggle("away", !!a); c.q(".mgx-fill").setAttribute("width", R(70 * (t / T))); },
      key: (c) => { const t = c.t(), a = away(t); if (!a) return c.end(0.2); const mid = (a[0] + a[1]) / 2; c.end(clamp(tscore(Math.abs(t - mid), half) - (t / T) * 0.25 - (c.st.noise > 25 ? 0.15 : 0))); },
    });
  });

  // ------------------------------------------------------------------ spells
  /* a rune: press its points' number keys in order (or click them) before it fizzles. Same score as the phone rune. */
  const runePC = (shape, col) => (host, g, o, w, K) => {
    const S = Object.assign({}, K.SCHOOLS[g.school] || K.SCHOOLS.Destruction, shape || {}), n = S.pts.length, limit = S.time * Math.min(1.6, w);
    const pts = S.pts.map(([x, y]) => [x, y]), KEYS = pts.map((_, i) => String(i + 1));
    const lines = S.circle ? `<circle class="mg-path" cx="50" cy="50" r="35"/>` : `<path class="mg-path" d="M${pts.map((p) => p.join(" ")).join(" L")}${n > 3 ? "" : " Z"}"/>`;
    const pr = pcgame(host, g, o, w, K, {
      sound: "spell", hint: "Press the number keys in order (or click the points)",
      limit, keys: KEYS, caps: KEYS,
      svg: `${lines}<circle class="mg-clock" cx="50" cy="50" r="47"/>${pts.map(([x, y], i) => `<g class="mg-pt" data-i="${i}"><circle cx="${x}" cy="${y}" r="8"/><text x="${x}" y="${y + 3}">${i + 1}</text></g>`).join("")}`,
      init: (c) => { c.st.next = 0; c.st.errs = 0; c.st.mark = () => c.qa(".mg-pt").forEach((d, i) => { d.classList.toggle("on", i === c.st.next); d.classList.toggle("done", i < c.st.next); }); c.st.mark(); },
      frame: (c) => {
        const t = c.t() / limit; c.q(".mg-clock").style.strokeDashoffset = (t * 295).toFixed(1);
        if (S.drift) c.qa(".mg-pt").forEach((d, i) => { const [bx, by] = S.pts[i], x = bx + Math.sin(c.t() / 500 + i * 1.7) * 6, y = by + Math.cos(c.t() / 600 + i) * 5; pts[i] = [x, y]; d.firstChild.setAttribute("cx", R(x)); d.firstChild.setAttribute("cy", R(y)); d.lastChild.setAttribute("x", R(x)); d.lastChild.setAttribute("y", R(y + 3)); });
      },
      key: (c, k) => hit(c, +k - 1),
      mdown: (c, p) => { if (!p) return; let best = -1, bd = 1e9; pts.forEach(([x, y], i) => { const d = Math.hypot(x - p.x, y - p.y); if (d < bd) { bd = d; best = i; } }); if (bd > 13) { c.st.errs++; return; } hit(c, best); },
      timeout: (c) => (c.st.next / n) * 0.3,
    });
    function hit(c, i) {
      if (i !== c.st.next) { c.st.errs++; return; }
      c.st.next++; c.qa(".mg-pt")[i]?.classList.add("pop"); c.st.mark(); c.progress(c.st.next / n);
      if (c.st.next >= n) { const left = Math.max(0, 1 - c.t() / limit); c.end(Math.max(0.36, Math.min(1, 0.45 + left * 0.9 - c.st.errs * 0.2))); }
    }
    if (col) { const el = host.lastElementChild; if (el && el.classList.contains("mg")) el.style.setProperty("--mgc", col); }
    return pr;
  };
  reg("destruction-fire", runePC(RUNES.fire, "#ff8a4a"));
  reg("destruction-shock", runePC(RUNES.shock, "#b9a8ff"));
  for (const id of ["restoration", "illusion", "staff"]) reg(id, runePC(null));
  /* frost: hold Space and keep the mouse on the drifting crystal until the frost fills */
  reg("destruction-frost", (host, g, o, w, K) => {
    const { need, rad } = PRM.frost(g, w);
    const cx = (t) => 50 + 18 * Math.sin(t / 520), cy = (t) => 48 + 12 * Math.cos(t / 680);
    const pr = pcgame(host, g, o, w, K, {
      sound: "frost", hint: "Hold Space (or the left button) and keep the mouse on the crystal",
      limit: 2800, keys: ["Space"], caps: ["Space", "/", "LMB", "MOVE"],
      svg: `<circle class="mgx-crys" cx="50" cy="48" r="${R(rad)}"/><circle class="mg-clock" cx="50" cy="50" r="47"/><circle class="mgx-finger" cx="-20" cy="-20" r="4"/>`,
      init: (c) => { c.st.in = 0; c.st.tot = 0; c.st.last = 0; c.st.hold = 0; },
      hover: (c, p) => { const fi = c.q(".mgx-finger"); fi.setAttribute("cx", R(p.x)); fi.setAttribute("cy", R(p.y)); },
      frame: (c) => {
        const t = c.t(), dt = t - c.st.last; c.st.last = t;
        const x = cx(t), y = cy(t); c.q(".mgx-crys").setAttribute("cx", R(x)); c.q(".mgx-crys").setAttribute("cy", R(y));
        if (c.st.hold > 0) { c.st.tot += dt; const m = c.st.mouse, inside = m && Math.hypot(m.x - x, m.y - y) <= rad ? 1 : 0; c.st.in += dt * inside; c.el.classList.toggle("onit", inside > 0.5); }
        c.q(".mg-clock").style.strokeDashoffset = R(295 * (1 - Math.min(1, c.st.tot / need)));
        c.progress(c.st.tot / need);
        if (c.st.tot >= need) c.end(0.25 + 0.75 * (c.st.in / c.st.tot));
      },
      key: (c) => { c.st.hold++; }, keyup: (c) => { c.st.hold = Math.max(0, c.st.hold - 1); },
      mdown: (c, p, b) => { if (b === "LMB") c.st.hold++; }, mup: (c, p, b) => { if (b === "LMB") c.st.hold = Math.max(0, c.st.hold - 1); },
      timeout: (c) => (c.st.tot ? 0.6 * (c.st.in / Math.max(1, c.st.tot)) * (c.st.tot / need) : 0),
    });
    const el = host.lastElementChild; if (el) el.style.setProperty("--mgc", "#9cd8ff");
    return pr;
  });
  /* Alteration: 1 2 3 turn the ward's pieces until each spike meets its dot (a click on a piece works too) */
  reg("alteration", (host, g, o, w, K) => {
    const { limit } = PRM.alteration(g, w), offs = [1 + Math.floor(rnd() * 2), 1 + Math.floor(rnd() * 2), 1];
    const seg = (i) => { const a0 = (i * 120 - 90 + 8) * Math.PI / 180, a1 = ((i + 1) * 120 - 90 - 8) * Math.PI / 180, r = 30; const am = ((i * 120 - 90 + 60) * Math.PI) / 180; return `M${R(50 + r * Math.cos(a0))} ${R(50 + r * Math.sin(a0))}A${r} ${r} 0 0 1 ${R(50 + r * Math.cos(a1))} ${R(50 + r * Math.sin(a1))}M${R(50 + r * Math.cos(am))} ${R(50 + r * Math.sin(am))}L${R(50 + 42 * Math.cos(am))} ${R(50 + 42 * Math.sin(am))}`; };
    const dot = (i) => { const am = ((i * 120 - 90 + 60) * Math.PI) / 180; return `<circle class="mgx-lock" cx="${R(50 + 44 * Math.cos(am))}" cy="${R(50 + 44 * Math.sin(am))}" r="3.5"/>`; };
    const num = (i) => { const am = ((i * 120 - 90 + 60) * Math.PI) / 180; return label(R(50 + 16 * Math.cos(am)), R(53 + 16 * Math.sin(am)), String(i + 1), "mgx-kt"); };
    const turn = (c, i) => {
      if (i < 0 || i > 2) return;
      if (c.st.o[i] % 4 === 0) c.st.extra++;
      c.st.o[i] = (c.st.o[i] + 1) % 4; c.st.paint();
      const ok = c.st.o.filter((v) => v % 4 === 0).length; c.progress(ok / 3);
      if (ok === 3) { const left = Math.max(0, 1 - c.t() / limit); c.end(Math.max(0.36, Math.min(1, 0.45 + left * 0.9 - c.st.extra * 0.15))); }
    };
    return pcgame(host, g, o, w, K, {
      sound: "spell", hint: "Press 1, 2 or 3 to turn a piece until its spike meets a dot",
      limit, keys: ["1", "2", "3"], caps: ["1", "2", "3"],
      svg: `<circle class="mgx-ghost" cx="50" cy="50" r="30"/>${[0, 1, 2].map(dot).join("")}${[0, 1, 2].map((i) => `<path class="mgx-piece" data-i="${i}" d="${seg(i)}"/>`).join("")}${[0, 1, 2].map(num).join("")}<circle class="mg-clock" cx="50" cy="50" r="47"/>`,
      init: (c) => { c.st.o = offs.slice(); c.st.extra = 0; c.st.paint = () => c.qa(".mgx-piece").forEach((p, i) => { p.setAttribute("transform", `rotate(${c.st.o[i] * 90} 50 50)`); p.classList.toggle("ok", c.st.o[i] % 4 === 0); }); c.st.paint(); },
      frame: (c) => { c.q(".mg-clock").style.strokeDashoffset = R(295 * (c.t() / limit)); },
      key: (c, k) => turn(c, +k - 1),
      mdown: (c, p) => { if (!p) return; const a = (Math.atan2(p.y - 50, p.x - 50) * 180 / Math.PI + 90 + 360) % 360; turn(c, Math.floor(a / 120) % 3); },
      timeout: (c) => c.st.o.filter((v) => v % 4 === 0).length / 3 * 0.3,
    });
  });
  /* Conjuration: 1-5 the star's points in order, then hold Space to open the portal and let go on the gold ring */
  reg("conjuration", (host, g, o, w, K) => {
    const { pts, hold, gold, tol, limit } = PRM.conjuration(g, w), KEYS = ["1", "2", "3", "4", "5"];
    return pcgame(host, g, o, w, K, {
      sound: "spell", hint: "Press 1 to 5 in order, then hold Space and let go on the gold ring",
      limit, keys: [...KEYS, "Space"], caps: [...KEYS, "Space"],
      svg: `<path class="mg-path" d="M${pts.map((p) => p.join(" ")).join("L")}Z"/>${pts.map(([x, y], i) => `<g class="mg-pt" data-i="${i}"><circle cx="${x}" cy="${y}" r="7"/><text x="${x}" y="${y + 3}">${i + 1}</text></g>`).join("")}<circle class="mgx-gold" cx="50" cy="52" r="${gold}"/><circle class="mgx-portal" cx="50" cy="52" r="0"/>`,
      init: (c) => { c.st.n = 0; c.st.h = 0; c.st.s1 = 0; c.st.mk = () => c.qa(".mg-pt").forEach((d, i) => { d.classList.toggle("on", i === c.st.n); d.classList.toggle("done", i < c.st.n); }); c.st.mk(); },
      frame: (c) => { if (!c.st.h) return; const r = Math.min(40, 40 * (c.t() - c.st.h) / hold); c.q(".mgx-portal").setAttribute("r", R(r)); c.progress(0.6 + 0.4 * Math.min(1, r / gold)); },
      key: (c, k) => {
        if (k !== "Space") {
          if (c.st.n >= pts.length) return;
          if (+k - 1 !== c.st.n) return;   // the phone also ignores a tap far from the next point
          c.st.n++; c.st.mk(); c.progress(c.st.n / pts.length * 0.6);
          if (c.st.n === pts.length) { c.st.s1 = Math.max(0.4, 1 - c.t() / (limit * 0.6)); c.el.classList.add("open"); }
          return;
        }
        if (c.st.n === pts.length && !c.st.h) c.st.h = c.t();
      },
      keyup: (c, k) => { if (k !== "Space" || !c.st.h) return; const r = Math.min(40, 40 * (c.t() - c.st.h) / hold); c.end((c.st.s1 + tscore(Math.abs(r - gold), tol)) / 2); },
      timeout: (c) => (c.st.n / pts.length) * 0.3,
    });
  });
  /* Mysticism: each mirror point has a key; press the key on the mirror image of the glowing point */
  reg("mysticism", (host, g, o, w, K) => {
    const { src, tgt, limit } = PRM.mysticism(g, w), POOL = ["Q", "W", "E"];
    const keyOf = POOL.slice(); for (let i = keyOf.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [keyOf[i], keyOf[j]] = [keyOf[j], keyOf[i]]; }
    return pcgame(host, g, o, w, K, {
      sound: "spell", hint: "Press the key on the mirror image of each glowing point",
      limit, keys: POOL, caps: POOL,
      svg: `<path class="mgx-mirror" d="M50 6V94"/>${src.map(([x, y], i) => `<g class="mgx-src" data-i="${i}"><circle cx="${x}" cy="${y}" r="7"/><text x="${x}" y="${y + 3}">${i + 1}</text></g>`).join("")}${tgt.map(([x, y], i) => `<g class="mgx-dstg" data-i="${i}"><circle class="mgx-dst" data-i="${i}" cx="${x}" cy="${y}" r="7"/>${label(x, y + 3, keyOf[i], "mgx-kt")}</g>`).join("")}<circle class="mg-clock" cx="50" cy="50" r="47"/>`,
      init: (c) => { c.st.n = 0; c.st.err = 0; c.st.mk = () => c.qa(".mgx-src").forEach((d, i) => d.classList.toggle("on", i === c.st.n)); c.st.mk(); },
      frame: (c) => { c.q(".mg-clock").style.strokeDashoffset = R(295 * (c.t() / limit)); },
      key: (c, k) => {
        if (keyOf[c.st.n] !== k) { c.st.err++; return; }
        c.q(`.mgx-dst[data-i="${c.st.n}"]`)?.classList.add("done"); c.st.n++; c.st.mk(); c.progress(c.st.n / 3);
        if (c.st.n >= 3) { const left = Math.max(0, 1 - c.t() / limit); c.end(Math.max(0.36, Math.min(1, 0.45 + left * 0.9 - c.st.err * 0.2))); }
      },
      timeout: (c) => (c.st.n / 3) * 0.3,
    });
  });

  return { keyName, SWAY, swayPC, pcgame };
})();
if (typeof module !== "undefined") module.exports = MGPC;
