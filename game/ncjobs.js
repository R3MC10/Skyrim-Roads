/* ncjobs.js: jobs, ranks and monster contracts for the NEW CAMPAIGN (CAMPAIGN2.md §11). [OURS, HIDDEN]
   Everything is behind CAMPAIGN2.on(S) (campaign2.js, OFF by default).

   1. GENERATED JOBS: a job = giver × place × task × twist × reward, picked from big pools (ncjobsdata.js) so it rarely
      repeats. Five job lines (bounty hunter, courier, guard, caravan, monster hunter), each with 5 ranks; every rank
      brings new tasks. A line ranks up after N jobs AND a hand-written rank-up job. Rank 5 gives a title (s.titles).
      The jobs live in s.jobs next to the old notice-board jobs, with j.nc set, so towns.js finishes them (clear a place /
      reach a town), the Journal lists them (npctasks.js "jobs") and they pay their base gold. The twist is revealed when
      the job is done (every job has a surprise) and adds its own reward: more or less gold, a local item, a favour
      someone owes you, a rumour, or Lodge standing.
      Repetition guard (§11.3): the same giver+place+task+twist never comes back within 30 in-game days (memory of the
      last 60 jobs), the same twist at most once per 10 jobs, the same giver at most twice per hold per week.
   2. MONSTER CONTRACTS (Witcher-style, §11.4): the 12 named monsters are added to LEGHUNT (leghunt.js), so they use its
      clues, area on the map, ambush/lair/bait choice and boss fight. On top: the Monster Hunters' Lodge at Kynesgrove
      (rank 3 monster hunters only), oils (Silver / Ember / Hush-Ward: the right one = +25% damage, never a wall), a
      witness talk with skill checks (Speech, Alchemy reads poison, Smithing judges bite marks) through dialogue2.js, a
      bestiary page to buy, the monster's true story told after the kill, and a named-monster trophy that is a trinket.
   3. PERKS (perkfx.js keys, only with the campaign on): Hunter's Oils (Alchemy) oils 15/30% stronger; Hired Hand
      (Speechcraft) generated jobs pay 10/20% more.
   State: s.ncj = { lines: { bounty: { done, rank } … }, mem: [...], taken: [...], favours, rep, oil, truths, wit, pages }.
   UI: town sections "ncjobs" (Work & ranks, every town) and "nclodge" (the Lodge, Kynesgrove); ui.js calls
   NCJOBS.sections / names / townHTML / act. */
const NCJOBS = (() => {
  const DT = typeof NCJOBSDATA !== "undefined" ? NCJOBSDATA : null;
  const DAY = 2 * 3600;                 // an in-game day in real seconds (towns.js)
  const MEMDAYS = 30, MEMN = 60, TWIST_GAP = 10, GIVER_WEEK = 2;
  const LODGE = "Kynesgrove";
  const MAXJOBS = 3;
  const on = (S) => { try { return typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(S); } catch (e) { return false; } };
  const lang = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "pl" : "en"; } catch (e) { return "en"; } };
  const L = (x) => (x == null ? "" : typeof x === "string" ? x : lang() === "pl" ? FINPL(x.pl ?? x.en ?? "") : x.en ?? "");   // [nc-pl] heroine forms
  const FINPL = ((s) => { try { return typeof I18N !== "undefined" && I18N.fin ? I18N.fin(s) : s; } catch (e) { return s; } });
  const W = (en, pl) => (lang() === "pl" ? pl : en);
  const esc0 = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const now = () => G.now();
  const hash = (str) => (typeof NETSYNC !== "undefined" ? NETSYNC.hash(str) : [...String(str)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261));
  const rng = (seed) => { let a = (seed >>> 0) || 1; return () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; }; };
  const pf = (s, k) => (typeof PFX !== "undefined" ? PFX.num(s, k) : 0);
  const place = (n) => (typeof WORLD !== "undefined" ? WORLD.places[n] : null);
  const isTown = (n) => typeof TOWNS !== "undefined" && TOWNS.isTown(n);
  const nm = (kind, id, en) => { try { return typeof I18N !== "undefined" && I18N.name ? I18N.name(kind, id, en) : en; } catch (e) { return en; } };
  const placeName = (p) => nm("place", p, p);
  const itemName = (id) => (D.ITEMS[id] ? nm("item", id, D.ITEMS[id].name) : id);

  // ================================================================ state
  function st(S) {
    const j = (S.ncj = S.ncj || {});
    j.lines = j.lines || {}; for (const l of DT.LINE_IDS) j.lines[l] = j.lines[l] || { done: 0, rank: 1 };
    j.mem = j.mem || []; j.taken = j.taken || []; j.truths = j.truths || {}; j.wit = j.wit || {}; j.pages = j.pages || {};
    j.favours = j.favours || 0; j.rep = j.rep || 0; if (j.oil === undefined) j.oil = null;
    return j;
  }
  const rank = (S, line) => st(S).lines[line].rank;
  const lineOf = (id) => DT.LINES[id];

  // ================================================================ places for tasks
  const THEME = { camp: /fort|forsworn|cave|giantcamp/, fort: /fort/, cave: /cave|mine/, lair: /lair|cave/, ruin: /barrow|dwemer|temple/, any: /./ };
  function targets(town, task) {
    const here = place(town); if (!here) return [];
    if (task.type === "deliver") {
      const lo = task.far ? 380 : 120, hi = task.far ? 1100 : 620;
      return Object.keys(WORLD.places).filter((n) => isTown(n) && n !== town && G.pxDist(here, WORLD.places[n]) > lo && G.pxDist(here, WORLD.places[n]) < hi).sort();
    }
    const re = THEME[task.pick] || THEME.any, out = [];
    for (const n of Object.keys(WORLD.places)) {
      if (typeof DUNGEONS === "undefined" || !DUNGEONS.enterable(n)) continue;
      const i = DUNGEONS.info(n); if (!i || !re.test(i.theme)) continue;
      if (task.tier && i.tier < task.tier) continue;
      if (G.pxDist(here, WORLD.places[n]) < (task.tier >= 3 ? 520 : 360)) out.push(n);
    }
    if (!out.length && task.pick !== "any") return targets(town, { ...task, pick: "any" });
    return out.sort();
  }
  function payFor(S, task, town, target, rk) {
    const mul = (1 + 0.35 * (rk - 1)) * (1 + Math.min(0.4, pf(S, "ncpay")));
    if (task.type === "deliver") return Math.round((40 + G.pxDist(place(town), place(target)) / 5) * mul);
    const tier = (DUNGEONS.info(target) || { tier: 2 }).tier;
    return Math.round((130 + 150 * tier) * mul);
  }
  const chiefOf = (r) => DT.CHIEFS[Math.floor(r() * DT.CHIEFS.length)];
  const fill = (x, j) => {
    const chief = j.nc && j.nc.chief ? (lang() === "pl" ? DT.CHIEFS_PL[j.nc.chief] || j.nc.chief : j.nc.chief) : "";
    // [nc-pl] a place after a Polish preposition takes its case: "do Samotni", "w Białej Grani"
    const pc = (src, key, nmv) => src.replace(new RegExp("([^{]*?)\\{" + key + "\\}", "g"), (m, before) => before + (lang() === "pl" && typeof I18N !== "undefined" && I18N.placeCase ? I18N.placeCase(nmv, before) : nmv));
    return pc(pc(L(x), "place", placeName(j.target || "")), "town", placeName(j.town || "")).replace(/\{chief\}/g, chief).replace(/\{hold\}/g, j.nc ? j.nc.hold || "" : "");
  };

  // ================================================================ repetition guard
  function allowed(S, c, t) {
    const m = st(S).mem, span = MEMDAYS * DAY, week = 7 * DAY;
    const key = `${c.g}|${c.p}|${c.task}|${c.tw}`;
    if (m.some((x) => x.k === key && t - x.t < span)) return false;
    if (m.slice(-TWIST_GAP).some((x) => x.tw === c.tw)) return false;
    if (m.filter((x) => x.g === c.g && x.hold === c.hold && t - x.t < week).length >= GIVER_WEEK) return false;
    return true;
  }
  function remember(S, j, t) {
    const m = st(S).mem;
    m.push({ k: `${j.nc.giver}|${j.target}|${j.nc.task}|${j.nc.tw}`, g: j.nc.giver, tw: j.nc.tw, hold: j.nc.hold, t });
    while (m.length > MEMN) m.shift();
  }

  // ================================================================ offers
  function twistsFor(line) { return DT.TWISTS.filter((x) => !x.lines || x.lines.includes(line)); }
  function offerFor(S, town, line, t) {
    const day = Math.floor(t / DAY), rk = rank(S, line), R = lineOf(line).ranks[rk - 1];
    const r = rng(hash(`${town}|${day}|${S.id || "hero"}|${line}`));
    const tws = twistsFor(line), hold = G.holdAt(place(town)) || "";
    for (let a = 0; a < 40; a++) {
      const ti = Math.floor(r() * R.tasks.length), task = R.tasks[ti];
      const ps = targets(town, task); if (!ps.length) return null;
      const p = ps[Math.floor(r() * ps.length)], g = DT.GIVERS[Math.floor(r() * DT.GIVERS.length)], tw = tws[Math.floor(r() * tws.length)];
      const c = { g: g.id, p, task: `${line}:${rk}:${ti}`, tw: tw.id, hold };
      if (!allowed(S, c, t)) continue;
      const id = `ncj-${town}-${day}-${line}`;
      const j = { id, type: task.type, town, target: p, reward: payFor(S, task, town, p, rk), t: 0,
        nc: { line, rank: rk, giver: g.id, task: c.task, tw: tw.id, hold, chief: task.en.includes("{chief}") ? chiefOf(r) : null, due: task.due ? 1 : 0 } };
      j.text = `${L(g)}: "${fill(task, j)}"`;
      return j;
    }
    return null;
  }
  /* the rank-up job of a line, once enough jobs are done (hand-written; stable until taken) */
  function rankupFor(S, town, line) {
    const ln = st(S).lines[line]; if (ln.rank >= 5 || ln.done < DT.NEED[ln.rank]) return null;
    const ru = DT.RANKUP[line][ln.rank - 1]; if (!ru) return null;
    const ps = targets(town, ru); if (!ps.length) return null;
    const r = rng(hash(`${S.id || "hero"}|${line}|${ln.rank}|rankup`)), p = ps[Math.floor(r() * ps.length)];
    const j = { id: `ncr-${line}-${ln.rank + 1}-${town}`, type: ru.type, town, target: p, reward: Math.round(payFor(S, ru, town, p, ln.rank + 1) * 1.5), t: 0,
      nc: { line, rank: ln.rank, rankup: ln.rank + 1, giver: "rankup", task: `${line}:rankup:${ln.rank + 1}`, tw: null, hold: G.holdAt(place(town)) || "", due: ru.due ? 1 : 0 } };
    j.title = L(ru.title); j.text = fill(ru.text, j);
    return j;
  }
  function offers(S, town, t = now()) {
    if (!S || !on(S) || !isTown(town)) return [];
    const mine = new Set((S.jobs || []).map((j) => j.id)), taken = new Set(st(S).taken), out = [];
    for (const line of DT.LINE_IDS) {
      if (line === "monster" && rank(S, "monster") === 3 && town !== LODGE) { /* named contracts are the Lodge's: lesser ones still come */ }
      const ru = rankupFor(S, town, line); if (ru && !mine.has(ru.nc.task) && !(S.jobs || []).some((j) => j.nc && j.nc.task === ru.nc.task)) out.push(ru);
      const o = offerFor(S, town, line, t); if (o && !mine.has(o.id) && !taken.has(o.id)) out.push(o);
    }
    return out;
  }
  const myJobs = (S) => (S.jobs || []).filter((j) => j.nc);
  function take(S, id, t = now()) {
    if (!on(S)) return { err: W("Not available.", "Niedostępne.") };
    if (!S.location || !isTown(S.location)) return { err: W("Jobs are given out in towns.", "Roboty rozdaje się w miastach.") };
    if (typeof TOWNS !== "undefined" && TOWNS.wanted && TOWNS.wanted(S)) return { err: W("Nobody here will hire a wanted criminal.", "Nikt tu nie zatrudni ściganego przestępcy.") };
    if (myJobs(S).length >= MAXJOBS) return { err: W("You already have three of these jobs. Finish one first.", "Masz już trzy takie roboty. Najpierw skończ jedną.") };
    const j = offers(S, S.location, t).find((x) => x.id === id);
    if (!j) return { err: W("That job is gone.", "Tej roboty już nie ma.") };
    const job = { ...j, t };
    if (j.nc.due) job.nc = { ...j.nc, due: t + DAY };
    S.jobs = S.jobs || []; S.jobs.push(job);
    st(S).taken.push(j.id); while (st(S).taken.length > 80) st(S).taken.shift();
    if (j.nc.tw) remember(S, job, t);
    if (S.discovered && !S.discovered.includes(j.target)) S.discovered.push(j.target);
    return { text: W(`Job taken: ${j.type === "clear" ? "clear " : "to "}${j.target}.`, `Robota przyjęta: ${j.type === "clear" ? "oczyść " : "do "}${placeName(j.target)}.`) };
  }
  function drop(S, id) { S.jobs = (S.jobs || []).filter((j) => j.id !== id); return { text: W("Job dropped.", "Robota porzucona.") }; }

  // ================================================================ finishing: rank, twist, extra reward
  const tradeItems = () => Object.keys(D.ITEMS).filter((k) => { const it = D.ITEMS[k]; return it && (it.slot === "potion" || /^ing_/.test(k)) && it.value >= 15 && it.value <= 160; }).sort();
  function twistReward(S, j, tw) {
    const out = [], fx = tw.fx || {}, base = j.reward || 0;
    if (fx.gold && fx.gold !== 1) {
      const d = Math.round(base * (fx.gold - 1));
      if (d > 0) { S.gold = (S.gold || 0) + d; out.push(W(`+${d} gold.`, `+${d} złota.`)); }
      else { const k = Math.min(S.gold || 0, -d); S.gold = (S.gold || 0) - k; if (k) out.push(W(`(${k} gold less than promised.)`, `(${k} złota mniej, niż obiecano.)`)); }
    }
    if (fx.item) { const list = tradeItems(); if (list.length) { const id = list[hash(j.id + "|it") % list.length]; G.give(S, id, 1); out.push(W(`You get ${D.ITEMS[id].name}.`, `Dostajesz: ${itemName(id)}.`)); } }
    if (fx.favour) { st(S).favours += fx.favour; out.push(W("Someone owes you a favour now.", "Ktoś jest ci teraz winien przysługę.")); }
    if (fx.rep) { st(S).rep += fx.rep; out.push(W("The Lodge hears about it.", "Loża się o tym dowiaduje.")); }
    if (fx.rumour) {
      let ok = false;
      try { if (typeof RUMOURS !== "undefined" && S.location && isTown(S.location)) { const r = RUMOURS.hear(S, "street"); ok = !!(r && !r.err); } } catch (e) { ok = false; }
      if (ok) out.push(W("You've got a new lead (see your map).", "Masz nowy trop (zobacz mapę)."));
      else { S.gold = (S.gold || 0) + 25; out.push(W("The lead goes nowhere, but you sell it on for 25 gold.", "Trop prowadzi donikąd, ale sprzedajesz go dalej za 25 złota.")); }
    }
    return out;
  }
  function rankUp(S, line, to) {
    const ln = st(S).lines[line]; if (ln.rank >= to) return [];
    ln.rank = to; const out = [W(`${lineOf(line).name.en}: rank ${to} (${lineOf(line).ranks[to - 1].en}).`, `${lineOf(line).name.pl}: ranga ${to} (${lineOf(line).ranks[to - 1].pl}).`)];
    if (to === 5) { const ttl = DT.TITLES[line].en; if (!(S.titles || []).includes(ttl)) S.titles = [...(S.titles || []), ttl]; out.push(W(`People call you ${ttl}.`, `Ludzie nazywają cię: ${DT.TITLES[line].pl}.`)); }
    if (line === "monster" && to === 3 && D.ITEMS[DT.LODGE_FANG.id]) { G.give(S, DT.LODGE_FANG.id, 1); out.push(W("The Lodge gives you its badge: the Lodge Fang. Named contracts are open to you now (Kynesgrove).", "Loża daje ci swoją odznakę: Kieł Loży. Zlecenia na potwory z imieniem stoją przed tobą otworem (Kynesgrove).")); }
    return out;
  }
  function finish(S, j, t = now()) {
    const out = [], ln = st(S).lines[j.nc.line];
    ln.done += 1;
    if (j.nc.rankup) {
      const ru = DT.RANKUP[j.nc.line][j.nc.rankup - 2];
      out.push(fill(ru.done, j), ...rankUp(S, j.nc.line, j.nc.rankup));
    } else {
      const tw = DT.TWISTS.find((x) => x.id === j.nc.tw);
      const late = j.nc.due && t > j.nc.due;
      if (late) out.push(W("You got there late. They pay, but nothing more.", "Dotarłeś za późno. Płacą, ale nic ponad to."));
      else if (tw) out.push(W("A twist: ", "Niespodzianka: ") + fill(tw, j), ...twistReward(S, j, tw));
      const need = DT.NEED[ln.rank];
      if (ln.rank < 5 && ln.done === need) out.push(W(`You've earned a shot at rank ${ln.rank + 1}. A special job waits on the board.`, `Zasłużyłeś na szansę awansu na rangę ${ln.rank + 1}. Na tablicy czeka specjalna robota.`));
    }
    try { G.useSkill(S, "Speechcraft", 10); } catch (e) { /* fine */ }
    for (const m of out) try { G.note(S, " " + m); } catch (e) { /* fine */ }
    return out;
  }
  /* towns.js finishes clear/deliver jobs (and pays their base gold); we add the rest for ours */
  function hookTowns() {
    if (typeof TOWNS === "undefined" || TOWNS.__ncj) return;
    const base = TOWNS.checkJobs;
    TOWNS.checkJobs = function (s, ...a) {
      const before = (s && s.jobs || []).filter((j) => j.nc);
      const msgs = base.call(this, s, ...a) || [];
      if (!before.length) return msgs;
      const left = new Set((s.jobs || []).map((j) => j.id));
      for (const j of before) if (!left.has(j.id)) msgs.push(...finish(s, j).map((m) => " " + m));
      return msgs;
    };
    TOWNS.__ncj = true;
  }
  /* call in a favour: something small but useful, the same answer on every phone */
  function callFavour(S) {
    const j = st(S); if (j.favours < 1) return { err: W("Nobody owes you anything yet.", "Nikt nie jest ci jeszcze nic winien.") };
    j.favours -= 1; const k = hash(`${S.id || "h"}|fav|${j.favours}|${Math.floor(now() / DAY)}`) % 3;
    if (k === 0) { const g = 80 + (S.level || 1) * 6; S.gold = (S.gold || 0) + g; return { text: W(`An old client sends a purse: ${g} gold.`, `Dawny klient przysyła sakiewkę: ${g} złota.`) }; }
    if (k === 1) { const list = tradeItems(); const id = list[hash(String(j.favours) + (S.id || "")) % list.length]; G.give(S, id, 2); return { text: W(`A friend drops off a gift: 2× ${D.ITEMS[id].name}.`, `Znajomy podrzuca prezent: 2× ${itemName(id)}.`) }; }
    G.setHealth && G.setHealth(S, G.maxHealth(S)); return { text: W("A healer you once helped patches you up for free.", "Uzdrowicielka, której kiedyś pomogłeś, opatruje cię za darmo.") };
  }

  // ================================================================ monster contracts: the 12 named monsters inside LEGHUNT
  const BEAST = {};
  const isNc = (id) => !!BEAST[id];
  function stats(b) { return { hp: 330 + 24 * b.lvl,   // [balance] +~25%: prepared hunters won too fast (nc-balance)
    dmg: Math.round(12 + 0.75 * b.lvl), gold: 200 + 25 * b.lvl }; }
  function addItems() {
    for (const [id, o] of Object.entries(DT.OILS)) if (!D.ITEMS[id]) D.ITEMS[id] = { name: o.en, slot: "misc", weight: 0.3, value: o.value, desc: o.desc.en, oil: true };
    for (const b of DT.BEASTS) {
      if (!D.ITEMS[b.mat.id]) D.ITEMS[b.mat.id] = { name: b.mat.en, slot: "material", weight: 1, value: b.mat.value, desc: b.mat.desc.en };
      const it = b.item; if (!D.ITEMS[it.id]) { const x = { ...it, name: it.en, desc: it.desc.en }; delete x.en; delete x.pl; delete x.id; D.ITEMS[it.id] = x; }
      if (typeof TRINKETS !== "undefined" && !D.ITEMS[b.trophy.id]) {
        const tr = b.trophy;
        TRINKETS.define({ id: tr.id, name: tr.en, cat: "trophy", desc: tr.desc.en, value: tr.value, weight: 1, owner: b.name.en,
          pfx: tr.pfx || [], on: (tr.on || []).map((e) => ({ ...e, say: e.say ? e.say.en : undefined })) });
      }
      if (!D.ITEMS[b.trophy.id]) D.ITEMS[b.trophy.id] = { name: b.trophy.en, slot: "misc", weight: 2, value: b.trophy.value, trophy: true, desc: b.trophy.desc.en };
      if (typeof SMITH !== "undefined" && SMITH.RECIPES && !SMITH.RECIPES[it.id]) SMITH.RECIPES[it.id] = { group: "legend", mats: [[b.mat.id, 3], ["mat_strips", 1]].filter(([i]) => D.ITEMS[i]), perk: null };
    }
    const f = DT.LODGE_FANG;
    if (typeof TRINKETS !== "undefined" && !D.ITEMS[f.id]) TRINKETS.define({ id: f.id, name: f.en, cat: "token", desc: f.desc.en, value: f.value, weight: 0.2, owner: "The Monster Hunters' Lodge", rank: 3,
      pfx: [["out", 0.1, { tag: ["legend"] }], ["lhscholar", 1, {}]] });
  }
  function addBeasts() {
    if (typeof LEGHUNT === "undefined") return;
    for (const b of DT.BEASTS) {
      if (LEGHUNT.BY[b.id]) { BEAST[b.id] = b; continue; }
      const s = stats(b);
      const c = { id: b.id, name: b.name.en, ep: b.ep.en, hold: b.hold, town: b.town, lvl: b.lvl, el: b.el, haunts: b.haunts, weak: b.weak, resist: b.resist, sig: b.sig.id,
        tags: b.tags, hp: s.hp, dmg: s.dmg, gold: s.gold, desc: b.desc.en, meet: b.meet.en, track: b.track.en, victim: b.victim.en, sigLine: b.sigLine.en,
        trophy: [b.trophy.id, b.trophy.en, b.trophy.desc.en, b.trophy.value], mat: [b.mat.id, b.mat.en, b.mat.desc.en, b.mat.value], item: b.item.id, look: b.look, nc: true, oil: b.oil };
      LEGHUNT.L.push(c); LEGHUNT.BY[b.id] = c; BEAST[b.id] = b;
      const sg = b.sig, sd = { ic: sg.ic, name: sg.en, mul: sg.mul, ans: sg.ans, cut: sg.cut, ...(sg.magic ? { magic: true } : {}) };
      LEGHUNT.SIG[sg.id] = sd;
      if (typeof BOSSFIGHT !== "undefined") {
        BOSSFIGHT.TELE["lh_" + sg.id] = sd;
        const spec = { th: [0.6, 0.3], ep: [b.ep.en], tele: [["lh_" + sg.id], ["lh_" + sg.id, "slam"], ["lh_" + sg.id, "sweep"]],
          ph: [b.ph0 ? { fx: b.ph0 } : null, ...b.ph.map((p) => ({ fx: p.fx, say: p.en, ...(p.add ? { add: p.add } : {}), ...(p.hz ? { hz: p.hz } : {}) }))] };
        let ok = false;   // the new campaign's boss-phase framework (nc_bossphases.js) when it's there; LEGHUNT keeps setting weakness, guard and phases' marks
        if (typeof NCBOSS !== "undefined" && NCBOSS.def) try { ok = !!NCBOSS.def("lh_" + b.id, spec); } catch (e) { ok = false; }
        if (!ok) BOSSFIGHT.PROF["lh_" + b.id] = { ...spec, ph: [null, ...spec.ph.slice(1)] };
      }
    }
  }
  /* oils: the right one bites deep, the wrong one does nothing (never a wall); Hush-Ward also dulls Hollow blows */
  function oilMul(f, kind) {
    const s = f && f.s, id = f && f.e && f.e.legend; if (!s || !isNc(id) || !s.ncj || !s.ncj.oil) return 1;
    const o = s.ncj.oil; if (o.beast !== id || o.id !== BEAST[id].oil) return 1;
    const k = 1 + pf(s, "ncoil");
    return kind === "out" ? 1 + 0.25 * k : Math.max(0.6, 1 - 0.12 * k);
  }
  function hookFight() {
    if (typeof PFX === "undefined" || PFX.__ncj) return;
    const out0 = PFX.out, in0 = PFX.inMult;
    PFX.out = (f, x) => out0(f, x) * oilMul(f, "out");
    PFX.inMult = (f, x) => { const m = in0(f, x); const id = f && f.e && f.e.legend; return isNc(id) && BEAST[id].oil === "nc_oil_hush" ? m * oilMul(f, "in") : m; };
    PFX.__ncj = true;
  }
  /* no named contract before monster-hunter rank 3 (the Lodge decides who's ready) */
  function hookAccept() {
    if (typeof LEGHUNT === "undefined" || LEGHUNT.__ncj) return;
    const act0 = LEGHUNT.act;
    LEGHUNT.act = (S, id, arg) => {
      if (id === "accept" && isNc(arg)) {
        if (!on(S)) return { err: W("No such contract.", "Nie ma takiego zlecenia.") };
        if (rank(S, "monster") < 3) return { err: W("The Lodge only gives named contracts to monster hunters of rank 3. Do Lodge jobs first (Work & ranks, any town).", "Loża daje zlecenia na potwory z imieniem tylko łowcom potworów z rangą 3. Najpierw rób roboty dla Loży (Praca i rangi, w każdym mieście).") };
      }
      return act0(S, id, arg);
    };
    LEGHUNT.__ncj = true;
  }
  /* the kill: LEGHUNT gives the trophy (also to party members' shares) — that's when the monster's true story comes out */
  function hookKill() {
    if (typeof G === "undefined" || G.__ncj) return;
    const give0 = G.give;
    G.give = function (s, item, ...a) {
      const r = give0.call(this, s, item, ...a);
      try { const b = DT.BEASTS.find((x) => x.trophy.id === item); if (b && s && on(s)) onKill(s, b); } catch (e) { /* the gift still lands */ }
      return r;
    };
    Object.assign(G.give, give0);   // keep the other wrappers' marks (rewardtips.js _rt, rewards.js _rw)
    G.__ncj = true;
  }
  function onKill(S, b) {
    const j = st(S);
    j.truths[b.id] = (j.truths[b.id] || 0) + 1; j.rep += 2;
    j.lines.monster.done += 1;
    if (j.oil && j.oil.beast === b.id) j.oil = null;
    j.told = b.id;   // the Lodge screen tells the story once
    try { G.note(S, " " + L(b.name) + ": " + L(b.truth)); } catch (e) { /* fine */ }
  }
  function clearStaleOil(S) {
    const j = st(S); if (!j.oil) return;
    const c = typeof LEGHUNT !== "undefined" ? LEGHUNT.cur(S) : null;
    if (!c || c.id !== j.oil.beast) j.oil = null;
  }

  // ---- investigate: the witness talk (dialogue2.js) and the bestiary page
  const LEARN = { Speechcraft: "sig", Alchemy: "resist", Smithing: "weak" };
  function learn(S, id, what) {
    const b = LEGHUNT.best(S, id); b.seen = 1; b[what] = 1;
    const c = LEGHUNT.cur(S), j = st(S);
    if (c && c.id === id && j.wit[id] !== c.seed) { j.wit[id] = c.seed; try { LEGHUNT.addClue(S, "witness", []); } catch (e) { /* fine */ } }
  }
  function addTalks() {
    if (typeof DIALOGUE2 === "undefined") return;
    for (const b of DT.BEASTS) {
      const asked = (sk) => (S) => !(S.ncj && S.ncj.asked && S.ncj.asked[b.id + sk]);
      const mark = (sk, ok) => ({ fn: (S) => { const j = st(S); j.asked = j.asked || {}; j.asked[b.id + sk] = 1; if (ok) learn(S, b.id, LEARN[sk]); } });
      const dc = 20 + b.lvl;
      DIALOGUE2.register("ncw_" + b.id, {
        who: { name: { en: "A witness", pl: "Świadek" }, title: b.name }, tags: ["monster", "lodge"],
        start: "hello",
        nodes: {
          hello: { say: b.witness, opts: [
            { text: { en: "Tell me how it fights. [Speech]", pl: "Powiedz, jak walczy. [Retoryka]" }, if: asked("Speechcraft"), check: { skill: "Speech", dc, kind: "persuade" }, ok: "sig", fail: "nope", okDo: [mark("Speechcraft", 1)], failDo: [mark("Speechcraft", 0)] },
            { text: { en: "Let me look at what it left behind. [Alchemy]", pl: "Pokaż mi, co po sobie zostawiło. [Alchemia]" }, if: asked("Alchemy"), check: { skill: "Alchemy", dc, kind: "alchemy" }, ok: "resist", fail: "nope", okDo: [mark("Alchemy", 1)], failDo: [mark("Alchemy", 0)] },
            { text: { en: "Show me the wounds. [Smithing]", pl: "Pokaż mi rany. [Kowalstwo]" }, if: asked("Smithing"), check: { skill: "Smithing", dc, kind: "smithing" }, ok: "weak", fail: "nope", okDo: [mark("Smithing", 1)], failDo: [mark("Smithing", 0)] },
            { text: { en: "That's all. Thank you.", pl: "To wszystko. Dziękuję." }, end: true }] },
          sig: { say: { en: "'When it gets angry, it does this…' They show you, badly. It's enough.", pl: "„Kiedy się wścieka, robi tak…” Pokazują ci, kiepsko. Ale wystarczy." }, opts: [{ text: { en: "Something else.", pl: "Coś jeszcze." }, go: "hello" }] },
          resist: { say: { en: "You sniff the residue, rub it between your fingers. You know now what won't hurt it.", pl: "Wąchasz osad, rozcierasz go w palcach. Już wiesz, co mu nie zaszkodzi." }, opts: [{ text: { en: "Something else.", pl: "Coś jeszcze." }, go: "hello" }] },
          weak: { say: { en: "The bite marks are shallow on one side. That's where it guards. And that's where it's weak.", pl: "Ślady ugryzień są z jednej strony płytkie. Tam się osłania. I tam jest słabe." }, opts: [{ text: { en: "Something else.", pl: "Coś jeszcze." }, go: "hello" }] },
          nope: { say: { en: "You don't get much out of it. Maybe someone else knows more.", pl: "Niewiele z tego wyciągasz. Może ktoś inny wie więcej." }, opts: [{ text: { en: "Something else.", pl: "Coś jeszcze." }, go: "hello" }] },
        },
      });
    }
  }
  const PAGE = 45;
  function buyPage(S, id) {
    if (!isNc(id)) return { err: W("No such page.", "Nie ma takiej strony.") };
    if (S.location !== LODGE) return { err: W("The Lodge sells its bestiary pages in Kynesgrove.", "Loża sprzedaje strony bestiariusza w Kynesgrove.") };
    if (st(S).pages[id]) return { err: W("You already have that page.", "Masz już tę stronę.") };
    if ((S.gold || 0) < PAGE) return { err: W(`A page costs ${PAGE} gold.`, `Strona kosztuje ${PAGE} złota.`) };
    S.gold -= PAGE; st(S).pages[id] = 1; const b = LEGHUNT.best(S, id); b.seen = 1; b.weak = 1;
    return { text: W(`You read the page twice. Weak to: ${LEGHUNT.KIND[BEAST[id].weak]}.`, `Czytasz stronę dwa razy. Słabość: ${typeof I18N !== "undefined" && I18N.tr ? I18N.tr(LEGHUNT.KIND[BEAST[id].weak]) || LEGHUNT.KIND[BEAST[id].weak] : LEGHUNT.KIND[BEAST[id].weak]}.`) };
  }
  function buyOil(S, id) {
    const o = DT.OILS[id]; if (!o) return { err: W("No such oil.", "Nie ma takiego oleju.") };
    if (S.location !== LODGE) return { err: W("The Lodge sells oils in Kynesgrove.", "Loża sprzedaje oleje w Kynesgrove.") };
    if ((S.gold || 0) < o.value) return { err: W(`It costs ${o.value} gold.`, `Kosztuje ${o.value} złota.`) };
    S.gold -= o.value; G.give(S, id, 1); return { text: W(`You buy ${o.en}.`, `Kupujesz: ${o.pl}.`) };
  }
  function applyOil(S, id) {
    const c = LEGHUNT.cur(S);
    if (!c || !isNc(c.id)) return { err: W("Oils are for named monster hunts. Take a Lodge contract first.", "Oleje są na polowania na potwory z imieniem. Najpierw weź zlecenie Loży.") };
    const have = (S.inv || []).find((r) => r.item === id && r.qty > 0); if (!have) return { err: W("You don't have that oil.", "Nie masz tego oleju.") };
    G.take(S, have.id, 1); st(S).oil = { id, beast: c.id };
    const right = BEAST[c.id].oil === id;
    return { text: W(`You coat your weapon. ${right ? "It smells exactly right." : "You're not sure this is the right one."}`, `Pokrywasz broń olejem. ${right ? "Pachnie dokładnie tak, jak trzeba." : "Nie masz pewności, czy to właściwy."}`) };
  }

  // ================================================================ perks (only with the campaign on; old ids untouched)
  function addPerks() {
    if (typeof PERKS === "undefined" || typeof PFX === "undefined" || !PERKS.TREES || !on()) return;
    const add = (tree, id, name, ranks, req, needs, desc, fx) => {
      if (PERKS.BY_ID[id] || !PERKS.TREES[tree]) return;
      PERKS.TREES[tree].push([id, name, ranks, req, needs, desc]);
      PERKS.BY_ID[id] = { id, name, ranks, req, needs, desc, skill: tree };
      PFX.FX[id] = fx;
    };
    add("Alchemy", "nc_hunters_oils", "Hunter's Oils", 2, [30, 60], ["alchemist"], "The right oil on a named monster hunt bites 15/30% deeper (and Hush-Ward dulls Hollow blows more). [OURS]", [["ncoil", [0.15, 0.3], {}]]);
    add("Speechcraft", "nc_hired_hand", "Hired Hand", 2, [25, 50], [], "Jobs from the work boards (bounty, courier, guard, caravan, monster hunter) pay 10/20% more. [OURS]", [["ncpay", [0.1, 0.2], {}]]);
  }

  // ================================================================ Polish for everything LEGHUNT shows (it translates through I18N)
  function addPolish() {
    if (typeof I18N === "undefined" || !I18N.add) return;
    const ex = {}, pats = [];
    const put = (o) => { if (o && o.en && o.pl) ex[o.en] = o.pl; };
    for (const b of DT.BEASTS) {
      for (const k of ["name", "ep", "desc", "meet", "track", "victim", "sigLine"]) put(b[k]);
      ex[b.sig.en] = b.sig.pl; put({ en: b.trophy.en, pl: b.trophy.pl }); put(b.trophy.desc); put({ en: b.mat.en, pl: b.mat.pl }); put(b.mat.desc); put({ en: b.item.en, pl: b.item.pl }); put(b.item.desc);
      for (const e of b.trophy.on || []) put(e.say);
      for (const p of b.ph) { pats.push([p.en.replace("{0}", "{who}"), p.pl.replace("{0}", "{who}")]); if (p.add) ex[p.add] = ex[p.add] || p.add; }
      ex[b.name.en + " is dead."] = b.name.pl + " nie żyje.";
    }
    for (const o of Object.values(DT.OILS)) { put(o); put(o.desc); }
    put(DT.LODGE_FANG); put(DT.LODGE_FANG.desc);
    Object.assign(ex, { "Her hungry kin": "Jej wygłodzeni krewni", "Her bridesmaids": "Jej druhny", "An old mammoth": "Stary mamut", "Briarheart thralls": "Niewolnicy o cierniowych sercach",
      "Red wolves": "Rude wilki", "Thralls with lanterns": "Słudzy z latarniami", "Map-weaver brood": "Potomstwo tkaczki map", "Debt-collector spheres": "Kule-windykatorki",
      "Nameless hounds": "Bezimienne psy", "Angry horkers": "Wściekłe morsy", "Wedding frost": "Weselny szron", "Nine fires": "Dziewięć ogni", "Molten gold": "Roztopione złoto",
      "Marsh lights": "Bagienne światła", "Carved ice": "Rzeźbiony lód", "Freezing silk": "Mroźny jedwab", "Scalding steam": "Parząca para", "The Hush": "Cisza", "Breaking ice": "Pękający lód",
      "The Monster Hunters' Lodge": "Loża Łowców Potworów" });
    I18N.add(null, ex, pats);
  }

  // ================================================================ screens (town sections)
  const sections = (S, l) => (S && on(S) && isTown(l) ? ["ncjobs", ...(l === LODGE ? ["nclodge"] : [])] : []);
  const names = () => ({ ncjobs: " " + W("Work & ranks", "Praca i rangi"), nclodge: " " + W("The Monster Hunters' Lodge", "Loża Łowców Potworów") });
  function bar(done, need) { const p = need ? Math.min(1, done / need) : 1; return `<span class="ncj-bar"><i style="width:${Math.round(p * 100)}%"></i></span>`; }
  function linesHTML(S, esc) {
    return `<div class="ncj-ranks">${DT.LINE_IDS.map((l) => { const ln = st(S).lines[l], d = lineOf(l), need = DT.NEED[Math.min(4, ln.rank)];
      return `<div class="ncj-rank"><b>${d.icon} ${esc(L(d.name))}</b><span>${W("Rank", "Ranga")} ${ln.rank}/5 · ${esc(L(d.ranks[ln.rank - 1]))}</span>${ln.rank < 5 ? `${bar(ln.done, need)}<small>${ln.done}/${need} ${W("jobs", "robót")}</small>` : `<small>${esc(L(DT.TITLES[l]))}</small>`}</div>`; }).join("")}</div>`;
  }
  function jobRow(S, j, esc, mine) {
    const d = lineOf(j.nc.line), due = j.nc.due && mine ? Math.max(0, j.nc.due - now()) : 0;
    const what = j.type === "clear" ? W(`Clear ${j.target}`, `Oczyść: ${placeName(j.target)}`) : W(`Reach ${j.target}`, `Dotrzyj do: ${placeName(j.target)}`);
    const head = j.title ? `<b class="ncj-ru"> ${esc(j.title)}</b>` : `<b>${d.icon} ${esc(L(d.name))}</b>`;
    const btn = mine ? `<button class="btn sm" data-act="ncjact" data-id="drop" data-c="${esc(j.id)}">${W("Drop", "Porzuć")}</button>`
      : `<button class="btn sm pri" data-act="ncjact" data-id="take" data-c="${esc(j.id)}" ${myJobs(S).length >= MAXJOBS ? "disabled" : ""}>${W("Take", "Weź")}</button>`;
    return `<div class="item ncj-job${j.title ? " rankup" : ""}"><div class="t">${head}<span>${esc(j.text)}</span><span>${esc(what)} · <b class="gold">${j.reward}</b> ${W("gold", "złota")}${due ? ` · \uE150 ${Math.ceil(due / 60)} min` : ""}</span></div>${btn}</div>`;
  }
  function workHTML(S, esc) {
    const mine = myJobs(S), avail = offers(S, S.location);
    const note = W("Work from all over the hold: bounties, deliveries, guard duty, caravans and the Monster Hunters' Lodge. Every job hides a surprise. Do enough in a line and a rank-up job appears: higher ranks bring new kinds of work, and rank 5 a title.",
      "Robota z całej twierdzy: listy gończe, przesyłki, warty, karawany i Loża Łowców Potworów. Każda robota kryje niespodziankę. Zrób ich dość w jednej linii, a pojawi się zadanie awansowe: wyższe rangi przynoszą nowe rodzaje pracy, a ranga 5 tytuł.");
    const fav = st(S).favours ? `<div class="item"><div class="t"><b>${W("Favours owed", "Przysługi do odebrania")}: ${st(S).favours}</b><span>${W("People you helped will help you back.", "Ludzie, którym pomogłeś, odwdzięczą się.")}</span></div><button class="btn sm" data-act="ncjact" data-id="favour">${W("Call one in", "Odbierz jedną")}</button></div>` : "";
    const body = `${linesHTML(S, esc)}
      <h3>${W("Your work", "Twoja robota")} (${mine.length}/${MAXJOBS})</h3>${mine.length ? mine.map((j) => jobRow(S, j, esc, true)).join("") : `<p class="sub">${W("None yet.", "Na razie nic.")}</p>`}
      <h3 style="margin-top:12px">${W("On the board today", "Dziś na tablicy")}</h3>${avail.length ? avail.map((j) => jobRow(S, j, esc, false)).join("") : `<p class="sub">${W("Nothing new today.", "Dziś nic nowego.")}</p>`}${fav}`;
    return { note, body };
  }
  function lodgeHTML(S, esc) {
    clearStaleOil(S);
    const j = st(S), rk = rank(S, "monster"), c = LEGHUNT.cur(S), ncHunt = c && isNc(c.id) ? BEAST[c.id] : null;
    const note = W("Grima's Lodge: trophies on every wall and a book of names behind the bar. Named monsters are for hunters of rank 3. Investigate first, prepare the right oil, then hunt.",
      "Loża Grimy: trofea na każdej ścianie i księga imion za szynkwasem. Potwory z imieniem są dla łowców z rangą 3. Najpierw zbadaj sprawę, przygotuj właściwy olej, potem poluj.");
    const parts = [];
    if (j.told && BEAST[j.told]) { const b = BEAST[j.told]; parts.push(`<div class="lh-card ncj-truth"><div class="t"><b> ${W("The truth about", "Prawda o:")} ${esc(L(b.name))}</b><span>${esc(L(b.truth))}</span></div></div>`); j.told = null; }
    parts.push(`<p class="sub">${W("Monster hunter rank", "Ranga łowcy potworów")}: <b>${rk}/5</b> · ${W("Lodge standing", "Pozycja w Loży")}: <b>${j.rep}</b></p>`);
    if (ncHunt) {
      const oils = Object.keys(DT.OILS).filter((id) => (S.inv || []).some((r) => r.item === id && r.qty > 0));
      const oilOn = j.oil ? DT.OILS[j.oil.id] : null;
      parts.push(`<div class="lh-card"><div class="t"><b> ${esc(L(ncHunt.name))}</b>
        <span>${oilOn ? `${W("On your weapon", "Na twojej broni")}: <b>${esc(L(oilOn))}</b>` : W("No oil on your weapon yet.", "Na broni nie ma jeszcze oleju.")}</span>
        <div class="lh-btns"><button class="btn sm pri" data-act="ncjact" data-id="witness" data-c="${ncHunt.id}"> ${W("Talk to a witness", "Porozmawiaj ze świadkiem")}</button>
        ${!j.pages[ncHunt.id] ? `<button class="btn sm" data-act="ncjact" data-id="page" data-c="${ncHunt.id}"> ${W("Bestiary page", "Strona bestiariusza")} (${PAGE})</button>` : ""}
        ${oils.map((id) => `<button class="btn sm" data-act="ncjact" data-id="oil" data-c="${id}">${W("Apply", "Nałóż")} ${esc(L(DT.OILS[id]))}</button>`).join("")}</div></div></div>`);
    }
    parts.push(`<h3>${W("Oils", "Oleje")}</h3>${Object.entries(DT.OILS).map(([id, o]) => `<div class="item"><div class="t"><b>${esc(L(o))}</b><span>${esc(L(o.desc))}</span></div><button class="btn sm" data-act="ncjact" data-id="buyoil" data-c="${id}">${o.value} ${W("gold", "złota")}</button></div>`).join("")}`);
    parts.push(`<h3>${W("The book of names", "Księga imion")}</h3>${DT.BEASTS.map((b) => {
      const best = LEGHUNT.best(S, b.id), lvlOk = (S.level || 1) >= b.lvl, busy = !!c, done = j.truths[b.id];
      const btn = rk >= 3 && lvlOk && !busy ? `<button class="btn sm pri" data-act="lhact" data-id="accept" data-c="${b.id}">${W("Take the contract", "Weź zlecenie")}</button>` : "";
      const tag = c && c.id === b.id ? W("Your hunt", "Twoje polowanie") : rk < 3 ? W("Rank 3", "Ranga 3") : !lvlOk ? `${W("Level", "Poziom")} ${b.lvl}+` : done ? W("Slain", "Zabity") : "";
      return `<div class="lh-poster"><div class="t"><b>${esc(L(b.name))}</b><small>${esc(L(b.ep))}</small><span>${esc(L(b.desc))}</span>
        <span> ${esc(nm("place", b.hold, b.hold))} · ${W("Trophy", "Trofeum")}: ${esc(L({ en: b.trophy.en, pl: b.trophy.pl }))}${best.kills ? ` · ${W("Slain", "Zabity")}: ${best.kills}` : ""}</span>
        ${done ? `<span class="sub">${esc(L(b.truth))}</span>` : ""}${tag ? `<span class="lh-tag">${esc(tag)}</span>` : ""}${btn}</div></div>`; }).join("")}`);
    return { note, body: parts.join("") };
  }
  function townHTML(S, sec, esc = esc0) { return sec === "nclodge" ? lodgeHTML(S, esc) : workHTML(S, esc); }
  function act(S, id, arg) {
    if (!on(S)) return { err: W("Not available.", "Niedostępne.") };
    if (id === "take") return take(S, arg);
    if (id === "drop") return drop(S, arg);
    if (id === "favour") return callFavour(S);
    if (id === "buyoil") return buyOil(S, arg);
    if (id === "oil") return applyOil(S, arg);
    if (id === "page") return buyPage(S, arg);
    if (id === "witness") { if (!isNc(arg)) return { err: "?" }; if (S.location !== LODGE) return { err: W("Witnesses wait at the Lodge.", "Świadkowie czekają w Loży.") }; return { talk: "ncw_" + arg }; }
    return { err: W("Nothing to do.", "Nie ma nic do zrobienia.") };
  }

  // ================================================================ art placeholders (to replace)
  function art() {
    if (typeof ARTTODO === "undefined") return;
    for (const b of DT.BEASTS) ARTTODO.add("foe-" + b.id, { size: "1254x1254", file: `foe-${b.id}.webp`, what: `Named monster portrait: ${b.name.en} (${b.ep.en}). ${b.desc.en} Hand-drawn, transparent, facing right.`, where: "ncjobs.js / leghunt.js posters and the fight (new campaign Lodge contracts)" });
    ARTTODO.add("ncj-lodge", { size: "1600x900", file: "ncj-lodge.webp", what: "The Monster Hunters' Lodge at Kynesgrove: a long hall, trophies on every wall, a book of names behind the bar.", where: "ncjobs.js Lodge section header" });
  }

  // ================================================================ wiring
  function install() {
    if (!DT) return;
    hookTowns();
    if (!on()) return;   // the named monsters, items, talks and perks only exist with the campaign on (reload to switch)
    addItems(); addBeasts(); hookFight(); hookAccept(); hookKill(); addTalks(); addPerks(); addPolish(); art();
  }
  install();

  return { st, rank, offers, take, drop, finish, rankUp, callFavour, buyOil, applyOil, buyPage, learn, oilMul, onKill, sections, names, townHTML, act, isNc, BEAST, LODGE, MAXJOBS, DAY, allowed, install };
})();
if (typeof module !== "undefined") module.exports = NCJOBS;
