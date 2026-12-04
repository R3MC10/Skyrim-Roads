/* lockgame.js: opening a lock. [OURS] The game itself is mg_thief.js (the mini-game rework, part 2: real mechanisms you
   work with your hands, nothing timed); this file is the door to it that the rest of the game already uses:
   IMM.open / IMM.pick / IMM.lock / IMM.wantsGame / IMM.close (immerse.js) and LOCKGAME.open (heists, the escape's gate).
   - open(o, done): o = { tier 0..4, picks, chance (G.lockChance: the old roll's odds), unbreakable, skill, title,
     face?, theme?, plate? ("chest" | "door"), mech? ("warded" | "wafer" | "pin" | "spool" | "rune"), s (the save: perks),
     seed? }. done({ opened, broken, auto, left }): auto = the player pressed Auto (callers roll the old dice, after
     spending the picks that already broke); left = walked away (Leave it / Escape / the back button).
   - Which mechanism: Novice warded, Apprentice wafer, Adept pin tumbler, Expert spool pins, Master rune rings; old
     Nordic and Dwemer locks are rune locks from Adept up; heist vaults are rune safes (mg_thief.js mechFor).
   - The painted art stays: the plate behind the lock (mg-lockpick-chest-bg / -door-bg, faint), the lock's face in the
     corner (lock-<face>.webp: Nordic in barrows and temples, Dwemer in ruins, noble in rich places and on master
     locks, steel on adept/expert locks and forts, iron elsewhere) and the painted pick (tool-lockpick.webp).
   - Party: the leader's lock streams to watchers through DGAMES.mirror (IMM.lock.watch()), drawn by drawWatch.
   - Settings → Crafting → "When you pick a lock": Mini-game / Quick pick (the old roll). Automated tests keep the old
     roll unless the URL has ?lockgame. */
const LOCKGAME = (() => {
  const DOM = typeof document !== "undefined";
  const params = () => (DOM ? new URLSearchParams(location.search) : new URLSearchParams(""));
  const automated = () => DOM && (navigator.webdriver || params().has("notut"));
  const LX = (x) => { const a = typeof I18N_SWEEP !== "undefined" ? I18N_SWEEP.c(x) : x; return a !== x ? a : typeof MGCORE !== "undefined" ? MGCORE.tr(x) : x; };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const PREFS = "rotn_prefs";
  const pref = (k, d) => { try { const v = JSON.parse(localStorage.getItem(PREFS) || "{}")[k]; return v === undefined ? d : v; } catch { return d; } };
  const TIERS = ["Novice", "Apprentice", "Adept", "Expert", "Master"];
  const FACES = ["iron", "steel", "nordic", "dwemer", "noble"];
  const STRAIN = 0.5;   // the watch screen's old strain scale (strain 0.5 = about to snap)
  const wants = () => DOM && (params().has("lockgame") || (!automated() && pref("lockGame", true) !== false));
  const T = () => (typeof MGTHIEF !== "undefined" && MGTHIEF.lock ? MGTHIEF : null);

  /* o: { theme (dungeon theme), tier 0..4, rich (a wealthy place) } */
  function faceFor(o = {}) {
    const th = String(o.theme || "").toLowerCase(), tier = o.tier | 0;
    if (/barrow|temple|nord/.test(th)) return "nordic";
    if (/dwemer|dwarven|blackreach/.test(th)) return "dwemer";
    if (o.rich || /thalmor|vampire|noble|manor|palace/.test(th) || tier >= 4) return "noble";
    if (tier >= 2 || /fort/.test(th)) return "steel";
    return "iron";
  }
  function plateFor(o = {}) {
    if (o.plate === "door" || o.plate === "chest") return o.plate;
    return /(door|gate)/i.test(String(o.title || "")) ? "door" : "chest";
  }
  /* everything a lock needs from the save and the old odds (mg_thief.js lockCfg: the calibrated bands + perks) */
  function optsFor(s, o) {
    const t = T(); if (!t) return null;
    const face = FACES.includes(o.face) ? o.face : faceFor({ theme: o.theme, tier: o.tier });
    return t.lockCfg(Object.assign({ tier: o.tier, picks: o.picks, chance: o.chance, unbreakable: !!o.unbreakable, face, mech: o.mech }, t.lockPerks(s || o.s)));
  }

  // ====================================================================== the screen
  let live = null;   // { run, st, face, el }
  /* kind "dungeon" | "event"; run(choice) is dungeonAct or eventAction (same contract as before) */
  function pick(kind, run, save) {
    const room = kind === "dungeon" ? save?.dungeon?.room : save?.trip?.event;
    if (!save || !room || room.tries == null) return run("pick");
    const chance = G.lockChance(save, room.tier), unb = G.P(save, "unbreakable");
    const theme = kind === "dungeon" ? save.dungeon?.theme : "";
    const face = faceFor({ theme, tier: room.tier, rich: kind === "dungeon" && /thalmor|vampire/.test(save.dungeon?.theme || "") });
    const title = kind === "dungeon" ? "A locked chest" : room.id === "wreck" ? "The captain's strongbox" : "The chest by the road";
    open({ tier: room.tier, picks: room.tries, chance, unbreakable: unb, skill: G.skill(save, "Lockpicking"), title, face, s: save }, (res) => {
      for (let i = 0; i < res.broken; i++) { save._lockForce = false; run("pick"); }
      if (res.auto) { const r = kind === "dungeon" ? save.dungeon?.room : save.trip?.event; if (!res.broken || (r && r.tries > 0)) run("pick"); return; }
      if (res.opened) { save._lockForce = true; run("pick"); }
    });
  }
  /* o: { tier, picks, chance, unbreakable, skill, title, face?, theme?, plate?, mech?, s?, seed? }; done({ opened, broken, auto, left }) */
  function open(o, done) {
    close();
    const t = T();
    if (!t || !DOM) { setTimeout(() => done({ opened: false, broken: 0, auto: true }), 0); return null; }
    const tier = clamp(o.tier | 0, 0, 4), face = FACES.includes(o.face) ? o.face : faceFor({ theme: o.theme, tier });
    const plate = plateFor(o), cfg = optsFor(o.s, Object.assign({}, o, { tier, face }));
    const label = `${LX(o.title || "A locked chest")} · ${LX(t.MECH_NAME[cfg.mech])}`;
    const hint = `${LX(TIERS[tier] + " level")} · ${LX("Lockpicking")} ${o.skill ?? ""}`;
    const run = MGCORE.play(t.lock, document.body, { cfg, seed: o.seed, face, plate, title: o.title, sub: hint }, {
      id: "lockpick", cls: `lockpick mgt-ov lg-${face} lg-${plate}`, label, hint, leave: "Leave it", leaveId: "lpleave", hold: false,
      labelOf: (r) => (r.auto ? null : r.answer && r.answer.opened ? "Open!" : "Locked"),
    });
    const el = document.getElementById("lockpick"), st = el ? el._lock : null;
    live = { run, st, face, el };
    if (el && hint) { const sm = document.createElement("small"); sm.className = "mgq-sub"; sm.textContent = hint; el.querySelector(".mcg-top")?.appendChild(sm); }
    document.documentElement.classList.add("mgthief-on");   // the floating bug button would sit on the tension wrench
    run.then((res) => {
      document.documentElement.classList.remove("mgthief-on");
      if (live && live.run === run) live = null;
      if (res.cancelled) return;
      const broken = st ? st.broken : 0;
      if (res.auto) return done({ opened: false, broken, auto: true });
      const a = res.answer || {};
      done({ opened: !!a.opened, broken: a.broken != null ? a.broken | 0 : broken, auto: false, left: !!res.left, seed: st ? st.seed : 0 });
    });
    return live;
  }
  function close() {
    if (live) { const r = live.run; live = null; try { r.cancel("close"); } catch { /* gone */ } }
    if (DOM) document.querySelector("#lockpick")?.remove();
  }
  /* what a watcher needs (a few times a second): the old fields plus the mechanism's own */
  function watchOf(L) {
    const st = L.st, t = T(); if (!st) return null;
    const m = { face: L.face, picks: st.picks, unb: st.unb, strain: Math.round(((st.bend + st.dmg) / st.smax) * STRAIN * 100) / 100, rot: Math.round((t ? t.progress(st) : 0) * 100) / 100, mech: st.mech, n: st.n, cur: st.cur };
    if (st.pins) { m.set = st.pins.map((p) => (p.state === "set" ? 1 : p.state === "jam" ? 2 : p.state === "false" ? 3 : 0)); m.lift = Math.round(st.lift * 100) / 100; m.t = Math.round(st.tension * 100) / 100; m.angle = Math.round(((st.cur + 0.5) / st.n) * 180); }
    else if (st.rings) { m.set = st.rings.map((r) => (r.set ? 1 : 0)); m.a = st.rings.map((r) => Math.round(r.a)); m.angle = 90; }
    else { m.d = Math.round(st.d * 100) / 100; m.y = Math.round(st.y * 100) / 100; m.angle = Math.round(st.d * 180); }
    return m;
  }

  // ====================================================================== watchers (party): the leader's lock, small
  const img = (k) => (typeof ASSETS !== "undefined" ? ASSETS.img(k) : null);
  /* m: watchOf(...) (or the old { angle, rot, strain, picks, unb, face }) drawn into a W×H box (dungeongames.js) */
  function drawWatch(g, m, W = 300, H = 200) {
    const face = FACES.includes(m.face) ? m.face : "iron", im = img("lock-" + face);
    g.fillStyle = "#1d150d"; g.fillRect(0, 0, W, H);
    // the lock's face, turning as it gives
    const R = Math.min(W, H) * 0.22, cx = W * 0.2, cy = H * 0.42;
    g.save(); g.translate(cx, cy); g.rotate((m.rot || 0) * Math.PI / 2);
    if (im) g.drawImage(im, -R, -R, R * 2, R * 2); else { g.fillStyle = "#7a5f49"; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.fillStyle = "#050404"; g.fillRect(-R * 0.08, -R * 0.3, R * 0.16, R * 0.6); }
    g.restore();
    // the parts: pins / wafers as bars (gold when set, red when jammed), rune rings as dots, warded as the tip's depth
    const n = m.n || 0, x0 = W * 0.42, x1 = W - 16, y0 = H * 0.2, y1 = H * 0.72;
    if (m.mech === "warded") {
      g.strokeStyle = "#c9a35b"; g.lineWidth = 2; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
      g.fillStyle = "#e8e2d6"; g.beginPath(); g.arc(x1 - (x1 - x0) * (m.d || 0), y1 - (y1 - y0) * (m.y ?? 0.5), 5, 0, 7); g.fill();
    } else if (n) {
      for (let i = 0; i < n; i++) {
        const x = x0 + ((i + 0.5) * (x1 - x0)) / n, s = m.set ? m.set[i] : 0;
        g.fillStyle = s === 1 ? "#f0c060" : s === 2 ? "#D55E00" : s === 3 ? "#E69F00" : "#8d9196";
        if (m.mech === "rune") { g.beginPath(); g.arc(x, (y0 + y1) / 2, 9, 0, 7); g.fill(); }
        else { const lift = i === m.cur ? m.lift || 0 : 0, h = (y1 - y0) * 0.45; g.fillRect(x - 5, y1 - h - lift * h, 10, h); }
        if (i === m.cur) { g.strokeStyle = "#fff3c4"; g.lineWidth = 2; g.strokeRect(x - 8, y0 - 6, 16, y1 - y0 + 12); }
      }
    } else {   // an old-style message: just the angle as a pointer
      g.strokeStyle = "#d9dde0"; g.lineWidth = 3; const phi = Math.PI + ((m.angle ?? 90) / 180) * Math.PI;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(phi) * R * 1.8, cy + Math.sin(phi) * R * 1.8); g.stroke();
    }
    // the pick's bend
    const st01 = m.unb ? 0 : clamp((m.strain || 0) / STRAIN, 0, 1);
    g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(20, H - 20, W - 40, 6); g.fillStyle = st01 > 0.7 ? "#D55E00" : "#c9a35b"; g.fillRect(20, H - 20, (W - 40) * st01, 6);
    g.fillStyle = "#e9dcc0"; g.font = "12px sans-serif"; g.textAlign = "left";
    g.fillText(m.unb ? LX("Unbreakable pick") : `${LX("Picks")}: ${m.picks ?? "?"}`, 10, 18);
    if (m.mech && T()) { g.textAlign = "right"; g.fillText(LX(T().MECH_NAME[m.mech] || ""), W - 10, 18); }
  }

  // ====================================================================== plug into immerse.js
  if (typeof IMM !== "undefined") {
    IMM.open = open; IMM.pick = pick; IMM.wantsGame = wants; IMM.close = close;
    try {
      Object.defineProperty(IMM, "lock", { configurable: true, enumerable: true, get: () => {
        if (!live || !live.st) return null;
        const L = live, st = L.st;
        return Object.assign(st, { face: L.face, unbreakable: st.unb, angle: watchOf(L).angle, rot: T() ? T().progress(st) : 0, strain: ((st.bend + st.dmg) / st.smax) * STRAIN, watch: () => watchOf(L), feed: (ev) => { if (L.el && L.el._feed) L.el._feed(ev); } });
      } });
    } catch { /* old IMM */ }
  }

  return { STRAIN, FACES, TIERS, faceFor, plateFor, optsFor, wants, pick, open, close, drawWatch, watchOf, get live() { return live; } };
})();
if (typeof module !== "undefined") module.exports = LOCKGAME;
