// New campaign jobs, ranks and monster contracts (ncjobs.js + ncjobsdata.js, hidden behind campaign2.js):
// data and Polish, the generator's variety and repetition guard, taking/finishing jobs through towns.js, ranks and
// rank-up jobs, titles, the Lodge Fang, the 12 named monsters inside LEGHUNT (rank gate, items, trophies as trinkets,
// boss profiles), oils, the witness talk and bestiary page, the kill's true story, the switch being off, and a small
// balance sim (no quick kills, a prepared hunter usually wins).    W=/path/to/game/ node test_ncjobs.js   (N=6 by default)
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = { console, Math: Object.create(Math), Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, RegExp, process };
c.Math.random = Math.random;
c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
c.NC2_FORCE = true;
vm.createContext(c);
for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
  if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { if (process.env.V) console.log("skip", f, e.message); } }
const SIM = fs.readFileSync(path.join(__dirname, "test_bal_sim.js"), "utf8");
vm.runInContext(SIM.slice(SIM.indexOf("const LEVELS"), SIM.indexOf("const BUILDS")) + "; this.make = make;", c);
const gv = (k) => vm.runInContext(`typeof ${k} !== "undefined" ? ${k} : undefined`, c);
const [G, D, TB, PFX, PERKS, TOWNS, H, J, DT, TRINKETS, BOSSFIGHT, WORLD, DIALOGUE2, CAMPAIGN2, SMITH, ARTTODO] =
  ["G", "D", "TB", "PFX", "PERKS", "TOWNS", "LEGHUNT", "NCJOBS", "NCJOBSDATA", "TRINKETS", "BOSSFIGHT", "WORLD", "DIALOGUE2", "CAMPAIGN2", "SMITH", "ARTTODO"].map(gv);
let n = 0, fails = 0;
const OK = (v, m) => { n++; if (!v) { fails++; console.log("FAIL", m); } };
const hero = (L = 30, b = "warrior") => { const s = c.make(b, L); s.id = "nj" + L + b; s.name = "Tester"; s.gold = 5000; s.health = G.maxHealth(s); s.healthTs = G.now(); s.discovered = s.discovered || []; return s; };
const at = (s, p) => { s.location = p; [s.x, s.y] = WORLD.places[p]; s.trip = null; s.dungeon = null; };
const txt = (o) => o && typeof o.en === "string" && o.en.length > 1 && typeof o.pl === "string" && o.pl.length > 1 && o.pl !== o.en;

// ---- 0. loaded, switch on
OK(J && DT && CAMPAIGN2.on(), "ncjobs.js + ncjobsdata.js load with the campaign on");

// ---- 1. data and Polish
OK(DT.GIVERS.length >= 40 && DT.GIVERS.every(txt), "40 givers, all in Polish");
OK(DT.TWISTS.length >= 60 && DT.TWISTS.every(txt) && new Set(DT.TWISTS.map((t) => t.id)).size === DT.TWISTS.length, "60 twists with unique ids, all in Polish");
OK(DT.LINE_IDS.length === 5 && DT.LINE_IDS.every((l) => DT.LINES[l].ranks.length === 5 && txt(DT.LINES[l].name)), "5 job lines × 5 ranks");
for (const l of DT.LINE_IDS) {
  for (const r of DT.LINES[l].ranks) OK(txt(r) && r.tasks.length && r.tasks.every(txt), l + " rank '" + r.en + "' has tasks in both languages");
  OK(DT.RANKUP[l].length === 4 && DT.RANKUP[l].every((x) => txt(x.title) && txt(x.text) && txt(x.done)), l + ": 4 hand-written rank-up jobs");
  OK(txt(DT.TITLES[l]), l + ": a rank-5 title");
}
OK(DT.BEASTS.length === 12 && new Set(DT.BEASTS.map((b) => b.id)).size === 12, "12 named monsters");
for (const b of DT.BEASTS) {
  OK(["name", "ep", "desc", "meet", "track", "victim", "sigLine", "witness", "truth"].every((k) => txt(b[k])), b.id + ": every line in Polish");
  OK(txt({ en: b.trophy.en, pl: b.trophy.pl }) && txt(b.trophy.desc) && txt({ en: b.mat.en, pl: b.mat.pl }) && txt({ en: b.item.en, pl: b.item.pl }), b.id + ": item names in Polish");
  OK(b.ph.length === 2 && b.ph.every((p) => txt(p) && p.en.includes("{0}")), b.id + ": two phase lines");
}

// ---- 2. the named monsters inside LEGHUNT
OK(H.L.length === 22, "LEGHUNT has its 10 beasts + our 12 (" + H.L.length + ")");
for (const b of DT.BEASTS) {
  const lh = H.BY[b.id];
  OK(lh && lh.nc && J.isNc(b.id), b.id + ": in LEGHUNT");
  OK(H.SIG[lh.sig] && BOSSFIGHT.TELE["lh_" + lh.sig] && BOSSFIGHT.PROF["lh_" + b.id] && BOSSFIGHT.PROF["lh_" + b.id].ph.length >= 3, b.id + ": big move and boss profile");
  OK(H.KIND[lh.weak] && H.KIND[lh.resist] && lh.weak !== lh.resist, b.id + ": a weakness and a different resistance");
  OK(TOWNS.isTown(lh.town), b.id + ": posted in a town");
  for (const h of lh.haunts) { OK(WORLD.places[h], b.id + ": haunt " + h); OK(G.pxDist(WORLD.places[h], WORLD.places[lh.haunts[0]]) < 330, b.id + ": haunts near each other " + h); }
  OK(D.ITEMS[b.trophy.id] && D.ITEMS[b.trophy.id].slot === "trinket" && TRINKETS.DEFS[b.trophy.id], b.id + ": its trophy is a trinket");
  OK(D.ITEMS[b.mat.id] && D.ITEMS[b.item.id] && SMITH.RECIPES[b.item.id], b.id + ": material, unique and a forge recipe");
  OK(D.ITEMS[b.oil] && DT.OILS[b.oil], b.id + ": an oil that suits it");
  OK(DIALOGUE2.get("ncw_" + b.id), b.id + ": a witness talk");
}
OK(D.ITEMS[DT.LODGE_FANG.id] && D.ITEMS[DT.LODGE_FANG.id].slot === "trinket", "Lodge Fang is a faction-token trinket");
OK(PERKS.BY_ID.nc_hunters_oils && PERKS.BY_ID.nc_hired_hand && PFX.FX.nc_hunters_oils && PFX.FX.nc_hired_hand, "two new perks with real effects");
OK(ARTTODO.has("foe-nc_hunger") && ARTTODO.has("ncj-lodge"), "placeholder art listed");

// ---- 3. generator: variety, determinism, repetition guard
{ const s = hero(20), towns = ["Whiterun", "Solitude", "Windhelm", "Riften", "Markarth", "Falkreath", "Dawnstar", "Kynesgrove"];
  const t0 = 3e6, gv = new Set(), tw = new Set(), pl = new Set(), lines = new Set();
  for (let d = 0; d < 10; d++) for (const town of towns) for (const j of J.offers(s, town, t0 + d * J.DAY)) { gv.add(j.nc.giver); tw.add(j.nc.tw); pl.add(j.target); lines.add(j.nc.line); }
  OK(gv.size >= 30 && tw.size >= 40 && pl.size >= 30 && lines.size === 5, `offers vary: ${gv.size} givers, ${tw.size} twists, ${pl.size} places`);
  const a = J.offers(s, "Whiterun", t0).map((j) => j.id + j.text), b = J.offers(s, "Whiterun", t0 + 10).map((j) => j.id + j.text);
  OK(a.length >= 4 && a.join() === b.join(), "the same offers all day (and on every phone)");
  // take and finish many jobs: the memory keeps twists from repeating within 10 and combos within 30 days
  const s2 = hero(25); let t = t0, taken = 0;
  for (let d = 0; d < 40; d++) {
    t = t0 + d * J.DAY; at(s2, towns[d % towns.length]);
    for (const o of J.offers(s2, s2.location, t).filter((x) => !x.nc.rankup).slice(0, 2)) { const r = J.take(s2, o.id, t); if (!r.err) taken++; }
    for (const j of (s2.jobs || []).filter((x) => x.nc)) { s2.jobs = s2.jobs.filter((x) => x.id !== j.id); J.finish(s2, j, t); }
  }
  const m = J.st(s2).mem;
  OK(taken >= 40, "took " + taken + " jobs");
  let twGap = true; for (let i = 0; i < m.length; i++) for (let k = Math.max(0, i - 9); k < i; k++) if (m[i].tw === m[k].tw) twGap = false;
  OK(twGap, "no twist twice within 10 jobs");
  OK(new Set(m.map((x) => x.k)).size === m.length, "no giver+place+task+twist combo repeats");
  OK(m.length <= 60, "memory keeps the last 60"); }

// ---- 4. taking and finishing through towns.js, twist reward, ranks, rank-up jobs, titles
{ const s = hero(30); at(s, "Whiterun"); const t = 5e6;
  const off = J.offers(s, "Whiterun", t), dl = off.find((j) => j.type === "deliver");
  OK(dl, "a delivery job on the board");
  OK(!J.take(s, dl.id, t).err && s.jobs.some((j) => j.id === dl.id), "taken into s.jobs");
  OK(J.take(s, dl.id, t).err, "can't take it twice");
  const g0 = s.gold; at(s, dl.target); const m0 = TOWNS.checkJobs(s);
  OK(s.jobs.some((j) => j.id === dl.id && j.ready) && s.gold === g0 && m0.some((m) => /Go back to/.test(m)), "arrival makes it ready to hand in (no pay yet): " + m0.join(" | "));
  OK(/Hand it in/.test(TOWNS.handIn(s, dl.id)) && s.jobs.some((j) => j.id === dl.id), "can't hand it in away from the giver");
  at(s, dl.town); const msgs = [TOWNS.handIn(s, dl.id)];
  OK(!s.jobs.some((j) => j.id === dl.id), "handed in to the giver: the job ends");
  OK(s.gold > g0 && msgs.some((m) => /twist|Niespodzianka/i.test(m)), "paid, and the twist is told: " + msgs.slice(-2).join(" | "));
  OK(J.st(s).lines[dl.nc.line].done === 1, "counts toward its line");
  // three at once
  at(s, "Solitude"); const o2 = J.offers(s, "Solitude", t + 1).filter((j) => !j.nc.rankup);
  for (const o of o2.slice(0, 3)) J.take(s, o.id, t + 1);
  const o3 = J.offers(s, "Solitude", t + 1).find((j) => !s.jobs.some((x) => x.id === j.id));
  OK(!o3 || !J.take(s, o3.id, t + 1).err, "no cap: a fourth new-campaign job can be taken too");
  OK(s.jobs.filter((j) => j.nc).every((j) => !j.nc.due), "taken jobs have no time limit");
  OK(!J.drop(s, s.jobs.find((j) => j.nc).id).err, "jobs can be dropped");
  // ranks: enough jobs → a rank-up job → rank 2 … 5 and a title
  const r = hero(40); at(r, "Whiterun");
  for (let rk = 1; rk < 5; rk++) {
    J.st(r).lines.courier.done = DT.NEED[rk];
    const ru = J.offers(r, "Whiterun", 6e6).find((j) => j.nc.rankup && j.nc.line === "courier");
    OK(ru && ru.nc.rankup === rk + 1 && ru.title, "rank-up job for courier rank " + (rk + 1));
    OK(!J.take(r, ru.id, 6e6).err, "rank-up job taken");
    const j = r.jobs.find((x) => x.id === ru.id); r.jobs = r.jobs.filter((x) => x !== j); J.finish(r, j, 6e6);
    OK(J.rank(r, "courier") === rk + 1, "courier rank " + (rk + 1));
  }
  OK((r.titles || []).includes("Swiftroad"), "rank 5 courier: the title Swiftroad");
  OK(J.offers(r, "Whiterun", 6e6).every((j) => !(j.nc.rankup && j.nc.line === "courier")), "no rank-up past 5");
  const mon = hero(30); J.rankUp(mon, "monster", 2); J.rankUp(mon, "monster", 3);
  OK((mon.inv || []).some((x) => x.item === DT.LODGE_FANG.id), "monster rank 3: the Lodge Fang"); }

// ---- 5. named contracts: rank gate, accept, oils, witness, page, the kill's true story
{ const s = hero(40); at(s, "Kynesgrove");
  OK(J.sections(s, "Kynesgrove").includes("nclodge") && J.sections(s, "Whiterun").includes("ncjobs") && !J.sections(s, "Whiterun").includes("nclodge"), "Lodge section only at Kynesgrove");
  OK(H.act(s, "accept", "nc_hunger").err, "rank 1: the Lodge won't give a named contract");
  J.rankUp(s, "monster", 3);
  for (const b of DT.BEASTS) {
    const r = H.act(s, "accept", b.id); OK(!r.err, b.id + ": contract taken at rank 3 (" + (r.err || "") + ")");
    // oils: wrong one does nothing, right one bites
    const f = { s, e: { legend: b.id } };
    const wrong = Object.keys(DT.OILS).find((o) => o !== b.oil);
    G.give(s, wrong, 1); G.give(s, b.oil, 1);
    OK(!J.act(s, "oil", wrong).err && J.oilMul(f, "out") === 1, b.id + ": the wrong oil does nothing");
    OK(!J.act(s, "oil", b.oil).err && J.oilMul(f, "out") > 1.2, b.id + ": the right oil bites deeper");
    // the page tells the weakness, the witness talk can tell the rest
    const k0 = H.known(s, b.id).weak; OK(!J.act(s, "page", b.id).err && H.known(s, b.id).weak, b.id + ": bestiary page reveals the weakness" + (k0 ? " (already known)" : ""));
    OK(J.act(s, "witness", b.id).talk === "ncw_" + b.id, b.id + ": a witness to talk to");
    J.learn(s, b.id, "sig"); OK(H.known(s, b.id).sig && H.cur(s).clues >= 1, b.id + ": the witness gives a clue and its big move");
    // the kill: LEGHUNT's reward gives the trophy (a trinket) → the true story, Lodge standing, monster-line progress
    const rep = J.st(s).rep, done = J.st(s).lines.monster.done;
    H.reward(s, b.id, "ambush");
    OK((s.inv || []).some((x) => x.item === b.trophy.id), b.id + ": trophy trinket in your pack");
    OK(J.st(s).truths[b.id] && J.st(s).rep === rep + 2 && J.st(s).lines.monster.done === done + 1, b.id + ": its true story, Lodge standing, progress");
    OK(!J.st(s).oil, b.id + ": the oil is used up");
    OK(!H.cur(s), b.id + ": the hunt is over");
  }
  const html = J.townHTML(s, "nclodge").body; OK(/book of names/i.test(html) && DT.BEASTS.every((b) => html.includes(b.name.en)), "Lodge screen lists the book of names");
  OK(/Work|rank/i.test(J.townHTML(s, "ncjobs").body), "Work & ranks screen renders"); }

// ---- 6. a trophy can be worn in a trinket slot
{ const s = hero(30); const id = DT.BEASTS[0].trophy.id; const rid = G.give(s, id, 1); G.equip(s, rid);
  OK(TRINKETS.wornItems(s).some((it) => it === D.ITEMS[id]), "Mother's Jar can be worn"); }

// ---- 7. switch off: nothing shows
{ c.NC2_FORCE = false; const s = hero(20); at(s, "Whiterun");
  OK(J.offers(s, "Whiterun").length === 0 && J.sections(s, "Whiterun").length === 0, "switch off: no offers, no sections");
  OK(J.act(s, "take", "x").err, "switch off: no actions");
  c.NC2_FORCE = true; }

// ---- 8. balance: a proper boss, no quick kills, a prepared hunter usually wins
{ const N = +(process.env.N || 6), rows = [], B3 = ["warrior", "archer", "mage"];
  for (const [id, L] of [["nc_hunger", 14], ["nc_lamplighter", 26], ["nc_glacierback", 36]]) for (const prep of [0, 1]) {
    let won = 0, rounds = 0, minR = 1e9;
    for (let i = 0; i < N; i++) {
      const s = c.make(B3[i % 3], L); s.health = G.maxHealth(s); s.healthTs = G.now(); s.id = "b" + i;
      J.st(s); if (prep) J.st(s).oil = { id: DT.BEASTS.find((b) => b.id === id).oil, beast: id };
      const e = G.scaleEnemy(H.foeFor(s, id, "ambush"), G.fightLevel(s)); e.lhKnown = prep;
      const f = new G.Fight(s, e); f.allies = [];
      const ss = TB.simulate(f, { trySneak: false });
      OK(!isNaN(f.hp) && !isNaN(f.ehp), "no NaN");
      if (f.ehp <= 0 && f.hp > 0) won++; rounds += ss.round; minR = Math.min(minR, ss.round);
    }
    rows.push({ id, L, prep, win: Math.round(100 * won / N), rounds: +(rounds / N).toFixed(1), minR });
  }
  for (const r of rows) console.log(`${r.id.padEnd(16)} L${r.L} ${r.prep ? "prepared " : "unprepared"} win ${String(r.win).padStart(3)}%  rounds ${r.rounds} (min ${r.minR})`);
  OK(rows.every((r) => r.minR >= 3), "no quick kills");
  OK(rows.filter((r) => r.prep).reduce((a, r) => a + r.win, 0) / 3 >= 40, "a prepared hunter usually wins");
  OK(rows.filter((r) => r.prep).reduce((a, r) => a + r.rounds, 0) <= rows.filter((r) => !r.prep).reduce((a, r) => a + r.rounds, 0) + 3, "preparing doesn't make it longer"); }

console.log(fails ? `${fails} FAILED (${n} checks)` : `ncjobs ok (${n} checks)`);
process.exit(fails ? 1 : 0);
