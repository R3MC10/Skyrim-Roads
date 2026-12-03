/* The mechanical fight mini-games (mg_fight.js on mgcore.js, wired through minigame.js). W=/path/to/game/ node
   test_mg_fight.js [runs] — prints tables and ALL OK.
   1. Every move gets the right game (weapon blows → strike, bows → bow, spells / rites / shouts → rune, guard / bash →
      guard, the combat mod's dodge roll → dodge, potions → none), no game id is left without a game.
   2. Calibration: the model AVERAGE player (skill 0.5) on every game lands near the old timing games' spread (about
      25% Perfect / 55% Good / 20% Miss); a weak player gets fewer Perfects, a strong one more; quick mode works.
   3. Perks have real effects: "timing" perks widen tolerances; Fighting Stance bigger weak spots; Eagle Eye less sway;
      Quick Reflexes no uncertainty and marked feints; Dual Casting mirrors the second rune. Old perk ids untouched.
   4. Dodge roll: a Perfect read adds 8% to roll clear, a stumble takes 8%.
   5. Balance sim: the same builds and foes as test_minigame.js, played three ways: plain hits, the OLD average player
      (simGrade) and the NEW games played by the average model player. Fights must come out the same (win rate, health
      left, rounds) within a few %, and no single move may take half a boss. */
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const RUNS = +(process.env.RUNS || process.argv[2] || 6);
const c = { process: { env: process.env }, console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, RUNS, structuredClone };
vm.createContext(c);
const src = fs.readFileSync(path.join(__dirname, "test_minigame.js"), "utf8");
const list = JSON.parse(src.match(/for \(const f of (\[[^\]]*\])\)/)[1]);
const at = list.indexOf("minigame.js"); list.splice(at + 1, 0, "mgcore.js", "mg_fight.js");
for (const s of ["spellsmod.js", "combatmod.js"]) if (!list.includes(s)) list.push(s);
for (const f of list) if (fs.existsSync(W + f)) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f });
const ST = fs.readFileSync(path.join(__dirname, "test_strategy.js"), "utf8");
const a0 = ST.indexOf("vm.runInContext(`") + "vm.runInContext(`".length, a1 = ST.indexOf("`, c);", a0);
vm.runInContext(ST.slice(a0, a1), c);

vm.runInContext(`(() => {
const { fresh, enc, ok } = H, M = MINIGAME, F = MGFIGHT, C = MGCORE;
const s0 = fresh("warrior", 20), f0 = new G.Fight(s0, enc("Bandit outlaw", 20));
const as = (patch) => Object.assign(Object.create(Object.getPrototypeOf(f0)), f0, { off: null, hidden: false, sneakNext: false, turn: 2 }, patch);
const defOf = (f, a) => { const g = M.kindFor(f, a); const d = g && F.describe(f, a, g); return d ? d.def.id : null; };
// 1. which game
for (const wt of ["dagger", "sword", "axe", "mace", "greatsword", "battleaxe", "warhammer", "spear", "fist"]) ok(defOf(as({ wt }), "attack") === "strike" && defOf(as({ wt }), "power_attack") === "strike", wt + ": blows are the strike game");
ok(defOf(as({ wt: "bow" }), "attack") === "bow" && defOf(as({ wt: "crossbow" }), "power_attack") === "bow", "bows and crossbows: the bow game");
const fire = Object.keys(D.SPELLS).find((k) => D.SPELLS[k].school === "Destruction" && D.SPELLS[k].element === "fire" && D.SPELLS[k].kind === "damage");
const heal = Object.keys(D.SPELLS).find((k) => D.SPELLS[k].school === "Restoration" && D.SPELLS[k].kind === "heal");
ok(defOf(f0, "spell:" + fire) === "rune" && defOf(f0, "spell:" + heal) === "rune" && defOf(f0, "dual:" + fire) === "rune", "spells and dual casts: the rune game");
ok(defOf(f0, "block") === "parry" && defOf(f0, "bash") === "parry", "guard and shield bash: the guard game");
ok(defOf(f0, "rx:dodge") === "dodge", "the dodge roll: the dodge game");
ok(defOf(f0, "rx:oil") === "bow", "an oil flask is thrown (the bow game, no sway)");
ok(M.kindFor(f0, "potion:health") === null && M.kindFor(f0, "end") === null, "potions and End turn: no game");
const sh = M.kindFor(f0, "shout:fus"); ok(sh && F.describe(f0, "shout:fus", sh).def.id === "rune", "shouts: trace the Words");
ok(F.plan({ e: { name: "Wolf" } }) === "beast" && F.plan({ e: { name: "Frost troll" } }) === "big" && F.plan({ e: { name: "Bandit" } }) === "humanoid" && F.plan({ e: { name: "Ice wraith" } }) === "spirit", "the foe's body plan sets its weak spots");
ok(F.armoured({ e: { name: "Draugr deathlord" } }) && !F.armoured({ e: { name: "Bandit outlaw" } }), "armoured foes only show gaps");
// every school / element / tier has a rune, rites have sigils
for (const sc of ["Restoration", "Alteration", "Illusion", "Conjuration", "Mysticism"]) ok(F.RUNES[sc].length === 3 && F.SIGILS[sc], sc + ": three runes and a rite sigil");
ok(F.RUNES.fire && F.RUNES.frost && F.RUNES.shock, "Destruction: a rune set per element");
ok(C.pathLen(F.runeFor({ school: "Conjuration", spell: { school: "Conjuration", level: "Master" } }).strokes[0]) > 1.8 * C.pathLen(F.runeFor({ school: "Conjuration", spell: { school: "Conjuration", level: "Novice" } }).strokes[0]), "bigger spells have bigger runes");
})()`, c);

// 2. calibration
vm.runInContext(`(() => {
const { ok } = H, F = MGFIGHT, C = MGCORE;
const foe = (name) => ({ e: { name, tags: [] } });
const GAMES = [
  ["strike: sword vs bandit", F.strike, { kind: "strike", id: "sword", f: foe("Bandit outlaw") }],
  ["strike: dagger vs draugr", F.strike, { kind: "strike", id: "dagger", f: foe("Draugr") }],
  ["strike: power warhammer", F.strike, { kind: "power", id: "warhammer", f: foe("Frost troll") }],
  ["strike: two blades vs wolf", F.strike, { kind: "strike", id: "dual", f: foe("Wolf") }],
  ["bow", F.bow, { kind: "aim", id: "bow", spFrac: 1 }],
  ["bow: power shot", F.bow, { kind: "aim", id: "bow", hard: true, spFrac: 1 }],
  ["crossbow", F.bow, { kind: "aim", id: "crossbow", spFrac: 1 }],
  ["rune: fire novice", F.rune, { kind: "rune", school: "Destruction", spell: { school: "Destruction", element: "fire", level: "Novice" } }],
  ["rune: restoration master", F.rune, { kind: "rune", school: "Restoration", spell: { school: "Restoration", level: "Master" } }],
  ["rune: alteration adept", F.rune, { kind: "rune", school: "Alteration", spell: { school: "Alteration", level: "Adept" } }],
  ["rite", F.rune, { kind: "rune", school: "Conjuration", spell: { school: "Conjuration", kind: "ritual" } }],
  ["guard", F.parry, { kind: "parry", foe: "blade" }],
  ["guard vs a clever foe", F.parry, { kind: "parry", foe: "blade", clever: true }],
  ["dodge", F.dodge, { kind: "dodge", foe: "claw" }],
];
console.log("game (a mid-game hero, w 1.15)  Perfect  Good  Miss   (weak P/M · strong P/M)");
const tot = { perfect: 0, good: 0, poor: 0 };
for (const [name, def, g] of GAMES) {
  const n = def === F.rune ? 160 : 500, W = 1.15, t = C.calibrate(def, g, n, 0.5, 21, W), lo = C.calibrate(def, g, n, 0.15, 22, W), hi = C.calibrate(def, g, n, 0.85, 23, W);
  for (const k in tot) tot[k] += t[k] / GAMES.length;
  const p = (x) => String(Math.round(x * 100)).padStart(5) + "%";
  console.log(name.padEnd(28), p(t.perfect), p(t.good), p(t.poor), "  (" + Math.round(lo.perfect * 100) + "/" + Math.round(lo.poor * 100) + " · " + Math.round(hi.perfect * 100) + "/" + Math.round(hi.poor * 100) + ")");
  ok(t.perfect > 0.12 && t.perfect < 0.42 && t.poor > 0.06 && t.poor < 0.36, name + ": the average player is near the old spread");
  ok(hi.perfect > lo.perfect + 0.12 && hi.poor < lo.poor, name + ": skill shows (strong players get more Perfects, fewer Misses)");
}
ok(Math.abs(tot.perfect - 0.25) < 0.06 && Math.abs(tot.poor - 0.2) < 0.06, "over all games the average player gets about 25% Perfect / 20% Miss (" + Math.round(tot.perfect * 100) + "% / " + Math.round(tot.poor * 100) + "%)");
// quick mode (real-time use): same scale, short puzzles
const qs = C.calibrate(F.strike, { kind: "power", id: "fist", f: foe("Bandit") }, 300, 0.5, 5, 1, true);
ok(qs.perfect > 0.1 && qs.poor < 0.4, "quick mode: one blow, same scale");
const qr = F.rune.setup({ g: { kind: "rune", dual: true, school: "Conjuration", spell: { school: "Conjuration", level: "Master" } }, w: 1, rnd: C.rng(1), quick: true });
ok(qr.tpls.length === 1 && qr.tpls[0].id === "con0", "quick mode: the school's simplest rune, one panel");
})()`, c);

// 3. perks
vm.runInContext(`(() => {
const { fresh, enc, ok } = H, M = MINIGAME, F = MGFIGHT, C = MGCORE;
const give = (s, id) => { s.perks = s.perks || {}; s.perks[id] = 1; return s; };
const a = fresh("warrior", 10), b = fresh("warrior", 10); a.perks = {}; b.perks = { duelist: 1 };
const fa = new G.Fight(a, enc("Bandit outlaw", 10)), fb = new G.Fight(b, enc("Bandit outlaw", 10));
ok(M.width(fb, "attack", M.kindFor(fb, "attack")) > M.width(fa, "attack", M.kindFor(fa, "attack")) * 1.2 && M.tolOf(fb, "attack", M.kindFor(fb, "attack")) > M.tolOf(fa, "attack", M.kindFor(fa, "attack")), "a 'timing' perk (Duelist) makes the games 30% more forgiving");
ok(/more forgiving/.test(PERKS.BY_ID.duelist.desc), "Duelist says so in plain words");
const st = fresh("warrior", 30); st.perks = { fighting_stance: 1 }; a.perks = {}; const fst = new G.Fight(st, enc("Bandit outlaw", 30));
const g1 = F.describe(fst, "attack", M.kindFor(fst, "attack")).g, pz1 = F.strike.setup({ g: g1, w: 1, rnd: C.rng(2) });
const g0 = F.describe(fa, "attack", M.kindFor(fa, "attack")).g, pz0 = F.strike.setup({ g: g0, w: 1, rnd: C.rng(2) });
ok(g1.read && pz1.spots[0].r > pz0.spots[0].r * 1.2, "Fighting Stance: bigger weak spots and the open side shown");
ok(/weak spots are 25% bigger/.test(PERKS.BY_ID.fighting_stance.desc) && PFX.FX.fighting_stance.some(([k]) => k === "mgread"), "Fighting Stance: the new line and its effect key, same perk id");
const ar = give(fresh("archer", 30), "eagle_eye"), far = new G.Fight(ar, enc("Bandit outlaw", 30)); far.wt = "bow";
const gb = F.describe(far, "attack", M.kindFor(far, "attack")).g;
ok(gb.steady && F.bow.setup({ g: gb, w: 1, rnd: C.rng(3) }).floor < F.bow.setup({ g: Object.assign({}, gb, { steady: false }), w: 1, rnd: C.rng(3) }).floor, "Eagle Eye: the bow sways half as much");
const bl = give(fresh("warrior", 30), "quick_reflexes"), fbl = new G.Fight(bl, enc("Bandit outlaw", 30));
const gp = F.describe(fbl, "block", M.kindFor(fbl, "block")).g;
ok(gp.read && F.parry.setup({ g: gp, w: 1, rnd: C.rng(4) }).cone === 0, "Quick Reflexes: the blow's line is exact");
const mg = give(fresh("mage", 30), "destruction_dual_casting"), fmg = new G.Fight(mg, enc("Bandit outlaw", 30));
const fire = Object.keys(D.SPELLS).find((k) => D.SPELLS[k].school === "Destruction" && D.SPELLS[k].element === "fire" && D.SPELLS[k].kind === "damage");
const gd = M.kindFor(fmg, "dual:" + fire);
ok(gd && F.describe(fmg, "dual:" + fire, gd).g.mirror, "Destruction Dual Casting: the second rune mirrors the first");
ok(typeof PERKDESC_PL === "undefined" || Object.keys(PERKDESC_PL).some((k) => /weak spots are 25% bigger/.test(k)), "the changed perk lines have Polish");
})()`, c);

// 4. dodge
vm.runInContext(`(() => {
const { fresh, enc, ok } = H, M = MINIGAME;
const f = new G.Fight(fresh("warrior", 20), enc("Bandit outlaw", 20));
f.cmDodge = 0.4; let t = M.itemFx(f, "rx:dodge", M.grade(0.9, { kind: "dodge" }));
ok(Math.abs(f.cmDodge - 0.48) < 1e-9 && /48%/.test(t), "a Perfect dodge read: +8% to roll clear (" + t + ")");
f.cmDodge = 0.4; M.itemFx(f, "rx:dodge", M.grade(0.1, { kind: "dodge" }));
ok(Math.abs(f.cmDodge - 0.32) < 1e-9, "a stumble: -8%");
f.cmDodge = 0.4; M.itemFx(f, "rx:dodge", M.grade(0.5, { kind: "dodge" })); ok(f.cmDodge === 0.4, "Good: as before");
ok(M.grade(0.1, { kind: "dodge" }).label === "Stumbled" && M.grade(0.1, { kind: "parry" }).label === "Off guard", "the words for a miss fit the move");
})()`, c);

// 5. balance
vm.runInContext(`(() => {
const { fresh, enc, boss, ok } = H, M = MINIGAME, F = MGFIGHT, C = MGCORE, RUNS = globalThis.RUNS;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const FOES = { normal: (L) => enc(pick(["Bandit outlaw", "Wolf pack", "Draugr", "Forsworn ambush", "Black bear", "Sabre cat"]), L),
  tough: (L) => enc(pick(["Vampire", "Frost troll", "Thalmor patrol"]), L),
  boss: (L) => boss(pick(["deathlord", "chief", "centurion", "hagraven", "master", "lich"]), L) };
const act0 = TB.Session.prototype.act;
let MODE = "plain", biggest = 0, moves = 0; const tiers = { perfect: 0, good: 0, poor: 0 };
TB.Session.prototype.act = function (a, tgt, mult, grade) {
  const f = this.f, k = MODE !== "plain" && mult === undefined ? M.kindFor(f, a) : null;
  if (k) {
    if (MODE === "old") grade = M.simGrade(k);
    else { const d = F.describe(f, a, k); const w = M.tolOf(f, a, k); grade = d ? M.grade(C.simulate(d.def, d.g, 0.5, { w }).score, k) : M.grade(0.5, k); tiers[grade.cls]++; moves++; }
    mult = grade.mult;
  }
  const b = f.ehp, r = act0.call(this, a, tgt, mult, grade);
  if (MODE === "new" && f.e && (f.e.boss || f.tags?.has?.("elite")) && b > f.ehp) biggest = Math.max(biggest, (b - Math.max(0, f.ehp)) / (f.ehp0 || f.e.health));
  return r;
};
function play(build, L, kind) {
  const s = fresh(build, L), f = new G.Fight(s, FOES[kind](L)), ss = new TB.Session(f, { trySneak: false, t: G.now() });
  ss.begin(); let g = 0;
  while (!ss.done && g++ < 400) { if (ss.cur?.id === "me" && !ss.done) ss.autoTurn(); ss.advance(); }
  return { won: !!(f.won && !f.escaped), hp: f.won ? Math.max(0, f.hp) / G.maxHealth(s) : 0, rounds: ss.round };
}
const T = {}; let errs = 0;
for (const mode of ["plain", "old", "new"]) {
  MODE = mode; const t = (T[mode] = { w: 0, hp: 0, r: 0, n: 0 });
  for (const b of ["warrior", "twohand", "spellsword", "mage", "archer"]) for (const L of [10, 25, 40]) for (const k of ["normal", "tough", "boss"]) for (let i = 0; i < RUNS; i++) {
    try { const x = play(b, L, k); t.w += x.won; t.hp += x.hp; t.r += x.rounds; t.n++; } catch (e) { errs++; if (errs < 4) console.log("ERR", b, L, k, mode, e.stack); }
  }
}
const pct = (x) => Math.round(x * 100);
console.log("mode              win%  hp left  rounds");
for (const [m, t] of Object.entries(T)) console.log(({ plain: "plain hits", old: "old timing games", new: "new mechanical" })[m].padEnd(16), String(pct(t.w / t.n)).padStart(5) + "%", String(pct(t.hp / t.n)).padStart(6) + "%", (t.r / t.n).toFixed(1).padStart(7));
console.log("new games, average player: Perfect " + pct(tiers.perfect / moves) + "%, Good " + pct(tiers.good / moves) + "%, Miss " + pct(tiers.poor / moves) + "% of " + moves + " moves; biggest single move on a boss/elite: " + pct(biggest) + "%");
const o = T.old, n = T.new;
ok(errs === 0, "no errors in the sims (" + errs + ")");
ok(Math.abs(n.w / n.n - o.w / o.n) <= 0.06, "win rate matches the old games (" + pct(o.w / o.n) + "% vs " + pct(n.w / n.n) + "%)");
ok(Math.abs(n.hp / n.n - o.hp / o.n) <= 0.06, "health left matches (" + pct(o.hp / o.n) + "% vs " + pct(n.hp / n.n) + "%)");
ok(Math.abs(n.r / n.n - o.r / o.n) / (o.r / o.n) <= 0.1, "fight length matches within 10% (" + (o.r / o.n).toFixed(1) + " vs " + (n.r / n.n).toFixed(1) + " rounds)");
ok(n.r / n.n >= 3, "fights aren't over too quickly");
ok(biggest < 0.5, "no one-shots: no single move takes half a boss or elite (" + pct(biggest) + "%)");
TB.Session.prototype.act = act0;
})()`, c);
const fails = c.H.fails();
console.log(fails ? fails + " FAILED" : "ALL OK");
process.exit(fails ? 1 : 0);
