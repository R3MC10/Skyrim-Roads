/* campaign.js: the campaign teaches every system, one step at a time (CAMPAIGN). [OURS]
   Remigiusz (Dec 2026 survey): "I want the campaign designed around all the mechanics so players will learn everything over
   time as they level up and progress with the story." The full map of which step teaches what is in CAMPAIGN.md.
   Three parts:
   1) LESSONS: each main-quest step opens and teaches ONE system for a new hero (featlock.js gates them). When the step starts,
      the system opens early (FEATLOCK.grant) with a "New:" card: Bleak Falls Barrow → gathering, the Dragonstone → magic,
      Dragon Rising → shouts, the Way of the Voice → followers + horses, the Horn → proper dungeons, A Blade in the Dark →
      enchanting. Quest ids and stage numbers are unchanged, so old saves keep their progress.
   2) TRAINERS: short optional side quests, one per system (forge, alchemy, magic, sneak & locks, gathering, horses, party).
      They're offered in the Journal (NPCTASKS "Lessons" with a Start button) once the story reaches the trainer's town;
      starting one opens that system at once; finishing gives a small reward. They're normal QUESTS lines (trackable).
   3) THE JOURNAL: until the hero has tracked a quest once, the Journal button glows and the first Track button shows a
      pointer; any new quest or task makes the Journal button glow again until it's opened. Tracking the first time: 25 gold.
   4) PARTY: story progress is shared for CURRENT ACTIVE quests. The leader's quest stages go on the party record (p.qp);
      a member who has the same quest active, a step behind, moves on with them (rewards to each), one step at a time.
   Pure logic is node-testable (tests/test_campaign.js); CAMPAIGN.mount wires the page. */
const CAMPAIGN = (() => {
  const DOM = typeof document !== "undefined" && typeof document.createElement === "function" && typeof document.addEventListener === "function" && !!document.head;
  const now = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  const stageOf = (s, id) => {
    if (id === "main" && typeof NCRETIRE !== "undefined" && NCRETIRE.retired(s, "main")) return NCRETIRE.mainStage(s);   // [nc-retire] the new story stands in for the old main quest
    const v = s && s.quests && s.quests[id]; return !v ? -1 : v.done ? 99 : +v.stage || 0;
  };
  const sk = (s, n) => { const k = s && s.skills && s.skills[n]; return k ? (k.lvl || 0) * 1e4 + (+k.xp || 0) : 0; };
  const picked = (s) => Object.values((s && s.gather && s.gather.got) || {}).reduce((a, b) => a + (+b || 0), 0);
  const MAGIC = ["Destruction", "Restoration", "Alteration", "Illusion", "Conjuration"];
  const magicXp = (s) => MAGIC.reduce((a, n) => a + sk(s, n), 0);
  const isNew = (s) => !!(s && s.flk);

  // ------------------------------------------------------------ 1) lessons on the main quest
  /* main stage index → what it opens (unlocks.js ids via grant, featlock ids via unlock) and the one-line why */
  const LESSONS = {
    1: { grant: ["gathering"], why: "On the road to Bleak Falls Barrow, herbs grow everywhere." },
    2: { feat: ["magic"], why: "Farengar teaches you a little magic for the Dragonstone.", gift: "tome_sparks" },
    3: { grant: ["shouts"], why: "A dragon is coming. Its soul will be yours to spend." },
    4: { grant: ["followers", "horses"], why: "The Jarl names you Thane: Lydia is yours to command, and High Hrothgar is far — take a horse." },
    5: { grant: ["dungeons"], why: "Ustengrav is a proper dungeon: elite rooms and better loot." },
    6: { grant: ["enchanting"], why: "Delphine shows you how to put magic on your gear." },
  };
  /* [nc-retire] the same lessons along the new campaign's story (the old main quest is retired there) */
  const NC_WHY = {
    1: "The roads are quiet and the herbs grow thick: worth picking what you pass.",
    2: "A little magic, for what's coming. Someone left a tome with your name on it.",
    4: "You don't have to walk this alone: hire a sword arm, and buy a horse for the long roads.",
    5: "The ruins here go deeper than they should: elite rooms and better loot.",
    6: "Old runes on a gate taught you how magic sits on steel. Try it on your own gear.",
  };
  function lessonsDue(s) {
    const st = stageOf(s, "main"); if (st < 0) return [];
    return Object.keys(LESSONS).map(Number).filter((i) => i <= st);
  }
  function applyLessons(s) {
    if (!isNew(s) || typeof FEATLOCK === "undefined") return [];
    s.flk.les = s.flk.les || {};
    const done = [];
    for (const i of lessonsDue(s)) {
      if (s.flk.les[i]) continue;
      s.flk.les[i] = 1;
      const L0 = LESSONS[i], ncOn = typeof NCRETIRE !== "undefined" && NCRETIRE.on(s), L = ncOn && NC_WHY[i] ? { ...L0, why: NC_WHY[i] } : L0;
      for (const u of L.grant || []) { if (u === "shouts" && typeof NCRETIRE !== "undefined" && NCRETIRE.on(s)) continue; FEATLOCK.grant(s, u, L.why); }   // [nc-retire] no shouts in the new campaign
      for (const f of L.feat || []) FEATLOCK.unlock(s, f, L.why);
      if (L.gift && typeof G !== "undefined" && G.give && !(s.spells || []).includes(L.gift.replace(/^tome_/, ""))) { try { G.give(s, L.gift); } catch { /* no such item in this build */ } }
      done.push(i);
    }
    return done;
  }

  // ------------------------------------------------------------ 2) trainer side quests
  /* id → { name, giver, town, opens (unlock id) | feat (featlock id), after(s) = when it's offered, stage: one QUESTS stage } */
  // the picture on the "Quest" popup for each lesson (eventart.js story kinds)
  const LESSON_EMB = { train_smith: "homeowner", train_alch: "health", train_gather: "travel", train_magic: "college", train_sneak: "thieves", train_horse: "travel", train_party: "friends" };   // Journal emblems (uiart.js QUEST)
  const LESSON_ART = { train_smith: "house", train_alch: "college", train_gather: "dawn", train_magic: "college", train_sneak: "flagon", train_horse: "guard", train_party: "hall" };
  const TRAINERS = {
    train_smith: { name: "Hot Iron", giver: "Adrianne Avenicci, Warmaiden's", town: "Whiterun", opens: "smithing", after: (s) => stageOf(s, "main") >= 1,
      stage: { title: "Make Something", text: "Adrianne lets you use her forge in Whiterun (Area tab, Forge). Make or improve one thing: an Iron Dagger is the cheapest start.",
        obj: { test: (s, v) => sk(s, "Smithing") > ((v.snap || {}).smith ?? 0) }, reward: { gold: 40, items: ["mat_iron", "mat_leather"] } } },
    train_alch: { name: "A Pinch of This", giver: "Arcadia, Arcadia's Cauldron", town: "Whiterun", opens: "alchemy", after: (s) => stageOf(s, "main") >= 1,
      stage: { title: "Brew a Potion", text: "Arcadia shows you her alchemy table in Whiterun (Area tab, Alchemy). Mix two ingredients that share an effect into one potion.",
        obj: { test: (s, v) => sk(s, "Alchemy") > ((v.snap || {}).alch ?? 0) }, reward: { gold: 40, items: ["potion_health_minor", "potion_health_minor"] } } },
    train_gather: { name: "What the Land Gives", giver: "Faendal, Riverwood", town: "Riverwood", opens: "gathering", after: (s) => stageOf(s, "main") >= 1,
      stage: { title: "Pick Three", text: "Faendal says the land feeds whoever looks. Pick three plants or creature parts: they show as leaves on the map, walk close and gather.",
        obj: { test: (s, v) => picked(s) >= ((v.snap || {}).pick ?? 0) + 3 }, reward: { gold: 30, items: ["potion_stamina"] } } },
    train_magic: { name: "Sparks and Spells", giver: "Farengar Secret-Fire, Dragonsreach", town: "Whiterun", feat: "magic", after: (s) => stageOf(s, "main") >= 2,
      stage: { title: "Cast in a Fight", text: "Farengar wants to see you cast. Open Magic, put a spell on a hand, then use it in any fight.",
        obj: { test: (s, v) => magicXp(s) > ((v.snap || {}).magic ?? 0) }, reward: { gold: 50, items: ["tome_sparks"] } } },
    train_sneak: { name: "Quiet Hands", giver: "An off-duty guard, the Drunken Huntsman", town: "Whiterun", after: (s) => stageOf(s, "main") >= 1,
      stage: { title: "Pick a Lock or Sneak", text: "\"Locks and shadows. Learn them before the bandits do.\" Pick a lock (a chest or a door in a dungeon) or sneak up on a foe.",
        obj: { test: (s, v) => sk(s, "Lockpicking") + sk(s, "Sneak") + sk(s, "Pickpocket") > ((v.snap || {}).sneak ?? 0) }, reward: { gold: 40, items: ["lockpick", "lockpick", "lockpick"] } } },
    train_horse: { name: "Saddle Up", giver: "Skulvar Sable-Hilt, Whiterun Stables", town: "Whiterun", opens: "horses", after: (s) => stageOf(s, "main") >= 4 || (s.level || 1) >= 5,
      stage: { title: "Get a Horse", text: "Skulvar sells horses at the Whiterun Stables (Area tab, Stables). Buy one and ride it: every trip is faster and it carries more.",
        obj: { test: (s) => !!s.horse }, reward: { gold: 60, items: ["potion_stamina"] } } },
    train_party: { name: "Stronger Together", giver: "Hulda, the Bannered Mare", town: "Whiterun", after: (s) => !(typeof FEATLOCK !== "undefined" && FEATLOCK.inIntro(s)) && (s.level || 1) >= 2,
      stage: { title: "Travel With a Friend", text: "Hulda says the roads are kinder to groups. Open Social, invite a friend into a party (or join theirs), then travel together. Story quests you share move on together.",
        obj: { test: (s) => !!(s.flk && s.flk.partied) }, reward: { gold: 50, items: ["potion_health"] } } },
  };
  const snap = (s) => ({ smith: sk(s, "Smithing"), alch: sk(s, "Alchemy"), pick: picked(s), magic: magicXp(s), sneak: sk(s, "Lockpicking") + sk(s, "Sneak") + sk(s, "Pickpocket") });
  /* register the lines with quests.js once */
  function registerLines() {
    if (typeof QUESTS === "undefined") return;
    for (const [id, t] of Object.entries(TRAINERS)) {
      if (QUESTS.L[id]) continue;
      QUESTS.L[id] = { name: t.name, giver: `${t.giver}, ${t.town}`, trainer: true, story: LESSON_ART[id] || "hall", stages: [t.stage] };
      if (typeof UIART !== "undefined" && UIART.QUEST && !UIART.QUEST[id]) UIART.QUEST[id] = UIART.QUEST[LESSON_EMB[id]] || UIART.QUEST.jobs;   // its Journal emblem
      QUESTS.REC[id] = [1];
    }
  }
  const started = (s, id) => !!(s && s.quests && s.quests[id]);
  /* trainer quests this hero is offered now (not started yet) */
  function offers(s) {
    if (!isNew(s)) return [];
    return Object.keys(TRAINERS).filter((id) => !started(s, id) && (() => { try { return TRAINERS[id].after(s); } catch { return false; } })());
  }
  /* start one: opens its system and tracks it. Returns the line to show, or "" */
  function startTrainer(s, id) {
    const t = TRAINERS[id]; if (!s || !t || started(s, id)) return "";
    registerLines();
    s.quests = s.quests || {};
    s.quests[id] = { stage: 0, t: now(), base: { ...(s.stats || {}) }, snap: snap(s) };
    s.trackQ = id;
    if (typeof FEATLOCK !== "undefined") {
      if (t.opens) FEATLOCK.grant(s, t.opens, `${t.giver.split(",")[0]} shows you how.`);
      if (t.feat) FEATLOCK.unlock(s, t.feat, `${t.giver.split(",")[0]} shows you how.`);
    }
    return `New quest: ${t.name}. ${t.stage.text}`;
  }
  /* the Journal's "Lessons": offers with a Start button (npctasks.js) */
  function lessonEntries(s) {
    return offers(s).map((id) => {
      const t = TRAINERS[id];
      return { key: "lesson:" + id, title: `Lesson: ${t.name}`, giver: t.giver, from: t.town, objective: t.stage.title, text: t.stage.text,
        reward: lessonReward(t), place: t.town, tab: "misc", offer: true, act: { label: "Start lesson", run: (S) => startTrainer(S, id) } };
    });
  }
  function lessonReward(t) {
    const r = t.stage.reward || {};
    const it = (r.items || []).map((i) => (typeof D !== "undefined" && D.ITEMS[i] ? D.ITEMS[i].name : i));
    return [r.gold ? `${r.gold} gold` : "", ...it].filter(Boolean).join(", ");
  }

  // ------------------------------------------------------------ 3) the Journal
  /* what's in the Journal now (quests + their stages + task keys): a change makes the Journal button glow */
  function journalSig(s) {
    const q = Object.entries((s && s.quests) || {}).filter(([, v]) => v && !v.done).map(([id, v]) => id + ":" + (v.stage || 0)).sort();
    let t = []; try { if (typeof NPCTASKS !== "undefined") t = NPCTASKS.list(s).map((e) => e.key).sort(); } catch { t = []; }
    return q.join(",") + "|" + t.join(",");
  }
  /* should the Journal button glow? (new hero only) */
  function journalNew(s) {
    if (!isNew(s)) return false;
    if (!s.flk.tracked) return true;   // until the first Track, the Journal keeps calling
    return s.flk.jsig !== journalSig(s);
  }
  function journalSeen(s) { if (isNew(s)) s.flk.jsig = journalSig(s); }
  /* the first Track: a small thank-you and the Journal stops insisting */
  function tracked(s) {
    if (!isNew(s) || s.flk.tracked) return "";
    s.flk.tracked = 1;
    s.gold = (s.gold || 0) + 25;
    journalSeen(s);
    return "Tracked! The compass, the map's gold marker and your goal line follow this quest now. (+25 gold)";
  }

  // ------------------------------------------------------------ 4) party: shared progress on active quests
  /* the leader's current story stages, for the party record */
  function leaderStages(s) {
    const out = {};
    for (const [id, v] of Object.entries((s && s.quests) || {})) {
      if (!v || typeof QUESTS === "undefined" || !QUESTS.L[id]) continue;
      if (TRAINERS[id] || id === "opening") continue;   // lessons and the opening are your own
      out[id] = v.done ? QUESTS.L[id].stages.length : +v.stage || 0;
    }
    return out;
  }
  /* a member catches up one step on each quest they also have active and are behind on. Returns messages. */
  function shareStep(s, qp) {
    const msgs = [];
    if (!s || !qp || typeof QUESTS === "undefined") return msgs;
    for (const [id, st] of Object.entries(qp)) {
      const v = s.quests && s.quests[id];
      if (!v || v.done || !QUESTS.L[id] || TRAINERS[id] || id === "opening") continue;
      if ((+v.stage || 0) >= +st) continue;
      const m = [];
      QUESTS.advance(s, id, m);
      msgs.push(`Party progress: ${m[0] ? m[0].trim() : QUESTS.L[id].name}`);
    }
    return msgs;
  }
  const sameStages = (a, b) => JSON.stringify(a || {}) === JSON.stringify(b || {});

  // ------------------------------------------------------------ one call per render (ui.js → UNLOCKS.applyBody)
  function sync(s) {
    if (!isNew(s)) return;
    registerLines();
    applyLessons(s);
    if (DOM) paintJournal(s);
  }

  // ------------------------------------------------------------ the page
  const JSEL = ["#tabs [data-tab=log]", "[data-twq=log]"];
  let lastS = null;
  function paintJournal(s) {
    lastS = s;
    const on = journalNew(s);
    for (const q of JSEL) for (const el of document.querySelectorAll(q)) el.classList.toggle("cg-jnew", on);
    if (isNew(s) && !s.flk.tracked) setTimeout(() => pointTrack(s), 60);   // the Journal panel is drawn right after this
    else for (const b of document.querySelectorAll(".cg-pointme")) b.classList.remove("cg-pointme");
  }
  function pointTrack(s) {
    if (isNew(s) && !s.flk.tracked) {
      const b = document.querySelector('[data-act="qtrack"]:not(.on)') || document.querySelector('[data-act="qtrack"]');
      if (b) { b.classList.add("cg-pointme"); if (!b.dataset.cghint) b.dataset.cghint = typeof I18N !== "undefined" && I18N.t ? I18N.t("Tap to follow this quest") : "Tap to follow this quest"; }
    } else for (const b of document.querySelectorAll(".cg-pointme")) b.classList.remove("cg-pointme");
  }
  function css() {
    return `@keyframes cgPulse{0%,100%{box-shadow:0 0 0 0 rgba(255,214,120,0)}50%{box-shadow:0 0 12px 3px rgba(255,214,120,.8)}}
.cg-jnew{animation:cgPulse 1.4s ease-in-out infinite;border-radius:10px}
.cg-pointme{position:relative;animation:cgPulse 1.4s ease-in-out infinite}
.cg-pointme::after{content:attr(data-cghint);position:absolute;left:50%;bottom:calc(100% + 8px);transform:translateX(-50%);white-space:nowrap;
  background:rgba(18,16,12,.95);color:#f3e6c4;border:1px solid rgba(255,214,120,.7);border-radius:8px;padding:5px 9px;font-size:12px;pointer-events:none;z-index:5}
@media (prefers-reduced-motion:reduce){.cg-jnew,.cg-pointme{animation:none;box-shadow:0 0 0 2px rgba(255,214,120,.9)}}
body.reduce-motion .cg-jnew,body.reduce-motion .cg-pointme{animation:none;box-shadow:0 0 0 2px rgba(255,214,120,.9)}`;
  }
  let ctxP = null, lastQp = null;
  function partyTick() {
    if (!ctxP) return;
    let s = null, p = null;
    try { s = ctxP.S(); p = ctxP.party(); } catch { return; }
    if (!s || !p || !Array.isArray(p.members) || p.members.length < 2) return;
    if (s.flk) { s.flk.met = 1; s.flk.partied = 1; }
    if (p.leader === s.id) {
      const qp = leaderStages(s);
      if (!sameStages(qp, p.qp) && !sameStages(qp, lastQp)) {
        lastQp = qp;
        try { ctxP.Store.change("parties", p.id, (x) => (x ? { ...x, qp } : x)); } catch { /* offline: next tick */ }
      }
      return;
    }
    const msgs = shareStep(s, p.qp);
    if (msgs.length) {
      try { if (typeof QUESTS !== "undefined") msgs.push(...QUESTS.check(s)); } catch { /* fine */ }
      try { ctxP.persist && ctxP.persist(); } catch { /* fine */ }
      try { ctxP.toast && ctxP.toast(msgs[0]); } catch { /* fine */ }
    }
  }
  function mount() {
    if (!DOM || mount.done) return; mount.done = true;
    const st = document.createElement("style"); st.id = "campaign-css"; st.textContent = css(); document.head.appendChild(st);
    document.addEventListener("click", (e) => {
      const t = e.target && e.target.closest ? e.target : null; if (!t || !lastS) return;
      if (t.closest('[data-act="qtrack"]')) { const m = tracked(lastS); if (m) setTimeout(() => { try { if (typeof REWARDS !== "undefined") REWARDS.push({ kind: "goal", title: "Quest tracked", text: "+25 gold" }); if (window.__dbg && window.__dbg.toast) window.__dbg.toast(m); } catch { /* fine */ } }, 300); }
      if (t.closest(JSEL.join(","))) { journalSeen(lastS); paintJournal(lastS); }
    }, true);
    setInterval(partyTick, 3000);
  }

  // ------------------------------------------------------------ wiring
  registerLines();
  if (typeof NPCTASKS !== "undefined") NPCTASKS.register("lessons", (S) => lessonEntries(S));
  if (typeof UNLOCKS !== "undefined") {
    const a0 = UNLOCKS.applyBody;
    UNLOCKS.applyBody = (S) => { const r = a0(S); try { sync(S); } catch (e) { console.warn("campaign", e); } return r; };
  }
  if (typeof PARTYPLAY !== "undefined" && PARTYPLAY.ui) {
    const u0 = PARTYPLAY.ui;
    PARTYPLAY.ui = (ctx) => { ctxP = ctx; return u0(ctx); };
  }
  if (DOM) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
  }

  return { LESSONS, TRAINERS, lessonsDue, applyLessons, offers, startTrainer, lessonEntries, journalSig, journalNew, journalSeen, tracked,
    leaderStages, shareStep, sync, registerLines };
})();
if (typeof module !== "undefined") module.exports = CAMPAIGN;
