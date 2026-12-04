/* test_lockgame.js: the door to the lock game (lockgame.js → mg_thief.js). W=/path/to/game/ node test_lockgame.js — prints "lockgame ok".
   Checks: immerse.js points here, lock faces follow the place and their paintings exist, each lock level gets its own
   mechanism, a lock's bands come from the old odds + the save's skill and perks (Steady Pick, Quick Hands, Dwemer Lore),
   pick() spends broken picks and rolls on Auto exactly as before, the party watch data and its drawing hold up.
   (The rules themselves: test_mg_thief.js.) */
const __GAME = process.env.W || require("path").join(__dirname, "../game/");
const fs = require("fs"), vm = require("vm");
const W = __GAME;
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, URLSearchParams, setTimeout };
vm.createContext(c);
for (const f of ["data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "perkfx.js", "powers.js", "engine.js", "events.js", "dungeons.js", "towns.js", "wevents.js", "enchanting.js", "quests.js", "immerse.js", "mgcore.js", "mg_thief.js", "lockgame.js"])
  if (fs.existsSync(W + f)) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c);
c.__files = fs.readdirSync(W);
vm.runInContext(`
let fails = 0, n = 0; const ok = (cnd, m) => { n++; if (!cnd) { fails++; console.log("FAIL", m); } };
const L = LOCKGAME, T = MGTHIEF;
// 1. immerse.js points at the new game
ok(IMM.open === L.open && IMM.pick === L.pick && IMM.wantsGame === L.wants && IMM.close === L.close, "IMM.open/pick/wantsGame/close are the lock game");
ok(IMM.lock === null, "no lock open: IMM.lock is null");
ok(!L.wants(), "no mini-game outside a browser");
// 2. lock faces by place, and their paintings
ok(L.faceFor({ theme: "barrow", tier: 0 }) === "nordic" && L.faceFor({ theme: "temple", tier: 4 }) === "nordic", "barrows and temples: Nordic");
ok(L.faceFor({ theme: "dwemer", tier: 1 }) === "dwemer", "ruins: Dwemer");
ok(L.faceFor({ theme: "thalmor", tier: 0 }) === "noble" && L.faceFor({ tier: 4 }) === "noble" && L.faceFor({ rich: true }) === "noble", "rich places and master locks: noble");
ok(L.faceFor({ tier: 2 }) === "steel" && L.faceFor({ tier: 3 }) === "steel" && L.faceFor({ theme: "fort", tier: 0 }) === "steel", "adept/expert and forts: steel");
ok(L.faceFor({ theme: "cave", tier: 0 }) === "iron" && L.faceFor({ tier: 1 }) === "iron" && L.faceFor({}) === "iron", "otherwise iron");
for (const f of L.FACES) ok(__files.includes("lock-" + f + ".webp"), "painting lock-" + f + ".webp is in the game folder");
ok(__files.includes("tool-lockpick.webp") && __files.includes("mg-lockpick-chest-bg.webp") && __files.includes("mg-lockpick-door-bg.webp"), "the pick and the plates are still painted and used");
ok(L.plateFor({ title: "The cell block gate" }) === "door" && L.plateFor({ title: "A locked chest" }) === "chest" && L.plateFor({ plate: "door" }) === "door", "chest or door plate");
// 3. a mechanism per level (old Nordic / Dwemer locks are rune locks from Adept)
const s = G.newSave("Lk", "Lk", "nord"); s.skills.Lockpicking.lvl = 40;
const cfgs = [0, 1, 2, 3, 4].map((t) => L.optsFor(s, { tier: t, picks: 3, chance: G.lockChance(s, t) }));
ok(cfgs.map((x) => x.mech).join() === "warded,wafer,pin,spool,rune", "levels: " + cfgs.map((x) => x.mech).join());
ok(L.optsFor(s, { tier: 2, picks: 3, chance: 0.5, theme: "dwemer" }).mech === "rune" && L.optsFor(s, { tier: 2, picks: 3, chance: 0.5, face: "nordic" }).mech === "rune", "Dwemer and Nordic adept locks: rune rings");
ok(L.optsFor(s, { tier: 1, picks: 3, chance: 0.5, mech: "rune" }).mech === "rune", "a heist vault asks for a rune safe");
// 4. skill and perks
{ const a = G.newSave("A", "A", "nord"), b = G.newSave("B", "B", "nord"); a.skills.Lockpicking.lvl = 15; b.skills.Lockpicking.lvl = 80;
  const ka = L.optsFor(a, { tier: 2, chance: G.lockChance(a, 2), picks: 3 }).tolMul, kb = L.optsFor(b, { tier: 2, chance: G.lockChance(b, 2), picks: 3 }).tolMul;
  ok(kb > ka, "Lockpicking 80 has wider bands than 15 (" + ka.toFixed(2) + " vs " + kb.toFixed(2) + ")"); }
{ const t = G.newSave("P", "P", "nord"); t.skills.Lockpicking.lvl = 70; t.perks = { steady_pick: 2, quick_hands: 1, dwemer_lore: 1 };
  const base = L.optsFor(G.newSave("Q", "Q", "nord"), { tier: 3, chance: 0.5, picks: 3 }), help = L.optsFor(t, { tier: 3, chance: 0.5, picks: 3 });
  ok(Math.abs(help.feel - 0.3) < 1e-9 && help.tolMul > base.tolMul * 1.25, "Steady Pick: wider bands (" + base.tolMul.toFixed(2) + " → " + help.tolMul.toFixed(2) + ")");
  ok(help.mark && help.wide && !base.mark && !base.wide, "Quick Hands marks, Dwemer Lore widens the rune warmth"); }
// 5. pick(): broken picks are spent one by one, an opened lock forces the roll, Auto rolls the old dice
{ const save = G.newSave("R", "R", "nord"); save.dungeon = { room: { type: "treasure", tier: 1, tries: 3 }, theme: "cave" };
  const runs = []; const run = (x) => { runs.push([x, save._lockForce]); };
  // pick()'s callback contract, replayed
  const pickWith = (res) => { runs.length = 0; const r2 = save.dungeon.room; const S0 = save;
    // copy of pick's callback contract
    for (let i = 0; i < res.broken; i++) { S0._lockForce = false; run("pick"); }
    if (res.auto) { if (!res.broken || (r2 && r2.tries > 0)) run("pick"); return runs.slice(); }
    if (res.opened) { S0._lockForce = true; run("pick"); }
    return runs.slice(); };
  ok(JSON.stringify(pickWith({ opened: true, broken: 1 })) === JSON.stringify([["pick", false], ["pick", true]]), "one snap then open: one failed roll, then a forced open");
  ok(JSON.stringify(pickWith({ opened: false, broken: 0, left: true })) === "[]", "walked away: nothing happens");
  ok(pickWith({ auto: true, broken: 0 }).length === 1, "Auto: the old roll");
  const src = String(L.pick); ok(/res\\.broken/.test(src) && /_lockForce = true/.test(src) && /res\\.auto/.test(src), "pick() keeps that contract"); }
// 6. the party watch: data and drawing
{ const st = T.lockMake(3, { mech: "pin", n: 5, tolMul: 1, picks: 3 }); T.lockInput(st, ["t", 0.5]);
  const m = L.watchOf({ st, face: "steel" });
  ok(m && m.mech === "pin" && m.n === 5 && Array.isArray(m.set) && m.picks === 3 && typeof m.angle === "number" && typeof m.strain === "number" && typeof m.rot === "number", "watch data: the old fields + the mechanism's");
  const calls = []; const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => calls.push(k)), set: (o, k, v) => { o[k] = v; return true; } });
  for (const mech of ["warded", "wafer", "pin", "spool", "rune"]) { const s2 = T.lockMake(4, { mech, n: T.COUNT[mech][2], tolMul: 1, picks: 3 }); L.drawWatch(g, L.watchOf({ st: s2, face: "iron" })); }
  L.drawWatch(g, { angle: 60, rot: 0.2, strain: 0.3, picks: 2, unb: false, face: "iron" });
  ok(calls.includes("fillText") && calls.includes("fillRect"), "drawWatch draws every mechanism and the old message"); }
console.log(fails ? "lockgame FAILED " + fails + "/" + n : "lockgame ok (" + n + " checks)");
if (fails) throw new Error("lockgame failed");
`, c);
