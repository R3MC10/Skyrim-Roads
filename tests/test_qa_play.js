/* QA playthrough of the released game (Dec 2026): regressions for what a new player ran into.
   node test_qa_play.js   (W=/path/to/game/ for another copy)
   - the escape ends with full health (it used to send a new hero onto the first road at ~25% health, no regen)
   - the first bandit chief (first30.js) is a plain fight: no boss phases or helpers on the turn-by-turn screen
   - named foes don't get an extra "the" ("Beaten by the Krev the Skinner"), plain foes still do
   - a reward is counted once in the reward icons even with another G.give wrapper on top ("Steel Sword ×2" for one sword) */
const fs = require("fs"), vm = require("vm");
const W = process.env.W || require("path").join(__dirname, "../game/");
const store = {};
const c = { process: { env: process.env }, console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, structuredClone,
  localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = String(v)), removeItem: (k) => delete store[k] } };
vm.createContext(c);
for (const f of ["vrand.js", "arttodo.js", "data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "perkfx.js", "shieldfx.js", "foegroups.js", "legendary.js", "levelup.js", "powers.js", "engine.js", "foecap.js", "stacks.js", "events.js", "dungeons.js", "towns.js", "wevents.js", "weatherfx.js", "enchanting.js", "quests.js", "first30.js", "chargen_origins.js", "introart.js", "intro.js", "magic.js", "bossfight.js", "rewardtips.js"])
  if (fs.existsSync(W + f)) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^(?:const|let) (\w+) =/m, "var $1 ="), c);
vm.runInContext(`
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL", m); } };
const fresh = () => G.newSave("t" + Math.random(), "Tess", "nord");

// ---- the escape heals you at the gate
{
  const s = fresh(); ok(INTRO.begin(s), "the escape starts");
  G.setHealth(s, 25);
  ok(Math.round(G.curHealth(s)) === 25, "hurt in the cells");
  ok(INTRO.finish(s), "the escape ends");
  ok(Math.round(G.curHealth(s)) === G.maxHealth(s), "full health after the escape (" + Math.round(G.curHealth(s)) + "/" + G.maxHealth(s) + ")");
  const k = fresh(); INTRO.begin(k); G.setHealth(k, 10); INTRO.skip(k);
  ok(Math.round(G.curHealth(k)) === G.maxHealth(k), "skipping it heals you too");
}

// ---- the first bandit chief is a plain fight
{
  const s = fresh();
  ok(FIRST30.CHIEF.noBoss === true, "the chief is marked noBoss");
  const f = new G.Fight(s, { ...FIRST30.CHIEF }, null, G.now());
  ok(!BOSSFIGHT.isBoss(f, null), "no boss phases or helpers for the first chief");
  const f2 = new G.Fight(s, { ...FIRST30.CHIEF, noBoss: false }, null, G.now());
  ok(BOSSFIGHT.isBoss(f2, null), "other quest bosses still get them");
}

// ---- foe names
{
  ok(G.theFoe({ name: "Krev the Skinner" }) === "Krev the Skinner", "a named 'X the Y' foe: no extra 'the' (" + G.theFoe({ name: "Krev the Skinner" }) + ")");
  ok(G.theFoe({ name: "Krev the Skinner" }, true) === "Krev the Skinner", "capitalised too");
  ok(G.theFoe({ name: "Some Boss", qboss: true }) === "Some Boss", "a quest boss keeps its name");
  ok(G.theFoe({ name: "Bandit outlaw" }) === "the Bandit outlaw", "plain foes keep 'the'");
  ok(G.theFoe({ name: "Blood Dragon" }) === "the Blood Dragon", "two capitalised words are still a kind of foe, not a name");
  const s = fresh(); s.race = "nord";
  const f = new G.Fight(s, { name: "Krev the Skinner", health: 50, damage: 5, tags: ["humanoid"], level: 1 }, null, G.now());
  if (typeof POWERS !== "undefined" && POWERS.use) {
    let t = ""; try { t = String(POWERS.use(f, "nord") || ""); } catch (e) { t = ""; }
    if (t) ok(!/the Krev/.test(t), "Battle Cry names him right: " + t);
  }
}

// ---- reward icons count a gift once, whatever wraps G.give
{
  const s = fresh();
  const base = G.give; G.give = function (...a) { return base.apply(this, a); };   // like ncjobs.js before the fix: a wrapper without the marks
  RTIP.watchGive();
  RTIP.forget(); G.give(s, "iron_dagger");
  const got = RTIP.take();
  ok(got.length === 1 && got[0][1] === 1, "one dagger given, one shown (" + JSON.stringify(got) + ")");
}
console.log(fails ? fails + " FAILED of " + n : "ALL OK (" + n + " checks)");
if (fails) process.exitCode = 1;
`, c);
