/* nc_story.js: the engine behind the new campaign's story (CAMPAIGN2.md §6, §10, §15.4). [OURS] Hidden behind CAMPAIGN2.
   Content files (nc_act1.js, nc_side_act1.js, nc_comps_act1.js…) describe quests as data with English and Polish side by
   side; this file turns them into normal quest lines (QUESTS.L), so the Journal, tracking, the compass, the party's shared
   progress (campaign.js) and the HUD all work as for any other quest.

   ---- QUEST SHAPE (every text is { en, pl }) ----
   NCQ.add("nc_act1", {
     name, giver, main?: true, rec: [levels per stage],
     hook?: { place, dlg, need?: cond (dialogue2.js), lead: {en,pl} },   // side quests: a lead in the Journal (Misc) and a
                                                                       // talk at the place whose last option starts it
     stages: [{
       title, text,
       obj: { talk: place, label, dlg: "talk id", done: "flag" }       // a talk (dialogue2.js); the stage ends when the flag is set
          | { talk: place, label, fight: foe, allies: [[name, dmg]], win } // a fight (turn-based, as other quests)
          | { go: place } | { clear: place, ever? } | { flag: "flag" } | { test: (S) => bool },
            (flag/test stages may add at: place (map target) and prog: (S) => {en,pl} (progress shown in the Journal))
       night?: true,                                                     // talk/fight only after dark
       scene?: "scene id",                                               // plays when this stage begins
       reward: { gold, items: [ids], flags: [flags], start: "quest id", run: (S) => text }
     }],
     done?: (S) => text                                                  // when the line ends
   });
   Flags live in S.nc2f (shared with dialogue2.js). Every stage that ends also sets S.nc2f["<quest>:<stage>"], so teammates
   moved on by the party (campaign.js shareStep) get the same flags as the leader.

   ---- WHEN THE STORY FINDS YOU (§6.2) ----
   After the intro a sealed letter lands in your pack. "A Letter With No Sender" starts at whichever comes first:
   level 5 · Bleak Falls Barrow, Riverwood after dark or Whiterun · 6 hours of play · you read the letter (Journal → Misc).

   ---- SCENES ----
   SCENEHOOK.play(def, S, onDone): plays through scenes.js (SCENES); a plain title card only if SCENES can't (node, old page). Scene defs use
   the SCENES shape (scenes.js header). A stage's scene plays the next quiet moment after the stage begins.

   NCSTORY.hooks({ toast, persist, render }) is called once by ui.js. NCSTORY.talk(S, id) is the Journal's talk button. */
const SCENEHOOK = (() => {
  const DOM = typeof document !== "undefined";
  const DEFS = {};
  const lang = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "pl" : "en"; } catch (e) { return "en"; } };
  const L = (x) => (x == null ? "" : typeof x === "string" ? x : lang() === "pl" ? FINPL(x.pl ?? x.en ?? "") : x.en ?? "");   // [nc-pl] heroine forms
  const FINPL = ((s) => { try { return typeof I18N !== "undefined" && I18N.fin ? I18N.fin(s) : s; } catch (e) { return s; } });
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function define(def) { if (def && def.id) { DEFS[def.id] = def; try { if (typeof SCENES !== "undefined" && SCENES.define) SCENES.define(def); } catch (e) { /* card fallback */ } } return def; }
  const get = (id) => DEFS[id] || null;
  /* the fallback: one card per shot (lines of a shot joined), tap to go on */
  function card(def, onDone) {
    if (!DOM) { onDone && onDone(); return; }
    const shots = (def.shots || []).map((s) => ({ title: L(s.title), text: (s.lines || []).map(L).join(" ") || L(s.text) })).filter((x) => x.title || x.text);
    let i = 0;
    const el = document.createElement("div"); el.id = "nc2card"; el.className = "nc2card"; document.body.appendChild(el);
    const show = () => {
      const s = shots[i];
      if (!s) { el.remove(); onDone && onDone(); return; }
      el.innerHTML = `<div class="nc2card-in">${s.title ? `<h2>${esc(s.title)}</h2>` : ""}<p>${esc(s.text)}</p><small>${esc(lang() === "pl" ? "Stuknij, by iść dalej" : "Tap to continue")}</small></div>`;
    };
    el.addEventListener("click", () => { i++; show(); });
    show();
  }
  function play(def, S, onDone) {
    if (typeof def === "string") def = get(def);
    if (!def) { onDone && onDone(); return false; }
    try { if (typeof SCENES !== "undefined" && SCENES.play) { if (!SCENES.get(def.id)) SCENES.define(def); if (SCENES.play(def.id, { S, onDone })) return true; } } catch (e) { /* card */ }
    card(def, onDone);
    return true;
  }
  const busy = () => DOM && !!((typeof SCENES !== "undefined" && SCENES.playing) || document.getElementById("modal") || document.getElementById("dlg2") || document.getElementById("tbf") || document.getElementById("nc2card") || document.querySelector(".scn, #scenes, .intro-ov"));
  return { define, get, play, card, busy, DEFS };
})();

const NCQ = (() => {
  const DEFS = {};
  const PL = {};
  const EN = (x) => (x == null ? "" : typeof x === "string" ? x : x.en ?? "");
  const pair = (x) => { if (x && typeof x === "object" && x.en) { const pl = x._pl ?? x.pl; if (pl) PL[x.en] = pl; } return EN(x); };
  /* a text pair whose Polish is finished for the hero when it's read: {g:man|woman} and -łeś → -łaś (i18n.js fin) */
  const t = (en, pl) => ({ en, _pl: pl, get pl() { try { return typeof I18N !== "undefined" && I18N.fin ? I18N.fin(pl) : pl; } catch (e) { return pl; } } });
  const flag = (S, f) => !!(S && S.nc2f && S.nc2f[f]);
  const setFlag = (S, f) => { (S.nc2f = S.nc2f || {})[f] = 1; };
  /* a foe for a quest fight (same shape quests.js uses) */
  /* extra.hollow: a Hollowborn id (nc_hollow.js) whose moves, look and fighting style the foe borrows (intents and damage
     previews then know its moves); extra.boss: a story boss with that prince's phases (nc_bossphases.js, e.bossProf) */
  const foe = (name, health, damage, tags, extra = {}) => {
    const e = { name: EN(name), pl: name?.pl, health, damage, tags, level: 10, danger: "high", gold: [0, 0], text: EN(extra.text || ""), qboss: tags.includes("elite"), nc2: true, ...extra, ...(extra.text ? { text: pair(extra.text) } : {}) };
    const h = extra.hollow && typeof NCHOLLOW !== "undefined" && NCHOLLOW.template ? NCHOLLOW.template(extra.hollow) : null;
    if (h) {
      Object.assign(e, { nc: h.nc, ncId: h.ncId, ncKit: h.ncKit, ...(h.arch ? { arch: h.arch } : {}), ...(h.element ? { element: h.element } : {}), ...(h.nameless ? { nameless: true } : {}) });
      if (!e.tags.includes("hollow")) e.tags = [...e.tags, "hollow"];
      if (extra.boss) { e.boss = true; e.bossProf = extra.bossProf || "ncb_herald_" + h.nc; if (extra.epithet) e.epithet = extra.epithet; }
    }
    delete e.hollow;
    return e;
  };
  function compileObj(id, i, o, st) {
    const out = {};
    if (o.talk) { out.talk = o.talk; out.label = pair(o.label) || "Talk"; }
    if (o.go) out.go = o.go;
    if (o.clear) { out.clear = o.clear; if (o.ever) out.ever = true; }
    if (o.fight) {
      out.fight = { ...o.fight }; if (o.fight.pl) PL[o.fight.name] = o.fight.pl;
      if (o.allies) out.allies = o.allies.map(([n, d]) => [pair(n), d]);
      if (o.win) out.winText = pair(o.win);
      if (o.lose) out.loseText = pair(o.lose);
      if (o.nonlethal) out.nonlethal = o.nonlethal;
    }
    if (o.dlg) { out.dlg = o.dlg; const done = o.done || `${o.dlg}:done`; out.test = (S) => flag(S, done) || flag(S, `${id}:${i}`); }
    if (o.flag) out.test = (S) => flag(S, o.flag) || flag(S, `${id}:${i}`);
    if (typeof o.test === "function") out.test = o.test;
    /* [story polish] a stage that completes by itself (test/flag) can still point somewhere: `at` is its map target (the
       Journal's Go / Show on map, the compass, "Show the way"); `prog` (S) => {en,pl} | text is shown after the objective,
       e.g. "2 of 5 remembered", so the player always sees how far along they are */
    if (o.at) out.at = o.at;
    if (typeof o.prog === "function") out.prog = (S) => { try { const x = o.prog(S); return x == null ? "" : typeof x === "string" ? x : (typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? (I18N.fin ? I18N.fin(x.pl ?? x.en) : x.pl ?? x.en) : x.en); } catch (e) { return ""; } };
    if (st.night || o.night) out.need = (S) => (typeof G !== "undefined" && G.isNight && !G.isNight(G.now()) ? (typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "Wróć po zmroku." : "Come back after dark.") : null);
    return out;
  }
  /* [OURS] the main story teaches as you go (CAMPAIGN2.md §15.14, level curve): from Act IV each main stage grows your three
     most-trained skills by part of a level, so a player who follows the story stays at the recommended level for Acts V–VI.
     STORY_XP[act] = fraction of a skill level per stage, for each of the three skills. */
  const STORY_XP = { 4: 0.6, 5: 0.9, 6: 1.1 };
  /* [endgame QA] known before the switch hands NCQ.PL to I18N (pair() inside storyXp ran too late: the line stayed English) */
  const XP_HEAD = { en: "What you've lived through sharpens your skills.", pl: "To, co przeżyłeś, wyostrza twoje umiejętności." }; pair(XP_HEAD);
  function storyXp(S, id) {
    const act = +((/^nc_act(\d)$/.exec(id) || [])[1] || 0), frac = STORY_XP[act];
    if (!frac || !S || !S.skills || typeof G === "undefined" || !G.useSkill || typeof F === "undefined" || !F.skillXpNeeded) return "";
    const top = Object.entries(S.skills).filter(([k, v]) => k !== "Athletics" && v && v.lvl < 100).sort((a, b) => b[1].lvl - a[1].lvl).slice(0, 3);
    const ups = []; try { for (const [k, v] of top) { v.xp = (+v.xp || 0) + frac * F.skillXpNeeded(k, v.lvl); ups.push(...G.useSkill(S, k, 0)); } } catch (e) { return ""; }
    const head = pair(XP_HEAD);
    return ups.length ? head + " " + ups.join(". ") + "." : head;
  }
  function add(id, d) {
    d = { ...d, id };
    DEFS[id] = d;
    const stages = d.stages.map((st, i) => {
      const r = st.reward || {};
      return {
        title: pair(st.title), text: pair(st.text), obj: compileObj(id, i, st.obj || {}, st), nc2scene: st.scene || null,
        reward: {
          gold: r.gold || 0, items: r.items || [], title: r.title ? pair(r.title) : undefined,
          run: (S) => {
            setFlag(S, `${id}:${i}`);
            for (const f of r.flags || []) setFlag(S, f);
            let txt = "";
            try { if (r.run) txt = r.run(S) || ""; } catch (e) { /* a reward never breaks the quest */ }
            if (r.start) { const m = start(S, r.start); if (m) txt += " " + m; }
            if (d.main) { const m = storyXp(S, id); if (m) txt += " " + m; }
            const next = d.stages[i + 1];
            if (next && next.scene) NCSTORY.queueScene(S, next.scene);
            return txt ? " " + txt.trim() : "";
          },
        },
      };
    });
    const line = { name: pair(d.name), giver: pair(d.giver), stages, nc2: true, story: d.story || (d.main ? "claw" : "dawn"),
      then: (S, msgs) => { try { const t = d.done ? d.done(S) : ""; if (t) msgs.push(" " + t); } catch (e) { /* ended anyway */ } } };
    if (d.hook && d.hook.lead) pair(d.hook.lead);
    d.line = line;
    if (registered) { install(id); try { if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, PL); } catch (e) { /* English only */ } }   // lines added after the switch came on still get their Polish
    return d;
  }
  let registered = false;
  function install(id) {
    if (typeof QUESTS === "undefined") return;
    const d = DEFS[id];
    QUESTS.L[id] = d.line;
    QUESTS.REC[id] = d.rec || d.stages.map(() => 1);
  }
  /* the lines become real quest lines the first time the switch is on (inert while off) */
  function register() {
    if (registered) return;
    registered = true;
    for (const id of Object.keys(DEFS)) install(id);
    try { if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, PL); } catch (e) { /* English only */ }
  }
  function start(S, id) {
    const d = DEFS[id]; if (!d || !S) return "";
    register();
    const q = (S.quests = S.quests || {});
    if (q[id]) return "";
    q[id] = { stage: 0, t: typeof G !== "undefined" ? G.now() : Date.now() / 1000, base: { ...(S.stats || {}) } };
    if (d.added && d.added.length) q[id].lay = d.added.length;
    if (d.stages[0].scene) NCSTORY.queueScene(S, d.stages[0].scene);
    const pl = typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl";
    const msg = pl ? `Nowe zadanie: ${d.name.pl}.` : `New quest: ${d.name.en}.`;
    try { if (typeof G !== "undefined" && G.note) G.note(S, " " + msg); } catch (e) { /* noted later */ }
    return msg;
  }
  /* [endgame QA] a step added to a line after players already started it (def.added: [{ at: index in today's list, flag:
     a flag only that step's reward sets }], oldest first). A hero who was already past that point when the update came
     still has the old numbering: their step index (and the "<quest>:<n>" flags) would point one step back, so they'd
     replay a fight or a talk they already did. Here they move up by one, once per added step (q.lay stamps it). A hero
     past the point who has the step's flag played it already (new numbering) and is left alone. */
  function relayout(S) {
    if (!S || !S.quests) return 0;
    let moved = 0;
    for (const [id, d] of Object.entries(DEFS)) {
      const q = S.quests[id], add = d.added;
      if (!q || !add || !add.length || (+q.lay || 0) >= add.length) continue;
      for (let k = +q.lay || 0; k < add.length; k++) {
        const a = add[k];
        if (q.done || !((+q.stage || 0) > a.at) || flag(S, a.flag)) continue;
        q.stage = (+q.stage || 0) + 1;
        const f = (S.nc2f = S.nc2f || {});
        for (let j = d.stages.length - 1; j > a.at; j--) { if (f[`${id}:${j - 1}`]) f[`${id}:${j}`] = 1; else delete f[`${id}:${j}`]; }
        f[`${id}:${a.at}`] = 1;
        moved++;
      }
      q.lay = add.length;
    }
    return moved;
  }
  const started = (S, id) => !!(S && S.quests && S.quests[id]);
  const doneQ = (S, id) => !!(S && S.quests && S.quests[id] && S.quests[id].done);
  const stage = (S, id) => (S && S.quests && S.quests[id] ? (S.quests[id].done ? DEFS[id].stages.length : S.quests[id].stage) : -1);
  return { add, start, started, done: doneQ, stage, register, relayout, foe, flag, setFlag, pair, t, DEFS, PL, storyXp, STORY_XP, get registered() { return registered; } };
})();

const NCSTORY = (() => {
  const DOM = typeof document !== "undefined";
  const on = (S) => typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(S);
  const lang = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "pl" : "en"; } catch (e) { return "en"; } };
  const L = (x) => (x == null ? "" : typeof x === "string" ? x : lang() === "pl" ? FINPL(x.pl ?? x.en ?? "") : x.en ?? "");   // [nc-pl] heroine forms
  const FINPL = ((s) => { try { return typeof I18N !== "undefined" && I18N.fin ? I18N.fin(s) : s; } catch (e) { return s; } });
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const nowS = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  let H = { toast: null, persist: null, render: null };
  let curS = null;
  const MAIN = "nc_act1";
  const LETTER = "nc_letter";
  const st = (S) => (S.nc2 = S.nc2 || { pt: 0, last: 0 });

  // ---- the letter (an item in your pack until you read it)
  function letterItem() {
    if (typeof D === "undefined" || D.ITEMS[LETTER]) return;
    D.ITEMS[LETTER] = { name: "Sealed Letter", slot: "misc", weight: 0, value: 0, noTrade: true, quest: true, desc: "No name on it. The seal is warm." };
  }
  const introDone = (S) => !S.intro || S.intro.done || (typeof INTRO !== "undefined" && INTRO.done && (() => { try { return INTRO.done(S); } catch (e) { return true; } })());
  function giveLetter(S) {
    const s = st(S);
    if (s.letter || NCQ.started(S, MAIN)) return;
    s.letter = 1;
    letterItem();
    try { if (typeof G !== "undefined" && G.give) G.give(S, LETTER, 1); } catch (e) { /* the Journal still has it */ }
    try { if (typeof G !== "undefined" && G.note) G.note(S, lang() === "pl" ? " W plecaku masz zapieczętowany list. Nie pamiętasz, skąd się wziął." : " There's a sealed letter in your pack. You don't remember where it came from."); } catch (e) { /* noted */ }
  }
  const hasLetter = (S) => (S.inv || []).some((r) => r.item === LETTER);
  function readLetter(S) {
    if (!on(S) || NCQ.started(S, MAIN)) return "";
    const i = (S.inv || []).findIndex((r) => r.item === LETTER);
    if (i >= 0) { if ((S.inv[i].qty || 1) > 1) S.inv[i].qty--; else S.inv.splice(i, 1); }
    st(S).read = 1;
    return NCQ.start(S, MAIN);
  }
  /* §6.2: level 5 · a place · 6 hours of play · the letter */
  function trigger(S) {
    if (NCQ.started(S, MAIN) || !NCQ.DEFS[MAIN]) return "";
    const s = st(S);
    const night = typeof G !== "undefined" && G.isNight ? G.isNight(nowS()) : false;
    const why = (S.level || 1) >= 5 ? "level"
      : S.location === "Bleak Falls Barrow" || S.location === "Whiterun" || (S.location === "Riverwood" && night) ? "place"
      : s.pt >= 6 * 3600 ? "hours" : "";
    if (!why) return "";
    const i = (S.inv || []).findIndex((r) => r.item === LETTER);
    if (i >= 0) S.inv.splice(i, 1);
    s.why = why;
    const pl = lang() === "pl";
    const m = NCQ.start(S, MAIN);
    return (pl ? "List w twoim plecaku robi się ciepły. Pora go otworzyć. " : "The letter in your pack has grown warm. Time to open it. ") + m;
  }
  /* play time while the switch is on (capped steps, so a phone left asleep doesn't count) */
  function clock(S) {
    const s = st(S), t = Date.now() / 1000;
    if (s.last) s.pt += Math.max(0, Math.min(120, t - s.last));
    s.last = t;
  }
  /* run on every quest check while the switch is on */
  function tick(S) {
    if (!S || !on(S)) return "";
    curS = S;
    NCQ.register();
    try { NCQ.relayout(S); } catch (e) { /* the old numbering stays */ }
    clock(S);
    if (!introDone(S)) return "";
    giveLetter(S);
    return trigger(S);
  }

  // ---- side-quest leads (Journal → Misc) and their talks
  function leads(S) {
    if (!on(S)) return [];
    const out = [];
    for (const d of Object.values(NCQ.DEFS)) {
      if (!d.hook || NCQ.started(S, d.id)) continue;
      if (d.hook.need && typeof DIALOGUE2 !== "undefined" && !DIALOGUE2.cond(S, d.hook.need)) continue;
      const here = S.location === d.hook.place && !S.trip && !S.dungeon;
      out.push({ key: "nc2lead:" + d.id, tab: "misc", title: L(d.name), giver: L(d.giver), objective: L(d.hook.lead), place: d.hook.place,
        act: here && typeof DIALOGUE2 !== "undefined" ? { label: lang() === "pl" ? "Porozmawiaj" : "Talk", run: (S2) => openTalk(S2, d.hook.dlg) } : null });
    }
    if (hasLetter(S) && !NCQ.started(S, MAIN)) out.push({ key: "nc2letter", tab: "misc", title: lang() === "pl" ? "Zapieczętowany list" : "A sealed letter",
      giver: "", objective: lang() === "pl" ? "Bez nadawcy. Pieczęć jest ciepła. Otwórz, kiedy zechcesz wiedzieć." : "For the one with no past. Read it when you want to know.",
      act: { label: lang() === "pl" ? "Przeczytaj" : "Read it", run: (S2) => readLetter(S2) } });
    return out;
  }
  /* a talk here, right now (a quest stage or a side-quest hook) */
  function talkHere(S) {
    if (!S || !on(S) || S.trip || S.dungeon || typeof QUESTS === "undefined") return null;
    for (const a of QUESTS.active(S)) {
      const o = a.st && a.st.obj; if (!o || !o.dlg || o.talk !== S.location || !NCQ.DEFS[a.id]) continue;
      if (o.need && o.need(S)) continue;
      const src = NCQ.DEFS[a.id].stages[a.stage]; return { dlg: o.dlg, label: (src && src.obj && src.obj.label) || o.label, qid: a.id };
    }
    for (const d of Object.values(NCQ.DEFS)) {
      if (!d.hook || NCQ.started(S, d.id) || d.hook.place !== S.location) continue;
      if (d.hook.need && typeof DIALOGUE2 !== "undefined" && !DIALOGUE2.cond(S, d.hook.need)) continue;
      const g = L(d.giver).split(",")[0];
      return { dlg: d.hook.dlg, label: { en: `${g} wants a word`, pl: `Chce pogadać: ${g}` }, qid: d.id, lead: true };
    }
    return null;
  }
  function after(S) {
    if (typeof QUESTS === "undefined") return;
    const msgs = QUESTS.check(S);
    try { H.persist && H.persist(); } catch (e) { /* saved later */ }
    try { H.render && H.render(); } catch (e) { /* drawn later */ }
    if (msgs.length) try { H.toast && H.toast(msgs.join(" ")); } catch (e) { /* in the diary anyway */ }
  }
  function openTalk(S, dlg) {
    if (typeof DIALOGUE2 === "undefined" || !DIALOGUE2.get(dlg)) return "";
    DIALOGUE2.open(S, dlg, { onClose: () => after(S) });
    return "";
  }
  /* the Journal's talk button for one of our stages: a talk opens the conversation; fights go the normal way */
  function talk(S, id) {
    if (!S || !NCQ.DEFS[id] || typeof QUESTS === "undefined") return false;
    const v = (S.quests || {})[id]; if (!v || v.done) return false;
    const st0 = QUESTS.L[id].stages[v.stage], o = st0 && st0.obj;
    if (!o || !o.dlg) return false;
    if (o.need) { const why = o.need(S); if (why) { try { H.toast && H.toast(why); } catch (e) { /* no page */ } return true; } }
    openTalk(S, o.dlg);
    return true;
  }
  function wrapQuests() {
    if (typeof QUESTS === "undefined" || QUESTS._nc2) return;
    QUESTS._nc2 = true;
    const check0 = QUESTS.check, talk0 = QUESTS.talk;
    QUESTS.check = (s, ...rest) => {
      let pre = "";
      try { pre = tick(s); } catch (e) { /* the story waits */ }
      const msgs = check0.call(QUESTS, s, ...rest);
      return pre ? [pre, ...msgs] : msgs;
    };
    QUESTS.talk = (s, id, t) => {
      const o = NCQ.DEFS[id] && s.quests?.[id] && !s.quests[id].done ? QUESTS.L[id].stages[s.quests[id].stage]?.obj : null;
      if (o && o.dlg) { talk(s, id); return { text: "" }; }
      return talk0.call(QUESTS, s, id, t);
    };
  }

  // ---- scenes: queued when a stage begins, played at the next quiet moment
  function queueScene(S, id) { if (S && id) (st(S).scn = st(S).scn || []).push(id); }
  function playPending(S) {
    const s = st(S);
    if (!s.scn || !s.scn.length || SCENEHOOK.busy()) return;
    const id = s.scn.shift();
    SCENEHOOK.play(id, S, () => { try { H.persist && H.persist(); } catch (e) { /* later */ } });
  }

  // ---- "a story talk is here" chip (like the companions' chip)
  function chip(S) {
    if (!DOM) return;
    let el = document.getElementById("nc2story");
    const h = talkHere(S);
    if (!h || (typeof DIALOGUE2 !== "undefined" && DIALOGUE2.isOpen()) || SCENEHOOK.busy()) { if (el) el.remove(); return; }
    try { if (typeof NCSIDE !== "undefined" && NCSIDE.dock) NCSIDE.dock(); } catch (e) { /* no dock */ }
    if (!el) {
      el = document.createElement("button"); el.id = "nc2story"; el.className = "ncside nc2story"; document.body.appendChild(el);
      el.addEventListener("click", () => { const x = talkHere(curS); if (x && curS) openTalk(curS, x.dlg); el.remove(); });
    }
    const key = `${h.qid}|${h.dlg}|${lang()}`;
    if (el.dataset.k !== key) { el.dataset.k = key; el.innerHTML = `<b aria-hidden="true">✦</b><span>${esc(L(h.label))}</span>`; }
  }
  function hookTick() {
    if (typeof IMM === "undefined" || !IMM.tick || IMM._nc2story) return;
    IMM._nc2story = true;
    const tick0 = IMM.tick;
    IMM.tick = function (s, ...rest) {
      const r = tick0.call(this, s, ...rest);
      try { if (s && on(s)) { curS = s; playPending(s); chip(s); } else if (DOM) document.getElementById("nc2story")?.remove(); } catch (e) { /* idle */ }
      return r;
    };
  }
  function hooks(h) { H = { ...H, ...(h || {}) }; }
  function init() {
    letterItem();
    wrapQuests();
    hookTick();
    if (typeof NPCTASKS !== "undefined") NPCTASKS.register("nc2story", leads);
    try { if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, { "Sealed Letter": "Zapieczętowany list", "No name on it. The seal is warm.": "Bez imienia. Pieczęć jest ciepła." }); } catch (e) { /* English */ }
    if (typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on()) NCQ.register();
  }
  init();
  return { tick, trigger, giveLetter, readLetter, hasLetter, leads, talkHere, talk, openTalk, after, queueScene, playPending, hooks, MAIN, LETTER, get curS() { return curS; } };
})();
if (typeof module !== "undefined") module.exports = { NCQ, NCSTORY, SCENEHOOK };
