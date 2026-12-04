/* The dungeons mod: dyndun.js (dungeons that change between visits) and roadtales.js (road tales).
   Layouts differ between visits and are always completable, occupants vary, twists apply, the repopulation timer and a
   different crowd/twist after it, story dungeons stay hand-made, pacing (a level-1 hero gets the simple set), the event
   pool (size, weights, cooldowns, no quick repeats), consequences echo, the party vote hook, EN + PL, perks, and a quick
   balance sim (gold, rooms and health left: changing dungeons next to the plain ones).
     W=/path/to/game/ node test_dungeons_mod.js   -> "dungeons mod ok (N checks)" */
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const scripts = fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1));
/* seeded dice (DM_SEED, default 1): the layouts, fights and the balance sim roll the same every run, so CI is stable */
const SM = Object.create(Math); { let sd = (+(process.env.DM_SEED || 1) * 2654435761) >>> 0 || 1; SM.random = () => { sd ^= sd << 13; sd >>>= 0; sd ^= sd >>> 17; sd ^= sd << 5; sd >>>= 0; return sd / 4294967296; }; }
const T_FIX = +(process.env.DM_T0 || 1800000000) * 1000;   // and a fixed clock (repopulation timers, night): same run every time
class FixedDate extends Date { constructor(...a) { super(...(a.length ? a : [T_FIX])); } static now() { return T_FIX; } }
const c = { console, Math: SM, Date: FixedDate, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, RegExp, process, structuredClone };
c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
c.__css = fs.readFileSync(W + "index.html", "utf8");
vm.createContext(c);
for (const f of scripts) if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only module */ } }
for (const need of ["dyndun.js", "roadtales_data.js", "roadtales.js", "i18n_dynmod.js"]) if (!scripts.includes(need)) { console.log("FAIL index.html does not load " + need); process.exit(1); }

vm.runInContext(`
let pass = 0, fails = 0; const ok = (v, m) => { if (v) pass++; else { fails++; console.log("FAIL " + m); } };
const DY = DYNDUN, RT = ROADTALES;
const hero = (lv = 12, place = "Embershard Mine", gated = false) => {
  const s = G.newSave("d" + Math.random(), "Delver", "nord"); s._test = true; s.level = lv; s.hpBonus = (lv - 1) * 6; s.spBonus = (lv - 1) * 4;
  for (const sk of Object.values(s.skills)) sk.lvl = Math.min(100, sk.lvl + (lv - 1) * 2);
  if (lv >= 4) { for (const it of ["steel_sword", "steel_armor", "steel_helmet", "steel_boots", "steel_gauntlets", "steel_shield"]) { G.give(s, it); G.equip(s, s.inv[s.inv.length - 1].id); } for (let i = 0; i < Math.floor(lv / 3); i++) G.give(s, "potion_health"); }
  if (gated) s.flk = { v: 1, o: {}, base: {}, seen: {} }; else delete s.flk;
  s.quests = {}; G.setHealth(s, G.maxHealth(s)); s.location = place; [s.x, s.y] = WORLD.places[place]; s.trip = null; s.dungeon = null; return s; };
const sig = (rows) => rows.map((r) => r.map((n) => n.type[0] + (n.dead ? "d" : "") + (n.sec ? "s" : "") + (n.exit ? "x" : "") + (n.hz ? "h" : "") + n.links.join("")).join(",")).join("|");
const PLACES = ["Embershard Mine", "Wolfskull Cave", "Bleakcoast Cave", "Valtheim Towers", "Broken Fang Cave", "Raldbthar", "Nightcaller Temple", "Hillgrund's Tomb"].filter((p) => WORLD.places[p] && DUNGEONS.info(p));

// ---- 1. layouts: different every visit, always completable, with the template features
{ const sigs = new Set(); let feats = { dead: 0, sec: 0, exit: 0, hz: 0 }, bad = 0, N = 0;
  for (const place of PLACES) for (let k = 0; k < 25; k++) {
    const s = hero(14, place); const i = DUNGEONS.info(place);
    const v = DY.rollVisit(s, place, i, 1000 + k * 777);
    N++; if (!DY.completable(v.rows)) bad++; sigs.add(sig(v.rows));
    for (const r of v.rows) for (const n of r) { if (n.dead) feats.dead++; if (n.sec) feats.sec++; if (n.exit) feats.exit++; if (n.hz) feats.hz++; }
  }
  ok(bad === 0, "every rolled map is completable (" + bad + " bad of " + N + ")");
  ok(sigs.size > N * 0.95, "maps differ between visits: " + sigs.size + " different of " + N);
  ok(feats.dead > N * 0.5 && feats.sec >= N * 0.9 && feats.exit > N * 0.9 && feats.hz > N, "dead ends, secret doors, shortcut gates and hazards all turn up: " + JSON.stringify(feats));
  ok(v0wide(), "rows are 2-4 rooms wide");
  function v0wide() { const s = hero(14); const v = DY.rollVisit(s, "Wolfskull Cave", DUNGEONS.info("Wolfskull Cave"), 5); return v.rows.slice(1, -1).every((r) => r.length >= 2 && r.length <= 4); }
}
// a random walk through the real API (solo: dead ends send you back) always reaches the boss
{ let reached = 0, N = 0, deadBack = 0;
  for (let k = 0; k < 80; k++) {
    const s = hero(30, PLACES[k % PLACES.length]); s.dyndun = {}; s.cleared = {};
    ok(!DUNGEONS.enter(s, 5000 + k * 99), "enter " + s.location); const d = s.dungeon; N++;
    if (!d.dyn) { ok(false, "an ordinary dungeon changes for a veteran: " + d.place); continue; }
    for (let g = 0; g < 300 && s.dungeon && !d.done; g++) {
      if (!d.room) { const nx = DUNGEONS.nextChoices(s); if (!nx.length) break; const r0 = d.row; ok(!DUNGEONS.enterRoom(s, nx[Math.floor(Math.random() * nx.length)]), "enter a room"); continue; }
      const ch = DUNGEONS.roomChoices(s).map((x) => x[0]), r = d.room;
      const pickC = r.type === "puzzle" ? "set:" + r.order : r.dyn === "door" ? "dyn:open" : ch.includes("fight") ? "fight" : ch.includes("pick") ? "pick" : ch.includes("rest") ? "rest" : ch.includes("pray") ? "pray" : ch.find((x) => x !== "potion") || ch[0];
      if (r.enemy) { r.enemy.health = r.enemy.hp = 1; r.enemy.damage = 0; }   // the map is under test here, not the fights
      const r0 = d.row, res = DUNGEONS.act(s, pickC);
      if (/Dead end/.test(res.text || "")) deadBack++;
      if (res.died) G.setHealth(s, G.maxHealth(s));
      if (d.room === r && !res.stay && pickC === "pick") d.room = null;
    }
    if (d.done) reached++;
  }
  ok(reached === N, "a random walk always reaches and beats the boss: " + reached + "/" + N);
  ok(deadBack > 0, "dead ends send a solo hero back to the fork (" + deadBack + " times)");
}

// ---- 2. occupants and twists vary; region and level weigh in
{ const occ = {}, tw = {}, aff = {};
  for (let k = 0; k < 400; k++) { const s = hero(20, "Wolfskull Cave"); const v = DY.rollVisit(s, "Wolfskull Cave", DUNGEONS.info("Wolfskull Cave"), k * 3331); occ[v.dyn.occ] = (occ[v.dyn.occ] || 0) + 1; tw[v.dyn.tw] = (tw[v.dyn.tw] || 0) + 1; aff[v.dyn.aff] = 1; }
  ok(Object.keys(occ).length >= 5, "a cave's crowd varies: " + JSON.stringify(occ));
  ok(Object.keys(tw).length >= 4 && tw.none > 0, "twists vary: " + JSON.stringify(tw));
  ok(Object.keys(aff).length >= 4, "the master's variant varies: " + Object.keys(aff).join(","));
  const w = (hold, lv) => { const s = hero(lv); const wl = DY.occWeights(s, hold, "cave", null, 1000); return Object.fromEntries(wl); };
  const reach = DY.occWeights(hero(20), "Lost Valley Redoubt", "cave", null, 1000).find((x) => x[0] === "forsworn"), white = DY.occWeights(hero(20), "Embershard Mine", "cave", null, 1000).find((x) => x[0] === "forsworn");
  ok(reach && white && reach[1] > white[1] * 3, "Forsworn move in far more often in the Reach");
  const low = Object.fromEntries(DY.occWeights(hero(3), "Embershard Mine", "cave", null, 1000)), high = Object.fromEntries(DY.occWeights(hero(25), "Embershard Mine", "cave", null, 1000));
  ok(low.vampires < high.vampires && low.beasts > high.beasts, "vampires are for higher levels, beasts for lower");
  const last = Object.fromEntries(DY.occWeights(hero(20), "Embershard Mine", "cave", "bandits", 1000));
  ok(last.bandits < low.bandits, "last visit's crowd is less likely to be back");
  // the crowd's foes really fill the rooms; the boss list follows it
  const s = hero(20, "Wolfskull Cave"); DUNGEONS.enter(s); const d = s.dungeon; d.dyn.occ = "undead";
  const T = DY.themeFor(d); ok(T.foes.every(([k]) => DY.OCC.undead.foes.some(([x]) => x === k)) && T.boss[2] === "deathlord", "undead in a cave: draugr in the rooms, a deathlord at the end");
  const room = DUNGEONS.buildRoom(s, "fight"); ok(/draugr|Skeleton|Restless/i.test(room.enemy.name), "a fight room holds one of the risen dead: " + room.enemy.name);
}
{ // twists: traps, healing, gold, foes, light, odds
  const s = hero(20, "Wolfskull Cave"); DUNGEONS.enter(s); const d = s.dungeon;
  const base = (k) => { d.dyn.tw = "none"; d.dyn.lit = null; return k(); };
  const tm0 = base(() => DEEPDELVE.trapMult(s)), g0 = base(() => DEEPDELVE.goldMult(s)), h0 = base(() => DEEPDELVE.healMult(s));
  d.dyn.tw = "flooded"; ok(DEEPDELVE.trapMult(s) > tm0 && DUNGEONS.odds(s, "dash") < base(() => DUNGEONS.odds(s, "dash")), "flooded: traps hurt more, dashing is harder");
  d.dyn.tw = "collapsed"; ok(DEEPDELVE.trapMult(s) >= 1.2 * tm0, "collapsed: falling rock in the traps");
  d.dyn.tw = "cursed"; d.dyn.lifted = 0; ok(DEEPDELVE.healMult(s) < h0 && DEEPDELVE.goldMult(s) > g0, "cursed: healing worse, gold better");
  const e = { ...DUNGEONS.ENEMY.bandit, health: 100, hp: 100 }; DEEPDELVE.scaleFoe(s, e, false); ok(e.health === 112, "cursed: foes 12% tougher (" + e.health + ")");
  d.dyn.lifted = 1; ok(DEEPDELVE.healMult(s) === h0, "the hidden shrine lifts the curse");
  d.dyn.tw = "dark"; d.dyn.lit = null; s.race = "nord"; s.spells = []; s.inv = s.inv.filter((x) => x.item !== "dd_torch");
  DY.lightUp(s); ok(d.dyn.lit === false && DY.dark(d) && DEEPDELVE.trapMult(s) > 1.3 * tm0, "dark with no light: traps much worse");
  let first = 0; for (let k = 0; k < 200; k++) { d.row = k; if (DUNEVENTS.opening(s, { name: "Bandit" })?.enemyFirst) first++; } d.row = -1;
  ok(first > 50 && first < 150, "dark with no light: about half the foes strike first (" + first + "/200)");
  d.dyn.lit = null; G.give(s, "dd_torch"); DY.lightUp(s); ok(d.dyn.lit === "torch" && !s.inv.some((x) => x.item === "dd_torch") && !DY.dark(d), "a torch lights it (and is used up)");
  d.dyn.lit = null; s.race = "khajiit"; DY.lightUp(s); ok(d.dyn.lit === "eyes", "Khajiit see in the dark");
  ok(D.ITEMS.dd_torch && D.SHOP_STOCK.general.includes("dd_torch"), "general stores sell torches");
  // the boss variant
  d.dyn.tw = "none"; d.dyn.aff = "scarred"; const b = { ...DUNGEONS.ENEMY.chief, health: 100, hp: 100, damage: 20 }; DEEPDELVE.scaleFoe(s, b, true);
  ok(b.health === 112 && b.dynAff === "scarred", "a scarred master has 12% more health");
  d.dyn.aff = "frenzied"; const b2 = { ...DUNGEONS.ENEMY.chief, health: 100, hp: 100, damage: 20 }; DEEPDELVE.scaleFoe(s, b2, true);
  ok(b2.damage <= 20 * 1.15 && b2.damage > 20, "a frenzied master hits a little harder, never a one-shot jump (" + b2.damage + ")");
}
{ // hazards: fair warning on the card, a hit that never knocks you down
  const s = hero(10, "Wolfskull Cave"); DUNGEONS.enter(s); const d = s.dungeon;
  d.rows[1][0].hz = "floor"; d.dyn.tw = "none";
  const tag = DY.cardTag(d, 1, 0); ok(/Cracked floor/.test(tag) && /Acrobatics/.test(tag), "the room card warns of the hazard and the skill: " + tag);
  d.dyn.tw = "dark"; d.dyn.lit = false; ok(/feels wrong/.test(DY.cardTag(d, 1, 0)), "in the dark the warning is vaguer");
  let downs = 0; for (let k = 0; k < 200; k++) { const nd = { hz: "rocks" }; G.setHealth(s, 3); DY.hazard(s, nd); if (G.curHealth(s) < 1) downs++; }
  ok(downs === 0, "a hazard never knocks you down");
}
{ // secret doors, the shortcut gate, puzzles
  const s = hero(30, "Wolfskull Cave"); DUNGEONS.enter(s); const d = s.dungeon;
  const sec = DY.secretRoom(s, "vault"); ok(sec.type === "treasure" && sec.tier >= d.tier, "a secret vault holds a better chest");
  const pz = DY.secretRoom(s, "puzzle"); ok(pz.type === "puzzle" && pz.options.includes(pz.order), "a secret puzzle has its answer among the choices");
  const sh = DY.secretRoom(s, "shrine"); ok(sh.m === "shrine", "a secret shrine");
  let lever = 0, rune = 0; for (let k = 0; k < 60; k++) { d.row = k; const r = DY.dressPuzzle(d, { type: "puzzle", order: "a", options: ["a"] }); if (r.dynPz === "lever") lever++; if (r.dynPz === "rune") rune++; ok(r.options.includes(r.order), "puzzle answer offered"); } d.row = -1;
  ok(lever > 5 && rune > 5, "lever and rune puzzles turn up (" + lever + "/" + rune + ")");
  ok(EXPLORE && DUNGEONS.roomChoices({ ...s, dungeon: { ...d, room: { type: "puzzle", order: "Up-Down-Up", options: ["Up-Down-Up", "Down-Up-Up"], text: "" } } }).some((x) => x[0] === "game:pillars"), "puzzles play with the ring mini-game");
  // the gate: leave, come back, start from it
  const s2 = hero(30, "Wolfskull Cave"); s2.dyndun = {}; DUNGEONS.enter(s2, 10000); const d2 = s2.dungeon;
  d2.row = 2; d2.col = 0; d2.dyn.short = [2, 0]; DUNGEONS.leave(s2, 10050);
  ok(s2.dyndun["Wolfskull Cave"].keep?.short, "leaving halfway keeps the map and the shortcut");
  DUNGEONS.enter(s2, 10100); ok(s2.dungeon.row === 2 && s2.dungeon.dyn.short && /shortcut/i.test(s2.dungeon.dyn.note), "coming back starts at the shortcut");
  ok(!/has changed since/.test(DY.bannerHTML(s2) || ""), "[qa5] the same map picked up again doesn't say it has changed");
  DUNGEONS.leave(s2, 10150); DUNGEONS.enter(s2, 10150 + 3 * DY.DAY); ok(s2.dungeon.row === -1, "after a couple of days the shortcut is gone and the place has changed");
}

// ---- 3. repopulation: the usual timer, then a different crowd or twist
{ let diff = 0, N = 0;
  for (let k = 0; k < 60; k++) {
    const s = hero(20, "Wolfskull Cave"); s.dyndun = {}; s.cleared = {};
    DUNGEONS.enter(s, 1000 + k); const a = s.dungeon.dyn;
    s.dyndun["Wolfskull Cave"].last = { occ: a.occ, tw: a.tw }; s.cleared["Wolfskull Cave"] = 2000; s.dungeon.done = true; DUNGEONS.leave(s, 2000);
    ok(DUNGEONS.refillLeft(s, "Wolfskull Cave", 2001) > 0 && /cleared/i.test(DUNGEONS.enter(s, 2001) || ""), "a cleared place stays empty for a while");
    const t2 = 2000 + DUNGEONS.REFILL_SECONDS + 5; ok(!DUNGEONS.enter(s, t2), "it fills again after the timer"); const b = s.dungeon.dyn; N++;
    if (b.occ !== a.occ || b.tw !== a.tw) diff++;
    ok(b.repop === 1 && b.tw !== "none", "a refilled place always has a twist");
  }
  ok(diff === N, "it never comes back with the same crowd and twist: " + diff + "/" + N);
}

// ---- 4. story dungeons stay hand-made
{ const s = hero(20, "Bleak Falls Barrow"); DUNGEONS.enter(s); ok(!s.dungeon.dyn, "Bleak Falls Barrow stays hand-made");
  ok(DY.isStory(s, "Folgunthur") && DY.isStory(s, "Labyrinthian") && DY.isStory(s, "Ustengrav"), "claw doors, dragon priests and the main story's places stay hand-made");
  const q = hero(20, "Wolfskull Cave"); q.quests = {}; const orig = QUESTS.active; QUESTS.active = () => [{ st: { obj: { clear: "Wolfskull Cave" } } }];
  ok(DY.isStory(q, "Wolfskull Cave"), "a dungeon an active quest sends you to stays hand-made"); QUESTS.active = orig;
  const g = hero(20, "Wolfskull Cave"); g.location = null; ok(!DY.eligible(g, { place: "x", theme: "giantcamp" }), "giant camps and dragon lairs keep their lone boss");
}

// ---- 5. pacing: a level-1 hero gets the simple set
{ const s = hero(1, "Embershard Mine", true); DUNGEONS.enter(s); ok(!s.dungeon.dyn, "a brand-new level-1 hero walks a plain dungeon");
  ok(DY.stage(hero(1, "Embershard Mine", true)) === 0 && DY.stage(hero(1)) === 3, "stage 0 for a new hero, everything for an old save");
  const s4 = hero(4, "Embershard Mine", true); let tw4 = 0, sec4 = 0, aff4 = 0;
  for (let k = 0; k < 60; k++) { const v = DY.rollVisit(s4, "Wolfskull Cave", DUNGEONS.info("Wolfskull Cave"), k * 91); if (v.dyn.tw !== "none") tw4++; if (v.dyn.aff) aff4++; for (const r of v.rows) for (const n of r) if (n.sec || n.exit) sec4++; }
  ok(!tw4 && !sec4 && !aff4, "level 4: new crowds and branches, but no twists, secrets or fierce masters yet");
  const s6 = hero(6, "Embershard Mine", true); let cursed = 0, tw6 = 0;
  for (let k = 0; k < 80; k++) { const v = DY.rollVisit(s6, "Wolfskull Cave", DUNGEONS.info("Wolfskull Cave"), k * 91); if (v.dyn.tw === "cursed") cursed++; if (v.dyn.tw !== "none") tw6++; }
  ok(tw6 > 0 && cursed === 0, "level 6: twists, but no curses yet");
  // the "New:" card: once per stage
  const pushed = []; const R0 = typeof REWARDS !== "undefined" ? REWARDS.push : null; if (typeof REWARDS !== "undefined") REWARDS.push = (x) => pushed.push(x);
  const s5 = hero(5, "Wolfskull Cave", true); ok(DY.newCard(s5, 1) && !DY.newCard(s5, 1), "one 'New:' card per stage, never twice");
  if (R0) REWARDS.push = R0;
  // road tales: a level-1 hero gets simple ones only
  const r1 = hero(1, "Embershard Mine", true); r1.location = null;
  const el = RT.eligible(r1, 1e6); ok(el.length >= 8 && el.every((d) => RT.kindOf(d) === 0), "a level-1 hero's road tales are the simple ones (" + el.length + ")");
  const r9 = hero(9, "Embershard Mine", true); r9.location = null; ok(RT.eligible(r9, 1e6).some((d) => RT.kindOf(d) === 2), "by level 9 the arcs are in");
}

// ---- 6. road tales: pool size, weights, cooldowns, no repeats
{ const D2 = RT.DATA;
  const regular = D2.filter((d) => !d.echo), echoes = D2.filter((d) => d.echo);
  ok(D2.length >= 60 && regular.length >= 45, "a big pool: " + D2.length + " tales (" + regular.length + " on the road, " + echoes.length + " that come back)");
  const multi = D2.filter((d) => Object.keys(d.s).length > 1 || RT.kindOf(d) >= 1).length; ok(multi >= D2.length * 0.5, "most have more than one step, a fight or an echo: " + multi + "/" + D2.length);
  const ids = new Set(); for (const d of D2) { ok(!ids.has(d.id), "unique id " + d.id); ids.add(d.id); }
  for (const d of D2) for (const [k, step] of Object.entries(d.s)) { ok(step.x && step.o.length >= 1, d.id + "." + k + " has text and choices");
    for (const o of step.o) { const sp = o[2] || {}; for (const out of [sp, sp.ok, sp.no].filter(Boolean)) if (out.go) ok(d.s[out.go], d.id + ": step " + out.go + " exists"); if (sp.ck) ok(sp.ok && sp.no, d.id + "." + o[0] + ": a check has both outcomes"); }
    for (const sp of Object.values(d.s).flatMap((st) => st.o.map((o) => o[2] || {}))) for (const out of [sp, sp.ok, sp.no, sp.win, sp.ok?.win, sp.no?.win].filter((x) => x && typeof x === "object")) if (out.echo) ok(RT.BY[out.echo[0]]?.echo, d.id + " echoes into " + out.echo[0]);
    if (d.echo) ok(D2.some((x) => JSON.stringify(Object.values(x.s).map((st) => st.o.map((o) => [o[2]?.echo, o[2]?.ok?.echo, o[2]?.no?.echo, o[2]?.win?.echo, o[2]?.ok?.win?.echo, o[2]?.no?.win?.echo]))).includes('"' + d.id + '"')), d.id + " is reachable as an echo"); }
  // weights by place, time and weather
  const s = hero(15, "Whiterun"); s.location = null;
  const ctxFog = { ...RT.ctx(s), foggy: true, wx: "fog", night: true, marsh: true }, ctxSun = { ...RT.ctx(s), foggy: false, wx: "clear", night: false, marsh: false, cold: false, snowy: false, wet: false };
  ok(RT.BY.foglost.when(ctxFog) && !RT.BY.foglost.when(ctxSun), "fog tales need fog");
  ok(RT.BY.duskwolves.when({ ...ctxSun, night: true, forest: true }) && !RT.BY.duskwolves.when(ctxSun), "wolves at dusk need the night");
  ok(RT.weightOf(RT.BY.procession, { ...ctxFog }, s) > RT.weightOf(RT.BY.procession, { ...ctxFog, foggy: false }, s), "the fog makes the ghost procession likelier");
  // cooldowns and no repeats
  const h = hero(15, "Whiterun"); h.location = null; [h.x, h.y] = [WORLD.places.Whiterun[0] + 0.03, WORLD.places.Whiterun[1] + 0.02];
  const seq = []; let t = 1e7;
  for (let k = 0; k < 60; k++) { const e = RT.roll(h, t, true); if (e) seq.push(e.rt); t += 600; }
  let rep12 = 0; for (let i = 0; i < seq.length; i++) if (seq.slice(Math.max(0, i - 12), i).includes(seq[i])) rep12++;
  ok(seq.length >= 30 && rep12 === 0, "no tale repeats within a dozen (" + seq.length + " rolled, " + new Set(seq).size + " different)");
  const first = seq[0]; ok(RT.st(h).seen[first] != null, "a tale remembers when it was seen");
  const el = RT.eligible(h, RT.st(h).seen[first] + 60); ok(!el.some((d) => d.id === first), "a tale waits out its cooldown");
  ok(RT.st(h).flags.once_tinker == null || !RT.eligible(h, 1e12).some((d) => d.id === "tinker"), "arcs happen once");
}

// ---- 7. consequences echo, multi-step, fights, EN/PL buttons
{ const s = hero(15, "Whiterun"); s.location = null; [s.x, s.y] = [WORLD.places.Whiterun[0] + 0.03, WORLD.places.Whiterun[1] + 0.02]; s.gold = 500;
  const t0 = G.now(), e = RT.make(s, RT.BY.tinker, null, t0, RT.ctx(s));
  ok(e.id === "rt_tinker" && /Oddny/.test(e.text), "a tale opens with its text");
  const ch = RT.choices(e, s); ok(ch.some(([k, l]) => k === "fix" && /Smithing · \\d+%/.test(l)), "a check shows its skill and chance: " + ch.map((x) => x[1]).join(" | "));
  const r = RT.choose(s, e, "pay"); ok(s.gold < 500 && RT.st(s).echo.some((x) => x.id === "tinker2"), "paying her sets up an echo");
  ok(!RT.dueEcho(s, t0 + 60), "the echo isn't due right away");
  const back = RT.roll(s, t0 + 4 * RT.DAY, true); ok(back && back.rt === "tinker2", "days later Oddny comes back");
  const r2 = RT.choose(s, back, "gift"); ok(r2.keep && back.step === "b" && /goods/.test(back.text), "her visit has a second step");
  const r3 = RT.choose(s, back, "trade"); ok(r3.shop?.length >= 3, "and she sells things");
  // a fight with an outcome after the win
  const ap = RT.make(s, RT.BY.apprentice, null, t0, RT.ctx(s)); RT.choose(s, ap, "hide"); const f = RT.choose(s, ap, "fight");
  ok(f.foe && f.foe.health > 0 && typeof f.afterFn === "function", "a fight in a tale, with what happens after a win");
  const msg = f.afterFn(s); ok(/Pell/.test(msg) && RT.st(s).echo.some((x) => x.id === "apprentice2"), "winning sets up Pell's return");
  // through the real road event path
  const tr = hero(15, "Whiterun"); tr.location = null; tr.gold = 200;
  tr.trip = { status: "event", event: RT.make(tr, RT.BY.coin, null, t0, RT.ctx(tr)), path: [[tr.x, tr.y], [tr.x + 0.1, tr.y]], idx: 0, lastTick: t0, log: [] };
  ok(G.eventChoices(tr).length === 2, "engine.js asks us for the choices");
  const out = G.eventChoice(tr, "take"); ok(out.text && tr.trip.status === "travel", "engine.js carries out a choice and the trip goes on");
  // white beasts from the hunting mod
  const hb = hero(15, "Whiterun"); hb.location = null; const pe = RT.make(hb, RT.BY.paletracks, null, t0, RT.ctx(hb));
  let white = null; for (let k = 0; k < 40 && !white; k++) { const x = RT.choose(hb, { ...pe, step: "a" }, "follow"); if (x.foe) white = x.foe; }
  ok(white && /White|wolf/i.test(white.name), "pale tracks lead to a white beast (hunting mod): " + (white && white.name));
  // a faction skirmish raises reputation
  const fs = hero(15, "Whiterun"); fs.location = null; const sk = RT.make(fs, RT.BY.crossroads, null, t0, RT.ctx(fs));
  ok(/Imperial|Stormcloak|League/.test(sk.text), "a skirmish names the two sides: " + sk.text.slice(0, 90));
  const fr = RT.choose(fs, sk, "a"); fr.afterFn && fr.afterFn(fs); ok(Object.keys(RT.st(fs).flags).some((k) => /^rep_/.test(k)), "siding with one side is remembered");
}

// ---- 8. party: the vote hook (majority, tie -> leader); dungeon runs carry the visit
{ const keys = ["a", "b", "c"];
  ok(RT.voteWinner({ L: "a", m1: "b", m2: "b" }, "L", "a", keys) === "b", "two members outvote the leader");
  ok(RT.voteWinner({ m1: "b" }, "L", "a", keys) === "a", "a tie goes to the leader");
  ok(RT.voteWinner({ m1: "b", m2: "c", m3: "a" }, "L", "a", keys) === "a", "the leader's vote counts too");
  ok(RT.voteWinner({ m1: "zzz" }, "L", "a", keys) === "a", "a vote for something not on the screen doesn't count");
  const s = hero(15, "Whiterun"); s.id = "L"; s.location = null; s.trip = { status: "event", event: RT.make(s, RT.BY.felltree, null, 1e7, RT.ctx(s)) };
  ok(RT.voted(s, { leader: "L", halt: { votes: { m1: "round", m2: "round" } } }, "climb") === "climb", "on the road the leader decides a tale (CLAUDE.md), members' taps don't outvote");
  ok(RT.voted(s, { leader: "X", halt: { votes: { m1: "round", m2: "round" } } }, "climb") === "climb", "only the leader's phone settles it");
  // a co-op run: the leader's visit rides on the run; members walk the same map
  const L = hero(20, "Wolfskull Cave"); L.dyndun = {}; L.cleared = {};
  const run = COOP.newRun(L, 5000); ok(run.doc && run.doc.dyn && DY.completable(run.doc.rows), "a party run carries the visit (crowd, twist, map)");
  const big = PARTYPLAY.sizeRun(run.doc, 5); ok(big.rows.length > run.doc.rows.length && big.dyn && DY.completable(big.rows, false), "a bigger party gets a longer map of the same kind");
  const M = hero(20, "Wolfskull Cave"); M.cleared = {}; const run2 = { ...big, id: run.id, members: [{ id: L.id }, { id: M.id }], status: "in" };
  ok(!COOP.join(M, run2, 5001) && M.dungeon.dyn && M.dungeon.dyn.seed === big.dyn.seed, "a member joins with the same visit");
  ok(PARTYVOTE && DUNGEONS.roomChoices({ ...M, dungeon: { ...M.dungeon, room: { type: "mystery", dyn: "door", sec: "vault" } } }).length === 2, "a hidden door is a normal room choice (voted like any other)");
}

// ---- 9. perks: real effects, old ids kept
{ const has = (id) => Object.values(PERKS.TREES).some((t) => t.some((p) => (p.id || p[0]) === id));
  ok(has("trap_sense") && has("delvers_luck") && has("lamplighter") && has("wayfarer"), "Trap Sense kept, Delver's Luck, Lamplighter and Wayfarer added");
  const s = hero(30, "Wolfskull Cave"); DUNGEONS.enter(s); const d = s.dungeon; d.dyn.tw = "collapsed";
  const t0 = DEEPDELVE.trapMult(s); s.perks = { ...(s.perks || {}), trap_sense: 1 }; ok(DEEPDELVE.trapMult(s) < t0 * 0.8, "Trap Sense: traps hurt 25% less in changing dungeons");
  const g0 = DEEPDELVE.goldMult(s); s.perks.delvers_luck = 2; ok(Math.abs(DEEPDELVE.goldMult(s) / g0 - 1.2) < 0.01, "Delver's Luck 2: +20% gold");
  d.dyn.tw = "dark"; d.dyn.lit = null; s.race = "nord"; s.spells = []; s.inv = []; s.perks.lamplighter = 1; DY.lightUp(s); ok(d.dyn.lit === "perk", "Lamplighter: never needs a torch");
  const w = hero(15); w.location = null; const c0 = RT.chance(w, "talk"); w.perks = { ...(w.perks || {}), wayfarer: 2 }; ok(Math.abs(RT.chance(w, "talk") - c0 - 0.1) < 0.001, "Wayfarer 2: road checks 10% easier");
}

// ---- 10. English and Polish
{ let miss = 0, same = 0, n = 0;
  for (const d of RT.DATA) { const pairs = [d.t]; for (const st of Object.values(d.s)) { pairs.push(st.x); for (const o of st.o) { pairs.push(o[1]); const sp = o[2] || {}; for (const out of [sp, sp.ok, sp.no, sp.win, sp.ok?.win, sp.no?.win]) if (out && typeof out === "object" && out.x) pairs.push(out.x); } }
    for (const p of pairs) { n++; if (!Array.isArray(p) || !p[1]) miss++; else if (p[0] === p[1] && p[0].length > 12) same++; } }
  ok(miss === 0 && same === 0, "every road tale line has Polish (" + n + " lines, " + miss + " missing, " + same + " untranslated)");
  // [qa4] the twist chip must not wear a class the rest of the game styles as a full-screen layer (.tw is the compass menu)
  { const sx = hero(30, "Wolfskull Cave"); DUNGEONS.enter(sx); if (sx.dungeon && sx.dungeon.dyn) { sx.dungeon.dyn.tw = "dark"; const bh = DY.bannerHTML(sx) || "";
    ok(!/class="[^"]*\btw\b/.test(bh) && /ddtw-dark/.test(bh), "the twist chip uses its own ddtw class, not .tw"); } }
  // [qa5] the same for every chip: no class the stylesheet makes a fixed full-screen layer (.sc, the story scene, covered the game once the shortcut opened)
  { const sx = hero(30, "Wolfskull Cave"); DUNGEONS.enter(sx); if (sx.dungeon && sx.dungeon.dyn) { Object.assign(sx.dungeon.dyn, { tw: "dark", short: [1, 0], aff: Object.keys(DY.AFF)[0] }); const bh = DY.bannerHTML(sx) || "";
    const rules = __css.split("}").map((r) => r.split("{")), bad = [];
    for (const m of bh.matchAll(/class="([^"]*)"/g)) for (const k of m[1].split(" ")) if (k && rules.some(([sel, body]) => body && body.includes("position:fixed") && sel.split(",").some((x) => x.trim() === "." + k))) bad.push(k);
    ok(/ddsc/.test(bh) && !bad.length, "dungeon banner chips use no full-screen layer class: " + bad.join(",")); } }
  // touch every dungeon line once in each language, then check the pairs
  const s = hero(30, "Wolfskull Cave"); DUNGEONS.enter(s); DY.bannerHTML(s); for (const k of Object.keys(DY.OCC)) { DY.OCC[k].name(); DY.OCC[k].line && DY.OCC[k].line(); } for (const k of Object.keys(DY.TW)) { DY.TW[k].name(); DY.TW[k].line(); DY.TW[k].short(); DY.TW[k].traps(); } for (const k of Object.keys(DY.AFF)) { DY.AFF[k].name(); DY.AFF[k].line(); } for (const k of Object.keys(DY.HZ)) { DY.HZ[k].name(); DY.HZ[k].line(); }
  const badP = DY.PAIRS.filter(([en, pl]) => !pl || (pl === en && en.length >= 10)); ok(DY.PAIRS.length > 40 && !badP.length, "dungeon lines all have Polish (" + DY.PAIRS.length + "): " + JSON.stringify(badP.slice(0, 3)));
  for (const nm of ["Torch", "Delver's Luck", "Lamplighter", "Wayfarer"]) ok(I18N.PL && (I18N.PL[nm] || (I18N.tr && I18N.tr(nm) !== nm)), "Polish for " + nm);
  const de = Object.values(PERKS.TREES).flat().find((p) => (p.id || p[0]) === "delvers_luck"); const desc = de.desc || de[5] || "";
  ok(I18N.PL[desc] || (I18N.tr && I18N.tr(desc) !== desc), "Polish for Delver's Luck's description");
  const pn = PATCHNOTES.LIST ? PATCHNOTES.LIST[0] : null; ok(!pn || PATCHNOTES.LIST.some((x) => x.id === "b465-dungeonsmod" && /ungeon/.test(x.title)), "a patch note for the mod");   // its own note (b465), wherever newer notes have pushed it
}

// ---- 11. balance sim: changing dungeons next to the plain ones (gold, rooms, health left at the boss, how often you win)
{ function sim(dyn, lv, N = +(process.env.SIM_N || 100)) {
    const out = { gold: 0, rooms: 0, cleared: 0, hp: 0, bossN: 0, fights: 0, turns: 0 };
    for (let k = 0; k < N; k++) {
      const place = PLACES[k % PLACES.length], s = hero(lv, place); s.dyndun = {}; s.cleared = {}; s.gold = 0;
      if (!dyn) { const e0 = DUNGEONS.enter; }
      const err = dyn ? DUNGEONS.enter(s, 1e6 + k) : (() => { const r = DUNGEONS.enter(s, 1e6 + k); if (s.dungeon && s.dungeon.dyn) { delete s.dungeon.dyn; s.dungeon.rows = DUNGEONS.layout(s.dungeon.theme, s.dungeon.tier); } return r; })();
      if (err) continue; const d = s.dungeon;
      for (let g = 0; g < 300 && s.dungeon && !d.done; g++) {
        const hp = G.curHealth(s) / G.maxHealth(s);
        if (!d.room) { const nx = DUNGEONS.nextChoices(s); if (!nx.length) break; const row = d.rows[d.row + 1]; const rest = nx.find((i) => row[i].type === "rest"); DUNGEONS.enterRoom(s, hp < 0.6 && rest != null ? rest : nx[Math.floor(Math.random() * nx.length)]); out.rooms++; continue; }
        const r = d.room, ch = DUNGEONS.roomChoices(s).map((x) => x[0]);
        let pc = r.type === "puzzle" ? "set:" + r.order : r.dyn === "door" ? "dyn:open" : r.enemy && hp < 0.45 && ch.includes("potion") ? "potion" : ch.includes("fight") ? "fight" : r.type === "trap" ? "dash" : ch.includes("pick") ? "pick" : ch.includes("rest") ? (hp < 0.9 ? "rest" : "search") : ch.includes("pray") ? "pray" : ch.find((x) => x !== "potion" && x !== "skip") || ch[0];
        if (r.type === "boss" && pc === "fight") { out.hp += hp; out.bossN++; }
        const res = DUNGEONS.act(s, pc);
        if (res.fight) { out.fights++; out.turns += res.fight.turns || res.fight.log?.length || 0; }
        if (res.died) break;
        if (d.room === r && pc === "pick" && !res.stay) d.room = null;
      }
      if (d.done) out.cleared++;
      out.gold += s.gold;
    }
    return { gold: out.gold / N, rooms: out.rooms / N, cleared: out.cleared / N, hpAtBoss: out.hp / Math.max(1, out.bossN), turns: out.turns / Math.max(1, out.fights) };
  }
  for (const lv of [12, 30]) {
    const a = sim(false, lv), b = sim(true, lv);
    console.log("  sim L" + lv + " plain   " + JSON.stringify(Object.fromEntries(Object.entries(a).map(([k, v]) => [k, +v.toFixed(2)]))));
    console.log("  sim L" + lv + " changing" + JSON.stringify(Object.fromEntries(Object.entries(b).map(([k, v]) => [k, +v.toFixed(2)]))));
    const ga = a.gold / Math.max(1, a.rooms), gb = b.gold / Math.max(1, b.rooms); ok(gb > ga * 0.85 && gb < ga * 1.5, "L" + lv + ": gold per room (time spent) stays in line (" + ga.toFixed(1) + " -> " + gb.toFixed(1) + ")");
    ok(b.rooms < a.rooms * 1.45, "L" + lv + ": not much longer (" + a.rooms.toFixed(1) + " -> " + b.rooms.toFixed(1) + " rooms)");
    ok(b.cleared > a.cleared - 0.15, "L" + lv + ": about as winnable (" + a.cleared.toFixed(2) + " -> " + b.cleared.toFixed(2) + ")");
    ok(b.hpAtBoss > 0.2, "L" + lv + ": you reach the boss with health left (" + b.hpAtBoss.toFixed(2) + ")");
  }
}
console.log(fails ? "dungeons mod: " + fails + " FAILED, " + pass + " ok" : "dungeons mod ok (" + pass + " checks)");
if (fails) process.exitCode = 1;
`, c);
