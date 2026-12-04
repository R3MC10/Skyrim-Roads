/* nc_side.js: NCSIDE, the engine for the new campaign's hand-written side quests. [OURS, new campaign, HIDDEN]
   CAMPAIGN2.md §10: every quest has a surprise, no fetch quests, three ways in where it fits (talk / sneak / fight),
   rewards that matter (uniques with a story, trinkets, places, boons), about 1 in 3 come back later as a sequel (↺),
   short lines, EN + PL written natively. Everything here is behind CAMPAIGN2.on(S) (campaign2.js, OFF by default):
   with it off no quest is offered, nothing shows in the Journal, no talk opens.

   ---- how content defines a quest (nc_side_<region>.js; data only) ----
   NCSIDE.add("sq:reach:silver_hunger", {
     region: "reach", level: 8,                       // offered from this level
     place: "Karthwasten",                            // where the giver stands (a WORLD.places key) or "*town" (any city/town)
     giver: { en: "Enmon, a miner", pl: "Enmon, górnik" },
     name:  { en: "Silver Hunger", pl: "Srebrny głód" },
     after: { q: "sq:…", wait: 7200 },                // optional: a sequel, offered `wait` real seconds after that quest ended
     surprise: "design note, never shown",
     stages: [                                        // the first stage is always a talk at `place`
       { title: {en,pl}, text: {en,pl}, talk: "start", nodes: { … dialogue2 nodes … } },
       { title, text, go: "Left Hand Mine" },         // being there moves it on
       { title, text, clear: "Bthardamz" },           // clear that dungeon after this stage started (a real fight)
       { title, text, talk: "end", at: "Markarth", nodes: { … } },   // a talk at another place
       { title, text, wait: 3600 },                   // time passes, then it moves on by itself
     ],
     reward: { gold: 150, items: ["nc_sq_…"], xp: ["Speech", 40] },   // given when the quest ends (any ending)
     ways: { talk: {…reward}, sneak: {…}, fight: {…} },   // optional: an extra reward by how it ended
     items: { nc_sq_x: { name: {en,pl}, slot: "weapon", …item fields, desc: {en,pl} } },   // uniques this file adds
     trinkets: [{ id: "tk_…", name: {en,pl}, cat: "trophy", desc: {en,pl}, pfx: [...], on: [...] }],
   });
   In a talk's nodes, an option may carry (besides the dialogue2 fields: text, check, go/ok/fail, do/okDo/failDo, end):
     adv: true            → the quest moves to its next stage (on a check: only when it succeeded; okAdv / failAdv split it)
     to: 3                → the quest jumps to stage 3 (another route); okTo / failTo split it on a check
     fin: "talk"          → the quest ends now, with that way (talk | sneak | fight | any word); okFin / failFin split it
   The talk ids are "ncsq:<quest id>:<talk>", so tests and other files can open them.

   State: S.ncsq[id] = { st (stage index), t0 (stage start, G.now()), way, done (G.now() when it ended) }.
   Journal: NPCTASKS provider "ncside" (trackable, Show on map, Talk button where the giver stands, Abandon).
   Hooks: IMM.tick (chip "<giver> wants a word" where a talk waits, objectives that complete by themselves). */
const NCSIDE = (() => {
  const Q = {};
  const ORDER = [];
  const on = (S) => typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(S);
  const lang = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "pl" : "en"; } catch (e) { return "en"; } };
  const L = (x) => (x == null ? "" : typeof x === "string" ? x : lang() === "pl" ? FINPL(x.pl ?? x.en ?? "") : x.en ?? "");   // [nc-pl] Polish gets the heroine forms (-łaś, {g:…|…})
  const FINPL = ((s) => { try { return typeof I18N !== "undefined" && I18N.fin ? I18N.fin(s) : s; } catch (e) { return s; } });
  const EN = (x) => (x == null ? "" : typeof x === "string" ? x : x.en ?? "");
  const PL = {
    "{0} wants a word": "Chce pogadać: {0}", "+{0} more": "+{0} innych", "Who do you talk to?": "Z kim rozmawiasz?", "Not now": "Nie teraz", "Quest done: {0}.": "Zadanie ukończone: {0}.", "You get {0}.": "Dostajesz: {0}.",
    "You drop the quest. Its giver may still be around.": "Porzucasz zadanie. Zleceniodawca pewnie jeszcze gdzieś tu jest.",
    "something with a story": "coś z historią", "gold": "złota", "Talk": "Porozmawiaj", "On the road": "W drodze",
    "Whiterun Hold": "Biała Grań", "Falkreath Hold": "Falkret", "The Reach": "Pogranicze", "Haafingar": "Haafingar", "Hjaalmarch": "Hjaalmarch", "The Pale": "Biel", "Winterhold": "Zimowa Twierdza",
    "Eastmarch": "Wschodnia Marchia", "The Rift": "Rift",
    "The Deepvault": "Głębiec", "Solstheim": "Solstheim", "Vaalheim": "Vaalheim", "The Far-North": "Daleka Północ", "The Ashfold": "Popielisko" };
  /* own strings: fixed Polish here (patterns with {0} aren't in I18N's word list); anything else through I18N.t */
  const T = (t, v) => {
    let s = String(t);
    if (lang() === "pl" && PL[t]) s = PL[t];
    else { try { if (lang() === "pl" && typeof I18N !== "undefined" && I18N.t) s = I18N.t(t); } catch (e) { /* English */ } }
    return s.replace(/\{(\d+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m));
  };
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const now = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  const placeKind = (p) => (typeof WORLD !== "undefined" && WORLD.places[p] ? WORLD.places[p][2] : null);
  const isTown = (p) => { const k = placeKind(p); return k === "city" || k === "town"; };
  const tid = (id, talk) => `ncsq:${id}:${talk}`;

  // ---------------------------------------------------------------- registry
  function add(id, def) {
    const q = { id, ...def, stages: def.stages || [] };
    Q[id] = q; if (!ORDER.includes(id)) ORDER.push(id);
    for (const [iid, it] of Object.entries(def.items || {})) addItem(iid, it);
    for (const tk of def.trinkets || []) addTrinket(tk);
    q.stages.forEach((st, i) => { if (st.talk && st.nodes) registerTalk(q, i, st); });
    return q;
  }
  function addItem(iid, it) {
    if (typeof D === "undefined" || D.ITEMS[iid]) return;
    const { name, desc, ...rest } = it;
    D.ITEMS[iid] = { noTrade: true, ...rest, name: EN(name), desc: EN(desc), ncsq: true };
    plWords({ [EN(name)]: name?.pl, [EN(desc)]: desc?.pl });
  }
  function addTrinket(tk) {
    if (typeof TRINKETS === "undefined" || (typeof D !== "undefined" && D.ITEMS[tk.id])) return;
    TRINKETS.define({ ...tk, name: EN(tk.name), desc: EN(tk.desc) });
    plWords({ [EN(tk.name)]: tk.name?.pl, [EN(tk.desc)]: tk.desc?.pl });
  }
  function plWords(map) {
    const m = {}; for (const [k, v] of Object.entries(map)) if (k && v) m[k] = v;
    try { if (Object.keys(m).length && typeof I18N !== "undefined" && I18N.add) I18N.add(null, m); } catch (e) { /* English only */ }
  }
  /* the talk's options learn adv / to / fin: they become dialogue2 effects */
  function registerTalk(q, i, st) {
    if (typeof DIALOGUE2 === "undefined") return;
    const nodes = {};
    for (const [nid, n] of Object.entries(st.nodes)) {
      nodes[nid] = { ...n, opts: (n.opts || []).map((o) => wire(q, o)) };
    }
    DIALOGUE2.register(tid(q.id, st.talk), {
      who: st.who ? { ...(st.who.name && q.giver && (st.who.name.en || st.who.name) === (q.giver.en || q.giver) ? { art: q.art || null } : {}), ...st.who } : { name: q.giver, art: q.art || null },   // [artkeep] the giver speaking in a later stage keeps the quest's portrait note
      party: true, tags: st.tags || ["sidequest", q.region], start: st.start || Object.keys(st.nodes)[0], nodes,
      interject: st.interject || {},
    });
  }
  function wire(q, o) {
    const w = { ...o };
    const act = (kind, v) => ({ fn: (S) => (kind === "adv" ? advance(S, q.id) : kind === "to" ? jump(S, q.id, v) : finish(S, q.id, v)) });
    const plain = [], ok = [], fail = [];
    if (o.adv) (o.check ? ok : plain).push(act("adv"));
    if (o.okAdv) ok.push(act("adv"));
    if (o.failAdv) fail.push(act("adv"));
    if (o.to != null) (o.check ? ok : plain).push(act("to", o.to));
    if (o.okTo != null) ok.push(act("to", o.okTo));
    if (o.failTo != null) fail.push(act("to", o.failTo));
    if (o.fin) (o.check ? ok : plain).push(act("fin", o.fin));
    if (o.okFin) ok.push(act("fin", o.okFin));
    if (o.failFin) fail.push(act("fin", o.failFin));
    if (plain.length) w.do = [...(o.do || []), ...plain];
    if (ok.length) w.okDo = [...(o.okDo || []), ...ok];
    if (fail.length) w.failDo = [...(o.failDo || []), ...fail];
    if ((o.fin || o.okFin || o.failFin) && !o.go && !o.ok && !o.fail) w.end = true;
    return w;
  }

  // ---------------------------------------------------------------- state
  const all = (S) => (S.ncsq = S.ncsq || {});
  const st = (S, id) => all(S)[id] || null;
  const stage = (S, id) => { const s = st(S, id), q = Q[id]; return s && q && s.done == null ? q.stages[s.st] || null : null; };
  function available(S, id) {
    const q = Q[id]; if (!q || !on(S) || st(S, id)) return false;
    if ((S.level || 1) < (q.level || 1)) return false;
    if (q.after) { const p = st(S, q.after.q); if (!p || p.done == null || now() - p.done < (q.after.wait || 0)) return false; }
    if (q.need && !q.need(S)) return false;
    return true;
  }
  const atPlace = (S, p) => !!S && !S.trip && !S.dungeon && (p === "*town" ? isTown(S.location) : S.location === p);
  const giverPlace = (S, q) => (q.place === "*town" ? (st(S, q.id)?.town || (isTown(S.location) ? S.location : null)) : q.place);
  function startQ(S, id) {
    const q = Q[id]; if (!available(S, id)) return false;
    all(S)[id] = { st: 0, t0: now(), way: null, done: null, town: q.place === "*town" ? S.location : null };
    return true;
  }
  function enterStage(S, id, i) {
    const s = st(S, id), q = Q[id]; if (!s || !q) return;
    if (i >= q.stages.length) return finish(S, id, s.way || "done");
    s.st = i; s.t0 = now();
  }
  function advance(S, id) { const s = st(S, id); if (!s || s.done != null) return ""; enterStage(S, id, s.st + 1); return st(S, id)?.done != null ? endNote(S, id) : ""; }
  function jump(S, id, i) { const s = st(S, id); if (!s || s.done != null) return ""; enterStage(S, id, i); return ""; }
  function finish(S, id, way) {
    const s = st(S, id), q = Q[id]; if (!s || !q || s.done != null) return "";
    s.done = now(); s.way = way || s.way || "done";
    const got = [...give(S, q.reward), ...give(S, q.ways && q.ways[s.way])];
    s.got = got;
    return endNote(S, id);
  }
  function endNote(S, id) {
    const s = st(S, id), q = Q[id]; if (!s || s.done == null) return "";
    const got = s.got || [];
    const tg = (x) => { try { return typeof I18N !== "undefined" && I18N.lang() === "pl" && I18N.tr ? (I18N.tr(String(x)) ?? x) : x; } catch (e) { return x; } };   // [firsthour] item names in the player's language
    return T("Quest done: {0}.", [L(q.name)]) + (got.length ? " " + T("You get {0}.", [got.map(tg).join(", ")]) : "");
  }
  function give(S, r) {
    const out = [];
    if (!r) return out;
    if (r.gold) { S.gold = (S.gold || 0) + r.gold; out.push(`${r.gold} ${T("gold")}`); }
    for (const it of r.items || []) {
      if (typeof G !== "undefined" && G.give && typeof D !== "undefined" && D.ITEMS[it]) G.give(S, it, 1); else (S.inv = S.inv || []).push({ item: it, qty: 1 });
      const nm = typeof D !== "undefined" && D.ITEMS[it] ? D.ITEMS[it].name : it;
      out.push(T(nm));
    }
    if (r.xp && typeof G !== "undefined" && G.useSkill) { try { G.useSkill(S, r.xp[0] === "Speech" ? "Speechcraft" : r.xp[0], r.xp[1]); } catch (e) { /* xp is a bonus */ } }
    if (r.flag) (S.nc2f = S.nc2f || {})[r.flag] = 1;
    return out;
  }
  function abandon(S, id) { if (st(S, id) && st(S, id).done == null) { delete all(S)[id]; return T("You drop the quest. Its giver may still be around."); } return null; }

  // ---------------------------------------------------------------- objectives that complete by themselves
  function tick(S) {
    if (!S || !on(S)) return [];
    const out = [];
    for (const [id, s] of Object.entries(all(S))) {
      if (!Q[id] || s.done != null) continue;
      const g = Q[id].stages[s.st]; if (!g) continue;
      let ok = false;
      if (g.go) ok = atPlace(S, g.go) || (S.location === g.go && !S.trip);
      else if (g.clear) ok = !!(S.cleared && (S.cleared[g.clear] || 0) > (s.t0 || 0));
      else if (g.wait) ok = now() - (s.t0 || 0) >= g.wait;
      if (ok) { const m = advance(S, id); if (m) out.push(m); }
    }
    return out;
  }
  /* talks you can have where you stand: a quest to start here, or a talk stage waiting here */
  function talksHere(S) {
    if (!S || !on(S) || S.trip || S.dungeon) return [];
    const out = [];
    for (const id of ORDER) {
      const q = Q[id], s = st(S, id);
      if (!s) { if (available(S, id) && atPlace(S, q.place)) out.push({ id, talk: tid(id, q.stages[0].talk), who: q.giver, fresh: true }); continue; }
      if (s.done != null) continue;
      const g = q.stages[s.st];
      if (g && g.talk) { const p = g.at || giverPlace(S, q); if (p && atPlace(S, p)) out.push({ id, talk: tid(id, g.talk), who: g.who?.name || q.giver, fresh: false }); }
    }
    return out;
  }
  function talk(S, id) {
    const h = talksHere(S).find((x) => x.id === id); if (!h) return "";
    if (h.fresh) startQ(S, id);
    if (typeof DIALOGUE2 === "undefined") return "";
    return DIALOGUE2.open(S, h.talk);
  }
  /* tests and the chip: start a quest's current talk as a pure session */
  function session(S, id) {
    const h = talksHere(S).find((x) => x.id === id); if (!h || typeof DIALOGUE2 === "undefined") return null;
    if (h.fresh) startQ(S, id);
    return DIALOGUE2.start(S, h.talk);
  }

  // ---------------------------------------------------------------- a named boss at the end of a `clear` stage
  /* stage: { clear: "Dungeon", boss: { name: {en,pl}, foe?: DUNGEONS.ENEMY key, hollow?: NCHOLLOW id, prof?: NCBOSS id,
              hp?: ×health, dmg?: ×damage, text?: {en,pl}, ep?: {en,pl} } } — the dungeon's last room holds this one instead */
  function bossFor(S, place) {
    if (!S || !on(S)) return null;
    for (const [id, s] of Object.entries(all(S))) {
      const q = Q[id]; if (!q || s.done != null) continue;
      const g = q.stages[s.st]; if (g && g.clear === place && g.boss) return g.boss;
    }
    return null;
  }
  function makeBoss(S, b, base) {
    const lvl = (typeof G !== "undefined" && G.fightLevel ? G.fightLevel(S) : S.level) || 1;
    let e = null;
    try {
      if (b.hollow && typeof NCHOLLOW !== "undefined") e = NCHOLLOW.make(b.hollow, lvl, { boss: true });
      else if (b.foe && typeof DUNGEONS !== "undefined" && DUNGEONS.ENEMY[b.foe] && typeof G !== "undefined" && G.scaleEnemy) e = G.scaleEnemy({ ...DUNGEONS.ENEMY[b.foe] }, lvl);
    } catch (err) { e = null; }
    e = e || base; if (!e) return base;
    e.health = Math.round(e.health * (b.hp || 1.25)); e.hp = e.health;
    e.damage = Math.round(e.damage * (b.dmg || 1) * 10) / 10;
    e.name = EN(b.name); e.boss = true; e.ncsqBoss = true;
    if (b.prof) e.bossProf = b.prof;
    if (b.ep) e.epithet = EN(b.ep);
    if (b.text) e.text = EN(b.text);
    plWords({ [EN(b.name)]: b.name && b.name.pl, [EN(b.ep)]: b.ep && b.ep.pl, [EN(b.text)]: b.text && b.text.pl });
    return e;
  }
  function hookDungeons() {
    if (typeof DUNGEONS === "undefined" || DUNGEONS.enterRoom._ncside) return;
    const enter0 = DUNGEONS.enterRoom;
    DUNGEONS.enterRoom = function (s, col) {
      const r = enter0.apply(this, arguments);
      try {
        const d = s && s.dungeon, room = d && d.room;
        if (!r && room && room.type === "boss" && room.enemy && !room.enemy.ncsqBoss) {
          const b = bossFor(s, d.place);
          if (b) { room.enemy = makeBoss(s, b, room.enemy); room.text = EN(b.text) || room.enemy.text || room.text; }
        }
      } catch (e) { /* the dungeon's own boss stays */ }
      return r;
    };
    DUNGEONS.enterRoom._ncside = true;
  }

  // ---------------------------------------------------------------- Journal (npctasks.js)
  function tasks(S) {
    if (!S || !on(S)) return [];
    const out = [];
    for (const [id, s] of Object.entries(all(S))) {
      const q = Q[id]; if (!q || s.done != null) continue;
      const g = q.stages[s.st] || {};
      const where = g.go || g.clear || (g.talk ? g.at || giverPlace(S, q) : null);
      const here = talksHere(S).find((x) => x.id === id);
      out.push({
        key: "ncsq:" + id, title: L(q.name), giver: L(q.giver), from: q.arc ? L(q.arc) : T(regionName(q.region)),
        objective: L(g.title), text: L(g.text) + waitHint(g, s), place: where && where !== "*town" ? where : null, tab: "active",
        reward: rewardLine(q),
        act: here ? { label: T("Talk"), run: (S2) => talk(S2, id) } : null,
        abandon: (S2) => abandon(S2, id),
      });
    }
    return out;
  }
  /* [story polish] a stage that moves on by itself after a while says so, with the time left, so nobody stands there
     wondering what to tap (the wait runs in real time; you can go and do something else meanwhile) */
  function waitHint(g, s) {
    if (!g || !g.wait) return "";
    const left = Math.max(1, Math.ceil((g.wait - (now() - (s.t0 || 0))) / 60));
    return " " + (lang() === "pl" ? `(Samo ruszy dalej za ok. ${left} min. W międzyczasie możesz robić coś innego.)` : `(It moves on by itself in about ${left} min. You can do something else meanwhile.)`);
  }
  function rewardLine(q) {
    const r = q.reward || {}, bits = [];
    if (r.items && r.items.length) bits.push(T("something with a story"));
    if (r.gold) bits.push(`${r.gold} ${T("gold")}`);
    return bits.join(", ");
  }
  const REG = { whiterun: "Whiterun Hold", falkreath: "Falkreath Hold", reach: "The Reach", haafingar: "Haafingar", hjaalmarch: "Hjaalmarch", pale: "The Pale", winterhold: "Winterhold", eastmarch: "Eastmarch", rift: "The Rift", roaming: "On the road",
    deepvault: "The Deepvault", vaalheim: "Vaalheim", farnorth: "The Far-North", ashfold: "The Ashfold", solstheim: "Solstheim" };
  const regionName = (r) => REG[r] || r || "";

  // ---------------------------------------------------------------- page: the chip and the tick hook
  let curS = null;
  /* [shotfix] the "wants a word" chips sit in their own band right above the bottom tab bar (phones), not over the
     cards in the middle of the screen; #app gets that much more room at the bottom so every card can scroll clear */
  function dock() {
    try {
      const root = document.documentElement;
      let top = Infinity;   // the highest bar along the bottom edge: the tab bar, a town's people strip
      for (const el of document.querySelectorAll("#tabs, .ls-people, #locs:not([hidden]) .tv-bar")) {
        const r = el.getBoundingClientRect();
        if (r.height > 0 && r.width > 0 && r.bottom >= innerHeight - 80 && r.top > innerHeight / 2) top = Math.min(top, r.top);
      }
      const v = top < Infinity ? Math.round(innerHeight - top + 6) + "px" : "";
      if (root.style.getPropertyValue("--chipB") !== v) { if (v) root.style.setProperty("--chipB", v); else root.style.removeProperty("--chipB"); }
      root.classList.toggle("chipdock", !!v);
    } catch (e) { /* no page */ }
  }
  /* [qa3] one chip, several talks here: a quest you're on first, then a giver who lives here, and only then a quest
     offered in any town (the roaming coin used to sit on every town's chip and hide the local givers for good) */
  const pickTalk = (list) => list.find((x) => !x.fresh) || list.find((x) => Q[x.id] && Q[x.id].place !== "*town") || list[0];
  function uiTick(S) {
    if (typeof document === "undefined") return;
    if (S) curS = S;
    dock();
    const list = talksHere(S), h = pickTalk(list);
    const pk = document.getElementById("ncsidepick");   // the pick list goes when a talk opens or you leave the place
    if (pk && (list.length < 2 || (typeof DIALOGUE2 !== "undefined" && DIALOGUE2.isOpen()))) pk.remove();
    let el = document.getElementById("ncside");
    if (!h || (typeof DIALOGUE2 !== "undefined" && DIALOGUE2.isOpen())) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement("button"); el.id = "ncside"; el.className = "ncside"; document.body.appendChild(el);
      el.addEventListener("click", () => { const id = el.dataset.id; if (curS && +el.dataset.n > 1) return picker(curS); if (curS && id) talk(curS, id); el.remove(); });
    }
    const more = list.length - 1, key = h.id + "|" + more + "|" + lang();
    if (el.dataset.k !== key) { el.dataset.k = key; el.dataset.id = h.id; el.dataset.n = list.length; el.innerHTML = `<b>!</b><span>${esc(T("{0} wants a word", [L(h.who)]))}</span>${more > 0 ? `<i class="ncside-more">${esc(T("+{0} more", [more]))}</i>` : ""}`; }
  }
  /* [qa3] several people here want a word: a short list to pick from (one chip used to show only one of them, so a guild's
     joining talk could wait behind five village quests) */
  function picker(S) {
    if (typeof document === "undefined") return;
    document.getElementById("ncsidepick")?.remove();
    const list = talksHere(S); if (!list.length) return;
    const first = pickTalk(list), order = [first, ...list.filter((x) => x !== first)];
    const el = document.createElement("div"); el.id = "ncsidepick"; el.className = "ncsidepick"; el.setAttribute("role", "dialog");
    el.innerHTML = `<div class="ncsp-in"><h3>${esc(T("Who do you talk to?"))}</h3>${order.map((x) => `<button class="btn ncsp-o" data-ncsp="${esc(x.id)}"><b>${esc(L(x.who))}</b>${Q[x.id] ? `<span>${esc(x.fresh ? L(Q[x.id].name) : L((stage(S, x.id) || {}).title) || L(Q[x.id].name))}</span>` : ""}</button>`).join("")}<button class="btn sm ncsp-x" data-ncsp="">${esc(T("Not now"))}</button></div>`;
    el.addEventListener("click", (e) => { const b = e.target.closest("[data-ncsp]"); if (!b && e.target !== el) return; const id = b ? b.dataset.ncsp : ""; el.remove(); if (id && curS) { document.getElementById("ncside")?.remove(); talk(curS, id); } });
    document.body.appendChild(el);
  }
  function install() {
    if (typeof NPCTASKS !== "undefined") NPCTASKS.register("ncside", tasks);
    hookDungeons();
    if (typeof IMM !== "undefined" && IMM.tick && !IMM.tick._ncside) {
      const tick0 = IMM.tick;
      IMM.tick = function (s, ...rest) {
        const r = tick0.call(this, s, ...rest);
        try { if (s && on(s)) { curS = s; tick(s); uiTick(s); } } catch (e) { /* idle */ }
        return r;
      };
      IMM.tick._ncside = true;
    }
    try {
      if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, {
        "{0} wants a word": "Chce pogadać: {0}",
        "Quest done: {0}.": "Zadanie ukończone: {0}.",
        "You get {0}.": "Dostajesz: {0}.",
        "You drop the quest. Its giver may still be around.": "Porzucasz zadanie. Zleceniodawca pewnie jeszcze gdzieś tu jest.",
        "something with a story": "coś z historią",
        "On the road": "W drodze",
      });
    } catch (e) { /* English only */ }
  }
  install();
  return { Q, ORDER, pickTalk, picker, add, available, bossFor, makeBoss, startQ, advance, jump, finish, abandon, tick, talksHere, talk, session, tasks, waitHint, stage, st, uiTick, tid, L, dock };
})();
if (typeof module !== "undefined") module.exports = NCSIDE;
