/* sfxhooks.js: plays our own sound pack's effects on the things players do. [OURS] (sfxgen)
   The sounds themselves are files made by tools/sfxgen.py (sfx-equip, sfx-camp, sfx-gate-open …); sound.js plays them,
   or a near procedural sound when files aren't loaded (sound.js ALIAS). This file only says WHEN:
     - wraps a few game actions and plays a sound only when the action really happened (the save changed):
       equip / take off, light a campfire, eat, drink, step through a demon gate, close one, get knocked down, Ember powers;
     - a tap on some buttons: grab loot → pick-up, gather → herb/ore, quest map → map unfolding, enter a dungeon → door,
       Journal pages → page turn.
   Sounds from code (wraps) only play within 1.5 s of a real tap, so loading a save or a sync never makes noise.
   Volume sliders, mute, battery saver and "no sound before the first tap" are all handled by sound.js. */
const SFXHOOKS = (() => {
  const DOM = typeof document !== "undefined" && typeof document.addEventListener === "function";   // node tests give a bare document
  let tapAt = -1e9;
  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
  const recent = () => now() - tapAt < 1500;
  const play = (n, d = 0) => { try { if (typeof SOUND !== "undefined" && SOUND.fx) SOUND.fx(n, d); } catch (e) { /* sound never breaks the game */ } };
  const sig = (s) => {   // a cheap fingerprint of what an action can change
    try {
      let q = 0; for (const r of s?.inv || []) q += (r.qty || 1) * 31 + (r.id || 0);
      return [q, (s?.inv || []).length, JSON.stringify(Object.values(s?.loadouts || {}).map((l) => l?.equipment || {})), s?.camp?.until || 0, s?.dungeon ? 1 : 0].join("|");
    } catch (e) { return ""; }
  };
  /* wrap obj[fn]: after it runs, play name if the save changed (or when(s, result) says so) */
  function hook(obj, fn, name, when, any = false) {
    if (!obj || typeof obj[fn] !== "function" || obj[fn].__sfx) return false;
    const f0 = obj[fn];
    const w = function (...a) {
      const s = a.find((x) => x && typeof x === "object" && Array.isArray(x.inv));
      const before = s ? sig(s) : null;
      const r = f0.apply(this, a);
      try {
        if ((any || recent()) && (when ? when(s, r, a) : s && sig(s) !== before)) play(typeof name === "function" ? name(s, r, a) : name);
      } catch (e) { /* never break the game */ }
      return r;
    };
    w.__sfx = true;
    obj[fn] = w;
    return true;
  }
  const G0 = typeof G !== "undefined" ? G : null;
  if (G0) { hook(G0, "equip", "equip"); hook(G0, "unequip", "unequip", () => true); }   // [feelfx] taking off has its own sound
  if (typeof COOK !== "undefined") { hook(COOK, "makeCamp", "camp"); hook(COOK, "eatFood", "eat"); }
  if (typeof TOWNS !== "undefined") { hook(TOWNS, "eat", "eat"); hook(TOWNS, "drink", "drink"); }
  if (typeof GATES !== "undefined") { hook(GATES, "enter", "gate-open", (s, r) => r == null && !!s?.dungeon); hook(GATES, "close", "gate-close", (s, r) => r === true); }
  if (typeof DEFEAT !== "undefined") hook(DEFEAT, "knockout", "knockdown", () => true, true);   // a fight can end without a tap
  if (typeof NCEMBER !== "undefined") hook(NCEMBER, "act", "ember", (s, r, a) => !!a[0]?.ncEmb?.[a[1]]);

  /* button taps */
  const ACT = { grab: "pickup", gpick: "gather-herb", gquick: "gather-herb", gforage: "gather-herb", gpickall: "gather-herb",
    harvest: "gather-herb", mine: "gather-ore", qmap: "map", qmapx: "map", enter: "door", jtab: "journal", read: "page", xread: "page" };   // [feelfx] Journal pages: a heavier vellum turn
  if (DOM) {
    const tap = () => { tapAt = now(); };
    document.addEventListener("pointerdown", tap, { capture: true, passive: true });
    document.addEventListener("keydown", tap, { capture: true, passive: true });
    document.addEventListener("click", (e) => {
      tapAt = now();
      const b = e.target?.closest?.("[data-act]"); if (!b || b.disabled) return;
      const n = ACT[b.dataset.act]; if (n) play(n, 0.03);
    }, { capture: true, passive: true });
  }
  return { ACT, hook, play, _tap: () => { tapAt = now(); } };
})();
if (typeof module !== "undefined") module.exports = SFXHOOKS;
