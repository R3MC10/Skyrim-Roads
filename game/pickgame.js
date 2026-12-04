/* pickgame.js: picking a pocket. [OURS] The game itself is mg_thief.js (the mini-game rework, part 2): a stealth and
   position puzzle, never timed. You reach into the mark's pocket and back to your sleeve; moving fast, dragging over
   their coat, brushing the leather and clinking coins make noise, noise turns their head, and moving in their glance
   is far louder. Hold still and they settle. Full eye = caught.
   open(o, done): o = { title, sub, chance (the old roll's odds), weight? (0..1, how heavy the purse is), pocket? ("pouch" |
   "pocket" | "satchel": where it is, else random), s? (the save: perks) }; done({ hit }) | done({ auto: true }) (callers roll the old dice) | done({ left: true }) (walked away).
   The noise scale is set from the old odds by a model average player on the real rules (MGTHIEF.calPocket), so an
   average hand lifts as many purses as the old roll did. Always on for players; automated tests skip it unless the
   URL has ?pickgame. */
const PICKGAME = (() => {
  const DOM = typeof document !== "undefined";
  const params = () => (DOM ? new URLSearchParams(location.search) : new URLSearchParams(""));
  const automated = () => DOM && (navigator.webdriver || params().has("notut"));
  const wants = () => DOM && (params().has("pickgame") || !automated());   // always on for players (only automated tests skip it)
  const T = () => (typeof MGTHIEF !== "undefined" && MGTHIEF.pocket ? MGTHIEF : null);
  const tr = (x) => (typeof MGCORE !== "undefined" ? MGCORE.tr(x) : x);
  const save = (o) => o.s || (typeof window !== "undefined" && window.__dbg && window.__dbg.save ? window.__dbg.save() : null);

  /* the mark's settings for this purse: calibrated noise scale × perks */
  function cfgFor(o) {
    const t = T(), weight = Math.max(0, Math.min(1, o.weight ?? 0.5));
    return Object.assign({ w: t.calPocket(o.chance ?? 0.5, weight), weight, pocket: o.pocket }, t.pickPerks(save(o)));
  }
  /* what the model average player gets at these odds (tests, balance) */
  function avgOdds(chance, n = 300, weight = 0.5) {
    const t = T(); if (!t) return chance;
    const w = t.calPocket(chance, weight), rnd = MGCORE.rng(31337); let ok = 0;
    for (let i = 0; i < n; i++) { const st = t.ppMake(91 + i * 6007, { w, weight }); t.simPocket(st, 0.5, rnd); if (st.hit) ok++; }
    return ok / n;
  }
  let live = null;
  /* o: {title, sub, chance, weight?, s?}; done({hit}|{auto}|{left}) */
  function open(o, done) {
    close();
    const t = T();
    if (!t || !DOM) { setTimeout(() => done({ auto: true }), 0); return null; }
    const run = MGCORE.play(t.pocket, document.body, { cfg: cfgFor(o), seed: o.seed }, {
      id: "pickgame", cls: "pickgame mgq-ov", label: o.title || tr("Pickpocketing"), hint: o.sub || "", leave: "Walk away", leaveId: "ppleave", hold: false,
      labelOf: (r) => (r.auto ? null : r.answer && r.answer.hit ? "Got it!" : "Caught!"),
    });
    live = { run, el: document.getElementById("pickgame") };
    if (live.el && o.sub) { const s = document.createElement("small"); s.className = "mgq-sub"; s.textContent = tr(o.sub); live.el.querySelector(".mcg-top")?.appendChild(s); }
    document.documentElement.classList.add("mgthief-on");   // the floating bug button would sit on the tension wrench
    run.then((res) => {
      document.documentElement.classList.remove("mgthief-on");
      if (live && live.run === run) live = null;
      if (res.cancelled) return;
      if (res.auto) return done({ auto: true });
      if (res.left) return done({ left: true });
      done({ hit: !!(res.answer && res.answer.hit) });
    });
    return live;
  }
  function close() {
    if (live) { const r = live.run; live = null; try { r.cancel("close"); } catch { /* gone */ } }
    if (DOM) document.querySelector("#pickgame")?.remove();
  }

  return { wants, open, close, cfgFor, avgOdds, get game() { return live && live.el ? live.el._pocket : null; } };
})();
if (typeof module !== "undefined") module.exports = PICKGAME;
