/* fightwarm.js — FIGHTWARM: get a fight ready before it starts, so the first frames and the first moves don't stutter.
   [fightwarm] Remigiusz, Dec 2026: "When entering combat the game should load up correctly so we don't get stutters and
   FPS drops when doing something for the first time."

   WHY: the first time a fight screen draws, a lot of one-time work lands in the same few frames (measured on a slow phone,
   tests/firsttime_ui.py): the painted scene's pictures arrive mid-fight (the stage first draws the plain background, then
   everything is drawn a second time in the scene's light, and every picture arriving refreshes the screens), every painted
   body part is shrunk to the size it's shown at and baked in the scene's light (rig.js level/pic, riglook.js bake), the
   backdrop is decoded and uploaded to the graphics chip (glrender.js), and the foe's picture is decoded.
   None of that depends on what happens in the fight, so it can be done earlier, a little at a time, while nothing else
   is going on (requestIdleCallback slices of a few ms).

   WHEN:
     - on the road (light): the painted scene for where you are, its pictures decoded; your own figure and your follower's
       pre-shrunk and baked in that scene's light.
     - something is about to start a fight (a road encounter or an event card is open, a dungeon room): the same, plus the
       foe's picture and painted figure, and the backdrop uploaded to the GPU layer the fight will take over (glrender).
   Nothing here draws anything visible or changes how anything looks: it only fills the same caches the fight screen
   fills on its own (same pictures, same sizes, same scene light), earlier. Everything is skipped when the game is
   hidden, mid-fight, or in node tests. ?nowarm in the address turns it off (for measuring).

   Hook: ui.js tick() calls FIGHTWARM.tick(S) (cheap; it plans at most every 1.5 s). fightart.js needs no change: the
   scales the fighters are really drawn at are read from PAINTRIG.fight (wrapped here, sampled now and then) and kept.

   API: FIGHTWARM.tick(S) · FIGHTWARM.warm(S, {foe, gpu}) (plan now) · FIGHTWARM.stats() (tests) · FIGHTWARM.on() */
const FIGHTWARM = (() => {
  const HAS_DOM = typeof document !== "undefined" && typeof window !== "undefined";
  let off = !HAS_DOM;
  let noHold = false;
  try { if (HAS_DOM && /[?&]nowarm\b/.test(location.search)) off = true; if (HAS_DOM && /[?&]nohold\b/.test(location.search)) noHold = true; } catch { /* no location */ }
  const st = { planned: 0, done: 0, slices: 0, ms: 0, rig: 0, pics: 0, gpu: 0, foe: 0, skipped: 0, last: "" };
  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
  // the modules used (top-level consts aren't on window, so each is looked up by name here)
  const MOD = {
    PAINTRIG: () => (typeof PAINTRIG !== "undefined" ? PAINTRIG : undefined),
    COMBAT2: () => (typeof COMBAT2 !== "undefined" ? COMBAT2 : undefined),
    FITCANVAS: () => (typeof FITCANVAS !== "undefined" ? FITCANVAS : undefined),
    FIGHTSET: () => (typeof FIGHTSET !== "undefined" ? FIGHTSET : undefined),
    TB: () => (typeof TB !== "undefined" ? TB : undefined),
    ASSETS: () => (typeof ASSETS !== "undefined" ? ASSETS : undefined),
    BSCENE: () => (typeof BSCENE !== "undefined" ? BSCENE : undefined),
    GLR: () => (typeof GLR !== "undefined" ? GLR : undefined),
    HEROART: () => (typeof HEROART !== "undefined" ? HEROART : undefined),
    RIGLOOK: () => (typeof RIGLOOK !== "undefined" ? RIGLOOK : undefined),
    FIGHTART: () => (typeof FIGHTART !== "undefined" ? FIGHTART : undefined),
    FOERIG: () => (typeof FOERIG !== "undefined" ? FOERIG : undefined),
    FOEGROUPS: () => (typeof FOEGROUPS !== "undefined" ? FOEGROUPS : undefined),
    FOELOOK: () => (typeof FOELOOK !== "undefined" ? FOELOOK : undefined),
    FIGART: () => (typeof FIGART !== "undefined" ? FIGART : undefined),
    PARTY: () => (typeof PARTY !== "undefined" ? PARTY : undefined),
  };
  const G_ = (n) => { try { return MOD[n](); } catch { return undefined; } };
  const has = (n) => G_(n) !== undefined;

  /* ---- the scales the fighters are drawn at (screen pixels per figure unit), learned from real fights ---- */
  const SK = "rotn_fw_sc";
  let SC = {};   // who-class ("me" | "foe" | "foew" | "ally") -> [scale, ...] (a few, rounded)
  try { SC = JSON.parse(localStorage.getItem(SK) || "{}") || {}; } catch { SC = {}; }
  let scDirty = false, wrapped = false, nCall = 0;
  const cls = (who) => (!who || who === "me" ? "me" : /^foew/.test(who) ? "foew" : /^foe/.test(who) ? "foe" : "ally");
  function noteScale(who, g) {
    try {
      const T = g.getTransform(), s = Math.sqrt(Math.abs(T.a * T.d - T.b * T.c)); if (!(s > 0.3 && s < 40)) return;
      const r = Math.round(s * 4) / 4, c = cls(who), L = SC[c] || (SC[c] = []);
      if (L.some((x) => Math.abs(x - r) / r < 0.12)) return;   // pic() picks one of 5 halving levels: near scales share it
      L.unshift(r); if (L.length > 4) L.length = 4; scDirty = true;
    } catch { /* no transform */ }
  }
  function wrapRig() {
    if (wrapped || !has("PAINTRIG")) return; wrapped = true;
    const R = G_("PAINTRIG"), f0 = R.fight;
    R.fight = function (g, look, o, sp) {   // every 25th figure drawn in a fight: note its scale (cheap)
      if (!busy && (++nCall % 25 === 1) && fighting()) noteScale(o && o.who, g);   // only the fight's own figures
      return f0.apply(this, arguments);
    };
  }
  function saveScales() { if (!scDirty) return; scDirty = false; try { localStorage.setItem(SK, JSON.stringify(SC)); } catch { /* storage blocked */ } }
  /* first time ever (nothing learned): the stage's own sums (fightart.js mount: width clamped 300..520, height x0.66,
     150 drawing units tall, backing pixels = box x density) */
  function guessScale() {
    let W = 360; try { W = Math.max(300, Math.min(520, (document.documentElement.clientWidth || innerWidth || 360))); } catch { /* ignore */ }
    let asp = 0.66; try { const C = G_("COMBAT2"); if (C && C.aspect) asp = C.aspect() || 0.66; } catch { /* ignore */ }
    let k = Math.min(2, (typeof devicePixelRatio !== "undefined" && devicePixelRatio) || 1);
    try { const F = G_("FITCANVAS"); if (F && F.dpr) k = Math.min(6, Math.max(1, F.dpr(3))); const FS = G_("FIGHTSET"); if (FS && FS.dpr) k = Math.min(FS.dpr(), k); } catch { /* ignore */ }
    return (W * asp / 150) * k;
  }
  const scalesOf = (c) => { const L = SC[c]; if (L && L.length) return L.slice(0, 3); const g = guessScale(); return c === "foew" || c === "ally" ? [g * 0.72] : [g]; };

  /* ---- the work queue: small jobs run in idle time, a few ms per slice ---- */
  let again = false;   // a figure's painted parts were still loading: plan again on the next tick
  let Q = [], busy = false, pumping = false, lastPlan = 0, planKey = "";
  const idle = (fn) => (typeof requestIdleCallback === "function" ? requestIdleCallback(fn, { timeout: 500 }) : setTimeout(() => fn({ timeRemaining: () => 6, didTimeout: true }), 60));
  function pump() {
    if (pumping || !Q.length) return; pumping = true;
    idle((dl) => {
      pumping = false;
      if (fighting() || hidden()) { st.skipped += Q.length; Q = []; return; }   // the fight is already on (or the game is in the background): leave it be
      const t0 = now(); st.slices++;
      // at least one job per slice; more while there's idle time left (each job is a few ms on a slow phone)
      do {
        const job = Q.shift(); busy = true;
        try { quiet(job); } catch (e) { /* a warm-up step failing must never matter */ } finally { busy = false; }
        st.done++;
      } while (Q.length && now() - t0 < 10 && (dl.didTimeout ? now() - t0 < 5 : dl.timeRemaining() > 4));   // a busy screen (the road view) gets small slices
      st.ms += now() - t0; saveScales();
      if (Q.length) pump();
    });
  }
  const fighting = () => { try { const TB = G_("TB"); return !!(TB && TB.open) || !!document.getElementById("tbf"); } catch { return false; } };
  const hidden = () => { try { return document.hidden; } catch { return false; } };

  /* ---- pictures: ask for them, then let the browser decode them off the main thread ---- */
  const DEC = new Map();   // picture -> decode promise (bounded: the newest 40)
  function decode(im) {
    if (!im || DEC.has(im) || typeof im.decode !== "function") return;
    DEC.set(im, im.decode().catch(() => {})); st.pics++;
    if (DEC.size > 40) DEC.delete(DEC.keys().next().value);
  }
  function pictures(art, extra) {
    const A = G_("ASSETS"), B = G_("BSCENE"); if (!A) return;
    const ks = [...(art && B ? B.keys(art) : []), ...(extra || [])];
    if (art && B) B.prefetch(art);
    for (const k of ks) Q.push(() => decode(A.img(k)));   // img() starts the download the first time; decode() once it's in
  }

  /* ---- the GPU layer the fight takes over (glrender.js "fight"): shaders compiled, backdrop uploaded ---- */
  function gpu(art) {
    const GL = G_("GLR"), A = G_("ASSETS"), B = G_("BSCENE"); if (!GL || !GL.on() || !A || !B || !art) return;
    try { const r = GL.stats().race?.fight; if (r && r.pick === "cpu") return; } catch { /* no stats */ }   // this device draws fights the classic way
    for (const k of B.keys(art)) Q.push(() => {
      const im = A.img(k); if (!im || !(im.naturalWidth || im.width)) return;
      const L = GL.layer(null, "fight"); if (!L || !L.ok) return;   // made once, kept for the session (a fight screen takes it over)
      if (L.begin(4, 4, null)) { L.ctx.drawImage(im, 0, 0, 1, 1); L.end(); st.gpu++; }   // one tiny quad: the texture is uploaded and kept
    });
  }

  /* ---- painted figures: shrink and bake every part at the size and in the light the fight will use ----
     The figure is drawn offscreen once in each pose with rig.js in "plan" mode (PAINTRIG.plan): nothing is made then,
     every part the draw would have made is listed instead, and each becomes one small job (one part, one bake). */
  let cv = null;
  const scratch = () => { if (!cv) { cv = document.createElement("canvas"); cv.width = cv.height = 8; } return cv.getContext("2d"); };
  const POSES = [{ t: 0 }, { t: 0.4, lunge: 0.6 }, { t: 0.8, lunge: 1 }];
  const CLIPS = ["swing", "power", "cast", "block", "hit", "bow", "down"];
  function inScene(art, fn) {
    const L = G_("RIGLOOK"), prev = L ? L.current : null;
    if (L) L.scene(art);   // the scene's light, as fightart sets it (riglook.js caches per scene)
    try { return fn(); } finally { if (L) L.scene(prev); }
  }
  /* warm-up work draws its own random numbers: the game's own sequence (dice, seeded in tests) is left exactly as it was */
  let rs = 0x9e3779b9;
  const ownRand = () => { rs ^= rs << 13; rs >>>= 0; rs ^= rs >>> 17; rs ^= rs << 5; rs >>>= 0; return rs / 4294967296; };
  function quiet(fn) { const r0 = Math.random; Math.random = ownRand; try { return fn(); } finally { Math.random = r0; } }
  function safe(fn) {   // a warm-up step must never switch the painted figures off (rig.js turns itself off on an error)
    const R = G_("PAINTRIG"), was = R ? R.broken : true;
    try { quiet(fn); } catch { /* never matters */ }
    if (R && !was && R.broken) R.reset();
  }
  /* the jobs for one look at the given scales; null while its painted parts are still loading */
  function figJobs(look, c, art, o = {}, scales) {
    const H = G_("HEROART"), R = G_("PAINTRIG"); if (!look || !H || !H.fightFigure || !R || !R.plan) return [];
    if (!R.can(look)) return null;
    const jobs = [];
    for (const sc of scales || scalesOf(c)) {
      safe(() => inScene(art, () => {
        const g = scratch();
        jobs.push(...R.plan(() => {
          for (const p of POSES) { g.setTransform(sc, 0, 0, sc, 4, 4); H.fightFigure(g, { look }, { ...o, ...p, who: "fw-" + c }); }
          for (const clip of CLIPS) { g.setTransform(sc, 0, 0, sc, 4, 4); R.draw(g, look, { clip, u: 0.5, wt: o.wt, shield: o.shield, who: "fw-" + c }); }
        }));
        g.setTransform(1, 0, 0, 1, 0, 0);
      }));
    }
    return jobs.map((j) => () => { safe(() => inScene(art, j)); st.rig++; });
  }
  function figure(look, c, art, o) {
    const J = figJobs(look, c, art, o);
    if (J === null) { again = true; return; }   // its painted parts are still loading: plan again on the next tick
    Q.push(...J);
  }
  /* a person foe's painted look (foelook.js), as the fight will draw it: i = 0 the one in front, 1.. the ones waiting */
  function foeLook(e, i) {
    const FL = G_("FOELOOK"), FA = G_("FIGHTART"); if (!e || !FL || !FA) return null;
    try { return FL.of({ foeName: e.name, foe: FA.foeOf(e), f: { e } }, i); } catch { return null; }
  }

  /* ---- the foe: its painted picture and (people) its painted figure ---- */
  function foe(e, art) {
    const FA = G_("FIGHTART"), A = G_("ASSETS"); if (!e || !FA) return;
    const fk = FA.foeOf(e);
    try { if (A && A.foeKey) { const k = A.foeKey(e.name, fk, e.arch); if (k) pictures(null, [k]); } } catch { /* no picture for it */ }
    const L0 = foeLook(e, 0), L1 = foeLook(e, 1);
    if (L0) figure(L0, "foe", art, { shieldOut: true });
    if (L1) figure(L1, "foew", art, { shieldOut: true });
    st.foe++;
  }

  /* ---- the prepare step at fight start (fightart.js mount → FIGHTWARM.hold) ----
     What's still missing for this fight (its scene's pictures, the figures in its light) is made before the stage's
     first frame, a part per animation frame-slice, so nothing on screen stutters; "Preparing…" shows only if it takes
     more than 300 ms. Capped: after CAP ms the fight starts anyway (anything left is made by the first frames, as before). */
  const CAP = 1200, HOLD = new Map();   // rec -> { els, jobs, t0 }
  function hold(el, rec, go) {
    if (off || noHold || !rec || rec.fwDone) return false;
    const P = HOLD.get(rec); if (P) { P.els.add(el); P.keepRoom(el); return true; }   // the screen was redrawn while preparing: the newest box gets the stage
    rec.fwDone = true;
    let jobs = [];
    const B = G_("BSCENE"), art = rec.art || null;
    const artReady = () => !art || !B || !!B.ready(art) || B.failed(art);
    const sc = (c) => scalesOf(c);
    const build = () => {
      const a = art && B && B.ready(art) ? art : null, out = [];
      const add = (look, c, o) => { const J = figJobs(look, c, a, o, sc(c)); if (J) out.push(...J); };
      try { const h = rec.hero || {}; if (h.look && !h.beast) add(h.look, "me", { wt: h.wt, shield: h.shield, shieldOut: true }); for (const m of h.mates || []) if (m.look) add(m.look, "ally", { shieldOut: true }); } catch { /* ignore */ }
      try { const FL = G_("FOELOOK"); if (FL && rec.foe !== "player") { const L0 = FL.of(rec), L1 = FL.of(rec, 1); if (L0) add(L0, "foe", { shieldOut: true }); if (L1) add(L1, "foew", { shieldOut: true }); } } catch { /* ignore */ }
      return out;
    };
    const tb0 = now(); if (artReady()) jobs = build(); st.buildMs = Math.round(now() - tb0); st.holdAt = Math.round(tb0);
    st.holdJobs = jobs.length; st.holdArt = String(art) + ":" + artReady();
    if (artReady() && !jobs.length) return false;   // all ready already (warmed on the way, or a fight seen before): no wait at all
    const S0 = { els: new Set([el]), t0: now(), built: artReady() };
    const keepRoom = (e) => { try { const f = rec.f || {}; e.style.minHeight = Math.round((e.clientWidth || 330) * (f.tbAspect || (f.tbTall ? 0.66 : 0.46))) + "px"; } catch { /* ignore */ } };   // the stage's box keeps its size meanwhile
    keepRoom(el); S0.keepRoom = keepRoom;
    HOLD.set(rec, S0); st.holds = (st.holds || 0) + 1;
    const raf = typeof requestAnimationFrame === "function" ? requestAnimationFrame : (f) => setTimeout(f, 16);
    const finish = () => {
      HOLD.delete(rec); st.holdMs = Math.round(now() - S0.t0); st.holdEnd = Math.round(now()); st.left = jobs.length;
      for (const e of S0.els) { e.removeAttribute("data-prep"); e.style.minHeight = ""; if (e.isConnected && !e.firstChild) { try { go(e); } catch (x) { console.warn("fightwarm", x); } } }
    };
    const step = () => {
      const t = now();
      if (t - S0.t0 > 300) for (const e of S0.els) if (!e.hasAttribute("data-prep")) e.setAttribute("data-prep", "1");   // "Preparing…" (CSS)
      if (t - S0.t0 > CAP || ![...S0.els].some((e) => e.isConnected)) return finish();
      if (!S0.built) { if (!artReady()) return raf(step); S0.built = true; jobs = build(); }
      const t1 = now();
      while (jobs.length && now() - t1 < 12) { try { quiet(jobs.shift()); } catch { /* ignore */ } }   // a slice: under one frame
      if (!jobs.length) return finish();
      raf(step);
    };
    raf(step);
    return true;
  }

  /* ---- planning ---- */
  function warm(S, o = {}) {
    if (off || !S || fighting()) return false;
    wrapRig();
    const B = G_("BSCENE");
    let art = null; try { art = B ? B.artOf(S) : null; } catch { /* no map yet */ }
    const e = o.foe || null, H = G_("HEROART");
    const key = [art, o.gpu ? 1 : 0, e ? e.name + "|" + (e.arch || "") : "", JSON.stringify(SC.me || [])].join("~");
    const figs = () => {
      let look = null; try { if (H && S.loadouts) look = H.lookOf(S); } catch { /* bare save */ }
      if (look) figure(look, "me", art, {});
      try { const P = G_("PARTY"); const fid = S.follower && S.follower.id; if (P && P.followerLook && fid && fid !== "meeko") { const fl = P.followerLook(fid); if (fl) figure(fl, "ally", art, { shieldOut: true }); } } catch { /* no follower */ }
    };
    if (key === planKey) {   // done already (or under way): the caches keep it, across fights too
      if (again) { again = false; figs(); pump(); }   // only the figures whose painted parts were still loading
      return false;
    }
    again = false; planKey = key; Q = []; st.planned++; st.last = key;
    pictures(art);
    figs();
    if (e) foe(e, art);
    if (o.gpu) gpu(art);
    pump();
    return true;
  }
  /* the encounter (or the dungeon room's foes) that's about to be fought, if the save shows one */
  function upcoming(S) {
    const tr = S.trip;
    if (tr && tr.status === "encounter" && tr.encounter) return { foe: tr.encounter, gpu: true };
    if (tr && tr.status === "event") return { foe: null, gpu: true };   // an event card: a fight is one of the choices
    const d = S.dungeon;
    if (d) { const r = d.room || {}; const fe = r.foe || r.enemy || (Array.isArray(r.foes) ? r.foes[0] : null); return { foe: fe && fe.name ? fe : null, gpu: true }; }
    if (tr && tr.status === "travel") return { foe: null, gpu: false };
    return null;
  }
  function tick(S) {
    if (off || !S) return;
    const t = now(); if (t - lastPlan < 1500) return; lastPlan = t;
    try { const u = upcoming(S); if (u) warm(S, u); } catch (e) { /* never matters */ }
  }
  return { tick, warm, hold, on: () => !off, stats: () => ({ ...st, queued: Q.length, scales: JSON.parse(JSON.stringify(SC)) }), _t: { guessScale, scalesOf, noteScale, upcoming } };
})();
if (typeof module !== "undefined") module.exports = FIGHTWARM;
