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
   Menus (menus.js, the menus redesign) ask FEATLOCK.isOpen / UNLOCKS.tab; the tab bar and buttons are hidden by body classes.

   ==== PACING: gate a NEW SYSTEM (Remigiusz, Dec 2026: "content should arrive gradually as the player progresses") ====
   Every new system is gated by progress, never all at once for a new hero. The plan is in PACING.md; the gates of the
   systems merged so far live in pacing.js. To gate yours (two calls, both safe when featlock.js isn't loaded):
     1) once, at load:  FEATLOCK.add({ id: "my_thing", name: "Bard gigs", line: "One friendly sentence: what it is, where.",
                          pl: { name: "Występy barda", line: "…" },          // the card in Polish
                          when:  (s) => s.level >= 5 || FEATLOCK.act1(s) >= 3,   // opens by itself (level / story step)
                          ready: (s) => !FEATLOCK.inIntro(s),               // optional: may it open by discovery (gate(..., {discover}))
                          used:  (s) => !!s.myThing,                        // proof an existing hero already had it: stays open
                          sections: ["bardhall"], acts: ["bardgo"], subs: [], sel: ["#bardBtn"] });   // optional: hidden while locked
        A file that loads BEFORE featlock.js pushes the same object instead: (self.FEATLOCK_ADD = self.FEATLOCK_ADD || []).push({...}).
     2) at run time:   if (typeof FEATLOCK !== "undefined" && !FEATLOCK.gate(S, "my_thing")) return "";   // hide / skip it
                       FEATLOCK.gate(S, "my_thing", { discover: true })   // the first real use opens it (if ready) and shows its card
     Area sections (UNLOCKS.section), button acts (UNLOCKS.act) and sub-tabs (UNLOCKS.tab) of a gated feature are refused
     automatically; sel are hidden by a body class (fl-lock-<id>). Level-only unlocks with the big "Level N" scene use
     UNLOCKS.add({ id, level, name, teaser, sections, acts, subs, hide, used }) instead (unlocks.js).
   Each opening shows ONE short "New: …" card; cards wait in a queue (s.flk.q) and come one at a time, only when the
   screen is calm (no window, no fight, no intro) and at least GAP seconds after the last one. Heroes from before a gate
   existed open everything they already reached (when/used) quietly; old saves (no S.flk) and "Show all features" see all. */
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
  const SECTION = {}, ACT = {};   // paced features (add): Area sections and button acts they own

  // ------------------------------------------------------------ pacing: register a gate (see the top of this file)
  /* the new campaign's act 1 (nc_act1.js): the stage you're on (0-13), 99 when done, -1 before it starts */
  const act1 = (s) => { const v = s && s.quests && s.quests.nc_act1; return !v ? -1 : v.done ? 99 : +v.stage || 0; };
  function add(def) {
    if (!def || typeof def.id !== "string" || BY[def.id]) return false;
    const f = { sel: [], subs: [], sections: [], acts: [], ...def, q: true, when: typeof def.when === "function" ? def.when : () => false };
    FEATS.push(f); BY[f.id] = f;
    for (const x of f.subs) SUB[x] = f.id;
    for (const x of f.sections) SECTION[x] = f.id;
    for (const x of f.acts) ACT[x] = f.id;
    if (styled && DOM) { const st = document.getElementById("featlock-css"); if (st) st.textContent = css(); }
    return true;
  }
  /* may this paced feature show for this hero? opt.discover: the first real use opens it now (when ready) */
  function gate(s, id, opt) {
    if (!s || isOpen(s, id)) return true;
    const f = BY[id];
    if (!(opt && opt.discover) || !s.flk) return false;
    let ok = true; try { ok = typeof f.ready === "function" ? !!f.ready(s) : true; } catch { ok = false; }
    return ok ? (unlock(s, id), true) : false;
  }
  const paced = () => FEATS.filter((f) => f.q);
  /* heroes made before a gate existed: open (quietly, no card) everything they already reached */
  const PACE_V = 1;
  function migrate(s) {
    if (!s || !s.flk || typeof s.flk !== "object" || (s.flk.pv || 0) >= PACE_V) return false;
    const o = store(s); s.flk.seen = s.flk.seen || {};
    for (const f of paced()) {
      if (o[f.id] != null) continue;
      let ok = false; try { ok = !!f.when(s) || (typeof f.used === "function" && !!f.used(s)); } catch { ok = false; }
      if (ok) { o[f.id] = 0; s.flk.seen[f.id] = 1; }
    }
    s.flk.pv = PACE_V;
    return true;
  }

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
    let disc = 0; try { disc = new Set(s.discovered || []).size; } catch { disc = 0; }
    s.flk = { v: 1, pv: PACE_V, o: {}, base, disc, seen: {} };
    return s;
  }
  /* open by play: returns the features that opened now */
  function sync(s, quiet) {
    if (!gated(s)) return [];
    migrate(s);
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
    // one card at a time (the queue below); the first-hour features opening during the escape still wait for the one batch card
    if (BY[id] && s.flk && (BY[id].q || !quietNow(s))) { enqueue(s, id, why); return; }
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
  // ------------------------------------------------------------ pacing: the card queue (one at a time, when the screen is calm)
  const GAP = 8;   // seconds between two "New:" cards at least
  function enqueue(s, id, why) {
    const fl = s.flk; fl.seen = fl.seen || {}; fl.q = Array.isArray(fl.q) ? fl.q : [];
    if (fl.seen[id] || fl.q.some((x) => x.id === id)) return false;
    fl.q.push(why ? { id, why } : { id });
    pump(s);
    return true;
  }
  /* pure: the next card to show now, or null. calm: nothing else on screen. t in seconds. */
  function nextCard(s, t, calm) {
    const fl = s && s.flk; if (!fl || !Array.isArray(fl.q) || !fl.q.length || !calm) return null;
    if (t - (fl.lc || 0) < GAP) return null;
    fl.seen = fl.seen || {};
    while (fl.q.length) {
      const x = fl.q.shift();
      if (fl.seen[x.id] || !(BY[x.id] || x.card)) continue;
      fl.seen[x.id] = 1; fl.lc = t;
      if (x.card) return { ...x, name: x.card.title, line: x.card.line, sel: x.card.sel || [] };
      return { ...x, name: BY[x.id].name, line: BY[x.id].line, sel: BY[x.id].sel || [] };
    }
    return null;
  }
  const plOn = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl"; } catch { return false; } };
  /* the words on a paced feature's card, in the player's language */
  const tr = (x) => { try { return plOn() && typeof I18N !== "undefined" && I18N.tr ? (I18N.tr(x) ?? x) : x; } catch { return x; } };
  function cardText(id, why) {
    const f = BY[id]; if (!f) return null;
    const pl = plOn() && f.pl, line = pl ? f.pl.line : tr(f.line || "");
    const k = tr("New");
    return { kicker: plOn() && k === "New" ? "Nowość" : k, title: pl ? f.pl.name : tr(f.name), line: (why ? tr(why) + " " : "") + line };
  }
  /* [qa4] a system's own "New: …" card (careers, districts, homes, road tales) waits in the same queue as the gates' cards:
     card(s, { key, kicker, title, line, sel }) -> queued (true), or shown at once for a hero without pacing (old saves) */
  function card(s, c) {
    if (!c || !c.key) return false;
    const direct = () => { try { if (typeof REWARDS !== "undefined" && REWARDS.push) REWARDS.push({ kind: "unlock", ...c }); } catch { /* cards are optional */ } return false; };
    if (!s || !s.flk || typeof s.flk !== "object" || !gated(s)) return direct();
    const id = "c:" + c.key, fl = s.flk; fl.seen = fl.seen || {}; fl.q = Array.isArray(fl.q) ? fl.q : [];
    if (fl.seen[id] || fl.q.some((x) => x.id === id)) return false;
    fl.q.push({ id, card: { kicker: c.kicker || "New", title: c.title || "", line: c.line || c.text || "", sel: c.sel || [] } });
    pump(s);
    return true;
  }
  let pumpT = 0, calmN = 0, cardUp = false;
  const fightOn = () => { try { if (typeof NOTIFY === "undefined" || !NOTIFY.screen) return false; const sc = NOTIFY.screen(); return !!(sc.fight || sc.msg); } catch { return false; } };   // [qa4] .msg: a mini-game (lockpicking, the bard rhythm game …) is on screen
  /* [qa4] a card that lands just as you tap eats the tap: wait until the player has paused for a moment */
  let lastInput = 0;
  if (DOM) for (const ev of ["pointerdown", "keydown", "wheel"]) document.addEventListener(ev, () => { lastInput = Date.now(); }, { capture: true, passive: true });
  const idle = () => Date.now() - lastInput > 2500;
  const calmNow = (s) => idle() && !quietNow(s) && !(s.flk && Array.isArray(s.flk.held) && s.flk.held.length) && !busy() && !fightOn() && !(DOM && [...document.querySelectorAll("#lvlpick, #dun, .cg-over, #title, .pvote, .dft, .dlg2, body > .sc")].some((e) => e.offsetParent !== null || e.getClientRects().length > 0));
  function pump(s) {
    if (!DOM || pumpT || typeof setInterval !== "function") return;
    calmN = 0;
    pumpT = setInterval(() => {
      const fl = s && s.flk;
      if (!fl || !Array.isArray(fl.q) || !fl.q.length || !gated(s)) { clearInterval(pumpT); pumpT = 0; return; }
      const calm = calmNow(s);
      if (!calm && (cardUp || (DOM && document.querySelector(".rw-sheet")))) fl.lc = Date.now() / 1000;   // [qa4] the gap counts from when the last card (any reward card) was closed, not from when it came up
      if (calm) cardUp = false;
      calmN = calm ? calmN + 1 : 0;
      if (calmN < CALM_TICKS) return;
      const c = nextCard(s, Date.now() / 1000, true);
      if (!c) return;
      calmN = 0; cardUp = true;
      const tx = c.card ? { kicker: c.card.kicker, title: c.card.title, line: c.card.line } : cardText(c.id, c.why);
      try { if (typeof REWARDS !== "undefined" && REWARDS.push) REWARDS.push({ kind: "unlock", key: c.card ? c.id.slice(2) : "fl:" + c.id, kicker: tx.kicker, title: tx.title, line: tx.line, sel: c.sel }); } catch { /* cards are optional */ }
      glow(c.sel);
      try { if (typeof window !== "undefined" && window.__ui && window.__ui.save) setTimeout(() => window.__ui.save(), 50); } catch { /* the next autosave keeps it */ }
    }, 700);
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
    s.flk.lc = Date.now() / 1000;   // [pacing] the paced cards wait their turn after this one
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
  let cur = null;   // the hero on screen (for code that has no S at hand: shop filters)
  function apply(s) {
    if (s) cur = s;
    if (!DOM || !document.body) return;
    if (!styled) { styled = true; const st = document.createElement("style"); st.id = "featlock-css"; st.textContent = css(); document.head.appendChild(st); }
    if (s) { sync(s); if (s.flk && s.flk.held && s.flk.held.length) waitCalm(s); if (s.flk && Array.isArray(s.flk.q) && s.flk.q.length) pump(s); }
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
    // paced features (add): their Area sections, buttons and sub-tabs are refused while locked, like the level unlocks
    const sec0 = UNLOCKS.section, secs0 = UNLOCKS.sections, act0 = UNLOCKS.act, sf0 = UNLOCKS.sectionFeature, ll0 = UNLOCKS.lockedLine;
    UNLOCKS.section = (S, sec) => sec0(S, sec) && (!SECTION[sec] || isOpen(S, SECTION[sec]));
    UNLOCKS.sections = (S, list) => secs0(S, list).filter((x) => !SECTION[x] || isOpen(S, SECTION[x]));
    UNLOCKS.act = (S, a) => act0(S, a) || (ACT[a] && !isOpen(S, ACT[a]) ? "fl:" + ACT[a] : null);
    UNLOCKS.sectionFeature = (sec) => sf0(sec) || (SECTION[sec] ? "fl:" + SECTION[sec] : null);
    UNLOCKS.lockedLine = (id) => (typeof id === "string" && id.startsWith("fl:") ? (plOn() ? "Jeszcze nie teraz: to otworzy się, gdy pójdziesz dalej." : "Not yet: this opens as you go further.") : ll0(id));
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

  // files that loaded before this one queued their gates
  try { const pend = typeof self !== "undefined" && self.FEATLOCK_ADD; if (Array.isArray(pend)) { for (const d of pend) add(d); pend.length = 0; pend.push = (d) => add(d); } } catch { /* none */ }

  return { FEATS, isOpen, subOpen, newHero, sync, unlock, grant, on, apply, css, showAll, setShowAll, settingsRow, inIntro, release,
    add, gate, card, migrate, nextCard, cardText, enqueue, gated, act1, hero: () => cur, GAP, PACE_V, get(id) { return BY[id] || null; } };
})();
if (typeof module !== "undefined") module.exports = FEATLOCK;
