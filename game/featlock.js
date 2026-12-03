/* featlock.js: menus and features that open as the story goes on (FEATLOCK). [OURS]
   Remigiusz (Dec 2026): "The game should guide new players with all the features ... players learn everything over time."
   A brand-new hero starts with only Items, the Journal and the Map. The rest opens when the story (or the player) gets there:
     Area tab      the first time you stand in a town (shops, inn, trainers)
     Skills/stats  your first level-up (the opening quest's "Growing Stronger")
     Magic         the first spell you learn or cast, Farengar's lesson, or the intro's magic lesson
     Social        after the intro (playing together is solo-free from then on), or as soon as you meet another player
   On top of that, unlocks.js still opens the big systems by LEVEL (forge at 4, followers at 5 ...); the campaign (campaign.js)
   can open any of those EARLIER through the story with FEATLOCK.grant(S, unlockId) — meeting the smith opens the forge.
   Rules:
   - Only heroes made after this build are gated (S.flk is set by UNLOCKS.newHero). Old saves see everything, as before.
   - Locked features are HIDDEN (not greyed). When one opens: a "New: Magic" card (rewards.js) and the button glows until used.
   - Settings → Guidance → "Show all features" opens everything for veterans (and can be turned back off).
   API: FEATLOCK.isOpen(S, id) · FEATLOCK.on(id | "*", fn) · FEATLOCK.unlock(S, id, why) · FEATLOCK.grant(S, unlockId, why)
        FEATLOCK.sync(S) · FEATLOCK.apply(S) · FEATLOCK.FEATS · FEATLOCK.showAll() / setShowAll(on, S)
   Menus (menus.js, the menus redesign) ask FEATLOCK.isOpen / UNLOCKS.tab; the tab bar and buttons are hidden by body classes. */
const FEATLOCK = (() => {
  const DOM = typeof document !== "undefined" && typeof document.createElement === "function" && typeof document.addEventListener === "function";
  const KEY = "rotn_showall";
  const lv = (s) => Math.max(1, Math.floor(+(s && s.level) || 1));
  const stageOf = (s, id) => {
    if (id === "main" && typeof NCRETIRE !== "undefined" && NCRETIRE.retired(s, "main")) return NCRETIRE.mainStage(s);   // [nc-retire] the new story stands in for the old main quest
    const v = s && s.quests && s.quests[id]; return !v ? -1 : v.done ? 99 : +v.stage || 0;
  };
  const skillXp = (s, n) => { const k = s && s.skills && s.skills[n]; return k ? (k.lvl || 0) * 1e4 + (+k.xp || 0) : 0; };
  const MAGIC_SKILLS = ["Destruction", "Restoration", "Alteration", "Illusion", "Conjuration"];
  const startSpells = () => (typeof D !== "undefined" && Array.isArray(D.START_SPELLS) ? D.START_SPELLS.length : 2);
  const isTown = (p) => { try { return !!p && typeof TOWNS !== "undefined" && TOWNS.isTown ? !!TOWNS.isTown(p) : false; } catch { return false; } };
  /* the intro (escape dungeon, intro.js) or the opening quest line (first30.js) is still running */
  function inIntro(s) {
    if (!s) return false;
    if (s.intro && typeof s.intro === "object" && !s.intro.done) return true;
    return false;
  }
  const metPlayer = (s) => !!(s && s.flk && s.flk.met);

  /* id, name, line (the card), sel = page buttons hidden while locked, subs = Hero sub-tabs hidden while locked, when(s) = open by play */
  const FEATS = [
    { id: "town", name: "The Area tab", line: "Shops, the inn, trainers and jobs of the place you're standing in. Open it from the tab bar.",
      sel: ["#tabs [data-tab=town]", "[data-twq=town]"], when: (s) => isTown(s.location) || stageOf(s, "main") >= 1 || lv(s) >= 3 },
    { id: "skills", name: "Skills and stats", line: "See your skills, what they do and how they grow. Every skill rises by using it.",
      subs: ["stars", "stats"], sel: ["[data-twgo=char]"], when: (s) => lv(s) >= 2 || stageOf(s, "main") >= 2 },
    { id: "magic", name: "Magic", line: "Your spells, powers and shouts. Pick one to cast it, or put it on a hand for fights.",
      subs: ["@magic"], sel: ["[data-twgo=magic]"],
      when: (s) => (s.spells || []).length > startSpells() || (s.words || []).length > 0 || stageOf(s, "main") >= 3 || lv(s) >= 4
        || MAGIC_SKILLS.some((n) => skillXp(s, n) > ((s.flk && s.flk.base && s.flk.base[n]) || 0)) },
    { id: "social", name: "Friends and party", line: "Friends, messages, trades and parties. Invite a friend and travel together.",
      sel: ["#tabs [data-tab=social]", "#socBtn", "[data-twq=social]"], when: (s) => !inIntro(s) || metPlayer(s) },
  ];
  const BY = Object.fromEntries(FEATS.map((f) => [f.id, f]));
  const SUB = {}; for (const f of FEATS) for (const x of f.subs || []) SUB[x] = f.id;

  // ------------------------------------------------------------ show all (veterans)
  let showAllMem = null;
  function showAll() {
    if (showAllMem != null) return showAllMem;
    try { showAllMem = typeof localStorage !== "undefined" && localStorage.getItem(KEY) === "1"; } catch { showAllMem = false; }
    return showAllMem;
  }
  function setShowAll(on, S) {
    showAllMem = !!on;
    try { if (typeof localStorage !== "undefined") localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* storage blocked */ }
    if (S && typeof UNLOCKS !== "undefined") {   // the level unlocks too: "all" marks what this switch opened, so turning it off closes them again
      S.unlocks = S.unlocks && typeof S.unlocks === "object" ? S.unlocks : {};
      for (const f of UNLOCKS.TABLE) {
        if (on && S.unlocks[f.id] == null) S.unlocks[f.id] = "all";
        if (!on && S.unlocks[f.id] === "all") delete S.unlocks[f.id];
      }
    }
    if (S) apply(S);
  }

  // ------------------------------------------------------------ the core (pure, tested in node)
  const gated = (s) => !!(s && s.flk && typeof s.flk === "object") && !showAll();
  const store = (s) => { s.flk.o = s.flk.o && typeof s.flk.o === "object" ? s.flk.o : {}; return s.flk.o; };
  function isOpen(s, id) {
    if (!BY[id] || !gated(s)) return true;
    if (store(s)[id] != null) return true;
    try { return !!BY[id].when(s); } catch { return true; }
  }
  /* a hero made now: remember where their magic skills start, so a first cast can be noticed */
  function newHero(s) {
    if (!s || typeof s !== "object") return s;
    const base = {}; for (const n of MAGIC_SKILLS) base[n] = skillXp(s, n);
    s.flk = { v: 1, o: {}, base, seen: {} };
    return s;
  }
  /* open by play: returns the features that opened now */
  function sync(s, quiet) {
    if (!gated(s)) return [];
    const o = store(s), fresh = [];
    for (const f of FEATS) {
      if (o[f.id] != null) continue;
      let ok = false; try { ok = !!f.when(s); } catch { ok = false; }
      if (ok) { o[f.id] = Date.now(); fresh.push(f.id); }
    }
    if (fresh.length && !quiet) for (const id of fresh) announce(s, id, BY[id].name, BY[id].line, BY[id].sel);
    return fresh;
  }
  /* open one of these by the story (the intro's magic lesson, Farengar) */
  function unlock(s, id, why) {
    if (!s || !BY[id] || !s.flk) return false;
    const o = store(s); if (o[id] != null) return false;
    o[id] = Date.now();
    if (gated(s)) announce(s, id, BY[id].name, BY[id].line, BY[id].sel, why);
    return true;
  }
  /* open a level unlock (unlocks.js: smithing, alchemy, followers, horses, shouts ...) early, through the story */
  function grant(s, uid, why) {
    if (!s || typeof UNLOCKS === "undefined" || !UNLOCKS.get(uid)) return false;
    if (UNLOCKS.open(s, uid)) return false;
    s.unlocks = s.unlocks && typeof s.unlocks === "object" ? s.unlocks : {};
    s.unlocks[uid] = "story";
    const f = UNLOCKS.get(uid);
    announce(s, "u:" + uid, f.name, f.teaser, f.hide, why);
    return true;
  }
  /* is a Hero sub-tab hidden by the story? */
  const subOpen = (s, sub) => !SUB[sub] || isOpen(s, SUB[sub]);

  // ------------------------------------------------------------ listeners + the "New:" card
  const subs = [];
  function on(id, fn) { if (typeof fn !== "function") return () => {}; const e = [id, fn]; subs.push(e); return () => { const i = subs.indexOf(e); if (i >= 0) subs.splice(i, 1); }; }
  let glowSel = [];
  function announce(s, id, name, line, sel, why) {
    for (const [k, fn] of subs.slice()) if (k === "*" || k === id) { try { fn({ s, id, name, why }); } catch { /* a listener never breaks play */ } }
    if (!DOM) return;
    if (s.flk && quietNow(s)) {   // [introfix] the escape (and its map reveal) is on: keep the card for later, one calm row after the reveal
      s.flk.held = Array.isArray(s.flk.held) ? s.flk.held : [];
      if (!s.flk.held.some((h) => h.id === id) && !(s.flk.seen && s.flk.seen[id])) s.flk.held.push({ id, name, line, sel, why });
      waitCalm(s); return;
    }
    if (s.flk) { s.flk.seen = s.flk.seen || {}; if (s.flk.seen[id]) return; s.flk.seen[id] = 1; }
    try {
      if (typeof REWARDS !== "undefined" && REWARDS.push) REWARDS.push({ kind: "unlock", key: "fl:" + id, kicker: "New", title: name, line: (why ? why + " " : "") + (line || "") });
    } catch { /* cards are optional */ }
    glow(sel);
  }
  /* [introfix] no "New:" cards while the escape runs or the world map is being revealed */
  const quietNow = (s) => {
    try { if (typeof INTRO !== "undefined" && ((INTRO.active && INTRO.active(s)) || (INTRO.revealing && INTRO.revealing()))) return true; } catch { /* no intro */ }
    return DOM && !!document.getElementById("ixreveal");
  };
  const ORDER = ["town", "skills", "magic", "social"];
  let calmT = 0;
  function release(s) {
    if (!s || !s.flk || !Array.isArray(s.flk.held) || !s.flk.held.length || quietNow(s)) return false;
    const held = s.flk.held.slice(); delete s.flk.held;
    held.sort((a, b) => (ORDER.indexOf(a.id) + 99) % 99 - (ORDER.indexOf(b.id) + 99) % 99);
    if (held.length > 1 && DOM) {   // [firsthour] several things opened during the escape: ONE calm card listing them, not a pile of cards
      s.flk.seen = s.flk.seen || {};
      const fresh = held.filter((h) => !s.flk.seen[h.id]);
      try { if (typeof window !== "undefined" && window.__ui && window.__ui.save) setTimeout(() => window.__ui.save(), 50); } catch { /* the next autosave keeps it */ }   // [firsthour] seen now, not again after a restart
      for (const h of fresh) { s.flk.seen[h.id] = 1; for (const [k, fn] of subs.slice()) if (k === "*" || k === h.id) { try { fn({ s, id: h.id, name: h.name, why: h.why }); } catch { /* never breaks play */ } } }
      if (!fresh.length) return true;
      const tr = (x) => { try { return typeof I18N !== "undefined" && I18N.tr && I18N.lang && I18N.lang() === "pl" ? (I18N.tr(x) ?? x) : x; } catch { return x; } };
      setTimeout(() => {
        try {
          if (typeof REWARDS !== "undefined" && REWARDS.push) REWARDS.push({ kind: "unlock", key: "fl:batch:" + fresh.map((h) => h.id).join("+"), kicker: "New",
            title: fresh.map((h) => tr(h.name)).join(" · "), line: fresh.map((h) => tr(h.line || "")).filter(Boolean).join(" ") });
        } catch { /* cards are optional */ }
        glow([].concat(...fresh.map((h) => h.sel || [])));
      }, 600);
      return true;
    }
    held.forEach((h, i) => setTimeout(() => announce(s, h.id, h.name, h.line, h.sel, h.why), 600 + i * 900));   // one after another, not all at once
    return true;
  }
  const CALM_TICKS = 4;   // ~2.8 s of nothing else on screen
  const busy = () => { try { return DOM && !!document.querySelector("#modal, .rw-sheet"); } catch { return false; } };
  function waitCalm(s) {
    if (!DOM || calmT) return;
    let calm = 0;   // [qa2] give the player a few seconds with the world map after the reveal before the "New:" card (it used to land straight on top)
    calmT = setInterval(() => { calm = quietNow(s) || busy() ? 0 : calm + 1; if (calm >= CALM_TICKS) { clearInterval(calmT); calmT = 0; release(s); } }, 700);
  }
  /* the button that just opened glows until it's used (or a minute passes) */
  function glow(sel) {
    if (!DOM || !sel || !sel.length) return;
    glowSel = sel.slice();
    const t0 = Date.now();
    const paint = () => { for (const q of glowSel) for (const el of document.querySelectorAll(q)) el.classList.add("fl-new"); };
    paint();
    const off = () => { for (const el of document.querySelectorAll(".fl-new")) el.classList.remove("fl-new"); glowSel = []; document.removeEventListener("click", hit, true); };
    const hit = (e) => { const b = e.target && e.target.closest && e.target.closest(".fl-new"); if (b || Date.now() - t0 > 60000) off(); else paint(); };
    document.addEventListener("click", hit, true);
    setTimeout(paint, 400);
  }

  // ------------------------------------------------------------ the page
  let styled = false;
  function css() {
    const hide = FEATS.map((f) => (f.sel || []).length ? `${f.sel.map((q) => `body.fl-lock-${f.id} ${q}`).join(",")}{display:none!important}` : "").join("\n");
    return hide + `\n@keyframes flGlow{0%,100%{box-shadow:0 0 0 0 rgba(255,214,120,0)}50%{box-shadow:0 0 14px 3px rgba(255,214,120,.75)}}
.fl-new{animation:flGlow 1.6s ease-in-out infinite;border-radius:10px}
@media (prefers-reduced-motion:reduce){.fl-new{animation:none;box-shadow:0 0 0 2px rgba(255,214,120,.9)}}
body.reduce-motion .fl-new{animation:none;box-shadow:0 0 0 2px rgba(255,214,120,.9)}`;
  }
  function apply(s) {
    if (!DOM || !document.body) return;
    if (!styled) { styled = true; const st = document.createElement("style"); st.id = "featlock-css"; st.textContent = css(); document.head.appendChild(st); }
    if (s) { sync(s); if (s.flk && s.flk.held && s.flk.held.length) waitCalm(s); }
    for (const f of FEATS) document.body.classList.toggle("fl-lock-" + f.id, !!s && !isOpen(s, f.id));
    if (glowSel.length) for (const q of glowSel) for (const el of document.querySelectorAll(q)) el.classList.add("fl-new");
  }
  /* Settings → Guidance: the row (ui.js passes its seg() helper through onboard.js's settings) */
  function settingsRow(seg) {
    return `<div class="setrow"><span>Show all features</span>${seg("showAll", [[false, "As I play"], [true, "Everything"]], showAll())}</div>`;
  }

  // ------------------------------------------------------------ wiring into unlocks.js (menus.js asks UNLOCKS.tab for sub-tabs)
  if (typeof UNLOCKS !== "undefined") {
    const tab0 = UNLOCKS.tab, apply0 = UNLOCKS.applyBody, new0 = UNLOCKS.newHero;
    UNLOCKS.tab = (S, sub) => tab0(S, sub) && subOpen(S, sub);
    UNLOCKS.applyBody = (S) => { const r = apply0(S); try { apply(S); } catch (e) { console.warn("featlock", e); } return r; };
    UNLOCKS.newHero = (S) => { const r = new0(S); newHero(S); return r; };
  }
  if (typeof ONBOARD !== "undefined" && ONBOARD.settingsHTML) {
    const s0 = ONBOARD.settingsHTML;
    ONBOARD.settingsHTML = (seg) => s0(seg) + settingsRow(seg);
  }
  if (DOM) document.addEventListener("click", (e) => {
    const b = e.target && e.target.closest && e.target.closest('[data-act="pref"][data-k="showAll"]');
    if (!b) return;
    let S = null; try { S = typeof window !== "undefined" && window.__dbg ? window.__dbg.save() : null; } catch { S = null; }
    setShowAll(b.dataset.v === "true", S);
  }, true);

  return { FEATS, isOpen, subOpen, newHero, sync, unlock, grant, on, apply, css, showAll, setShowAll, settingsRow, inIntro, release };
})();
if (typeof module !== "undefined") module.exports = FEATLOCK;
