/* warbeat_fx.js: the Warbeat's big moments on screen. [OURS] (warbeat stages 3 + 5) Design: COMBAT2.md §3, §5.
   One fixed layer over the fight screen (#wbfx, pointer-events none: it never takes a tap, and the fight screen's
   redraws never wipe it). The Drive's events (warbeat.js fire) drive everything here:
     move / act → big animated blows and spells drawn in gold ink on one canvas (slashes, crossing power strokes,
                  fire swirls, frost shards, a shock bolt, rising motes for heals, a ward ring), an ink impact ring and
                  droplets; heavy blows get a short HIT-STOP (the fight clock and the scene hold ~0.1 s) and a shake
     crack      → "Cracked!" ink cut-in, radial crack lines on the foe, the camera leans in (fightcam.js "brk")
     down       → "Knocked down!" stamp
     banner     → the camera looks at your side
     end        → the TALLY: plain numbers of what happened (fight time, damage dealt and taken, biggest hit, cracks,
                  knock-downs, banners raised) on the result card, and the same block on the rewards screen (ui.js)
                  above what you got. No stars, grades, scores or ranks, ever.
   Damage numbers keep fightnums.js's placement; on the bar they get flair (warbeat_ui.js tags them: bigger with the
   share of health, tilted, element colours, gold on a cracked foe).
   Sound hooks: every new moment plays a sound of the pack (SOUND.fx names in SFX).
   Cost: one canvas, drawn only while something plays (≤ 40 pieces, then the frame loop stops); DOM pieces are only the
   cut-ins. Reduce motion: no strokes, shakes or camera moves, short fades only. Battery saver: no strokes or shakes. */
const WBFX = (() => {
  const DOM = typeof document !== "undefined";
  const T = (t) => { if (typeof I18N === "undefined" || !I18N.tr || !I18N.lang || I18N.lang() !== "pl") return t; const r = I18N.tr(t); return r == null ? t : r; };
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const still = () => { try { if (typeof MOTION !== "undefined" && MOTION.reduced && MOTION.reduced()) return true; if (DOM && typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return true; } catch (e) { /* motion */ } return false; };
  const saver = () => { try { return typeof PERFMODE !== "undefined" && PERFMODE.saver && PERFMODE.saver(); } catch (e) { return false; } };
  const SFX = { crack: ["hit-crit", "clang"], down: ["knockdown"], heavy: ["hit-crit"], banner: ["ui-confirm"], line: ["ui-tap"], unleash: ["swing"], turn: ["turn-me"], tally: ["ui-confirm"] };
  const sfx = (k, dl = 0) => { try { if (typeof SOUND !== "undefined" && SOUND.fx) (SFX[k] || [k]).forEach((n, i) => SOUND.fx(n, dl + i * 0.06)); } catch (e) { /* no sound */ } };
  const cam = (kind, who) => { try { if (typeof FIGHTCAM === "undefined" || still() || saver()) return; if (kind === "focus") FIGHTCAM.focus(who); else FIGHTCAM.punch(kind, { focus: [who || "foe"] }); } catch (e) { /* no camera */ } };
  const CFG = { stop: { heavy: 110, crack: 160, hurt: 90 }, max: 40, life: 520 };
  let cur = null;   // { d, was: { ehp, hp, wave, fc } }

  // ------------------------------------------------------------------ the layer and its canvas
  function layer() {
    if (!DOM) return null;
    let el = document.getElementById("wbfx");
    if (!el) { el = document.createElement("div"); el.id = "wbfx"; el.setAttribute("aria-hidden", "true"); document.body.appendChild(el); }
    return el;
  }
  function put(html, ms, cls) {
    const L = layer(); if (!L) return null;
    const w = document.createElement("div"); w.className = "wbfxp " + (cls || ""); w.innerHTML = html;
    L.appendChild(w);
    setTimeout(() => w.remove(), ms);
    return w;
  }
  const ink = { cv: null, g: null, k: 1, pcs: [], raf: 0 };
  function canvas() {
    const L = layer(); if (!L) return null;
    if (!ink.cv || !ink.cv.isConnected) { ink.cv = document.createElement("canvas"); ink.cv.className = "wbink"; L.appendChild(ink.cv); ink.g = ink.cv.getContext("2d"); ink.w = 0; }
    const w = innerWidth, h = innerHeight, k = Math.min(1.5, devicePixelRatio || 1);
    if (ink.w !== w || ink.h !== h || ink.k !== k) { ink.cv.width = Math.round(w * k); ink.cv.height = Math.round(h * k); ink.w = w; ink.h = h; ink.k = k; }
    return ink.g;
  }
  /* where a side stands on screen: the painted scene's box, foes right, heroes left */
  function spot(side) {
    const sc = DOM && (document.querySelector("#tbf #tbscene") || document.querySelector("#tbf .tbstage"));
    const r = sc ? sc.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight * 0.5 };
    return side === "foe" ? { x: r.left + r.width * 0.7, y: r.top + r.height * 0.52, s: Math.max(40, Math.min(r.width, r.height) * 0.28) } : { x: r.left + r.width * 0.3, y: r.top + r.height * 0.55, s: Math.max(40, Math.min(r.width, r.height) * 0.26) };
  }
  const COL = { phys: ["#f6dc8f", "#8a5a1c"], fire: ["#ffb347", "#b83a12"], frost: ["#cdefff", "#3f7fa8"], shock: ["#e6e0ff", "#6d5bd6"], poison: ["#c5e88a", "#4f7a20"], heal: ["#fff1b8", "#c99a2e"], foe: ["#e5a080", "#6b1e10"], crack: ["#fff0c0", "#c88a20"] };
  /* a seeded wobble so strokes look hand-drawn but never jitter between frames */
  const wob = (i, j) => Math.sin(i * 12.9898 + j * 78.233) * 0.5;
  function add(p) { if (ink.pcs.length >= CFG.max) ink.pcs.shift(); p.t0 = performance.now(); ink.pcs.push(p); if (!ink.raf) ink.raf = requestAnimationFrame(draw); }
  function draw(now) {
    ink.raf = 0;
    const g = canvas(); if (!g) return;
    g.setTransform(ink.k, 0, 0, ink.k, 0, 0); g.clearRect(0, 0, ink.w, ink.h);
    ink.pcs = ink.pcs.filter((p) => now - p.t0 < (p.life || CFG.life));
    for (const p of ink.pcs) { const t = Math.max(0, Math.min(1, (now - p.t0) / (p.life || CFG.life))); try { PAINT[p.k](g, p, t); } catch (e) { /* one piece */ } }
    if (ink.pcs.length) ink.raf = requestAnimationFrame(draw);
  }
  const ease = (t) => 1 - (1 - t) * (1 - t);
  const PAINT = {
    /* a brush slash: drawn on in the first third, then it thins and fades */
    slash(g, p, t) {
      const a = Math.min(1, t * 3.2), fade = t < 0.35 ? 1 : 1 - (t - 0.35) / 0.65, { x, y, s, ang, c } = p;
      g.save(); g.translate(x, y); g.rotate(ang); g.globalAlpha = fade;
      const L = s * 1.5, n = 14;
      g.lineCap = "round"; g.strokeStyle = c[1]; g.lineWidth = s * 0.11 * (1 - t * 0.6);
      g.beginPath(); for (let i = 0; i <= n * a; i++) { const u = i / n, px = -L / 2 + L * u, py = -Math.sin(u * Math.PI) * s * 0.28 + wob(i, p.seed) * 2; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke();
      g.strokeStyle = c[0]; g.lineWidth = s * 0.05 * (1 - t * 0.6);
      g.beginPath(); for (let i = 0; i <= n * a; i++) { const u = i / n, px = -L / 2 + L * u, py = -Math.sin(u * Math.PI) * s * 0.28 - 2; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke();
      g.restore();
    },
    /* an ink ring where it lands, and droplets flung out */
    ring(g, p, t) {
      const e = ease(t), { x, y, s, c } = p;
      g.save(); g.globalAlpha = 1 - t; g.strokeStyle = c[0]; g.lineWidth = Math.max(1, s * 0.06 * (1 - t));
      g.beginPath(); g.arc(x, y, s * (0.2 + 0.7 * e), 0, Math.PI * 2); g.stroke();
      g.fillStyle = c[1];
      for (let i = 0; i < (p.n || 6); i++) { const an = (i / (p.n || 6)) * Math.PI * 2 + p.seed, r = s * (0.25 + 0.9 * e), px = x + Math.cos(an) * r, py = y + Math.sin(an) * r + e * e * s * 0.3; g.beginPath(); g.arc(px, py, Math.max(0.8, s * 0.04 * (1 - t)), 0, Math.PI * 2); g.fill(); }
      g.restore();
    },
    /* fire: three curling strokes rising around the target, embers */
    swirl(g, p, t) {
      const { x, y, s, c } = p, a = Math.min(1, t * 2.5);
      g.save(); g.globalAlpha = 1 - t * t; g.lineCap = "round";
      for (let k = 0; k < 3; k++) {
        g.strokeStyle = k === 1 ? c[0] : c[1]; g.lineWidth = s * (0.08 - k * 0.015);
        g.beginPath();
        for (let i = 0; i <= 18 * a; i++) { const u = i / 18, an = u * Math.PI * 2.2 + k * 2.1, r = s * (0.55 - 0.35 * u), px = x + Math.cos(an) * r, py = y + s * 0.3 - u * s * 0.9 + Math.sin(an) * r * 0.35; i ? g.lineTo(px, py) : g.moveTo(px, py); }
        g.stroke();
      }
      g.restore();
    },
    /* frost: shards out from the target */
    shards(g, p, t) {
      const { x, y, s, c } = p, e = ease(Math.min(1, t * 1.6));
      g.save(); g.globalAlpha = 1 - t; g.strokeStyle = c[0]; g.fillStyle = c[1]; g.lineWidth = 2;
      for (let i = 0; i < 7; i++) { const an = (i / 7) * Math.PI * 2 + p.seed, r0 = s * 0.15, r1 = s * (0.3 + 0.55 * e); g.beginPath(); g.moveTo(x + Math.cos(an - 0.08) * r0, y + Math.sin(an - 0.08) * r0); g.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); g.lineTo(x + Math.cos(an + 0.08) * r0, y + Math.sin(an + 0.08) * r0); g.closePath(); g.fill(); g.stroke(); }
      g.restore();
    },
    /* shock: a zigzag bolt from the caster to the target */
    bolt(g, p, t) {
      const { x0, y0, x, y, c } = p, n = 9;
      g.save(); g.globalAlpha = t < 0.5 ? 1 : 1 - (t - 0.5) * 2; g.lineJoin = "round";
      for (const [w, col] of [[7, c[1]], [3, c[0]]]) {
        g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0);
        for (let i = 1; i < n; i++) { const u = i / n; g.lineTo(x0 + (x - x0) * u + wob(i, p.seed + Math.floor(t * 6)) * 26, y0 + (y - y0) * u + wob(i + 3, p.seed) * 22); }
        g.lineTo(x, y); g.stroke();
      }
      g.restore();
    },
    /* heals: gold motes rising; wards: a ring of runes around your side */
    motes(g, p, t) {
      const { x, y, s, c } = p;
      g.save(); g.globalAlpha = 1 - t; g.fillStyle = c[0];
      for (let i = 0; i < 9; i++) { const px = x + wob(i, p.seed) * s * 1.2, py = y + s * 0.4 - t * s * (0.8 + 0.4 * ((i * 37) % 7) / 7); g.beginPath(); g.arc(px, py, 2 + (i % 3), 0, Math.PI * 2); g.fill(); }
      g.restore();
    },
    ward(g, p, t) {
      const { x, y, s, c } = p, e = ease(Math.min(1, t * 2));
      g.save(); g.globalAlpha = 1 - t; g.strokeStyle = c[0]; g.lineWidth = 2.5; g.beginPath();
      for (let i = 0; i <= 6; i++) { const an = (i / 6) * Math.PI * 2 - Math.PI / 2, r = s * (0.5 + 0.2 * e); i ? g.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r) : g.moveTo(x + Math.cos(an) * r, y + Math.sin(an) * r); }
      g.stroke(); g.restore();
    },
    /* a crack: jagged lines out from the foe's centre */
    crk(g, p, t) {
      const { x, y, s, c } = p, a = Math.min(1, t * 4);
      g.save(); g.globalAlpha = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4; g.lineCap = "round"; g.lineJoin = "round";
      for (const [w, col] of [[7, c[1]], [2.5, c[0]]]) {   // a dark wide stroke under a bright thin one (no blur: cheap on phones)
        g.strokeStyle = col; g.lineWidth = w;
        for (let k = 0; k < 6; k++) { const an = (k / 6) * Math.PI * 2 + p.seed; g.beginPath(); g.moveTo(x, y); for (let i = 1; i <= 4 * a; i++) { const r = s * 0.22 * i; g.lineTo(x + Math.cos(an + wob(i, k) * 0.5) * r, y + Math.sin(an + wob(k, i) * 0.5) * r); } g.stroke(); }
      }
      g.restore();
    },
  };

  // ------------------------------------------------------------------ hit-stop and shake
  let stopUntil = 0;
  /* the fight clock holds a moment on a heavy blow (warbeat_ui.js rate() reads stopped()) */
  function hitStop(ms) {
    if (!DOM || still() || saver()) return;
    stopUntil = Math.max(stopUntil, performance.now() + ms);
    const sc = DOM && document.querySelector("#tbf .tbstage");
    if (sc) { sc.classList.remove("wbshake"); void sc.offsetWidth; sc.classList.add("wbshake"); setTimeout(() => sc.classList.remove("wbshake"), 260); }
  }
  const stopped = () => DOM && typeof performance !== "undefined" && performance.now() < stopUntil;

  // ------------------------------------------------------------------ what a move looks like
  const spellOf = (a) => { const [k, id] = String(a || "").split(":"); return (k === "spell" || k === "dual" || k === "scroll") && typeof D !== "undefined" && D.SPELLS ? D.SPELLS[id] || null : null; };
  function strokeFor(a, dealt, healed, big, cracked) {
    if (!DOM || still() || saver()) return;
    const F = spot("foe"), H = spot("hero"), seed = Math.random() * 6;
    const sp = spellOf(a), el = sp && sp.element ? sp.element : null;
    const c = cracked ? COL.crack : COL[el] || COL.phys;
    if (healed > 0 && !(dealt > 0)) { add({ k: "motes", x: H.x, y: H.y, s: H.s, c: COL.heal, seed, life: 900 }); return; }
    if (sp && /ward|armor|allyward|allyarmor/.test(sp.kind || "")) { add({ k: "ward", x: H.x, y: H.y, s: H.s, c: COL.heal, seed, life: 700 }); return; }
    if (!(dealt > 0)) return;
    if (el === "fire") add({ k: "swirl", x: F.x, y: F.y, s: F.s, c, seed, life: 700 });
    else if (el === "frost") add({ k: "shards", x: F.x, y: F.y, s: F.s, c, seed, life: 620 });
    else if (el === "shock") add({ k: "bolt", x0: H.x + H.s * 0.4, y0: H.y - H.s * 0.3, x: F.x, y: F.y, c, seed, life: 420 });
    else {
      add({ k: "slash", x: F.x, y: F.y, s: F.s, ang: -0.6 + seed * 0.05, c, seed, life: 460 });
      if (a === "power_attack" || a === "bash" || big) add({ k: "slash", x: F.x, y: F.y + 4, s: F.s * 1.1, ang: 0.7, c, seed: seed + 1, life: 520 });
    }
    add({ k: "ring", x: F.x, y: F.y, s: F.s * (big ? 1.2 : 0.9), c, seed, n: big ? 9 : 6, life: 520 });
  }
  function hurtFor(taken, big) {
    if (!DOM || still() || saver() || !(taken > 0)) return;
    const H = spot("hero"), seed = Math.random() * 6;
    add({ k: "slash", x: H.x, y: H.y, s: H.s, ang: 0.5, c: COL.foe, seed, life: 420 });
    if (big) add({ k: "ring", x: H.x, y: H.y, s: H.s, c: COL.foe, seed, n: 7, life: 480 });
  }

  // ------------------------------------------------------------------ the moments
  const nameOf = (d, id) => { const x = d.F && d.F.get(id); let n = (x && x.name) || ""; try { if (typeof NAMES !== "undefined" && NAMES.foe) n = NAMES.foe(n); } catch (e) { /* old name */ } return T(n); };
  function crackIn(d, info) {
    if (!DOM) return;
    const calm = still() || saver();
    put(`<div class="wbcrackin${calm ? " still" : ""}"><svg class="wbcrks" viewBox="0 0 200 60" aria-hidden="true"><path d="M8 34 L48 26 L66 40 L98 18 L124 36 L150 22 L192 30" /><path d="M66 40 L72 54 M124 36 L130 50 M98 18 L94 6" /></svg><b>${esc(T("Cracked!"))}</b><small>${esc(nameOf(d, info.id))}</small></div>`, calm ? 700 : 1000, "crack");
    if (!calm) { const F = spot("foe"); add({ k: "crk", x: F.x, y: F.y, s: F.s, c: COL.crack, seed: Math.random() * 6, life: 900 }); }
    hitStop(CFG.stop.crack); cam("brk", "foe");
    sfx("crack");
  }
  function downIn(d, info) {
    if (!info.ok || !DOM) return;
    put(`<div class="wbdownin${still() ? " still" : ""}"><b>${esc(T("Knocked down!"))}</b></div>`, 900, "down");
    hitStop(CFG.stop.heavy); cam("heavy", "foe");
    sfx("down");
  }

  // ------------------------------------------------------------------ the tally: plain numbers, no ratings
  /* what happened in this fight (pure: node tests) */
  function tally(d) {
    const s = d.sess, f = s.f, t = d.stats || {};
    let dealt = 0, taken = 0;
    try { if (typeof COMBAT2 !== "undefined" && COMBAT2.tally) { const c = COMBAT2.tally(s); dealt = c.dealt; taken = c.taken; } } catch (e) { /* counted below */ }
    if (!dealt) dealt = Math.round(t.dealt || 0);
    if (!taken) taken = Math.round(t.taken || 0);
    return { ms: Math.round(d.t || 0), dealt, taken, best: Math.round(t.best || 0), cracks: d.cracks || 0, downs: t.downs || 0, banners: t.banners || 0, moves: t.moves || 0, won: !!f.won, escaped: !!f.escaped };
  }
  const clock = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  /* the rows (the result card in the fight and the rewards screen share them) */
  function tallyRows(t) {
    const rows = [[clock(t.ms), "Fight time"], [t.dealt, "Damage dealt"], [t.taken, "Damage taken"], [t.best, "Biggest hit"], [t.cracks, "Cracks"]];
    if (t.downs) rows.push([t.downs, "Knock-downs"]);
    if (t.banners) rows.push([t.banners, "Banners raised"]);
    return rows;
  }
  function tallyHTML(t) {
    if (!t) return "";
    return `<div class="wbtally" role="group" aria-label="${esc(T("How it went"))}"><h3>${esc(T("How it went"))}</h3><div class="wbtrows">${tallyRows(t).map(([v, l]) => `<span><b class="num">${esc(String(v))}</b><small>${esc(T(l))}</small></span>`).join("")}</div></div>`;
  }
  /* the fight's own result card (combat2.js c2res): the bar's numbers instead of rounds */
  function onCard(el, d) {
    const card = el && el.querySelector(".c2res .c2rescard"); if (!card || card.dataset.wb) return;
    const t = d.sess.f.wbTally || tally(d);
    card.dataset.wb = "1";
    const r = card.querySelector(".c2resr"); if (r) r.textContent = clock(t.ms);
    const st = card.querySelector(".c2resst");
    if (st) st.outerHTML = `<div class="c2resst wbtrows">${tallyRows(t).slice(1).map(([v, l]) => `<span><b class="num">${esc(String(v))}</b><small>${esc(T(l))}</small></span>`).join("")}</div>`;
  }

  // ------------------------------------------------------------------ wiring
  function attach(d) {
    detach();
    const s = d.sess, f = s.f;
    d.stats = { dealt: 0, taken: 0, best: 0, downs: 0, banners: 0, moves: 0 };
    const snap = () => ({ ehp: f.ehp, hp: f.hp, wave: s.wave, fc: s.field && s.field.cur });
    let was = snap();
    const on = (kind, info) => {
      if (!cur || cur.d !== d) return;
      try {
        if (kind === "move" || kind === "act") {
          const same = s.wave === was.wave && (!s.field || s.field.cur === was.fc);
          const dealt = same ? Math.max(0, was.ehp - f.ehp) : 0, taken = Math.max(0, was.hp - f.hp), healed = Math.max(0, f.hp - was.hp);
          const max = Math.max(1, s.ehpMax || 1), mh = typeof G !== "undefined" && G.maxHealth ? G.maxHealth(f.s) : 100;
          const x = typeof WBSTRAIN !== "undefined" && d.F ? WBSTRAIN.cur(d) : null, cracked = !!(x && x.crack > 0);
          const id = info.id || (kind === "move" ? "me" : ""), foe = /^foe/.test(id);
          if (!foe) { d.stats.dealt += dealt; if (kind === "move") { d.stats.moves++; d.stats.best = Math.max(d.stats.best, dealt); } }
          d.stats.taken += taken;
          if (kind === "move" || (!foe && dealt > 0)) {
            const big = dealt >= max * 0.12;
            strokeFor(kind === "move" ? info.a : "attack", dealt, kind === "move" ? healed : 0, big, cracked);
            if (kind === "move" && (info.a === "power_attack" || big)) { hitStop(CFG.stop.heavy); cam("heavy", "foe"); sfx("heavy"); }
          }
          if (foe && taken > 0) { const big = taken >= mh * 0.15; hurtFor(taken, big); if (big) hitStop(CFG.stop.hurt); }
          was = snap();
        } else if (kind === "crack") { crackIn(d, info); was = snap(); }
        else if (kind === "down") { if (info.ok) d.stats.downs++; downIn(d, info); }
        else if (kind === "banner") { d.stats.banners++; cam("focus", "hero"); sfx("banner"); }
        else if (kind === "round" || kind === "start") was = snap();
        else if (kind === "end") { f.wbTally = tally(d); sfx("tally", 0.4); }
      } catch (e) { console.warn("warbeat fx", e); }
    };
    d.on(on);
    cur = { d };
  }
  function detach() { cur = null; stopUntil = 0; ink.pcs = []; if (ink.raf && DOM) cancelAnimationFrame(ink.raf); ink.raf = 0; if (DOM) { const L = document.getElementById("wbfx"); if (L) L.querySelectorAll(".wbfxp").forEach((n) => n.remove()); if (ink.g) ink.g.clearRect(0, 0, ink.cv.width, ink.cv.height); } }

  return { CFG, attach, detach, layer, put, tally, tallyHTML, tallyRows, onCard, stopped, hitStop, sfx, clock, get live() { return ink.pcs.length; } };
})();
if (typeof module !== "undefined") module.exports = WBFX;
